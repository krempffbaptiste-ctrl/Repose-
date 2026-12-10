/** OpenAPI 3.1 description of the public machine APIs (devices, partners, ops probes). */
const spec = {
  openapi: "3.1.0",
  info: { title: "RIPOSE API", version: "1.0.0", description: "Device access verification, partner availability and operational endpoints. Payment confirmation happens only via signed provider webhooks." },
  servers: [{ url: "/" }],
  components: {
    securitySchemes: {
      device: { type: "apiKey", in: "header", name: "Authorization", description: "`Device <key>` — one key per physical reader, stored hashed." },
      partner: { type: "http", scheme: "bearer", description: "Partner API key, stored hashed, rate limited (120/min)." },
      cron: { type: "http", scheme: "bearer", description: "CRON_SECRET" },
    },
    schemas: {
      AccessResult: { type: "string", enum: ["granted", "denied_invalid", "denied_expired", "denied_not_yet_valid", "denied_used", "denied_revoked", "denied_wrong_device", "denied_device_disabled", "denied_rate_limited"] },
      Error: { type: "object", properties: { error: { type: "string" } }, required: ["error"] },
    },
  },
  paths: {
    "/api/v1/access/verify": {
      post: {
        summary: "Verify a QR token or 6-digit PIN presented at a reader", security: [{ device: [] }],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: { token: { type: "string", maxLength: 400 }, pin: { type: "string", pattern: "^\\d{6}$" } }, oneOf: [{ required: ["token"] }, { required: ["pin"] }] } } } },
        responses: {
          "200": { description: "Decision (the reader unlocks only if unlock=true). Exit is always mechanical and never calls this API.", content: { "application/json": { schema: { type: "object", properties: { result: { $ref: "#/components/schemas/AccessResult" }, unlock: { type: "boolean" }, simulated: { type: "boolean" } } } } } },
          "400": { description: "Bad request" }, "401": { description: "Unknown device" }, "429": { description: "Rate limited" },
        },
      },
    },
    "/api/v1/partner/locations": { get: { summary: "List bookable locations (demo locations flagged)", security: [{ partner: [] }], responses: { "200": { description: "Locations" }, "401": { description: "Unauthorized" } } } },
    "/api/v1/partner/availability": {
      get: {
        summary: "Real-time free start times for a slot service", security: [{ partner: [] }],
        parameters: [
          { name: "location", in: "query", required: true, schema: { type: "string" } }, { name: "service", in: "query", required: true, schema: { type: "string", examples: ["sleep.cabin"] } },
          { name: "date", in: "query", schema: { type: "string", format: "date" } }, { name: "duration", in: "query", schema: { type: "integer" } },
        ],
        responses: { "200": { description: "Availability and indicative prices (minor units)" }, "404": { description: "Unknown location/service" }, "422": { description: "Not slot-bookable" } },
      },
    },
    "/api/webhooks/stripe": { post: { summary: "Stripe webhook (signature verified, idempotent by event id)", responses: { "200": { description: "Received" }, "400": { description: "Invalid signature" }, "503": { description: "Stripe not configured" } } } },
    "/api/cron/tick": { post: { summary: "Periodic maintenance: holds, stale orders, subscriptions, grant expiry, completion, reminders", security: [{ cron: [] }], responses: { "200": { description: "Counters" }, "401": { description: "Unauthorized" } } } },
    "/api/health": { get: { summary: "Health probe", responses: { "200": { description: "Healthy" }, "503": { description: "Database unavailable" } } } },
    "/api/account/export": { get: { summary: "GDPR data export of the signed-in user (session cookie)", responses: { "200": { description: "JSON file" }, "401": { description: "Not signed in" } } } },
  },
};
export function GET() { return Response.json(spec); }
