import { z } from "zod";

/**
 * Compteurs maison (table `site_metrics`) : un compte par jour, évènement et libellé, sans donnée
 * personnelle. Module pur, partagé par le client (`hit()` dans analytics.ts) et la route /api/metrics.
 */
export const METRIC_EVENTS = ["landing_vue", "landing_cta_click"] as const;
export type MetricEvent = (typeof METRIC_EVENTS)[number];

export const metricHitSchema = z.object({
  event: z.enum(METRIC_EVENTS),
  label: z.string().regex(/^[a-z0-9_-]{0,40}$/, "libellé : a-z, 0-9, _ et -, 40 caractères max").optional().default(""),
});

export const metricQuerySchema = z.object({
  since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  event: z.enum(METRIC_EVENTS).optional(),
});

export type MetricRow = { day: string; event: MetricEvent; label: string; count: number };

/** Totaux par évènement et par libellé, pour lire les chiffres sans additionner à la main. */
export function totals(rows: MetricRow[]): Record<string, number> {
  const t: Record<string, number> = {};
  for (const r of rows) {
    t[r.event] = (t[r.event] ?? 0) + r.count;
    if (r.label) t[`${r.event}:${r.label}`] = (t[`${r.event}:${r.label}`] ?? 0) + r.count;
  }
  return t;
}
