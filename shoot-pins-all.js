const { chromium } = require('C:/Users/HPBP/Documents/GitHub/milospetworld/node_modules/playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const outDir = 'C:/Users/HPBP/Documents/GitHub/milospetworld/pins';
  fs.mkdirSync(outDir, { recursive: true });
  const data = JSON.parse(fs.readFileSync('C:/Users/HPBP/Documents/GitHub/milospetworld/pins-data.json', 'utf8'));
  const EXISTING = new Set([
    'gift-guide','golden-retriever','leash-fix','shedding','new-puppy',
    'french-bulldog','husky','siberian-husky','clean-paws','travel',
    'travel-with-my-dog','monitor','monitor-my-dog','keep-paws-clean',
    'improve-leash-manners','prepare-for-a-new-puppy','gifts-for-dog-lovers','manage-shedding',
  ]);
  const slugs = data.filter((p) => !EXISTING.has(p.slug)).map((p) => p.slug);

  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1000, height: 1500 } });
  const file = 'file:///' + path.resolve('pins-all.html').split(path.sep).join('/');
  await pg.goto(file);
  await pg.waitForTimeout(2000);
  for (const slug of slugs) {
    await pg.locator('#' + slug).screenshot({ path: `${outDir}/${slug}.png` });
    console.log('shot', slug);
  }
  await b.close();
})();
