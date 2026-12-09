// Screenshots every .pin element in pins-150.html → pins-150-out/<key>.png
const { chromium } = require('C:/Users/HPBP/Documents/GitHub/milospetworld/node_modules/playwright');
const path = require('path');
const fs = require('fs');

const ROOT = 'C:/Users/HPBP/Documents/GitHub/milospetworld';
const OUT = path.join(ROOT, 'pins-150-out');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'pins-150-data.json'), 'utf8'));
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1000, height: 1500 } });
  const file = 'file:///' + path.join(ROOT, 'pins-150.html').split(path.sep).join('/');
  await pg.goto(file);
  await pg.waitForTimeout(3000);

  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    const el = pg.locator('#' + s.key);
    await el.scrollIntoViewIfNeeded();
    await pg.waitForTimeout(60);
    await el.screenshot({ path: path.join(OUT, s.key + '.png') });
    if ((i + 1) % 25 === 0) console.log('shot', i + 1, '/', specs.length);
  }
  await b.close();
  console.log('done', specs.length);
})();
