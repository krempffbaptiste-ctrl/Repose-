import { z } from "zod";
import { apiUser, handle } from "@/server/api";
import { clockState, punch } from "@/server/clock";
export const GET = (req: Request) => handle(async () => clockState(await apiUser(req)));
export const POST = (req: Request) => handle(async () => { const u = await apiUser(req); const { kind } = z.object({ kind: z.enum(["in", "out", "break_start", "break_end"]) }).parse(await req.json()); await punch(u, kind, "mobile"); return clockState(u); });
