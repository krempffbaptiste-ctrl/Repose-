import { z } from "zod";
import { checkCredentials, createSession, requestMeta, verifySecondFactor } from "@/server/auth";
import { DomainError } from "@/server/errors";
import { handle } from "@/server/api";
export const POST = (req: Request) => handle(async () => {
  const b = z.object({ email: z.string().max(200), password: z.string().max(200), code: z.string().max(10).optional() }).parse(await req.json()); const m = await requestMeta();
  const u = await checkCredentials(b.email, b.password, m);
  if (u.mfa) { if (!b.code) throw new DomainError("mfa_required"); if (!(await verifySecondFactor(u.id, b.code))) throw new DomainError("bad_code"); }
  return { token: await createSession(u.id, { mfaPassed: true, kind: "api", deviceId: null }, m), tokenType: "Bearer" };
});
