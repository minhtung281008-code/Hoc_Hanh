"use client";

import { useState } from "react";
import Link from "next/link";
import { BackupModal } from "./BackupModal";

export function Navbar() {
  const [backupOpen, setBackupOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2 text-base font-bold tracking-tight text-white transition hover:text-sky-300"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-emerald-500 text-xs font-extrabold text-slate-950">
                PS
              </span>
              <span>Tự học Python &amp; SQL</span>
            </Link>

            <nav aria-label="Điều hướng chính" className="flex items-center gap-1 text-sm">
              <Link
                href="/tracks/python"
                className="rounded-lg px-3 py-1.5 font-medium text-slate-300 transition hover:bg-slate-800/80 hover:text-sky-300"
              >
                Python Track
              </Link>
              <Link
                href="/tracks/sql"
                className="rounded-lg px-3 py-1.5 font-medium text-slate-300 transition hover:bg-slate-800/80 hover:text-emerald-300"
              >
                SQL Track
              </Link>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setBackupOpen(true)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-500/60 hover:bg-slate-800 hover:text-white"
          >
            Sao lưu / Khôi phục dữ liệu (JSON)
          </button>
        </div>
      </header>

      <BackupModal isOpen={backupOpen} onClose={() => setBackupOpen(false)} />
    </>
  );
}
