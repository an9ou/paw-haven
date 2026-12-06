// "Nice City, more": the owner's preview sheet of the five new costume ideas (art only, not in any shop yet).
// NODE_PATH=$(npm root -g) node docs/design/nice-city-more/make_preview.js   -> docs/design/nice-city-more/preview.png (1200 px layout at 2x)
// The dogs come straight from dogs/pawart_dogs.js (PawArt.dog, anim off), so the sheet shows exactly what the game would draw.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..'), SRC = fs.readFileSync(path.join(ROOT, 'dogs', 'pawart_dogs.js'), 'utf8');
const sb = { window: {} }; vm.createContext(sb); vm.runInContext(SRC, sb); const PA = sb.window.PawArt;
const css = (SRC.match(/const css=`([\s\S]*?)`;/) || [, ''])[1];
const font = fs.readFileSync(path.join(ROOT, 'site', 'fonts', 'caveat.woff2')).toString('base64');
const breed = (k) => (PA.DOGS.find((d) => d.key === k) || {}).breed || k;
const dog = (k, outfit, pose) => PA.dog(k, { anim: false, pose: pose || 'idle', outfit, seed: 7 });
const ONE = [
  ['Pastel Blazer', 'body', 'shiba', { body: 'Pastel Blazer' }, 'idle'],
  ['Aviator Shades', 'eyes', 'pug', { eyes: 'Aviator Shades' }, 'sit'],
  ['Gold Chain Collar', 'neck', 'husky', { neck: 'Gold Chain Collar' }, 'sit'],
  ['Palm Bucket Hat', 'head', 'frenchie', { head: 'Palm Bucket Hat' }, 'idle'],
  ['Palm Bomber Jacket', 'body', 'golden', { body: 'Palm Bomber Jacket' }, 'walk'],
];
const TOG = [
  ['shiba', { body: 'Pastel Blazer', eyes: 'Aviator Shades', neck: 'Gold Chain Collar' }, 'idle', 'Pastel Blazer + Aviator Shades + Gold Chain Collar'],
  ['corgi', { body: 'Palm Bomber Jacket', head: 'Palm Bucket Hat', feet: 'Little Pool Slides' }, 'walk', 'Palm Bomber Jacket + Palm Bucket Hat + Little Pool Slides'],
  ['pug', { body: 'Pastel Blazer', head: 'Palm Tree Hat', eyes: 'Aviator Shades' }, 'sit', 'Pastel Blazer + Palm Tree Hat + Aviator Shades'],
];
const NEW = new Set(ONE.map((o) => o[0]));
const tag = (s) => s.split(' + ').map((n) => NEW.has(n) ? `<b>${n}</b>` : `<span>${n}</span>`).join(' + ');
const html = `<!doctype html><meta charset="utf-8"><style>${css}
@font-face{font-family:Caveat;src:url(data:font/woff2;base64,${font}) format('woff2')}
*{box-sizing:border-box}body{margin:0;background:#FBF6EA;color:#2E2320;font:15px/1.3 system-ui,sans-serif;width:1200px;padding:26px 30px 30px}
h1{font:700 40px/1.1 Caveat,cursive;margin:0 0 4px}p.sub{margin:0 0 18px;color:#6B5E57}
h2{font:700 30px/1 Caveat,cursive;margin:22px 0 10px}
.row{display:grid;gap:16px}.r5{grid-template-columns:repeat(5,1fr)}.r3{grid-template-columns:repeat(3,1fr)}
.card{background:#fff;border:2px solid #2E2320;border-radius:14px;padding:8px 10px 12px;text-align:center}
.card svg{display:block;width:100%;height:auto}.r5 .card svg{height:170px}.r3 .card svg{height:250px}
.n{font:700 26px/1.05 Caveat,cursive}.s{color:#6B5E57;font-size:13px;margin-top:3px}
.t{font-size:13px;margin-top:4px}.t b{font-weight:700}.t span{color:#6B5E57}
</style>
<h1>Nice City: five new costume ideas (preview, not in the game yet)</h1>
<p class="sub">Drawn in the game's own crayon from dogs/pawart_dogs.js. Names are working names; no shop, price or text yet.</p>
<div class="row r5">${ONE.map(([n, sl, k, o, p]) => `<div class="card">${dog(k, o, p)}<div class="n">${n}</div><div class="s">slot: ${sl} · on a ${breed(k)}</div></div>`).join('')}</div>
<h2>Worn together</h2>
<div class="row r3">${TOG.map(([k, o, p, s]) => `<div class="card">${dog(k, o, p)}<div class="t">${tag(s)}</div><div class="s">on a ${breed(k)} · new pieces in bold</div></div>`).join('')}</div>`;
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 });
  await pg.setContent(html); await pg.evaluate(() => document.fonts.ready);
  const out = path.join(__dirname, 'preview.png'); await pg.screenshot({ path: out, fullPage: true }); await b.close(); console.log('wrote', out);
})();
