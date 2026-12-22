import { norm, parseCsv, toIso } from "./csv";
export const IMPORT_COLUMNS = ["firstName", "lastName", "email", "job", "family", "unit", "manager", "hireDate", "contract", "contractEnd", "hours", "number", "paidBalance"] as const;
export type Column = (typeof IMPORT_COLUMNS)[number];
const REQUIRED: Column[] = ["firstName", "lastName", "job", "unit", "hireDate", "contract", "hours"];
const ALIASES: Record<Column, string[]> = {
  firstName: ["prenom", "first name"], lastName: ["nom", "last name", "nom de famille"], email: ["email", "e mail professionnel", "e mail", "courriel", "email professionnel", "work email"], job: ["poste", "fonction", "job title"],
  family: ["famille", "famille de metier", "job family"], unit: ["unite", "site", "etablissement", "unit"], manager: ["responsable", "manager"], hireDate: ["date embauche", "date d embauche", "date entree", "hire date"],
  contract: ["contrat", "type contrat", "type de contrat", "contract"], contractEnd: ["fin contrat", "fin de contrat", "contract end"], hours: ["heures hebdo", "heures par semaine", "weekly hours"], number: ["matricule", "employee number"], paidBalance: ["solde cp", "conges payes", "paid leave balance"],
};
const CONTRACTS: Record<string, string> = { cdi: "permanent", permanent: "permanent", cdd: "fixed_term", "fixed term": "fixed_term", apprentissage: "apprenticeship", alternance: "apprenticeship", apprenticeship: "apprenticeship", stage: "internship", internship: "internship", interim: "temporary", temporary: "temporary" };
const FAMILIES: Record<string, string> = { securite: "security", security: "security", vente: "sales", sales: "sales", commerce: "sales", mediation: "mediation", operations: "operations", exploitation: "operations", management: "management", encadrement: "management", support: "support", autre: "other", other: "other" };

export type ImportRow = { line: number; firstName: string; lastName: string; email: string | null; job: string; family: string; unit: string; manager: string | null; hireDate: string; contract: string; contractEnd: string | null; weeklyMinutes: number; number: string | null; paidBalance: number | null };
export type ImportIssue = { line: number; code: string; value?: string };
export const MAX_ROWS = 1000;
/** Everything that can be checked without the database. Line numbers are those of the spreadsheet (header = 1). */
export function readImport(text: string): { rows: ImportRow[]; issues: ImportIssue[]; total: number } {
  const [head, ...body] = parseCsv(text); const issues: ImportIssue[] = [];
  if (!head || !body.length) return { rows: [], issues: [{ line: 1, code: "empty" }], total: 0 };
  if (body.length > MAX_ROWS) return { rows: [], issues: [{ line: 1, code: "too_many", value: String(MAX_ROWS) }], total: body.length };
  const at = new Map<Column, number>();
  head.forEach((h, i) => { const c = IMPORT_COLUMNS.find((k) => ALIASES[k].includes(norm(h))); if (c && !at.has(c)) at.set(c, i); else if (h) issues.push({ line: 1, code: "unknown_column", value: h }); });
  for (const c of REQUIRED) if (!at.has(c)) issues.push({ line: 1, code: "missing_column", value: ALIASES[c][0]! });
  if (issues.length) return { rows: [], issues, total: body.length };
  const rows: ImportRow[] = []; const seen = new Map<string, number>();
  body.forEach((cells, i) => {
    const line = i + 2, before = issues.length, bad = (code: string, value?: string) => issues.push({ line, code, value });
    const get = (c: Column) => (at.has(c) ? (cells[at.get(c)!] ?? "").trim() : "");
    for (const c of REQUIRED) if (!get(c)) bad("required", ALIASES[c][0]!);
    for (const c of ["firstName", "lastName"] as const) if (get(c).length > 80) bad("too_long", ALIASES[c][0]!);
    if (get("job").length > 120) bad("too_long", ALIASES.job[0]!);
    const email = get("email").toLowerCase() || null; if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad("email", email);
    const hireDate = toIso(get("hireDate")); if (get("hireDate") && !hireDate) bad("date", get("hireDate"));
    const end = get("contractEnd"), contractEnd = end ? toIso(end) : null; if (end && !contractEnd) bad("date", end);
    const contract = CONTRACTS[norm(get("contract"))]; if (get("contract") && !contract) bad("contract", get("contract"));
    if (contract && contract !== "permanent" && !end) bad("end_required"); if (contractEnd && hireDate && contractEnd < hireDate) bad("end_before");
    const family = get("family") ? FAMILIES[norm(get("family"))] : "other"; if (!family) bad("family", get("family"));
    const n = (s: string) => (/^\d+([.,]\d+)?$/.test(s) ? Number(s.replace(",", ".")) : NaN);
    const hours = n(get("hours")); if (get("hours") && !(hours >= 0 && hours <= 60)) bad("hours", get("hours"));
    const paid = get("paidBalance") ? n(get("paidBalance")) : null; if (paid !== null && !(paid >= 0 && paid <= 200)) bad("balance", get("paidBalance"));
    const number = get("number") || null; if (number && !/^[\w./-]{1,40}$/.test(number)) bad("number", number);
    for (const [k, v] of [["email", email], ["number", number]] as const) if (v) { const key = `${k}:${v}`; if (seen.has(key)) bad("duplicate", v); seen.set(key, line); }
    if (issues.length === before) rows.push({ line, firstName: get("firstName"), lastName: get("lastName"), email, job: get("job"), family: family!, unit: get("unit"), manager: get("manager") || null, hireDate: hireDate!, contract: contract!, contractEnd: contract === "permanent" ? null : contractEnd, weeklyMinutes: Math.round(hours * 60), number, paidBalance: paid });
  });
  return { rows, issues, total: body.length };
}
export const IMPORT_TEMPLATE_HEAD = ["Prénom", "Nom", "E-mail professionnel", "Poste", "Famille de métier", "Unité", "Responsable", "Date d'embauche", "Type de contrat", "Fin de contrat", "Heures hebdo", "Matricule", "Solde CP"];
