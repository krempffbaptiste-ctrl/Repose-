import { describe, expect, it } from "vitest";
import { sql } from "@/server/db";
import { buildPlan } from "@/server/ai/planner";

const SLUG = "demo-paris-airport";

describe("AI planner — group sessions (#19)", () => {
  it("flags a class that ends after the departure deadline instead of proposing it as bookable", async () => {
    const [s] = await sql<{ starts_at: Date }[]>`
      select cs.starts_at from class_sessions cs join services sv on sv.id = cs.service_id join locations l on l.id = cs.location_id
      where l.slug = ${SLUG} and sv.universe = 'wellness' and cs.status = 'scheduled' and cs.starts_at > now() + interval '1 hour'
      order by cs.starts_at limit 1`;
    expect(s).toBeTruthy();
    const now = new Date(s!.starts_at.getTime() - 20 * 60_000);
    // 60 min before boarding, 30 min margin → everything must end within 30 min: no class fits
    const tight = await buildPlan({ needs: [{ kind: "wellness", durationMin: null }], deadlineMin: 60, place: null, medical: false }, SLUG, now);
    const step = tight!.steps.find((x) => x.kind === "wellness")!;
    expect(new Date(step.end).getTime()).toBeGreaterThan(now.getTime() + 30 * 60_000);
    expect(step.issue).toBe("after_deadline");
    expect(step.bookable).toBe(false);

    // with plenty of time the same class is proposed, and only as bookable when it has a price
    const loose = await buildPlan({ needs: [{ kind: "wellness", durationMin: null }], deadlineMin: 600, place: null, medical: false }, SLUG, now);
    const ok = loose!.steps.find((x) => x.kind === "wellness")!;
    expect(ok.issue === null || ok.issue === "on_site").toBe(true);
    expect(ok.bookable).toBe(ok.priceCents != null);
  });
});

describe("AI planner — location from the message (#5)", () => {
  it("plans at the place named anywhere in the text and says how it was chosen", async () => {
    const intent = { needs: [{ kind: "sleep" as const, durationMin: 90 }, { kind: "shower" as const, durationMin: null }], deadlineMin: 240, place: null, medical: false };
    const p = await buildPlan(intent, null, new Date(), "My flight leaves in four hours from Paris airport. I want to sleep 90 minutes and shower.");
    expect(p!.location.slug).toBe("demo-paris-airport");
    expect(p!.placeMatch).toBe("recognised");
    const auto = await buildPlan(intent, null, new Date(), "I want to sleep 90 minutes and shower.");
    expect(auto!.placeMatch).toBe("auto");
    const chosen = await buildPlan(intent, "demo-geneva-center", new Date(), "from Paris airport");
    expect(chosen!.location.slug).toBe("demo-geneva-center");
    expect(chosen!.placeMatch).toBe("selected");
  });
});
