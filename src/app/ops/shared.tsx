import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth";
import { opsLocations } from "@/server/ops";
import { Select } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import type { TFn } from "@/i18n/translate";

/** Resolve the location an ops page works on: must be one where the user holds one of `perms`. */
export async function opsContext(perms: string[], next: string, loc?: string) {
  const user = await requireUser(next);
  const locations = await opsLocations(user.id, perms);
  if (!locations.length) redirect("/forbidden");
  const current = locations.find((l) => l.id === loc) ?? locations[0]!;
  return { user, locations, current };
}

export function LocationPicker({ t, locations, current }: { t: TFn; locations: { id: string; name: string }[]; current: { id: string } }) {
  if (locations.length < 2) return null;
  return (
    <form method="get" className="mb-6 flex items-end gap-2">
      <label className="text-sm">{t("ops.location")}<Select name="loc" defaultValue={current.id} className="mt-1">{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select></label>
      <Button type="submit" variant="secondary">{t("common.actions.apply")}</Button>
    </form>
  );
}
