import { cookies } from "next/headers";
import { authenticateKiosk } from "@/server/clock";
import { getI18n } from "@/i18n/server";
import { ActionForm } from "@/components/forms";
import { Field } from "@/components/ui";
import { KioskPad } from "@/components/kiosk-pad";
import { kioskActivateAction } from "../actions";

export default async function Kiosk() {
  const { t } = await getI18n();
  const kiosk = await authenticateKiosk((await cookies()).get("team_kiosk")?.value);
  return <main className="flex min-h-dvh flex-col items-center justify-center bg-night p-4 text-white">
    <p className="text-lg font-semibold tracking-wide">RIPOSE TEAM</p>
    {kiosk ? <><h1 className="mt-1 text-sky-light">{t("kiosk.title")} — {kiosk.name}</h1><KioskPad /></>
      : <div className="mt-6 w-full max-w-md rounded-xl bg-white p-6 text-ink"><h1 className="text-xl font-semibold">{t("kiosk.activate")}</h1><p className="mt-1 text-sm text-muted">{t("kiosk.activate_text")}</p>
        <ActionForm action={kioskActivateAction} submit={t("kiosk.activate")} className="mt-4"><Field label={t("kiosk.key")}><input className="field" name="key" type="password" autoComplete="off" required /></Field></ActionForm></div>}
  </main>;
}
