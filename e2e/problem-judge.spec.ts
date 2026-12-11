import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const ROOT_DIR = process.cwd();
const OUT_DIR = path.join(ROOT_DIR, "out");
const SOLUTIONS_DIR = path.join(ROOT_DIR, "content", "solutions");

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

async function setEditorCode(page: Page, code: string): Promise<void> {
  // Wait for either Monaco to mount or fallback textarea to be visible
  await page.waitForFunction(() => {
    const monaco = (window as unknown as { monaco?: { editor?: { getModels: () => Array<{ setValue: (v: string) => void }> } } }).monaco;
    if (monaco?.editor && monaco.editor.getModels().length > 0) {
      return true;
    }
    return Boolean(document.querySelector('[data-testid="code-editor-fallback"]'));
  });

  const usedMonaco = await page.evaluate((nextCode) => {
    const monaco = (window as unknown as { monaco?: { editor?: { getModels: () => Array<{ setValue: (v: string) => void }> } } }).monaco;
    const models = monaco?.editor?.getModels();
    if (models && models.length > 0) {
      models[0].setValue(nextCode);
      return true;
    }
    return false;
  }, code);

  if (!usedMonaco) {
    const textarea = page.getByTestId("code-editor-fallback");
    await textarea.fill(code);
  }
}

async function getEditorCode(page: Page): Promise<string> {
  return page.evaluate(() => {
    const monaco = (window as unknown as { monaco?: { editor?: { getModels: () => Array<{ getValue: () => string }> } } }).monaco;
    const models = monaco?.editor?.getModels();
    if (models && models.length > 0) {
      return models[0].getValue();
    }
    const el = document.querySelector<HTMLTextAreaElement>('[data-testid="code-editor-fallback"]');
    return el?.value ?? "";
  });
}

test.describe("Static build audit & WASM E2E judge", () => {
  test("audits out/ to ensure zero content/solutions/ files or solution contents leaked", () => {
    expect(fs.existsSync(OUT_DIR)).toBe(true);
    const outFiles = walkFiles(OUT_DIR);
    expect(outFiles.length).toBeGreaterThan(0);

    // 1. No path in out/ references content/solutions
    for (const file of outFiles) {
      const rel = path.relative(OUT_DIR, file).replace(/\\/g, "/");
      expect(rel).not.toMatch(/(^|\/)solutions(\/|$)/i);
    }

    // 2. No reference solution file paths or contents appear in problem pages or JS bundles inside out/
    const solutionFiles = walkFiles(SOLUTIONS_DIR);
    expect(solutionFiles.length).toBeGreaterThan(0);

    const solutionSnippets = solutionFiles.map((file) => ({
      name: path.relative(SOLUTIONS_DIR, file).replace(/\\/g, "/"),
      basename: path.basename(file),
      content: fs.readFileSync(file, "utf8").trim(),
    }));

    const textExts = new Set([".html", ".js", ".mjs", ".json", ".txt", ".rsc"]);
    for (const file of outFiles) {
      if (!textExts.has(path.extname(file).toLowerCase())) continue;
      const rel = path.relative(OUT_DIR, file).replace(/\\/g, "/");
      const body = fs.readFileSync(file, "utf8");
      expect(body).not.toContain("content/solutions/");
      for (const sol of solutionSnippets) {
        expect(body, `Leaked solution filename ${sol.basename} into ${rel}`).not.toContain(
          sol.basename,
        );
        // Check problem pages and JS bundles for any leaked reference solution body
        const isProblemOrBundle =
          rel.startsWith("_next/") || rel.includes("/problems/");
        if (isProblemOrBundle && sol.content.length >= 40) {
          expect(
            body.includes(sol.content),
            `Leaked solution ${sol.name} into ${rel}`,
          ).toBe(false);
        }
      }
    }
  });

  test("Python WASM judge: TLE -> immediate AC without reload (worker respawn) + hidden test WA protection", async ({
    page,
  }) => {
    const refSolution = fs.readFileSync(
      path.join(SOLUTIONS_DIR, "python", "py-m1-p1-celsius-fahrenheit.py"),
      "utf8",
    );

    await page.goto("/tracks/python/problems/py-m1-p1-celsius-fahrenheit");
    await expect(
      page.getByRole("heading", { name: /Chuyển đổi nhiệt độ Celsius sang Fahrenheit/i }),
    ).toBeVisible();

    // 1. Submit infinite loop -> TLE
    await setEditorCode(page, "while True:\n    pass\n");
    await page.getByRole("button", { name: /^Submit$/i }).click();

    await expect(page.getByTestId("verdict-badge")).toHaveText("TLE", { timeout: 60_000 });

    // 2. Immediately submit reference solution WITHOUT reloading -> AC (proves worker respawn)
    await setEditorCode(page, refSolution);
    await page.getByRole("button", { name: /^Submit$/i }).click();

    await expect(page.getByTestId("verdict-badge")).toHaveText("AC", { timeout: 60_000 });

    // 3. Submit code passing sample cases (0 and 100) but failing hidden test #3 (-40)
    const sampleOnlyCode = [
      "c = float(input().strip())",
      "if c == 0:",
      '    print("32.00")',
      "elif c == 100:",
      '    print("212.00")',
      "else:",
      '    print("999.99")',
    ].join("\n");

    await setEditorCode(page, sampleOnlyCode);
    await page.getByRole("button", { name: /^Submit$/i }).click();

    await expect(page.getByTestId("verdict-badge")).toHaveText("WA", { timeout: 60_000 });
    const verdictPanel = page.getByTestId("verdict-panel");
    await expect(verdictPanel).toContainText("Wrong Answer on test #3");
    // Hidden test #3 input (-40) and expected output (-40.00) must NEVER leak
    const verdictText = await verdictPanel.innerText();
    expect(verdictText).not.toContain("-40.00");
    expect(verdictText).not.toContain("999.99");
  });

  test("SQL WASM judge (query_result): DROP TABLE -> RE, reference SQL -> AC, and restore from Submissions tab", async ({
    page,
  }) => {
    const refSql = fs.readFileSync(
      path.join(SOLUTIONS_DIR, "sql", "sql-m1-p1-active-students.sql"),
      "utf8",
    );

    await page.goto("/tracks/sql/problems/sql-m1-p1-active-students");
    await expect(
      page.getByRole("heading", { name: /Lọc sinh viên đang hoạt động đạt GPA chuẩn/i }),
    ).toBeVisible();

    // 1. Forbidden DROP TABLE -> RE
    const badSql = "DROP TABLE students;";
    await setEditorCode(page, badSql);
    await page.getByRole("button", { name: /^Submit$/i }).click();

    await expect(page.getByTestId("verdict-badge")).toHaveText("RE", { timeout: 60_000 });

    // 2. Reference SQL -> AC
    await setEditorCode(page, refSql);
    await page.getByRole("button", { name: /^Submit$/i }).click();

    await expect(page.getByTestId("verdict-badge")).toHaveText("AC", { timeout: 60_000 });

    // 3. Switch to Submissions tab and restore the earlier RE code
    await page.getByRole("tab", { name: /Lịch sử nộp/i }).click();
    const list = page.getByTestId("submissions-list");
    await expect(list).toContainText("AC");
    await expect(list).toContainText("RE");

    // Submissions are newest-first: [0] is AC, [1] is RE ("DROP TABLE students;")
    const restoreButtons = list.getByRole("button", { name: /Nạp lại code/i });
    await expect(restoreButtons).toHaveCount(2);
    await restoreButtons.nth(1).click();

    const restored = await getEditorCode(page);
    expect(restored.trim()).toBe(badSql);
  });

  test("SQL WASM judge (mutation_check): DROP TABLE -> RE, reference UPDATE -> AC", async ({
    page,
  }) => {
    const refSql = fs.readFileSync(
      path.join(SOLUTIONS_DIR, "sql", "sql-m1-p2-fix-negative-prices.sql"),
      "utf8",
    );

    await page.goto("/tracks/sql/problems/sql-m1-p2-fix-negative-prices");
    await expect(
      page.getByRole("heading", { name: /Chuẩn hóa giá sản phẩm bị âm bằng UPDATE/i }),
    ).toBeVisible();

    // 1. Forbidden DROP TABLE -> RE
    await setEditorCode(page, "DROP TABLE products;");
    await page.getByRole("button", { name: /^Submit$/i }).click();

    await expect(page.getByTestId("verdict-badge")).toHaveText("RE", { timeout: 60_000 });

    // 2. Reference UPDATE SQL -> AC
    await setEditorCode(page, refSql);
    await page.getByRole("button", { name: /^Submit$/i }).click();

    await expect(page.getByTestId("verdict-badge")).toHaveText("AC", { timeout: 60_000 });
  });
});
