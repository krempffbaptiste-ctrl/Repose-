import { describe, expect, it } from "vitest";
import { localParse, parseDuration } from "@/server/ai/intent";

describe("local intent parser", () => {
  it("parses the reference French request", () => {
    const i = localParse("Mon avion décolle dans quatre heures. Je voudrais dormir 90 minutes, prendre une douche, manger et travailler une heure.");
    expect(i.deadlineMin).toBe(240);
    expect(i.needs).toEqual([
      { kind: "sleep", durationMin: 90 }, { kind: "shower", durationMin: null }, { kind: "food", durationMin: null }, { kind: "work", durationMin: 60 },
    ]);
    expect(i.medical).toBe(false);
  });
  it("parses English and durations", () => {
    const i = localParse("My train leaves in 3 hours, I want a 1h30 nap then a shower and leave my bags");
    expect(i.deadlineMin).toBe(180);
    expect(i.needs.map((n) => n.kind)).toEqual(["sleep", "shower", "locker"]);
    expect(i.needs[0]!.durationMin).toBe(90);
  });
  it("detects medical questions so the assistant redirects", () => {
    expect(localParse("j'ai mal à la tête, quel médicament ?").medical).toBe(true);
  });
  it("duration helper", () => {
    expect(parseDuration("deux heures et demie")).toBe(150);
    expect(parseDuration("half an hour")).toBe(30);
    expect(parseDuration("45 min")).toBe(45);
    expect(parseDuration("rien")).toBeNull();
  });
});
