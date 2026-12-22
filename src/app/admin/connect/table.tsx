import type { ReactNode } from "react";
/** Plain data table, scrollable with the keyboard on small screens. */
export function DataTable({ label, head, rows, empty }: { label: string; head: string[]; rows: { key: string; cells: ReactNode[] }[]; empty: string }) {
  if (!rows.length) return <p className="mt-6 text-muted">{empty}</p>;
  return (
    <div tabIndex={0} role="region" aria-label={label} className="mt-6 overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm"><thead><tr className="border-b border-border text-left text-muted">{head.map((h) => <th key={h} scope="col" className="whitespace-nowrap py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key} className="border-b border-border">{r.cells.map((c, i) => <td key={i} className="py-3 pr-4 align-top">{c}</td>)}</tr>)}</tbody></table>
    </div>
  );
}
