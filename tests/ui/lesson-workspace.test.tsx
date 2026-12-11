// @vitest-environment jsdom
import "fake-indexeddb/auto";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Lesson } from "@/types/curriculum";
import {
  addSubmission,
  getAllLessonProgress,
  resetDbConnection,
} from "@/lib/storage/db";
import { getPrefs } from "@/lib/storage/prefs";
import {
  LessonWorkspaceClient,
  type RelatedProblemCard,
} from "@/components/LessonWorkspaceClient";

const sqlLessonWithSegments: Lesson = {
  id: "sql-m1-l1-tables-select",
  track: "sql",
  moduleId: "sql-m1",
  title: "Khởi tạo bảng & Truy vấn SELECT nền tảng",
  videoRefs: [
    {
      youtubeId: "5OdVJbNCSso",
      startSec: 600,
      endSec: 1500,
      label: "00:10–00:25 Tạo bảng & SELECT cơ bản",
    },
    {
      youtubeId: "5OdVJbNCSso",
      startSec: 5280,
      endSec: 5820,
      label: "01:28–01:37 Thực hành lọc & sắp xếp dữ liệu",
    },
  ],
  dialectNotes: [
    {
      topic: "Giới hạn số dòng (LIMIT vs TOP)",
      duckdb: "SELECT * FROM students LIMIT 10;",
      mysql: "SELECT * FROM students LIMIT 10;",
      tsql: "SELECT TOP 10 * FROM students;",
    },
  ],
  contentMdxPath: "content/lessons/sql/sql-m1-l1-tables-select.md",
  attributions: [
    {
      label: "Bro Code — MySQL Full Course (YouTube)",
      url: "https://www.youtube.com/watch?v=5OdVJbNCSso",
      license: "YouTube Standard",
    },
  ],
  relatedProblemIds: ["sql-m1-p1-active-students", "sql-m1-p2-fix-negative-prices"],
};

const gapFillLesson: Lesson = {
  id: "py-m5-l1-numpy-arrays-stats",
  track: "python",
  moduleId: "py-m5",
  title: "NumPy ndarray, Vectorization & Thống kê mô tả xử lý NaN",
  videoRefs: [],
  contentMdxPath: "content/lessons/python/py-m5-l1-numpy-arrays-stats.md",
  relatedProblemIds: ["py-m5-p1-zscore-filter"],
};

const sampleRelatedProblems: RelatedProblemCard[] = [
  {
    id: "sql-m1-p1-active-students",
    title: "Lọc sinh viên đang hoạt động",
    difficulty: "easy",
    tags: ["select", "where"],
  },
  {
    id: "sql-m1-p2-fix-negative-prices",
    title: "Sửa giá âm trong bảng sản phẩm",
    difficulty: "medium",
    tags: ["update", "crud"],
  },
  {
    id: "sql-m1-p3-untried-query",
    title: "Truy vấn tổng hợp nâng cao",
    difficulty: "challenge",
    tags: ["group-by"],
  },
];

beforeEach(async () => {
  await resetDbConnection();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase("python_sql_study_db");
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("LessonWorkspaceClient", () => {
  it("updates YouTube embed start/end query params when clicking segment chips and renders SQL dialect box", async () => {
    const user = userEvent.setup();

    render(
      <LessonWorkspaceClient
        lesson={sqlLessonWithSegments}
        markdown={"# SELECT cơ bản\n\n```sql\nSELECT * FROM students;\n```"}
        relatedProblems={[]}
        nextLessonHref={null}
      />,
    );

    const iframe = screen.getByTitle(/Video tham khảo gốc/i);
    expect(iframe.getAttribute("src")).toBe(
      "https://www.youtube-nocookie.com/embed/5OdVJbNCSso?start=600&end=1500&rel=0",
    );

    await user.click(screen.getByRole("button", { name: /01:28/i }));

    expect(screen.getByTitle(/Video tham khảo gốc/i).getAttribute("src")).toContain("start=5280");
    expect(screen.getByTitle(/Video tham khảo gốc/i).getAttribute("src")).toContain("end=5820");
    expect(screen.getByText(/Đối chiếu Dialect/i)).toBeInTheDocument();
    expect(screen.getByText(/SELECT TOP 10 \* FROM students;/i)).toBeInTheDocument();

    const fallbackLink = screen.getByRole("link", { name: /Mở trên YouTube/i });
    expect(fallbackLink).toHaveAttribute("href", "https://www.youtube.com/watch?v=5OdVJbNCSso&t=5280s");
  });

  it("hides video iframe and shows gap-fill note when videoRefs is empty", () => {
    render(
      <LessonWorkspaceClient
        lesson={gapFillLesson}
        markdown={"# NumPy Vectorization\n\nNội dung bổ sung Data Science."}
        relatedProblems={[]}
        nextLessonHref={null}
      />,
    );

    expect(screen.queryByTitle(/Video tham khảo gốc/i)).not.toBeInTheDocument();
    expect(document.querySelector("iframe")).toBeNull();
    expect(screen.getByText(/Bài học bổ sung Data Science/i)).toBeInTheDocument();
  });

  it("persists completed state in IndexedDB, records opened/prefs, and renders linked problems with live status", async () => {
    const user = userEvent.setup();

    await addSubmission({
      problemId: "sql-m1-p1-active-students",
      track: "sql",
      code: "SELECT * FROM students WHERE active = 1;",
      verdict: "AC",
      runtimeMs: 12,
    });
    await addSubmission({
      problemId: "sql-m1-p2-fix-negative-prices",
      track: "sql",
      code: "UPDATE products SET price = 0;",
      verdict: "WA",
      runtimeMs: 15,
    });

    render(
      <LessonWorkspaceClient
        lesson={sqlLessonWithSegments}
        markdown={"# SELECT cơ bản"}
        relatedProblems={sampleRelatedProblems}
        nextLessonHref="/tracks/sql/lessons/sql-m1-l2-filtering-sorting"
        trackTitle="SQL Track"
        moduleTitle="SQL Cơ bản, Bảng & CRUD"
      />,
    );

    // Wait for live problem statuses from IndexedDB
    expect(await screen.findByText("AC")).toBeInTheDocument();
    expect(screen.getByText("Đã thử")).toBeInTheDocument();
    expect(screen.getByText("Chưa làm")).toBeInTheDocument();

    // Linked problem cards point to problem workspace routes
    const problemLink = screen.getByRole("link", { name: /Lọc sinh viên đang hoạt động/i });
    expect(problemLink).toHaveAttribute("href", "/tracks/sql/problems/sql-m1-p1-active-students");

    // Next lesson button links properly
    const nextLink = screen.getByRole("link", { name: /Bài học tiếp theo/i });
    expect(nextLink).toHaveAttribute("href", "/tracks/sql/lessons/sql-m1-l2-filtering-sorting");

    // Prefs updated on mount
    await waitFor(() => {
      const prefs = getPrefs();
      expect(prefs.lastVisitedPath).toBe("/tracks/sql/lessons/sql-m1-l1-tables-select");
      expect(prefs.activeTrack).toBe("sql");
    });

    // Toggle "Hoàn thành bài học"
    const toggleBtn = screen.getByRole("button", { name: /Hoàn thành bài học/i });
    await user.click(toggleBtn);

    await waitFor(async () => {
      const progress = await getAllLessonProgress();
      expect(progress["sql-m1-l1-tables-select"]?.completed).toBe(true);
    });
  });

  it("resets YoutubeSegmentPlayer activeIndex to 0 when navigating to another multi-segment lesson", async () => {
    const user = userEvent.setup();
    const secondLesson: Lesson = {
      ...sqlLessonWithSegments,
      id: "sql-m1-l2-filtering-sorting",
      title: "Lọc & Sắp xếp dữ liệu",
      videoRefs: [
        {
          youtubeId: "5OdVJbNCSso",
          startSec: 1500,
          endSec: 2100,
          label: "00:25–00:35 WHERE và toán tử so sánh",
        },
        {
          youtubeId: "5OdVJbNCSso",
          startSec: 2100,
          endSec: 2700,
          label: "00:35–00:45 ORDER BY và LIMIT",
        },
      ],
    };

    const { rerender } = render(
      <LessonWorkspaceClient
        lesson={sqlLessonWithSegments}
        markdown={"# Lesson 1"}
        relatedProblems={[]}
        nextLessonHref="/tracks/sql/lessons/sql-m1-l2-filtering-sorting"
      />,
    );

    // Select segment #2 on Lesson 1
    await user.click(screen.getByRole("button", { name: /01:28/i }));
    expect(screen.getByTitle(/Video tham khảo gốc/i).getAttribute("src")).toContain("start=5280");

    // Navigate to Lesson 2 -> must reset to segment #1 (start=1500), not stale segment #2 (start=2100)
    rerender(
      <LessonWorkspaceClient
        lesson={secondLesson}
        markdown={"# Lesson 2"}
        relatedProblems={[]}
        nextLessonHref={null}
      />,
    );

    expect(screen.getByTitle(/Video tham khảo gốc/i).getAttribute("src")).toContain("start=1500");
    expect(screen.getByTitle(/Video tham khảo gốc/i).getAttribute("src")).toContain("end=2100");
  });
});
