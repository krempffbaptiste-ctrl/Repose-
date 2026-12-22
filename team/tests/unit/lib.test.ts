import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toCsv, toIcs } from "@/lib/export";
import { leaveDays } from "@/lib/leave";
import { addDays, addMonths, isIsoDate, localDate, localTime, shiftInterval, weekStart, zoned } from "@/lib/time";
import { FEATURES } from "@/lib/features";
import { hasKey, translate, type Key } from "@/i18n";
import { M } from "@/i18n/messages";
import { totp, totpCounter, generateTotpSecret, decrypt, encrypt } from "@/server/crypto";
import { open, seal, sniff } from "@/server/documents";

describe("time", () => {
  it("converts local time across daylight-saving changes", () => {
    expect(zoned("2026-07-01", "09:00", "Europe/Paris").toISOString()).toBe("2026-07-01T07:00:00.000Z");
    expect(zoned("2026-12-01", "09:00", "Europe/Paris").toISOString()).toBe("2026-12-01T08:00:00.000Z");
    expect(zoned("2026-03-29", "08:00", "Europe/Paris").toISOString()).toBe("2026-03-29T06:00:00.000Z");
    expect(zoned("2026-06-01", "09:00", "America/New_York").toISOString()).toBe("2026-06-01T13:00:00.000Z");
  });
  it("round-trips and handles night shifts", () => {
    const { startsAt, endsAt } = shiftInterval("2026-06-30", "22:00", "06:00", "Europe/Paris");
    expect([localDate(startsAt, "Europe/Paris"), localTime(startsAt, "Europe/Paris"), localDate(endsAt, "Europe/Paris")]).toEqual(["2026-06-30", "22:00", "2026-07-01"]);
  });
  it("does calendar arithmetic", () => { expect(weekStart("2026-01-01")).toBe("2025-12-29"); expect(addDays("2028-02-28", 1)).toBe("2028-02-29"); expect(addMonths("2026-12-01", 1)).toBe("2027-01-01"); expect(isIsoDate("2026-02-30")).toBe(false); });
});
describe("leave days", () => {
  const h = new Set(["2026-05-01"]);
  it("excludes weekends and holidays, supports Mon-Sat and half days", () => {
    expect(leaveDays("2026-04-27", "2026-05-03", "mon_fri", h, false)).toBe(4);
    expect(leaveDays("2026-04-27", "2026-05-03", "mon_sat", h, false)).toBe(5);
    expect(leaveDays("2026-04-27", "2026-04-27", "mon_fri", h, true)).toBe(0.5);
    expect(leaveDays("2026-05-01", "2026-05-03", "mon_fri", h, false)).toBe(0);
  });
});
describe("exports", () => {
  it("neutralises spreadsheet formulas and quotes separators", () => { const c = toCsv(["a", "b"], [["=HYPERLINK(1)", 'x;"y"'], ["ok", -3]]); expect(c).toContain("'=HYPERLINK(1)"); expect(c).toContain('"x;""y"""'); expect(c).toContain("ok;-3"); });
  it("produces valid, folded iCalendar", () => { const ics = toIcs([{ id: "1", start: new Date("2026-06-01T07:00:00Z"), end: new Date("2026-06-01T15:00:00Z"), title: "Service, " + "é".repeat(80), location: "Site" }]); expect(ics).toContain("DTSTART:20260601T070000Z"); expect(ics).toContain("Service\\, "); expect(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true); });
});
describe("crypto", () => {
  it("encrypts documents bound to their id", () => { const b = Buffer.from("%PDF-secret"); const s = seal(b, "doc-1"); expect(s.includes(b)).toBe(false); expect(open(s, "doc-1").equals(b)).toBe(true); expect(() => open(s, "doc-2")).toThrow(); });
  it("recognises files by content", () => { expect(sniff(Buffer.from("%PDF-1.7"))).toBe("application/pdf"); expect(sniff(Buffer.from("<html><script>"))).toBeNull(); });
  it("checks TOTP and encrypts secrets", () => { const k = generateTotpSecret(); expect(totpCounter(k, totp(k))).not.toBeNull(); expect(totpCounter(k, "12345", 1_800_000_000_000) === null).toBe(true); expect(decrypt(encrypt(k, "x".repeat(32)), "x".repeat(32))).toBe(k); });
});
describe("i18n", () => {
  it("has non-empty FR and EN with the same parameters", () => { const p = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join(); for (const [k, [fr, en]] of Object.entries(M)) { expect(fr && en, k).toBeTruthy(); expect(p(fr), k).toBe(p(en)); } });
  it("translates every code the server can emit", () => {
    const src = (f: string) => readFileSync(f, "utf8"); const server = ["action", "admin", "analytics", "auth", "clock", "documents", "employees", "errors", "leave", "messages", "org", "planning", "workflows"].map((f) => src(`src/server/${f}.ts`)).join("\n") + src("src/app/actions.ts"); const db = src("db/migrations/0003_rbac_rls.sql") + src("db/migrations/0001_core.sql");
    const codes = [...server.matchAll(/DomainError\("(\w+)"\)/g), ...db.matchAll(/exception '([a-z_]+)' using/g)].map((m) => m[1]!); expect(codes.length).toBeGreaterThan(40);
    for (const c of new Set(codes)) expect(hasKey(`err.${c}`), c).toBe(true);
    const seedOf = (f: string) => src(f).split("insert into role_permissions")[1]!.split(";")[0]!;
    const roleSeed = seedOf("db/migrations/0003_rbac_rls.sql") + seedOf("db/migrations/0005_modules.sql");
    const perms = new Set([...roleSeed.matchAll(/'([a-z]+\.[a-z_]+)'/g)].map((m) => m[1]!));
    expect(perms.size).toBeGreaterThan(15);
    for (const perm of perms) expect(hasKey(`perm.${perm}`), perm).toBe(true);
    for (const [, r] of db.matchAll(/\('([a-z_]+)',\d+,(?:true|false)\)/g)) expect(hasKey(`role.${r}`), r).toBe(true);
    for (const [, s] of src("db/migrations/0004_reference_data.sql").matchAll(/"id":"(\w+)"/g)) expect(hasKey(`step.${s}`), s).toBe(true);
    for (const k of Object.keys(FEATURES)) expect(hasKey(`feature.${k}`), k).toBe(true);
  });
  it("interpolates", () => expect(translate("en", "home.hello" as Key, { name: "Ada" })).toBe("Hello Ada"));
  it("keeps docs/FEATURES_STATUS.md in step with the code", () => { const md = readFileSync("docs/FEATURES_STATUS.md", "utf8"); for (const [k, s] of Object.entries(FEATURES)) expect(md, k).toMatch(new RegExp(`\\| \`${k}\` \\| ${s} \\|`)); });
});
