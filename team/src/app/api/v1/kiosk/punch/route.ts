import { z } from "zod";
import { bearer, handle } from "@/server/api";
import { authenticateKiosk, kioskPunch } from "@/server/clock";
import { DomainError } from "@/server/errors";
/** For professional terminals: `Authorization: Kiosk <key>`. */
export const POST = (req: Request) => handle(async () => { const k = await authenticateKiosk(bearer(req, "Kiosk")); if (!k) throw new DomainError("bad_kiosk_key");
  const b = z.object({ employeeNumber: z.string().min(1).max(12), pin: z.string().regex(/^\d{6}$/), kind: z.enum(["in", "out", "break_start", "break_end"]) }).parse(await req.json()); return kioskPunch(k, b.employeeNumber, b.pin, b.kind); });
