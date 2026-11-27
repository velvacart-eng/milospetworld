# Launch Ops Checklist (owner actions)

Everything below is owner-side. Devin cannot do these without credentials
or external accounts. Ordered by lead time — start the slow ones first.

## 1. Affiliate applications (start today — longest lead)

| Program | Network | What you get | URL |
| ------- | ------- | ------------ | --- |
| Amazon Associates | Amazon | PA-API product images + affiliate links for all Amazon-stocked SKUs (KONG, Chuckit!, Petmate, PetSafe, Hertzko, Four Paws) | affiliate-program.amazon.com |
| Chewy | **Impact** (verified 2026-11 — no longer Partnerize) | Product images + links; US rate not published, ~4% commonly reported; Chewy CA publishes 4% | chewy.com/app/content/affiliate → apply via Impact |
| Direct manufacturers | — | Press kits / image licenses (Outward Hound, KONG, Ruffwear) | see §2 |

**Verified program requirements (checked 2026-11-27):**
- **Amazon Associates**: site needs original content (~10+ posts — satisfied
  by the 5 published guides), public About + Privacy pages (both live),
  and **3 qualifying sales within 180 days** of applying or the account is
  withdrawn. Personal orders don't count. Apply at
  affiliate-program.amazon.com with `milospetworld.com` once DNS is live
  (vercel.app URL works for the application too).
- **Chewy**: apply through **Impact** only (chewy.com/app/content/affiliate).
  Websites use the affiliate path; the Creator Track is for social-first
  creators. No published minimum traffic; Chewy reserves refusal on
  content-quality grounds — our editorial pages qualify.
- Petco: optional backup, evaluate after the above two.

Rules: apply with the **live site URL**. Have 5 published guides live
already — that satisfies most "live site" requirements. Do NOT paste
affiliate links into the site until approval + `offers` records updated.
No scraping of affiliate feeds; use official APIs (PA-API, Impact links).

## 2. Manufacturer image permission requests (drafts — send manually)

Send from the site owner's email; request hi-res product photography for
editorial review pages. Template:

> Subject: Product image licensing request — Milo's Pet World (independent dog product review site)
>
> Hello [Brand] team,
>
> I'm the editor of Milo's Pet World, an independent dog-product research
> and review site (milospetworld.vercel.app). We publish evidence-based
> assessments of [PRODUCT NAME].
>
> Could you provide hi-resolution product images (white-background pack
> shots preferred) for use on our editorial assessment pages? We'd credit
> [BRAND] and link to your product page. Please let me know your image
> usage terms.
>
> Thanks,
> [Owner name]

Priority order: Outward Hound (media@outwardhound.com — they advertise
hi-res photo support), KONG (kongcompany.com press contact), Ruffwear,
PetSafe, Four Paws/United Pet Group, Petmate (Chuckit!), Hertzko.

## 3. DNS — attach milospetworld.com

**Done (Devin, 2026-11-27):** both `milospetworld.com` and
`www.milospetworld.com` are added to the Vercel `milospetworld` project.
Vercel's verification shows the domain is not yet pointing at Vercel —
registrar DNS still needs the records below.

At your registrar DNS for `milospetworld.com`, add **exactly**:

| Type | Name | Value |
| ---- | ---- | ----- |
| A | `@` | `216.198.79.1` |
| A | `@` | `64.29.17.1` |
| CNAME | `www` | `c6310010786aef13.vercel-dns-017.com.` |

(alternative for `www`: `cname.vercel-dns.com.` — either works; or point
nameservers to `ns1.vercel-dns.com` / `ns2.vercel-dns.com` instead of A/CNAME
records — pick ONE approach, not both.)

Then run: `npx vercel domains verify milospetworld.com` (or tell Devin).
Vercel auto-issues SSL once DNS propagates (minutes–48h). `siteConfig.url`
already points at `https://milospetworld.com`, so canonicals/sitemap/OG
need no code change once DNS is live.

## 4. Publish the 10 assessments (after your review)

```bash
# dry run first (writes nothing)
node scripts/publish-launch-assessments.mjs

# then execute — it asks per product; type the product slug or 'y'
SUPABASE_REVIEW_EMAIL=<you> SUPABASE_REVIEW_PASSWORD=<yours> \
  node scripts/publish-launch-assessments.mjs --apply
```

Or single item: add `--item kong-classic-dog-toy`.
Script audited: dry-run default, per-item typed confirmation, fail-closed
per product, idempotent skips, reviewer = your real account (no
impersonation, no service-role gate bypass). See `docs/OWNER_REVIEW_PATH.md`.

Admin click path (if you prefer the UI over the script):
1. Sign in at `/admin/login`.
2. `/admin/editorial` shows the 10 `assessment-*` drafts (read-only
   inspection — authoring UI is deferred, so publication runs through the
   script/RPC workflow above, which is the authorized path).
3. `/admin/products` shows the 10 draft products and their blockers.

## 5. Remaining owner-only items

- Approve/deny the 5 published guides' factual accuracy (already live —
  review at `/guides/*`; unpublish via `unpublish_content_item` if needed).
- Decide on `milospetworld.com` vs keeping `*.vercel.app`.
- Optional: create a delegated editor account at `/admin/users` if someone
  else should run step 4.
