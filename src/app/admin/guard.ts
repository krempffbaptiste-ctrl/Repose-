import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth";
import { myPerms } from "@/server/admin";

/** Page-level guard: the user must hold at least one of `perms` (any scope). RLS still restricts every row. */
export async function guard(perms: string[], next: string) {
  const user = await requireUser(next);
  const held = await myPerms(user.id, perms);
  if (!held.size) redirect("/forbidden");
  return { user, held };
}
