import { NextResponse } from "next/server";
import { signOut } from "@/server/auth";
import { env } from "@/server/env";

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(env.APP_URL).origin && origin !== new URL(req.url).origin) return new NextResponse("Forbidden", { status: 403 });
  await signOut();
  return NextResponse.redirect(new URL("/", req.url), { status: 303 });
}
