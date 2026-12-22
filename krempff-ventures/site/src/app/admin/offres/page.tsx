import { Submit } from "@/components/form";
import { Pill } from "@/components/shell";
import { requireAdmin } from "@/server/auth";
import { getOffers } from "@/server/public";
import { saveOffer } from "../actions";
export default async function Page() {
  await requireAdmin();
  const offers = await getOffers();
  return <><h1>Offres et tarifs</h1><p className="measure">Ces tarifs s&apos;affichent immédiatement sur le site. Tant qu&apos;un tarif n&apos;est pas validé, la page Programmes le présente comme indicatif.</p>
    {offers?.map((o) => <form action={saveOffer} className="card inline" key={o.id + o.price_cents + o.is_hypothesis}><input type="hidden" name="id" value={o.id} /><b className="offer-name">{o.name}</b><label>Prix mensuel HT (€)<input name="price" type="number" min={0} step={1} defaultValue={o.price_cents / 100} readOnly={o.billing === "free"} /></label><label>Part variable (%)<input name="rate" type="number" min={0} max={30} step={0.5} defaultValue={o.variable_rate_bp / 100} readOnly={o.program !== "SCALE"} /></label><label className="check"><input type="checkbox" name="validated" defaultChecked={!o.is_hypothesis} /><span>Tarif validé</span></label><Submit className="btn small">Enregistrer</Submit><Pill tone={o.is_hypothesis ? "" : "ok"}>{o.is_hypothesis ? "Hypothèse" : "Validé"}</Pill></form>)}</>;
}
