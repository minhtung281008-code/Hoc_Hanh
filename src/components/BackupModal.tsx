"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import type { ImportMode } from "@/types/storage";
import { exportBackupJson, importBackupJson } from "@/lib/storage/backup";

export const STUDY_DATA_UPDATED_EVENT = "study-data-updated";

export interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImported?: () => void;
}

function formatImportError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/not valid JSON/i.test(raw)) {
    return "Dữ liệu sao lưu không hợp lệ: nội dung không phải định dạng JSON.";
  }
  if (/schemaVersion/i.test(raw)) {
    return `Dữ liệu sao lưu không hợp lệ: phiên bản schemaVersion không được hỗ trợ (${raw}).`;
  }
  if (/Invalid backup/i.test(raw)) {
    return `Dữ liệu sao lưu không hợp lệ: cấu trúc tệp không đúng chuẩn (${raw}).`;
  }
  return `Không thể khôi phục dữ liệu: ${raw}`;
}

export function BackupModal({ isOpen, onClose, onImported }: BackupModalProps) {
  const [rawJson, setRawJson] = useState("");
  const [mode, setMode] = useState<ImportMode>("smartMerge");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleExport() {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const json = await exportBackupJson();
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `python-sql-study-backup-${dateStr}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setStatusMessage("Đã xuất tệp sao lưu JSON thành công.");
    } catch (err) {
      setErrorMessage(formatImportError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setErrorMessage(null);
    setStatusMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setRawJson(text);
    } catch {
      setErrorMessage("Không thể đọc tệp JSON đã chọn.");
    }
  }

  async function handleImport() {
    setErrorMessage(null);
    setStatusMessage(null);
    const trimmed = rawJson.trim();
    if (!trimmed) {
      setErrorMessage("Vui lòng chọn tệp JSON hoặc dán nội dung sao lưu trước khi khôi phục.");
      return;
    }
    setBusy(true);
    try {
      await importBackupJson(trimmed, mode);
      setStatusMessage(
        mode === "smartMerge"
          ? "Khôi phục dữ liệu thành công (chế độ Gộp thông minh)."
          : "Khôi phục dữ liệu thành công (chế độ Ghi đè toàn bộ).",
      );
      window.dispatchEvent(new CustomEvent(STUDY_DATA_UPDATED_EVENT));
      onImported?.();
    } catch (err) {
      setErrorMessage(formatImportError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 id="backup-modal-title" className="text-lg font-semibold text-white">
              Sao lưu / Khôi phục dữ liệu (JSON)
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Toàn bộ tiến độ học, bản nháp code và lịch sử nộp bài được lưu cục bộ trong IndexedDB.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
            aria-label="Đóng hộp thoại sao lưu"
          >
            Đóng
          </button>
        </div>

        <div className="mt-5 space-y-6">
          <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">Xuất dữ liệu (Export JSON)</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Tải về tệp `.json` để lưu trữ hoặc chuyển sang thiết bị khác.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExport}
                disabled={busy}
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
              >
                Xuất bản sao lưu (.json)
              </button>
            </div>
          </section>

          <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">Khôi phục dữ liệu (Import JSON)</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Tải tệp `.json` lên hoặc dán trực tiếp nội dung bản sao lưu vào ô bên dưới.
              </p>
            </div>

            <div>
              <label
                htmlFor="backup-file-input"
                className="block text-xs font-medium text-slate-300"
              >
                Chọn tệp sao lưu (.json)
              </label>
              <input
                id="backup-file-input"
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="mt-1.5 block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-100 hover:file:bg-slate-700"
              />
            </div>

            <div>
              <label
                htmlFor="backup-json-input"
                className="block text-xs font-medium text-slate-300"
              >
                Dán nội dung JSON
              </label>
              <textarea
                id="backup-json-input"
                rows={5}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder='{"schemaVersion": 1, "exportedAt": "...", "lessonProgress": [], "codeDrafts": [], "submissions": []}'
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 p-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-slate-300">Chế độ khôi phục</legend>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 text-xs">
                <input
                  type="radio"
                  name="import-mode"
                  value="smartMerge"
                  checked={mode === "smartMerge"}
                  onChange={() => setMode("smartMerge")}
                  className="mt-0.5 accent-sky-500"
                />
                <span>
                  <strong className="text-slate-100">Gộp thông minh (smartMerge)</strong>
                  <span className="block text-slate-400">
                    Mặc định. Giữ trạng thái bài đã hoàn thành, chọn bản nháp mới hơn và gộp lịch sử nộp bài.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 text-xs">
                <input
                  type="radio"
                  name="import-mode"
                  value="overwrite"
                  checked={mode === "overwrite"}
                  onChange={() => setMode("overwrite")}
                  className="mt-0.5 accent-amber-500"
                />
                <span>
                  <strong className="text-slate-100">Ghi đè toàn bộ (overwrite)</strong>
                  <span className="block text-slate-400">
                    Xóa toàn bộ dữ liệu hiện tại trong trình duyệt và thay thế bằng bản sao lưu.
                  </span>
                </span>
              </label>
            </fieldset>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                {errorMessage}
              </div>
            )}

            {statusMessage && (
              <div
                role="status"
                className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200"
              >
                {statusMessage}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleImport}
                disabled={busy}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                Khôi phục dữ liệu
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
