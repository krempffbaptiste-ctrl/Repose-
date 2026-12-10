import { describe, expect, it } from "vitest";
import { matchPlace, type PlaceCandidate } from "@/server/ai/place";
import { localParse } from "@/server/ai/intent";

const LOCS: PlaceCandidate[] = [
  { slug: "demo-paris-airport", name: "RIPOSE Paris Airport Hub", city: "Paris", kind: "airport", country_code: "FR" },
  { slug: "demo-paris-station", name: "RIPOSE Paris Station", city: "Paris", kind: "train_station", country_code: "FR" },
  { slug: "demo-a6-rest-area", name: "RIPOSE A6 Rest Stop", city: "Beaune", kind: "highway_rest_area", country_code: "FR" },
  { slug: "demo-geneva-center", name: "RIPOSE Geneva Centre", city: "Genève", kind: "city_center", country_code: "CH" },
  { slug: "demo-london-station", name: "RIPOSE London Station", city: "London", kind: "train_station", country_code: "GB" },
  { slug: "demo-lyon-campus", name: "RIPOSE Lyon Campus", city: "Lyon", kind: "campus", country_code: "FR" },
];
const best = (text: string) => matchPlace(text, LOCS);

describe("AI place recognition (anywhere in the message)", () => {
  it.each([
    ["My flight leaves in four hours from Paris airport. I want to sleep 90 minutes and shower.", "demo-paris-airport", "city"],
    ["Je suis à l'aéroport de Paris, je veux dormir", "demo-paris-airport", "city"],
    ["Mon train part de la gare de Paris dans 2 heures", "demo-paris-station", "city"],
    ["depuis Genève, une douche", "demo-geneva-center", "city"],
    ["I'm in Geneva and need a nap", "demo-geneva-center", "city"],
    ["Londres, je veux travailler", "demo-london-station", "city"],
    ["Mon avion décolle dans quatre heures, je veux dormir", "demo-paris-airport", "kind"],
  ])("%s → %s", (text, slug, by) => {
    const m = best(text);
    expect(m?.slugs[0]).toBe(slug);
    expect(m?.slugs).toHaveLength(1);
    expect(m?.by).toBe(by);
  });

  it("ordinary words do not pick a location ('rest' ≠ A6 Rest Stop)", () => {
    expect(best("I want to rest 90 minutes and eat")).toBeNull();
  });

  it("a named city beats a generic hint pointing elsewhere", () => {
    expect(best("my flight is delayed, I'm in Lyon")?.slugs).toEqual(["demo-lyon-campus"]);
  });

  it("an ambiguous city keeps all its locations as candidates", () => {
    expect(best("je suis à Paris, je veux dormir")?.slugs.sort()).toEqual(["demo-paris-airport", "demo-paris-station"]);
  });

  it("the local parser still extracts needs from the same message", () => {
    expect(localParse("My flight leaves in four hours from Paris airport. I want to sleep 90 minutes and shower.").needs.map((n) => n.kind)).toEqual(["sleep", "shower"]);
  });
});
