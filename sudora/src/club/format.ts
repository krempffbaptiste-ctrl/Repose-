/** Dates métier : chaînes locales AAAA-MM-JJ, jamais converties en UTC. */
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parse = (s: string) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y!, m! - 1, d!); };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
/** Ajoute des mois calendaires ; le 31 janvier + 1 mois donne le dernier jour de février. */
export const addMonths = (s: string, n: number) => {
  const d = parse(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d);
};
const f = (o: Intl.DateTimeFormatOptions) => (s: string) => new Intl.DateTimeFormat("fr-FR", o).format(parse(s));
export const longDate = f({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const fullDate = f({ day: "numeric", month: "long", year: "numeric" });
export const shortDate = f({ day: "numeric", month: "short", year: "numeric" });
export const dayNum = f({ day: "numeric" });
export const monthShort = f({ month: "short" });
export const monthYear = f({ month: "long", year: "numeric" });
export const weekday = f({ weekday: "short" });
export const euro = (cents: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(cents / 100);
export const pct = (x: number) => new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 1 }).format(x);
export const hour = (t: string) => t.replace(":", " h ").replace(" h 00", " h");
