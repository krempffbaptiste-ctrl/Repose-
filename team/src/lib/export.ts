/** CSV for French/European Excel (BOM + semicolons). Cells that a spreadsheet would execute as formulas are neutralised. */
export function toCsv(header: string[], rows: (string | number | null)[][]): string {
  const cell = (v: string | number | null) => {
    if (typeof v === "number") return String(v);
    let s = v ?? "";
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
function fold(line: string) { // RFC 5545: 75 octets per line, never splitting a character
  const out: string[] = []; let cur = "", size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (size + n > 74) { out.push(cur); cur = " "; size = 1; }
    cur += ch; size += n;
  }
  return [...out, cur].join("\r\n");
}
export function toIcs(events: { id: string; start: Date; end: Date; title: string; location: string; note?: string | null }[], now = new Date()): string {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RIPOSE TEAM//Planning//FR", "CALSCALE:GREGORIAN",
    ...events.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.id}@ripose-team`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(e.start)}`, `DTEND:${stamp(e.end)}`,
      `SUMMARY:${esc(e.title)}`, `LOCATION:${esc(e.location)}`, ...(e.note ? [`DESCRIPTION:${esc(e.note)}`] : []), "END:VEVENT"]),
    "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
