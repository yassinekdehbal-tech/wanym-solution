"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { addAttributionUtm } from "@/components/AttributionCapture";
import { Icon } from "@/components/Icon";
import { hit, track } from "@/lib/analytics";

/**
 * Bouton principal des pages d'arrivée : un lien vers /commander dont chaque clic est compté deux fois,
 * pour être lisible quelle que soit l'offre Vercel :
 * - évènement `landing_cta_click` (page, position) — Vercel Analytics Pro, gtag ;
 * - compteur maison `landing_cta_click` / `<page>_<position>` (table site_metrics, lisible sur l'offre Hobby) ;
 * - `utm_content=<page>_<position>` est ajouté à l'attribution mémorisée (donc à `orders.utm`) et les
 *   utm_* de la page sont reportés dans l'URL de /commander, pour qu'un rechargement les garde.
 * Jamais de donnée personnelle dans ces paramètres.
 */
export function LandingCta({ page, position, label, className = "btn-primary" }: { page: string; position: "hero" | "bas" | "fixe"; label: string; className?: string }) {
  const router = useRouter();
  return (
    <Link
      href="/commander"
      className={className}
      onClick={(e) => {
        e.preventDefault();
        track("landing_cta_click", { page, position });
        hit("landing_cta_click", `${page}_${position}`);
        const q = new URLSearchParams();
        try {
          for (const [k, v] of new URLSearchParams(window.location.search)) if (k.startsWith("utm_") && k !== "utm_content") q.set(k, v.slice(0, 200));
        } catch {
          /* ignore */
        }
        const content = `${page}_${position}`;
        q.set("utm_content", content);
        addAttributionUtm({ utm_content: content });
        router.push(`/commander?${q.toString()}`);
      }}
    >
      {label} <Icon name="arrow" className="h-4 w-4" />
    </Link>
  );
}

/** Bouton fixé en bas d'écran sur mobile, à la place de la barre « Appeler / Commander » du site. */
export function LandingStickyCta({ page, label, hint }: { page: string; label: string; hint?: string }) {
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 pt-2 backdrop-blur md:hidden">
      {hint && <p className="min-w-0 truncate text-sm font-semibold text-brand-800">{hint}</p>}
      <LandingCta page={page} position="fixe" label={label} className="btn-primary btn-sm shrink-0" />
    </div>
  );
}
