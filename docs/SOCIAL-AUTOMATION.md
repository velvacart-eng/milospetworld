# Social Auto-Posting Setup — Pinterest + Facebook + Instagram

One command posts the next pin to all 3 platforms:

```bash
node scripts/social-post.mjs next
```

Images live in `public/social/<slug>/` and are served at
`https://milospetworld.com/social/<slug>/{pinterest,feed}.jpg` —
**the site must be deployed before Instagram posting works** (IG API
requires a public image URL).

## 1. Pinterest (~10 min)

1. Go to **developers.pinterest.com** → log in with the Pinterest
   business account connected to Metricool.
2. **Create app** → name it "Milo's Pet World", describe it, accept terms.
3. Under the app → **Access token** section → generate a token with
   scopes: `boards:read`, `pins:read`, `pins:write`.
4. Run `node scripts/social-post.mjs pinterest-boards` (with the token
   in `.env.local`) to list your boards → copy the board ID you want
   pins on (e.g. "Dog Breeds").
5. Set in `.env.local`:
   ```
   PINTEREST_ACCESS_TOKEN=<token>
   PINTEREST_BOARD_ID=<board-id>
   ```

> Trial access is enough to pin to your own boards. Pinterest tokens
> expire (~30 days) — regenerate and update `.env.local` when posting
> starts failing with 401.

## 2. Facebook Page + Instagram (~20 min)

Both use one Meta app + one Page access token.

1. Go to **developers.facebook.com** → **Create App** → type "Business".
2. Add products: **Facebook Login** and **Instagram Graph API** (or
   "Instagram" product).
3. **Facebook Login → Settings** → add `https://localhost` as an
   allowed redirect (or use Graph API Explorer directly).
4. Open **Graph API Explorer** → select your app → add permissions:
   `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`,
   `instagram_basic`, `instagram_content_publish`, `business_management`.
5. Click **Generate Access Token** → log in → approve.
6. Exchange for a **long-lived token** (60 days, page tokens derived
   from it never expire):
   ```
   GET https://graph.facebook.com/v21.0/oauth/access_token
     ?grant_type=fb_exchange_token
     &client_id=<APP_ID>&client_secret=<APP_SECRET>
     &fb_exchange_token=<SHORT_LIVED_TOKEN>
   ```
7. Get your **Page access token**:
   ```
   GET https://graph.facebook.com/v21.0/me/accounts?access_token=<LONG_LIVED_TOKEN>
   ```
   Pick the Milo's Pet World page → copy `access_token` + `id`.
8. Set `FB_PAGE_ACCESS_TOKEN` + `FB_PAGE_ID` in `.env.local`, then run:
   ```
   node scripts/social-post.mjs meta-info
   ```
   It prints your `IG_USER_ID` — add it to `.env.local`.

> Requirements: IG account must be **Business or Creator** and linked
> to the Facebook Page (IG app → Settings → Account type → switch to
> Business → link Page). You already connected IG to Metricool so this
> is likely done.

## 3. Post daily

```bash
node scripts/social-post.mjs status     # what's been posted
node scripts/social-post.mjs next       # post next pin to all 3
node scripts/social-post.mjs next pinterest   # retry one platform only
```

- State is saved in `scripts/social-state.json` — safe to re-run; each
  platform is only posted once per pin.
- Failed platforms retry automatically on the next `next` run.
- To fully automate daily: Windows Task Scheduler → run
  `node scripts/social-post.mjs next` once per day.

## Content

All 10 posts (image, Pinterest title/description/link, IG + FB captions)
live in the `POSTS` array at the top of `scripts/social-post.mjs`.
Add new entries there + drop images in `public/social/<slug>/` to
extend the calendar. Original copy source: `marketing/SOCIAL-CALENDAR.md`.
