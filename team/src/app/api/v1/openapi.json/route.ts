import { json } from "@/server/api";
import { env } from "@/server/env";
const kind = { type: "string", enum: ["in", "out", "break_start", "break_end"] }; const date = { type: "string", format: "date" };
const body = (required: string[], properties: object) => ({ required: true, content: { "application/json": { schema: { type: "object", required, properties } } } });
const op = (summary: string, extra: object = {}) => ({ summary, responses: { 200: { description: "OK" }, 401: { $ref: "#/components/responses/Error" }, 422: { $ref: "#/components/responses/Error" }, 429: { $ref: "#/components/responses/Error" } }, ...extra });
/** Contract of API v1. Breaking changes go to /api/v2; v1 only receives additions. */
export const GET = () => json({ openapi: "3.1.0", info: { title: "RIPOSE TEAM API", version: "1.0.0", description: "Employee self-service and time-clock terminals. Every answer is filtered by the caller's permissions." }, servers: [{ url: `${env.APP_URL}/api/v1` }], security: [{ bearer: [] }],
  components: { securitySchemes: { bearer: { type: "http", scheme: "bearer" }, kiosk: { type: "apiKey", in: "header", name: "Authorization", description: "Kiosk <key>" } }, responses: { Error: { description: "Error", content: { "application/json": { schema: { type: "object", properties: { error: { type: "object", properties: { code: { type: "string" } } } } } } } } } },
  paths: {
    "/auth/login": { post: op("Sign in (mfa_required is returned when a code is needed)", { security: [], requestBody: body(["email", "password"], { email: { type: "string" }, password: { type: "string" }, code: { type: "string" } }) }) }, "/auth/logout": { post: op("Revoke the token") }, "/me": { get: op("Profile, roles and permissions") },
    "/me/shifts": { get: op("My published shifts", { parameters: ["from", "to"].map((name) => ({ name, in: "query", schema: date })) }) }, "/me/clock": { get: op("Current clock state"), post: op("Punch", { requestBody: body(["kind"], { kind }) }) },
    "/me/leave": { get: op("Balances and requests"), post: op("Request leave", { requestBody: body(["type", "start", "end"], { type: { type: "string", enum: ["paid", "rtt", "unpaid", "family", "sick", "training"] }, start: date, end: date, halfDay: { type: "boolean" }, note: { type: ["string", "null"] } }) }) },
    "/me/notifications": { get: op("My notifications"), post: op("Mark all as read") }, "/kiosk/punch": { post: op("Punch from a shared terminal", { security: [{ kiosk: [] }], requestBody: body(["employeeNumber", "pin", "kind"], { employeeNumber: { type: "string" }, pin: { type: "string", pattern: "^\\d{6}$" }, kind }) }) },
  } });
