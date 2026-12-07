import assert from "node:assert/strict";
import { test } from "node:test";
import { metricHitSchema, totals } from "../src/lib/metrics.ts";

test("a hit only accepts known events and a short safe label", () => {
  assert.equal(metricHitSchema.safeParse({ event: "landing_vue", label: "faites-vous-livrer" }).success, true);
  assert.equal(metricHitSchema.safeParse({ event: "landing_cta_click" }).data?.label, "");
  assert.equal(metricHitSchema.safeParse({ event: "autre" }).success, false);
  assert.equal(metricHitSchema.safeParse({ event: "landing_vue", label: "jean@exemple.fr" }).success, false);
  assert.equal(metricHitSchema.safeParse({ event: "landing_vue", label: "x".repeat(41) }).success, false);
});

test("totals add up per event and per label", () => {
  const t = totals([
    { day: "2026-12-07", event: "landing_vue", label: "faites-vous-livrer", count: 10 },
    { day: "2026-12-08", event: "landing_vue", label: "faites-vous-livrer", count: 5 },
    { day: "2026-12-08", event: "landing_cta_click", label: "faites-vous-livrer_hero", count: 2 },
    { day: "2026-12-08", event: "landing_cta_click", label: "faites-vous-livrer_fixe", count: 1 },
  ]);
  assert.equal(t.landing_vue, 15);
  assert.equal(t.landing_cta_click, 3);
  assert.equal(t["landing_cta_click:faites-vous-livrer_hero"], 2);
});
