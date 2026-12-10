"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";

export async function toggleFavoriteAction(form: FormData) {
  const u = await requireUser();
  const locationId = String(form.get("locationId") ?? "");
  const slug = String(form.get("slug") ?? "");
  await withUser(u.id, async (tx) => {
    const del = await tx`delete from favorites where user_id = ${u.id} and location_id = ${locationId} returning location_id`;
    if (!del.length) await tx`insert into favorites (user_id, location_id) values (${u.id}, ${locationId}) on conflict do nothing`;
  });
  revalidatePath(`/locations/${slug}`);
}
