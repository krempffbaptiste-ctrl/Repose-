/** Minimal accessible charts: one series, one hue (accent token), recessive axes, hover titles and a table fallback. */
export function ColumnChart({ data, format, title, caption, tableLabels }: { data: { label: string; value: number }[]; format: (v: number) => string; title: string; caption?: string; tableLabels: [string, string, string] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="rounded-2xl border border-border bg-surface p-5">
      <figcaption className="mb-1 font-medium">{title}</figcaption>
      {caption && <p className="mb-3 text-xs text-muted">{caption}</p>}
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border" aria-hidden><span className="absolute -top-2 right-0 bg-surface pl-1 text-[10px] text-muted">{format(max)}</span></div>
        <div className="flex h-44 items-end gap-[2px] pt-3" role="img" aria-label={title}>
          {data.map((d) => (
            <div key={d.label} className="group relative flex h-full flex-1 items-end" title={`${d.label} — ${format(d.value)}`}>
              <div className="w-full rounded-t-[4px] bg-accent transition-opacity group-hover:opacity-80" style={{ height: `${d.value ? Math.max(2, (d.value / max) * 100) : 0}%` }} />
              <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] text-background group-hover:block">{d.label} · {format(d.value)}</span>
            </div>
          ))}
        </div>
        <div className="mt-1 h-px bg-border" aria-hidden />
        <div className="mt-1 flex justify-between text-[10px] text-muted" aria-hidden>
          {data.length > 0 && [0, Math.floor((data.length - 1) / 2), data.length - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => <span key={i}>{data[i]!.label}</span>)}
        </div>
      </div>
      <DataTable rows={data.map((d) => [d.label, format(d.value)])} labels={tableLabels} />
    </figure>
  );
}

export function BarList({ data, format, title, tableLabels }: { data: { label: string; value: number; sub?: string }[]; format: (v: number) => string; title: string; tableLabels: [string, string, string] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="rounded-2xl border border-border bg-surface p-5">
      <figcaption className="mb-3 font-medium">{title}</figcaption>
      <ul className="space-y-2">
        {data.map((d) => (
          <li key={d.label} title={`${d.label} — ${format(d.value)}`}>
            <div className="flex justify-between text-sm"><span className="truncate">{d.label}{d.sub ? <span className="text-muted"> · {d.sub}</span> : null}</span><span className="tabular-nums">{format(d.value)}</span></div>
            <div className="mt-1 h-2 rounded-full bg-surface-2"><div className="h-2 rounded-full bg-accent" style={{ width: `${(d.value / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
      <DataTable rows={data.map((d) => [d.label, format(d.value)])} labels={tableLabels} />
    </figure>
  );
}

function DataTable({ rows, labels }: { rows: string[][]; labels: [string, string, string] }) {
  if (!rows.length) return null;
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted">{labels[0]}</summary>
      <table className="mt-2 w-full"><thead><tr className="text-left text-muted"><th className="py-1">{labels[1]}</th><th className="py-1 text-right">{labels[2]}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-border"><td className="py-1">{r[0]}</td><td className="py-1 text-right tabular-nums">{r[1]}</td></tr>)}</tbody></table>
    </details>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
