import type { Instrumentation } from "next";

export async function register() {}

/** Server errors (pages, route handlers, server actions) → scrubbed error report. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { captureError } = await import("./server/observability");
  await captureError(error, { path: request.path, method: request.method, kind: context.routeType });
};
