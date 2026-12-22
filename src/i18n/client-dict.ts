import "server-only";
import type { Locale } from "./config";
import { messages } from "./messages";
import type { Dict } from "./translate";

/** Only the RIPOSE CONNECT texts the configurator needs, in one language, sent to the browser. */
export function configuratorDict(locale: Locale): Dict {
  const c = ((messages[locale] as Dict).connect ?? (messages.en as Dict).connect) as Dict;
  return { connect: Object.fromEntries(["config", "form", "price", "countries"].map((k) => [k, c[k]!])) };
}
