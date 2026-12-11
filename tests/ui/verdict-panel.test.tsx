// @vitest-environment jsdom
import "fake-indexeddb/auto";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Problem } from "@/types/curriculum";
import { addSubmission, resetDbConnection } from "@/lib/storage/db";
import * as workerManagerModule from "@/lib/judge/worker-manager";
import { VerdictPanel } from "@/components/VerdictPanel";
import { SubmissionsTab } from "@/components/SubmissionsTab";
import { ProblemSplitView } from "@/components/ProblemSplitView";

beforeEach(async () => {
  await resetDbConnection();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase("python_sql_study_db");
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
});

afterEach(() => {
  cleanup();
});

describe("VerdictPanel", () => {
  it("renders 'Wrong Answer on test #3' and structuralHint without rendering any hidden input/output", () => {
    render(
      <VerdictPanel
        result={{
          verdict: "WA",
          runtimeMs: 15,
          passedCount: 2,
          totalCount: 4,
          failedTestIndex: 3,
          structuralHint: "Expected 2 columns [id, rank], got 1",
          caseDetails: [
            {
              caseId: "h1",
              index: 2,
              isHidden: true,
              passed: false,
              runtimeMs: 5,
              // Even if hidden fields were accidentally populated, UI must never render them:
              stdin: "SECRET_HIDDEN_STDIN",
              expectedStdout: "SECRET_EXPECTED_OUT",
              actualStdout: "SECRET_ACTUAL_OUT",
            },
          ],
        }}
      />,
    );

    expect(screen.getByText(/Wrong Answer on test #3/i)).toBeInTheDocument();
    expect(screen.getByText(/Expected 2 columns \[id, rank\], got 1/i)).toBeInTheDocument();
    expect(screen.queryByText(/Expected Output/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/SECRET_HIDDEN_STDIN/)).not.toBeInTheDocument();
    expect(screen.queryByText(/SECRET_EXPECTED_OUT/)).not.toBeInTheDocument();
    expect(screen.queryByText(/SECRET_ACTUAL_OUT/)).not.toBeInTheDocument();
  });

  it("renders public sample case Input, Expected Output, and Actual Output diff clearly", () => {
    render(
      <VerdictPanel
        result={{
          verdict: "WA",
          runtimeMs: 22,
          passedCount: 0,
          totalCount: 2,
          failedTestIndex: 1,
          caseDetails: [
            {
              caseId: "s1",
              index: 0,
              isHidden: false,
              passed: false,
              runtimeMs: 12,
              stdin: "100\n",
              expectedStdout: "212.00\n",
              actualStdout: "0.0\n",
            },
          ],
        }}
      />,
    );

    expect(screen.getByText("WA")).toBeInTheDocument();
    expect(screen.getByText(/0 \/ 2/)).toBeInTheDocument();
    expect(screen.getByText(/22 ms/)).toBeInTheDocument();
    expect(screen.getByText(/Input/i)).toBeInTheDocument();
    expect(screen.getByText(/Expected Output/i)).toBeInTheDocument();
    expect(screen.getByText(/Actual Output/i)).toBeInTheDocument();
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(screen.getByText("212.00")).toBeInTheDocument();
    expect(screen.getByText("0.0")).toBeInTheDocument();
  });

  it("renders AC, RE, and TLE badges and error messages", () => {
    const { rerender } = render(
      <VerdictPanel
        result={{
          verdict: "AC",
          runtimeMs: 8,
          passedCount: 5,
          totalCount: 5,
          caseDetails: [],
        }}
      />,
    );
    expect(screen.getByText("AC")).toBeInTheDocument();
    expect(screen.getByText(/5 \/ 5/)).toBeInTheDocument();

    rerender(
      <VerdictPanel
        result={{
          verdict: "TLE",
          runtimeMs: 2000,
          passedCount: 0,
          totalCount: 5,
          failedTestIndex: 1,
          errorMessage: "Time Limit Exceeded (2000ms)",
          caseDetails: [],
        }}
      />,
    );
    expect(screen.getByText("TLE")).toBeInTheDocument();
    expect(screen.getByText(/Time Limit Exceeded \(2000ms\)/i)).toBeInTheDocument();

    rerender(
      <VerdictPanel
        result={{
          verdict: "RE",
          runtimeMs: 3,
          passedCount: 0,
          totalCount: 5,
          failedTestIndex: 1,
          errorMessage: 'Keyword "DROP" is not allowed in query_result mode.',
          caseDetails: [],
        }}
      />,
    );
    expect(screen.getByText("RE")).toBeInTheDocument();
    expect(screen.getByText(/Keyword "DROP" is not allowed/i)).toBeInTheDocument();
  });
});

describe("SubmissionsTab", () => {
  it("lists submissions newest-first and restores code via 'Nạp lại code'", async () => {
    const user = userEvent.setup();
    const onRestoreCode = vi.fn();

    await addSubmission({
      problemId: "sql-m1-p1-active-students",
      track: "sql",
      code: "SELECT 1;",
      verdict: "WA",
      failedTestIndex: 1,
      runtimeMs: 14,
    });
    // Ensure distinct timestamp
    await new Promise((r) => setTimeout(r, 15));
    await addSubmission({
      problemId: "sql-m1-p1-active-students",
      track: "sql",
      code: "SELECT id, full_name, gpa FROM students WHERE is_active = TRUE AND gpa >= 3.0 ORDER BY gpa DESC, id ASC;",
      verdict: "AC",
      runtimeMs: 9,
    });

    render(
      <SubmissionsTab
        problemId="sql-m1-p1-active-students"
        refreshKey={0}
        onRestoreCode={onRestoreCode}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("AC")).toBeInTheDocument();
      expect(screen.getByText("WA")).toBeInTheDocument();
    });

    const restoreButtons = screen.getAllByRole("button", { name: /Nạp lại code/i });
    expect(restoreButtons).toHaveLength(2);

    // Newest submission (AC) should be first, older (WA) second
    await user.click(restoreButtons[1]);
    expect(onRestoreCode).toHaveBeenCalledWith("SELECT 1;");

    await user.click(restoreButtons[0]);
    expect(onRestoreCode).toHaveBeenCalledWith(
      "SELECT id, full_name, gpa FROM students WHERE is_active = TRUE AND gpa >= 3.0 ORDER BY gpa DESC, id ASC;",
    );
  });
});

describe("ProblemSplitView navigation & warm-worker status", () => {
  const makeProblem = (id: string, title: string): Problem => ({
    id,
    track: "python",
    moduleId: "py-m1",
    title,
    difficulty: "easy",
    tags: ["basics"],
    statementMd: `# ${title}`,
    starterCode: `print("${id}")\n`,
    timeLimitMs: 2000,
    pythonConfig: { gradingMode: "stdin_stdout", requiredPackages: [] },
    sampleCases: [{ id: "s1", stdin: "", expectedStdout: `${id}\n` }],
    hiddenCases: [{ id: "h1", stdin: "", expectedStdout: `${id}\n` }],
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resets activeTab/result and shows ready status when navigating to a 2nd problem on an already-warm worker", async () => {
    const user = userEvent.setup();
    const preloadMock = vi.fn().mockResolvedValue(undefined);
    const runMock = vi.fn().mockResolvedValue({
      verdict: "AC" as const,
      runtimeMs: 11,
      passedCount: 1,
      totalCount: 1,
      caseDetails: [],
    });

    vi.spyOn(workerManagerModule, "getJudgeManager").mockReturnValue({
      subscribeStatus: () => () => {},
      getStatus: () => undefined,
      preload: preloadMock,
      run: runMock,
      dispose: () => {},
    } as unknown as workerManagerModule.JudgeWorkerManager);

    const p1 = makeProblem("py-m1-p1-first", "Bài 1");
    const p2 = makeProblem("py-m1-p2-second", "Bài 2");

    const { rerender } = render(<ProblemSplitView key={p1.id} problem={p1} />);

    // Warm preload resolves without emitting STATUS -> runtimeStatus must still reach ready
    await waitFor(() => {
      expect(screen.getByTestId("runtime-status")).toHaveAttribute("data-phase", "ready");
    });

    // Run sample on Problem 1 -> switches to Verdict tab with AC badge
    await user.click(screen.getByRole("button", { name: /Run Sample/i }));
    await waitFor(() => {
      expect(screen.getByRole("tab", { name: /Kết quả chạy/i })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(screen.getAllByText("AC").length).toBeGreaterThan(0);
    });

    // Navigate to Problem 2 -> resets tab to statement, clears AC result, and restores ready status
    rerender(<ProblemSplitView key={p2.id} problem={p2} />);

    expect(screen.getByRole("tab", { name: /Đề bài/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByText("AC")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("runtime-status")).toHaveAttribute("data-phase", "ready");
    });
  });
});
