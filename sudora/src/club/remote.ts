import { LIVE } from "./config";
/** Envoie un formulaire public à l’API en mode réel. En démonstration, rien ne quitte le navigateur. */
export async function submit(path: string, body: unknown): Promise<{ ok: boolean; error?: string }> {
  if (!LIVE) return { ok: true };
  try {
    const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) return { ok: true };
    return { ok: false, error: ((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? "L’envoi a échoué. Réessayez dans un instant." };
  } catch { return { ok: false, error: "Connexion impossible. Vérifiez votre réseau puis réessayez." }; }
}
type Host = { use?: (n: string) => Promise<{ save: (f: { filename: string; data: string | Blob }) => Promise<unknown> } | null> };
export async function saveFile(filename: string, data: string | Blob): Promise<boolean> {
  const host = (window as unknown as { claude?: Host }).claude;
  if (host?.use) { const d = await host.use("downloads"); if (!d) return false; try { await d.save({ filename, data }); return true; } catch { return false; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(typeof data === "string" ? new Blob([data], { type: "text/csv;charset=utf-8" }) : data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return true;
}
