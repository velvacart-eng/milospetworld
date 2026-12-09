// Generates 1080x1920 vertical promo videos (15s) for Pinterest Idea Pins,
// IG Reels, TikTok and YouTube Shorts — product image + animated text scenes.
// Usage: node scripts/make-social-videos.mjs [slug ...]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'marketing', 'videos');
mkdirSync(OUT, { recursive: true });

const FONT_B = 'C\\:/Windows/Fonts/arialbd.ttf';
const FONT_R = 'C\\:/Windows/Fonts/arial.ttf';

// drawtext-safe escaping
const dt = (s) => String(s).replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'").replace(/%/g, '\\%').replace(/\[/g, '\\[').replace(/\]/g, '\\]').replace(/\n/g, '\\n');

const VIDEOS = [
  {
    slug: 'pettichat-ai-translator',
    img: 'https://gqmnohpjnqlckvnbmpdk.supabase.co/storage/v1/object/public/brand-assets/products/pettichat/pettichat-1.jpg',
    hook: 'This gadget translates what your dog is saying',
    bullets: ['Clip-on AI pet translator', 'Hears barks, whines & meows', 'PettiLive digital twin'],
    cta: 'See it at milospetworld.com',
  },
  {
    slug: 'kong-classic',
    img: 'public/graphics/products/kong-classic-dog-toy.webp',
    hook: 'The toy that outlives everything else',
    bullets: ['Nearly indestructible rubber', 'Stuff with treats or peanut butter', 'Great for alone time'],
    cta: 'Our review at milospetworld.com',
  },
  {
    slug: 'gentle-leader',
    img: 'public/graphics/products/petsafe-gentle-leader-headcollar.webp',
    hook: 'Stop leash pulling without hurting your dog',
    bullets: ['Gentle head control, no choking', 'Trains in days, not months', 'Vet & trainer approved'],
    cta: 'Honest review at milospetworld.com',
  },
  {
    slug: 'fi-gps-collar',
    img: 'public/graphics/products/fi-series-3-gps-collar.webp',
    hook: 'Never lose your dog again',
    bullets: ['Live GPS tracking on your phone', 'Escape alerts + walk history', 'Lasts weeks on one charge'],
    cta: 'See our pick at milospetworld.com',
  },
  {
    slug: 'nina-ottosson-puzzle',
    img: 'public/graphics/products/nina-ottosson-dog-brick.webp',
    hook: 'Tires out a dog faster than a walk',
    bullets: ['Hide treats in the compartments', 'Adjustable difficulty levels', 'Mental exercise = calm dog'],
    cta: 'Puzzle picks at milospetworld.com',
  },
  {
    slug: 'ruffwear-harness',
    img: 'public/graphics/products/ruffwear-front-range-harness.webp',
    hook: 'The harness strong dogs actually respect',
    bullets: ['Front-clip stops pulling', 'Padded, adjustable, durable', 'Built for hikes & everyday walks'],
    cta: 'Harness guide at milospetworld.com',
  },
];

const only = process.argv.slice(2);
const jobs = only.length ? VIDEOS.filter((v) => only.some((s) => v.slug.includes(s))) : VIDEOS;

function ff(args) {
  execFileSync('ffmpeg', ['-y', ...args], { stdio: ['ignore', 'ignore', 'pipe'] });
}

for (const v of jobs) {
  // resolve image to local file
  let imgPath = v.img;
  if (/^https?:/.test(v.img)) {
    imgPath = join(OUT, v.slug + '-src.jpg');
    if (!existsSync(imgPath)) {
      const r = await fetch(v.img);
      writeFileSync(imgPath, Buffer.from(await r.arrayBuffer()));
    }
  } else {
    imgPath = join(root, v.img);
  }
  const out = join(OUT, v.slug + '.mp4');
  const fps = 25, dur = 15, frames = fps * dur;

  // text scenes: hook (0-5s), bullets (4.5-11s each staggered), CTA (11.5-15s)
  const texts = [];
  texts.push(
    `drawtext=fontfile='${FONT_B}':text='${dt(v.hook)}':fontsize=64:fontcolor=white:borderw=3:bordercolor=black@0.55:x=(w-text_w)/2:y=h*0.30:enable='between(t,0.4,5.2)'`,
  );
  v.bullets.forEach((b, i) => {
    const t0 = 4.6 + i * 2.2;
    texts.push(
      `drawtext=fontfile='${FONT_R}':text='${dt('• ' + b)}':fontsize=46:fontcolor=white:borderw=2:bordercolor=black@0.5:x=(w-text_w)/2:y=${h0(i)}:enable='between(t,${t0},${t0 + 2.4})'`,
    );
  });
  texts.push(
    `drawtext=fontfile='${FONT_B}':text='${dt(v.cta)}':fontsize=52:fontcolor=white:box=1:boxcolor=0x245c46@0.95:boxborderw=28:x=(w-text_w)/2:y=h-220:enable='between(t,11.6,14.8)'`,
  );
  function h0(i) { return 800 + i * 120; }

  // darken top/bottom for readability + subtle zoom
  const vf = [
    `scale=2160:3840:force_original_aspect_ratio=increase,crop=2160:3840`,
    `zoompan=z='min(1+0.0012*on/${frames},1.14)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=${fps}`,
    `drawbox=x=0:y=0:w=iw:h=ih*0.45:color=black@0.28:t=fill`,
    `drawbox=x=0:y=ih*0.62:w=iw:h=ih*0.38:color=black@0.28:t=fill`,
    ...texts,
    `fade=t=in:st=0:d=0.5,fade=t=out:st=${dur - 0.6}:d=0.6,format=yuv420p`,
  ].join(',');

  ff([
    '-loop', '1', '-i', imgPath,
    '-vf', vf,
    '-t', String(dur),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-movflags', '+faststart',
    '-an', out,
  ]);
  console.log('made', out);
}
console.log('done');
