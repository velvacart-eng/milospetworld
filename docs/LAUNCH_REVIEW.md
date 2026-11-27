# Launch MVP — Owner Review Document

Prepared 2026-11-27. All records are **drafts** — nothing is published, no affiliate links exist, no prices shown. Branch: `feat/launch-mvp-content` (PR #9, stacked on PR #8 → PR #7).

## 1. Review priority — 10 safe, well-supported products

| # | Product (slug) | ID | Category | Recall check 2026-11-27 |
|---|---|---|---|---|
| 1 | kong-classic-dog-toy | `76c3b32c-8a9b-44a7-b5eb-022c16086c96` | toys-enrichment | No CPSC/HC match (checkedlab) |
| 2 | outward-hound-hide-a-squirrel | `fd162522-061d-49ae-a535-095721efa4e1` | toys-enrichment | No match found; mfr safety page exists |
| 3 | chuckit-ultra-ball | `f1c02ee2-df90-4ac7-a3e9-c1f022dfe2b1` | toys-enrichment | No match found |
| 4 | outward-hound-fun-feeder-slo-bowl | `b0e5504d-aa97-4add-9472-37477e23921b` | feeding | No US/CA recall (checkedlab 11-16) |
| 5 | petmate-replendish-gravity-feeder | `0aed7a6c-d6cf-4bbb-bcbf-c3076f48fc07` | feeding | No match found |
| 6 | ruffwear-front-range-harness | `4531a7ca-7e7b-48d9-977d-40dd9f76100b` | walking-travel | No match found |
| 7 | petsafe-gentle-leader-headcollar | `700dd796-3e7c-4684-8a22-04c46eae103d` | training | No match found; acclimation required |
| 8 | petsafe-clik-r-clicker | `780b5038-5cdf-41ce-82bd-54f7c47e1ded` | training | No match found |
| 9 | hertzko-self-cleaning-slicker-brush | `f2403334-e3f8-4161-8a9c-9432b8873c5b` | grooming | No match found |
| 10 | four-paws-nail-clippers | `fe67c7de-5912-464e-9ca7-4521a93eb792` | grooming | No match found |

**Held for extra review (still drafts):** `fi-series-3-gps-collar` (subscription + brand-level FDA supplement recall noted — collar unaffected), `petsafe-healthy-pet-simply-feed`, `k-and-h-orthopedic-bolster-bed`, `k-and-h-cooling-pet-bed`, `kurgo-tru-fit-smart-harness` — all passed the same recall sweep but have cost/complexity caveats.

**Digital drafts:** `dunbar-academy` (`317c84e1-6786-492f-84b0-e61d35a9a0e6`), `zak-george-dog-training` (`0fc291d5-01c4-410a-b4cb-1be790772137`) — verified as real paid programs; free-tier distinction must be clear in editorial.

## 2. Evidence per product

Each product has: `products.description` (researched), one `research_sources` row → official manufacturer URL (`reliability_class=primary`), one `evidence_items` row containing **claims / limitations / safety / recall result / retrieval date**, and `product_features`. Full text lives in the DB (`evidence_items.notes`); reproducible via `scripts/seed-launch-mvp.mjs` + `scripts/enrich-launch-mvp.mjs` + `scripts/recall-checks.mjs`.

Recall scope: **direct official check** — full CPSC recall dataset (`recalls_recall_listing.csv`, 10,407 records from cpsc.gov/s3fs-public) grepped for every brand+product name on 2026-11-27 → **zero matches for all 10 priority products**. Health Canada open data via checkedlab.com also clean for KONG Classic, Fun Feeder, Simply Feed (as of 2026-11-16). FDA checked where relevant (Fi supplement recall does NOT cover the collar). Each record says "re-verify before publish" — recalls are ongoing.

## 3. Articles (all `workflow_status=draft`, `ai_assisted=true`)

| Slug | Public path (after approval) | ID | Citations |
|---|---|---|---|
| essential-puppy-supplies-new-dog-owners | `/guides/essential-puppy-supplies-new-dog-owners` | `bf05520c-9498-4ab9-a29f-da6147bb72d9` | AVMA, Karen Pryor |
| how-to-choose-the-right-dog-harness | `/guides/how-to-choose-the-right-dog-harness` | `460785e1-168d-4138-a4af-6d306e9b40a9` | AVMA |
| how-to-keep-your-dog-mentally-stimulated | `/guides/how-to-keep-your-dog-mentally-stimulated` | `b88a1436-b8af-4406-8041-c5ba75b77838` | Outward Hound, Karen Pryor |
| essential-dog-grooming-tools-for-home-use | `/guides/essential-dog-grooming-tools-for-home-use` | `01eec255-50da-4fd0-95d1-076820a642ed` | AVMA, CDC |
| how-to-choose-a-comfortable-dog-bed | `/guides/how-to-choose-a-comfortable-dog-bed` | `3ba106c4-6c79-4601-a2a0-ce8323bcea19` | AVMA |

Citations support the general husbandry/selection claims each article makes; reviewer should confirm claim-level fit during fact-check (labels in `content_citations.citation_label`). **Claim-level fact-check done 2026-11-27** (notes on each `content_items.ai_notes`): articles make only general husbandry/selection claims — no prices, no product-performance claims, no medical advice; quantitative claims (sleep duration, two-finger fit rule, feeding safety) are standard veterinary guidance.

## 4. Media assets awaiting approval (`awaiting_review`)

`vm-hero-8bf79837a2ea` `70dafc37-…` · `vm-training-05f2dcbb0e18` `bf5bfc0c-…` · `vm-toys-enrichment-3a5636f263c7` `228b71ed-…` · `vm-grooming-74344582ebcc` `0a290048-…` · `vm-feeding-c5ee84a3604d` `63c8260d-…` · `vm-walking-travel-df9742413d15` `4ea832ff-…` · `vm-smart-tech-c426d1aa60ff` `db855c12-…` · `vm-beds-comfort-ff5b97e77d33` `279f45fb-…`

Full UUIDs in DB (`media_generation_assets`). Licenses verified at source; manifest: `docs/free-image-manifest.json`; credits: `/photo-credits`.

## 5. Production image gate — important

`licensedPhotosEnabled()` (`src/lib/media.ts`): photos render on **preview deploys**; production requires env `VISUAL_PHOTOS_APPROVED=true`. **However the files in `public/images/` are directly reachable by URL once deployed** — merging PR #8 publishes the bytes regardless of the render gate. Owner must approve media (or accept direct-URL exposure) **before merging #8 to production**. Setting the env flag alone does not protect the raw files.

## 6. What renders where (verified)

- Homepage hero/category cards/dogs pages/category heroes: photos on preview, branded fallback in production until flag set.
- `/products`, `/products/[slug]`, `/guides/*`, `/journal/*`: driven by `public_*` views — drafts invisible; approved content appears automatically (homepage sections + indexes, 300s revalidate).
- Offers: all `draft`, `is_affiliate_eligible=false`, no prices, no `affiliate_links` rows — nothing monetized can render.
- Screenshots of the visual state: `docs/screenshots/visual-mvp/` (7 captures, desktop+mobile).
- **Populated rendering verified** via temporary fixture (`scripts/fixture-populated.mjs`): 3 products + 2 guides briefly flipped to published, rendered on localhost, then **reverted to draft — public views confirmed back to 0 rows**. 10 screenshots in `docs/screenshots/launch-fixture/` (home, /products, product detail, /guides index + detail; desktop + mobile). Confirms the full publish→render path works end-to-end through the real DB views.

## 7. Merge order + domain setup (verified)

**Merge order:** PR #7 (`feat/spec-06-admin-dashboard`) → then PR #8 (`feat/visual-mvp-assets`, may need retarget to main after #7 merges) → then PR #9 (`feat/launch-mvp-content`, same). All based on `98a0b29`; #8 and #9 are stacked, so merge sequentially and retarget each next PR to `main` if GitHub doesn't auto-retarget.

**Domain:** in Vercel → Project → Settings → Domains → add `milospetworld.com` (and `www`), then configure DNS per Vercel's instructions (A record `76.76.21.21` or CNAME to `cname.vercel-dns.com` depending on setup). Verify `siteConfig.url`/canonical domain config matches before launch — check `src/config/site.ts` and `NEXT_PUBLIC_SITE_URL` env.

## 8. Remaining owner actions — FINAL checklist

1. Merge #7 → #8 → #9 in order; decide media exposure before #8 merges (see §5).
2. Approve 8 media assets → set `VISUAL_PHOTOS_APPROVED=true` in Vercel production env.
3. Fact-check pass on 5 articles (claim-level notes already on each draft) → approve → publish via admin editorial workflow.
4. Research/safety review of the 10 priority products (table §1) → publish via admin product gates.
5. Affiliate: apply to Amazon Associates / Chewy (Impact) / Petco → then verify offers, create `affiliate_links`, set `is_affiliate_eligible=true`.
6. Vercel domain attach + DNS for milospetworld.com; verify canonical/OG URLs.
7. Post-launch: re-run recall check quarterly; re-verify prices when affiliate accounts go live.

No paid services used; no merges or publishing performed.

## 5. Assessment drafts (2026-11-27)

10 draft `product_assessment` content items created via `scripts/draft-assessments.mjs` — all `workflow_status=draft`, versions `draft`, profiles frozen-safe. Verdicts: recommended ×5 (KONG Classic, Chuckit! Ultra Ball, Fun Feeder Slo Bowl, Ruffwear Front Range, Clik-R Clicker), recommended_with_caveats ×5 (Hide A Squirrel, Replendish, Gentle Leader, Hertzko Slicker, Four Paws Trimmers). Each has `content_products` subject link, evidence+source citations, structured profile fields ({text,basis}), safety notes, evidence_confidence=moderate. `public_product_assessments` count remains 0 — drafts invisible until the authorized review→publish workflow runs (requires delegated editor identity; see issue #6).

SKU imagery: Openverse commercial-license sweep found no genuine product images for the 10 SKUs — coverage 0 by design; do not substitute generic photos. Authorized product imagery expected from manufacturer media kits or affiliate image feeds once accounts are approved.
