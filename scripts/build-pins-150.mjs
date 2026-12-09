// Builds 150 unique Pinterest pins: specs JSON + pins-150.html + 30-day CSV.
// Each pin gets a unique generated image (unique title text => unique file =>
// unique media URL, which Pinterest bulk upload requires).
// Usage: node scripts/build-pins-150.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const G = (p) => join(root, 'public', 'graphics', p);
const SITE = 'https://milospetworld.com';

const pages = JSON.parse(readFileSync(join(root, 'tmp-pages.json'), 'utf8'));
const breedSpecs = JSON.parse(readFileSync(join(root, 'pins-data.json'), 'utf8'));

const KIND_ROUTE = {
  journal_article: (s) => `/journal/${s}`,
  buying_guide: (s) => `/guides/${s}`,
  educational_guide: (s) => `/guides/${s}`,
  product_assessment: (s) => `/products/${s}`,
};

const hasImg = (p) => existsSync(G(p));

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const firstSentence = (s, max = 220) => {
  const t = clean(s).replace(/\s*—\s*Milo's Pet World\s*$/i, '');
  const m = t.match(/^(.{20,}?[.!?])(?:\s|$)/);
  return (m ? m[1] : t).slice(0, max);
};
const trunc = (s, n) => {
  s = String(s ?? '');
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  const sp = cut.lastIndexOf(' ');
  return (sp > n * 0.55 ? cut.slice(0, sp) : cut).replace(/[\s,;:—–-]+$/, '') + '…';
};

const BOARD_TAGS = {
  gift: ['#doggifts', '#dogchristmas', '#dogmom', '#dogdad', '#petlovers', '#dogcare'],
  breed: ['#dogbreeds', '#dogmom', '#dogdad', '#petparents', '#dogsofinstagram', '#puppylove'],
  train: ['#dogtraining', '#puppytraining', '#dogtips', '#positivereinforcement', '#dogbehavior', '#pettraining'],
  groom: ['#doggrooming', '#dogcare', '#dogmom', '#petparents', '#doghealth', '#doggroomingtips'],
  puppy: ['#puppy Essentials'.replace(' ', '').toLowerCase(), '#newpuppy', '#puppytraining', '#puppymom', '#dogmom', '#petparents'],
  gear: ['#doggear', '#dogproducts', '#dogmom', '#petparents', '#dogdad', '#doglifewithdogs'],
  toy: ['#dogtoys', '#dog enrichment'.replace(' ', '').toLowerCase(), '#dogmom', '#petparents', '#dogplay', '#puppylove'],
};
// fix accidental odd keys
BOARD_TAGS.puppy = ['#puppyessentials', '#newpuppy', '#puppytraining', '#puppymom', '#dogmom', '#petparents'];
BOARD_TAGS.toy = ['#dogtoys', '#dogenrichment', '#dogmom', '#petparents', '#dogplay', '#puppylove'];

const CTA_POOL = [
  'Full guide on milospetworld.com',
  'Everything you need inside — milospetworld.com',
  'Honest, tested picks at milospetworld.com',
  'Free guide — milospetworld.com',
  'Save this for later — milospetworld.com',
];

// bullet pools per group
const BULLETS = {
  guide: [
    ['Step-by-step instructions', 'Vet-informed tips', 'Product picks inside', 'Save for later'],
    ['Practical, realistic advice', 'What actually works', 'Common mistakes to avoid', 'Printable tips inside'],
    ['Expert-backed guidance', 'Easy to follow', 'Real dog-tested', 'Updated for 2026'],
    ['No fluff — just what works', 'Beginner friendly', 'Safety notes included', 'Free to read'],
  ],
  product: [
    ["Milo's honest assessment", 'Pros & cons inside', 'Best for: real dogs', 'Price & alternatives'],
    ['Tried & tested notes', 'Who it suits', 'What to know before buying', 'Honest verdict inside'],
    ["Milo's verdict", 'Strengths & weaknesses', 'Compare before you buy', 'Updated regularly'],
    ['Real-world testing', 'Durability notes', 'Value for money', 'Alternatives compared'],
  ],
  breed: null, // use pins-data bullets
  need: [
    ['Curated product picks', 'Safety notes included', 'Budget-friendly options', 'Updated regularly'],
    ['Hand-picked essentials', 'Buying considerations', 'Honest research', 'Shop by need'],
    ['Editor-tested picks', 'What to look for', 'Common mistakes', 'Save for later'],
  ],
  compare: [
    ['Side-by-side breakdown', 'Price comparison', 'Who each suits best', 'Our honest verdict'],
    ['Feature-by-feature', 'Pros & cons of each', 'Best for different dogs', 'Verdict inside'],
  ],
  dogcat: [
    ['Buying considerations', 'Safety notes', 'Honest research', 'Shop by need'],
    ['Expert picks inside', 'What to look for', 'Budget to premium', 'Updated picks'],
  ],
  freebie: [
    ['Free printable inside', 'Practical checklist', 'Expert-backed', 'Instant access'],
    ['Downloadable PDF', 'Vet-approved info', 'Save for later', 'No guesswork'],
  ],
  tool: [
    ['Free online tool', 'Instant results', 'No signup needed', 'Vet-scale guidance'],
    ['Free calculator', 'Science-based', 'Easy to use', 'Save for later'],
  ],
};

const BOARD_FOR = (kind, slug, title) => {
  const s = `${slug} ${title}`.toLowerCase();
  if (/gift|keepsake|portrait/.test(s)) return 'Dog Gift Ideas';
  if (/breed/.test(kind) || kind === 'breed') return 'Dog Breeds';
  if (/puppy|new-puppy|first-30|checklist/.test(s)) return 'Puppy Essentials';
  if (/groom|dental|nail|shear|brush|shampoo|hygiene/.test(s)) return 'Dog Grooming';
  if (/train|clicker|behavior|leash-pull|reactive|separation|crate|exercise/.test(s)) return 'Dog Training Tips';
  if (/toy|puzzle|fetch|chew|enrich|squirrel|kong|lickimat|tuffy|wubba|toppl|brick|flip-board/.test(s)) return 'Dog Toy Reviews';
  return 'Dog Gear Deals';
};

// ---------- item assembly ----------
const items = [];
const seenLinks = new Set();
const push = (it) => {
  if (seenLinks.has(it.linkPath)) return;
  seenLinks.add(it.linkPath);
  items.push(it);
};

// content kinds (guides + journal + products)
for (const c of pages.content ?? []) {
  const isProduct = c.kind === 'product_assessment';
  const slugKey = isProduct ? c.slug.replace(/^assessment-/, '') : c.slug;
  const imgRel = isProduct
    ? `products/${slugKey}.webp`
    : `guides/${c.slug}.webp`;
  push({
    key: `${isProduct ? 'product' : c.kind === 'journal_article' ? 'journal' : 'guide'}-${slugKey}`,
    kind: isProduct ? 'product' : 'guide',
    contentKind: c.kind,
    title: c.title,
    excerpt: c.excerpt,
    link: `${SITE}${KIND_ROUTE[c.kind](c.slug)}`,
    linkPath: KIND_ROUTE[c.kind](c.slug),
    img: hasImg(imgRel) ? imgRel : null,
    imgAbs: hasImg(imgRel) ? G(imgRel) : null,
  });
}

// comparisons
for (const c of pages.comparisons ?? []) {
  const imgRel = `comparisons/${c.slug}.webp`;
  push({
    key: `compare-${c.slug}`, kind: 'compare', title: c.title, excerpt: c.summary,
    link: `${SITE}/compare/${c.slug}`, linkPath: `/compare/${c.slug}`,
    img: hasImg(imgRel) ? imgRel : null,
  });
}

// needs
for (const n of pages.needs ?? []) {
  const imgRel = `needs/${n.slug}.webp`;
  push({
    key: `need-${n.slug}`, kind: 'need', title: n.name, excerpt: n.description,
    link: `${SITE}/shop-by-need/${n.slug}`, linkPath: `/shop-by-need/${n.slug}`,
    img: hasImg(imgRel) ? imgRel : null,
  });
}

// breeds (rich specs already written) — pins-data.json also contains need
// entries; those are already covered by the customer_needs loop above.
for (const b of breedSpecs) {
  if (b.kind !== 'breed') continue;
  push({
    key: `breed-${b.slug}`, kind: 'breed', title: b.h1, sub: b.sub,
    bullets: b.bullets, excerpt: b.bullets.join('. ') + '.',
    link: `${SITE}${b.link}`, linkPath: b.link,
    img: hasImg(`breeds/${b.slug}.webp`) ? `breeds/${b.slug}.webp` : (b.img || '').replace(/^public\/graphics\//, ''),
    breedBoard: b.board,
  });
}

// dogs categories
const DOG_CATS = [
  ['training', 'Training for Dogs', 'training'],
  ['toys-enrichment', 'Toys & Enrichment for Dogs', 'play'],
  ['grooming', 'Grooming & Hygiene for Dogs', 'grooming'],
  ['feeding', 'Feeding & Hydration for Dogs', 'feeding'],
  ['walking-travel', 'Walking & Travel for Dogs', 'travel'],
  ['smart-tech', 'Smart Pet Technology for Dogs', 'smart-tech'],
  ['beds-comfort', 'Beds & Comfort for Dogs', 'rest'],
  ['gifts-keepsakes', 'Gifts & Keepsakes for Dogs', 'journal'],
];
const CAT_DESC = {
  training: 'Clickers, treat pouches, long lines and rewards that make learning stick.',
  'toys-enrichment': 'Puzzle toys, durable chews and fetch gear for a tired, happy dog.',
  grooming: 'Brushes, shampoos and coat-care essentials for every coat type.',
  feeding: 'Bowls, slow feeders, hydration and mealtime accessories.',
  'walking-travel': 'Harnesses, leashes, carriers and travel gear for every adventure.',
  'smart-tech': 'Trackers, cameras and tech that keeps you connected to your dog.',
  'beds-comfort': 'Orthopedic beds, crates and cozy spots for better rest.',
  'gifts-keepsakes': 'Custom portraits, prints and personalized gifts featuring your dog.',
};
for (const [slug, name, art] of DOG_CATS) {
  const imgRel = `editorial/${art}.webp`;
  push({
    key: `cat-${slug}`, kind: 'dogcat', title: name, excerpt: CAT_DESC[slug],
    link: `${SITE}/dogs/${slug}`, linkPath: `/dogs/${slug}`,
    img: hasImg(imgRel) ? imgRel : null,
  });
}

// free downloads
const FREE = [
  ['new-puppy-checklist', 'The New Puppy Checklist', 'A room-by-room checklist covering supplies, safety proofing, the first vet visit and the critical first-two-weeks plan.', 'essential-puppy-supplies-new-dog-owners'],
  ['dog-food-safety', 'Dog Food Safety Guide', 'A printable reference covering toxic foods, safe human foods, portion guidance and the emergency steps every owner should know.', 'holiday-food-hazards-for-dogs'],
  ['first-30-days', 'The First 30 Days With Your Dog', 'What actually matters in the first month — routines, training priorities, socialisation and the mistakes that cause the most problems.', 'essential-puppy-supplies-new-dog-owners'],
  ['vet-visit-prep', 'Vet Visit Prep Kit', 'A printable worksheet covering the questions worth asking, the records to bring, and the observations that help your vet help your dog.', 'your-dogs-first-vet-visit-what-to-expect'],
];
for (const [slug, name, desc, art] of FREE) {
  const imgRel = `guides/${art}.webp`;
  push({
    key: `free-${slug}`, kind: 'freebie', title: name, excerpt: desc,
    link: `${SITE}/free/${slug}`, linkPath: `/free/${slug}`,
    img: hasImg(imgRel) ? imgRel : null,
  });
}

// tools
const TOOLS = [
  ['dog-age-calculator', 'Dog Age Calculator', 'Convert your dog’s age to human years by size and life stage — with care guidance for every stage.'],
  ['dog-feeding-calculator', 'Dog Feeding Calculator', 'Estimate your dog’s daily calorie needs and food portion by weight, life stage and activity level.'],
  ['dog-body-condition', 'Dog Body Condition Score Checker', 'Check your dog’s body condition score at home — answer 3 questions for an instant estimate.'],
  ['dog-product-finder', 'Dog Product Finder', 'Answer a few questions about your dog and get honest product recommendations — no guesswork.'],
];
for (const [slug, name, desc] of TOOLS) {
  push({
    key: `tool-${slug}`, kind: 'tool', title: name, excerpt: desc,
    link: `${SITE}/tools/${slug}`, linkPath: `/tools/${slug}`, img: null,
  });
}

// ---------- select 150 ----------
// group buckets in priority order; products fill the remainder
const buckets = { guide: [], product: [], compare: [], need: [], breed: [], dogcat: [], freebie: [], tool: [] };
for (const it of items) {
  const g = it.kind === 'guide' && it.contentKind === 'journal_article' ? 'journal' : it.kind;
  (buckets[g] ??= []).push(it);
}
// prefer products with images
buckets.product.sort((a, b) => (b.img ? 1 : 0) - (a.img ? 1 : 0));

const TARGET = 150;
const selected = [];
// round-robin across non-product groups first, then products to fill
const lanes = ['guide', 'compare', 'need', 'breed', 'dogcat', 'freebie', 'tool', 'journal', 'product'];
const laneOf = (it) => (it.contentKind === 'journal_article' ? 'journal' : it.kind);
while (selected.length < TARGET) {
  let added = false;
  for (const lane of lanes) {
    const arr = buckets[lane] ?? [];
    if (arr.length && selected.length < TARGET) { selected.push(arr.shift()); added = true; }
  }
  if (!added) break;
}

// ---------- per-item pin fields ----------
const TITLE_FORMULAS = {
  guide: [
    (t) => t,
    (t) => `Save This: ${t}`,
    (t) => `${t} — Free Guide`,
    (t) => `What Actually Works: ${t}`,
  ],
  journal: [
    (t) => t,
    (t) => `${t} — Vet-Informed`,
    (t) => `Must-Know: ${t}`,
    (t) => `${t}: What Owners Miss`,
  ],
  product: [
    (t) => `${t}: Honest Review & Alternatives`,
    (t) => `Is ${t} Worth It? Milo's Take`,
    (t) => `${t} Review: Pros, Cons & Verdict`,
    (t) => `We Tested ${t} — Here's the Truth`,
  ],
  compare: [
    (t) => t,
    (t) => `${t} — Side by Side`,
    (t) => `Honest Comparison: ${t}`,
  ],
  need: [
    (t) => `${t} — Curated Dog Picks`,
    (t) => `Best ${t.replace(/^./, (c) => c.toUpperCase())} for Dogs`,
    (t) => `${t}: What to Buy & Why`,
  ],
  breed: [
    (t) => `${t} Guide: Temperament, Care & Supplies`,
    (t) => `Thinking of a ${t}? Read This First`,
    (t) => `${t}: Everything a New Owner Should Know`,
  ],
  dogcat: [
    (t) => `${t}: Expert Picks & Buying Guide`,
    (t) => `Best ${t.replace(/^./, (c) => c.toUpperCase())} — Tested Picks`,
    (t) => `${t} for Dogs: What Actually Works`,
  ],
  freebie: [
    (t) => `${t} — Free Download`,
    (t) => `Free Printable: ${t}`,
    (t) => `${t} (Free Checklist Inside)`,
  ],
  tool: [
    (t) => `${t} — Free Dog Tool`,
    (t) => `Try It Free: ${t}`,
    (t) => `${t}: Instant Results, No Signup`,
  ],
};

const cleanProductName = (t) => t.replace(/\s*[—-]\s*Milo's Assessment\s*$/i, '').trim();

const specs = selected.map((it, i) => {
  const lane = laneOf(it);
  const formulas = TITLE_FORMULAS[lane] ?? TITLE_FORMULAS.guide;
  let pinTitle = formulas[i % formulas.length](lane === 'product' ? cleanProductName(it.title) : it.title);
  pinTitle = trunc(pinTitle.replace(/\s+/g, ' ').trim(), 100);

  // description: excerpt + CTA + hashtags (<=500 chars)
  const excerpt = it.bullets
    ? trunc(it.bullets.join(' · ') + '.', 240)
    : firstSentence(it.excerpt || it.sub || '', 240);
  const board = it.breedBoard || BOARD_FOR(it.kind === 'guide' ? it.contentKind : it.kind, it.key, it.title);
  const tagKey = board === 'Dog Gift Ideas' ? 'gift'
    : board === 'Dog Breeds' ? 'breed'
    : board === 'Dog Training Tips' ? 'train'
    : board === 'Dog Grooming' ? 'groom'
    : board === 'Puppy Essentials' ? 'puppy'
    : board === 'Dog Toy Reviews' ? 'toy' : 'gear';
  const cta = CTA_POOL[i % CTA_POOL.length];
  const tags = BOARD_TAGS[tagKey].join(' ');
  let desc = `${excerpt} ${cta}. ${tags}`;
  if (desc.length > 500) desc = trunc(desc, 497) + '…';

  // image + bullets + badge
  const badgeMap = {
    guide: 'Dog Care Guide', journal: 'Dog Care Guide', product: "Milo's Pick",
    compare: 'Honest Comparison', need: 'Curated Picks', breed: 'Breed Guide',
    dogcat: 'Shop by Need', freebie: 'Free Download', tool: 'Free Tool',
  };
  const bulletPool = BULLETS[it.kind] ?? BULLETS.guide;
  const bullets = it.bullets ?? bulletPool[i % bulletPool.length];
  const sub = it.sub ?? (it.excerpt ? trunc(firstSentence(it.excerpt, 90), 90) : '');

  // layout & theme rotate for visual variety
  const layout = it.img ? (i % 3 === 2 ? 'C' : 'A') : 'B';
  const themes = ['cream', 'green', 'honey', 'dark'];
  const theme = themes[i % themes.length];

  return {
    idx: i + 1,
    key: it.key,
    kind: it.kind,
    board,
    badge: badgeMap[lane] ?? 'Dog Care',
    h1: lane === 'product' ? trunc(cleanProductName(it.title), 60) : trunc(it.title, 60),
    sub: trunc(sub.replace(/\s+/g, ' '), 90),
    bullets: bullets.slice(0, 4),
    img: it.img,           // relative to public/graphics/
    imgWeb: it.img ? `/graphics/${it.img}` : null,
    linkPath: it.linkPath,
    pinTitle,
    description: desc,
    layout,
    theme,
    urlText: `milospetworld.com${it.linkPath}`,
  };
});

// ---------- order for CSV: round-robin lanes across 30 days ----------
// group specs back into lanes, then deal so each day mixes types
const byLane = {};
for (const s of specs) {
  const lane = s.kind === 'guide' ? (s.key.startsWith('journal-') ? 'journal' : 'guide') : s.kind;
  (byLane[lane] ??= []).push(s);
}
const ordered = [];
const laneKeys = Object.keys(byLane);
while (ordered.length < specs.length) {
  for (const k of laneKeys) {
    if (byLane[k].length) ordered.push(byLane[k].shift());
  }
}

// ---------- emit pins-150.html ----------
const CSS = `
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:#333; font-family:'Segoe UI',Arial,sans-serif; }
  .pin { width:1000px; height:1500px; position:relative; overflow:hidden; margin:40px auto; }
  .band { position:absolute; top:0; left:0; right:0; padding:44px 64px 36px; }
  .band h1 { font-size:56px; line-height:1.08; font-weight:800; letter-spacing:-1px; }
  .band .sub { font-size:27px; margin-top:14px; font-weight:600; }
  .imgwrap { position:absolute; left:0; right:0; }
  .imgwrap img { width:100%; height:100%; object-fit:cover; display:block; }
  .card { position:absolute; left:60px; right:60px; background:#fff; border-radius:28px; padding:36px 48px; box-shadow:0 20px 60px rgba(0,0,0,.25); }
  .card h2 { color:#245c46; font-size:40px; line-height:1.15; font-weight:800; }
  .card ul { margin-top:16px; list-style:none; }
  .card li { color:#26332e; font-size:28px; padding:10px 0; border-bottom:1px solid #dde5df; display:flex; gap:16px; align-items:flex-start; }
  .card li:last-child { border-bottom:none; }
  .dot { width:15px; height:15px; border-radius:50%; background:#e7a936; flex-shrink:0; margin-top:10px; }
  .foot { position:absolute; bottom:0; left:0; right:0; padding:26px 64px; display:flex; justify-content:space-between; align-items:center; }
  .foot .url { font-size:27px; font-weight:700; letter-spacing:.5px; }
  .foot .brand { font-size:22px; font-weight:600; }
  .badge { display:inline-block; font-size:22px; font-weight:800; padding:9px 24px; border-radius:999px; margin-bottom:16px; letter-spacing:1px; text-transform:uppercase; }
  .cream { background:#fff8ec; } .green { background:#245c46; } .honey { background:#e7a936; }
  .dark { background:linear-gradient(180deg,#245c46 0%,#1b4634 100%); }
  .sky { background:linear-gradient(180deg,#e9f2ec 0%,#f7f3e6 100%); }
  /* layout B: text-forward */
  .pinB { display:flex; flex-direction:column; justify-content:space-between; padding:90px 72px 60px; }
  .pinB .big { font-size:74px; line-height:1.04; font-weight:900; letter-spacing:-1.5px; }
  .pinB .mid { font-size:30px; font-weight:600; margin-top:22px; line-height:1.35; }
  .chips { display:flex; flex-wrap:wrap; gap:14px; margin-top:36px; }
  .chip { font-size:24px; font-weight:700; padding:12px 26px; border-radius:999px; }
  .chipL { background:rgba(255,255,255,.85); color:#245c46; }
  .chipD { background:rgba(36,92,70,.14); color:#245c46; }
  .pinB .footB { display:flex; justify-content:space-between; align-items:center; }
  .pinB .url { font-size:27px; font-weight:800; }
  .pinB .brand { font-size:22px; font-weight:700; }
  /* layout C: split */
  .split { position:absolute; top:0; left:0; right:0; bottom:88px; display:flex; }
  .split .left { width:47%; padding:70px 48px; display:flex; flex-direction:column; }
  .split .right { width:53%; position:relative; }
  .split .right img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
  .split .cardC { margin-top:auto; }
`;

function themeColors(theme, dark) {
  // returns {bg, bandBg, h1, sub, cardBg, footBg, footTxt, footBrand, chipStyle}
  switch (theme) {
    case 'green': return { bg: '#245c46', bandBg: 'rgba(27,70,52,.96)', h1: '#fff', sub: '#fdf0d8', cardBg: 'rgba(255,255,255,.97)', footBg: '#1b4634', footTxt: '#fff', footBrand: '#fdf0d8' };
    case 'honey': return { bg: '#e7a936', bandBg: '#e7a936', h1: '#26332e', sub: '#5d4a1f', cardBg: '#fff', footBg: '#d99a1f', footTxt: '#26332e', footBrand: '#fff8ec' };
    case 'dark': return { bg: 'linear-gradient(180deg,#245c46 0%,#1b4634 100%)', bandBg: 'rgba(27,70,52,.95)', h1: '#fff', sub: '#fdf0d8', cardBg: 'rgba(255,255,255,.97)', footBg: '#1b4634', footTxt: '#fff', footBrand: '#fdf0d8' };
    case 'sky': return { bg: 'linear-gradient(180deg,#e9f2ec 0%,#f7f3e6 100%)', bandBg: '#e9f2ec', h1: '#245c46', sub: '#5d6b64', cardBg: '#fff', footBg: '#dfe9e0', footTxt: '#245c46', footBrand: '#7a8a80' };
    default: return { bg: '#fff8ec', bandBg: '#fff8ec', h1: '#245c46', sub: '#5d6b64', cardBg: '#fff', footBg: '#e7a936', footTxt: '#26332e', footBrand: '#fff8ec' };
  }
}

function pinHTML(s) {
  const c = themeColors(s.theme);
  const badge = `<div class="badge" style="background:${s.theme === 'cream' || s.theme === 'sky' ? '#245c46' : '#fff'};color:${s.theme === 'cream' || s.theme === 'sky' ? '#fff' : '#245c46'};">${esc(s.badge)}</div>`;
  const bullets = s.bullets.map((b) => `<li><span class="dot"></span>${esc(b)}</li>`).join('');
  const foot = `<div class="foot" style="background:${c.footBg};"><span class="url" style="color:${c.footTxt};">${esc(s.urlText)}</span><span class="brand" style="color:${c.footBrand};">Milo's Pet World</span></div>`;

  if (s.layout === 'B') {
    // text-forward: big title + chips + footer
    const darkBg = s.theme === 'green' || s.theme === 'dark';
    const txt = darkBg ? '#fff' : '#245c46';
    const subTxt = darkBg ? '#fdf0d8' : '#5d6b64';
    const bg = s.theme === 'green' ? '#245c46' : s.theme === 'dark' ? 'linear-gradient(180deg,#245c46 0%,#1b4634 100%)' : s.theme === 'honey' ? '#e7a936' : 'linear-gradient(180deg,#e9f2ec 0%,#f7f3e6 100%)';
    const chips = s.bullets.map((b) => `<span class="chip ${darkBg ? 'chipL' : 'chipD'}">${esc(b)}</span>`).join('');
    return `<div class="pin pinB" id="${s.key}" style="background:${bg};">
      <div>
        ${badge.replace('background:#fff;color:#245c46', darkBg ? 'background:rgba(255,255,255,.92);color:#245c46' : 'background:#245c46;color:#fff')}
        <div class="big" style="color:${txt};">${esc(s.h1)}</div>
        <div class="mid" style="color:${subTxt};">${esc(s.sub)}</div>
        <div class="chips">${chips}</div>
      </div>
      <div class="footB"><span class="url" style="color:${txt};">${esc(s.urlText)}</span><span class="brand" style="color:${subTxt};">Milo's Pet World</span></div>
    </div>`;
  }

  if (s.layout === 'C') {
    // split: left panel title, right image, bottom card strip
    const img = s.img ? `<img src="public/graphics/${s.img}">` : `<div style="position:absolute;inset:0;background:linear-gradient(160deg,#245c46,#1b4634);display:flex;align-items:center;justify-content:center;"><span style="font-size:160px;">🐾</span></div>`;
    return `<div class="pin" id="${s.key}" style="background:${c.bg};">
      <div class="split">
        <div class="left" style="background:${c.bandBg};">
          ${badge}
          <h1 style="color:${c.h1};font-size:52px;">${esc(s.h1)}</h1>
          <div class="sub" style="color:${c.sub};font-size:25px;">${esc(s.sub)}</div>
          <div class="card cardC" style="background:${c.cardBg};padding:28px 34px;">
            <ul style="margin-top:0;">${s.bullets.slice(0, 3).map((b) => `<li style="font-size:25px;padding:8px 0;"><span class="dot"></span>${esc(b)}</li>`).join('')}</ul>
          </div>
        </div>
        <div class="right">${img}</div>
      </div>
      ${foot}
    </div>`;
  }

  // layout A: classic band + image + card + foot
  const imgTop = s.layout === 'A' ? 390 : 400;
  const imgH = s.img ? 530 : 0;
  const cardTop = s.img ? 980 : 560;
  const imgHtml = s.img
    ? `<div class="imgwrap" style="top:${imgTop}px; height:${imgH}px;"><img src="public/graphics/${s.img}" style="border-radius:28px;"></div>`
    : `<div class="card" style="top:${cardTop}px;background:${c.cardBg};"><h2 style="color:#245c46;">${esc(s.h1)}</h2><ul>${bullets}</ul></div>`;
  return `<div class="pin" id="${s.key}" style="background:${c.bg};">
    <div class="band" style="background:${c.bandBg}; padding-bottom:${s.img ? 16 : 30}px;">
      ${badge}
      <h1 style="color:${c.h1};font-size:${s.img ? 56 : 64}px;">${esc(s.h1)}</h1>
      <div class="sub" style="color:${c.sub};">${esc(s.sub)}</div>
    </div>
    ${s.img ? imgHtml : ''}
    ${s.img ? `<div class="card" style="top:${cardTop}px;background:${c.cardBg};"><h2>Inside:</h2><ul>${bullets}</ul></div>` : ''}
    ${foot}
  </div>`;
}

const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>\n${specs.map(pinHTML).join('\n')}\n</body></html>`;
writeFileSync(join(root, 'pins-150.html'), html);
writeFileSync(join(root, 'pins-150-data.json'), JSON.stringify(specs, null, 1));
writeFileSync(join(root, 'pins-150-order.json'), JSON.stringify(ordered.map((s) => s.key), null, 1));

// ---------- CSV ----------
const escCsv = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const rows = [['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords']];
const start = new Date();
start.setUTCDate(start.getUTCDate() + 1);
start.setUTCHours(17, 0, 0, 0);

ordered.forEach((s, i) => {
  const day = Math.floor(i / 5);
  const hour = 17 + (i % 5);
  const pub = new Date(start.getTime() + day * 86400000);
  pub.setUTCHours(hour, 0, 0, 0);
  rows.push([
    s.pinTitle,
    `${SITE}/social-150/${s.key}/pinterest.jpg`,
    s.board,
    '',
    s.description.replace(/\n+/g, ' '),
    `${SITE}${s.linkPath}`,
    pub.toISOString().slice(0, 19),
    '',
  ]);
});
writeFileSync(join(root, 'marketing', 'pinterest-30days.csv'), '﻿' + rows.map((r) => r.map(escCsv).join(',')).join('\n') + '\n');

console.log(`Selected ${specs.length} pins → pins-150.html, pins-150-data.json, marketing/pinterest-30days.csv`);
const stats = {};
specs.forEach((s) => { stats[s.kind] = (stats[s.kind] || 0) + 1; });
console.log('by kind:', stats);
console.log('with image:', specs.filter((s) => s.img).length, '/', specs.length);
const boards = {};
specs.forEach((s) => { boards[s.board] = (boards[s.board] || 0) + 1; });
console.log('boards:', boards);
