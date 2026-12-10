/**
 * Recognises a RIPOSE location named anywhere in a free-text request ("from Paris airport",
 * "à l'aéroport de Paris", "depuis Genève", "near King's Cross"), not only after a preposition.
 * Pure function: no I/O, deterministic, testable.
 */
export type PlaceCandidate = { slug: string; name: string; city: string; kind: string; country_code: string };
export type PlaceMatch = { slugs: string[]; by: "city" | "kind" } | null;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Other names people use for a city (FR/EN/local). Keys are normalised city names. */
const CITY_ALIASES: Record<string, string[]> = {
  geneve: ["geneva", "genf", "ginevra"],
  london: ["londres", "londra"],
  paris: ["cdg", "roissy", "orly"],
  dubai: [],
  tokyo: ["tokio"],
  lyon: [],
  beaune: ["a6"],
};

/** Words that point to a kind of location. A bare "flight" means an airport, "train" a station… */
const KIND_WORDS: Record<string, string[]> = {
  airport: ["aeroport", "airport", "avion", "plane", "flight", "vol", "terminal", "boarding", "embarquement", "decolle", "takes off"],
  train_station: ["gare", "station", "train", "tgv", "eurostar", "quai", "platform"],
  campus: ["campus", "universite", "university", "fac", "etudiant", "student"],
  highway_rest_area: ["autoroute", "motorway", "highway", "aire de repos", "rest stop", "rest area", "road trip", "en voiture", "driving", "a6"],
  city_center: ["centre ville", "city centre", "city center", "downtown", "centre de", "center of"],
};

/** Words in location names that are ordinary words in a request ("I want to rest"). */
const GENERIC_NAME_WORDS = new Set(["ripose", "rest", "stop", "area", "airport", "station", "campus", "centre", "center", "city", "central"]);

const has = (text: string, word: string) => ` ${text} `.includes(` ${norm(word)} `);

export function matchPlace(text: string, locations: PlaceCandidate[]): PlaceMatch {
  const t = norm(text);
  if (!t) return null;
  const scored = locations.map((l) => {
    const city = norm(l.city);
    const cityHit = [city, ...(CITY_ALIASES[city] ?? [])].some((w) => w && has(t, w));
    // distinctive words of the location name ("ripose" and the city itself excluded)
    const nameHit = norm(l.name).split(" ").filter((w) => w.length > 3 && w !== city && !GENERIC_NAME_WORDS.has(w)).some((w) => has(t, w));
    const kindHit = (KIND_WORDS[l.kind] ?? []).some((w) => has(t, w));
    return { slug: l.slug, place: cityHit || nameHit, score: (cityHit ? 4 : 0) + (nameHit ? 2 : 0) + (kindHit ? 1 : 0) };
  }).filter((x) => x.score > 0);
  if (!scored.length) return null;
  const anyPlace = scored.some((x) => x.place);
  // a named city/place always beats a generic hint ("flight") pointing elsewhere
  const pool = anyPlace ? scored.filter((x) => x.place) : scored;
  const top = Math.max(...pool.map((x) => x.score));
  return { slugs: pool.filter((x) => x.score === top).map((x) => x.slug).slice(0, 4), by: anyPlace ? "city" : "kind" };
}
