import { describe, expect, it } from "vitest";
import { sql } from "@/server/db";
import { listLocations, tierStartingPrices } from "@/server/catalog";
import { createBooking } from "@/server/booking";
import { futureSlot, makeUser } from "./helpers";

describe("RIPOSE Essentiel tier", () => {
  it("lists Essentiel demo sites separately, all flagged as fictitious demos", async () => {
    const ess = await listLocations({ tier: "essentiel" });
    expect(ess.length).toBeGreaterThan(0);
    for (const l of ess) {
      expect(l.tier).toBe("essentiel");
      expect(l.is_demo).toBe(true);
      expect(l.status).toBe("demo");
    }
    const sig = await listLocations({ tier: "signature" });
    expect(sig.every((l) => l.tier === "signature")).toBe(true);
    expect(ess.length + sig.length).toBe((await listLocations()).length);
  });

  it("Essentiel sites offer only the simple services (no spa, health or coaching)", async () => {
    const ess = await listLocations({ tier: "essentiel" });
    const universes = new Set(ess.flatMap((l) => l.universes));
    for (const u of ["wellness", "health", "sport"]) expect(universes.has(u)).toBe(false);
  });

  it("Essentiel sites never show the Signature (premium) service descriptions", async () => {
    const { servicesAt } = await import("@/server/catalog");
    for (const l of await listLocations({ tier: "essentiel" })) {
      for (const s of await servicesAt(l.id)) expect(JSON.stringify(s.description), `${l.slug} ${s.key}`).not.toMatch(/premium|circadi|serviettes et produits fournis|towels and amenities included/i);
    }
  });

  it("starting prices come from price_rules hypotheses and are lower than Signature", async () => {
    const ess = await tierStartingPrices("essentiel");
    const sig = await tierStartingPrices("signature");
    for (const key of ["sleep.cabin", "access.shower", "work.desk", "bag.locker", "food.order"]) {
      expect(ess[key], key).toBeDefined();
      expect(ess[key]!.cents, key).toBeLessThan(sig[key]!.cents);
    }
    const [row] = await sql<{ n: number }[]>`select count(*)::int as n from price_rules pr join locations l on l.id = pr.location_id where l.tier = 'essentiel' and not pr.is_hypothesis`;
    expect(row!.n).toBe(0);
  });

  it("an Essentiel cabin is booked through the same engine, at the Essentiel price", async () => {
    const [loc] = await sql<{ id: string }[]>`select id from locations where slug = 'demo-essentiel-lyon-parking'`;
    const [svc] = await sql<{ id: string }[]>`select id from services where key = 'sleep.cabin'`;
    const [cabin] = await sql<{ id: string }[]>`select r.id from resources r join services s on s.id = r.service_id where r.location_id = ${loc!.id} and s.key = 'sleep.cabin' and r.category = 'standard' order by r.code limit 1`;
    const [rule] = await sql<{ amount_cents: number }[]>`select pr.amount_cents from price_rules pr join services s on s.id = pr.service_id where pr.location_id = ${loc!.id} and s.key = 'sleep.cabin' and pr.duration_min = 60`;
    const user = await makeUser("essentiel");
    const quote = await createBooking({ userId: user, locationId: loc!.id, items: [{ serviceId: svc!.id, resourceId: cabin!.id, startsAt: futureSlot(3, 10), durationMin: 60 }], dryRun: true });
    expect(quote.lines?.[0]?.unitCents).toBe(rule!.amount_cents);
    expect(quote.currency).toBe("EUR");
  });
});
