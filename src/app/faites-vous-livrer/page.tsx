import type { Metadata } from "next";
import { SuiviLanding } from "@/components/landing/SuiviLanding";
import { getVehiculesVitrine } from "@/lib/namy";
import { getContent, parseJson } from "@/lib/supabase/content";

/**
 * Page de campagne (pas une page SEO) : hors index, absente du sitemap, destinée aux visiteurs
 * venus de la page de suivi NAMY. Le prix d'appel vient de NAMY comme sur l'accueil.
 */
export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent();
  return {
    title: c["landing_suivi.seo_title"] ?? "Faites-vous livrer vos achats encombrants",
    description: c["landing_suivi.meta_description"],
    robots: { index: false, follow: true },
  };
}

export default async function Page() {
  const [c, vehicules] = await Promise.all([getContent(), getVehiculesVitrine()]);
  return <SuiviLanding c={c} vehicules={vehicules} exemples={parseJson<Record<string, string>>(c["order.exemples_cartes"], {})} />;
}
