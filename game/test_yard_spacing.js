// v2.33 fix batch (overlap review docs/reviews/V233_overlap_review.md S3, S4): yard decorations stay in sight, the yard visitor stays clear of them.
//   1. at 360x640, 390x844, 768x1024 and 1280x720, with 0, 10, 20 and every yard decoration out, each put out through each path
//      (buy: hoFreeSpot as Barkitecture and the markets; gift: out with no spot + decor:new, as the treasure, family, vet, Halloween and welcome gifts;
//      quiet: out with no spot and no event, as the Trophy Shelf path, settled on the next yard visit):
//      every decoration out is at least 60% in sight (its drawn ink box less what is drawn over it: decorations in front, the dog house, the mailbox,
//      the bowl, the place buttons), none is hidden completely, and the yard visitor's dog and its name chip are clear of every decoration's ink box,
//      the mailbox, the door, the place buttons and chips, and inside the view
//   2. an old save with piled decorations (no S.hoTidy): tidied once on load (only the hidden ones move, a placed one in sight keeps its spot),
//      S.hoTidy = 1, v stays 1, no field dropped; the next reload changes nothing
//   3. v2.34 Nice City, the crowded yard (owner, 2 Dec 2026): all 42 out draws every yard decoration at 90% about its foot, its saved spot unchanged;
//      a normal yard (20, the six Nice City ones) at full size; one by one the size changes once; four put away, back to full size, still 60% in
//      sight; a friend's visit to a yard with 42 out draws the same 90% at the same spots
//   4. v2.36 the Doodle Flag (V236.md 18.5, 20; the week-long playtest and the final review): given into a near-empty and a full yard at 390x844 and 1280x720, it lands where it
//      covers no other yard thing, the dog house, the mailbox, the bowl or a place button (or waits put away in a full yard, still owned), and no
//      decoration moves for it; a flag an older build put over two things steps off them (or waits) on the next yard visit; a waiting flag comes back
//      out when things are put away; a friend's yard view leaves out a flag that stands over another of their things
// node game/run_tests.js yard_spacing      (YS_SHOTS=<dir> writes screenshots at deviceScaleFactor 2)
const { run, URL } = require('./test_lib'); const { devices } = require('playwright'); const path = require('path'); const fs = require('fs');
const SHOTS = process.env.YS_SHOTS || '', SAVE = 'pawhaven_proto_v1';
const dsf = SHOTS ? 2 : 1;
devices['YS 360'] = Object.assign({}, devices['Pixel 7'], { viewport: { width: 360, height: 640 }, screen: { width: 360, height: 640 }, deviceScaleFactor: dsf });
devices['YS 390'] = Object.assign({}, devices['Pixel 7'], { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: dsf });
devices['YS 768'] = Object.assign({}, devices['iPad (gen 7)'], { viewport: { width: 768, height: 1024 }, screen: { width: 768, height: 1024 }, deviceScaleFactor: dsf });
devices['YS 1280'] = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: dsf, isMobile: false, hasTouch: false };
const SIZES = [['s360', 'YS 360'], ['s390', 'YS 390'], ['s768', 'YS 768'], ['s1280', 'YS 1280']].filter(([k]) => !process.env.YS_SIZES || process.env.YS_SIZES.split(',').includes(k)); // YS_SIZES=s390,s1280: a quicker run
// the review's twenty (docs/reviews/V233_overlap_review.md, roam.js), then every other yard decoration
const D20 = ['Tug Post', 'Puddle Pool', 'Play Tunnel', 'Bubble Fountain', 'Bird Bath', 'Flower Barrel', 'Garden Bench', 'Sandbox', 'Stepping Stones', 'Yard Snowman', 'Felt Fir Tree', 'Present Pile', 'Giant Crayon Box', 'Rocking Chair', 'Doggy Ramp', 'Hammock', 'String Lights', 'Wind Chime', 'Star Lantern', 'Family Photo Frame'];
const PREFS = { yvTest: true, rmTest: true };

// in the page: every decoration's seen part from what is drawn (ink boxes, screen px), and the visitor against everything
const MEASURE = () => {
  const R = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  const ink = (svg) => { let b = null; [...svg.children].forEach((c) => { if (c.tagName === 'defs' || c.tagName === 'title') return; const r = c.getBoundingClientRect(); if (!r.width && !r.height) return; b = b ? [Math.min(b[0], r.left), Math.min(b[1], r.top), Math.max(b[2], r.right), Math.max(b[3], r.bottom)] : [r.left, r.top, r.right, r.bottom]; }); return b && [b[0], b[1], b[2] - b[0], b[3] - b[1]]; };
  const hit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  const ovA = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  const seen = (b, occ) => { const o = occ.filter((c) => hit(b, c)); if (!o.length) return 1; const cl = (v, i) => Math.min(b[i] + b[i + 2], Math.max(b[i], v)); const cut = (i) => [...new Set([b[i], b[i] + b[i + 2]].concat(...o.map((c) => [c[i], c[i] + c[i + 2]])).map((v) => cl(v, i)))].sort((p, q) => p - q); const xs = cut(0), ys = cut(1); let cov = 0; for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; if (o.some((c) => cx > c[0] && cx < c[0] + c[2] && cy > c[1] && cy < c[1] + c[3])) cov += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]); } return 1 - cov / Math.max(1, b[2] * b[3]); };
  const vis = (e) => { if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const decs = [...document.querySelectorAll('#view #decorG > [data-decor]')].map((g) => ({ n: g.dataset.decor, b: ink(g.querySelector(':scope > svg')), flat: !!(window.__paw.ho.specs[g.dataset.decor] || {}).flat })).filter((d) => d.b);
  const fixed = ['#houseG', '#mailboxG', '#bowlG'].map((q) => document.querySelector('#view ' + q)).filter(vis).map((e) => { const s = e.querySelector('svg'); return (s && ink(s)) || R(e); });
  const btns = [...document.querySelectorAll('#placeBtns .btn, #status')].filter(vis).map(R);
  const out = decs.map((d, i) => ({ n: d.n, f: +seen(d.b, decs.slice(i + 1).map((o) => o.b).concat(fixed, btns)).toFixed(3) }));
  const v = document.querySelector('#view #visitorG.yv'); let V = null;
  if (v) {
    const dog = R(v.querySelector(':scope > rect')), tagR = v.querySelector('.vtag rect'), tag = tagR ? R(tagR) : null, vw = R(document.getElementById('view'));
    const svg = document.querySelector('#view svg.world'), M = svg.getScreenCTM(), toS = (b) => { const p = svg.createSVGPoint(); p.x = b[0]; p.y = b[1]; const a = p.matrixTransform(M); p.x = b[0] + b[2]; p.y = b[1] + b[3]; const c = p.matrixTransform(M); return [a.x, a.y, c.x - a.x, c.y - a.y]; };
    const door = toS([148, 290, 44, 116]), mb = document.querySelector('#view #mailboxG');
    // (the roam look chips, .rm-look, come and go with the pack dogs walking out of the crop: the picker keeps clear of the ones on show when it draws)
    const html = [...document.querySelectorAll('#placeBtns .btn, #status, #ddWish:not([hidden]), #phPeek, #msBtn:not([hidden])')].filter(vis).map((e) => ({ n: e.id || e.className, b: R(e) }));
    const bad = [], full = window.__paw.yv.full(), feet = window.__paw.yv.at()[1];
    decs.forEach((d) => { const lb = window.__paw.ho.box(d.n); d.bot = lb[1] + lb[3]; });
    [['dog', dog], ['chip', tag]].forEach(([k, b]) => {
      if (!b) { bad.push(k + ' missing'); return; }
      // a dog may stand on a flat thing (the Stepping Stones), its chip may not cover it. A full yard (no clear spot: yv.full()): the visitor stands at
      // the front, in front of things whose feet are behind its own (it is drawn over them, as it should be), never on one in front of it, its chip above
      // its head covering no thing by more than 40%
      decs.forEach((d) => {
        if (k === 'dog' && (d.flat || (full && d.bot <= feet + 2))) return; const a = ovA(b, d.b);
        if (full && k === 'chip' ? a > 0.4 * d.b[2] * d.b[3] : a > 4) bad.push(k + ' on ' + d.n + ' (' + Math.round(a) + ' px2)');
      });
      if (mb && vis(mb) && ovA(b, ink(mb.querySelector('svg')) || R(mb)) > 4) bad.push(k + ' on the mailbox');
      if (ovA(b, door) > 4) bad.push(k + ' on the door');
      html.forEach((h) => { if (ovA(b, h.b) > 4) bad.push(k + ' under ' + h.n); });
      if (b[0] < vw[0] - 1 || b[0] + b[2] > vw[0] + vw[2] + 1 || b[1] < vw[1] - 1 || b[1] + b[3] > vw[1] + vw[3] + 1) bad.push(k + ' outside the view');
    });
    if (full && !(feet >= 580 && window.__paw.yv.at()[4] === 1)) bad.push('a full yard, but not at the front with its chip up');
    V = { id: v.dataset.yv, bad, at: window.__paw.yv.at(), full };
  }
  return { decs: out, n: decs.length, V, model: window.__paw.ho.seen('yard') };
};

run('yard_spacing', async (t) => {
  const { ok, sec, ev } = t;
  const shot = async (n) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await t.p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const toYard = async () => {
    await ev(() => { window.__paw.S.place = 'yard'; window.__paw.go('yard'); }); await t.untilMode('yard'); await t.calm(); await t.lu();
    await ev(() => { for (let i = 0; i < 4; i++) { const x = document.querySelector('#modal .panel .x'); if (x) x.click(); } });
    await t.until(() => !!document.querySelector('#view #decorG'), null, 4000); await t.sleep(400);
  };
  // put `names` out through one path (the yard is left first, as a gift usually comes while away)
  const putOut = (names, mode) => ev(([ns, mode]) => {
    const P = window.__paw, S = P.S; S.decor = {};
    if (mode === 'buy') { ns.forEach((n) => { S.decor[n] = { got: '2026-11-20', out: false }; }); ns.forEach((n) => { S.decor[n].at = P.ho.freeSpot(n); S.decor[n].out = true; }); }
    else if (mode === 'gift') ns.forEach((n) => { S.decor[n] = { got: '2026-11-20', out: true }; P.home.emit('decor:new', { name: n }); });
    else ns.forEach((n) => { S.decor[n] = { got: '2026-11-20', out: true }; });
    P.saveNow();
  }, [names, mode]);
  const ALL = await (async () => { await t.newGame({ prefs: PREFS, map215: true, ground: true }); const l = await ev(() => { const P = window.__paw, H = P.ho.specs; return Object.keys(H).filter((n) => P.ho.room(n) === 'yard'); }); await t.ctx.close(); return l; })();
  const MAX = D20.concat(ALL.filter((n) => !D20.includes(n) && n !== 'Doodle Flag')); // v2.36: the Doodle Flag goes out by its own rule (never over a thing), section 4
  ok(MAX.length === ALL.length - 1 && MAX.length >= 30, 'every yard decoration but the Doodle Flag: ' + MAX.length);

  sec('1. 0, 10, 20 and all ' + MAX.length + ' decorations out, through each path, at four sizes');
  for (const [sz, dev] of SIZES) {
    await t.newGame({ device: dev, prefs: PREFS, map215: true, ground: true }, { coins: 5000 });
    await ev(() => { const P = window.__paw; P.addDog({ key: 'dachs', sex: 'female', months: 30 }, 'Otto'); P.addDog({ key: 'dane', sex: 'male', months: 30 }, 'Bruno'); });
    await ev(() => { const P = window.__paw; P.S.visitors.seen = Date.now() - 30 * 3600e3; P.yv.back(); });
    ok(await ev(() => window.__paw.S.visitors.q.length > 0), sz + ': a yard visitor is waiting');
    for (const cnt of [0, 10, 20, MAX.length]) {
      for (const mode of cnt ? ['buy', 'gift', 'quiet'] : ['buy']) {
        const names = MAX.slice(0, cnt), lab = `${sz} ${cnt} ${mode}`;
        await putOut(names, mode);
        await toYard();
        const m = await ev(MEASURE);
        ok(m.n === cnt, `${lab}: ${cnt} decorations drawn (${m.n})`);
        const low = m.decs.filter((d) => d.f < 0.6), lowM = m.model.filter((d) => d.f < 0.6), min = m.decs.reduce((a, d) => Math.min(a, d.f), 1);
        ok(!low.length, `${lab}: every decoration at least 60% in sight (drawn), the least ${min.toFixed(2)}` + (low.length ? ': ' + low.map((d) => d.n + ' ' + d.f).join(', ') : ''));
        ok(!lowM.length, `${lab}: and by the placement boxes` + (lowM.length ? ': ' + lowM.map((d) => d.n + ' ' + d.f).join(', ') : ''));
        ok(m.V && !m.V.bad.length, `${lab}: the visitor (${m.V && m.V.id}) and its chip clear of the decorations, mailbox, door, buttons and chips, in view` + (m.V ? (m.V.bad.length ? ': ' + m.V.bad.join(', ') + ' at ' + JSON.stringify(m.V.at) : ' at ' + JSON.stringify(m.V.at)) + (m.V && m.V.full ? ' (a full yard: at the front)' : '') : ': no visitor'));
        if (mode === 'quiet' && cnt) ok(await ev(() => window.__paw.ho.tidyOnce().length === 0), `${lab}: settled: another visit moves nothing`);
        if (mode === 'gift' && (cnt === 20 || cnt === MAX.length)) await shot(`${sz}_d${cnt}_after`);
        if (mode === 'buy' && cnt === 0) await shot(`${sz}_d0_after`);
      }
    }
    await t.ctx.close();
  }

  sec('2. an old save with decorations piled up: tidied once, then stable');
  await t.newGame({ prefs: PREFS, map215: true, ground: true });
  const base = await ev(([k, D20]) => {
    const P = window.__paw, S = P.S; S.decor = {};
    // the review's pile: the Tug Post right behind the Crayon Box, the Bubble Fountain behind the Fir Tree, the Doggy Ramp behind the Flower Barrel,
    // the Hammock on the dog house, the Present Pile on the Sandbox (catalogue spots), and the rest where they once were put
    D20.forEach((n) => { S.decor[n] = { got: '2026-11-01', out: true }; });
    const at = { 'Giant Crayon Box': [500, 420], 'Tug Post': [520, 400], 'Felt Fir Tree': [600, 330], 'Bubble Fountain': [606, 356], 'Flower Barrel': [300, 470], 'Doggy Ramp': [302, 486], 'Hammock': [660, 400], 'Garden Bench': [720, 518], 'Bird Bath': [24, 300] };
    Object.keys(at).forEach((n) => { S.decor[n].at = at[n]; });
    P.saveNow(); const s = JSON.parse(localStorage.getItem(k)); delete s.hoTidy; return s;
  }, [SAVE, D20]);
  const before = await ev((s) => { const P = window.__paw; P.S.decor = s.decor; return P.ho.seen('yard'); }, base);
  const hidden = before.filter((o) => o.f < 0.6).map((o) => o.n), fine = before.filter((o) => o.f >= 0.6).map((o) => o.n);
  ok(hidden.includes('Tug Post') && hidden.includes('Bubble Fountain') && hidden.length >= 4, 'the piled save has hidden things: ' + hidden.join(', '));
  base.visitors.seen = Date.now() - 30 * 3600e3; // a visitor comes on this load
  const cont = async (save) => { const was = t.ctx; await t.mk({ storage: { [SAVE]: JSON.stringify(save) }, prefs: PREFS, map215: true, ground: true }); await was.close(); await t.p.goto(URL); await t.p.waitForSelector('#tContinue'); await t.p.click('#tContinue'); await t.untilMode('yard'); await t.calm(); await t.lu(); await t.sleep(300); };
  await cont(base);
  const m1 = await ev(() => { const S = window.__paw.S; return { v: S.v, keys: Object.keys(S), flag: S.hoTidy, decor: JSON.parse(JSON.stringify(S.decor)), seen: window.__paw.ho.seen('yard') }; });
  const lost = Object.keys(base).filter((k) => !m1.keys.includes(k));
  ok(m1.v === 1 && !lost.length && m1.flag === 1, 'v stays 1, no field dropped, S.hoTidy = 1' + (lost.length ? ': lost ' + lost.join(' ') : ''));
  ok(m1.seen.every((o) => o.f >= 0.6), 'every decoration is now at least 60% in sight: ' + m1.seen.map((o) => o.n + ' ' + o.f).join(', '));
  const kept = fine.filter((n) => JSON.stringify(m1.decor[n].at) === JSON.stringify(base.decor[n].at));
  ok(kept.length === fine.length, 'a thing already in sight keeps its spot (' + kept.length + ' of ' + fine.length + ')' + (kept.length < fine.length ? ': moved ' + fine.filter((n) => !kept.includes(n)).join(', ') : ''));
  ok(hidden.every((n) => Array.isArray(m1.decor[n].at) && JSON.stringify(m1.decor[n].at) !== JSON.stringify(base.decor[n].at)), 'each hidden one has a new spot of its own');
  ok(Object.keys(base.decor).every((n) => m1.decor[n] && m1.decor[n].out === true), 'nothing put away or taken');
  const md = await ev(MEASURE);
  ok(md.decs.every((d) => d.f >= 0.6), 'drawn: every decoration at least 60% in sight, the least ' + md.decs.reduce((a, d) => Math.min(a, d.f), 1));
  ok(md.V && !md.V.bad.length, 'the visitor clear of the decorations' + (md.V ? ': ' + md.V.bad.join(', ') : ': no visitor'));
  const s1 = await ev((k) => { window.__paw.saveNow(); return JSON.parse(localStorage.getItem(k)); }, SAVE);
  await cont(s1);
  const m2 = await ev(() => ({ flag: window.__paw.S.hoTidy, decor: JSON.parse(JSON.stringify(window.__paw.S.decor)) }));
  ok(m2.flag === 1 && JSON.stringify(m2.decor) === JSON.stringify(s1.decor), 'the next load changes nothing');
  const s2 = await ev((k) => { window.__paw.saveNow(); return JSON.parse(localStorage.getItem(k)); }, SAVE);
  await cont(s2);
  ok(JSON.stringify(await ev(() => window.__paw.S.decor)) === JSON.stringify(s1.decor), 'nor the one after');
  // a placement the player chooses later stays, even if it hides something (the tidy runs once)
  await ev(() => { const P = window.__paw; P.ho.move('Tug Post', 500, 420); });
  const tp = await ev(() => window.__paw.S.decor['Tug Post'].at.slice());
  await toYard();
  ok(JSON.stringify(await ev(() => window.__paw.S.decor['Tug Post'].at)) === JSON.stringify(tp), "the player's own spot is kept after the one-time tidy: " + JSON.stringify(tp));
  await t.ctx.close();

  // 3. v2.34 Nice City, the crowded yard (owner, 2 Dec 2026: "Shrink all to 90%"): with the yard full (the decorations out add up to more than
  // ho.crowd().min world units², 28_home.js HO_CROWD_AREA) every yard decoration is drawn at 90%, old and new, about the middle of its foot (a hung
  // one about its top), its saved spot unchanged; a normal yard is drawn at full size; one thing out or away changes the size once; a friend's
  // copy of the yard shows the same size
  sec('3. the crowded yard: every decoration at 90% when the yard is full, full size otherwise, the same on a friend visit');
  const NC6 = ['Neon Palm Sign', 'Sunset Deckchair', 'Felt Palm Tree', 'Little Boombox', 'Plastic Flamingo Pair', 'Coconut Water Bowl'];
  ok(NC6.every((n) => ALL.includes(n)) && ALL.length === 43, 'the six Nice City decorations are in the yard lists (' + ALL.length + ' yard decorations, the v2.36 Doodle Flag among them)');
  // in the page: each decoration drawn at its catalogue size times s, about its foot (bottom centre) or a hung one's top centre, from its saved spot
  const SIZE = (sel) => {
    const P = window.__paw, bad = [], got = [];
    document.querySelectorAll(sel).forEach((sv) => {
      const n = sv.parentNode.dataset.decor || sv.parentNode.dataset.frdecor, D = P.ho.specs[n], r = P.S.decor[n], at = (r && Array.isArray(r.at) ? r.at : D.at).slice(0, 2), w = D.at[2], h = D.at[3];
      const b = ['x', 'y', 'width', 'height'].map((k) => +sv.getAttribute(k)), s = b[2] / w, wall = P.ho.zone(n) === 'wall';
      got.push(+s.toFixed(3));
      if (Math.abs(b[3] / h - s) > 1e-3 || Math.abs(b[0] + b[2] / 2 - (at[0] + w / 2)) > 0.01 || Math.abs(wall ? b[1] - at[1] : b[1] + b[3] - (at[1] + h)) > 0.01) bad.push(n + ' ' + JSON.stringify(b) + ' from ' + JSON.stringify(at));
    });
    return { s: [...new Set(got)], bad, n: got.length };
  };
  const yardS = async (names, mode) => { await putOut(names, mode); await toYard(); return { c: await ev(() => window.__paw.ho.crowd()), d: await ev(SIZE, '#view #decorG > [data-decor] > svg') }; };
  for (const [sz, dev] of SIZES.filter(([k]) => k === 's360' || k === 's1280')) {
    await t.newGame({ device: dev, prefs: PREFS, map215: true, ground: true }, { coins: 5000 });
    const all = await yardS(MAX, 'buy');
    ok(all.c.s === 0.9 && all.c.area > all.c.min, `${sz}: all ${MAX.length} out: the yard is crowded (${all.c.area} > ${all.c.min} units², scale ${all.c.s})`);
    ok(all.d.n === MAX.length && all.d.s.length === 1 && all.d.s[0] === 0.9 && !all.d.bad.length, `${sz}: every decoration drawn at 90%, about its foot (a hung one its top), from its saved spot` + (all.d.bad.length ? ': ' + all.d.bad.slice(0, 4).join('; ') : ' (' + all.d.s + ')'));
    ok(await ev((ns) => ns.every((n) => { const P = window.__paw, b = P.ho.drawBox(n), r = P.S.decor[n]; return Array.isArray(r.at) && r.at.length === 2 && r.at.every((v) => v === Math.round(v)) && b[2] < P.ho.specs[n].at[2]; }), MAX), `${sz}: saved spots stay whole world units (the full-size top-left), only the drawn box is smaller`);
    if (sz === 's360') await shot(`${sz}_d42_crowded`);
    // the Share my dog picture of this yard (58_share.js draws hmDecorSVG into an svg image: strict XML, the Family Photo Frame among them)
    const shp = await ev(async () => { try { const b = await window.__paw.sh.draw({ size: 'feed' }); return b ? b.size : 0; } catch (e) { return String(e); } });
    const shs = await ev(() => { const s = window.__paw.sh.svg({ size: 'feed' }), m = s.match(/\sdata-decor="[^"]+"/g) || []; return m.length; });
    ok(typeof shp === 'number' && shp > 100000 && shs === MAX.length, `${sz}: the Share my dog picture draws the crowded yard (${shp} bytes, ${shs} decorations)`);
    // back to full size: the four biggest put away (309,900 units²): what grew back over its neighbours moves (hoScaleTidy), the rest stays put
    const big4 = ['Hammock', 'Play Tunnel', 'Ghost Garland', 'Felt Fir Tree'], keep0 = await ev((l) => { const S = window.__paw.S; return Object.fromEntries(Object.keys(S.decor).filter((n) => !l.includes(n)).map((n) => [n, S.decor[n].at.join()])); }, big4);
    await ev((l) => { const P = window.__paw; l.forEach((n) => { P.S.decor[n].out = false; }); P.home.redraw(); }, big4); await toYard();
    const back = await ev(MEASURE), backC = await ev(() => window.__paw.ho.crowd()), bmin = back.decs.reduce((a, d) => Math.min(a, d.f), 1);
    const movedB = await ev((k) => Object.keys(k).filter((n) => window.__paw.S.decor[n].at.join() !== k[n]), keep0);
    ok(backC.s === 1 && back.n === MAX.length - 4 && bmin >= 0.6 && back.model.every((d) => d.f >= 0.6) && movedB.length < 10, `${sz}: four put away, back to full size: every decoration still at least 60% in sight (least ${bmin.toFixed(3)}), ${movedB.length} moved (${movedB.join(', ')})`);
    const few = await yardS(D20, 'buy');
    ok(few.c.s === 1 && few.d.s.length === 1 && few.d.s[0] === 1 && !few.d.bad.length, `${sz}: a normal yard (20 out, ${few.c.area} units²) is drawn at full size` + (few.d.bad.length ? ': ' + few.d.bad.slice(0, 4).join('; ') : ''));
    const nc = await yardS(NC6, 'buy'), mnc = await ev(MEASURE);
    ok(nc.c.s === 1 && nc.d.n === 6 && nc.d.s[0] === 1 && mnc.decs.every((d) => d.f >= 0.6), `${sz}: only the six Nice City ones out: full size, each at least 60% in sight (least ${mnc.decs.reduce((a, d) => Math.min(a, d.f), 1)})`);
    if (sz === 's360') await shot(`${sz}_nc6`);
    // one at a time, in the suite's order: the size changes once, where the area passes the line, and back when that one is put away
    const flips = await ev((ns) => {
      const P = window.__paw, S = P.S; S.decor = {}; const seq = [];
      ns.forEach((n) => { S.decor[n] = { got: '2026-11-20', out: false }; S.decor[n].at = P.ho.freeSpot(n); S.decor[n].out = true; seq.push(P.ho.crowd().s); });
      const k = seq.indexOf(0.9), after = ns.slice(k + 1); after.forEach((n) => { S.decor[n].out = false; }); // back to the moment it turned crowded
      const at = P.ho.crowd().s; S.decor[ns[k]].out = false; const back = P.ho.crowd().s; S.decor[ns[k]].out = true; const again = P.ho.crowd().s; after.forEach((n) => { S.decor[n].out = true; });
      if (at !== 0.9 || again !== 0.9) seq.push('bad');
      return { seq, k, back, at: P.ho.crowd(ns.slice(0, k)).area, over: P.ho.crowd(ns.slice(0, k + 1)).area, min: P.ho.crowd().min };
    }, MAX);
    const ch = flips.seq.filter((v, i) => i && v !== flips.seq[i - 1]).length;
    ok(ch === 1 && flips.k > 0 && flips.at <= flips.min && flips.over > flips.min && flips.back === 1, `${sz}: putting them out one by one changes the size once, at the ${flips.k + 1}th (${flips.at} → ${flips.over} units²); putting that one away again is full size` + (ch === 1 && flips.back === 1 ? '' : ` (changes ${ch}, back ${flips.back}, ${flips.seq.join(' ')})`));
    await t.ctx.close();
  }
  // a friend's copy (the Friends cloud mock): my yard with all 42 out, as a friend sees it on a visit: the same 90% at the same spots
  {
    const { mockInit } = require('./fr_mock'); const FID = 'sunnybiscuitxxxxxxxxxx';
    await t.mk({ prefs: Object.assign({ frTest: true }, PREFS), map215: true, ground: true });
    await t.ctx.addInitScript(mockInit, {});
    await t.p.goto(URL); await t.p.waitForSelector('#tNew, #tContinue, #tGuest, #tPlay');
    if (await t.p.locator('#tGuest').count()) { await t.p.click('#tGuest'); await t.p.waitForSelector('#tNew'); }
    await t.adopt({}); await t.patch({ bond: { level: 7, pts: 1450 }, coins: 1000 }); await t.calm();
    await t.until(() => !!(window.__paw && window.__paw.fr && window.__frSrv), null, 8000);
    await putOut(MAX, 'buy'); await toYard();
    const mine = await ev(SIZE, '#view #decorG > [data-decor] > svg'), boxes = await ev(() => Object.fromEntries([...document.querySelectorAll('#view #decorG > [data-decor] > svg')].map((sv) => [sv.parentNode.dataset.decor, ['x', 'y', 'width', 'height'].map((k) => +sv.getAttribute(k))])));
    const snap = await ev(() => window.__paw.fr.yard());
    ok(snap && snap.decor.length === 40, `my yard's snapshot holds ${snap && snap.decor.length} of the ${MAX.length} (the Worker takes 40)`);
    await ev(([fid, y]) => { const s = window.__frSrv; s.yardOf[fid] = y; s.friends = [{ fid, name: [0, 0], dogs: y.dogs, seen: 'today', sent: { pet: false, note: false, gift: false, walk: false } }]; const S = window.__paw.S; if (S.fr && S.fr.yards) S.fr.yards = {}; }, [FID, snap]);
    await ev((f) => window.__paw.fr.visit(f), FID);
    await t.until(() => window.__paw.mode === 'fryard' && !!document.querySelector('#view #frDecorG .fr-decor'), null, 8000);
    const theirs = await ev(SIZE, '#view #frDecorG .fr-decor > svg'), fb = await ev(() => [...document.querySelectorAll('#view #frDecorG .fr-decor > svg')].map((sv) => [sv.parentNode.dataset.frdecor, ['x', 'y', 'width', 'height'].map((k) => +sv.getAttribute(k))]));
    const diff = fb.filter(([n, b]) => !boxes[n] || b.some((v, i) => Math.abs(v - boxes[n][i]) > 0.01)).map(([n]) => n);
    ok(mine.s.join() === '0.9' && theirs.n === 40 && theirs.s.join() === '0.9' && !diff.length, `a friend's visit draws them at the same 90% (theirs ${theirs.s}, mine ${mine.s}), each where I see it` + (diff.length ? ': differs ' + diff.join(', ') : ''));
    await shot('s1280_friend_d42');
    await t.ctx.close();
  }

  sec('4. the Doodle Flag never covers another thing: a near-empty and a full yard, phone and desktop');
  // in the page: the flag's drawn ink box against every other decoration's, the dog house's, the mailbox's, the bowl's and the place buttons'
  const FLAGM = () => {
    const ink = (svg) => { let b = null; [...svg.children].forEach((c) => { if (c.tagName === 'defs' || c.tagName === 'title') return; const r = c.getBoundingClientRect(); if (!r.width && !r.height) return; b = b ? [Math.min(b[0], r.left), Math.min(b[1], r.top), Math.max(b[2], r.right), Math.max(b[3], r.bottom)] : [r.left, r.top, r.right, r.bottom]; }); return b && [b[0], b[1], b[2] - b[0], b[3] - b[1]]; };
    const ovA = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
    const R = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, vis = (e) => e && !e.hidden && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none';
    const g = document.querySelector('#view #decorG > [data-decor="Doodle Flag"]'); if (!g) return { drawn: false };
    // on: an ink box overlapped by more than 6% of the smaller of the two (a box's empty corners touching is not covering; the flag keeps 4% by its boxes)
    const f = ink(g.querySelector(':scope > svg')), on = [], over = (b) => ovA(f, b) > 0.06 * Math.min(f[2] * f[3], b[2] * b[3]);
    document.querySelectorAll('#view #decorG > [data-decor]').forEach((o) => { if (o === g) return; const b = ink(o.querySelector(':scope > svg')); if (b && over(b)) on.push(o.dataset.decor); });
    ['#houseG', '#mailboxG', '#bowlG'].forEach((q) => { const e = document.querySelector('#view ' + q); if (vis(e)) { const s = e.querySelector('svg'), b = (s && ink(s)) || R(e); if (over(b)) on.push(q); } });
    [...document.querySelectorAll('#placeBtns .btn')].filter(vis).forEach((e) => { if (ovA(f, R(e)) > 4) on.push('button ' + e.textContent.trim()); });
    return { drawn: true, on };
  };
  const DWP = Object.assign({ dwTest: true }, PREFS), D42 = MAX.filter((n) => n !== 'Doodle Flag');
  for (const [sz, dev] of SIZES.filter(([k]) => k === 's390' || k === 's1280')) {
    await t.newGame({ device: dev, prefs: DWP, map215: true, ground: true }, { coins: 5000 });
    for (const [lab, names] of [['empty', []], ['near-empty (3 out)', D42.slice(0, 3)], ['20 out', D42.slice(0, 20)], ['full (42 out)', D42]]) {
      await putOut(names, 'buy'); const at0 = await ev(() => JSON.stringify(Object.fromEntries(Object.entries(window.__paw.S.decor).map(([n, r]) => [n, r.at]))));
      await ev(() => window.__paw.dw.give()); await toYard();
      const F = await ev(() => { const r = window.__paw.S.decor['Doodle Flag']; return { out: !!r.out, at: r.at || null, owned: !!r }; }), m = await ev(FLAGM);
      const at1 = await ev(() => JSON.stringify(Object.fromEntries(Object.entries(window.__paw.S.decor).filter(([n]) => n !== 'Doodle Flag').map(([n, r]) => [n, r.at]))));
      ok(F.owned && (F.out ? m.drawn && !m.on.length : !m.drawn) && at1 === at0, `${sz} ${lab}: the gifted flag ${F.out ? 'stands at ' + JSON.stringify(F.at) + ' over nothing' : 'waits put away (no clear spot), still owned'}, and no decoration moved` + (m.on && m.on.length ? ': on ' + m.on.join(', ') : ''));
      if (lab === 'empty') ok(F.out && JSON.stringify(F.at) === '[292,494]', `${sz} ${lab}: on its catalogue spot at the front of the lawn`);
    }
    // an older build put the flag over the Felt Palm Tree and the Red Wooden Sled (the playtest's full yard): the next visit takes only the flag off them
    await putOut(D42, 'buy');
    const fixedAt = await ev(() => { const S = window.__paw.S; S.decor['Doodle Flag'] = { got: '2026-12-01', out: true, at: [380, 410] }; window.__paw.saveNow(); return JSON.stringify(Object.fromEntries(Object.entries(S.decor).filter(([n]) => n !== 'Doodle Flag').map(([n, r]) => [n, r.at]))); });
    await toYard();
    const F2 = await ev(() => { const r = window.__paw.S.decor['Doodle Flag']; return { out: !!r.out, at: r.at }; }), m2 = await ev(FLAGM), now2 = await ev(() => JSON.stringify(Object.fromEntries(Object.entries(window.__paw.S.decor).filter(([n]) => n !== 'Doodle Flag').map(([n, r]) => [n, r.at]))));
    ok((F2.out ? m2.drawn && !m2.on.length && JSON.stringify(F2.at) !== '[380,410]' : !m2.drawn) && now2 === fixedAt, `${sz}: a flag left over other things steps off them on the next visit (${F2.out ? 'to ' + JSON.stringify(F2.at) : 'put away to wait'}), nothing else moves`);
    // room again: most put away, the waiting flag comes back out over nothing
    await ev((ns) => { const S = window.__paw.S; ns.forEach((n) => { S.decor[n].out = false; }); }, D42.slice(6)); await toYard();
    const F3 = await ev(() => !!window.__paw.S.decor['Doodle Flag'].out), m3 = await ev(FLAGM);
    ok(F3 && m3.drawn && !m3.on.length, `${sz}: with room again the flag is out, over nothing` + (m3.on && m3.on.length ? ': on ' + m3.on.join(', ') : ''));
    if (sz === 's390') await shot(`${sz}_flag_room_again`);
    await t.ctx.close();
  }
  // a friend's yard (frDecorSVG): a flag standing over another of their things is left out, one on clear grass is drawn
  {
    await t.newGame({ prefs: DWP, map215: true, ground: true });
    const k = await ev(() => ({ over: window.__paw.dw.frKeep([{ n: 'Felt Palm Tree', x: 380, y: 420 }, { n: 'Doodle Flag', x: 380, y: 410 }]), clear: window.__paw.dw.frKeep([{ n: 'Felt Palm Tree', x: 700, y: 420 }, { n: 'Doodle Flag', x: 292, y: 494 }]) }));
    ok(k.over.join() === 'Felt Palm Tree' && k.clear.join() === 'Felt Palm Tree,Doodle Flag', "a friend's yard view leaves out a flag over another of their things, and draws one on clear grass: " + JSON.stringify(k));
    await t.ctx.close();
  }
  // v2.36 final review 1 and 8d: in yards of 5 to 30 things, each put out by the game's own picker (seeded, the same every run), the gifted flag is out,
  // its drawn box on no thing by more than 15% (a placed flag's DW_COVER), its drawn ink on no thing's ink by more than 4%, every thing still 60% in sight,
  // and a friend's view keeps it (final review 2: one shared test). It may wait only where the yard's own picker has no clear spot for a thing its size
  // either (a truly full yard); with 28 things or fewer it is out in every one
  sec('4b. the Doodle Flag comes out in every seeded yard of 5 to 30 things');
  const SEEDED = (all, k, seed) => { let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return all.slice().sort(() => rnd() - 0.5).slice(0, k); };
  const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1), KOF = (seed) => 5 + (seed * 7) % 26;
  {
    await t.newGame({ prefs: DWP, map215: true, ground: true }, { coins: 5000 });
    const rows = await ev(([D42, seeds, SEEDED, KOF]) => {
      const P = window.__paw, S = P.S, pick = new Function('return ' + SEEDED)(), kof = new Function('return ' + KOF)(), out = [];
      const ov = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])), fr = (a, b) => ov(a, b) / Math.min(a[2] * a[3], b[2] * b[3]);
      seeds.forEach((seed) => {
        const k = kof(seed), ns = pick(D42, k, seed);
        S.decor = {}; S.inv.clothes = S.inv.clothes.filter((x) => x !== 'Doodle Bandana'); S.dw.gift = '';
        ns.forEach((n) => { S.decor[n] = { got: '2026-11-20', out: false }; }); ns.forEach((n) => { S.decor[n].at = P.ho.freeSpot(n); S.decor[n].out = true; });
        P.dw.give(); const f = S.decor['Doodle Flag'], r = { seed, k, out: !!f.out, box: 0, ink: 0, seen: 1, friend: false, full: false };
        if (!f.out) { const p = P.ho.freeSpot('Doodle Flag'), was = f.at; f.at = p; f.out = true; const fb = P.ho.drawBox('Doodle Flag'); r.full = P.ho.keep('yard', 'Doodle Flag').some((q) => ov(fb, q) > 0); f.out = false; if (was) f.at = was; else delete f.at; } // the yard's own picker: no clear spot either (drawn at the size it would have out)
        if (f.out) {
          const fb = P.ho.drawBox('Doodle Flag'), sn = P.ho.seen('yard'), fi = (sn.find((o) => o.n === 'Doodle Flag') || {}).box;
          ns.forEach((n) => { r.box = Math.max(r.box, fr(fb, P.ho.drawBox(n))); });
          sn.forEach((o) => { if (o.n !== 'Doodle Flag') { r.seen = Math.min(r.seen, o.f); if (fi) r.ink = Math.max(r.ink, fr(fi, o.box)); } });
          r.friend = P.dw.frKeep(Object.keys(S.decor).filter((n) => S.decor[n].out).map((n) => ({ n, x: S.decor[n].at[0], y: S.decor[n].at[1] }))).includes('Doodle Flag');
        }
        out.push(r);
      });
      return out;
    }, [D42, SEEDS, SEEDED.toString(), KOF.toString()]);
    const bad = rows.filter((r) => (r.out ? r.box > 0.15 + 1e-6 || r.ink > 0.045 || r.seen < 0.6 - 1e-6 || !r.friend : !r.full || r.k <= 28));
    const by = (lo, hi) => { const l = rows.filter((r) => r.k >= lo && r.k <= hi); return l.filter((r) => r.out).length + '/' + l.length; };
    ok(rows.length === SEEDS.length && !bad.length, `${rows.length} seeded yards: the flag is out in 5-15 things ${by(5, 15)}, 16-21 ${by(16, 21)}, 22-28 ${by(22, 28)}, 29-30 ${by(29, 30)} (waiting only where the yard's own picker has no clear spot either), on no thing (boxes at most ${Math.max(...rows.map((r) => r.box)).toFixed(3)}, ink at most ${Math.max(...rows.map((r) => r.ink)).toFixed(3)}), everything at least ${Math.min(...rows.map((r) => r.seen)).toFixed(3)} in sight, and a friend's view keeps it` + (bad.length ? ': ' + JSON.stringify(bad.slice(0, 4)) : ''));
    await t.ctx.close();
  }
  // final review 8c: the friend view on spots dwFlagSpot really gives in filled yards (10, 20 and 30 things), drawn: the owner's yard and a friend's view of it
  // both show the flag over nothing
  sec('4c. a friend sees the flag where the owner sees it, in filled yards, phone and desktop');
  for (const [sz, dev] of SIZES.filter(([k]) => k === 's390' || k === 's1280')) {
    const { mockInit } = require('./fr_mock'); const FID = 'sunnybiscuitxxxxxxxxxx';
    await t.mk({ device: dev, prefs: Object.assign({ frTest: true }, DWP), map215: true, ground: true });
    await t.ctx.addInitScript(mockInit, {});
    await t.p.goto(URL); await t.p.waitForSelector('#tNew, #tContinue, #tGuest, #tPlay');
    if (await t.p.locator('#tGuest').count()) { await t.p.click('#tGuest'); await t.p.waitForSelector('#tNew'); }
    await t.adopt({}); await t.patch({ bond: { level: 7, pts: 1450 }, coins: 5000 }); await t.calm();
    await t.until(() => !!(window.__paw && window.__paw.fr && window.__frSrv && window.__paw.dw), null, 8000);
    for (const seed of [5, 15, 25]) {
      const names = await ev(([D42, k, seed, SEEDED]) => new Function('return ' + SEEDED)()(D42, k, seed), [D42, 5 + (seed * 7) % 30, seed, SEEDED.toString()]);
      await putOut(names, 'buy'); await ev(() => { const S = window.__paw.S; S.inv.clothes = S.inv.clothes.filter((x) => x !== 'Doodle Bandana'); S.dw.gift = ''; window.__paw.dw.give(); window.__paw.saveNow(); });
      await toYard();
      const F = await ev(() => { const r = window.__paw.S.decor['Doodle Flag']; return { out: !!r.out, at: r.at }; }), m = await ev(FLAGM);
      await shot(`${sz}_flag_${names.length}`);
      const snap = await ev(() => window.__paw.fr.yard());
      await ev(([fid, y]) => { const s = window.__frSrv; s.yardOf[fid] = y; s.friends = [{ fid, name: [0, 0], dogs: y.dogs, seen: 'today', sent: { pet: false, note: false, gift: false, walk: false } }]; const S = window.__paw.S; if (S.fr && S.fr.yards) S.fr.yards = {}; }, [FID, snap]);
      await ev((f) => window.__paw.fr.visit(f), FID);
      await t.until(() => window.__paw.mode === 'fryard' && !!document.querySelector('#view #frDecorG .fr-decor'), null, 8000); await t.sleep(400);
      const fv = await ev(() => { const g = document.querySelector('#view #frDecorG [data-frdecor="Doodle Flag"]'); if (!g) return { drawn: false }; const r = g.querySelector('svg'); return { drawn: true, x: +r.getAttribute('x'), y: +r.getAttribute('y') }; });
      ok(F.out && m.drawn && !m.on.length && fv.drawn, `${sz} ${names.length} things: the flag is out at ${JSON.stringify(F.at)} over nothing, and a friend's view draws it too` + (m.on && m.on.length ? ': on ' + m.on.join(', ') : '') + (fv.drawn ? '' : ' (missing in the friend view)'));
      await shot(`${sz}_friend_flag_${names.length}`);
      await ev(() => window.__paw.go('yard')); await t.untilMode('yard');
    }
    await t.ctx.close();
  }
}, { timeout: 1200000 });
