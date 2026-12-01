// Milo's Pet World — auto-posting to Pinterest, Facebook Page, Instagram.
// Usage:
//   node scripts/social-post.mjs status            → show what's posted
//   node scripts/social-post.mjs next              → post next pin to all platforms
//   node scripts/social-post.mjs next pinterest    → post to one platform only
//   node scripts/social-post.mjs pinterest-boards  → list boards (to get BOARD_ID)
//   node scripts/social-post.mjs meta-info         → show FB Page + IG user IDs
//
// Env vars (put in .env.local):
//   PINTEREST_ACCESS_TOKEN, PINTEREST_BOARD_ID
//   FB_PAGE_ACCESS_TOKEN, FB_PAGE_ID, IG_USER_ID
//   SITE_URL (optional, defaults to https://milospetworld.com)

import { readFileSync, writeFileSync, existsSync } from 'fs';

const SITE = process.env.SITE_URL || 'https://milospetworld.com';
const STATE_FILE = 'scripts/social-state.json';
const GRAPH = 'https://graph.facebook.com/v21.0';

// Pinterest board IDs (from pinterest-boards command)
const BOARD_IDS = {
  'gift-guide': '257338634897243471', // Dog Gift Ideas
  'golden-retriever': '257338634897243499', // Dog Breeds
  'leash-fix': '257338634897231129', // Dog Training Tips
  shedding: '257338634897243516', // Dog Grooming
  'new-puppy': '257338634897231132', // Puppy Essentials
  'french-bulldog': '257338634897243499', // Dog Breeds
  husky: '257338634897243499', // Dog Breeds
  'clean-paws': '257338634897243516', // Dog Grooming
  travel: '257338634897231135', // Dog Gear Deals
  monitor: '257338634897231135', // Dog Gear Deals
};

import POSTS from './social-content.mjs';
import POSTS2 from './social-content-2.mjs';
const ALL_POSTS = [...POSTS, ...POSTS2];


// ---------- env ----------
function loadEnv() {
  if (existsSync('.env.local')) {
    for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}
loadEnv();

// ---------- state ----------
function loadState() {
  if (existsSync(STATE_FILE)) return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
  return { posts: {} };
}
function saveState(s) {
  writeFileSync(STATE_FILE, JSON.stringify(s, null, 2));
}

// ---------- helpers ----------
const img = (slug, kind) => `${SITE}/social/${slug}/${kind}.jpg`;
const abs = (link) => (link.startsWith('http') ? link : `${SITE}${link}`);

async function postPinterest(p) {
  const token = process.env.PINTEREST_ACCESS_TOKEN;
  const boardId = BOARD_IDS[p.slug] || process.env.PINTEREST_BOARD_ID;
  if (!token || !boardId) return { ok: false, reason: 'missing PINTEREST_ACCESS_TOKEN or board ID' };
  const res = await fetch('https://api.pinterest.com/v5/pins', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      board_id: boardId,
      title: p.pinterest.title.slice(0, 100),
      description: p.pinterest.description.slice(0, 800),
      link: abs(p.pinterest.link),
      media_source: { source_type: 'image_url', url: img(p.slug, 'pinterest'), is_standard: true },
    }),
  });
  const data = await res.json().catch(() => ({}));
  return res.ok
    ? { ok: true, id: data.id }
    : { ok: false, reason: `Pinterest ${res.status}: ${JSON.stringify(data).slice(0, 300)}` };
}

async function postFacebook(p) {
  const token = process.env.FB_PAGE_ACCESS_TOKEN;
  const pageId = process.env.FB_PAGE_ID;
  if (!token || !pageId) return { ok: false, reason: 'missing FB_PAGE_ACCESS_TOKEN or FB_PAGE_ID' };
  const caption = `${p.facebook}\n${abs(p.pinterest.link)}`;
  const body = new URLSearchParams({ url: img(p.slug, 'feed'), caption, access_token: token });
  const res = await fetch(`${GRAPH}/${pageId}/photos`, { method: 'POST', body });
  const data = await res.json().catch(() => ({}));
  return res.ok && data.id
    ? { ok: true, id: data.id }
    : { ok: false, reason: `Facebook ${res.status}: ${JSON.stringify(data).slice(0, 300)}` };
}

async function postInstagram(p) {
  const token = process.env.FB_PAGE_ACCESS_TOKEN;
  const igId = process.env.IG_USER_ID;
  if (!token || !igId) return { ok: false, reason: 'missing FB_PAGE_ACCESS_TOKEN or IG_USER_ID' };

  const container = await fetch(`${GRAPH}/${igId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      image_url: img(p.slug, 'feed'),
      caption: p.instagram.slice(0, 2200),
      access_token: token,
    }),
  });
  const cData = await container.json().catch(() => ({}));
  if (!container.ok || !cData.id) {
    return { ok: false, reason: `IG container ${container.status}: ${JSON.stringify(cData).slice(0, 300)}` };
  }

  // IG needs a moment to process the image before publishing
  await new Promise((r) => setTimeout(r, 5000));

  const pub = await fetch(`${GRAPH}/${igId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ creation_id: cData.id, access_token: token }),
  });
  const pData = await pub.json().catch(() => ({}));
  return pub.ok && pData.id
    ? { ok: true, id: pData.id }
    : { ok: false, reason: `IG publish ${pub.status}: ${JSON.stringify(pData).slice(0, 300)}` };
}

const PLATFORMS = { pinterest: postPinterest, facebook: postFacebook, instagram: postInstagram };

// ---------- commands ----------
const [cmd, arg] = process.argv.slice(2);

if (cmd === 'status') {
  const state = loadState();
  ALL_POSTS.forEach((p, i) => {
    const s = state.posts[p.slug] || {};
    const done = ['pinterest', 'facebook', 'instagram'].filter((k) => s[k]).join(', ') || 'none';
    console.log(`${i + 1}. ${p.slug.padEnd(18)} → ${done}`);
  });
  process.exit(0);
}

if (cmd === 'pinterest-boards') {
  const token = process.env.PINTEREST_ACCESS_TOKEN;
  if (!token) {
    console.log('Set PINTEREST_ACCESS_TOKEN in .env.local first.');
    process.exit(1);
  }
  const res = await fetch('https://api.pinterest.com/v5/boards?page_size=100', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) {
    console.log(`Error ${res.status}:`, JSON.stringify(data).slice(0, 400));
    process.exit(1);
  }
  for (const b of data.items || []) console.log(`${b.id}  →  ${b.name}`);
  process.exit(0);
}

if (cmd === 'meta-info') {
  const token = process.env.FB_PAGE_ACCESS_TOKEN;
  const pageId = process.env.FB_PAGE_ID;
  if (!token || !pageId) {
    console.log('Set FB_PAGE_ACCESS_TOKEN + FB_PAGE_ID in .env.local first.');
    process.exit(1);
  }
  const page = await fetch(`${GRAPH}/${pageId}?fields=name,instagram_business_account&access_token=${token}`).then((r) => r.json());
  console.log('Page:', JSON.stringify(page, null, 2));
  if (page.instagram_business_account?.id) {
    console.log(`\nSet this in .env.local → IG_USER_ID=${page.instagram_business_account.id}`);
  } else {
    console.log('\nNo Instagram business account linked to this Page. Link IG (Business) to the FB Page in Meta settings.');
  }
  process.exit(0);
}

if (cmd === 'refresh') {
  // Exchange PINTEREST_REFRESH_TOKEN for a new access token (tokens last ~30 days)
  const appId = process.env.PINTEREST_APP_ID;
  const appSecret = process.env.PINTEREST_APP_SECRET;
  const refreshToken = process.env.PINTEREST_REFRESH_TOKEN;
  if (!appId || !appSecret || !refreshToken) {
    console.log('Need PINTEREST_APP_ID, PINTEREST_APP_SECRET, PINTEREST_REFRESH_TOKEN in .env.local');
    process.exit(1);
  }
  const res = await fetch('https://api.pinterest.com/v5/oauth/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${appId}:${appSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.log(`Refresh failed ${res.status}:`, JSON.stringify(data).slice(0, 300));
    process.exit(1);
  }
  console.log('New access token (update PINTEREST_ACCESS_TOKEN in .env.local):');
  console.log(data.access_token);
  if (data.refresh_token) console.log('\nNew refresh token (update PINTEREST_REFRESH_TOKEN):');
  if (data.refresh_token) console.log(data.refresh_token);
  process.exit(0);
}

if (cmd === 'next') {
  const state = loadState();
  const targets = arg ? [arg] : Object.keys(PLATFORMS);
  const invalid = targets.filter((t) => !PLATFORMS[t]);
  if (invalid.length) {
    console.log(`Unknown platform(s): ${invalid.join(', ')}. Use: ${Object.keys(PLATFORMS).join(', ')}`);
    process.exit(1);
  }

  // find first post that still has unposted platforms
  const post = ALL_POSTS.find((p) => targets.some((t) => !state.posts[p.slug]?.[t]));
  if (!post) {
    console.log('All posts complete! 🎉 Add more entries to POSTS to continue.');
    process.exit(0);
  }

  console.log(`Posting "${post.slug}" → ${SITE}/social/${post.slug}/\n`);
  state.posts[post.slug] = state.posts[post.slug] || {};

  for (const t of targets) {
    if (state.posts[post.slug][t]) {
      console.log(`  ${t}: already posted, skipping`);
      continue;
    }
    const r = await PLATFORMS[t](post);
    if (r.ok) {
      state.posts[post.slug][t] = new Date().toISOString();
      console.log(`  ${t}: ✅ posted (${r.id})`);
    } else {
      console.log(`  ${t}: ❌ ${r.reason}`);
    }
    saveState(state);
  }
  process.exit(0);
}

console.log(`Commands: status | next [platform] | pinterest-boards | meta-info`);
process.exit(1);
