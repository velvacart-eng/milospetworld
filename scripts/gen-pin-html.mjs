// Generates pins-all.html — one .pin div per missing pin, 3 rotating themes.
import { readFileSync, writeFileSync } from 'fs';

const data = JSON.parse(readFileSync('pins-data.json', 'utf8'));

// Slugs that already have pin images (skip)
const EXISTING = new Set([
  'gift-guide', 'golden-retriever', 'leash-fix', 'shedding', 'new-puppy',
  'french-bulldog', 'husky', 'siberian-husky', 'clean-paws', 'travel',
  'travel-with-my-dog', 'monitor', 'monitor-my-dog',
  'keep-paws-clean', 'improve-leash-manners', 'prepare-for-a-new-puppy',
  'gifts-for-dog-lovers', 'manage-shedding',
]);

const pins = data.filter((p) => !EXISTING.has(p.slug));

const CSS = `
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:#333; font-family:'Segoe UI',Arial,sans-serif; }
  .pin { width:1000px; height:1500px; position:relative; overflow:hidden; margin:40px auto; }
  .band { position:absolute; top:0; left:0; right:0; padding:44px 64px 36px; }
  .band h1 { font-size:58px; line-height:1.1; font-weight:800; letter-spacing:-1px; }
  .band .sub { font-size:28px; margin-top:16px; font-weight:600; }
  .imgwrap { position:absolute; left:0; right:0; }
  .imgwrap img { width:100%; height:100%; object-fit:cover; display:block; }
  .card { position:absolute; left:60px; right:60px; background:#fff; border-radius:28px; padding:40px 48px; box-shadow:0 20px 60px rgba(0,0,0,.25); }
  .card h2 { color:#245c46; font-size:44px; line-height:1.15; font-weight:800; }
  .card ul { margin-top:20px; list-style:none; }
  .card li { color:#26332e; font-size:29px; padding:11px 0; border-bottom:1px solid #dde5df; display:flex; gap:16px; align-items:flex-start; }
  .card li:last-child { border-bottom:none; }
  .dot { width:15px; height:15px; border-radius:50%; background:#e7a936; flex-shrink:0; margin-top:10px; }
  .foot { position:absolute; bottom:0; left:0; right:0; padding:26px 64px; display:flex; justify-content:space-between; align-items:center; }
  .foot .url { font-size:28px; font-weight:700; letter-spacing:.5px; }
  .foot .brand { font-size:22px; font-weight:600; }
  .badge { display:inline-block; font-size:23px; font-weight:800; padding:9px 24px; border-radius:999px; margin-bottom:18px; letter-spacing:1px; text-transform:uppercase; }
  .cream { background:#fff8ec; }
  .green { background:#245c46; }
  .honey { background:#e7a936; }
  .dark { background:#1b4634; }
`;

// 3 themes rotated for visual variety
function theme(p, i) {
  const t = i % 3;
  const imgAbs = 'file:///' + process.cwd().replace(/\\/g, '/') + '/' + p.img;
  const lis = p.bullets.map((b) => `<li><span class="dot"></span>${b}</li>`).join('\n      ');

  if (t === 0) {
    // cream + green band + white card + honey footer
    return `<div class="pin" id="${p.slug}" style="background:#fff8ec;">
  <div class="band" style="background:#fff8ec; padding-bottom:16px;">
    <div class="badge" style="background:#245c46;color:#fff;">${p.badge}</div>
    <h1 style="color:#245c46;">${p.h1}</h1>
    <div class="sub" style="color:#5d6b64;">${p.sub}</div>
  </div>
  <div class="imgwrap" style="top:390px; height:530px;"><img src="${imgAbs}" style="border-radius:28px;"></div>
  <div class="card" style="top:980px;">
    <h2>${p.cardTitle}</h2>
    <ul>
      ${lis}
    </ul>
  </div>
  <div class="foot honey"><span class="url" style="color:#26332e;">${p.urlText}</span><span class="brand" style="color:#26332e;">Milo's Pet World</span></div>
</div>`;
  }
  if (t === 1) {
    // dark green gradient + card + green footer
    return `<div class="pin" id="${p.slug}" style="background:linear-gradient(180deg,#245c46 0%,#1b4634 100%);">
  <div class="band" style="background:rgba(27,70,52,.94);">
    <div class="badge">${p.badge}</div>
    <h1 style="color:#fff;">${p.h1}</h1>
    <div class="sub" style="color:#fdf0d8;">${p.sub}</div>
  </div>
  <div class="imgwrap" style="top:400px; height:520px;"><img src="${imgAbs}"></div>
  <div class="card" style="top:980px; background:rgba(255,255,255,.97);">
    <h2>${p.cardTitle}</h2>
    <ul>
      ${lis}
    </ul>
  </div>
  <div class="foot" style="background:#1b4634;"><span class="url" style="color:#fff;">${p.urlText}</span><span class="brand" style="color:#fdf0d8;">Milo's Pet World</span></div>
</div>`;
  }
  // honey band + cream + green footer
  return `<div class="pin" id="${p.slug}" style="background:#fff8ec;">
  <div class="band" style="background:#e7a936; padding-bottom:30px;">
    <div class="badge" style="background:#245c46;color:#fff;">${p.badge}</div>
    <h1 style="color:#26332e;">${p.h1}</h1>
    <div class="sub" style="color:#5d4a1f;">${p.sub}</div>
  </div>
  <div class="imgwrap" style="top:400px; height:520px;"><img src="${imgAbs}"></div>
  <div class="card" style="top:980px;">
    <h2>${p.cardTitle}</h2>
    <ul>
      ${lis}
    </ul>
  </div>
  <div class="foot green"><span class="url" style="color:#fff;">${p.urlText}</span><span class="brand" style="color:#fdf0d8;">Milo's Pet World</span></div>
</div>`;
}

const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>${CSS}</style></head>
<body>
${pins.map((p, i) => theme(p, i)).join('\n\n')}
</body></html>`;

writeFileSync('pins-all.html', html);
console.log(`Generated ${pins.length} pins → pins-all.html`);
pins.forEach((p, i) => console.log(`  ${i + 1}. ${p.slug} [theme ${i % 3}]`));
