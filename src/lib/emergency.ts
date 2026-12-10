/** i18n key of the emergency-numbers notice for a location's country (generic 112 text otherwise). */
const COUNTRIES = new Set(["FR", "CH", "GB"]);
export function emergencyKey(countryCode: string | null | undefined) {
  const cc = (countryCode ?? "").trim().toUpperCase();
  return `health.universe.emergencyCountry.${COUNTRIES.has(cc) ? cc : "default"}`;
}
