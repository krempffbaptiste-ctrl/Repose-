/** Operations sections and the permissions that unlock them (first match = landing page). */
export const OPS_NAV: [string, string, string[]][] = [
  ["desk", "/ops", ["bookings.read", "access.manage"]],
  ["cleaning", "/ops/cleaning", ["ops.cleaning"]],
  ["maintenance", "/ops/maintenance", ["ops.maintenance"]],
  ["incidents", "/ops/incidents", ["ops.incidents", "ops.security"]],
  ["kitchen", "/ops/kitchen", ["food.manage"]],
  ["devices", "/ops/devices", ["access.manage"]],
];
