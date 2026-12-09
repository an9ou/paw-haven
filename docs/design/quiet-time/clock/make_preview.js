// Quiet time: three smaller clock ideas on the real running screen (owner, 9 Dec 2026: "the clock can we redesign? smaller and more good looking").
// Mock pictures only: nothing here is wired into the game. The art (clock_art.js) is spliced into world/pawart_world_q.js and drawn with its own
// pencil and crayon kit in node; the real game page (game/test_merged.html: node game/build.js && node game/harness.js merged) runs a 15-minute
// quiet time with three dogs, then the old card and its two-line note are hidden and each mock is laid over the screen, the game's own digits,
// label and font in it, and the dogs laid out again round the freed space (qtGroup).
//   NODE_PATH=$(npm root -g) node docs/design/quiet-time/clock/make_preview.js
//   -> clocks_phone.png   (A, B and C side by side at 360 x 640)     clock_A_desktop.png (A at 1280 x 720)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..', '..', '..');
const { T } = require(path.join(ROOT, 'game', 'test_lib'));
const OUT = __dirname, SHOTS = path.join(require('os').tmpdir(), 'qt_clock_shots'); // the single screens (not kept in the repo)
const LEFT = '09:42', P = (15 - 9.7) / 15; // the screen shows 9 minutes 42 left of 15
const NOTE = 'The music stops if the screen locks.'; // a stand-in for the new one-line note (about 40 characters)
const NAMES = { A: 'Moon Fills Up', B: 'Little Alarm Clock', C: 'Ring Round Moon' };

// the art: world Q with clock_art.js inside its scope
const SRC = fs.readFileSync(path.join(ROOT, 'world', 'pawart_world_q.js'), 'utf8'), ART = fs.readFileSync(path.join(__dirname, 'clock_art.js'), 'utf8');
const cut = SRC.lastIndexOf('})();'); const sb = { window: { PawArt: {} } }; vm.createContext(sb); vm.runInContext(SRC.slice(0, cut) + ART + '\n' + SRC.slice(cut), sb);
const MK = sb.window.PawArt.QTMOCK, SVG = { A: MK.A(P), B: MK.B(P), C: MK.C(P), Csign: MK.Csign(), IN: MK.IN };
if (Object.values(SVG).some((s) => typeof s === 'string' && /<text\b/.test(s))) throw new Error('a mock drawing holds a <text>');

// lay mock k over the running screen (in the page). W: the clock's width in px; the parts are placed from the real label and moon button
function inject(o) {
  const L = document.getElementById('qtLayer'), old = L.querySelector('.qtmock'); if (old) old.remove();
  L.classList.remove('mockC'); ['.qt-card', '.qt-hint', '.qt-bubs'].forEach((s) => { const e = L.querySelector(s); if (e) e.style.display = 'none'; });
  const lbl = L.querySelector('.qt-lbl'), moon = L.querySelector('.qt-dimb'); lbl.style.visibility = o.k === 'C' ? 'hidden' : ''; const lr = L.getBoundingClientRect(), R = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - lr.left, y: r.top - lr.top, w: r.width, h: r.height }; };
  moon.style.transform = o.k === 'C' ? 'translate(-16px, 16px)' : ''; // C: the moon button steps in a little, so its ring stays on screen
  const lb = R(lbl), mb = R(moon), m = document.createElement('div'); m.className = 'qtmock'; m.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:3';
  const ph = innerWidth < 700, font = 'font-family:var(--font-hand);font-weight:700;color:var(--ink);line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums';
  const box = (x, y, w, h, html, st) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${st || ''}">${html}</div>`;
  const digits = (b, sc, fs) => box(b[0] * sc, b[1] * sc, b[2] * sc, b[3] * sc, o.left, `display:flex;align-items:center;justify-content:center;font-size:${fs}px;${font}`);
  let html = '', bottom = 0;
  if (o.k === 'A') { const w = ph ? 118 : 138, sc = w / 130, h = 192 * sc, x = Math.max(lb.x + 8, lb.x + lb.w / 2 - w / 2), y = lb.y + lb.h - 2;
    html += box(x, y, w, h, o.svg.A + digits(o.svg.IN.A, sc, ph ? 40 : 46), 'position:absolute'); bottom = y + h; o.cx = x + w / 2; }
  if (o.k === 'B') { const w = ph ? 126 : 146, sc = w / 150, h = 172 * sc, x = (lr.width - w) / 2, y = lb.y + lb.h + (ph ? 6 : -8);
    html += box(x, y, w, h, o.svg.B + digits(o.svg.IN.B, sc, ph ? 29 : 34), 'position:absolute'); bottom = y + h; o.cx = lr.width / 2; }
  if (o.k === 'C') { const rw = ph ? 84 : 92, sw = ph ? 168 : 190, sc = sw / 196, sh = 110 * sc, I = o.svg.IN.C;
    html += box(mb.x + mb.w / 2 - rw / 2, mb.y + mb.h / 2 - rw / 2, rw, rw, o.svg.C, 'position:absolute');
    html += box(lb.x - 4, lb.y - 4, sw, sh, o.svg.Csign + box(I[0] * sc, I[1] * sc, I[2] * sc, 26 * sc, lbl.textContent, `display:flex;align-items:center;justify-content:center;font-size:${ph ? 18 : 20}px;${font}`)
      + box(I[0] * sc, (I[1] + 30) * sc, I[2] * sc, 56 * sc, o.left, `display:flex;align-items:center;justify-content:center;font-size:${ph ? 46 : 52}px;${font}`), 'position:absolute');
    moon.style.position = 'relative'; moon.style.zIndex = 4; bottom = lb.y - 4 + sh; o.cx = lb.x - 4 + sw / 2; }
  // the note: one line under the clock, centred on it and kept on screen
  html += `<p class="qtmock-note" style="position:absolute;left:0;top:${bottom + 8}px;margin:0;white-space:nowrap;font-size:15px;line-height:1.25;padding:3px 12px;border-radius:10px;background:var(--paper,#FFFBF3);color:var(--ink);font-family:var(--font-read)">${o.note}</p>`;
  m.innerHTML = html; L.appendChild(m);
  const nt = m.querySelector('.qtmock-note'), nw = nt.getBoundingClientRect().width; nt.style.left = Math.max(12, Math.min(lr.width - 12 - nw, o.cx - nw / 2)) + 'px';
  const svgs = m.querySelectorAll(':scope > div > svg'); svgs.forEach((s) => { s.style.width = '100%'; s.style.height = '100%'; s.style.display = 'block'; s.style.overflow = 'visible'; });
  window.__paw.qt.group(); // the pack lies down again round the freed space (the real layout code)
  return true;
}

async function screen(t, k, w, h, name) {
  await t.p.evaluate(inject, { k, svg: SVG, left: LEFT, note: NOTE });
  await t.sleep(1400); const f = path.join(SHOTS, name + '.png'); await t.p.screenshot({ path: f }); return f;
}
async function setUp(t, w, h) {
  const ph = w < 700;
  await t.newGame(Object.assign({ prefs: { qtTest: true, ddTest: true }, map215: true, ground: true, time: 'day', weather: 'cloudy' }, ph ? { device: 'iPhone 15', dsf: 2 } : {}), { bond: { level: 10, pts: 6000 }, coins: 500 });
  if (ph) { await t.p.setViewportSize({ width: w, height: h }); await t.sleep(500); }
  await t.until(() => !!(window.__paw && window.__paw.qt), null, 8000);
  await t.p.evaluate(() => { const P = window.__paw, S = P.S; S.glowUntil = -1; S.pupUntil = -1; ['golden', 'pug'].forEach((k, i) => P.addDog({ key: k, sex: i ? 'female' : 'male', months: 30 }, i ? 'Bean' : 'Biscuit')); S.dogs.forEach((d) => { d.stats = { hunger: 80, happy: 80, energy: 60, clean: 90 }; }); P.go('yard'); });
  await t.sleep(1500); await t.lu(); await t.calm();
  await t.p.evaluate(() => window.__paw.qt.start(15, 'yard')); await t.until(() => window.__paw.qt.held(), null, 10000); await t.sleep(1500);
  await t.p.evaluate((ms) => window.__paw.qt.now(ms), Math.round(P * 15 * 60000) + 400); await t.sleep(300);
}
async function sheet(t, items, file, cw, ch, title) { // the screens side by side, each with its letter and name
  const img = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
  const html = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Caveat;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'site', 'fonts', 'caveat.woff2')).toString('base64')}) format('woff2')}
    body{margin:0;background:#FBF6EA;color:#2E2320;font:15px/1.3 system-ui,sans-serif;padding:20px 24px 24px;width:max-content}h1{font:700 34px/1.1 Caveat,cursive;margin:0 0 2px}p{margin:0 0 14px;color:#6B5E57}
    .row{display:flex;gap:22px}.c{display:flex;flex-direction:column;gap:8px}.n{font:700 30px/1 Caveat,cursive}.n b{display:inline-block;width:34px;height:34px;border:2.5px solid #2E2320;border-radius:50%;text-align:center;line-height:30px;margin-right:6px;background:#FFFBF3}
    img{display:block;width:${cw}px;height:${ch}px;border:2px solid #2E2320;border-radius:14px}</style><h1>${title}</h1><p>Mock-ups on the real running screen (a 15-minute quiet time, 9:42 left). Not in the game: the owner picks one first. The note line is a stand-in.</p>
    <div class="row">${items.map(([k, f]) => `<div class="c"><div class="n"><b>${k}</b>${NAMES[k]}</div><img src="${img(f)}"></div>`).join('')}</div>`;
  await t.p.setViewportSize({ width: 400, height: 300 }); await t.p.setContent(html); await t.p.evaluate(() => document.fonts.ready); await t.sleep(200);
  await t.p.screenshot({ path: path.join(OUT, file), fullPage: true });
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const t = new T('qt_clock_mock', { timeout: 600000 }); await t.launch();
  try {
    await setUp(t, 360, 640); const ph = {};
    for (const k of ['A', 'B', 'C']) ph[k] = await screen(t, k, 360, 640, `phone_${k}`);
    await t.ctx.close();
    await setUp(t, 1280, 720); const dk = await screen(t, 'A', 1280, 720, 'desktop_A');
    await t.ctx.close();
    await t.mk({}); await sheet(t, ['A', 'B', 'C'].map((k) => [k, ph[k]]), 'clocks_phone.png', 360, 640, 'Quiet time: three smaller clocks (phone, 360 x 640)');
    await sheet(t, [['A', dk]], 'clock_A_desktop.png', 1280, 720, 'Quiet time: A on a computer (1280 x 720)');
    console.log('wrote', path.join(OUT, 'clocks_phone.png'), path.join(OUT, 'clock_A_desktop.png'));
  } finally { await t.b.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
