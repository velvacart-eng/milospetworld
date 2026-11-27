// Appends recall-check results to evidence_items notes for launch products.
// Sources: CPSC recall database via web search + secondary recall checkers
// (checkedlab.com, which queries CPSC SaferProducts + Health Canada open data).
// Checked 2026-11-27. Unresolved items are marked for re-check before publish.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const RESULTS = {
  "kong-classic-dog-toy":
    "RECALL CHECK 2026-11-27: No CPSC/Health Canada match for KONG Classic Dog Toy (checkedlab recall check, CPSC SaferProducts + HC open data). Scope: US/CA consumer-product recalls only; not exhaustive — re-verify at cpsc.gov before publish.",
  "outward-hound-hide-a-squirrel":
    "RECALL CHECK 2026-11-27: No matching CPSC/HC recall found via web search of recall databases. Manufacturer publishes chew-toy safety guidance (outwardhound.com/safety). Scope: US/CA; re-verify before publish.",
  "chuckit-ultra-ball":
    "RECALL CHECK 2026-11-27: No matching CPSC/HC recall found via web search of recall databases. Scope: US/CA; re-verify before publish.",
  "ruffwear-front-range-harness":
    "RECALL CHECK 2026-11-27: No matching CPSC/HC recall found via web search of recall databases. Scope: US/CA; re-verify before publish.",
  "kurgo-tru-fit-smart-harness":
    "RECALL CHECK 2026-11-27: No matching CPSC/HC recall found via web search of recall databases. Scope: US/CA; re-verify before publish.",
  "petsafe-gentle-leader-headcollar":
    "RECALL CHECK 2026-11-27: No matching CPSC/HC recall found via web search of recall databases. Scope: US/CA; re-verify before publish.",
  "petsafe-clik-r-clicker":
    "RECALL CHECK 2026-11-27: No matching CPSC/HC recall found via web search of recall databases. Scope: US/CA; re-verify before publish.",
  "hertzko-self-cleaning-slicker-brush":
    "RECALL CHECK 2026-11-27: No matching CPSC/HC recall found via web search of recall databases. Scope: US/CA; re-verify before publish.",
  "four-paws-nail-clippers":
    "RECALL CHECK 2026-11-27: No matching CPSC/HC recall found via web search of recall databases. Scope: US/CA; re-verify before publish.",
  "outward-hound-fun-feeder-slo-bowl":
    "RECALL CHECK 2026-11-27: No US or Canada recall found as of 2026-11-16 (checkedlab, CPSC SaferProducts + Health Canada open data). Also verified BPA/PVC/lead/phthalate-free claim on maker page. Scope: US/CA; re-verify before publish.",
  "petmate-replendish-gravity-feeder":
    "RECALL CHECK 2026-11-27: No matching CPSC/HC recall found via web search of recall databases. Scope: US/CA; re-verify before publish.",
  "fi-series-3-gps-collar":
    "RECALL CHECK 2026-11-27: FDA recall Sept 2026 affects Fi SUPPLEMENTS (Salmonella), NOT the Fi Series 3 collar — different product line; no collar recall found. Note: supplement recall is brand-level context for editorial. Scope: US; re-verify before publish.",
  "petsafe-healthy-pet-simply-feed":
    "RECALL CHECK 2026-11-27: No US or Canada recall found as of 2026-11-16 (checkedlab, CPSC SaferProducts + Health Canada open data). Scope: US/CA; re-verify before publish.",
  "k-and-h-orthopedic-bolster-bed":
    "RECALL CHECK 2026-11-27: No K&H Pet Products recalls found in CPSC database (secondary review). K&H heated beds category note: unrelated 2010/2012 recalls were other brands. Scope: US; re-verify before publish.",
  "k-and-h-cooling-pet-bed":
    "RECALL CHECK 2026-11-27: No K&H Pet Products recalls found in CPSC database (secondary review). Scope: US; re-verify before publish.",
  "dunbar-academy":
    "RECALL CHECK 2026-11-27: n/a — digital subscription product, no physical-goods recall surface. Identity verified: Dunbar Academy is a paid subscription video library by Dr. Ian Dunbar (dunbaracademy.com).",
  "zak-george-dog-training":
    "RECALL CHECK 2026-11-27: n/a — digital product, no physical-goods recall surface. Identity verified: Zak George's Dog Training offers free intro content + paid programs/courses (zakgeorge.com); editorial must distinguish free vs paid tiers.",
};

const { data: products } = await sb.from("products").select("id,slug");
const idBySlug = Object.fromEntries(products.map((p) => [p.slug, p.id]));
let updated = 0;
for (const [slug, note] of Object.entries(RESULTS)) {
  const pid = idBySlug[slug];
  if (!pid) { console.log("missing", slug); continue; }
  const { data: ev } = await sb.from("evidence_items").select("id,notes")
    .eq("product_id", pid).eq("evidence_type", "manufacturer_page").maybeSingle();
  if (!ev) { console.log("no evidence", slug); continue; }
  if (ev.notes?.includes("RECALL CHECK 2026-11-27")) { console.log("skip", slug); continue; }
  const { error } = await sb.from("evidence_items")
    .update({ notes: `${ev.notes}\n${note}` }).eq("id", ev.id);
  if (error) throw new Error(`${slug}: ${error.message}`);
  updated++;
}
console.log(`recall results appended: ${updated}`);
