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
4. **Review held items**: decide Doggy Dan (primary-source method review) and
   Baxter & Bella (held — dominance-based techniques reported by independent
   reviews; verify against primary sources before any listing).
5. **DNS**: registrar records for `milospetworld.com` + `www` (values in
   `docs/LAUNCH_OPS.md` §3), then Search Console/Bing verification.
6. **Fact-check** the 5 published guides before driving traffic.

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
