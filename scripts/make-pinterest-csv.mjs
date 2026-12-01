// Generates Pinterest bulk-upload CSV: each post ONCE, one per day.
// Pinterest rejects duplicate media URLs in a single upload, so every
// row must be a unique image. Schedule: daily at 17:00 UTC starting tomorrow.
// Usage: node scripts/make-pinterest-csv.mjs [output.csv]
import { writeFileSync } from 'fs';
import POSTS from './social-content.mjs';
import POSTS2 from './social-content-2.mjs';

const ALL_POSTS = [...POSTS, ...POSTS2];
const SITE = 'https://milospetworld.com';
const OUT = process.argv[2] || 'marketing/pinterest-week.csv';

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
  'labrador-retriever': 'Dog Breeds',
  'german-shepherd': 'Dog Breeds',
  beagle: 'Dog Breeds',
  poodle: 'Dog Breeds',
  'shih-tzu': 'Dog Breeds',
  dachshund: 'Dog Breeds',
  'border-collie': 'Dog Breeds',
  'keep-my-dog-entertained': 'Dog Toy Reviews',
  'train-my-new-puppy': 'Puppy Essentials',
  'improve-feeding-routines': 'Dog Gear Deals',
  'comfortable-space': 'Dog Gear Deals',
  'affordable-essentials': 'Dog Gear Deals',
};

const CTA = [
  'Full guide on milospetworld.com',
  'Everything you need inside — milospetworld.com',
  'Honest, tested picks at milospetworld.com',
];

const esc = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const rows = [['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords']];

const start = new Date();
start.setUTCDate(start.getUTCDate() + 1);
start.setUTCHours(17, 0, 0, 0);

ALL_POSTS.forEach((p, i) => {
  const pub = new Date(start.getTime() + i * 86400000);
  const publish = pub.toISOString().slice(0, 19);

  const baseDesc = p.pinterest.description.split('#')[0].trim();
  const tags = p.pinterest.description.match(/#[\w]+/g)?.join(' ') || '';
  const desc = `${baseDesc} ${CTA[i % CTA.length]}. ${tags}`;

  rows.push([
    p.pinterest.title.slice(0, 100),
    `${SITE}/social/${p.slug}/pinterest.jpg`,
    BOARD_NAMES[p.slug] || p.board,
    '',
    desc.replace(/\n+/g, ' '),
    `${SITE}${p.pinterest.link}`,
    publish,
    '',
  ]);
});

// UTF-8 BOM helps Excel/Pinterest parse correctly
writeFileSync(OUT, '﻿' + rows.map((r) => r.map(esc).join(',')).join('\n') + '\n');
console.log(`Wrote ${ALL_POSTS.length} unique pins (1/day) → ${OUT}`);
ALL_POSTS.forEach((p, i) => {
  const d = new Date(start.getTime() + i * 86400000);
  console.log(`  ${d.toISOString().slice(0, 10)}  ${p.slug}`);
});
