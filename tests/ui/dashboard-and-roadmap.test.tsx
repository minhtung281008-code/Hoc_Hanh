// @vitest-environment jsdom
import "fake-indexeddb/auto";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Track } from "@/types/curriculum";
import {
  addSubmission,
  getAllLessonProgress,
  getProblemStatusMap,
  markLessonOpened,
  resetDbConnection,
  setLessonCompleted,
} from "@/lib/storage/db";
import { DashboardClient } from "@/components/DashboardClient";
import { BackupModal } from "@/components/BackupModal";
import {
  TrackRoadmapClient,
  type LessonSummary,
  type ProblemSummary,
} from "@/components/TrackRoadmapClient";

const pyTrack: Track = {
  id: "python",
  title: "Python Track",
  description: "Từ con số 0 đến Pandas EDA, học và luyện bài ngay trên trình duyệt.",
  modules: [
    {
      id: "py-m1",
      order: 1,
      title: "Python Cơ bản & Điều khiển luồng",
      summary: "Biến, kiểu dữ liệu, toán tử, rẽ nhánh, vòng lặp.",
      lessonIds: ["py-m1-l1-variables-types", "py-m1-l2-conditionals-strings"],
      problemIds: ["py-m1-p1-celsius-fahrenheit", "py-m1-p2-pass-rate"],
    },
    {
      id: "py-m2",
      order: 2,
      title: "Cấu trúc dữ liệu & Hàm",
      summary: "list, tuple, set, dict.",
      lessonIds: [],
      problemIds: [],
    },
  ],
};

const sqlTrack: Track = {
  id: "sql",
  title: "SQL Track",
  description: "Từ con số 0 đến CTEs và Window Functions, chạy trên DuckDB-Wasm.",
  modules: [
    {
      id: "sql-m1",
      order: 1,
      title: "SQL Cơ bản, Bảng & CRUD",
      summary: "CREATE TABLE, INSERT, SELECT, WHERE.",
      lessonIds: ["sql-m1-l1-tables-select"],
      problemIds: ["sql-m1-p1-active-students", "sql-m1-p2-fix-negative-prices"],
    },
    {
      id: "sql-m2",
      order: 2,
      title: "Ràng buộc, Khóa & Mô hình Quan hệ",
      summary: "PRIMARY KEY, FOREIGN KEY.",
      lessonIds: [],
      problemIds: [],
    },
  ],
};

const pyLessonsById: Record<string, LessonSummary> = {
  "py-m1-l1-variables-types": {
    id: "py-m1-l1-variables-types",
    title: "Biến, Kiểu dữ liệu & Toán tử cơ bản trong Python",
    videoDurationSec: 3000,
    videoSegmentCount: 2,
  },
  "py-m1-l2-conditionals-strings": {
    id: "py-m1-l2-conditionals-strings",
    title: "Câu lệnh điều kiện & Chuỗi",
    videoDurationSec: 1800,
    videoSegmentCount: 1,
  },
};

const pyProblemsById: Record<string, ProblemSummary> = {
  "py-m1-p1-celsius-fahrenheit": {
    id: "py-m1-p1-celsius-fahrenheit",
    title: "Chuyển đổi nhiệt độ Celsius sang Fahrenheit",
    difficulty: "easy",
    tags: ["variables", "float"],
  },
  "py-m1-p2-pass-rate": {
    id: "py-m1-p2-pass-rate",
    title: "Tính tỷ lệ đạt",
    difficulty: "medium",
    tags: ["loops", "conditionals"],
  },
};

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
  vi.restoreAllMocks();
});

describe("DashboardClient", () => {
  it("renders separate Python and SQL track cards with live IndexedDB completion/AC counts and DuckDB notice", async () => {
    await setLessonCompleted("py-m1-l1-variables-types", "python", true);
    await addSubmission({
      problemId: "sql-m1-p1-active-students",
      track: "sql",
      code: "SELECT 1",
      verdict: "AC",
      runtimeMs: 8,
    });

    render(<DashboardClient pythonTrack={pyTrack} sqlTrack={sqlTrack} />);

    const pyCard = screen.getByTestId("track-card-python");
    const sqlCard = screen.getByTestId("track-card-sql");

    expect(await screen.findByText(/1 \/ 2 bài/)).toBeInTheDocument();
    expect(within(pyCard).getByText(/1 \/ 2 bài/)).toBeInTheDocument();
    expect(within(sqlCard).getByText(/0 \/ 1 bài/)).toBeInTheDocument();
    expect(within(sqlCard).getByText(/1 \/ 2 AC/)).toBeInTheDocument();
    expect(within(sqlCard).getByText(/Engine: DuckDB-Wasm/i)).toBeInTheDocument();
  });

  it("links Tiếp tục học to the last opened lesson or first incomplete lesson", async () => {
    await setLessonCompleted("py-m1-l1-variables-types", "python", true);
    await markLessonOpened("sql-m1-l1-tables-select", "sql");

    render(<DashboardClient pythonTrack={pyTrack} sqlTrack={sqlTrack} />);

    await waitFor(() => {
      const pyCard = screen.getByTestId("track-card-python");
      const continueLinks = pyCard.querySelectorAll("a");
      const continueLink = Array.from(continueLinks).find((a) =>
        a.textContent?.includes("Tiếp tục học"),
      );
      expect(continueLink).toHaveAttribute(
        "href",
        "/tracks/python/lessons/py-m1-l2-conditionals-strings",
      );
    });

    const sqlCard = screen.getByTestId("track-card-sql");
    const sqlContinue = Array.from(sqlCard.querySelectorAll("a")).find((a) =>
      a.textContent?.includes("Tiếp tục học"),
    );
    expect(sqlContinue).toHaveAttribute("href", "/tracks/sql/lessons/sql-m1-l1-tables-select");
  });
});

describe("BackupModal", () => {
  it("exports JSON backup and imports via smartMerge while rejecting invalid schemaVersion with Vietnamese error", async () => {
    const user = userEvent.setup();
    await setLessonCompleted("py-m1-l1-variables-types", "python", true);

    const createObjectURL = vi.fn(() => "blob:mock-backup");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: revokeObjectURL, configurable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const onImported = vi.fn();
    render(<BackupModal isOpen={true} onClose={vi.fn()} onImported={onImported} />);

    // Export JSON
    await user.click(screen.getByRole("button", { name: /Xuất bản sao lưu/i }));
    await waitFor(() => {
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });

    // Invalid schemaVersion shows Vietnamese error
    const textarea = screen.getByLabelText(/Dán nội dung JSON/i);
    await user.clear(textarea);
    await user.click(textarea);
    await user.paste(JSON.stringify({ schemaVersion: 99 }));
    await user.click(screen.getByRole("button", { name: /Khôi phục dữ liệu/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/không hợp lệ|schemaVersion/i);
    expect(onImported).not.toHaveBeenCalled();

    // Valid smartMerge import preserves existing completed lesson and adds incoming AC submission
    const validBackup = JSON.stringify({
      schemaVersion: 1,
      exportedAt: "2026-12-11T00:00:00Z",
      lessonProgress: [
        {
          lessonId: "py-m1-l1-variables-types",
          track: "python",
          completed: false,
          lastOpenedAt: "2026-12-01T00:00:00Z",
        },
        {
          lessonId: "sql-m1-l1-tables-select",
          track: "sql",
          completed: true,
          completedAt: "2026-12-10T00:00:00Z",
          lastOpenedAt: "2026-12-10T00:00:00Z",
        },
      ],
      codeDrafts: [],
      submissions: [
        {
          id: "sub-import-1",
          problemId: "py-m1-p1-celsius-fahrenheit",
          track: "python",
          code: "print(32)",
          verdict: "AC",
          runtimeMs: 12,
          createdAt: "2026-12-10T00:00:00Z",
        },
      ],
    });

    await user.clear(textarea);
    await user.click(textarea);
    await user.paste(validBackup);
    await user.click(screen.getByRole("button", { name: /Khôi phục dữ liệu/i }));

    await waitFor(() => {
      expect(onImported).toHaveBeenCalledTimes(1);
    });

    const progress = await getAllLessonProgress();
    expect(progress["py-m1-l1-variables-types"].completed).toBe(true);
    expect(progress["sql-m1-l1-tables-select"].completed).toBe(true);
    expect((await getProblemStatusMap("python"))["py-m1-p1-celsius-fahrenheit"]).toBe("AC");
  });
});

describe("TrackRoadmapClient", () => {
  it("renders modules with lesson completion, AC/Đã thử/Chưa làm badges, difficulty, and Pha 2 stub label", async () => {
    await setLessonCompleted("py-m1-l1-variables-types", "python", true);
    await addSubmission({
      problemId: "py-m1-p1-celsius-fahrenheit",
      track: "python",
      code: "print(32)",
      verdict: "AC",
      runtimeMs: 10,
    });
    await addSubmission({
      problemId: "py-m1-p2-pass-rate",
      track: "python",
      code: "print(0)",
      verdict: "WA",
      runtimeMs: 9,
    });

    const trackWithUntried: Track = {
      ...pyTrack,
      modules: [
        {
          ...pyTrack.modules[0],
          problemIds: [
            "py-m1-p1-celsius-fahrenheit",
            "py-m1-p2-pass-rate",
            "py-m1-p3-untried",
          ],
        },
        pyTrack.modules[1],
      ],
    };

    const problemsWithUntried: Record<string, ProblemSummary> = {
      ...pyProblemsById,
      "py-m1-p3-untried": {
        id: "py-m1-p3-untried",
        title: "Bài tập chưa thử",
        difficulty: "challenge",
        tags: ["math"],
      },
    };

    render(
      <TrackRoadmapClient
        track={trackWithUntried}
        lessonsById={pyLessonsById}
        problemsById={problemsWithUntried}
      />,
    );

    expect(screen.getByText(/P1/i)).toBeInTheDocument();
    expect(screen.getByText(/P2/i)).toBeInTheDocument();
    expect(screen.getByText(/Chờ mở rộng Pha 2/i)).toBeInTheDocument();

    expect(await screen.findByText("Đã hoàn thành")).toBeInTheDocument();
    expect(screen.getByText("AC")).toBeInTheDocument();
    expect(screen.getByText("Đã thử")).toBeInTheDocument();
    expect(screen.getByText("Chưa làm")).toBeInTheDocument();
    expect(screen.getByText("Easy")).toBeInTheDocument();
    expect(screen.getByText("Medium")).toBeInTheDocument();
    expect(screen.getByText("Challenge")).toBeInTheDocument();
  });
});
