import "server-only";
import { withUser } from "./db";
import { hasPerm } from "./auth";
import { audit } from "./audit";
import { notify } from "./notify";
import { BookingError } from "./booking";

export type PendingPractitioner = {
  id: string; display_name: string; profession: string; verification_status: string; is_demo: boolean; created_at: Date; location_name: string | null;
  documents: { id: string; document_kind: string; registry_ref: string | null; status: string; notes: string | null }[];
};

/** Practitioners awaiting a qualification decision (requires `practitioners.verify`). No health data involved. */
export async function listPendingPractitioners(actorId: string): Promise<PendingPractitioner[]> {
  if (!(await hasPerm(actorId, "practitioners.verify"))) throw new BookingError("forbidden");
  return withUser(actorId, (tx) => tx<PendingPractitioner[]>`
    select p.id, p.display_name, p.profession, p.verification_status, p.is_demo, p.created_at, l.name as location_name,
      coalesce((select json_agg(json_build_object('id', v.id, 'document_kind', v.document_kind, 'registry_ref', v.registry_ref, 'status', v.status, 'notes', v.notes) order by v.created_at)
        from practitioner_verifications v where v.practitioner_id = p.id), '[]'::json) as documents
    from practitioners p left join locations l on l.id = p.location_id
    where p.verification_status in ('pending','suspended') order by p.created_at`);
}

/**
 * Record a human verification decision (diploma / registry check done outside the platform, e.g. RPPS/ADELI lookup).
 * Only `verified` profiles are publicly listed and bookable.
 */
export async function verifyPractitioner(actorId: string, practitionerId: string, decision: "verified" | "rejected", note?: string): Promise<void> {
  if (!["verified", "rejected"].includes(decision)) throw new BookingError("invalid_items");
  if (!(await hasPerm(actorId, "practitioners.verify"))) throw new BookingError("forbidden");
  const userId = await withUser(actorId, async (tx) => {
    const [p] = await tx<{ user_id: string | null }[]>`update practitioners set verification_status = ${decision} where id = ${practitionerId} returning user_id`;
    if (!p) throw new BookingError("forbidden_action");
    await tx`update practitioner_verifications set status = ${decision}, reviewed_by = ${actorId}, reviewed_at = now(), notes = coalesce(${note?.slice(0, 1000) ?? null}, notes)
      where practitioner_id = ${practitionerId} and status = 'pending'`;
    return p.user_id;
  });
  await audit({ actorId, action: `practitioner.${decision}`, entity: "practitioner", entityId: practitionerId, metadata: { note: note?.slice(0, 200) ?? null } });
  if (userId) await notify(userId, { kind: "practitioner_verification", title: { fr: "Vérification de votre profil", en: "Profile verification" }, body: decision === "verified" ? { fr: "Votre profil est vérifié et visible.", en: "Your profile is verified and visible." } : { fr: "Votre dossier n'a pas pu être validé. Contactez l'équipe RIPOSE.", en: "Your application could not be validated. Please contact the RIPOSE team." }, link: "/pro" });
}
