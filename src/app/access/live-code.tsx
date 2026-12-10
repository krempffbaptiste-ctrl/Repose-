"use client";
import { useCallback, useEffect, useState } from "react";
import { refreshAccessAction } from "./actions";

type Creds = Awaited<ReturnType<typeof refreshAccessAction>>;

export function LiveCode({ grantId, initial, labels }: { grantId: string; initial: Creds; labels: { qr: string; pin: string; pinHint: string; refresh: string; offline: string; expired: string } }) {
  const [creds, setCreds] = useState(initial);
  const [left, setLeft] = useState(initial?.expiresInSec ?? 0);
  const [offline, setOffline] = useState(false);
  const refresh = useCallback(async () => {
    try { const c = await refreshAccessAction(grantId); if (c) { setCreds(c); setLeft(c.expiresInSec); setOffline(false); } }
    catch { setOffline(true); }
  }, [grantId]);
  useEffect(() => {
    const id = setInterval(() => setLeft((l) => { if (l <= 10) { void refresh(); } return Math.max(0, l - 1); }), 1000);
    const on = () => { setOffline(false); void refresh(); }; const off = () => setOffline(true);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { clearInterval(id); window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, [refresh]);
  if (!creds?.active) return <p className="rounded-xl bg-surface-2 p-4 text-sm">{labels.expired}</p>;
  return (
    <div className="flex flex-col items-center">
      <div className="relative rounded-3xl bg-white p-4 shadow-lg" role="img" aria-label={labels.qr}>
        {creds.svg && <div className={`h-64 w-64 transition ${offline || left === 0 ? "opacity-30 blur-[2px]" : ""}`} dangerouslySetInnerHTML={{ __html: creds.svg }} />}
        <div className="absolute inset-x-4 bottom-2 h-1 overflow-hidden rounded-full bg-mineral" aria-hidden>
          <div className="h-full bg-night transition-all duration-1000" style={{ width: `${(left / (creds.expiresInSec || 60)) * 100}%` }} />
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">{labels.refresh}</p>
      <div className="mt-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{labels.pin}</p>
        <p className="mt-1 font-mono text-4xl tracking-[0.3em]" aria-label={`${labels.pin} ${creds.pin?.split("").join(" ")}`}>{creds.pin}</p>
        <p className="mt-1 text-xs text-muted">{labels.pinHint}</p>
      </div>
      {offline && <p role="alert" className="mt-4 rounded-xl bg-warning/10 p-3 text-sm text-warning">{labels.offline}</p>}
    </div>
  );
}
