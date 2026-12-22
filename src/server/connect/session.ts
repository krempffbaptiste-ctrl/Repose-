import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser, getPendingMfaUserId, type CurrentUser } from "../auth";
import { memberships, type Membership } from "./space";

export const ESTABLISHMENT_COOKIE = "ripose_connect_est";

export async function requireConnectUser(next?: string): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (u) return u;
  const back = encodeURIComponent(next ?? (await headers()).get("x-pathname") ?? "/connect/espace");
  if (await getPendingMfaUserId()) redirect(`/auth/mfa?next=${back}`);
  redirect(`/connect/connexion?next=${back}`);
}

export type Space = { user: CurrentUser; all: Membership[]; current: Membership | null; buyer: boolean };
/** Signed-in user + the establishment being viewed (cookie choice, checked against real memberships). */
export const getSpace = cache(async (): Promise<Space> => {
  const user = await requireConnectUser();
  const all = await memberships(user.id);
  const chosen = (await cookies()).get(ESTABLISHMENT_COOKIE)?.value;
  const current = all.find((m) => m.customer_id === chosen) ?? all[0] ?? null;
  return { user, all, current, buyer: current !== null && current.role !== "member" };
});
/** Space sections reserved for owners and managers. */
export async function requireBuyer() {
  const s = await getSpace();
  if (!s.current || !s.buyer) redirect("/connect/espace");
  return { ...s, current: s.current };
}
