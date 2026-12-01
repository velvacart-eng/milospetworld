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

const POSTS = [
  {
    slug: 'gift-guide',
    board: 'Dog Gift Ideas',
    pinterest: {
      title: "Christmas Gifts for Dogs They'll Actually Use — 2025 Guide",
      description:
        'Stop buying gifts your dog ignores! These 10 dog gifts actually get used — from puzzle toys to cozy beds and training gear. Perfect for the dog lover on your list. 🎄🐾\n\n#doggifts #dogchristmas #dogmom #dogdad #petlovers #dogcare #puppytraining',
      link: '/shop-by-need/gifts-for-dog-lovers',
    },
    instagram:
      '🎄 Dog gift guide is live — 10 gifts they\'ll ACTUALLY use, not ignore. 🐶\n\nFrom puzzle toys to cozy beds, these picks beat the usual stocking stuffers. Link in bio!\n\n#doggifts #dogchristmas #dogmom #dogdad #petlovers #dogcare #dogleash #puppytraining #doglover #pets',
    facebook:
      'Dog parents — skip the gifts that end up in the closet. 🎁\n\nWe rounded up 10 dog gifts that actually get used, from puzzle toys to cozy beds and training gear. No more ignored presents this holiday season.\n\nSee the full guide:',
  },
  {
    slug: 'golden-retriever',
    board: 'Dog Breeds',
    pinterest: {
      title: 'Golden Retriever Supplies Checklist — Essentials Every Owner Needs',
      description:
        'Golden retrievers are easy to love and easy to shop for wrong. This breed-specific checklist covers the right crate size, toys tough enough for power chewers, grooming tools for that double coat, and the health basics every golden parent should know. 🐕\n\n#goldenretriever #dogbreeds #dogsupplies #goldenretrieverpuppy #dogmom #dogdad #petparent',
      link: '/dog-breeds/golden-retriever',
    },
    instagram:
      'New golden retriever parent? Save this breed-specific checklist before you buy anything 🐕\n\nCrate size, chew-proof toys, double-coat grooming tools — everything covered. Link in bio!\n\n#goldenretriever #dogbreeds #goldenretrieverpuppy #dogmom #dogdad #petparent #dogsupplies #puppy',
    facebook:
      'Golden retrievers are easy to love — and easy to shop for wrong.\n\nThis breed-specific supply checklist covers the right crate size, toys tough enough for power chewers, grooming tools for that double coat, and health basics every golden parent should know.\n\nFull checklist:',
  },
  {
    slug: 'leash-fix',
    board: 'Dog Training Tips',
    pinterest: {
      title: 'Dog Pulls on Leash? 5 Fixes That Actually Work (No Yanking Needed)',
      description:
        'Leash pulling is the #1 dog problem owners search for. These 5 force-free fixes actually work — front-clip harness picks, loose-leash training technique, long-line practice, and when to call a pro. No more arm-wrestling walks. 🦮\n\n#dogtraining #leashtraining #puppytraining #dogbehavior #dogmom #dogdad #positivereinforcement',
      link: '/shop-by-need/improve-leash-manners',
    },
    instagram:
      'Dog pulls on leash? You\'re not alone — it\'s the #1 complaint we hear 🦮\n\n5 force-free fixes that actually work, no yanking required. Save this for your next walk!\n\n#dogtraining #leashtraining #dogmom #dogdad #positivereinforcement #dogbehavior #puppytraining #doglover',
    facebook:
      'Tired of being dragged around the neighborhood?\n\nLeash pulling is the most common dog problem owners face — and these 5 force-free fixes actually work. No more arm-wrestling walks.\n\nFull guide:',
  },
  {
    slug: 'shedding',
    board: 'Dog Grooming',
    pinterest: {
      title: 'How to Manage Dog Shedding — Tools & Tips for a Cleaner Home',
      description:
        'Shedding season hits hard. Best undercoat rakes for double coats, de-shedding tools that actually work, bath & brush routine, and how to keep furniture fur-free. 🐾\n\n#dogshedding #grooming #dogcare #deshedding #dogmom #petparent',
      link: '/shop-by-need/manage-shedding',
    },
    instagram:
      'Shedding season is coming 🐾 The right tools make ALL the difference — undercoat rakes, de-shedding picks, simple routines. Link in bio.\n\n#dogshedding #grooming #dogcare #deshedding #dogmom #petparent #doublesheddingseason',
    facebook:
      'Shedding season survival guide — the tools and routines that actually keep your home fur-free.\n\nFull guide:',
  },
  {
    slug: 'new-puppy',
    board: 'Puppy Care',
    pinterest: {
      title: 'New Puppy Checklist — The Only 10 Things You Actually Need First',
      description:
        'New puppy parents waste money on stuff they don\'t need. Only the real first-week essentials — correctly sized crate, collar & ID tag, puppy food & bowls, chew toys that survive teething. 🐶\n\n#newpuppy #puppychecklist #puppytraining #dogmom #dogdad #puppiesofinstagram #firstpuppy',
      link: '/shop-by-need/prepare-for-a-new-puppy',
    },
    instagram:
      'Bringing home a puppy? You need WAY less than you think — just these 10 essentials 🐶\n\nSave this checklist for your first week!\n\n#newpuppy #puppychecklist #puppytraining #dogmom #dogdad #puppiesofinstagram #firstpuppy #doglover',
    facebook:
      'New puppy? Skip the 40-item checklist — here are the only 10 things you actually need the first week.\n\nFull checklist:',
  },
  {
    slug: 'french-bulldog',
    board: 'Dog Breeds',
    pinterest: {
      title: "French Bulldog Owner's Guide — Health, Gear & Care Specifics",
      description:
        'French bulldogs need specific care — brachycephalic health notes, the right harness (never a collar for walks), heat safety rules, and toys tough enough for those strong jaws. 🐶\n\n#frenchbulldog #dogbreeds #bulldog #frenchbulldogpuppy #dogmom #dogdad #petparent',
      link: '/dog-breeds/french-bulldog',
    },
    instagram:
      'Frenchie parents — this breed needs specific care most guides skip 🐾\n\nHarness over collar, heat safety, strong-jaw toys — the essentials in one place. Link in bio!\n\n#frenchbulldog #bulldoglife #dogmom #dogdad #petparent #dogbreeds #frenchie #doglover',
    facebook:
      'French bulldogs are adorable — and need specific care most owners don\'t expect.\n\nThis guide covers the health notes, harness picks (never a collar for walks), heat safety, and toys tough enough for those jaws.\n\nFull guide:',
  },
  {
    slug: 'husky',
    board: 'Dog Breeds',
    pinterest: {
      title: 'Siberian Husky Essentials — Gear for Cold Climates & High Energy',
      description:
        'Huskies are built for cold and energy. Escape-proof harnesses, heavy-chewer toys, insulated winter gear, and the mental stimulation they need to not redecorate your house. 🐺\n\n#siberianhusky #husky #dogbreeds #huskypuppy #dogmom #dogdad #petparent',
      link: '/dog-breeds/siberian-husky',
    },
    instagram:
      'Husky owners — your dog needs gear as tough as their energy 🐺\n\nEscape-proof harnesses, chew-proof toys, winter layers. Link in bio!\n\n#siberianhusky #husky #dogbreeds #huskylover #dogmom #dogdad #petparent #doglover',
    facebook:
      'Siberian husky essentials — gear that keeps up with cold climates and high energy.\n\nEscape-proof harnesses, chew-proof toys, and winter gear picks inside.\n\nFull guide:',
  },
  {
    slug: 'clean-paws',
    board: 'Dog Care Tips',
    pinterest: {
      title: 'Keep Dog Paws Clean — The Mud Season Wipe & Wash Routine',
      description:
        'Mud season means dirty paws. Paw wipes after walks, a deep-clean routine, crack checks, and dog-safe balms & boots that actually work. 🐾\n\n#dogcare #pawcare #mudseason #dogmom #dogdad #petparent #dognails',
      link: '/shop-by-need/keep-paws-clean',
    },
    instagram:
      'Mud season = dirty paws 🐾 The wipe-wash-protect routine that keeps floors clean and paws healthy. Link in bio.\n\n#pawcare #dogcare #dogmom #dogdad #petparent #mudseason #doglover',
    facebook:
      'Keep those paws clean this mud season — the simple wipe-wash-protect routine + products that work.\n\nFull guide:',
  },
  {
    slug: 'travel',
    board: 'Dog Travel',
    pinterest: {
      title: 'Travel With Your Dog Without the Stress — Car, Crate & Hotel Checklist',
      description:
        'Car, crate & hotel-ready checklist for dog travel. Crash-tested harnesses, portable bowls, comfort items that reduce anxiety, and health records you actually need. ✈️🐶\n\n#dogtravel #pettravel #dogcar #roadtrip #dogmom #dogdad #petlovers',
      link: '/shop-by-need/travel-with-my-dog',
    },
    instagram:
      'Road trip with your dog? This checklist keeps it stress-free 🚗\n\nHarness, bowls, comfort items, records — everything covered. Link in bio!\n\n#dogtravel #roadtrip #dogmom #dogdad #pettravel #petlovers #doglover',
    facebook:
      'Traveling with your dog soon? The complete stress-free checklist — car safety, packing list, and hotel tips.\n\nFull guide:',
  },
  {
    slug: 'monitor',
    board: 'Pet Tech',
    pinterest: {
      title: 'Keep an Eye on Your Dog Anywhere — GPS Trackers That Actually Work',
      description:
        'GPS trackers for dogs compared — real-time vs daily updates, battery life, geo-fence alerts, and what the subscription really costs. 📍🐶\n\n#gpstracker #dogtech #pettech #dogmom #dogdad #petparent #smartdog',
      link: '/shop-by-need/monitor-my-dog',
    },
    instagram:
      'Ever wonder where your dog goes when they slip the leash? 📍 GPS trackers compared — real-time vs daily updates, battery life, geo-fence alerts. Link in bio.\n\n#dogtech #pettech #dogmom #dogdad #petparent #smartdog #doglover',
    facebook:
      'Dog GPS trackers compared — which ones actually work, battery life, geo-fence alerts, and what to pay for.\n\nFull comparison:',
  },
];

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
  const boardId = process.env.PINTEREST_BOARD_ID;
  if (!token || !boardId) return { ok: false, reason: 'missing PINTEREST_ACCESS_TOKEN or PINTEREST_BOARD_ID' };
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
  POSTS.forEach((p, i) => {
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

if (cmd === 'next') {
  const state = loadState();
  const targets = arg ? [arg] : Object.keys(PLATFORMS);
  const invalid = targets.filter((t) => !PLATFORMS[t]);
  if (invalid.length) {
    console.log(`Unknown platform(s): ${invalid.join(', ')}. Use: ${Object.keys(PLATFORMS).join(', ')}`);
    process.exit(1);
  }

  // find first post that still has unposted platforms
  const post = POSTS.find((p) => targets.some((t) => !state.posts[p.slug]?.[t]));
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
    writeState(state);
  }
  process.exit(0);
}

console.log(`Commands: status | next [platform] | pinterest-boards | meta-info`);
process.exit(1);
