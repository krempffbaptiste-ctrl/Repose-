/** Timezone helpers without external deps (Intl based). */
const dtfCache = new Map<string, Intl.DateTimeFormat>();
function dtf(timeZone: string) {
  let f = dtfCache.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" });
    dtfCache.set(timeZone, f);
  }
  return f;
}
export type LocalParts = { year: number; month: number; day: number; hour: number; minute: number; weekday: number /*1=Mon..7=Sun*/ };
const WD: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
export function localParts(date: Date, timeZone: string): LocalParts {
  const p = Object.fromEntries(dtf(timeZone).formatToParts(date).map((x) => [x.type, x.value]));
  return { year: +p.year!, month: +p.month!, day: +p.day!, hour: +p.hour! % 24, minute: +p.minute!, weekday: WD[p.weekday!] ?? 1 };
}
function tzOffsetMs(date: Date, timeZone: string) {
  const p = localParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, date.getUTCSeconds());
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}
/** Convert a wall-clock time in `timeZone` to a UTC Date. */
export function zonedToUtc(dateStr: string /*YYYY-MM-DD*/, timeStr: string /*HH:MM*/, timeZone: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number) as [number, number, number];
  const [hh, mm] = timeStr.split(":").map(Number) as [number, number];
  const guess = new Date(Date.UTC(y, m - 1, d, hh, mm));
  const off1 = tzOffsetMs(guess, timeZone);
  const t = new Date(guess.getTime() - off1);
  const off2 = tzOffsetMs(t, timeZone);
  return off1 === off2 ? t : new Date(guess.getTime() - off2);
}
export function localDateStr(date: Date, timeZone: string) {
  const p = localParts(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}
export function minutesOfDay(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return h * 60 + m;
}
export const addMinutes = (d: Date, min: number) => new Date(d.getTime() + min * 60_000);
/** Calendar arithmetic on a YYYY-MM-DD string (no timezone involved). */
export function shiftDateStr(dateStr: string, days: number) {
  const [y, m, d] = dateStr.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
