/* Les prix de la carte doivent rester ceux de la base (scripts/seed.ts). Sort en erreur s'ils different. */
import { readFileSync } from "node:fs";
const lire = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), offres = JSON.parse(lire("../data/offres.json")), base = {};
for (const [, d, a, c] of lire("../../scripts/seed.ts").matchAll(/svc: "sleep\.cabin", dur: (\d+), amount: (\d+)(?:, cat: "(\w+)")?/g)) base[d + (c ?? "standard")] = +a;
const ecarts = offres.tarifs.flatMap((t) => ["standard", "premium"].filter((c) => base[t.duree_min + c] !== t[c]).map((c) => `${t.duree_min} min ${c} : carte ${t[c]}, base ${base[t.duree_min + c]}`));
if (ecarts.length || Object.keys(base).length !== offres.tarifs.length * 2 || !offres.hypothese) { console.error("Prix differents de la base :", ecarts); process.exit(1); } console.log("Prix identiques a la base :", Object.keys(base).length);
