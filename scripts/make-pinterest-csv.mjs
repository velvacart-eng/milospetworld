// Generates Pinterest bulk-upload CSV: 10 pins/day for 7 days,
// each day's batch spaced 30 minutes apart, auto-scheduled via publish dates.
// Titles/descriptions are spun per day so pins look fresh, not duplicated.
// Usage: node scripts/make-pinterest-csv.mjs [output.csv]
import { writeFileSync } from 'fs';
import POSTS from './social-content.mjs';
import POSTS2 from './social-content-2.mjs';
const ALL_POSTS = [...POSTS, ...POSTS2];

const SITE = 'https://milospetworld.com';
const OUT = process.argv[2] || 'marketing/pinterest-bulk-upload.csv';
const DAYS = 7;
const PER_DAY = 10; // pins per day, rotating through all posts

// Must match existing Pinterest board names exactly
const BOARD_NAMES = {
  'gift-guide': 'Dog Gift Ideas',
  'golden-retriever': 'Dog Breeds',
  'leash-fix': 'Dog Training Tips',
  shedding: 'Dog Grooming',
  'new-puppy': 'Puppy Essentials',
  'french-bulldog': 'Dog Breeds',
  husky: 'Dog Breeds',
  'clean-paws': 'Dog Grooming',
  travel: 'Dog Gear Deals',
  monitor: 'Dog Gear Deals',
};

// Title spin: rotate prefixes so each day looks different
const TITLE_PREFIX = ['', 'Save This: ', 'Dog Parents: ', 'Must-Have: '];
// CTA spin appended to descriptions
const CTA = [
  'Full guide on milospetworld.com',
  'Everything you need inside — milospetworld.com',
  'Honest, tested picks at milospetworld.com',
  'Real reviews, real prices — milospetworld.com',
];

const esc = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const rows = [['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords']];
let count = 0;

// Start tomorrow at 17:00 UTC (US midday), PER_DAY pins at 30-min intervals.
// Posts rotate through ALL_POSTS so repeats are spaced ~2 days apart.
const start = new Date();
start.setUTCDate(start.getUTCDate() + 1);
start.setUTCHours(17, 0, 0, 0);

for (let day = 0; day < DAYS; day++) {
  for (let i = 0; i < PER_DAY; i++) {
    const p = ALL_POSTS[(day * PER_DAY + i) % ALL_POSTS.length];
    const pub = new Date(start.getTime() + day * 86400000 + i * 30 * 60000);
    const publish = pub.toISOString().slice(0, 19);

    const baseTitle = p.pinterest.title.replace(/ — .*/, ''); // shorten for prefix room
    const title = `${TITLE_PREFIX[(day + i) % TITLE_PREFIX.length]}${p.pinterest.title}`.slice(0, 100);

    // description: base text (strip existing hashtags) + spun CTA + hashtags
    const baseDesc = p.pinterest.description.split('#')[0].trim();
    const tags = p.pinterest.description.match(/#[\w]+/g)?.join(' ') || '';
    const desc = `${baseDesc} ${CTA[(day + i) % CTA.length]}. ${tags}`.slice(0, 500);

    rows.push([
      title,
      `${SITE}/social/${p.slug}/pinterest.jpg`,
      BOARD_NAMES[p.slug] || p.board,
      '',
      desc.replace(/\n+/g, ' '),
      `${SITE}${p.pinterest.link}`,
      publish,
      '',
    ]);
    count++;
  }
}

writeFileSync(OUT, rows.map((r) => r.map(esc).join(',')).join('\n') + '\n');
console.log(`Wrote ${count} pins (${DAYS} days x ${PER_DAY}/day) → ${OUT}`);
for (let day = 0; day < DAYS; day++) {
  const d = new Date(start.getTime() + day * 86400000);
  console.log(`  Day ${day + 1}: ${d.toISOString().slice(0, 10)} — ${PER_DAY} pins, 17:00–21:30 UTC`);
}
