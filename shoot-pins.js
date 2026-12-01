const { chromium } = require('C:/Users/HPBP/Documents/GitHub/milospetworld/node_modules/playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const outDir = 'C:/Users/HPBP/Documents/GitHub/milospetworld/pins';
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1000, height: 1500 } });
  const file = 'file:///' + path.resolve('pins-mockup.html').split(path.sep).join('/');
  await pg.goto(file);
  await pg.waitForTimeout(1500); // let webp images load
  const names = ['pin1-gift-guide', 'pin2-golden-retriever', 'pin3-leash-fix', 'pin4-shedding', 'pin5-new-puppy'];
  for (let i = 1; i <= 5; i++) {
    await pg.locator('#pin' + i).screenshot({ path: `${outDir}/${names[i-1]}.png` });
    console.log('shot', names[i-1]);
  }
  await b.close();
})();
