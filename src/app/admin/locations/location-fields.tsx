import type { TFn } from "@/i18n/translate";
import { Field, Select } from "@/components/ui/primitives";

/** Status + demo + explicit "really operating" confirmation (honesty rule). */
export function StatusFields({ t, status = "preparing", isDemo = false }: { t: TFn; status?: string; isDemo?: boolean }) {
  return (
    <>
      <Field label={t("admin.locations.status")} htmlFor="status">
        <Select id="status" name="status" defaultValue={status}>{["preparing", "demo", "partner", "open"].map((s) => <option key={s} value={s}>{t(`common.locationStatus.${s}`)}</option>)}</Select>
      </Field>
      <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" name="isDemo" defaultChecked={isDemo} className="h-4 w-4" />{t("admin.locations.isDemo")}</label>
      <label className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/5 p-3 text-sm md:col-span-2"><input type="checkbox" name="confirmOpen" className="mt-0.5 h-4 w-4" />{t("admin.locations.confirmOpen")}</label>
    </>
  );
}
