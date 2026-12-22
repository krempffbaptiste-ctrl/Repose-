/** Calendar helpers. Dates are "YYYY-MM-DD" strings; instants are Date objects; the unit's timezone links the two. */
export const DAY_MS = 86_400_000;
export const isIsoDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().startsWith(s);
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * DAY_MS).toISOString().slice(0, 10);
export const isoWeekday = (d: string) => new Date(d + "T00:00:00Z").getUTCDay() || 7;
export const weekStart = (d: string) => addDays(d, 1 - isoWeekday(d));
export const monthStart = (d: string) => d.slice(0, 8) + "01";
export const addMonths = (d: string, n: number) => { const [y, m] = d.split("-").map(Number); return new Date(Date.UTC(y!, m! - 1 + n, 1)).toISOString().slice(0, 10); };
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS);

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function parts(at: Date, tz: string) {
  let f = fmtCache.get(tz);
  if (!f) fmtCache.set(tz, (f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })));
  return Object.fromEntries(f.formatToParts(at).map((p) => [p.type, p.value])) as Record<string, string>;
}
export function localDate(at: Date, tz: string) { const p = parts(at, tz); return `${p.year}-${p.month}-${p.day}`; }
export function localTime(at: Date, tz: string) { const p = parts(at, tz); return `${p.hour}:${p.minute}`; }
export const today = (tz: string) => localDate(new Date(), tz);

/** Local wall-clock time → instant, correct across daylight-saving changes. */
export function zoned(date: string, time: string, tz: string): Date {
  const wall = Date.parse(`${date}T${time}:00Z`);
  let t = wall;
  for (let i = 0; i < 2; i++) {
    const p = parts(new Date(t), tz);
    t += wall - Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
  }
  return new Date(t);
}
/** Start + end times of a shift; an end earlier than the start means the next day (night shift). */
export function shiftInterval(date: string, start: string, end: string, tz: string) {
  return { startsAt: zoned(date, start, tz), endsAt: zoned(end <= start ? addDays(date, 1) : date, end, tz) };
}
export const hm = (minutes: number) => `${minutes < 0 ? "-" : ""}${Math.floor(Math.abs(minutes) / 60)}h${String(Math.abs(minutes) % 60).padStart(2, "0")}`;
export const fmtDate = (d: string, locale: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) => new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
export const fmtInstant = (at: Date, locale: string, tz: string, o: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }) => new Intl.DateTimeFormat(locale, { ...o, timeZone: tz }).format(at);
