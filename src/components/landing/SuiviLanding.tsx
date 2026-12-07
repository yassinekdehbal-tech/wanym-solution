import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Reassurance } from "@/components/home/Reassurance";
import { HowItWorks, type Step } from "@/components/home/Sections";
import { VehicleCard } from "@/components/home/VehicleCards";
import { LandingCta, LandingStickyCta } from "@/components/landing/LandingCta";
import { LandingView } from "@/components/landing/LandingView";
import type { NamyContexte } from "@/lib/namy";
import { formatEuros } from "@/lib/pricing";
import { parseJson, splitList } from "@/lib/supabase/content";
import type { SiteContent } from "@/lib/types";

const PAGE = "faites-vous-livrer";
const TVA = 1.2;

export type Exemple = { t: string; d: string; href: string; icon?: string };

/**
 * Page d'arrivée des visiteurs venus de la page de suivi NAMY (encart « Un achat trop grand pour
 * votre coffre ? »). Ils viennent d'être livrés pour le compte d'un magasin : on leur dit ce que
 * nous faisons pour eux, avec le prix d'appel NAMY et un seul bouton, compté. Aucune enseigne
 * n'est citée, rien n'est pré-rempli. Textes : clés `landing_suivi.*`.
 */
export function SuiviLanding({ c, vehicules, exemples }: { c: SiteContent; vehicules: NamyContexte["vehicules"]; exemples: Record<string, string> }) {
  const cta = c["landing_suivi.cta"] ?? "Voir mon prix";
  const prixMin = vehicules.map((v) => v.prix_base_ht).filter((p): p is number => p != null).sort((a, b) => a - b)[0];
  const rayon = vehicules.find((v) => v.rayon_km != null)?.rayon_km;
  const items = parseJson<Exemple[]>(c["landing_suivi.exemples"], []).filter((e) => e && e.t && e.href);
  const steps = parseJson<Step[]>(c["landing_suivi.steps"], []);
  return (
    <main>
      <LandingView page={PAGE} />
      <section className="relative overflow-hidden bg-brand-800 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_80%_20%,rgba(0,166,126,0.25),transparent)]" aria-hidden="true" />
        <div className="container-x relative py-10 sm:py-14 lg:py-20">
          <div className="max-w-2xl">
            {c["landing_suivi.eyebrow"] && (
              <p className="chip bg-white/10 text-white ring-1 ring-white/15"><Icon name="check" className="h-3.5 w-3.5 text-primary-400" /> {c["landing_suivi.eyebrow"]}</p>
            )}
            <h1 className="h1 mt-4 text-white">{c["landing_suivi.title"] ?? "Vos achats encombrants livrés chez vous, où que vous les fassiez"}</h1>
            <p className="lead mt-4 text-slate-200">{c["landing_suivi.subtitle"]}</p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <LandingCta page={PAGE} position="hero" label={cta} />
              {prixMin != null && (
                <p className="text-sm text-slate-200">
                  <span className="font-display text-xl font-extrabold text-white">dès {formatEuros(Math.round(prixMin * TVA * 100))}</span> TTC{rayon ? `, ${rayon} km inclus` : ""}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <Reassurance items={splitList(c["landing_suivi.reassurance"])} />

      {items.length > 0 && (
        <section className="section container-x">
          <p className="eyebrow">Par exemple</p>
          <h2 className="h2 mt-2">{c["landing_suivi.exemples_title"] ?? "Trois livraisons qu'on nous confie tous les jours"}</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {items.map((e) => (
              <li key={e.href}>
                <Link href={e.href} className="card-interactive flex h-full flex-col gap-3 p-5">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-50 text-primary-700"><Icon name={e.icon ?? "box"} className="h-5 w-5" /></span>
                  <h3 className="font-display text-lg font-bold text-brand-800">{e.t}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{e.d}</p>
                  <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-brand-600">En savoir plus <Icon name="arrow" className="h-4 w-4" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {vehicules.length > 0 && (
        <section className="section bg-white">
          <div className="container-x">
            <p className="eyebrow">Le prix</p>
            <h2 className="h2 mt-2">{c["landing_suivi.prix_title"] ?? "Quatre tailles de camion, un prix affiché avant paiement"}</h2>
            {c["landing_suivi.prix_lead"] && <p className="lead mt-3 max-w-2xl">{c["landing_suivi.prix_lead"]}</p>}
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {vehicules.map((veh, i) => (
                <VehicleCard key={veh.id} veh={veh} index={i} exemple={veh.surface_m2 != null ? exemples[String(veh.surface_m2)] : undefined} href={`/commander?vehicule=${encodeURIComponent(veh.id)}`} />
              ))}
            </div>
          </div>
        </section>
      )}

      <HowItWorks title={c["landing_suivi.how_title"] ?? "Comment ça se passe"} steps={steps} />

      <section className="container-x pb-6 pt-8 sm:pb-10">
        <div className="rounded-3xl bg-gradient-to-br from-brand-800 to-brand-900 px-5 py-10 text-center text-white sm:px-12 sm:py-14">
          <h2 className="h2 text-white">{c["landing_suivi.final_title"] ?? "Prêt quand vous l'êtes"}</h2>
          {c["landing_suivi.final_text"] && <p className="mx-auto mt-3 max-w-2xl text-slate-300">{c["landing_suivi.final_text"]}</p>}
          <div className="mt-7 flex justify-center">
            <LandingCta page={PAGE} position="bas" label={cta} />
          </div>
        </div>
      </section>

      <LandingStickyCta page={PAGE} label={cta} hint={prixMin != null ? `dès ${formatEuros(Math.round(prixMin * TVA * 100))} TTC` : undefined} />
    </main>
  );
}
