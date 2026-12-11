import type { DialectNote } from "@/types/curriculum";

export interface DialectComparisonBoxProps {
  dialectNotes?: DialectNote[];
}

export function DialectComparisonBox({ dialectNotes }: DialectComparisonBoxProps) {
  if (!dialectNotes || dialectNotes.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Đối chiếu SQL Dialect"
      className="overflow-hidden rounded-2xl border border-emerald-500/30 bg-slate-900/80"
    >
      <div className="border-b border-emerald-500/20 bg-emerald-950/30 px-5 py-3.5">
        <h2 className="text-base font-semibold text-emerald-200">
          Đối chiếu Dialect (DuckDB vs MySQL vs T-SQL)
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Trình chấm chạy trên DuckDB-Wasm; bảng dưới giúp bạn nhận biết khác biệt cú pháp khi làm
          việc thực tế với MySQL và SQL Server (T-SQL).
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/70 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <th className="px-4 py-3">Chủ đề</th>
              <th className="px-4 py-3 text-emerald-300">DuckDB-Wasm</th>
              <th className="px-4 py-3 text-sky-300">MySQL</th>
              <th className="px-4 py-3 text-amber-300">T-SQL</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {dialectNotes.map((note, idx) => (
              <tr key={`${note.topic}-${idx}`} className="align-top hover:bg-slate-800/30">
                <td className="px-4 py-3 font-medium text-slate-100">{note.topic}</td>
                <td className="px-4 py-3 font-mono text-xs leading-relaxed text-emerald-200/95">
                  {note.duckdb}
                </td>
                <td className="px-4 py-3 font-mono text-xs leading-relaxed text-sky-200/95">
                  {note.mysql}
                </td>
                <td className="px-4 py-3 font-mono text-xs leading-relaxed text-amber-200/95">
                  {note.tsql ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
