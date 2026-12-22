import type { Locale } from "../config";
import type { Dict } from "../translate";
import common from "./common";
import home from "./home";
import auth from "./auth";
import explore from "./explore";
import booking from "./booking";
import access from "./access";
import account from "./account";
import universes from "./universes";
import health from "./health";
import food from "./food";
import pass from "./pass";
import ai from "./ai";
import business from "./business";
import admin from "./admin";
import ops from "./ops";
import network from "./network";
import legal from "./legal";
import support from "./support";
import pro from "./pro";
import connect from "./connect";
import connectAdmin from "./connect-admin";

const namespaces = { common, home, auth, explore, booking, access, account, universes, health, food, pass, ai, business, admin, ops, network, legal, support, pro, connect, connectAdmin } as const;

function build(locale: Locale): Dict {
  const out: Dict = {};
  for (const [name, m] of Object.entries(namespaces)) {
    const v = (m as Partial<Record<Locale, Dict>>)[locale];
    if (v) out[name] = v;
  }
  return out;
}

export const messages: Record<Locale, Dict> = {
  fr: build("fr"), en: build("en"), es: build("es"), de: build("de"), it: build("it"), ar: build("ar"), zh: build("zh"), ja: build("ja"),
};
