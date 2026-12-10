"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth";
import { BookingError } from "@/server/booking";
import { acceptInvitation, inviteMember, updateMember } from "@/server/corporate";
import { rateLimit } from "@/server/rate-limit";
import { minorUnitDigits } from "@/lib/utils";

const uuid = z.string().uuid();

/** "150" or "150,50" in major units → minor units; empty → null (no limit). */
function parseAllowance(v: FormDataEntryValue | null, currency: string): number | null | undefined {
  const s = String(v ?? "").trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 100000) return undefined;
  return Math.round(n * 10 ** minorUnitDigits(currency));
}

function back(corpId: string, q: string): never {
  redirect(`/corporate?id=${corpId}&${q}`);
}

export async function inviteAction(form: FormData) {
  const user = await requireUser("/corporate");
  const corpId = uuid.parse(form.get("corp"));
  const email = z.string().trim().toLowerCase().email().max(254).safeParse(form.get("email"));
  const allowance = parseAllowance(form.get("allowance"), String(form.get("currency") ?? "EUR"));
  if (!email.success || allowance === undefined) back(corpId, "error=invalid_items");
  if (!(await rateLimit(`corp-invite:${user.id}`, 30, 3600))) back(corpId, "error=rateLimited");
  try { await inviteMember(user.id, corpId, email.data, allowance); }
  catch (e) { back(corpId, `error=${e instanceof BookingError ? e.code : "generic"}`); }
  revalidatePath("/corporate");
  back(corpId, "invited=1");
}

export async function updateMemberAction(form: FormData) {
  const user = await requireUser("/corporate");
  const corpId = uuid.parse(form.get("corp"));
  const memberId = uuid.parse(form.get("member"));
  const remove = form.get("op") === "remove";
  const allowance = remove ? null : parseAllowance(form.get("allowance"), String(form.get("currency") ?? "EUR"));
  if (allowance === undefined) back(corpId, "error=invalid_items");
  try { await updateMember(user.id, corpId, memberId, remove ? { remove: true } : { allowanceCents: allowance }); }
  catch (e) { back(corpId, `error=${e instanceof BookingError ? e.code : "generic"}`); }
  revalidatePath("/corporate");
  back(corpId, "updated=1");
}

export async function acceptInvitationAction(form: FormData) {
  const token = z.string().min(20).max(200).safeParse(form.get("token"));
  const user = await requireUser(`/corporate/join?token=${encodeURIComponent(String(form.get("token") ?? ""))}`);
  if (!token.success || !(await rateLimit(`corp-join:${user.id}`, 10, 3600))) redirect("/corporate/join?invalid=1");
  const corpId = await acceptInvitation(user.id, user.email, token.data);
  if (!corpId) redirect("/corporate/join?invalid=1");
  redirect(`/corporate?id=${corpId}&joined=1`);
}
