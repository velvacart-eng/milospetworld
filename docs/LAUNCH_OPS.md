# Launch Ops Checklist (owner actions)

Everything below is owner-side. Devin cannot do these without credentials
or external accounts. Ordered by lead time — start the slow ones first.

## 1. Affiliate applications (start today — longest lead)

| Program | Network | What you get | URL |
| ------- | ------- | ------------ | --- |
| Amazon Associates | Amazon | PA-API product images + affiliate links for all Amazon-stocked SKUs (KONG, Chuckit!, Petmate, PetSafe, Hertzko, Four Paws) | affiliate-program.amazon.com |
| Chewy | Impact or Rakuten | Product images + links (Outward Hound, KONG, Petmate stocked) | chewy.com/affiliate or network dashboard |
| Petco | (network varies) | Backup coverage | petco.com affiliate page |

Rules: apply with the **live site URL** (milospetworld.vercel.app is fine;
swap to milospetworld.com after DNS). Have 5 published guides live already
— that satisfies most "live site" requirements. Do NOT paste affiliate
links into the site until approval + `offers` records updated.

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

1. Vercel → project `milospetworld` → Settings → Domains → add
   `milospetworld.com` and `www.milospetworld.com`.
2. At your registrar DNS, add the records Vercel shows (typically:
   - `A` record `@` → `76.76.21.21`
   - `CNAME` `www` → `cname.vercel-dns.com`)
3. Vercel auto-issues SSL once DNS propagates (minutes–48h).
4. After live, update `siteConfig.url` in `src/config/site.ts` to
   `https://milospetworld.com` and tell Devin — canonical/sitemap/OG
   tags follow it.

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
