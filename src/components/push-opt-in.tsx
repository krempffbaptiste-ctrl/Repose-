"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function b64ToUint8(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Web Push opt-in. Without a VAPID public key, explains that push sending is not configured. */
export function PushOptIn({ labels }: { labels: { enable: string; hint: string; unavailable: string } }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported("serviceWorker" in navigator && "PushManager" in window), []);
  async function enable() {
    if (!VAPID) { setMsg(labels.unavailable); return; }
    try {
      if ((await Notification.requestPermission()) !== "granted") { setMsg(labels.hint); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(VAPID) });
      const r = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub.toJSON()) });
      setMsg(r.ok ? "✓" : labels.hint);
    } catch { setMsg(labels.hint); }
  }
  return (
    <div className="text-sm">
      <p className="mb-2 text-muted">{labels.hint}</p>
      <Button variant="secondary" type="button" onClick={enable} disabled={!supported}>{labels.enable}</Button>
      {msg && <p role="status" className="mt-2">{msg}</p>}
    </div>
  );
}
