// Parses src/config/breeds.ts + need-pages.ts + site.ts → pins-data.json
// for pins that don't exist yet (all breeds + needs).
import { readFileSync, writeFileSync } from 'fs';

const breedsSrc = readFileSync('src/config/breeds.ts', 'utf8').replace(/\r\n/g, '\n');
const needsSrc = readFileSync('src/config/need-pages.ts', 'utf8').replace(/\r\n/g, '\n');
const siteSrc = readFileSync('src/config/site.ts', 'utf8').replace(/\r\n/g, '\n');

// --- breeds ---
const breedBlocks = breedsSrc.split(/\n  \{\n    slug: "/).slice(1);
const breeds = breedBlocks.map((b) => {
  const slug = b.slice(0, b.indexOf('"'));
  const field = (k) => {
    const m = b.match(new RegExp(`${k}:\\s*"([^"]+)"`));
    return m ? m[1] : '';
  };
  const charsBlock = b.match(/characteristics:\s*\[([\s\S]*?)\]/);
  const characteristics = charsBlock
    ? [...charsBlock[1].matchAll(/"([^"]+)"/g)].map((m) => m[1])
    : [];
  return {
    slug,
    name: field('name'),
    group: field('group'),
    size: field('size'),
    lifeExpectancy: field('lifeExpectancy'),
    characteristics: characteristics.slice(0, 4),
  };
});

// --- needs: names from site.ts, copy from need-pages.ts ---
const needNames = {};
for (const m of siteSrc.matchAll(/slug: "([^"]+)",\s*\n?\s*name: "([^"]+)"/g)) {
  needNames[m[1]] = m[2];
}
const needBlocks = needsSrc.split(/"([\w-]+)":\s*\{\s*\n\s*intro:/).slice(1);
const needs = [];
for (let i = 0; i < needBlocks.length; i += 2) {
  const slug = needBlocks[i];
  const body = needBlocks[i + 1] || '';
  const consBlock = body.match(/considerations:\s*\[([\s\S]*?)\]/);
  const considerations = consBlock
    ? [...consBlock[1].matchAll(/"([^"]+)"/g)].map((m) => m[1].replace(/,$/, ''))
    : [];
  needs.push({ slug, name: needNames[slug] || slug, considerations: considerations.slice(0, 4) });
}

const pins = [
  ...breeds.map((b) => ({
    slug: b.slug,
    kind: 'breed',
    img: `public/graphics/breeds/${b.slug}.webp`,
    link: `/dog-breeds/${b.slug}`,
    board: 'Dog Breeds',
    badge: 'Breed Guide',
    h1: b.name,
    sub: `${b.group} • ${b.size} • ${b.lifeExpectancy}`,
    cardTitle: 'Inside the guide:',
    bullets: b.characteristics,
    urlText: 'milospetworld.com/dog-breeds',
  })),
  ...needs.map((n) => ({
    slug: n.slug,
    kind: 'need',
    img: `public/graphics/needs/${n.slug}.webp`,
    link: `/shop-by-need/${n.slug}`,
    board: 'Dog Care Tips',
    badge: 'Solution Guide',
    h1: n.name,
    sub: 'What actually helps — honest picks',
    cardTitle: 'Good to know:',
    bullets: n.considerations,
    urlText: 'milospetworld.com/shop-by-need',
  })),
];

writeFileSync('pins-data.json', JSON.stringify(pins, null, 2));
console.log(`breeds: ${breeds.length}, needs: ${needs.length}, pins: ${pins.length}`);
console.log('sample breed:', JSON.stringify(breeds[1]?.name), breeds[1]?.characteristics?.length, 'bullets');
console.log('sample need:', JSON.stringify(needs[0]?.name), needs[0]?.considerations?.length, 'bullets');
