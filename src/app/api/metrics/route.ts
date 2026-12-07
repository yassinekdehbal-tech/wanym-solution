import { NextResponse } from "next/server";
import { badRequest, clientIp, isAuthorized, readJson, serverError, unauthorized } from "@/lib/api";
import { metricHitSchema, metricQuerySchema, totals, type MetricRow } from "@/lib/metrics";
import { rateLimit } from "@/lib/ratelimit";
import { supabaseAdmin } from "@/lib/supabase/client";

/**
 * POST /api/metrics — public, fire-and-forget counter: `{ event, label? }` → +1 on (today, event, label).
 * Nothing personal is read or stored (the IP only keys the in-memory rate limit). Always answers
 * quickly: a storage failure is logged, never surfaced to the page.
 */
export async function POST(req: Request) {
  if (!rateLimit(`metrics:${clientIp(req)}`, 60, 10 * 60_000)) return new Response(null, { status: 429 });
  const parsed = metricHitSchema.safeParse(await readJson(req));
  if (!parsed.success) return new Response(null, { status: 400 });
  try {
    const { error } = await supabaseAdmin().rpc("site_metric_hit", { p_event: parsed.data.event, p_label: parsed.data.label });
    if (error) console.error("[metrics.hit]", error.message);
  } catch (e) {
    console.error("[metrics.hit]", e);
  }
  return new Response(null, { status: 204 });
}

/** GET /api/metrics?since=AAAA-MM-JJ&until=AAAA-MM-JJ&event= — protected: daily rows + totals. */
export async function GET(req: Request) {
  if (!isAuthorized(req)) return unauthorized();
  const p = Object.fromEntries(new URL(req.url).searchParams);
  const parsed = metricQuerySchema.safeParse(p);
  if (!parsed.success) return badRequest(parsed.error);
  try {
    let q = supabaseAdmin().from("site_metrics").select("day,event,label,count").order("day", { ascending: false }).order("event").order("label").limit(2000);
    if (parsed.data.since) q = q.gte("day", parsed.data.since);
    if (parsed.data.until) q = q.lte("day", parsed.data.until);
    if (parsed.data.event) q = q.eq("event", parsed.data.event);
    const { data, error } = await q;
    if (error) throw error;
    const rows = (data ?? []) as MetricRow[];
    return NextResponse.json({ metrics: rows, totals: totals(rows) });
  } catch (e) {
    return serverError(e, "metrics.list");
  }
}
