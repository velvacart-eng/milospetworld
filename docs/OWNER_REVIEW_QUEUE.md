# Owner Review Queue — Launch Catalogue (2026-11-27)

Everything below is **draft/invisible**. Nothing is public, nothing has an
affiliate URL, and no editorial or safety gate has been bypassed. This file is
the single consolidated queue for owner review before launch.

## Inventory

| Item | Count | Status |
|---|---|---|
| Products | 37 (12 digital, 25 physical) | all `lifecycle_status=draft` |
| Product assessments | 37 | all `workflow_status=draft` |
| Comparisons | 3 | all `status=draft` |
| Guide drafts | 12 | all `workflow_status=draft` |
| Offers with `affiliate_url` | 0 | all `is_affiliate_eligible=false` |

## Eligible products (35)

35 products are eligible for the launch catalogue. Excluded from the eligible
count:

- **`zak-george-dog-training`** — free course (30 Day Perfect Pup, hosted by
  Pupford). Not a monetizable product; covered under `pupford-academy`.
- **`doggy-dan-online-trainer`** — HELD. Pack-leader/"alpha" framing conflicts
  with the reward-based screen; verdict `hold_pending_method_review` pending
  primary-source review of the actual methods.

Digital programs (12): brain-training-for-dogs, k9-of-mine-30-things,
dogmantics-academy, fenzi-dog-sports-academy, three-lost-dogs-academy, woofz,
spiritdog-training, pupford-academy, dunbar-academy, k9-training-institute,
doggy-dan-online-trainer (held), zak-george-dog-training (free).

## Draft comparisons (3)

- `online-dog-training-programs-compared` — Brain Training, K9 of Mine,
  SpiritDog, K9TI
- `positive-reinforcement-dog-academies` — Dogmantics, 3 Lost Dogs, Fenzi,
  Pupford
- `durable-fetch-and-enrichment-toys` — KONG Flyer/Wubba, Chuckit launcher +
  indoor roller, West Paw Toppl

## Draft guides (12)

Buying guides: online dog training programs, puzzle toys, fetch toys, no-pull
harnesses, automatic feeders. Educational: leash pulling, puppy house
training, dog body language, crate training, exercise needs, separation
anxiety, positive reinforcement vs dominance.

## ClickBank verification (2026-11-27)

- **Brain Training for Dogs**: vendor ID `brainydogs` confirmed on the
  official affiliates page. Hoplink format:
  `https://<your-clickbank-username>.brainydogs.hop.clickbank.net/`
  (75% commission per ClickBank marketplace data; 60-day guarantee).
  **Caveat**: ClickBank marketplace feeds show the listing may be delisted —
  verify the offer is still active inside your ClickBank account before
  generating hoplinks.
- **K9 of Mine — 30 Things**: sold via ClickBank checkout but the vendor ID
  is not publicly listed — find it inside the ClickBank marketplace. Price
  discrepancy verified: Thinkific storefront $49.99 vs k9ofmine.com $99 —
  confirm the ClickBank checkout price. Instructor: Kayla Fratt, CDBC (IAABC).

## Owner actions (in order)

1. **ClickBank**: generate hoplinks for `brain-training-for-dogs` (and any
   other approved ClickBank offers). Paste each into
   `/admin/products/[id]` → Offers tab → Affiliate URL. The URL validator
   accepts `*.hop.clickbank.net` and merchant domains; it rejects anything
   else. Set `last_verified_at` — public offers require verification within
   180 days.
2. **Program approvals**: apply for direct/Impact programs as ready
   (Dogmantics, 3 Lost Dogs, Fenzi, Woofz, K&H, Kurgo, PetSafe, Trixie,
   Chuckit). Mark `affiliate_programs.partner_status` as approvals land.
3. **Publish assessments**: run `node scripts/publish-launch-assessments.mjs`
   with your own login (dry-run first, then `--apply` per item). Requires a
   delegated editor account with `editorial.review` + `content.publish`.
   Guides and comparisons publish through the same editorial workflow —
   comparisons additionally need `status='published'` on the `comparisons`
   row (service-role/SQL; public views only expose published rows whose
   products are all publicly visible).
4. **Review held items**: decide Doggy Dan (primary-source method review) and
   Baxter & Bella (held — dominance-based techniques reported by independent
   reviews; verify against primary sources before any listing).
5. **DNS**: registrar records for `milospetworld.com` + `www` (values in
   `docs/LAUNCH_OPS.md` §3), then Search Console/Bing verification.
6. **Fact-check** the 5 published guides before driving traffic.

## Owner review dashboard

`/admin/review` (Workspaces → Review) is the consolidated, prioritized queue:
draft products sorted by fewest blockers first, each with lifecycle/editorial
status, assessment state, feature/media/evidence/offer counts, computed
publication blockers, and deep links to editors/previews.

**Publishing happens entirely in the dashboard — no terminal needed.** Each
row has an explicit per-item control:

- **Products** → "Approve & publish": runs the full gated chain as your
  account (lifecycle → safety → editorial → assessment record → submit →
  review → publish_product → publish_content_item). You must type the
  product slug to confirm that specific item. Requires products.write +
  safety.review + editorial.write + editorial.review + content.publish.
- **Guides/journal** → "Publish" (same slug-confirm; submit → approve →
  publish) or "Reject" (requires a reason; records a rejected review
  decision, publishes nothing).
- **Comparisons** → "Publish" — refuses until every member product is
  public, then sets status='published'.

Nothing is auto-approved; every action writes audit events under your user
ID. The CLI script `scripts/publish-launch-assessments.mjs` remains as a
fallback for bulk runs.

`scripts/audit-publication-readiness.mjs` is a read-only audit (run anytime):
per-product description/features/evidence/media/offer/safety gaps, thin or
uncited content bodies, price mentions needing currency verification, and
comparison integrity.

## Known evidence gaps (honest list)

- **Product photography**: no licensed SKU images obtained yet. Every
  product now has an original branded editorial cover in `product_media`
  (`source=original-editorial`, approved) — digital programs get a branded
  program card; physical products get an explicit "Product photo coming
  soon" placeholder card. These are site-authored graphics, not product
  photographs and not AI lookalikes. Licensed manufacturer/retailer images
  should be added via the media workspace when kits arrive; they will sort
  alongside these covers. Requests drafted in `docs/SKU_IMAGE_SOURCES.md`;
  affiliate feeds (Amazon PA-API, Chewy/Impact) unlock once accounts are
  approved.
- **FAQs**: no dedicated FAQ schema exists; Q&A-style content is covered
  inside assessment bodies (`important_considerations`, trade-offs). A
  product_faqs table can be added later if wanted.
- **Comparisons**: 3 drafts complete with weighted criteria + per-product
  verdicts; publish order matters — products first, then set
  `comparisons.status='published'`.

## Engineering notes

- Public offers only render when the full chain is satisfied: product
  published + safety cleared + editorial approved + offer `active` +
  `is_affiliate_eligible` + `last_verified_at` within 180 days + merchant and
  program approved. Pending offers show a non-clickable "Affiliate link
  pending" label — never a fake link.
- `/training` hub is live and populates automatically as digital products
  publish. Comparisons and guides publish through the same editorial workflow.
- Offer URL editing is admin-only (`offers.manage` permission), HTTPS-only,
  and host-allowlisted (merchant domain or recognised affiliate-network
  hosts). No deploy needed — edits take effect on next page render.
