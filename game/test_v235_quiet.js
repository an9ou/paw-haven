// v2.35 "Quiet time" (V235.md 11): a study and work timer, the dog naps beside you; a small capped Bond gift, no coins, nothing lost on a stop.
//   W  the words (plain node): no pomodoro / streak / fail / quit / gave up in any qt.* or nw.v235.* string (the game file, the 12 language tables); no <text> in world Q
//   A  migration: S.qt defaults, additive, S.v 1, bad runs become null; off (no prefs.qtTest): no tile, button, card, hold or news
//   B  entry: the computer button (yard and house only), the Care card, the phone More tile (after Journal), the taps to a run, away from home, the tour, prefs
//   C  running: the screen (v2.35.2: the sign at the top left, the ring round the moon, V235.md 10c) and the sleeping dogs, the hold (stats, clock, potty), everything due at once waits, the music place, Dim, the keys
//   D  the clock: a reload, a hidden tab, ended while closed, pause, paused an hour, a clock turned back, the forward-only Japan day
//   E  the gift: 3 / 5 / 10 raw Bond, the day's cap, a stop at 12 minutes, under 5 minutes, the nap once, no coins, Energy 100, the minutes
//   F  keepsakes: dream bubbles at 4 / 12 / 20 / 30 / 40 minutes, new ones capped, the Dream book, the Dream Jar ([art]), the diary line, a new month
//   G  What's new: the 2.35 entry first and opened once
//   P  phone (iPhone 15 at 360 x 640): every screen fits, 44 px taps, the digits in view, nothing under the phone bar
//   R  fix round 2: a phone sideways during a run (no upright card, a side-by-side layout), a short screen with a mouse, the bubble kept clear
// Rows marked [art] check world Q (part B) once it is in; before that they check the fallbacks. QT_SHOTS=<dir> writes screenshots there (never into the repo).
const { run, URL } = require('./test_lib'); const path = require('path'); const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.QT_SHOTS || null;
const PREFS = { qtTest: true, ddTest: true };
const BAD = /pomodoro|streak|fail|quit|give up|gave up|\blost\b|\bbroke|\bmissed\b|\bonly\b/i; // V235.md 0.1 (and 0.5)

// v2.35.2 (V235.md 10c): the digits' ink (canvas metrics of the game's hand font) inside the sign's paper (4 px in from its box, 6 px at the
// bottom for the shadow), under the label, at least 40 px
const QT_INK = () => {
  const L = document.getElementById('qtLayer'); if (!L) return null;
  const dig = L.querySelector('.qt-dig'), c = L.querySelector('.qt-card').getBoundingClientRect(), lb = L.querySelector('.qt-lbl').getBoundingClientRect(), cs = getComputedStyle(dig), fs = parseFloat(cs.fontSize);
  const cx = document.createElement('canvas').getContext('2d'); cx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`; const m = cx.measureText(dig.textContent);
  const rg = document.createRange(); rg.selectNodeContents(dig); const tr = rg.getBoundingClientRect();
  const base = tr.top + m.fontBoundingBoxAscent * (tr.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent));
  const ink = [tr.left - m.actualBoundingBoxLeft, base - m.actualBoundingBoxAscent, tr.left + m.actualBoundingBoxRight, base + m.actualBoundingBoxDescent].map((v) => Math.round(v));
  const paper = [c.left + 4, c.top + 4, c.right - 4, c.bottom - 6].map(Math.round);
  return { txt: dig.textContent, fs, ink, paper, ok: ink[0] >= paper[0] && ink[2] <= paper[2] && ink[1] >= Math.max(paper[1], lb.bottom - 2) && ink[3] <= paper[3] && fs >= 40 };
};
// the ring round the moon button: centred on the button, the button 44 px or more inside its clear middle, the art's progress p
const QT_MOON = () => {
  const L = document.getElementById('qtLayer'); if (!L) return null;
  const rg = L.querySelector('.qt-ring'), sv = rg && rg.querySelector('svg'), b = L.querySelector('.qt-dimb'); if (!sv || !b) return { none: true };
  const R = sv.getBoundingClientRect(), B = b.getBoundingClientRect(), off = Math.hypot((R.left + R.right) / 2 - (B.left + B.right) / 2, (R.top + R.bottom) / 2 - (B.top + B.bottom) / 2);
  const hole = R.width * 0.355 * 2; // the track's inner circle (radius 35.5 of the 100 viewBox)
  return { p: sv.getAttribute('data-p') == null ? null : +sv.getAttribute('data-p'), art: sv.getAttribute('data-qt'), ring: Math.round(R.width), btn: [Math.round(B.width), Math.round(B.height)], off: Math.round(off * 10) / 10,
    inView: R.left >= 0 && R.top >= 0 && R.right <= innerWidth && R.bottom <= innerHeight, ok: off <= 1.5 && B.width >= 44 && B.height >= 44 && Math.hypot(B.width, B.height) / Math.SQRT2 <= hole + 2 && getComputedStyle(rg).pointerEvents === 'none' };
};
// the running screen's parts (layer px) and whether each sits in view, apart from the others
const QT_PARTS = () => {
  const L = document.getElementById('qtLayer'); if (!L) return null;
  const R = (e) => { if (!e || e.hidden || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
  const hit = (a, b) => !!a && !!b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const inV = (r) => !r || (r[0] >= 0 && r[1] >= 0 && r[2] <= innerWidth && r[3] <= innerHeight);
  const o = { card: R(L.querySelector('.qt-card')), btns: [...L.querySelectorAll('.qt-btns .btn')].map(R), lbl: R(L.querySelector('.qt-lbl')), moon: R(L.querySelector('.qt-moon')), hint: R(L.querySelector('.qt-hint')), bub: R(L.querySelector('.qt-bub')), vw: innerWidth, vh: innerHeight };
  const all = [o.card, o.lbl, o.moon, o.hint, o.bub].concat(o.btns);
  o.inView = all.every(inV); o.taps = o.btns.every((b) => b && b[2] - b[0] >= 44 && b[3] - b[1] >= 44);
  o.bubClear = !o.bub || ![o.card, o.lbl, o.moon, o.hint].concat(o.btns).some((x) => hit(o.bub, x));
  o.apart = !o.btns.some((b) => hit(b, o.card) || hit(b, o.lbl));
  return o;
};
// N: the pack during a run. Each dog's drawing (its ink, without the sleep pose's "z Z", screen px), in the order drawn (later = on top). A dog's
// face: the QT_FACE_T of its drawing on the side it faces. No dog drawn over the face of a dog under it, or over more than QT_MOST of the smaller one.
// v2.35.2 review: no pack dog more than a quarter covered by a thing drawn in front of it (a floor prop after it in #pack, such as the dog house, a
// bush or the mailbox, or the house's front layer #hoFrontG, the leader's bed lip), and no pack dog over a sleepover guest or its tag (guests)
const QT_PACK = () => {
  const P = window.__paw, S = P.S, L = document.getElementById('qtLayer'); if (!L) return { dogs: 0 };
  const ink = (g) => { let q = null; if (!g) return q; g.querySelectorAll('path, ellipse, circle, polygon, polyline, line, rect').forEach((e) => { if (e.closest('text, defs, clipPath, mask, pattern')) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; q = q ? [Math.min(q[0], r.left), Math.min(q[1], r.top), Math.max(q[2], r.right), Math.max(q[3], r.bottom)] : [r.left, r.top, r.right, r.bottom]; }); return q; };
  const els = [...document.querySelectorAll('#pack > .rmdog')], dogs = els.map((g, i) => { const d = S.dogs.find((x) => x.id === g.dataset.dog), lead = d && d.id === S.activeId; return { id: g.dataset.dog, name: d && d.name, lead, z: i, sl: lead ? S.sleeping : !!(d && d.sleeping), face: lead ? 'right' : P.rm.pos(g.dataset.dog).face, b: ink(lead ? document.getElementById('dogArt') : g.querySelector('.rm-art')) }; }).filter((o) => o.b);
  const parts = [...L.querySelectorAll('.qt-card, .qt-hint, .qt-moon, .qt-btns .btn')].filter((e) => !e.hidden && e.getClientRects().length && getComputedStyle(e).display !== 'none').map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  const cut = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])], area = (r) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
  const faceOf = (o) => { const w = (o.b[2] - o.b[0]) * 0.38; return o.face === 'left' ? [o.b[0], o.b[1], o.b[0] + w, o.b[3]] : [o.b[2] - w, o.b[1], o.b[2], o.b[3]]; };
  const pairs = [], hits = [], gaps = [];
  dogs.forEach((a) => dogs.forEach((b) => { if (b.z <= a.z) return; const o = cut(a.b, b.b); if (!area(o)) return; pairs.push({ under: a.name, over: b.name, face: Math.round(100 * area(cut(o, faceOf(a))) / area(faceOf(a))), body: Math.round(100 * area(o) / Math.min(area(a.b), area(b.b))) }); }));
  dogs.filter((o) => !o.lead).forEach((o) => parts.forEach((p) => { if (area(cut(o.b, p)) > 0) hits.push([o.name, p.map(Math.round)]); }));
  const gap = (a, b) => Math.max(0, b.b[0] - a.b[2], a.b[0] - b.b[2], b.b[1] - a.b[3], a.b[1] - b.b[3]);
  dogs.filter((o) => !o.lead).forEach((o) => gaps.push([o.name, Math.round(Math.min(...dogs.filter((x) => x !== o).map((x) => gap(o, x))))]));
  const grp = P.qt.grp(), reach = 26, cover = [];
  const fronts = [...document.querySelectorAll('#hoFrontG > *')].filter((e) => e.getClientRects().length && getComputedStyle(e).display !== 'none').map((e) => ({ e, b: ink(e), all: true }));
  const props = [...document.querySelectorAll('#pack > .gr-prop')].map((e) => ({ e, b: ink(e), all: false })).concat(fronts).filter((p) => p.b);
  dogs.filter((o) => !o.lead).forEach((o) => { const g = els.find((e) => e.dataset.dog === o.id); let m = 0, by = ''; props.forEach((p) => { if (!p.all && !(g.compareDocumentPosition(p.e) & Node.DOCUMENT_POSITION_FOLLOWING)) return; const f = area(cut(o.b, p.b)) / area(o.b); if (f > m) { m = f; by = p.e.dataset.prop || p.e.id || p.e.getAttribute('class'); } }); cover.push([o.name, Math.round(100 * m), by]); });
  const gs = [...document.querySelectorAll('#hpGuests .hp-guest, #hpTags .sl-tag')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => ink(e) || (() => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()), onGuest = [];
  dogs.filter((o) => !o.lead).forEach((o) => gs.forEach((q, i) => { const f = area(cut(o.b, q)) / Math.min(area(o.b), area(q)); if (f > 0.08) onGuest.push([o.name, i, Math.round(100 * f)]); }));
  return { dogs: dogs.length, cover, props: cover.every((c) => c[1] <= 25), guests: !onGuest.length, onGuest, nGuests: gs.length, asleep: dogs.every((o) => o.sl) && !!grp && Object.keys(grp.at).length === dogs.length - 1, grp: grp && { n: Object.keys(grp.at).length, cam: grp.cam }, inView: dogs.every((o) => o.b[0] >= -1 && o.b[1] >= -1 && o.b[2] <= innerWidth + 1 && o.b[3] <= innerHeight + 1),
    clear: !hits.length, hits, faces: pairs.every((p) => p.face <= 6), most: pairs.every((p) => p.body <= 35), pairs, near: gaps.every((g) => g[1] <= reach), reach, gaps, boxes: dogs.map((o) => [o.name].concat(o.b.map(Math.round))) };
};
// the end card: the dream (or the head) and the small ring side by side, never one over the other, both inside the sheet
const QT_ENDART = () => {
  const a = document.querySelector('#modal .qt-endpop .qt-endart > svg'), r = document.querySelector('#modal .qt-endpop .qt-endring'), p = document.querySelector('#modal .qt-endpop');
  if (!a || !r || !p) return { none: true };
  const A = a.getBoundingClientRect(), B = r.getBoundingClientRect(), P = p.getBoundingClientRect(), R = (x) => [x.left, x.top, x.right, x.bottom].map(Math.round);
  const meet = A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom;
  return { art: R(A), ring: R(B), ok: !meet && B.width > 20 && A.width > 40 && [A, B].every((x) => x.left >= P.left && x.right <= P.right) };
};
function wordsNode() {
  const out = { fails: [], n: 0 };
  const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const src = rd('game/src/62_quiet.js'), re = /tt\('((?:qt|nw\.v235)\.[a-z0-9_.]+)', ('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g; let m;
  const news = rd('game/src/49c_news.js');
  for (const s of [src, news]) { re.lastIndex = 0; while ((m = re.exec(s))) { out.n++; if (BAD.test(m[2]) || BAD.test(m[1])) out.fails.push(m[1] + ': ' + m[2].slice(0, 80)); } }
  if (/pomodoro/i.test(src) || /pomodoro/i.test(rd('game/css/65_quiet.css'))) out.fails.push('the word pomodoro in the quiet-time files');
  const I = path.join(ROOT, 'game/i18n'); fs.readdirSync(I).filter((f) => /\.json$/.test(f)).forEach((f) => {
    let J = {}; try { J = JSON.parse(fs.readFileSync(path.join(I, f), 'utf8')); } catch (e) { out.fails.push(f + ' does not parse'); return; }
    Object.keys(J).forEach((k) => { if (/^qt\.|^nw\.v235\.|^data\.[a-z_]+\.dream_jar\./.test(k)) { out.n++; if (BAD.test(String(J[k]))) out.fails.push(f + ' ' + k); } });
  });
  const art = 'world/pawart_world_q.js'; out.art = fs.existsSync(path.join(ROOT, art));
  if (out.art && /<text\b/.test(rd(art))) out.fails.push(art + ' holds a <text>');
  return out;
}

run('v235_quiet', async (t) => {
  const { ok, sec, ev } = t; const errs = [];
  const shot = async (name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await t.sleep(450); await t.p.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const hook = () => t.until(() => !!(window.__paw && window.__paw.qt && window.__paw.fw), null, 8000);
  const fresh = async (o, patch) => {
    await t.newGame(Object.assign({ prefs: PREFS }, o || {}), Object.assign({ bond: { level: 10, pts: 6000 }, coins: 500 }, patch || {}));
    t.p.on('pageerror', (e) => errs.push(e.message)); await hook();
    if (o && o.device) { await t.p.setViewportSize({ width: 360, height: 640 }); await t.sleep(500); }
    await ev(() => { const S = window.__paw.S; S.glowUntil = -1; S.pupUntil = -1; });
  };
  const adv = (ms) => ev((ms) => { const Q = window.__paw.qt; const off = Q.now() - Date.now(); Q.now(off + ms); }, ms); // the quiet-time clock moves on (a test offset)
  const clock0 = () => ev(() => window.__paw.qt.now(0));
  const startRun = async (len, where) => { await ev(([l, w]) => window.__paw.qt.start(l, w), [len, where || 'yard']); return t.until(() => window.__paw.qt.held(), null, 8000); };
  const endCard = () => t.until(() => !window.__paw.qt.held() && !!document.querySelector('#modal .qt-endpop'), null, 6000);
  const closeEnd = async () => { await ev(() => { const b = document.querySelector('#modal .qt-endpop .qt-ok'); if (b) b.click(); }); await t.until(() => !document.querySelector('#modal .qt-endpop'), null, 3000); await t.lu(); };
  const fullRun = async (len, where) => { await clock0(); await startRun(len, where); await adv(len * 60000 + 500); await ev(() => window.__paw.qt.step()); await endCard(); return ev(() => window.__paw.qt.last()); };
  const newDay = () => ev(() => { const q = window.__paw.qt.S(); q.day = ''; q.b = 0; });
  const wishAll = (k) => ev((k) => { const P = window.__paw; P.S.dogs.forEach((d) => { const w = P.dd.wish(d.id); if (w) { w.k = k; w.a = null; w.done = 0; } }); }, k); // today's wish for every dog (a nap wish has its own reward)

  /* ---------------- W ---------------- */
  sec('W. the words (plain node): no pomodoro, streak, fail, quit, give up, lost, broke, missed or "only"; no <text> in the art');
  { const W = wordsNode(); ok(W.n >= 40 && !W.fails.length, `${W.n} quiet-time strings are kind` + (W.fails.length ? ': ' + W.fails.slice(0, 6).join(' | ') : '')); console.log('  note: world/pawart_world_q.js ' + (W.art ? 'is in: no <text>' : 'is not drawn yet (part B): the screens use their fallbacks')); }

  /* ---------------- A ---------------- */
  sec('A. off for the older suites: no tile, button, card, hold or news');
  await t.newGame({}, { bond: { level: 5, pts: 800 } }); await hook();
  {
    await t.sleep(1300);
    const A = await ev(() => { const Q = window.__paw.qt; window.__paw.yv.care(); const card = !!document.querySelector('#dock [data-care="quiet"]'); return { on: Q.on, tile: Q.tile(), btn: !document.getElementById('qtBtn').hidden, card, held: Q.held(), open: Q.open(), news: window.__paw.nw.list().includes('2.35'), sQt: !!window.__paw.S.qt }; });
    ok(!A.on && !A.tile && !A.btn && !A.card && !A.held && A.open === null && !A.news, 'qtOn() is false: no tile, no top-bar button, no Care card, no hold, no sheet, no 2.35 news ' + JSON.stringify(A));
    ok(A.sQt, 'the save still has S.qt (the fields are additive and always there)');
  }
  await t.ctx.close();

  sec('A. migration: S.qt defaults, nothing else changes, S.v 1, bad runs become null, freshState');
  await fresh();
  {
    const M = await ev(() => {
      const P = window.__paw, S = JSON.parse(JSON.stringify(P.S)); delete S.qt; const before = JSON.stringify(Object.assign({}, S, { lastReal: 0 }));
      const m = P.fw.migrate(JSON.parse(JSON.stringify(S))), qt = m.qt; delete m.qt; const after = JSON.stringify(Object.assign({}, m, { lastReal: 0 }));
      const A = JSON.parse(before), B = JSON.parse(after), diff = Object.keys(Object.assign({}, A, B)).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k]));
      const bad = ['x', { id: 5, len: 7, end: 9 }, { id: NaN, len: 25, end: 9 }, { id: 100, len: 25, end: 50 }, [1, 2]].map((r) => P.qt.migrate({ qt: { run: r } }).qt.run);
      const good = P.qt.migrate({ qt: { run: { id: 1000, len: 25, end: 1000 + 1500000, at: 'moon', dr: ['sock', 'nope'], pz: 'x' }, dr: ['sock', 'sock', 'zzz', 'ball'], mo: { '2026-12': 40, bad: 3 }, b: 99, extra: 1 } }).qt;
      return { v: m.v, qt, diff, bad, good, live: P.S.qt };
    });
    const D0 = { run: null, day: '', b: 0, min: 0, n: 0, mo: {}, dr: [], nd: 0, ndDay: '', last: 0, jar: '' };
    ok(M.v === 1 && JSON.stringify(Object.keys(M.qt).sort()) === JSON.stringify(Object.keys(D0).sort()) && Object.keys(D0).every((k) => JSON.stringify(M.qt[k]) === JSON.stringify(D0[k])) && !M.diff.length, 'migrate(): S.qt with its defaults, S.v 1, every other field the same' + (M.diff.length ? ': ' + M.diff.join(', ') : '') + ' ' + JSON.stringify(M.qt));
    ok(M.bad.every((r) => r === null), 'bad runs (a string, len 7, NaN, end before the start, an array) become null');
    ok(M.good.run && M.good.run.at === 'yard' && JSON.stringify(M.good.run.dr) === '["sock"]' && M.good.run.pz === 0 && JSON.stringify(M.good.dr) === '["sock","ball"]' && JSON.stringify(M.good.mo) === '{"2026-12":40}' && M.good.b === 10 && M.good.extra === 1, 'a good run is kept and cleaned, dreams only from the book (no repeats), the day cap clipped, an unknown field kept: ' + JSON.stringify(M.good));
    ok(M.live && M.live.run === null && Array.isArray(M.live.dr), 'a new save has S.qt from freshState');
  }

  /* ---------------- B ---------------- */
  sec('B. the computer: the moon button in the top bar (yard and house), two taps to a run; the Care card; prefs remembered');
  {
    ok(await t.until(() => !document.getElementById('qtBtn').hidden, null, 4000), 'the top-bar button shows in the yard');
    ok(await ev(() => { const b = document.getElementById('qtBtn'), s = document.getElementById('stPcBtn'); return b.getAttribute('aria-label') === 'Quiet time' && (!s || s.nextElementSibling === b); }), 'it sits after the Share button, labelled "Quiet time"');
    await shot('desk_yard');
    await t.p.click('#qtBtn'); await t.p.waitForSelector('#modal .qt-pop #qtGo');
    const SH = await ev(() => ({ lens: [...document.querySelectorAll('[data-qtlen]')].map((b) => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')), where: [...document.querySelectorAll('[data-qtwhere]')].map((b) => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')), go: document.getElementById('qtGo').textContent, mins: document.querySelector('.qt-mins').textContent, book: document.getElementById('qtDreamsBtn').textContent, lead: document.querySelector('.qt-lead').textContent }));
    ok(SH.lens.join() === '15 min,25 min*,50 min' && SH.where.join() === 'In the yard*,Inside' && SH.go === 'Start 25 min' && /naps beside you while you study or work/.test(SH.lead), 'the start sheet: 15 / 25 / 50 (25 first), the yard (where the dog is), Start 25 min: ' + JSON.stringify(SH));
    ok(/A new month of quiet time · All together: 0 min/.test(SH.mins) && /Dream book: 0 of 12/.test(SH.book), 'the minutes line and the Dream book row');
    await shot('desk_sheet');
    await t.p.click('#modal #qtGo');
    ok(await t.until(() => window.__paw.qt.held() && !!document.querySelector('#qtLayer .qt-dig'), null, 4000), 'two taps (moon, Start) and the run is on screen');
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
    await ev(() => window.__paw.qt.open()); await t.p.waitForSelector('#modal #qtGo');
    await t.p.click('#modal [data-qtlen="15"]'); await t.p.click('#modal [data-qtwhere="house"]');
    const pr = await ev(() => { const p = JSON.parse(localStorage.getItem('pawhaven_prefs_v1')); return [p.qtLen, p.qtWhere, document.getElementById('qtGo').textContent]; });
    ok(pr[0] === 15 && pr[1] === 'house' && pr[2] === 'Start 15 min', 'the length and the place are remembered on the device (prefs): ' + JSON.stringify(pr));
    await t.closeX(); await t.modalGone();
    await ev(() => window.__paw.qt.open()); await t.p.waitForSelector('#modal #qtGo');
    ok(await ev(() => document.querySelector('[data-qtlen="15"]').getAttribute('aria-pressed') === 'true' && document.querySelector('[data-qtwhere="house"]').getAttribute('aria-pressed') === 'true'), 'the sheet opens on them next time');
    await t.closeX(); await t.modalGone();
    await ev(() => window.__paw.yv.care()); await t.until(() => !!document.querySelector('#dock [data-care="quiet"]'), null, 3000);
    ok(await ev(() => { const c = document.querySelector('#dock [data-care="quiet"]'), n = document.querySelector('#dock [data-care="sleep"]'); return !!c && n.nextElementSibling === c && /Quiet time/.test(c.textContent) && /nap and music/.test(c.textContent); }), 'the Care tray: a Quiet time card right after Nap');
    await ev(() => document.querySelector('#dock [data-care="quiet"]').click());
    ok(await t.until(() => !!document.querySelector('#modal .qt-pop #qtGo'), null, 3000), 'the Care card opens the start sheet');
    await t.closeX(); await t.modalGone();
    await t.home('house'); await t.sleep(1300);
    ok(await ev(() => !document.getElementById('qtBtn').hidden), 'the button shows inside the house too');
  }

  sec('B. away from home: only "Go home", which walks home and opens the sheet again; hidden during the first-day tour');
  {
    await ev(() => { window.__paw.S.place = 'park'; window.__paw.go('yard'); }); await t.calm(); await t.sleep(1300);
    ok(await ev(() => document.getElementById('qtBtn').hidden), 'no top-bar button away from home');
    await ev(() => window.__paw.qt.open()); await t.p.waitForSelector('#modal .qt-away #qtHomeGo');
    ok(await ev(() => /Quiet time happens at home\./.test(document.querySelector('.qt-away').textContent) && !document.getElementById('qtGo')), 'the sheet says it happens at home, with only Go home');
    await t.p.click('#modal #qtHomeGo');
    ok(await t.until(() => window.__paw.S.place === 'yard' && !!document.querySelector('#modal .qt-pop #qtGo'), null, 8000), 'Go home walks the dog home and the sheet opens again');
    await t.closeX(); await t.modalGone();
    const G = await ev(() => { const P = window.__paw, S = P.S, g0 = JSON.stringify(S.guide); P.qt.tour(true); S.guide = { step: 0 }; const r = { tile: P.qt.tile(), more: P.qt.more(), can: P.qt.can(), open: P.qt.open() }; S.guide = JSON.parse(g0); P.qt.tour(false); return r; });
    ok(!G.tile && G.more === false && !G.can && G.open === null, 'during the first-day tour: no tile (the phone More tray leaves it out: FW_MORE_ON uses qtTileOn), no button, no sheet ' + JSON.stringify(G));
  }
  await t.ctx.close();

  sec('B. phone: the More tile after Journal, three taps to a run');
  await fresh({ device: 'iPhone 15' });
  {
    await t.p.click('#bar .act[data-act=more]'); await t.until(() => !!document.querySelector('#bar .barpop:not([hidden]) .act[data-act=quiet]'), null, 3000);
    const T = await ev(() => [...document.querySelectorAll('#bar .barpop[data-pop="more"] .act')].map((b) => b.dataset.act));
    ok(T.includes('quiet') && T[T.indexOf('quiet') - 1] === 'journal' && /Quiet time/.test(await ev(() => document.querySelector('#bar .act[data-act=quiet]').textContent)), 'the More tray has the Quiet time tile after Journal: ' + T.join(', '));
    await shot('phone_more');
    await t.p.click('#bar .barpop:not([hidden]) .act[data-act=quiet]'); await t.p.waitForSelector('#modal .qt-pop #qtGo');
    await t.p.click('#modal #qtGo');
    ok(await t.until(() => window.__paw.qt.held(), null, 4000), 'three taps (More, Quiet time, Start) and the run is on screen');
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
  }
  await t.ctx.close();

  /* ---------------- C ---------------- */
  sec('C. running: the screen over the live yard, the dogs asleep, the HUD, bar and dock hidden');
  await fresh({ packCare: true });
  {
    // a second dog, for the pack nap
    await ev(() => { const S = window.__paw.S, c = JSON.parse(JSON.stringify(S.dog)); c.id = 'qtpack1'; c.name = 'Pip'; c.sleeping = false; S.dogs.push(c); window.__paw.go('yard'); });
    await t.calm(); await t.sleep(400);
    ok(await startRun(25, 'yard'), 'a 25-minute run in the yard');
    await t.sleep(1300);
    const R = await ev(() => { const st = document.getElementById('stage'), vis = (id) => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && !e.hidden; }; const S = window.__paw.S; return { on: st.classList.contains('qt-on'), hud: vis('hud'), bar: vis('bar'), dock: vis('dock'), toasts: vis('toasts'), layer: !!document.getElementById('qtLayer'), dig: document.querySelector('#qtLayer .qt-dig').textContent, role: document.querySelector('#qtLayer .qt-dig').getAttribute('role'), aria: document.querySelector('#qtLayer .qt-dig').getAttribute('aria-label'), live: document.querySelector('#qtLayer [aria-live]'), lbl: document.querySelector('#qtLayer .qt-lbl').textContent, sleeping: S.sleeping, zzz: !!(document.getElementById('zzz') || {}).innerHTML, pack: S.dogs.filter((d) => d.id !== S.activeId).map((d) => d.sleeping), run: S.qt.run }; });
    ok(R.on && R.layer && !R.hud && !R.bar && !R.dock && !R.toasts, 'stage.qt-on: the HUD, the bar, the dock and the toasts are hidden ' + JSON.stringify([R.hud, R.bar, R.dock, R.toasts]));
    ok(/^2[45]:\d\d$/.test(R.dig) && R.role === 'timer' && /left$/.test(R.aria) && !R.live && R.lbl === 'Quiet time · 25 min', 'the digits (mm:ss, role timer, "… left", never aria-live) and the label: ' + R.dig + ' ' + R.aria);
    ok(R.sleeping && R.zzz && R.pack.length && R.pack.every(Boolean), 'the dog sleeps (Zzz) and the pack is tucked in too: ' + JSON.stringify(R.pack));
    ok(R.run && R.run.len === 25 && R.run.at === 'yard' && R.run.end - R.run.id === 25 * 60000 && R.run.pz === 0, 'the run in the save: { id, len, end, at, pz } ' + JSON.stringify(R.run));
    ok(await ev(() => document.getElementById('qtBtn').hidden || getComputedStyle(document.getElementById('hud')).display === 'none'), 'no way into a second run while one is on');
    const Sg = await ev(() => { const L = document.getElementById('qtLayer'), c = L.querySelector('.qt-card').getBoundingClientRect(), m = L.querySelector('.qt-moon').getBoundingClientRect(), a = L.querySelector('.qt-signart svg'); return { c: [c.left, c.top, c.right, c.bottom].map(Math.round), m: [m.left, m.top, m.right, m.bottom].map(Math.round), art: a && (a.getAttribute('data-qt') || (a.hasAttribute('data-qtfb') ? 'fallback' : '?')), vb: a && a.getAttribute('viewBox'), lblIn: L.querySelector('.qt-card').contains(L.querySelector('.qt-lbl')), digIn: L.querySelector('.qt-card').contains(L.querySelector('.qt-dig')), old: !!L.querySelector('.qt-card > .qt-ring'), w: innerWidth, h: innerHeight }; });
    ok(Sg.art === 'sign' && Sg.vb === `0 0 ${Math.round((Sg.c[2] - Sg.c[0]) / 2) * 2} ${Math.round((Sg.c[3] - Sg.c[1]) / 2) * 2}` && Sg.lblIn && Sg.digIn && !Sg.old && Sg.c[0] < Sg.w / 4 && Sg.c[1] < 40 && Sg.c[3] < Sg.h / 3, 'v2.35.2 [art] the clock is the taped sign at the top left (the label and the digits on it, drawn at its own size), no ring card ' + JSON.stringify(Sg));
    ok(Sg.m[2] > Sg.w * 0.85 && Sg.m[1] < 40, 'the moon in its ring at the top right ' + JSON.stringify(Sg.m));
    const Mn0 = await ev(QT_MOON);
    ok(Mn0.ok && Mn0.art === 'moonring' && Mn0.inView && Mn0.p < 0.05, '[art] the crayon ring round the moon (empty at the start), centred on the 44 px moon button, taps pass through it ' + JSON.stringify(Mn0));
    await shot('desk_run');

    sec('C. the hold: 3 minutes on, the stats, the game clock and potty stand still');
    const s0 = await ev(() => { const S = window.__paw.S; S.dogs.forEach((d) => { d.stats.hunger = 70; d.stats.happy = 70; d.stats.clean = 70; }); return JSON.stringify({ st: S.dogs.map((d) => d.stats), g: S.gameMin, p: S.dog.potty }); });
    await adv(3 * 60000); await ev(() => window.__paw.qt.step()); await t.sleep(3000);
    const s1 = await ev(() => { const S = window.__paw.S; return JSON.stringify({ st: S.dogs.map((d) => d.stats), g: S.gameMin, p: S.dog.potty }); });
    ok(s0 === s1, 'after 3 minutes (and 3 real seconds of the game loop) every dog\'s needs, S.gameMin and potty are unchanged');
    const ctx = await ev(() => { const A = window.PawAudio; return { asked: window.__paw.qt.place(), known: !!(A && A.PLACES && A.PLACES.includes('quiet')), ctx: A && A.contexts ? A.contexts.slice(-3).map((c) => c.place) : [] }; });
    ok(ctx.asked === 'quiet' && (!ctx.known || ctx.ctx.includes('quiet')), 'the music place is quiet in the yard (audioPlace; PawAudio.contexts once part C adds the place): ' + JSON.stringify(ctx));

    sec('C. Dim on and off; the keys: Space pauses and goes on, Esc asks');
    await t.p.click('#qtLayer .qt-dimb');
    const Dm = await ev(() => { const L = document.getElementById('qtLayer'), v = L.querySelector('.qt-veil'); return { dim: L.classList.contains('dim'), veil: !v.hidden && getComputedStyle(v).backgroundColor, btns: getComputedStyle(L.querySelector('.qt-btns')).visibility, dig: getComputedStyle(L.querySelector('.qt-dig')).color, label: v.getAttribute('aria-label') }; });
    ok(Dm.dim && /rgba\(8, 10, 22, 0\.9\)/.test(Dm.veil) && Dm.btns === 'hidden' && Dm.dig === 'rgb(140, 144, 168)' && Dm.label === 'Tap to brighten', 'Dim: the near-black veil, the buttons hidden, the digits grey: ' + JSON.stringify(Dm));
    await shot('desk_dim');
    await t.p.mouse.click(200, 600);
    ok(await t.until(() => !document.getElementById('qtLayer').classList.contains('dim'), null, 2000), 'a tap anywhere brightens it');
    await t.p.click('#qtLayer .qt-dimb'); await t.p.keyboard.press('a');
    ok(await t.until(() => !document.getElementById('qtLayer').classList.contains('dim'), null, 2000) && await ev(() => window.__paw.qt.held()), 'any key brightens it too (and does nothing else)');
    await t.p.keyboard.press('Space');
    ok(await t.until(() => !!window.__paw.qt.S().run.pz && document.querySelector('#qtLayer .qt-pause').textContent === 'Go on' && !document.querySelector('#qtLayer .qt-pz').hidden, null, 2000), 'Space pauses (Go on, "Paused")');
    await t.p.keyboard.press('Space');
    ok(await t.until(() => !window.__paw.qt.S().run.pz && document.querySelector('#qtLayer .qt-pause').textContent === 'Pause', null, 2000), 'Space goes on');
    await t.p.keyboard.press('Escape');
    ok(await t.until(() => !!document.querySelector('#modal .qt-ask .qt-keep'), null, 2000), 'Esc asks first (3 minutes have run)');
    const Q = await ev(() => ({ q: document.querySelector('.qt-ask .qt-q').textContent, b: [...document.querySelectorAll('.qt-ask .foot .btn')].map((b) => b.textContent) }));
    ok(/^Wake \S+ now\? That was 3 minutes of quiet time\.$/.test(Q.q) && Q.b.join() === 'Keep going,Wake up', 'the stop question: kind, the minutes, Keep going / Wake up: ' + JSON.stringify(Q));
    await shot('desk_stopq');
    await t.p.keyboard.press('Escape');
    ok(await t.until(() => !document.querySelector('#modal .qt-ask') && window.__paw.qt.held(), null, 2000), 'Esc on the question keeps going');
    await t.p.keyboard.press('j'); await t.p.keyboard.press('w'); await t.sleep(400);
    ok(await ev(() => window.__paw.qt.held() && document.getElementById('modal').hidden && window.__paw.mode === 'yard'), 'other shortcuts (j, w) are ignored during the run');

    sec('C. fix round 2 (computer): the digits on the sign, Tab stays on the screen, fully calm, no visitor, the way back from Dim');
    const Ik = await ev(QT_INK);
    ok(Ik && Ik.ok, 'v2.35.2: the digits\' ink on the sign\'s paper, under the label, at least 40 px: ' + JSON.stringify(Ik));
    const tabs = []; for (let i = 0; i < 5; i++) { await t.p.keyboard.press('Tab'); tabs.push(await ev(() => { const a = document.activeElement; return !!(a && a.closest && a.closest('#qtLayer')) ? a.className.split(' ').pop() : 'OUT:' + (a && (a.id || a.tagName)); })); }
    const Inert = await ev(() => ['view', 'hud', 'bar', 'dock'].filter((i) => document.getElementById(i).hasAttribute('inert')));
    ok(tabs.every((x) => !/^OUT/.test(x)) && new Set(tabs).size === 3 && Inert.length === 4, 'Tab goes round Moon, Pause and Wake up only; the scene, top bar, phone bar and dock are inert: ' + JSON.stringify([tabs, Inert]));
    const Calm = await ev(() => {
      const svg = document.querySelector('#view svg.world'), mb = document.getElementById('mailboxG'), had = mb && mb.classList.contains('mb-new'); if (mb) mb.classList.add('mb-new');
      const mbA = mb && mb.querySelector(':scope > svg') ? getComputedStyle(mb.querySelector(':scope > svg')).animationName : 'none'; if (mb && !had) mb.classList.remove('mb-new');
      const f0 = document.querySelector('#dogArt .pa-dog.pa-d-anim .pa-d-f0, #view .pa-dog.pa-d-anim .pa-d-f0'), boil = f0 ? getComputedStyle(f0).animationPlayState : 'none';
      let vg = document.getElementById('visitorG'), made = false; if (!vg && svg) { vg = document.createElementNS('http://www.w3.org/2000/svg', 'g'); vg.id = 'visitorG'; svg.appendChild(vg); made = true; }
      const vis = vg ? getComputedStyle(vg).display : 'none'; if (made) vg.remove();
      const run = document.getAnimations().filter((a) => a.playState === 'running' && /^(pa-d-b|mbWiggle)/.test(a.animationName || '')).length;
      return { mb: !!mb, mbA, boil, vis, run };
    });
    ok((!Calm.mb || Calm.mbA === 'none') && /paused|none/.test(Calm.boil) && Calm.vis === 'none' && Calm.run === 0, 'fully calm: no mailbox wiggle, the crayon line boil paused, no yard visitor on show: ' + JSON.stringify(Calm));
    await t.p.click('#qtLayer .qt-dimb'); await t.sleep(200);
    const Un = await ev(() => { const u = document.querySelector('#qtLayer .qt-undim'), d = document.querySelector('#qtLayer .qt-dig').getBoundingClientRect(), r = u.getBoundingClientRect(); return { t: u.textContent, shown: getComputedStyle(u).display !== 'none' && r.height > 0, below: r.top >= d.bottom - 2, inV: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, c: getComputedStyle(u).color, fs: parseFloat(getComputedStyle(u).fontSize) }; });
    ok(Un.t === 'Tap to brighten' && Un.shown && Un.below && Un.inV && Un.c === 'rgb(140, 144, 168)' && Un.fs >= 15, 'Dim: a small grey "Tap to brighten" line under the digits (qt.undim) ' + JSON.stringify(Un));
    await t.p.keyboard.press('a');
    ok(await t.until(() => !document.getElementById('qtLayer').classList.contains('dim') && getComputedStyle(document.querySelector('#qtLayer .qt-undim')).display === 'none', null, 2000), 'the line goes with the dim');

    sec('C. everything due at once waits: nothing opens and no toast shows during the run; they come after the end card');
    await ev(() => {
      const P = window.__paw, S = P.S; P.nw.test(true); S.newsSeen = ''; P.wb.test(true); P.wb.away(5 * 3600e3);
      P.a2.test(true); P.a2.force(true); P.a2.timing(0, 0); if (P.st) P.st.test(true);
      P.fw.test(true); S.bond.level = 5; S.bond.pts = 1100; P.fw.bond(2000);
      window.__qtSeen = { modal: 0, toast: 0, said: 0 };
      window.__qtMail = []; if (window.PawAudio) window.PawAudio.sfx = (k) => { if (k === 'mail') window.__qtMail.push({ held: P.qt.held(), t: Date.now() }); }; // mailSfx plays through PawAudio.sfx when it is there
      P.mailPush({ id: 'qt_test_letter', title: 'A letter during quiet time', text: 'Hello.' });
      window.__qtWatch = setInterval(() => { if (!document.getElementById('modal').hidden) window.__qtSeen.modal++; if ([...document.querySelectorAll('#toasts .toast')].some((e) => !e.classList.contains('tq') && e.isConnected)) window.__qtSeen.toast++; /* a live toast at all (the layer is hidden during the run, so its display is no test) */ if (!document.getElementById('bubble').hidden && getComputedStyle(document.getElementById('bubble')).display !== 'none') window.__qtSeen.said++; }, 100);
      P.toast('A test toast during quiet time'); if (P.st) P.st.letters(true); try { if (P.yv) P.yv.gift('qtvis', P.rh.jst(), 'coins'); } catch (e) { /* no visitor gift today */ }
    });
    await t.sleep(6500);
    const W1 = await ev(() => ({ seen: Object.assign({}, window.__qtSeen), q: window.__paw.S.qt.run && 1, held: window.__paw.qt.held(), queued: document.querySelectorAll('#toasts .toast.tq').length }));
    await ev(() => clearInterval(window.__qtWatch));
    ok(W1.held && W1.seen.modal === 0 && W1.seen.toast === 0 && W1.seen.said === 0 && W1.queued >= 1, 'for 6.5 s with What\'s new, the welcome page, the home screen tip, a Bond level, a story letter and toasts due: no sheet, no toast, no bubble (' + W1.queued + ' toasts wait) ' + JSON.stringify(W1.seen));
    await ev(() => window.__paw.qt.end()); ok(await endCard(), 'the end card comes first');
    await closeEnd().catch(() => {});
    const after = await t.until(() => !document.getElementById('modal').hidden && !document.querySelector('.qt-endpop'), null, 12000);
    const what = await ev(() => (document.querySelector('#modal .panel') || {}).className || '');
    ok(after, 'after the end card the waiting sheets come in: ' + what);
    const ML = await t.until(() => (window.__qtMail || []).length > 0, null, 15000).then(() => ev(() => window.__qtMail.slice()));
    ok(Array.isArray(ML) && ML.length >= 1 && ML.every((x) => !x.held), 'the mail chime waited with its toast: none during the run, after it with the letter\'s note ' + JSON.stringify(ML));
    await ev(() => { const P = window.__paw; P.nw.test(false); P.wb.test(false); P.a2.test(false); P.a2.force(false); P.fw.test(false); if (P.st) P.st.test(false); });
    for (let i = 0; i < 8 && !(await ev(() => document.getElementById('modal').hidden)); i++) { await ev(() => { const b = document.querySelector('#modal #luOk, #modal #nwOk, #modal .foot .btn.yes, #modal .x'); if (b) b.click(); }); await t.sleep(500); }
  }
  await t.ctx.close();

  sec('C. inside: the run in the house, the dog on its bed, the indoor calm music; a toast already on screen waits; a Kind shop delivery waits');
  await fresh();
  {
    await t.home('house'); await t.sleep(600);
    await ev(() => { window.__qtPre = window.__paw.toast('A toast just before quiet time'); });
    ok(await ev(() => !!window.__qtPre && window.__qtPre.isConnected && !window.__qtPre.classList.contains('tq')), 'a toast is on screen before the run');
    ok(await startRun(15, 'house') && await ev(() => window.__paw.S.place === 'house' && window.__paw.S.sleeping), 'a run inside: the dog naps in the house');
    ok(await ev(() => window.__qtPre.isConnected && window.__qtPre.classList.contains('tq') && ![...document.querySelectorAll('#toasts .toast')].some((e) => !e.classList.contains('tq'))), 'the toast on screen is parked when the run starts (toastPark): no live toast during the run');
    const K = await ev(() => { const P = window.__paw; const r = P.ks.delivered({ items: ['tokyo'], got: [null], granted: ['qt_test_grant'] }); return { r, hidden: document.getElementById('modal').hidden, later: P.ks.later(), held: P.qt.held() }; });
    ok(K.r === true && K.hidden && K.held && K.later && K.later.items.join() === 'tokyo', 'a Kind shop delivery during the run: no Delivered! card over it, the card waits ' + JSON.stringify(K));
    const ctx = await ev(() => { const A = window.PawAudio; return A && A.contexts ? A.contexts.slice(-3).map((c) => c.place) : null; });
    ok(await ev(() => window.__paw.qt.place()) === 'journal', 'inside the run asks for the journal place');
    if (ctx) ok(ctx.includes('journal'), 'the music place inside is journal (calm, indoor): ' + ctx.join(', '));
    await shot('desk_run_house');
    await ev(() => window.__paw.qt.end()); await endCard();
    ok(await ev(() => window.__qtPre.isConnected && !window.__qtPre.classList.contains('tq')), 'the parked toast comes back after the run (with the end card)');
    ok(await ev(() => !document.querySelector('#modal .ks-got')), 'the Delivered! card does not take the end card\'s place');
    await closeEnd();
    ok(await t.until(() => !!document.querySelector('#modal .ks-got') && !window.__paw.ks.later(), null, 6000), 'after the end card the Delivered! card shows');
    await ev(() => { const b = document.querySelector('#modal #ksGotOk'); if (b) b.click(); }); await t.modalGone(); await t.sleep(2500);
    ok(await ev(() => document.getElementById('modal').hidden && !window.__paw.ks.later()), 'once');
  }

  sec('C. the screen lock: one request at a time; a lock that arrives after the run is let go');
  {
    await ev(() => {
      window.__qtWL = { calls: 0, locks: [] };
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: () => { window.__qtWL.calls++; const l = { released: false, release() { this.released = true; return Promise.resolve(); }, addEventListener() {} }; window.__qtWL.locks.push(l); return new Promise((r) => setTimeout(() => r(l), 400)); } } });
      window.__paw.qt.lock(true); // a refusal earlier in this page (no lock in the test browser) hid the switch for the load: start clean
    });
    await t.home('yard'); await clock0(); await startRun(15, 'yard');
    await ev(() => { window.__paw.qt.pause(); window.__paw.qt.go(); document.dispatchEvent(new Event('visibilitychange')); });
    await t.sleep(700);
    const W1 = await ev(() => ({ calls: window.__qtWL.calls, lock: window.__paw.qt.lock(), rel: window.__qtWL.locks.map((l) => l.released) }));
    ok(W1.calls === 1 && W1.lock.lock && !W1.lock.pend && W1.rel.join() === 'false', 'pause, go on and a visibility change while the first request waits: still one request, one lock kept ' + JSON.stringify(W1));
    await ev(() => window.__paw.qt.end()); await endCard();
    ok(await ev(() => !window.__paw.qt.lock().lock && window.__qtWL.locks.every((l) => l.released)), 'the end lets the lock go');
    await closeEnd(); await clock0(); await startRun(15, 'yard');
    await ev(() => window.__paw.qt.end()); await endCard(); await t.sleep(700); // the end comes before the lock arrives
    const W2 = await ev(() => ({ calls: window.__qtWL.calls, lock: window.__paw.qt.lock(), rel: window.__qtWL.locks.map((l) => l.released) }));
    ok(W2.calls === 2 && !W2.lock.lock && !W2.lock.pend && W2.rel.every(Boolean), 'a lock that arrives after the run ended is let go at once (the screen can sleep) ' + JSON.stringify(W2));
    await closeEnd(); await ev(() => { delete navigator.wakeLock; });
  }

  /* ---------------- D ---------------- */
  sec('D. the clock: pause 5 minutes, paused an hour, a clock turned back, a hidden tab');
  {
    await t.home('yard'); await clock0(); await startRun(25);
    await adv(5 * 60000); await ev(() => window.__paw.qt.step()); await ev(() => window.__paw.qt.pause());
    const l0 = await ev(() => window.__paw.qt.left()); await adv(5 * 60000); await ev(() => window.__paw.qt.step());
    const l1 = await ev(() => window.__paw.qt.left());
    ok(l0 === l1 && Math.abs(l0 - 20 * 60000) < 3000, 'paused for 5 minutes: no time passes (' + l0 + ', ' + l1 + ')');
    await adv(61 * 60000); await ev(() => window.__paw.qt.step());
    ok(await endCard(), 'paused an hour: the run ends by itself, kindly');
    const L = await ev(() => window.__paw.qt.last());
    ok(L.why === 'pause' && L.done === 5, 'with the minutes done (5): ' + JSON.stringify(L));
    await closeEnd(); await clock0();
    await startRun(25); await adv(-10 * 60000); await ev(() => window.__paw.qt.step());
    ok(await ev(() => window.__paw.qt.left() === 25 * 60000 && document.querySelector('#qtLayer .qt-dig').textContent === '25:00'), 'the device clock turned back before the start: the full length shows');
    const b0 = await ev(() => window.__paw.S.bond.pts); await ev(() => window.__paw.qt.end()); await endCard();
    ok((await ev(() => window.__paw.qt.last())).done === 0 && (await ev(() => window.__paw.S.bond.pts)) === b0, 'and stopping then gives nothing extra');
    await closeEnd(); await clock0();
    await startRun(25);
    await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await adv(10 * 60000); await t.sleep(300);
    await ev(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    await t.sleep(400);
    const dg = await ev(() => document.querySelector('#qtLayer .qt-dig').textContent);
    ok(/^1[45]:\d\d$/.test(dg), 'hidden for 10 minutes: the digits read the right time on the way back: ' + dg);
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd(); await clock0();
  }

  sec('D. the forward-only Japan day: a later day already given (no Bond, the minutes count); a day change in the run (the gift goes to the end\'s day)');
  {
    await ev(() => { const q = window.__paw.qt.S(); q.day = '2099-01-01'; q.b = 0; });
    const m0 = await ev(() => window.__paw.qt.S().min); const L = await fullRun(15);
    ok(L.give === 0 && (await ev(() => window.__paw.qt.S().min)) === m0 + 15 && (await ev(() => window.__paw.qt.S().day)) === '2099-01-01', 'jstISO() < S.qt.day: no Bond, the 15 minutes count, the day stays: ' + JSON.stringify(L));
    ok(L.full && await ev(() => /Today's quiet-time Bond is all given\. The minutes and dreams still count\./.test(document.querySelector('.qt-endpop .qt-full').textContent)), 'and the end card says so kindly with the existing "all given" line (no new text)');
    await closeEnd();
    await ev(() => { const q = window.__paw.qt.S(); q.day = '2000-01-01'; q.b = 10; });
    const L2 = await fullRun(15);
    ok(L2.give === 3 && (await ev(() => window.__paw.qt.S().day === window.__paw.rh.jst() && window.__paw.qt.S().b === 3)), 'a new Japan day by the end: the gift counts for the end\'s day: ' + JSON.stringify(L2));
    await closeEnd();
    // a run over 00:00 JST: the daily bonuses' day (S.daily) is still yesterday's when the run ends
    await clock0(); await startRun(15);
    const d0 = await ev(() => { const S = window.__paw.S; S.daily.day = '2000-01-01'; return window.__paw.qt.days(); });
    await adv(15 * 60000 + 500); await ev(() => window.__paw.qt.step()); await endCard();
    ok(await t.until(() => window.__paw.qt.days() > 0 && window.__paw.S.daily.day === window.__paw.rh.jst() && [...document.querySelectorAll('#toasts .toast')].some((e) => /A new day in town!/.test(e.textContent)), null, 5000) && (await ev(() => window.__paw.qt.days())) === d0 + 1, 'a run over 00:00 JST: after the end the tick brings the new day, its "A new day in town!" toast and day:new { real: true } once');
    await closeEnd();
  }

  sec('D. reload with 10 minutes left: the run comes back, the needs held (applyAway); ended while closed: the end card and the gifts once');
  {
    const json = await ev(() => {
      const S = JSON.parse(localStorage.getItem('pawhaven_proto_v1')), now = Date.now();
      S.qt.run = { id: now - 15 * 60000, len: 25, end: now + 10 * 60000, at: 'yard', pz: 0, left: 0, dr: [], nap: 1, mk: 0 }; S.qt.day = ''; S.qt.b = 0;
      S.sleeping = true; S.place = 'yard'; S.lastReal = now - 14 * 60000; S.dogs.forEach((d) => { d.stats.hunger = 70; d.stats.happy = 70; d.stats.clean = 70; }); return JSON.stringify(S);
    });
    const g0 = JSON.parse(json).gameMin;
    await t.ctx.close(); await t.mk({ prefs: PREFS, storage: { pawhaven_proto_v1: json } }); await t.p.goto(URL); await t.p.waitForSelector('#tContinue'); await t.p.click('#tContinue'); await t.untilMode('yard'); t.p.on('pageerror', (e) => errs.push(e.message)); await hook();
    ok(await t.until(() => window.__paw.qt.held(), null, 4000), 'after the reload the run is back on screen');
    const R = await ev(() => ({ left: window.__paw.qt.left(), dig: document.querySelector('#qtLayer .qt-dig').textContent, st: window.__paw.S.dog.stats, g: window.__paw.S.gameMin, now: Date.now() }));
    // the time the reload itself took (measured here, the page clocks of both pages run together) comes off the 10 minutes: a busy machine reads 09:57
    const end = JSON.parse(json).qt.run.end, want = end - R.now, dm = /^(\d\d):(\d\d)$/.exec(R.dig), digS = dm ? +dm[1] * 60 + +dm[2] : -1;
    ok(Math.abs(R.left - want) <= 1500 && Math.abs(digS - want / 1000) <= 2 && want > 9 * 60000, `10:00 left less the ${((10 * 60000 - want) / 1000).toFixed(1)} s the reload took (+-2 s): ${R.dig}`);
    ok(R.st.hunger === 70 && R.st.happy === 70 && R.st.clean === 70 && R.g - g0 < 2, 'the 14 minutes away were inside the run: no drop, no game time ' + JSON.stringify([R.st.hunger, R.st.happy, R.st.clean, R.g - g0]));
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
    const json2 = await ev(() => {
      const S = JSON.parse(localStorage.getItem('pawhaven_proto_v1')), now = Date.now();
      S.qt.run = { id: now - 30 * 60000, len: 25, end: now - 5 * 60000, at: 'yard', pz: 0, left: 0, dr: [], nap: 1, mk: 0 }; S.qt.day = ''; S.qt.b = 0; S.sleeping = true; S.lastReal = now - 28 * 60000; window.__id = S.qt.run.id; return JSON.stringify(S);
    });
    const id = JSON.parse(json2).qt.run.id, min0 = JSON.parse(json2).qt.min;
    await t.ctx.close(); await t.mk({ prefs: PREFS, storage: { pawhaven_proto_v1: json2 } }); await t.p.goto(URL); await t.p.waitForSelector('#tContinue'); await t.p.click('#tContinue'); await t.untilMode('yard'); t.p.on('pageerror', (e) => errs.push(e.message)); await hook();
    ok(await t.until(() => !!document.querySelector('#modal .qt-endpop'), null, 6000), 'ended while closed: the end card on the next load');
    const E = await ev(() => ({ last: window.__paw.qt.last(), q: window.__paw.qt.S(), sl: window.__paw.S.sleeping }));
    ok(E.last.why === 'late' && E.last.done === 25 && E.last.give === 5 && E.q.last === id && E.q.min === min0 + 25 && !E.q.run && !E.sl, 'the gifts once: 25 minutes, 5 Bond, S.qt.last = run.id, the dog awake ' + JSON.stringify(E.last));
    await closeEnd();
    await t.reloadKeepingSave(); await t.p.waitForSelector('#tContinue'); await t.p.click('#tContinue'); await t.untilMode('yard'); await hook(); await t.sleep(2000);
    ok(await ev(() => !document.querySelector('#modal .qt-endpop') && window.__paw.qt.S().min) === min0 + 25, 'the next load: no card again, the minutes the same');
  }
  await t.ctx.close();

  /* ---------------- E ---------------- */
  sec('E. the gift: 15 / 25 / 50 minutes = 3 / 5 / 10 raw Bond (meter +9 / 15 / 30 on a plain dog), no coins, Energy 100, the minutes');
  await fresh({ packCare: true });
  {
    const plain = await ev(() => window.__paw.S.dog.key !== 'mutt'), mul = plain ? 1 : 1.1;
    for (const [len, raw] of [[15, 3], [25, 5], [50, 10]]) {
      await newDay(); await wishAll('pet'); // V235.md 0.2: quiet time pays no coins; a nap wish pays its own coins as itself (the row after this loop)
      const s0 = await ev(() => { const S = window.__paw.S; S.dog.stats.energy = 30; return { pts: S.bond.pts, coins: S.coins, q: JSON.parse(JSON.stringify(S.qt)), acts: window.__paw.qt.acts().length }; });
      const L = await fullRun(len); await t.sleep(300);
      const s1 = await ev(() => { const S = window.__paw.S; return { pts: S.bond.pts, coins: S.coins, q: S.qt, e: S.dog.stats.energy, acts: window.__paw.qt.acts() }; });
      const want = Math.max(1, Math.round(raw * 3 * mul));
      ok(L.give === raw && s1.pts - s0.pts === want, `${len} minutes: ${raw} raw Bond, the meter +${s1.pts - s0.pts} (want ${want})`);
      ok(s1.coins === s0.coins && s1.e >= 99.5 && s1.q.min === s0.q.min + len && s1.q.n === s0.q.n + 1 && Object.values(s1.q.mo).reduce((a, b) => a + b, 0) === Object.values(s0.q.mo).reduce((a, b) => a + b, 0) + len, `${len} minutes: no coins, Energy 100, S.qt.min / mo / n grow ` + JSON.stringify({ c: [s0.coins, s1.coins], e: s1.e, min: [s0.q.min, s1.q.min], n: [s0.q.n, s1.q.n], mo: s1.q.mo }));
      ok(s1.acts.length === s0.acts + 1 && s1.acts[s1.acts.length - 1].quiet === 1 && s1.acts[s1.acts.length - 1].ids.length >= 1, `${len} minutes: the nap counted once (trackAct nap, quiet: 1)`);
      await closeEnd();
    }
    sec('E. a nap wish: the quiet gift stays 10 raw a Japan day; the wish adds its own normal reward (as Care > Nap does), once');
    {
      await newDay(); await wishAll('nap');
      const w0 = await ev(() => { const S = window.__paw.S; S.dd.wish.coins = 0; return { pts: S.bond.pts, coins: S.coins }; });
      const L = await fullRun(50); await t.sleep(2200); // the wish's reward lands 1.2 s after the nap act
      const w1 = await ev(() => { const S = window.__paw.S; return { pts: S.bond.pts, coins: S.coins, b: window.__paw.qt.S().b, done: !!window.__paw.dd.wish().done, wc: S.dd.wish.coins }; });
      const gift = Math.max(1, Math.round(10 * 3 * mul)), wish = Math.max(1, Math.round(2 * 3 * mul)); // the wish: addBond(2) when its action gave no Bond of its own (a plain nap gives none)
      ok(L.give === 10 && w1.b === 10 && w1.done && w1.pts - w0.pts === gift + wish, `the quiet gift 10 raw (meter +${gift}) and the nap wish its own +${wish}, not the gift again: +${w1.pts - w0.pts} ` + JSON.stringify(w1));
      ok(w1.coins - w0.coins === w1.wc && w1.wc === await ev(() => window.__paw.dd.coin), 'the only coins are the wish\'s own (its usual DD_COIN inside the day\'s wish cap); quiet time itself adds none: ' + JSON.stringify([w0.coins, w1.coins, w1.wc]));
      await closeEnd();
    }

    sec('E. a nap already on: quiet time at the same place counts no second nap');
    {
      await newDay(); await wishAll('pet');
      await ev(() => { window.__paw.S.dog.stats.energy = 30; window.__paw.yv.care(); }); await t.until(() => !!document.querySelector('#dock [data-care="sleep"]'), null, 3000);
      await ev(() => document.querySelector('#dock [data-care="sleep"]').click()); await t.until(() => window.__paw.S.sleeping, null, 3000);
      const a0 = await ev(() => window.__paw.qt.acts().length), n0 = await ev(() => window.__paw.qt.S().n);
      await clock0(); await startRun(15, 'yard');
      ok(await ev(() => window.__paw.qt.S().run.nap === 0), 'the run knows the dog was already napping (run.nap 0)');
      await adv(15 * 60000 + 500); await ev(() => window.__paw.qt.step()); await endCard();
      const N = await ev(() => ({ acts: window.__paw.qt.acts().length, n: window.__paw.qt.S().n, last: window.__paw.qt.last() }));
      ok(N.acts === a0 && !N.last.act && N.last.give === 3 && N.n === n0 + 1, 'no second nap act for the same sleep (the Bond gift and the minutes as usual) ' + JSON.stringify(N));
      await closeEnd();
    }

    sec('E. "Another quiet time" right after a Bond level: the Bond card shows first, then the run starts');
    {
      await newDay(); await wishAll('pet');
      await ev(() => { const S = window.__paw.S; S.bond.level = 5; S.bond.pts = 995; });
      await fullRun(15);
      ok(await ev(() => window.__paw.S.bond.level) === 6, 'the run lifted Bond to 6 (the card waits behind the end card)');
      await t.p.click('#modal .qt-endpop .qt-again');
      const seen = { lu: 0 };
      for (let i = 0; i < 40 && !(await ev(() => window.__paw.qt.held())); i++) {
        const m = await ev(() => { const p = document.querySelector('#modal:not([hidden]) .panel'); if (!p) return ''; const lu = !!p.querySelector('#luOk'); const b = p.querySelector('#luOk, #lvOk, .foot .btn.yes, .x'); if (b) b.click(); return lu ? 'lu' : p.className; });
        if (m === 'lu') seen.lu++;
        await t.sleep(300);
      }
      ok(seen.lu === 1 && await ev(() => window.__paw.qt.held() && window.__paw.qt.S().run.len === 15 && !window.__paw.qt.again()), 'the Bond 6 card came first, and after it closed the next 15-minute run started by itself ' + JSON.stringify(seen));
      await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd(); await clock0();
    }

    await newDay(); await wishAll('pet');
    const a = await fullRun(50); await closeEnd(); const b = await fullRun(50);
    ok(a.give === 10 && b.give === 0 && b.full && await ev(() => /Today's quiet-time Bond is all given\. The minutes and dreams still count\./.test(document.querySelector('.qt-endpop').textContent)), 'two 50-minute runs in a day: 10, then 0 with the kind "all given" line');
    await closeEnd();
    await newDay(); await clock0(); await startRun(25); await adv(12 * 60000 + 2000); await ev(() => window.__paw.qt.stop());
    await t.until(() => !!document.querySelector('#modal .qt-ask .qt-wake'), null, 2000); await t.p.click('#modal .qt-ask .qt-wake'); await endCard();
    const c = await ev(() => window.__paw.qt.last());
    ok(c.done === 12 && c.give === 2 && c.why === 'stop', 'stopped at 12 minutes: 2 raw Bond, the minutes count: ' + JSON.stringify(c));
    ok(await ev(() => /12 minutes together\./.test(document.querySelector('.qt-endpop').textContent) && [...document.querySelectorAll('.qt-endpop .foot .btn')].map((b) => b.textContent).join() === 'Short break (5 min),Another quiet time,Done'), 'the end card: the minutes together, Short break / Another quiet time / Done');
    await shot('desk_end');
    await closeEnd();
    await newDay(); const n0 = await ev(() => window.__paw.qt.acts().length), q0 = await ev(() => window.__paw.qt.S().n);
    await clock0(); await startRun(15); await adv(4 * 60000 + 2000); await ev(() => window.__paw.qt.step()); await ev(() => window.__paw.qt.stop()); await t.until(() => !!document.querySelector('#modal .qt-ask .qt-wake'), null, 2000); await t.p.click('#modal .qt-ask .qt-wake'); await endCard();
    const d = await ev(() => window.__paw.qt.last());
    ok(d.give === 0 && !d.nap && (await ev(() => window.__paw.qt.acts().length)) === n0 && (await ev(() => window.__paw.qt.S().n)) === q0, 'under 5 minutes: no Bond and no nap: ' + JSON.stringify(d));
    await closeEnd(); await clock0();
    await startRun(25); await adv(20000); await ev(() => window.__paw.qt.stop());
    ok(await t.until(() => !window.__paw.qt.held() && !!document.querySelector('#modal .qt-endpop'), null, 3000), 'under a minute Wake up ends at once (no question)');
    await closeEnd();

    sec('E. the short break: a chip for 5 minutes, then one card at a calm moment');
    await fullRun(15); await t.p.click('#modal .qt-endpop .qt-brkb'); await t.modalGone();
    ok(await t.until(() => /^Break [45]:\d\d$/.test((document.getElementById('qtBrk') || {}).textContent || ''), null, 3000), 'the chip: "Break 4:59"');
    await shot('desk_break');
    await ev(() => window.__paw.qt.breakEnd());
    ok(await t.until(() => !!document.querySelector('#modal .qt-brkpop') && !document.getElementById('qtBrk'), null, 6000), 'then one card');
    ok(await ev(() => /Break over\. Another quiet time\?/.test(document.querySelector('.qt-brkpop').textContent) && [...document.querySelectorAll('.qt-brkpop .foot .btn')].map((b) => b.textContent).join() === 'Not now,Start 15 min'), 'Break over. Another quiet time? [Not now] [Start 15 min]');
    await shot('desk_breakcard');
    await t.p.click('#modal .qt-brkpop .qt-again');
    ok(await t.until(() => window.__paw.qt.held() && window.__paw.qt.S().run.len === 15, null, 4000), 'Start goes straight into the same run');
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd(); await clock0();
  }

  /* ---------------- F ---------------- */
  sec('F. dreams: bubbles at 4 / 12 / 20 / 30 / 40 minutes, the first of a run new, at most 2 new a Japan day');
  {
    await ev(() => { const q = window.__paw.qt.S(); q.dr = []; q.nd = 0; q.ndDay = ''; });
    await startRun(50);
    const marks = [];
    for (const m of [3, 4, 11, 12, 20, 30, 40]) {
      await ev((m) => { const Q = window.__paw.qt; Q.now(m * 60000 + 1500); }, m); await t.sleep(150);
      marks.push([m, await ev(() => window.__paw.qt.S().run.dr.length), await ev(() => document.querySelectorAll('#qtLayer .qt-bub').length)]);
      if (m === 4) await shot('desk_bubble');
    }
    ok(JSON.stringify(marks.map((x) => x[1])) === '[0,1,1,2,3,4,5]' && marks.slice(1).every((x) => x[2] === 1), 'a bubble at each mark (one on screen): ' + JSON.stringify(marks));
    const F1 = await ev(() => ({ run: window.__paw.qt.S().run.dr, book: window.__paw.qt.S().dr, nd: window.__paw.qt.S().nd, bub: document.querySelector('#qtLayer .qt-bub').dataset.dream }));
    ok(F1.book.includes(F1.run[0]) && F1.nd === 1 && F1.book.length === 1 + 0 && F1.run.slice(1).every((x) => F1.book.includes(x)), 'the first bubble is a new dream; the others come from the book: ' + JSON.stringify(F1));
    await ev(() => window.__paw.qt.end()); await endCard();
    ok(await ev(() => /Dream: /.test(document.querySelector('.qt-endpop .qt-dline').textContent)), 'the end card names the last dream');
    await closeEnd(); await clock0();
    for (let i = 0; i < 2; i++) { await startRun(15); await ev(() => window.__paw.qt.now(4 * 60000 + 1500)); await t.sleep(150); await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd(); await clock0(); }
    const F2 = await ev(() => ({ book: window.__paw.qt.S().dr.length, nd: window.__paw.qt.S().nd }));
    ok(F2.book === 2 && F2.nd === 2, 'three runs in a Japan day: only 2 new dreams: ' + JSON.stringify(F2));

    sec('F. the Dream book, the diary line, a new month');
    await ev(() => window.__paw.qt.book()); await t.p.waitForSelector('#modal .qt-dreams .qt-book');
    const B = await ev(() => ({ tiles: document.querySelectorAll('.qt-dreams .qt-tile').length, got: document.querySelectorAll('.qt-dreams .qt-tile.got').length, unk: [...document.querySelectorAll('.qt-dreams .qt-tile:not(.got) .qt-tline')].every((x) => x.textContent === 'Not dreamt yet'), n: document.querySelector('.qt-bookn').textContent, text: document.querySelectorAll('.qt-dreams svg text').length }));
    ok(B.tiles === 12 && B.got === 2 && B.unk && B.n === 'Dream book: 2 of 12' && B.text === 0, 'the book: 12 tiles, 2 dreamt, the rest "Not dreamt yet", no <text> in a drawing: ' + JSON.stringify(B));
    await shot('desk_book');
    await t.closeX(); await t.modalGone();
    const DY = await ev(() => { const S = window.__paw.S, p = S.dd && S.dd.today; return p ? { qt: p.qt, qd: p.qd, line: window.__paw.qt.line(p) } : null; });
    ok(DY && DY.qt > 0 && /minutes of quiet time with you\./.test(DY.line), 'the diary: today\'s page counts the minutes and the last dream: ' + JSON.stringify(DY));
    await ev(() => { const q = window.__paw.qt.S(); q.mo = { '2000-01': 50 }; q.min = 75; });
    await ev(() => window.__paw.qt.open()); await t.p.waitForSelector('#modal .qt-mins');
    ok(await ev(() => document.querySelector('.qt-mins').textContent === 'A new month of quiet time · All together: 1 h 15 min'), 'a new month: "A new month of quiet time", the total kept (1 h 15 min)');
    await t.closeX(); await t.modalGone();

    sec('F. all 12 dreams: the Dream Jar once ([art])');
    const J = await ev(() => { const P = window.__paw, q = P.qt.S(); q.dr = P.qt.DREAMS.slice(); q.jar = ''; const has = !!(window.PawArt && typeof PawArt.prop === 'function' && /<svg/.test(PawArt.prop('qtjar', {}) || '') && !/>\?</.test(PawArt.prop('qtjar', {}) || '')); const a = P.qt.jar(), b = P.qt.jar(); const dec = P.S.decor && P.S.decor['Dream Jar'], box = dec && Array.isArray(dec.at) ? P.ho.drawBox('Dream Jar') : null, keep = P.ho.keep('house', 'Dream Jar'), hit = (u, v) => u[0] < v[0] + v[2] && v[0] < u[0] + u[2] && u[1] < v[1] + v[3] && v[1] < u[1] + u[3]; return { has, a, b, jar: q.jar, dec, box, on: box ? keep.filter((k) => hit(box, k)) : null, row: P.home.specs['Dream Jar'].at }; });
    if (J.has) {
      ok(J.a && !J.b && !!J.jar && J.dec && J.dec.out && Array.isArray(J.dec.at), '[art] the full book gives the Dream Jar once, placed in the house: ' + JSON.stringify(J.dec));
      ok(J.box && !J.on.length && J.dec.at[1] === J.row[1] && Math.abs(J.dec.at[0] - J.row[0]) <= 120, '[art] its first place: on the floor line of its row spot (beside the Moon Lamp; the row spot itself is the dog\'s bed), clear of the bed and every kept box, not at the back left over the bookshelf: ' + JSON.stringify({ at: J.dec.at, row: J.row, on: J.on }));
    }
    else ok(!J.a && !J.jar && !J.dec, 'world Q is not in yet: the Dream Jar waits (S.qt.jar stays empty)');
  }

  /* ---------------- G ---------------- */
  sec("G. What's new: 2.35.2 (minor) first in the list, Quiet time leads the sheet for a player new to it, opened once; one who saw 2.35 gets the 2.35.2 page once");
  {
    await ev(() => { const P = window.__paw; P.nw.test(true); P.S.newsSeen = ''; });
    const L = await ev(() => { const P = window.__paw, l = P.nw.list(); return { l: l.slice(0, 3), t: P.nw.title('2.35'), t2: P.nw.title('2.35.2'), lines: P.nw.lines() }; });
    ok(L.l[0] === '2.35.2' && L.l[1] === '2.35' && L.t === 'Quiet time' && L.t2 === 'Snug quiet time' && L.lines === 4, 'the list: 2.35.2 (minor) then NEWS_V235; a save that has seen nothing is led by Quiet time (4 lines) ' + JSON.stringify(L));
    ok(await t.until(() => !!document.querySelector('#modal .nw-pop') && /Quiet time/.test(document.querySelector('#modal .nw-pop').textContent), null, 9000), 'the sheet opens by itself with Quiet time');
    const N = await ev(() => ({ lead: (document.querySelector('#modal .nw-page.big') || {}).textContent || '', li: [...document.querySelectorAll('#modal .nw-page.big .nw-tx')].map((x) => x.textContent), ic: [...document.querySelectorAll('#modal .nw-page.big .nw-ic')].every((x) => /<svg/.test(x.innerHTML)) }));
    ok(N.li.length === 4 && /15, 25 or 50 minutes/.test(N.li[0]) && N.ic && !/Snug quiet time/.test(N.lead), 'Quiet time leads (a minor entry never leads the automatic sheet): four lines, each with its picture: ' + N.li.join(' | '));
    await shot('desk_news');
    await t.p.click('#modal #nwOk'); await t.modalGone(); await t.sleep(4500);
    ok(await ev(() => document.getElementById('modal').hidden && window.__paw.S.newsSeen === '2.35.2'), 'opened once: everything up to 2.35.2 counts as seen');
    await ev(() => { window.__paw.S.newsSeen = '2.35'; });
    ok(await t.until(() => !!document.querySelector('#modal .nw-pop') && /Snug quiet time/.test(document.querySelector('#modal .nw-pop').textContent), null, 9000), 'a player who saw 2.35 gets the 2.35.2 page by itself');
    const N2 = await ev(() => [...document.querySelectorAll('#modal .nw-page.big .nw-tx')].map((x) => x.textContent));
    ok(N2.length === 3 && /snug group/.test(N2[0]), 'its three lines: ' + N2.join(' | '));
    await t.p.click('#modal #nwOk'); await t.modalGone(); await t.sleep(4500);
    ok(await ev(() => document.getElementById('modal').hidden && window.__paw.S.newsSeen === '2.35.2'), 'and only once');
    await ev(() => window.__paw.nw.test(false));
  }
  await t.ctx.close();

  /* ---------------- P ---------------- */
  sec('P. phone (iPhone 15 at 360 x 640): every screen fits, 44 px taps, the digits in view');
  await fresh({ device: 'iPhone 15' });
  {
    const fit = (sel) => ev((sel) => {
      const vw = innerWidth, vh = innerHeight, root = document.querySelector(sel); if (!root) return { none: sel };
      const btns = [...root.querySelectorAll('button, .tog')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden').map((b) => [b, b.getBoundingClientRect()]).filter(([, r]) => r.width && r.height);
      const small = btns.filter(([b, r]) => Math.round(r.height) < 44 || Math.round(r.width) < 44).map(([b, r]) => (b.textContent || b.className).trim().slice(0, 18) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
      const off = btns.filter(([, r]) => r.left < -1 || r.right > vw + 1 || r.top < -1 || r.bottom > vh + 1).map(([b]) => (b.textContent || b.className).trim().slice(0, 18));
      const top = btns.filter(([b, r]) => { const e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !(e && (e === b || b.contains(e))); }).map(([b]) => (b.textContent || b.className).trim().slice(0, 18));
      const body = root.querySelector('.panel-body'), scroll = body ? body.scrollHeight > body.clientHeight + 2 : false;
      return { small, off, top, scroll, side: document.documentElement.scrollWidth <= vw + 1 };
    }, sel);
    const good = (F) => !F.none && !F.small.length && !F.off.length && !F.top.length && F.side;
    ok(await ev(() => document.documentElement.getAttribute('data-layout') === 'phone'), 'the phone layout');
    await ev(() => window.__paw.qt.open()); await t.p.waitForSelector('#modal .qt-pop #qtGo'); await t.sleep(600);
    let F = await fit('#modal .panel');
    ok(good(F) && !F.scroll, 'the start sheet: in view without scrolling, every tap 44 px ' + JSON.stringify(F));
    await shot('phone_sheet');
    await t.p.click('#modal #qtGo'); await t.until(() => window.__paw.qt.held(), null, 4000); await t.sleep(1300);
    F = await fit('#qtLayer');
    const Dg = await ev(() => { const d = document.querySelector('#qtLayer .qt-dig').getBoundingClientRect(), c = document.querySelector('#qtLayer .qt-card').getBoundingClientRect(), b = document.querySelector('#qtLayer .qt-btns').getBoundingClientRect(), h = document.querySelector('#qtLayer .qt-hint'); const hr = h ? h.getBoundingClientRect() : null; return { d: [d.left, d.top, d.right, d.bottom].map(Math.round), fs: parseFloat(getComputedStyle(document.querySelector('#qtLayer .qt-dig')).fontSize), inCard: d.left >= c.left && d.right <= c.right, apart: c.bottom <= b.top && (!hr || (hr.top >= c.bottom - 1 && hr.bottom <= b.top)), hint: h ? h.textContent : '', w: innerWidth, h: innerHeight }; });
    ok(good(F), 'the running screen: its buttons 44 px, on top, in view ' + JSON.stringify(F));
    ok(Dg.d[0] >= 0 && Dg.d[2] <= Dg.w && Dg.d[1] >= 0 && Dg.d[3] <= Dg.h && Dg.inCard && Dg.fs >= 40 && Dg.apart, 'the digits fully in view on the sign (' + Dg.fs + ' px), nothing overlaps the buttons ' + JSON.stringify(Dg));
    ok(Dg.hint === 'You can lock the screen. The music plays on.' || Dg.hint === 'The music stops when the screen locks. The clock keeps going.', 'phones: the screen-lock hint under the sign (v2.35.2: the one-line note where the music plays on, quiet_audio J) ' + Dg.hint);
    const Ip = await ev(QT_INK); ok(Ip && Ip.ok && Ip.fs <= 46, 'phones: the digits\' ink on the sign\'s paper, 40 to 46 px: ' + JSON.stringify(Ip));
    const Mp = await ev(QT_MOON); ok(Mp && Mp.ok && Mp.inView, 'phones: the ring round the moon in view, the button 44 px in its middle ' + JSON.stringify(Mp));
    const Hn = await ev(() => { const h = document.querySelector('#qtLayer .qt-hint'), c = document.querySelector('#qtLayer .qt-card').getBoundingClientRect(); if (!h) return null; const r = h.getBoundingClientRect(), cs = getComputedStyle(h), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3; return { lines: Math.round(r.height / lh), bg: cs.backgroundColor, fs: parseFloat(cs.fontSize), under: r.top >= c.bottom - 1 && r.top - c.bottom <= 16, left: Math.abs(r.left - c.left) <= 12 }; });
    ok(Hn && Hn.lines === 1 && Hn.fs >= 15 && /rgba\(0, 0, 0, 0\)|transparent/.test(Hn.bg) && Hn.under && Hn.left, 'v2.35.2: the note is one quiet line right under the sign (no card behind it) ' + JSON.stringify(Hn));
    await shot('phone_run');
    await adv(5 * 60000); await ev(() => window.__paw.qt.step()); await t.sleep(400);
    const Mp1 = await ev(QT_MOON); ok(Mp1.ok && Mp.p < 0.05 && Mp1.p > Mp.p && Math.abs(Mp1.p - 0.2) < 0.02, 'the ring fills with the run: p ' + Mp.p + ' at the start, ' + Mp1.p + ' after 5 of 25 minutes ' + JSON.stringify(Mp1));
    ok(await ev(() => { const b = document.querySelector('#qtLayer .qt-bub'); if (!b) return false; const r = b.getBoundingClientRect(), c = document.querySelector('#qtLayer .qt-card').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= c.bottom - 1; }), 'the dream bubble is on screen, under the clock');
    await shot('phone_bubble');
    await t.p.click('#qtLayer .qt-dimb'); await shot('phone_dim');
    ok(await ev(() => { const u = document.querySelector('#qtLayer .qt-undim'), r = u.getBoundingClientRect(); return u.textContent === 'Tap to brighten' && r.height > 0 && r.left >= 0 && r.right <= innerWidth; }), 'phones: Dim shows "Tap to brighten" under the digits');
    ok(await ev(() => { const v = document.querySelector('#qtLayer .qt-veil').getBoundingClientRect(); return v.width >= innerWidth - 1 && v.height >= innerHeight - 1; }), 'Dim covers the whole screen');
    await t.p.click('#qtLayer .qt-veil');
    await t.p.click('#qtLayer .qt-stop'); await t.p.waitForSelector('#modal .qt-ask'); await t.sleep(600);
    F = await fit('#modal .panel'); ok(good(F), 'the stop question fits, 44 px ' + JSON.stringify(F));
    ok(await ev(() => { const rules = []; for (const sh of document.styleSheets) { let cr; try { cr = sh.cssRules; } catch (e) { continue; } for (const r of cr) if (r.selectorText && /#stage\.qt-on #modal \.panel/.test(r.selectorText) && /safe-area-inset-bottom/.test(r.style.paddingBottom)) rules.push(r.selectorText); } const p = document.querySelector('#modal .panel'); return rules.length > 0 && rules.some((x) => x.split(',').some((y) => p.matches(y.trim()))); }), 'the stop question keeps clear of the home indicator (the bottom safe-area padding of #stage.qt-on sheets)'); await shot('phone_stopq');
    await t.p.click('#modal .qt-wake'); await endCard(); await t.sleep(600);
    F = await fit('#modal .panel'); ok(good(F), 'the end card fits, 44 px ' + JSON.stringify(F));
    const Col = await ev(() => [...document.querySelectorAll('#modal .qt-endpop .foot .btn')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width), Math.round(r.top)]; }));
    const Ea = await ev(QT_ENDART); ok(Ea.ok, 'phones: the end card\'s dream and small ring side by side, not overlapping ' + JSON.stringify(Ea));
    ok(Col.length === 3 && Col.every((c) => c[0] === Col[0][0] && c[1] === Col[0][1]) && Col[0][2] < Col[1][2] && Col[1][2] < Col[2][2], 'phones: the end card\'s three buttons in one column, the same width ' + JSON.stringify(Col)); await shot('phone_end');
    await t.p.click('#modal .qt-brkb'); await t.modalGone(); await t.sleep(1200);
    ok(await ev(() => { const c = document.getElementById('qtBrk'); if (!c) return false; const r = c.getBoundingClientRect(), hits = [...document.querySelectorAll('#view > :not(svg)')].filter((e) => e.getClientRects().length && e.id !== 'placeBtns').map((e) => e.getBoundingClientRect()).filter((b) => b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top); return r.left >= 0 && r.right <= innerWidth && !hits.length; }), 'the break chip sits clear of the place pill and the chips');
    await shot('phone_break');
    await ev(() => window.__paw.qt.breakEnd()); await t.until(() => !!document.querySelector('#modal .qt-brkpop'), null, 6000); await t.sleep(600);
    F = await fit('#modal .panel'); ok(good(F), 'the break card fits, 44 px ' + JSON.stringify(F)); await shot('phone_breakcard');
    await t.p.click('#modal .qt-later'); await t.modalGone();
    await ev(() => window.__paw.qt.book()); await t.p.waitForSelector('#modal .qt-dreams'); await t.sleep(300);
    const Bk = await ev(() => { const t0 = [...document.querySelectorAll('.qt-dreams .qt-tile')].map((x) => x.getBoundingClientRect()); const rows = new Set(t0.map((r) => Math.round(r.top))); return { rows: rows.size, inside: t0.every((r) => r.left >= 0 && r.right <= innerWidth), fs: Math.min(...[...document.querySelectorAll('.qt-dreams .qt-tline')].map((e) => parseFloat(getComputedStyle(e).fontSize))) }; });
    ok(Bk.rows === 4 && Bk.inside && Bk.fs >= 15, 'the Dream book: 3 a row (4 rows), inside the screen, text 15 px ' + JSON.stringify(Bk));
    await shot('phone_book');
    await t.closeX(); await t.modalGone();
  }

  /* ---------------- R ---------------- */
  sec('R. a phone turned sideways during a run (640 x 360, touch): no upright card, the clock left, the buttons and the dog right; the stop question and the end card usable; after, the card again');
  await fresh({ device: 'iPhone 15' });
  {
    const lock = () => ev(() => ({ lock: document.documentElement.hasAttribute('data-pslock'), layout: document.documentElement.getAttribute('data-layout') }));
    await clock0(); ok(await startRun(50), 'a 50-minute run (upright)');
    await t.p.setViewportSize({ width: 640, height: 360 }); await t.sleep(900);
    let Lk = await lock(); ok(!Lk.lock && Lk.layout === 'phone', 'turned sideways during the run: no "Turn your phone upright" card, the phone layout ' + JSON.stringify(Lk));
    await adv(4 * 60000 + 1500); await ev(() => window.__paw.qt.step()); await t.sleep(700);
    let Pt = await ev(QT_PARTS);
    ok(Pt && Pt.inView && Pt.taps && Pt.apart && !Pt.hint && Pt.card[2] <= Math.min(...Pt.btns.map((b) => b[0])) && Pt.card[0] < Pt.vw / 2, 'sideways: the clock on the left, both buttons on the right in view (44 px), no hint ' + JSON.stringify(Pt));
    ok(!!Pt.bub && Pt.bubClear, 'sideways: the dream bubble on screen, clear of the clock, the buttons and the top line ' + JSON.stringify(Pt.bub));
    const Is = await ev(QT_INK); ok(Is && Is.ok, 'sideways: the digits on the sign, at least 40 px ' + JSON.stringify(Is));
    await shot('side_run');
    await adv(60000); await ev(() => window.__paw.qt.stop()); await t.until(() => !!document.querySelector('#modal .qt-ask'), null, 3000); await t.sleep(500);
    const Sq = await ev(() => [...document.querySelectorAll('#modal .qt-ask .foot .btn')].map((b) => { const r = b.getBoundingClientRect(); const e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return r.bottom <= innerHeight && r.height >= 44 && !!e && (e === b || b.contains(e)); }));
    Lk = await lock(); ok(Sq.length === 2 && Sq.every(Boolean) && !Lk.lock, 'sideways: the stop question\'s buttons in view and on top ' + JSON.stringify(Sq));
    await shot('side_stopq');
    await t.p.click('#modal .qt-wake'); await endCard(); await t.sleep(1600);
    const Ec = await ev(() => [...document.querySelectorAll('#modal .qt-endpop .foot .btn')].map((b) => { const r = b.getBoundingClientRect(); const e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return r.top >= 0 && r.bottom <= innerHeight && !!e && (e === b || b.contains(e)); }));
    const Es = await ev(QT_ENDART); ok(Es.ok, 'sideways: the end card\'s dream and ring apart ' + JSON.stringify(Es));
    Lk = await lock(); ok(Ec.length === 3 && Ec.every(Boolean) && !Lk.lock, 'sideways: the end card usable (its buttons in view, no upright card over it) ' + JSON.stringify([Ec, Lk]));
    await shot('side_end');
    await ev(() => document.querySelector('#modal .qt-endpop .qt-ok').click());
    ok(await t.until(() => document.documentElement.hasAttribute('data-pslock'), null, 3000), 'the run left, still sideways: the "Turn your phone upright" card is back');
    await t.p.setViewportSize({ width: 360, height: 640 }); await t.sleep(700);
    ok(!(await lock()).lock, 'upright again: no card');
    await t.lu();
  }

  sec('R. a short screen with a mouse (640 x 360, the 1280 x 720 game at 200 %): every button in view, no hint, the bubble kept clear; after the run the scene is live again');
  await fresh({});
  {
    await t.p.setViewportSize({ width: 640, height: 360 }); await t.sleep(900);
    await clock0(); ok(await startRun(25), 'a 25-minute run at 640 x 360');
    await t.sleep(900); await adv(4 * 60000 + 1500); await ev(() => window.__paw.qt.step()); await t.sleep(700);
    const Pt = await ev(QT_PARTS);
    ok(Pt && Pt.inView && Pt.taps && Pt.apart && !Pt.hint, 'every part in view, the buttons 44 px and apart from the clock, no hint ' + JSON.stringify(Pt));
    ok(!!Pt.bub && Pt.bubClear, 'the dream bubble on screen and clear of the clock, the buttons and the top line ' + JSON.stringify(Pt.bub));
    const Im = await ev(QT_INK); ok(Im && Im.ok, 'the digits on the sign, at least 40 px ' + JSON.stringify(Im));
    await shot('short_run');
    await t.p.setViewportSize({ width: 1280, height: 720 }); await t.sleep(700);
    await ev(() => window.__paw.qt.end()); await endCard(); await t.sleep(400);
    const Ed = await ev(QT_ENDART); ok(Ed.ok, 'the computer\'s end card: the dream and the small ring side by side, not overlapping ' + JSON.stringify(Ed));
    await shot('desk_end');
    await closeEnd(); await t.sleep(600);
    const After = await ev(() => ({ inert: ['view', 'hud', 'bar', 'dock'].filter((i) => document.getElementById(i).hasAttribute('inert')), boil: (() => { const f0 = document.querySelector('#view .pa-dog.pa-d-anim .pa-d-f0'); return f0 ? getComputedStyle(f0).animationPlayState : 'none'; })() }));
    ok(!After.inert.length && /running|none/.test(After.boil), 'after the run: nothing inert, the crayon line boil runs again ' + JSON.stringify(After));
    const Dw = await ev(() => window.__paw.qt.DREAMS.filter((id) => /<title|aria-label=/.test(window.__paw.qt.art(id))));
    ok(!Dw.length, 'no dream drawing carries an English <title> or aria-label: ' + JSON.stringify(Dw));
  }

  /* ---------------- N ---------------- */
  // the owner, 9 Dec 2026: "can the dogs sleep together". On the v2.15 ground as players have it (map215, ground), the dogs awake before the run
  // v2.35.2 review (findings 5, 6, 12): also puppies with big breeds, three big breeds inside, 390 x 844, dawn, dusk and night, and each weather
  // (the dogs wet in the rain); the pack: 'key' or 'key:months' (3 months: a puppy)
  const NCASES = [[360, 640, 'yard', 2], [360, 640, 'yard', 3], [360, 640, 'yard', 4], [1280, 720, 'yard', 2], [1280, 720, 'yard', 3], [1280, 720, 'yard', 4], [360, 640, 'house', 4], [1280, 720, 'house', 4]]
    .map(([w, h, where, n]) => [w, h, where, ['dane', 'pug', 'golden'].slice(0, n - 1), 'day', 'cloudy'])
    .concat([[390, 844, 'yard', ['pug:3', 'mastiff', 'chihuahua:3'], 'night', 'rain'], [360, 640, 'house', ['mastiff', 'dane', 'afghan'], 'day', 'sunny'], [390, 844, 'house', ['golden', 'dane', 'pug:3'], 'dusk', 'snow'],
      [390, 844, 'yard', ['dane', 'beagle:3', 'afghan'], 'dawn', 'sunny'], [1280, 720, 'yard', ['mastiff', 'dane', 'chihuahua:3'], 'night', 'snow'], [1280, 720, 'house', ['mastiff', 'pug:3'], 'day', 'rain']]);
  for (const [w, h, where, keys, time, weather] of NCASES) {
    const n = keys.length + 1;
    sec(`N. the pack naps together: ${n} dogs (${keys.join(', ')}) ${where === 'house' ? 'inside' : 'in the yard'} at ${w} x ${h}, ${time}, ${weather}: all asleep in view, clear of the clock and the buttons, no face covered, none behind a prop, no dog sound; their places back after`);
    await t.newGame(Object.assign({ prefs: PREFS, map215: true, ground: true, time, weather }, w < 800 ? { device: 'iPhone 15' } : {}), { bond: { level: 10, pts: 6000 }, coins: 500 });
    t.p.on('pageerror', (e) => errs.push(e.message)); await hook();
    if (w < 800) { await t.p.setViewportSize({ width: w, height: h }); await t.sleep(500); }
    await ev(([keys, where]) => {
      const P = window.__paw, S = P.S; S.glowUntil = -1; S.pupUntil = -1; keys.forEach((k, i) => { const [key, mo] = k.split(':'); P.addDog({ key, sex: i % 2 ? 'female' : 'male', months: +(mo || 30) }, 'Pk' + key); });
      S.dogs.forEach((d) => { d.stats = { hunger: 80, happy: 80, energy: 60, clean: 90 }; d.sleeping = false; }); S.place = where; P.go('yard');
    }, [keys, where]);
    await t.sleep(1500); await t.lu(); await t.calm();
    const before = await ev(() => { const P = window.__paw, S = P.S; return S.dogs.filter((d) => d.id !== S.activeId).map((d) => { const i = P.rm.info(d.id); return [d.id, Math.round(i.x), Math.round(i.y)]; }); });
    await clock0(); ok(await startRun(15, where), `a 15-minute run ${where === 'house' ? 'inside' : 'in the yard'} with ${n} dogs`);
    await t.sleep(1800);
    const G = await ev(QT_PACK);
    ok(G.asleep && G.dogs === n, `every dog naps (${G.dogs} of ${n}), the pack in the group ${JSON.stringify(G.grp)}`);
    ok(G.inView, 'every dog drawn wholly on screen ' + JSON.stringify(G.boxes));
    ok(G.clear, 'no dog under the sign, the note, the moon ring or the buttons ' + JSON.stringify(G.hits));
    ok(G.faces && G.most, 'no dog over another dog\'s face or most of its body ' + JSON.stringify(G.pairs));
    ok(G.near, 'one snug group: every pack dog lies within ' + G.reach + ' px of another dog ' + JSON.stringify(G.gaps));
    ok(G.props, 'no pack dog behind a prop: at most a quarter of it under the dog house, a bush, the mailbox or the bed\'s front ' + JSON.stringify(G.cover));
    await shot(`pack_${where}_${n}_${w}_${time}_${weather}`);
    const snd = await ev(async () => {
      const P = window.__paw, A = window.PawAudio, n0 = window.__barkLog.length; let calls = 0; const was = A && A.bark;
      if (A) A.bark = function () { calls++; return was && was.apply(this, arguments); };
      P.voice.reset(); for (let i = 0; i < 8; i++) P.voice.tick(); P.S.dogs.forEach((d) => { P.voice.bark(d.id, 'alert', { player: true }); P.voice.bark(d.id, 'snore', { player: true }); }); P.voice.ambient();
      await new Promise((r) => setTimeout(r, 2500)); if (A) A.bark = was;
      return { calls, log: window.__barkLog.length - n0, pose: [...document.querySelectorAll('#pack .packdog')].map((g) => P.rm.info(g.dataset.dog).walk) };
    });
    ok(snd.calls === 0 && snd.log === 0 && !snd.pose.some(Boolean), 'quiet: no bark, snore or other dog sound starts during the run, and nobody walks ' + JSON.stringify(snd));
    // each dog's place is read on the first frame it is let go and has arrived (not pinned, not walking back; a watcher started before Wake up): once awake a dog is free to wander off, so a
    // reading taken after the end card has closed measured the machine's speed, not where the dog was put back (13 Dec 2026)
    await ev((b) => { const P = window.__paw, seen = (window.__qtBack = {}), t0 = performance.now(); const tick = () => { for (const [id] of b) { if (seen[id]) continue; const i = P.rm.info(id); if (i && !i.fix && !i.walk) seen[id] = [i.x, i.y]; } if (Object.keys(seen).length < b.length && performance.now() - t0 < 20000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, before);
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd(); await t.sleep(900);
    const after = await ev((b) => { const P = window.__paw, S = P.S, seen = window.__qtBack || {}; return { awake: S.dogs.every((d) => !d.sleeping), grp: P.qt.grp(), back: b.map(([id, x, y]) => { const i = P.rm.info(id), q = seen[id] || [i.x, i.y]; return [id, Math.round(q[0]), Math.round(q[1]), !i.fix, Math.hypot(q[0] - x, q[1] - y) < 3]; }) }; }, before);
    ok(after.awake && !after.grp && after.back.every((r) => r[3] && r[4]), 'after Wake up: everyone awake, each pack dog back on its own place ' + JSON.stringify({ before, after }));
    await t.ctx.close();
  }

  // every dog's pose as drawn (the leader's #dogArt, the pack's art) and the run's group, for the cases below
  const poses = () => ev(() => { const P = window.__paw, S = P.S, pz = (el) => { const c = el && el.querySelector('svg.pa-dog'); const m = c && /pa-pose-(\w+)/.exec(c.getAttribute('class')); return m ? m[1] : null; }; return { lead: pz(document.getElementById('dogArt')), pack: [...document.querySelectorAll('#pack .packdog')].map((g) => pz(g)), sleeping: S.sleeping, packSl: S.dogs.filter((d) => d.id !== S.activeId).map((d) => d.sleeping), grp: P.qt.grp() && Object.keys(P.qt.grp().at).length }; });
  const wsnap = (sel) => ev((sel) => { const svg = document.querySelector('#view > svg.world'), M = svg.getScreenCTM().inverse(); return [...document.querySelectorAll(sel)].map((e) => { const r = e.getBoundingClientRect(), a = new DOMPoint(r.left, r.top).matrixTransform(M), c = new DOMPoint(r.right, r.bottom).matrixTransform(M), cs = getComputedStyle(e), h = e.innerHTML; let k = 0; for (let i = 0; i < h.length; i += 7) k = (k * 31 + h.charCodeAt(i)) | 0; const pc = e.querySelector('svg.pa-dog'), pm = pc && /pa-pose-(\w+)/.exec(pc.getAttribute('class')); return { id: e.dataset.slg || e.dataset.slt || e.id, b: [a.x, a.y, c.x, c.y].map(Math.round), shown: !!r.width && cs.display !== 'none' && cs.visibility !== 'hidden', pose: pm ? pm[1] : null, art: k }; }); }, sel);

  sec('N. guests during a run (390 x 844, the yard): two sleepover guests and a yard visitor; the pack lies clear of the guests and their tags, no guest is moved, hidden or put to sleep (their name tags rest with the chips); the visitor (off the screen while the run is on, V235.md 3) is back on its spot after');
  {
    await t.newGame({ prefs: Object.assign({ yvTest: true }, PREFS), map215: true, ground: true, device: 'iPhone 15' }, { bond: { level: 10, pts: 6000 }, coins: 500 });
    t.p.on('pageerror', (e) => errs.push(e.message)); await hook(); await t.p.setViewportSize({ width: 390, height: 844 }); await t.sleep(500);
    const drawn = await ev(() => {
      const P = window.__paw, S = P.S; S.glowUntil = -1; S.pupUntil = -1; ['dane', 'pug:3'].forEach((k, i) => { const [key, mo] = k.split(':'); P.addDog({ key, sex: i % 2 ? 'female' : 'male', months: +(mo || 30) }, 'Pk' + key); });
      S.dogs.forEach((d) => { d.stats = { hunger: 80, happy: 80, energy: 60, clean: 90 }; d.sleeping = false; }); S.place = 'yard'; P.go('yard');
      S.visitors.seen = Date.now() - 30 * 3600e3; P.yv.back();
      const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); S.hp.gu = [0, 1].map((i) => ({ id: 501 + i, fid: 'happycloverxxxxxxxxxxx', f: [1, 6 + i], dog: { b: 2 + i, c: null, o: -1, a: 'adult', s: 'm', sp: 0, n: 2 }, day, pet: 0, pl: 0, t: Date.now() }));
      return 1;
    });
    await t.sleep(1200); await ev(() => { window.__paw.yv.draw(); return window.__paw.hp.sl.draw(); }); await t.sleep(1500); await t.lu(); await t.calm();
    const GS = '#hpGuests .hp-guest', TS = '#hpTags .sl-tag';
    const G0 = await wsnap(GS), T0 = await wsnap(TS), V0 = await wsnap('#visitorG.yv'), at0 = await ev(() => window.__paw.yv.at());
    ok(drawn && G0.length === 2 && G0.every((g) => g.shown) && T0.length === 2 && V0.length === 1 && V0[0].shown, 'two guests, their tags and a yard visitor are in the yard ' + JSON.stringify({ G0: G0.map((g) => g.b), T0: T0.map((g) => g.b), V0: V0.map((v) => v.b) }));
    await clock0(); ok(await startRun(15, 'yard'), 'a run in the yard with guests');
    await t.sleep(1800);
    const G = await ev(QT_PACK), G1 = await wsnap(GS), V1 = await wsnap('#visitorG.yv');
    // two guests take much of a 390 px yard: a dog may lie a little apart when no spot nearer is free of them, the dog house and the flowers (logged)
    ok(G.asleep && G.inView && G.clear && G.faces && G.most && G.props, 'the pack naps together as always ' + JSON.stringify({ grp: G.grp, gaps: G.gaps, cover: G.cover }));
    console.log('  note: with two guests, the gaps between the dogs: ' + JSON.stringify(G.gaps));
    ok(G.guests && G.nGuests >= 2, 'no pack dog lies over a guest or its tag ' + JSON.stringify(G.onGuest));
    // the same guests on the same spots, none asleep that was awake (a guest's own pose may change: petted, it rests happy)
    const same = (A, B, pose) => A.length === B.length && A.every((g, i) => B[i] && g.id === B[i].id && (!pose || B[i].pose !== 'sleep' || g.pose === 'sleep') && g.b.every((v, j) => Math.abs(v - B[i].b[j]) <= 2));
    ok(same(G0, G1, true) && G1.every((g) => g.shown), 'during the run the guests are where they were, on show and awake ' + JSON.stringify({ before: G0, now: G1 }));
    ok(V1.length === 1 && !V1[0].shown, 'the yard visitor waits off the screen during the run (V235.md 3, 65_quiet.css) ' + JSON.stringify(V1));
    await shot('pack_guests_390');
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd(); await t.sleep(1200);
    const G2 = await wsnap(GS), T2 = await wsnap(TS), V2 = await wsnap('#visitorG.yv'), at2 = await ev(() => window.__paw.yv.at()), P2 = await poses();
    ok(same(G0, G2, true) && G2.every((g) => g.shown), 'after the run the guests are where they were, on show and awake ' + JSON.stringify({ before: G0, now: G2 }));
    ok(same(T0, T2) && T2.every((g, i) => g.shown === T0[i].shown), 'after the run their name tags are back where they were, as they were ' + JSON.stringify({ before: T0, now: T2 }));
    ok(V0.length === 1 && V2.length === 1 && V2[0].shown && JSON.stringify(at0) === JSON.stringify(at2) && V2[0].b.every((v, j) => Math.abs(v - V0[0].b[j]) <= 2), 'the yard visitor is back on its spot ' + JSON.stringify({ at0, at2, V0, V2 }));
    ok(!P2.sleeping && P2.packSl.every((x) => !x) && P2.lead !== 'sleep' && !P2.grp, 'everyone awake after ' + JSON.stringify(P2));
    await t.ctx.close();
  }

  sec('N. a dog busy when the run starts (eating, just out of the bath, home from a walk): the run starts kindly, every dog asleep in the group and stays asleep; all awake and free after');
  for (const kind of ['eat', 'bath', 'walk']) {
    await t.newGame({ prefs: PREFS, map215: true, ground: true }, { bond: { level: 10, pts: 6000 }, coins: 500 });
    t.p.on('pageerror', (e) => errs.push(e.message)); await hook();
    await ev(() => {
      const P = window.__paw, S = P.S; S.glowUntil = -1; S.pupUntil = -1; ['pug', 'golden'].forEach((k, i) => P.addDog({ key: k, sex: i % 2 ? 'female' : 'male', months: 30 }, 'Pk' + k));
      S.dogs.forEach((d) => { d.stats = { hunger: 80, happy: 80, energy: 60, clean: 90 }; d.sleeping = false; }); S.place = 'yard'; P.go('yard');
    });
    await t.sleep(1500); await t.lu(); await t.calm(); await clock0();
    let busy = '';
    if (kind === 'eat') { busy = await ev(() => { const P = window.__paw; P.S.stats.hunger = 30; P.feed('Basic Kibble'); return 'fed: ' + P.S.stats.hunger; }); await t.sleep(250); }
    // a run cannot start in the bath (no top bar, no phone bar, no Care tray there): the bath left and a run started at once, the pack still walking out
    if (kind === 'bath') { await ev(() => { window.__paw.S.dogs.forEach((d) => { d.stats.clean = 20; }); window.__paw.go('bath'); }); busy = (await t.until(() => window.__paw.mode === 'bath', null, 6000)) ? 'out of the bath' : 'no bath'; await t.sleep(1500); await ev(() => window.__paw.go('yard')); await t.until(() => window.__paw.mode === 'yard', null, 6000); }
    if (kind === 'walk') { await t.startWalk(true); await t.sleep(1500); await t.quitWalk(true); busy = await ev(() => window.__paw.mode + ', walking in: ' + window.__paw.S.dogs.filter((d) => d.id !== window.__paw.S.activeId).map((d) => !!window.__paw.rm.info(d.id).walk).join()); }
    await ev(() => window.__paw.qt.start(15, 'yard'));
    ok(await t.until(() => window.__paw.qt.held(), null, 15000), `${kind} (${busy}): the run starts`);
    await t.sleep(4500); // a meal's last step (a happy hop back from the bowl, 03_yard.js feed) ends about 3 s in; the dog lies down again (qtSettle)
    const G = await ev(QT_PACK), P1 = await poses();
    ok(G.asleep && G.inView && G.clear && G.faces && G.most && G.near && G.props, `${kind}: every dog naps in the group, in view and clear ` + JSON.stringify({ asleep: G.asleep, inView: G.inView, clear: G.clear, faces: G.faces, most: G.most, near: G.near, props: G.props, grp: G.grp, gaps: G.gaps, hits: G.hits, pairs: G.pairs, cover: G.cover }));
    await t.sleep(3000); const P2 = await poses();
    ok([P1, P2].every((p) => p.sleeping && p.lead === 'sleep' && p.pack.every((x) => x === 'sleep') && p.packSl.every(Boolean)), `${kind}: drawn asleep and still asleep 3 s later (nothing left over from before wakes a dog) ` + JSON.stringify([P1, P2]));
    await shot(`pack_busy_${kind}`);
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd(); await t.sleep(1500);
    const A = await ev(() => { const P = window.__paw, S = P.S; return { mode: P.mode, place: S.place, sleeping: S.sleeping, pack: S.dogs.filter((d) => d.id !== S.activeId).map((d) => [d.sleeping, !!P.rm.info(d.id).fix]), grp: P.qt.grp(), modal: document.getElementById('modal').hidden }; });
    ok(A.mode === 'yard' && A.place === 'yard' && !A.sleeping && A.pack.every((x) => !x[0] && !x[1]) && !A.grp, `${kind}: after Wake up everyone is awake and free in the yard ` + JSON.stringify(A));
    const fed = await t.retryUntil(() => ev(() => { const P = window.__paw; P.S.stats.hunger = 30; P.feed('Basic Kibble'); }), () => window.__paw.S.stats.hunger > 31, null, { tries: 4, each: 4000 });
    ok(fed, `${kind}: the dog can eat again after the run`);
    await t.ctx.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
}, { timeout: 900000 });
