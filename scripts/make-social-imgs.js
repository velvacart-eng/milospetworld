// Generates platform-sized images from pins/*.png into public/social/
// Pinterest: 1000x1500 (2:3) | Instagram+Facebook: 1080x1350 (4:5) on cream bg
import sharp from 'sharp';
import { readdirSync, mkdirSync } from 'fs';
import { join } from 'path';

const SRC = 'pins';
const OUT = 'public/social';
const CREAM = '#fff8ec';

const files = readdirSync(SRC).filter((f) => f.startsWith('pin') && f.endsWith('.png'));

for (const f of files) {
  const slug = f.replace(/^pin\d+-/, '').replace(/\.png$/, '');
  const dir = join(OUT, slug);
  mkdirSync(dir, { recursive: true });

  await sharp(join(SRC, f))
    .resize(1000, 1500, { fit: 'fill' })
    .jpeg({ quality: 88 })
    .toFile(join(dir, 'pinterest.jpg'));

  await sharp(join(SRC, f))
    .resize(1080, 1350, { fit: 'contain', background: CREAM })
    .jpeg({ quality: 90 })
    .toFile(join(dir, 'feed.jpg'));

  console.log(`${slug}: pinterest.jpg + feed.jpg`);
}
console.log('Done.');
