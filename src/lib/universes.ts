export const UNIVERSES = [
  { key: "sleep", href: "/sleep", services: ["sleep.cabin"] },
  { key: "work", href: "/work", services: ["work.desk", "work.phone_booth", "work.meeting_room"] },
  { key: "wellness", href: "/wellness", services: ["wellness.meditation", "wellness.breathing", "wellness.yoga", "wellness.massage", "wellness.sauna", "wellness.light_therapy"] },
  { key: "health", href: "/health", services: ["health.consultation"] },
  { key: "sport", href: "/sport", services: ["sport.open_gym", "sport.class", "sport.coaching"] },
  { key: "access", href: "/access-spaces", services: ["access.toilet", "access.shower", "access.locker_room"] },
  { key: "food", href: "/food", services: ["food.order"] },
  { key: "bag", href: "/bag", services: ["bag.locker"] },
] as const;
/** Brand pillars. REST groups the eight universes above; the planned pillars have no page yet and are never rendered as links. */
export const PLANNED_PILLARS = ["lifestyle", "community"] as const;
export type UniverseKey = (typeof UNIVERSES)[number]["key"];
