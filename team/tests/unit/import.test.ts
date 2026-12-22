import { describe, expect, it } from "vitest";
import { parseCsv, toIso } from "@/lib/csv";
import { IMPORT_TEMPLATE_HEAD, readImport } from "@/lib/import";
import { translate } from "@/i18n";
import { parseQuiz } from "@/lib/quiz";

describe("csv", () => {
  it("reads Excel exports", () => {
    expect(parseCsv('\uFEFFNom;Note\r\n"Du""pont";"a;b\nc"\r\n\r\n')).toEqual([["Nom", "Note"], ['Du"pont', "a;b\nc"]]);
    expect(parseCsv("a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("accepts French dates and refuses impossible ones", () => { expect(toIso("1/3/2026")).toBe("2026-03-01"); expect(toIso("31/02/2026")).toBeNull(); expect(toIso("2026-13-01")).toBeNull(); expect(toIso("hier")).toBeNull(); });
});
const HEAD = "Prénom;Nom;E-mail professionnel;Poste;Unité;Date d'embauche;Type de contrat;Fin de contrat;Heures hebdo";
describe("import file", () => {
  it("recognises every column of its own template", () => expect(readImport(`${IMPORT_TEMPLATE_HEAD.join(";")}\nA;B;;Agent;autre;Site;;2026-01-05;CDI;;35;;`)).toMatchObject({ issues: [], rows: [{ firstName: "A" }] }));
  it("normalises a correct row", () => { const r = readImport(`${HEAD}\nCamille;Exemple;C@Demo.example;Agent;Site;05/01/2026;CDI;;35,5`); expect(r.issues).toEqual([]); expect(r.rows[0]).toMatchObject({ line: 2, email: "c@demo.example", hireDate: "2026-01-05", contract: "permanent", weeklyMinutes: 2130, family: "other" }); });
  it("lists every problem with its line", () => {
    const r = readImport(`${HEAD}\nA;B;x;Agent;Site;2026-02-30;CDD;;99\nC;D;d@d.example;Agent;Site;2026-01-01;CDI;;35\nE;F;d@d.example;;Site;2026-01-01;CDI;;35`);
    expect(r.issues.filter((i) => i.line === 2).map((i) => i.code).sort()).toEqual(["date", "email", "end_required", "hours"]);
    expect(r.issues.filter((i) => i.line === 4).map((i) => i.code).sort()).toEqual(["duplicate", "required"]); expect(r.rows).toHaveLength(1);
  });
  it("explains missing or unknown columns", () => expect(readImport("Prénom;Truc\na;b").issues.map((i) => i.code)).toEqual(expect.arrayContaining(["unknown_column", "missing_column"])));
});
it("writes numbers the way each language does", () => { expect(translate("fr", "leave.days", { days: 29.16 })).toContain("29,16"); expect(translate("en", "leave.days", { days: 29.16 })).toContain("29.16"); });
it("reads a quiz and refuses ambiguous ones", () => {
  expect(parseQuiz("Q1 ?\n- non\n* oui\n\nQ2 ?\n* a\n- b")).toEqual({ questions: [{ q: "Q1 ?", options: ["non", "oui"] }, { q: "Q2 ?", options: ["a", "b"] }], key: [1, 0] });
  expect(parseQuiz("")).toEqual({ questions: [], key: [] }); for (const bad of ["Q\n* a\n* b", "Q\n- a\n- b", "Q\n* a", "* a\n- b"]) expect(parseQuiz(bad), bad).toBeNull();
});
