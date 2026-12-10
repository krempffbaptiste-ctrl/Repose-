import { z } from "zod";

/** What the traveller wants. Produced by the local parser or (with consent) an external LLM — never free text to the planner. */
export const NeedSchema = z.object({
  kind: z.enum(["sleep", "shower", "toilet", "food", "work", "meeting", "phone", "wellness", "massage", "sport", "locker"]),
  durationMin: z.number().int().min(5).max(1440).nullable(),
});
export const IntentSchema = z.object({
  needs: z.array(NeedSchema).max(8),
  /** minutes from now before the user must leave (e.g. flight boarding), if stated */
  deadlineMin: z.number().int().min(15).max(2880).nullable(),
  /** a place name mentioned (city, station, airport), if any */
  place: z.string().max(80).nullable(),
  /** true when the message mentions symptoms / medical questions: the assistant must redirect, never advise */
  medical: z.boolean(),
});
export type Intent = z.infer<typeof IntentSchema>;
export type Need = z.infer<typeof NeedSchema>;

const WORDS: Record<string, number> = {
  un: 1, une: 1, one: 1, a: 1, an: 1, deux: 2, two: 2, trois: 3, three: 3, quatre: 4, four: 4, cinq: 5, five: 5, six: 6, sept: 7, seven: 7, huit: 8, eight: 8,
  neuf: 9, nine: 9, dix: 10, ten: 10, douze: 12, twelve: 12, quinze: 15, fifteen: 15, vingt: 20, twenty: 20, trente: 30, thirty: 30, quarante: 40, forty: 40,
  "quarante-cinq": 45, "forty-five": 45, soixante: 60, sixty: 60, "quatre-vingt-dix": 90, ninety: 90,
};
const NUM = "(\\d+(?:[.,]\\d+)?|quatre-vingt-dix|quarante-cinq|forty-five|[a-zéèêà]+)";
const toNum = (s: string) => (/^\d/.test(s) ? Number(s.replace(",", ".")) : WORDS[s] ?? NaN);

/** Duration in minutes found in a fragment: "90 minutes", "1h30", "une heure", "1.5 hours", "half an hour", "une demi-heure". */
export function parseDuration(fragment: string): number | null {
  const s = fragment.toLowerCase();
  if (/demi[- ]heure|half an hour|half-hour/.test(s)) return 30;
  let m = s.match(/(\d{1,2})\s*h\s*(\d{2})/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  m = s.match(new RegExp(`${NUM}\\s*(heures?|hours?|hrs?|h)\\b(?:\\s*(?:et\\s*)?(demie|and a half))?`));
  if (m) { const n = toNum(m[1]!); if (Number.isFinite(n)) return Math.round(n * 60 + (m[3] ? 30 : 0)); }
  m = s.match(new RegExp(`${NUM}\\s*(minutes?|mins?|min|mn)\\b`));
  if (m) { const n = toNum(m[1]!); if (Number.isFinite(n)) return Math.round(n); }
  return null;
}

const KINDS: [Need["kind"], RegExp][] = [
  ["sleep", /\b(dormir|sommeil|sieste|repos(er)?|nap|sleep|rest|cabine)\b/],
  ["shower", /\b(douche|shower|me laver|wash)\b/],
  ["toilet", /\b(toilettes?|wc|toilets?|restroom)\b/],
  ["food", /\b(manger|repas|d[ée]jeuner|d[îi]ner|petit[- ]d[ée]jeuner|snack|eat|food|meal|lunch|dinner|breakfast)\b/],
  ["meeting", /\b(r[ée]union|meeting|salle de r[ée]union)\b/],
  ["phone", /\b(appel|t[ée]l[ée]phone|call|phone booth|visio)\b/],
  ["work", /\b(travailler|travail|bureau|work|desk|coworking|ordinateur|laptop)\b/],
  ["massage", /\b(massage|masser)\b/],
  ["wellness", /\b(m[ée]ditation|meditat\w*|sauna|bien-[êe]tre|wellness|relax\w*|respiration|breathing)\b/],
  ["sport", /\b(sport|gym|yoga|courir|run|workout|musculation|entra[îi]ner)\b/],
  ["locker", /\b(consigne|bagages?|valises?|luggage|bags?|locker|suitcase)\b/],
];

/** Deterministic FR/EN parser. Works offline, sends nothing anywhere. */
export function localParse(text: string): Intent {
  const s = text.toLowerCase().replace(/\s+/g, " ").slice(0, 1000);
  let deadlineMin: number | null = null;
  const dl = s.match(new RegExp(`(?:dans|in|d'ici|within)\\s+${NUM}\\s*(heures?|hours?|h|minutes?|min)`));
  if (dl) { const n = toNum(dl[1]!); if (Number.isFinite(n)) deadlineMin = Math.round(/^h/.test(dl[2]!) ? n * 60 : n); }
  const place = s.match(/\b(?:à|a|at|near|près de|pres de)\s+([a-zà-ÿ' -]{3,40}?)(?=[,.]|\s(?:et|and|je|i|pour|for)\b|$)/)?.[1]?.trim() ?? null;
  const clauses = s.split(/[,.;]|\bpuis\b|\bthen\b|\bet\b|\band\b|\bensuite\b|\bafter that\b/);
  const needs: Need[] = [];
  for (const c of clauses) {
    for (const [kind, re] of KINDS) {
      if (!re.test(c) || needs.some((n) => n.kind === kind)) continue;
      // a deadline clause ("dans quatre heures") must not be read as a duration
      const frag = dl && c.includes(dl[0]) ? c.replace(dl[0], "") : c;
      needs.push({ kind, durationMin: parseDuration(frag) });
      break;
    }
  }
  const medical = /\b(douleur|mal (de|à|au)|fi[èe]vre|sympt[ôo]me|m[ée]dicament|ordonnance|diagnos\w*|malade|pain|fever|symptom|medication|prescription|sick|chest)\b/.test(s);
  return { needs, deadlineMin, place: place && place.length > 2 ? place : null, medical };
}
