/** Reads a CSV exported by Excel or a payroll tool: BOM, ; or , or tab, quoted cells, both line endings. */
export function parseCsv(input: string): string[][] {
  const s = input.replace(/^\uFEFF/, ""), first = s.slice(0, s.search(/\r?\n|$/));
  const sep = [";", "\t", ","].map((c) => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  const end = () => { row.push(cell.trim()); cell = ""; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (quoted) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"' && cell.trim() === "") { quoted = true; cell = ""; }
    else if (c === sep) end();
    else if (c === "\n") { end(); rows.push(row); row = []; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { end(); rows.push(row); }
  return rows.filter((r) => r.some(Boolean));
}
export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** 2026-03-01, 01/03/2026 and 01.03.2026 are accepted. */
export function toIso(s: string): string | null {
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s); const iso = m ? `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}` : s;
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(Date.parse(iso)) && new Date(iso + "T00:00:00Z").toISOString().slice(0, 10) === iso ? iso : null;
}
