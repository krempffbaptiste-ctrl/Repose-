import { afterAll, describe, expect, it } from "vitest";
import { sql, withUser } from "@/server/db";
import { BookingError } from "@/server/booking";
import { bookAppointment, cancelAppointment, practitionerAgenda, practitionerSlots, recordHealthConsent } from "@/server/health";
import { listPendingPractitioners, verifyPractitioner } from "@/server/practitioners";
import { makeUser, userByEmail } from "./helpers";

const created: string[] = [];
afterAll(async () => {
  if (created.length) await sql`update appointments set status = 'cancelled', cancelled_at = now() where id in ${sql(created)}`;
});

async function demoPractitioner(profession: string) {
  const [p] = await sql<{ id: string; timezone: string }[]>`select p.id, l.timezone from practitioners p join locations l on l.id = p.location_id where p.profession = ${profession} and p.is_demo limit 1`;
  return p!;
}
/** A random free slot in the next 25 days (avoids collisions between test runs). */
async function randomFreeSlot(practitionerId: string, tz: string) {
  const days = Array.from({ length: 25 }, (_, i) => i + 2).sort(() => Math.random() - 0.5);
  for (const d of days) {
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() + d * 86_400_000));
    const slots = await practitionerSlots(practitionerId, date);
    if (slots.length) return slots[Math.floor(Math.random() * slots.length)]!;
  }
  throw new Error("no free slot");
}
async function patient(tag: string) {
  const u = await makeUser(tag);
  await recordHealthConsent(u, true);
  return u;
}

describe("RIPOSE HEALTH appointments", () => {
  it("requires explicit health consent before booking", async () => {
    const physio = await demoPractitioner("physiotherapist");
    const slot = await randomFreeSlot(physio.id, physio.timezone);
    const u = await makeUser("noconsent");
    await expect(bookAppointment(u, physio.id, slot.start)).rejects.toMatchObject({ code: "consent_required" });
  });

  it("lets only one of several concurrent patients book the same slot", async () => {
    const physio = await demoPractitioner("physiotherapist");
    const slot = await randomFreeSlot(physio.id, physio.timezone);
    const users = await Promise.all([patient("h1"), patient("h2"), patient("h3")]);
    const results = await Promise.allSettled(users.map((u) => bookAppointment(u, physio.id, slot.start)));
    const ok = results.filter((r) => r.status === "fulfilled") as PromiseFulfilledResult<string>[];
    created.push(...ok.map((r) => r.value));
    expect(ok).toHaveLength(1);
    for (const r of results.filter((r) => r.status === "rejected") as PromiseRejectedResult[]) {
      expect(r.reason).toBeInstanceOf(BookingError);
      expect((r.reason as BookingError).code).toBe("slot_unavailable");
    }
    // the slot is no longer offered
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: physio.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(slot.start);
    expect((await practitionerSlots(physio.id, date)).some((s) => s.start.getTime() === slot.start.getTime())).toBe(false);
  });

  it("rejects a start time that is not an offered slot", async () => {
    const physio = await demoPractitioner("physiotherapist");
    const u = await patient("h4");
    const slot = await randomFreeSlot(physio.id, physio.timezone);
    await expect(bookAppointment(u, physio.id, new Date(slot.start.getTime() + 7 * 60_000))).rejects.toMatchObject({ code: "slot_unavailable" });
  });

  it("hides appointments from admins, employers and front desk; practitioners see only their own", async () => {
    const physio = await demoPractitioner("physiotherapist");
    const psy = await demoPractitioner("psychologist");
    const u = await patient("h5");
    const a1 = await bookAppointment(u, physio.id, (await randomFreeSlot(physio.id, physio.timezone)).start);
    const a2 = await bookAppointment(u, psy.id, (await randomFreeSlot(psy.id, psy.timezone)).start);
    created.push(a1, a2);

    for (const email of ["admin@demo.ripose.ai", "founder@demo.ripose.ai", "corporate@demo.ripose.ai", "frontdesk@demo.ripose.ai", "manager@demo.ripose.ai", "accountant@demo.ripose.ai"]) {
      const id = await userByEmail(email);
      const rows = await withUser(id, (tx) => tx`select id from appointments where id in (${a1}, ${a2})`);
      expect(rows, email).toHaveLength(0);
    }
    const pracUser = await userByEmail("practitioner@demo.ripose.ai"); // linked to the demo physiotherapist
    const seen = await withUser(pracUser, (tx) => tx<{ id: string }[]>`select id from appointments where id in (${a1}, ${a2})`);
    expect(seen.map((r) => r.id)).toEqual([a1]);
    const agenda = await practitionerAgenda(pracUser, new Date(), new Date(Date.now() + 40 * 86_400_000));
    expect(agenda.some((a) => a.id === a1)).toBe(true);
    expect(agenda.some((a) => a.id === a2)).toBe(false);
    expect(Object.keys(agenda[0]!)).not.toContain("patient_id");
    // the patient sees both
    expect(await withUser(u, (tx) => tx`select id from appointments where id in (${a1}, ${a2})`)).toHaveLength(2);
  });

  it("lets the patient cancel, but not another user", async () => {
    const physio = await demoPractitioner("physiotherapist");
    const u = await patient("h6");
    const other = await patient("h7");
    const id = await bookAppointment(u, physio.id, (await randomFreeSlot(physio.id, physio.timezone)).start);
    created.push(id);
    await expect(cancelAppointment(other, id)).rejects.toMatchObject({ code: "not_cancellable" });
    await cancelAppointment(u, id);
    const [a] = await sql<{ status: string }[]>`select status from appointments where id = ${id}`;
    expect(a!.status).toBe("cancelled");
  });
});

describe("practitioner verification", () => {
  it("is restricted to practitioners.verify and audited; pending profiles are not bookable", async () => {
    const [loc] = await sql<{ id: string }[]>`select id from locations where slug = 'demo-lyon-campus'`;
    const [p] = await sql<{ id: string }[]>`insert into practitioners (profession, display_name, location_id, fee_cents, verification_status, is_demo) values ('dietitian', 'Test Pending', ${loc!.id}, 5000, 'pending', true) returning id`;
    await sql`insert into practitioner_verifications (practitioner_id, document_kind, registry_ref) values (${p!.id}, 'diploma', 'TEST')`;
    await sql`insert into practitioner_availability (practitioner_id, location_id, weekday, start_time, end_time) select ${p!.id}, ${loc!.id}, d, '09:00', '17:00' from generate_series(1,7) d`;
    const u = await patient("h8");
    const date = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    expect(await practitionerSlots(p!.id, date)).toHaveLength(0);

    const client = await userByEmail("client@demo.ripose.ai");
    await expect(listPendingPractitioners(client)).rejects.toMatchObject({ code: "forbidden" });
    await expect(verifyPractitioner(client, p!.id, "verified")).rejects.toMatchObject({ code: "forbidden" });

    const admin = await userByEmail("admin@demo.ripose.ai");
    expect((await listPendingPractitioners(admin)).some((x) => x.id === p!.id)).toBe(true);
    await verifyPractitioner(admin, p!.id, "verified", "registry checked (test)");
    const [after] = await sql<{ verification_status: string }[]>`select verification_status from practitioners where id = ${p!.id}`;
    expect(after!.verification_status).toBe("verified");
    const [log] = await sql<{ n: number }[]>`select count(*)::int as n from audit_logs where entity_id = ${p!.id} and action = 'practitioner.verified'`;
    expect(log!.n).toBe(1);
    expect((await practitionerSlots(p!.id, date)).length).toBeGreaterThan(0);
    expect(u).toBeTruthy();
    // cleanup: hide the test practitioner again
    await sql`delete from practitioners where id = ${p!.id}`; // cleanup (cascades availability/verifications)
  });
});
