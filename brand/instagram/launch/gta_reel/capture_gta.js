// The 30 Nov 2026 "Grand Theft Sock" Reel (the owner's GTA 6 joke; docs/marketing/GTA_REEL.md): clean captures from a fresh worktree of origin/main
// (game/test_merged.html: node game/build.js && node game/harness.js merged), with the test harness (game/test_lib.js). Nothing in main changes.
// Page date 30 Nov 2026, autumn (the game's season for November), sunny, the game's own DUSK time of day (lavender to orange sky, pink tint):
// that is the Reel's "neon sunset" look; nothing else tints the scene.
//   1. Noodle the Dachshund (boy, no outfit) adopted in a new game, in his own yard.
//   2. The yard at dusk as the game draws it (svg.world, the dogs and effects left out), with the washing line's RED SOCK found by its drawn box
//      (world/pawart_world_a.js yard: sock(.35, C.red) on the line from x 250 to 588): every drawn piece of it is marked data-sock="red", so the
//      build can take the game's own sock drawing off the line (into Noodle's mouth) and render the yard without it. The peg stays on the line.
//   3. The drawings, animated on the FROZEN CLOCK (../frozen_clock.js): Noodle in every pose and face used, 30 frames a loop at exactly 1000/30 ms.
//      The faces are the game's (PawArt.EXPR_LIST; each one checked with PawArt.exprOk for its pose).
//   NODE_PATH=$(npm root -g) node brand/instagram/launch/gta_reel/capture_gta.js <main checkout> <outdir>
const path = require('path'), fs = require('fs');
const DEV = path.resolve(process.argv[2] || '.'), OUT = path.resolve(process.argv[3] || 'gta_caps'); fs.mkdirSync(OUT, { recursive: true });
const { run, URL } = require(path.join(DEV, 'game', 'test_lib'));
const { freezeClock, stepClock, releaseClock } = require('../frozen_clock.js');
// [pose, face]: the hook and the ask (idle, curious: the game draws a "?"), the sneak (crouch, curious), the grab (dance: up on his hind legs, with
// the zoomies face: mouth wide open), the getaway (walk, zoomies), the close-up (sit, guilty: the game draws "oops"), the payoff (sit, hearts),
// the closing line (happy). Each face is checked with PawArt.exprOk for its pose.
const POSES = [['idle', 'curious'], ['crouch', 'curious'], ['dance', 'zoomies'], ['walk', 'zoomies'], ['sit', 'guilty'], ['sit', 'hearts'], ['happy', null]];
const SOCK = [355, 230, 387, 285]; // the red sock's box, scene units, with a small margin (the sock: x 362..384, y 237..279; the fence board line at x 388 stays out)
run('gta_capture', async (t) => {
  const { ev } = t, p = () => t.p, facts = {};
  const closeAll = () => ev(() => { for (let i = 0; i < 5; i++) { const m = document.getElementById('modal'); if (!m || m.hidden) break; const x = m.querySelector('.panel .x'); if (x) x.click(); else break; } });
  const settle = async () => { await ev(() => { const S = window.__paw.S; S.newsSeen = '9.99'; S.wbPend = null; S.awayGiftISO = ''; S.backISO = ''; window.__paw.saveNow(); }); await p().waitForTimeout(900); await closeAll(); };
  await t.mk({ map215: true, ground: true, time: 'dusk', season: 'autumn', weather: 'sunny' });
  await p().goto(URL); await p().waitForSelector('#tNew, #tContinue, #tGuest, #tPlay');
  if (await p().locator('#tGuest').count()) { await p().click('#tGuest'); await p().waitForSelector('#tNew'); }
  await t.adopt({ head: '~Dachshund', sex: 'boy' });
  await t.patch({ bond: { level: 4, pts: 400 }, coins: 300, stats: { hunger: 80, happy: 85, energy: 90, clean: 90 }, dog: { name: 'Noodle' } });
  await t.calm(); await t.lu(); await settle();
  facts.dog = await ev(() => { const d = window.__paw.S.dog; return { name: d.name, key: d.head || d.key || d.breed, genes: d.genes || null, outfit: d.outfit || null }; });
  facts.date = await ev(() => new Date().toISOString().slice(0, 10));
  facts.env = await ev(() => ({ time: window.__paw.yv && window.__paw.yv.env ? 'dusk' : '?', place: window.__paw.S.place, mode: window.__paw.mode }));
  await ev(() => { if (window.__paw.yv && window.__paw.yv.env) window.__paw.yv.env('time', 'dusk'); }); await t.home(); await p().waitForTimeout(1500); await closeAll();
  facts.tint = await ev(() => { const s = document.querySelector('#view svg.world'); return { cls: (s.getAttribute('class') || ''), view: (document.getElementById('view').className || '') }; });
  // the red sock: every drawn leaf of the scene whose box (scene units) sits inside SOCK, the peg (a short stroke over the line's top) left on the line
  const sock = await ev((B) => { const s = document.querySelector('#view svg.world'), M = s.getScreenCTM().inverse(), found = [];
    for (const e of s.querySelectorAll('path, polygon, polyline, line, ellipse, circle, rect')) {
      if (e.closest('#pack, #fx, #dogG, defs, pattern, clipPath, mask, symbol')) continue;
      const r = e.getBoundingClientRect(); if (!r.width && !r.height) continue;
      const a = new DOMPoint(r.left, r.top).matrixTransform(M), b = new DOMPoint(r.right, r.bottom).matrixTransform(M);
      if (a.x >= B[0] && b.x <= B[2] && a.y >= B[1] && b.y <= B[3]) { const peg = (b.y < 246 && (b.x - a.x) < 6), C = s.getScreenCTM().inverse().multiply(e.getScreenCTM());
        // the piece's own drawing and its matrix into the scene's units (viewBox), so the build can draw the same sock in Noodle's mouth
        const m = [C.a, C.b, C.c, C.d, C.e, C.f].map((v) => Math.round(v * 1e4) / 1e4);
        found.push({ box: [a.x, a.y, b.x, b.y].map((v) => Math.round(v * 10) / 10), peg, tag: e.tagName, fill: e.getAttribute('fill'), stroke: e.getAttribute('stroke'), m, html: e.outerHTML });
        if (!peg) e.setAttribute('data-sock', 'red'); } }
    return found; }, SOCK);
  facts.sock = sock; console.log('the red sock:', sock.length, 'pieces', JSON.stringify(sock));
  if (!sock.some((x) => !x.peg && x.fill && /#/.test(x.fill))) throw new Error('no red sock fill found on the line');
  // the scene, the dogs and the effects left out (the build draws those)
  const r = await ev(() => { const s = document.querySelector('#view svg.world'); const c = s.cloneNode(true);
    ['#pack .rmdog', '#zzz', '#fx', '#ballLayer', '#messG', '#visitorG', '#yvHost', '#dogG', '#dogPos', '#dogHit', '#frDogs', '#hpG', '#hpTop', '#frStampG', '#hpGuests', '#hpTags'].forEach((q) => c.querySelectorAll(q).forEach((e) => e.remove()));
    s.querySelectorAll('[data-sock]').forEach((e) => e.removeAttribute('data-sock'));
    const left = [...c.querySelectorAll('#pack > *')].map((e) => (e.id || e.getAttribute('class') || e.tagName));
    return { svg: c.outerHTML, vb: s.getAttribute('viewBox'), place: window.__paw.S.place, mode: window.__paw.mode, left }; });
  console.log('scene', r.vb, r.place, r.mode, '| #pack keeps', JSON.stringify(r.left));
  fs.writeFileSync(path.join(OUT, 'yard_dusk.svg'), r.svg); facts.scene = { vb: r.vb, place: r.place, mode: r.mode };
  await p().screenshot({ path: path.join(OUT, 'dbg_yard.png') });
  // the game's words the Reel leans on
  const en = JSON.parse(fs.readFileSync(path.join(DEV, 'game', 'i18n', 'en.json'), 'utf8'));
  facts.en = { notMe: en['popup.not_me_the_rug_did'], bond: en['garden.plus_bond'], zoomies: en['data.ex_words.zoomies'], guilty: en['data.ex_words.guilty'], hearts: en['data.ex_words.hearts'], curious: en['data.ex_words.curious'] };
  facts.EXPR_LIST = await ev(() => window.PawArt.EXPR_LIST);
  facts.exprOk = await ev((L) => Object.fromEntries(L.filter((x) => x[1]).map(([p, f]) => [p + '+' + f, window.PawArt.exprOk(f, p)])), POSES);
  console.log('faces', JSON.stringify(facts.exprOk));
  for (const [k, v] of Object.entries(facts.exprOk)) if (!v) throw new Error('the game has no ' + k + ' face');

  // the drawings, animated on the frozen clock: one loop (30 frames) of each pose, both facings
  const draws = [];
  for (const [pose, expr] of POSES) for (const facing of ['left', 'right']) draws.push({ k: 'noodle_' + pose + (expr ? '_' + expr : '') + '_' + facing, pose, facing, o: Object.assign({ pose, facing }, expr ? { expr } : {}) });
  await ev(() => { const h = document.createElement('div'); h.id = 'vrHost'; h.style.cssText = 'position:fixed;left:0;top:0;width:480px;height:400px;z-index:99999;background:#fff'; document.body.appendChild(h); });
  const t0 = await freezeClock(p());
  const out = {}; let base = Math.ceil(t0) + 1000;
  for (const D of draws) {
    const svg = await ev(([o]) => { const s = window.PawArt.dog('dachs', o); document.getElementById('vrHost').innerHTML = s; return s; }, [D.o]);
    if (!svg.includes('pa-pose-' + D.pose)) throw new Error('Noodle has no ' + D.pose + ' drawing');
    const vis = [];
    for (let n = 0; n < 31; n++) {
      await stepClock(p(), base + n * 1000 / 30);
      vis.push(await ev(() => { const h = document.getElementById('vrHost'), fr = [...h.querySelectorAll('[class*="pa-d-f"]')].filter((e) => /\bpa-d-f\d\b/.test(e.getAttribute('class')));
        const other = document.getAnimations().filter((a) => a.effect && a.effect.target && h.contains(a.effect.target) && !/\bpa-d-f\d\b/.test(a.effect.target.getAttribute('class') || ''));
        return { f: fr.map((e) => +getComputedStyle(e).opacity), other: other.map((a) => (a.effect.target.getAttribute('class') || a.effect.target.tagName) + ':' + (a.animationName || '')) }; }));
    }
    if (JSON.stringify(vis[30].f) !== JSON.stringify(vis[0].f)) throw new Error(D.k + ' does not loop in 1 s: ' + JSON.stringify(vis.map((v) => v.f)));
    base += 2000;
    out[D.k] = { pose: D.pose, facing: D.facing, expr: D.o.expr || null, svg, vis: vis.slice(0, 30).map((v) => v.f), other: [...new Set(vis.flatMap((v) => v.other))], step: '1000/30 ms, frozen clock' };
    if (out[D.k].other.length) console.log('  ', D.k, 'also animates:', JSON.stringify(out[D.k].other));
  }
  await releaseClock(p());
  console.log('drawings', Object.keys(out).length, 'loops of 30 frames');
  fs.writeFileSync(path.join(OUT, 'draw.json'), JSON.stringify(out));
  fs.writeFileSync(path.join(OUT, 'facts.json'), JSON.stringify(facts, null, 1));
}, { date: process.env.CAP_DATE || '2026-11-30', timeout: 300000, season: 'autumn', weather: 'sunny', time: 'dusk' });
