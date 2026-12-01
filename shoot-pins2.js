const { chromium } = require('C:/Users/HPBP/Documents/GitHub/milospetworld/node_modules/playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const outDir = 'C:/Users/HPBP/Documents/GitHub/milospetworld/pins';
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1000, height: 1500 } });
  const file = 'file:///' + path.resolve('pins-mockup2.html').split(path.sep).join('/');
  await pg.goto(file);
  await pg.waitForTimeout(1500); // let webp images load
  const names = ["pin6-french-bulldog","pin7-husky","pin8-clean-paws","pin9-travel","pin10-monitor"];
  for (let i = 6; i <= 10; i++) {
    await pg.locator('#pin' + i).screenshot({ path: `${outDir}/${names[i-6]}.png` });
    console.log('shot', names[i-6]);
  }
  await b.close();
})();
