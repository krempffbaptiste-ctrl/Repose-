import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { messages } from "@/i18n/messages";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}
function has(dict: unknown, key: string) {
  let cur: unknown = dict;
  for (const part of key.split(".")) {
    if (!cur || typeof cur !== "object" || !(part in cur)) return false;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === "string";
}
function flatten(d: unknown, prefix = ""): string[] {
  if (typeof d === "string") return [prefix];
  return Object.entries(d as Record<string, unknown>).flatMap(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k));
}

describe("i18n coverage", () => {
  const src = files(join(__dirname, "../../src"));
  // literal keys only: t("ns.key") / t('ns.key'); dynamic template keys are covered by typed message shapes
  const used = new Map<string, string>();
  for (const f of src) for (const m of readFileSync(f, "utf8").matchAll(/\bt\(\s*["']([a-z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)+)["']/g)) used.set(m[1]!, f);

  it("finds a meaningful number of keys", () => expect(used.size).toBeGreaterThan(300));

  it("every literal key used in the code exists in English", () => {
    const missing = [...used].filter(([k]) => !has(messages.en, k)).map(([k, f]) => `${k} (${f.split("/src/")[1]})`);
    expect(missing).toEqual([]);
  });

  it("French has exactly the English keys", () => {
    const en = new Set(flatten(messages.en)), fr = new Set(flatten(messages.fr));
    expect([...en].filter((k) => !fr.has(k))).toEqual([]);
    expect([...fr].filter((k) => !en.has(k))).toEqual([]);
  });

  it("interpolation placeholders match between English and French", () => {
    const ph = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
    const get = (d: unknown, k: string) => k.split(".").reduce<unknown>((c, p) => (c as Record<string, unknown>)[p], d) as string;
    const bad = flatten(messages.en).filter((k) => ph(get(messages.en, k)) !== ph(get(messages.fr, k)));
    expect(bad).toEqual([]);
  });
});
