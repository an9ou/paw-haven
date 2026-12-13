// v2.36 "Draw your own" (V236.md 11): an 8 x 8 crayon drawing, worn on the Doodle Bandana, flown on the Doodle Flag, passed on as a code.
//   W  the words and the sources (plain node): no banned word in any dw.* / nw.v236.* string of any language; no coins, no route, no <text> in the
//      feature's files; dwClean runs at the top of migrate()
//   A  save: defaults on an old save (nothing else changes, S.v 1), dwClean on junk, freshState, the cloud path
//   B  the code: 5,000 seeded drawings in every mode round trip, the lengths, one drawing one code, one-character changes, dwNorm, the kind lines
//   C  drawing: crayon tap and a fast drag, fill, mirror, each stamp at an edge, 20 undos, keys, Done, close without Done, a full sketchbook, Start over
//   D  wearing: the letter's blanks, the Neck tab, Put on per dog (two dogs, two pages), the render key, the plain bandana, the flag's page, no coins
//   E  privacy (the Friends cloud mock): the yard snapshot, a Dog Card, a walk guest, a sleepover, the friend's view, the Have a code box
//   F  the share picture: feed and story sizes, the card and the code (gone with Show the code off), the share text, no request, S.dw.sh
//   G  the link and the first day: #draw= read once, waits through adoption and the tour, Gerald's letter on the 2nd day once, after What's new
//   H  What's new: the 2.36 entry first, shown once, its button; off without prefs.dwTest (the older suites see nothing)
//   S  the Sketchbook sticker page (V236.md 19): the gate, the page last in the book, each sticker by its act, the chip, an old save at load once
//   P  phone (iPhone 15 at 360 x 640): the Sketchbook, the page menu, the drawing screen, the code sheet, Try on, the share sheet
// Rows that look at the art (the bandana on the dog, the flag, the item cards) hold with the part A stand-ins and with the art part's drawings.
// DW_SHOTS=<dir> writes screenshots there (never into the repo).
const { run, URL } = require('./test_lib'); const path = require('path'); const fs = require('fs');
const { mockInit } = require('./fr_mock');
const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.DW_SHOTS || null;
const PREFS = { dwTest: true };
const BAD = /\berror|invalid|wrong|\bfail|delete|\bonly\b/i; // V236.md 0.1
const BANNED = /\bbreed(s|ing|er)?\b|\bstud\b|\bsell(s|ing|er)?\b|\bsold\b|\bnintendo\b|\bpok[eé]mon\b|\banimal crossing\b/i; // V236.md 0.6: words, both edges (so the Spanish "Sello" is a stamp); the {...} arguments are taken out first
// an ICU argument's name and type ({breed}, {breed, select, ...}, {n, plural, ...}) are not words: taken out, the texts inside a plural or select stay
const ARGS = (v) => String(v).replace(/\{\s*[A-Za-z_]\w*\s*(?:,\s*(?:plural|select|selectordinal|number|date|time)\s*,?)?/g, '{');
const HEART = ['55555555', '52255225', '52222225', '52222225', '55222255', '55522555', '55555555', '55555555'].join('');

function wordsNode() {
  const out = { fails: [], n: 0 }, rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const I = path.join(ROOT, 'game/i18n');
  fs.readdirSync(I).filter((f) => /\.json$/.test(f)).forEach((f) => {
    let J = {}; try { J = JSON.parse(fs.readFileSync(path.join(I, f), 'utf8')); } catch (e) { out.fails.push(f + ' does not parse'); return; }
    Object.keys(J).forEach((k) => {
      if (!/^dw\.|^nw\.v236\.|^data\.[a-z_]+\.doodle_(bandana|flag)\./.test(k)) return; out.n++;
      const v = ARGS(J[k]);
      if (f === 'en.json' && BAD.test(v)) out.fails.push(f + ' ' + k + ': ' + v.slice(0, 60));
      if (BANNED.test(v)) out.fails.push(f + ' ' + k + ' (banned word): ' + v.slice(0, 60));
    });
  });
  const src = rd('game/src/63_draw.js'), css = rd('game/css/66_draw.css');
  out.coins = /addCoins|coinFly|juiceFly|\.coins\b/.test(src);
  out.route = /clApi|frApi|dcApi|fetch\(|XMLHttpRequest|sendBeacon/.test(src);
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  out.text = /<text\b/.test(code.replace(/function dwShareParts[\s\S]*?\n}\n/, '').replace(/function dwTypeLine[\s\S]*?\n}\n/, '')); // the icons and drawings hold no <text> (only the share picture's card writes the code)
  out.names = /nintendo|pok[eé]mon|animal crossing|mojang|minecraft|sanrio/i.test(src + css + rd('docs/design/draw-your-own.md') + rd('V236.md'));
  const core = rd('game/src/00_core.js'), m = core.indexOf('function migrate(s)'), body = core.slice(m, core.indexOf('\n}\n', m));
  const iClean = body.indexOf('dwClean(s)'), iNums = body.indexOf('saveNumsSafe(s)'), iLink = body.indexOf('linkDogs(s)'), iInv = body.indexOf('if (!s.inv) return s;');
  out.order = iClean > iNums && iClean < iLink && iClean < iInv && body.indexOf('v236Fields(s)') > body.indexOf('v235Fields(s)');
  out.fresh = /v236Fields\(st\)/.test(core.slice(core.indexOf('function freshState'), core.indexOf('let S = null')));
  out.cloud = /migrate\(/.test(rd('game/src/22b_cloud.js'));
  out.free = !/'dw\./.test(core.slice(core.indexOf('const SAVE_FREE'), core.indexOf('const SAVE_END')));
  return out;
}

run('v236_draw', async (t) => {
  const { ok, sec, ev } = t; const errs = [];
  const shot = async (name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await t.sleep(400); await t.p.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const hook = () => t.until(() => !!(window.__paw && window.__paw.dw && window.__paw.sh), null, 8000);
  const fresh = async (o, patch) => {
    if (t.ctx) { try { await t.ctx.close(); } catch (e) { /* closed */ } }
    await t.newGame(Object.assign({ prefs: PREFS }, o || {}), Object.assign({ bond: { level: 7, pts: 1450 }, coins: 1000 }, patch || {}));
    t.p.on('pageerror', (e) => errs.push(e.message)); await hook();
    await ev(() => { const S = window.__paw.S; S.glowUntil = -1; S.pupUntil = -1; });
  };
  const closeAll = () => ev(() => { for (let i = 0; i < 4 && !document.getElementById('modal').hidden; i++) { const x = document.querySelector('#modal .panel .x'); if (x) x.click(); else break; } });
  const coins0 = async () => ev(() => window.__paw.S.coins);

  if (process.env.DW_ONLY !== 'P') { // DW_ONLY=P: the phone part only (a quick look)
  if (process.env.DW_ONLY !== 'S') { // DW_ONLY=S: the sticker page only
  sec('W. the words and the sources');
  const W = wordsNode();
  ok(W.n >= 70 && !W.fails.length, `no dw.* / nw.v236.* string says error, invalid, wrong, fail, delete or only, or a banned word (${W.n} strings)` + (W.fails.length ? ': ' + W.fails.slice(0, 4).join(' | ') : ''));
  ok(!W.coins && !W.route, 'no addCoins, coinFly or coins in 63_draw.js; no request of its own (no fetch, no Worker route)');
  ok(!W.text && !W.names, 'no <text> in the icons and drawings, and no name of another game or company');
  ok(W.order && W.fresh && W.cloud, 'dwClean runs at the top of migrate() (after the security round, before linkDogs), v236Fields after v235Fields and in freshState, and the cloud save goes through migrate()');
  ok(W.free, 'no new SAVE_FREE path (S.dw holds no free text)');
  // code review 2: tools/promo.sh never makes a gift code the game would open as a drawing (DRY_RUN: nothing is sent)
  const cp = require('child_process'), py = (() => { try { cp.execFileSync('python3', ['-c', '1'], { stdio: 'ignore' }); return true; } catch (e) { return false; } })();
  if (py) {
    const cli = (...a) => { try { cp.execFileSync('bash', [path.join(ROOT, 'tools', 'promo.sh'), ...a], { cwd: ROOT, env: Object.assign({}, process.env, { DRY_RUN: '1' }), stdio: ['ignore', 'pipe', 'pipe'] }); return 0; } catch (e) { return e.status; } };
    const heart = '23RWSJMRZ4A', long42 = '0H686VHBFCR0NWRF2ATFW3MKXS686VHBFCR0NWRFR7';
    const R = { refused: ['DRAW-' + heart, heart, 'draw ' + heart, 'DRAW-DAY', 'Draw_Gift', '2SK4', long42].map((c) => cli('create', c, '--coins', '10')), fine: ['DRAWDAY', 'DRAW2027', 'drawing-gift', 'DOGGO-IG', '0SRV'].map((c) => cli('create', c, '--coins', '10')), batch: [cli('batch', 'DRAW', '3', '--coins', '10'), cli('batch', 'GIFT', '40', '--coins', '10')] };
    ok(R.refused.every((x) => x === 2) && R.fine.every((x) => x === 0) && R.batch[0] === 2 && R.batch[1] === 0, 'tools/promo.sh refuses a gift code that reads as a drawing or starts with DRAW and a dash, space or underscore (and the batch PREFIX DRAW); DRAWDAY, DRAW2027 and the like are fine: ' + JSON.stringify(R));
  } else ok(true, 'tools/promo.sh: no python3 here, the drawing-code guard is not run');

  sec('A. save');
  await fresh();
  const c0 = await coins0();
  const A0 = await ev(() => { const P = window.__paw, d = P.S.dw; return { d: JSON.parse(JSON.stringify(d)), fresh: P.dw.fresh(), on: P.dw.on() }; });
  const DEF = JSON.stringify({ pg: [null, null, null, null, null, null, null, null], band: {}, flag: -1, n: 0, sh: 0, got: 0, gift: '', fr: 0, sp: 0, fw: 0, fp: 0 });
  ok(A0.on && JSON.stringify(A0.d) === DEF && JSON.stringify(A0.fresh) === DEF, 'a new save and freshState hold the defaults: ' + JSON.stringify(A0.d));
  const A1 = await ev(() => {
    const P = window.__paw; P.saveNow(); const raw = JSON.parse(localStorage.getItem('pawhaven_proto_v1')); const before = JSON.parse(JSON.stringify(raw)); delete raw.dw;
    const m = P.dw.migrate(raw), keep = (o) => { const c = JSON.parse(JSON.stringify(o)); delete c.dw; return c; };
    const same = ['coins', 'inv', 'decor', 'v', 'newsSeen', 'daysPlayed', 'mail'].every((k) => JSON.stringify(keep(m)[k]) === JSON.stringify(keep(before)[k])) && m.dogs.every((d, i) => JSON.stringify(d.outfit) === JSON.stringify(before.dogs[i].outfit));
    return { v: m.v, dw: JSON.stringify(m.dw), same, dogs: m.dogs.length === before.dogs.length };
  });
  ok(A1.v === 1 && A1.dw === DEF && A1.same && A1.dogs, 'an old save (no S.dw) gets the defaults and nothing else changes; S.v stays 1');
  const A2 = await ev((HEART) => {
    const P = window.__paw, id = P.S.dog.id, r = {};
    const cl = (dw) => { const s = { dw, dogs: [{ id }] }; P.dw.fields(s); return s.dw; };
    r.str = cl('x'); r.arr = cl([1, 2]); r.nul = cl(null);
    r.nine = cl({ pg: new Array(9).fill({ c: HEART, k: 0, f: 0 }) }).pg.length;
    const pgs = cl({ pg: [{ c: HEART.slice(1), k: 0, f: 0 }, { c: HEART.slice(1) + '8', k: 0, f: 0 }, { c: HEART.slice(1) + '<', k: 0, f: 0 }, { c: HEART, k: 5, f: 0 }, { c: { a: 1 }, k: 0, f: 0 }, { c: HEART, k: 1, f: 1, x: 'drop' }, 'page', 7] });
    r.pgs = pgs.pg.map((p) => (p ? Object.keys(p).join('') + p.k + p.f : null));
    const b = cl({ pg: [{ c: HEART, k: 0, f: 0 }], band: { [id]: 0, d_nothere: 0, [id + 'x']: 0, d_empty: 1 }, flag: 12, n: 'x', sh: 2e6, got: -3, gift: '2026-12-09', later: { a: 1 } });
    r.band = b.band; r.flag = b.flag; r.n = [b.n, b.sh, b.got]; r.gift = b.gift; r.later = b.later;
    const b2 = cl({ pg: [{ c: HEART, k: 0, f: 0 }, null], band: { [id]: 1 }, flag: 1, gift: 'soon', n: 3.5 }); r.b2 = [JSON.stringify(b2.band), b2.flag, b2.gift, b2.n];
    r.fr = [cl({ fr: 1 }).fr, cl({ fr: 2 }).fr, cl({ fr: '1' }).fr, cl({}).fr]; // playtest P2b: the "Show a friend" chip, 0 or 1
    const deep = cl({ pg: [{ c: HEART, k: 0, f: 0 }], band: { [id]: { x: 1 } }, flag: { a: 1 }, n: { a: 1 } }); r.deep = [JSON.stringify(deep.band), deep.flag, deep.n];
    // through the whole migrate(): a page with < in it is cleaned by the security round first, then dropped by dwClean
    P.saveNow(); const raw = JSON.parse(localStorage.getItem('pawhaven_proto_v1')); raw.dw = { pg: [{ c: HEART.slice(1) + '<', k: 0, f: 0 }, { c: HEART, k: 0, f: 0 }], band: { [id]: 1 }, flag: 1 };
    const m = P.dw.migrate(raw); r.mig = [m.dw.pg[0], !!m.dw.pg[1], m.dw.band[id], m.dw.flag];
    return r;
  }, HEART);
  ok([A2.str, A2.arr, A2.nul].every((d) => JSON.stringify(d) === DEF), 'S.dw as a string, an array or null becomes the default');
  ok(A2.fr.join() === '1,0,0,0', 'S.dw.fr (playtest P2b) is 1 or 0: ' + A2.fr.join());
  ok(A2.nine === 8, '9 pages are cut to 8');
  ok(JSON.stringify(A2.pgs) === JSON.stringify([null, null, null, null, null, 'ckf11', null, null]), 'a page of 63 digits, with an 8 or a <, k: 5, nested objects, a text or a number becomes null; a good page keeps c, k, f only: ' + JSON.stringify(A2.pgs));
  ok(Object.keys(A2.band).length === 1 && A2.flag === -1 && A2.n.join() === '0,0,0' && A2.gift === '2026-12-09' && A2.later && A2.later.a === 1, 'band keeps my dog only (not a dog that is not in the save, not an empty page), flag 12 is -1, n "x", sh 2e6, got -3 are 0, a date is kept, an unknown key is kept as it is');
  ok(A2.b2.join('|') === '{}|-1||0', 'a band or flag on an empty page goes, a gift that is no date is "", 3.5 is 0');
  ok(A2.deep.join('|') === '{}|-1|0', 'nested objects in band, flag and n get the defaults');
  ok(A2.mig[0] === null && A2.mig[1] && A2.mig[2] === 1 && A2.mig[3] === 1, 'through migrate() (the cloud and import path): a page with < is gone, the good page and its links stay');

  sec('B. the code');
  const B = await ev((HEART) => {
    const P = window.__paw.dw, A = P.consts.ALPH;
    let seed = 236; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const pickN = (k) => [1, 2, 3 + Math.floor(rnd() * 2), 5 + Math.floor(rnd() * 4)][k];
    const r = { n: 0, bad: [], lens: {}, same: true, codes: [] };
    const want = { '1': [4, 4], '2': [11, 18], '3': [19, 32], '4': [19, 32], '5': [23, 42], '6': [23, 42], '7': [23, 42], '8': [23, 42] };
    for (let k = 0; k < 5000; k++) {
      const n = pickN(k % 4), mir = (k >> 2) % 2 === 1, cols = []; while (cols.length < n) { const c = Math.floor(rnd() * 8); if (!cols.includes(c)) cols.push(c); }
      const a = new Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) a[y * 8 + x] = cols[Math.floor(rnd() * n)];
      cols.forEach((c, i) => { a[i] = c; }); // every colour used at least once
      if (mir) { for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) a[y * 8 + 7 - x] = a[y * 8 + x]; }
      const cells = a.join(''), used = new Set(a).size, mirr = [...Array(8)].every((_, y) => [0, 1, 2, 3].every((x) => a[y * 8 + x] === a[y * 8 + 7 - x]));
      const item = k % 3 === 0 ? 1 : 0, code = P.enc(cells, item), d = P.dec(code); r.n++;
      if (!d || d.cells !== cells || d.item !== item) { if (r.bad.length < 3) r.bad.push(cells + ' ' + code + ' ' + JSON.stringify(d)); continue; }
      const L = want[used][mirr ? 0 : 1]; r.lens[used + (mirr ? 'm' : '')] = code.length; if (code.length !== L) { if (r.bad.length < 3) r.bad.push('len ' + used + ' ' + mirr + ' ' + code.length); }
      if (P.enc(cells, item) !== code) r.same = false;
      if (k < 500) r.codes.push(code);
    }
    // every one-character change of 500 codes
    let changes = 0, notOpen = 0, other = 0, crash = 0;
    let rdOpen = 0, rdNewer = 0;
    r.codes.forEach((code) => { for (let i = 0; i < code.length; i++) for (const ch of A) { if (ch === code[i]) continue; changes++; const t2 = code.slice(0, i) + ch + code.slice(i + 1); let d; try { d = P.dec(t2); } catch (e) { crash++; continue; } if (d.err) notOpen++; else if (/^[0-7]{64}$/.test(d.cells)) other++; else crash++;
      const rr = P.read(P.show(t2)), rs = P.read('My code is ' + P.show(t2) + ', try it!'); if (rr.ok || rs.ok) rdOpen++; if (rr.why === 'newer') rdNewer++; } });
    r.typo = { changes, notOpen, other, crash, pct: notOpen / changes, rdOpen, rdNewer };
    // dwNorm and the kind lines
    const hc = P.enc(HEART, 0), show = P.show(hc), low = show.toLowerCase().replace(/-/g, ' '), oh = hc.replace(/0/g, 'O');
    r.heart = [hc, show, hc.length];
    r.norm = [P.norm(show), P.norm(' ' + low + ' '), P.norm('draw ' + oh), P.norm('https://doodledoggo.app/play/?src=draw#draw=' + hc), P.norm('https://doodledoggo.app/play/?src=draw#draw=' + hc + '&x=1'), P.norm(show.replace(/-/g, '.')), P.norm(show.replace(/-/g, '_'))].every((x) => x === hc);
    r.read = P.read(show);
    const swap = (c, i, ch) => c.slice(0, i) + ch + c.slice(i + 1);
    r.letters = ['I', 'L', '1', 'i', 'l'].map((ch) => P.read(swap(hc, 3, ch)).why);
    // a real newer code: version 1 with its own check, of a length a v1 code never has and of one it has (built as the encoder builds one)
    const bits = (v, n) => v.toString(2).padStart(n, '0'), fnv = (b) => { let h = 0x811c9dc5; for (let i = 0; i < b.length; i += 8) { h ^= parseInt((b.slice(i, i + 8) + '0000000').slice(0, 8), 2); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
    const mk = (b) => { b += bits(fnv(b) & 1023, 10); while (b.length % 5) b += '0'; let o = ''; for (let i = 0; i < b.length; i += 5) o += A[parseInt(b.slice(i, i + 5), 2)]; return o; };
    const nv13 = mk('01' + '10101'.repeat(10)), nv11 = mk('01' + '0110'.repeat(10) + '101');
    r.newer = [P.read('DRAW-' + nv13).why, P.read(P.show(nv11)).why, P.read(P.consts.LINK + nv13).why, nv13.length, nv11.length];
    const v1 = A[8 + A.indexOf(hc[0])] + hc.slice(1); r.typo1 = [P.read(v1).why, P.read('DRAW-' + v1).why, P.read(P.show(v1)).why]; // a typo in the first character is a typo, not a newer game
    r.sent = [P.read('My code is ' + show + ', try it!'), P.read('try ' + show), P.read('Look ' + P.consts.LINK + hc + ' so cute'), P.read('I drew this in Doodle Doggo! Open it with my code: ' + show + ' ' + P.consts.LINK + hc), P.read('try ' + show + ' now')].map((x) => x.ok && x.cells === HEART);
    r.sentBad = [P.read('My code is ' + P.show(swap(hc, 5, hc[5] === 'Z' ? 'Y' : 'Z')) + ', try it!').why, P.read('ABCDEFG').why, P.read('HAPPY-PUPPY').why];
    // only canonical codes: the one-crayon page without its mirror bit, a two-crayon header round one crayon; the item bits 2 and 3 still read (V236.md 4.2)
    r.canon = [P.read(mk('0000011' + bits(5, 3))).why, P.read(mk('0000' + '1' + '00' + bits(0, 3) + bits(7, 3) + '0'.repeat(32))).why, P.read(mk('0010111' + bits(5, 3))).ok, P.read(mk('0011111' + bits(5, 3))).ok, P.read(mk('0000111' + bits(5, 3))).ok];
    r.junk = [P.read('2'.repeat(201)).why, P.read(hc + '🐶').why, P.read('<img src=x onerror=alert(1)>').why, P.read('2345').why, P.read('ABCDEFG').why, P.read('').why];
    r.lines = ['bad', 'bad_letter', 'newer'].map((w) => P.line(w));
    return r;
  }, HEART);
  ok(B.n === 5000 && !B.bad.length, '5,000 seeded drawings in every mode, mirrored and not: dwDec(dwEnc(c)) gives c and the item back' + (B.bad.length ? ': ' + B.bad.join(' | ') : ''));
  const WANT = { 1: [4, 4], 2: [11, 18], 3: [19, 32], 4: [19, 32], 5: [23, 42], 6: [23, 42], 7: [23, 42], 8: [23, 42] };
  ok(Object.keys(B.lens).length >= 15 && Object.keys(B.lens).every((k) => B.lens[k] === WANT[k[0]][k.endsWith('m') ? 0 : 1]) && B.lens['1m'] === 4 && B.lens['2m'] === 11 && B.lens['2'] === 18 && B.lens['4m'] === 19 && B.lens['3'] === 32 && B.lens['8m'] === 23 && B.lens['8'] === 42 && !B.bad.length, 'the lengths are exactly V236.md 4.2: 4 / 11, 18 / 19, 32 / 23, 42: ' + JSON.stringify(B.lens));
  ok(B.same, 'the same drawing always gives the same code');
  ok(B.typo.crash === 0 && B.typo.pct >= 0.99, `every one-character change of 500 codes (${B.typo.changes}): ${(B.typo.pct * 100).toFixed(2)}% open no drawing (the kind line), ${B.typo.other} open another valid drawing, never a crash`);
  ok(B.typo.other === 0 && B.typo.rdOpen === 0 && B.typo.rdNewer === 0, `read as typed (DRAW-xxxx-..., and inside a sentence) no one-character change opens a drawing (${B.typo.rdOpen}) or says "newer" (${B.typo.rdNewer}); V236.md 14.3 and 15`);
  ok(B.heart[0] && B.heart[2] === 11 && /^DRAW-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{3}$/.test(B.heart[1]), 'the heart on blue is an 11-character code, shown as ' + B.heart[1]);
  ok(B.norm && B.read.ok && B.read.cells === HEART, 'dwNorm reads spaces, dashes, dots, underscores, lower case, O for 0, a DRAW prefix and a whole link (with more after &)');
  ok(B.letters.every((w) => w === 'bad_letter'), 'I, L and 1 (and i, l) give the letter line: ' + B.letters.join());
  ok(B.newer.slice(0, 3).every((w) => w === 'newer') && B.newer[3] === 13 && B.newer[4] === 11, 'a real newer code (version 1, its own check) gives the newer-game line, of a length v1 never has (13) or has (11), typed or as a link: ' + JSON.stringify(B.newer));
  ok(B.typo1.every((w) => w === 'bad'), 'a typo in the first character gives the kind bad-code line, not "newer": ' + B.typo1.join());
  ok(B.sent.every(Boolean), 'a code inside a sentence, after "try", in a link with words after it, in the share text, and followed by a word, opens the drawing: ' + B.sent.join());
  ok(B.sentBad.every((w) => w === 'bad'), 'a typo inside a sentence, a short or a gift-like nonsense: the kind bad-code line: ' + B.sentBad.join());
  ok(B.canon[0] === 'bad' && B.canon[1] === 'bad' && B.canon[2] && B.canon[3] && B.canon[4], 'only canonical codes read (no unmirrored one-crayon twin, no spare palette); the item bits 2 and 3 still read as the bandana: ' + JSON.stringify(B.canon));
  ok(B.junk.slice(0, 5).every((w) => w === 'bad') && B.junk[5] === '', '201 characters, an emoji, markup, a short or long nonsense give the kind line; nothing typed gives none: ' + B.junk.join());
  ok(B.lines[0].startsWith('Hmm, that code') && B.lines[1].startsWith('Drawing codes never use I, L or 1') && B.lines[2].includes('newer Doodle Doggo'), 'the three kind lines are V236.md 4.4');
  // markup in the field opens nothing and draws nothing
  await ev(() => window.__paw.dw.open('<img src=x onerror="window.__dwX=1">'));
  ok(await t.until(() => !!document.querySelector('#modal .dw-codepop'), null, 4000) && (await ev(() => document.getElementById('dwRes').innerHTML === '' && document.getElementById('dwLine').textContent.startsWith('Hmm') && !document.querySelector('#modal img') && !window.__dwX && getComputedStyle(document.getElementById('dwLine')).color !== 'rgb(255, 0, 0)')), 'markup in the code field: the kind line in the muted ink, nothing drawn, nothing run');
  await ev((s) => { const i = document.getElementById('dwCodeIn'); i.value = s; i.dispatchEvent(new Event('input')); }, B.heart[1].toLowerCase());
  ok(await t.until(() => !!document.querySelector('#dwRes .dw-stage svg') && document.getElementById('dwLine').dataset.ok === '1', null, 3000), 'a good code typed in lower case: the line says it opens a drawing, the swatch and the Try on window show');
  await closeAll();

  sec('C. drawing');
  await ev(() => window.__paw.dw.give());
  await ev(() => window.__paw.dw.draw(1));
  ok(await t.until(() => !!document.querySelector('#modal .dw-drawpop #dwCan'), null, 4000), 'the drawing screen opens on page 2');
  await t.sleep(700); // the sheet's pop-in has settled before the canvas is measured
  const C0 = await ev(() => ({ ed: window.__paw.dw.ed(), cr: document.querySelectorAll('#dwPal [data-dwcr]').length, tools: [...document.querySelectorAll('.dw-tools [data-dwtool]')].map((b) => b.dataset.dwtool).join() }));
  ok(C0.ed.cells === '0'.repeat(64) && C0.ed.guide && C0.cr === 8 && C0.tools === 'crayon,fill,mirror,stamp,undo', 'a new page is all Cream with the dotted paw (the first page ever), 8 crayons and the 5 tools');
  // the computer screen (1280 x 720): the canvas, the 8 crayons, the 5 tools and Done all in view, the sheet does not scroll (code review 9)
  const CD = await ev(() => {
    const inV = (r) => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width > 0, R = (q) => [...document.querySelectorAll(q)].map((x) => x.getBoundingClientRect());
    const body = document.querySelector('#modal .dw-drawpop .panel-body'), btns = [...document.querySelectorAll('#modal .dw-drawpop button')].filter((b) => b.getClientRects().length);
    return { vw: [innerWidth, innerHeight], can: Math.round(R('#dwCan')[0].width), canIn: inV(R('#dwCan')[0]), cr: R('#dwPal [data-dwcr]').every(inV), tools: R('.dw-tools [data-dwtool]').every(inV), done: inV(R('#dwDone')[0]), tryb: inV(R('#dwTryBtn')[0]), scroll: body.scrollHeight - body.clientHeight, small: btns.filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length };
  });
  ok(CD.vw[0] === 1280 && CD.vw[1] === 720 && CD.canIn && CD.can >= 300 && CD.cr && CD.tools && CD.done && CD.tryb && CD.scroll <= 1 && !CD.small, 'the drawing screen at 1280 x 720: the canvas (' + CD.can + ' px), the crayons, the tools, Try on and Done in view, no scrolling, every button 44 px or more: ' + JSON.stringify(CD));
  await shot('C_draw_1280');
  ok(await ev(() => !!document.querySelector('#dwCan .dw-guide') && !document.querySelector('#dwCan [data-dwc] .dw-guide')), 'the dotted paw is drawn over the cells, not part of them');
  const can = async () => t.p.locator('#dwCan').boundingBox();
  const at = (b, x, y) => [b.x + (b.width * (3 + x * 40 + 20)) / 326, b.y + (b.height * (3 + y * 40 + 20)) / 326];
  const cells = () => ev(() => window.__paw.dw.ed().cells);
  let bx = await can();
  await ev(() => { if (window.__paw.S && localStorage) { /* mirror starts off */ } const P = window.__paw.dw; if (P.ed() && document.querySelector('.dw-ed').dataset.mir === '1') P.tool('mirror'); P.pick(2); });
  await t.p.mouse.click(...at(bx, 2, 3));
  let cc = await cells(); ok(cc[3 * 8 + 2] === '2' && cc.replace(/0/g, '').length === 1, 'a crayon tap colours one cell');
  // a fast drag: one move from the top left to the bottom right fills every crossed cell
  await t.p.mouse.move(...at(bx, 0, 0)); await t.p.mouse.down(); await t.p.mouse.move(...at(bx, 7, 7), { steps: 1 }); await t.p.mouse.up();
  cc = await cells(); ok([0, 1, 2, 3, 4, 5, 6, 7].every((k) => cc[k * 8 + k] === '2'), 'a fast drag (one pointer move corner to corner) leaves no gaps on the diagonal');
  ok((await ev(() => window.__paw.dw.ed().undo)) === 2, 'the tap and the drag are one undo step each');
  // fill: the cream background
  await ev(() => { window.__paw.dw.pick(5); window.__paw.dw.tool('fill'); }); await t.p.mouse.click(...at(bx, 0, 7));
  cc = await cells(); ok(cc.split('').filter((c) => c === '5').length > 20 && cc[7 * 8] === '5' && cc[3 * 8 + 2] === '2' && cc[0] === '2', 'fill colours the touching cream cells (4-way), the red line stays');
  await ev(() => window.__paw.dw.undo()); await ev(() => window.__paw.dw.undo()); await ev(() => window.__paw.dw.undo());
  ok((await cells()) === '0'.repeat(64), 'three undos bring the clean page back');
  // mirror
  await ev(() => { window.__paw.dw.tool('crayon'); window.__paw.dw.tool('mirror'); window.__paw.dw.pick(1); });
  ok(await ev(() => document.querySelector('.dw-ed').dataset.mir === '1' && getComputedStyle(document.getElementById('dwMirNote')).visibility === 'visible' && getComputedStyle(document.querySelector('#dwCan .dw-mirl')).display !== 'none'), 'Mirror on: the dotted line and the note "Mirror is on"');
  await t.p.mouse.click(...at(bx, 1, 2)); cc = await cells(); ok(cc[2 * 8 + 1] === '1' && cc[2 * 8 + 6] === '1', 'with Mirror on one side draws both');
  // each stamp at an edge (Mirror off)
  await ev(() => window.__paw.dw.tool('mirror'));
  const ST = await ev(() => window.__paw.dw.consts.STAMPS);
  for (const k of Object.keys(ST)) {
    await ev(() => { while (window.__paw.dw.undo()); }); await ev((k) => { window.__paw.dw.pick(4); window.__paw.dw.stampKey(k); }, k);
    await t.p.mouse.click(...at(bx, 0, 0)); cc = await cells();
    const want = '0'.repeat(64).split(''); for (let i = 0; i < 9; i++) if (ST[k][i] === '1') { const x = (i % 3) - 1, y = Math.floor(i / 3) - 1; if (x >= 0 && y >= 0) want[y * 8 + x] = '4'; }
    ok(cc === want.join(''), `the ${k} stamp on the top left corner: its middle on the cell, cut at the edges` + (cc === want.join('') ? '' : ' ' + cc.slice(0, 16) + ' want ' + want.join('').slice(0, 16)));
  }
  await ev(() => { while (window.__paw.dw.undo()); });
  ok(await ev(() => document.querySelectorAll('#dwPal [data-dwstamp]').length === 4), 'the stamp row has the 4 stamps in place of the crayons');
  // 20 undos
  await ev(() => { window.__paw.dw.tool('crayon'); window.__paw.dw.pick(7); });
  for (let k = 0; k < 25; k++) await t.p.mouse.click(...at(bx, k % 8, Math.floor(k / 8)));
  const C25 = await cells();
  let u = 0; while (await ev(() => window.__paw.dw.undo())) u++;
  cc = await cells();
  ok(u === 20 && cc.replace(/0/g, '').length === 5 && C25.replace(/0/g, '').length === 25, 'undo goes back 20 steps (25 taps leave 5): ' + u + ' ' + C25 + ' ' + cc);
  ok(await ev(() => document.querySelector('.dw-tools [data-dwtool="undo"]').disabled), 'Undo is greyed once there is nothing more to undo');
  // keys
  await t.p.keyboard.press('3'); ok((await ev(() => window.__paw.dw.ed().crayon)) === 2, 'the key 3 picks the third crayon (Red)');
  await t.p.mouse.click(...at(bx, 6, 6)); await t.p.keyboard.press('Control+z'); ok((await cells())[6 * 8 + 6] === '0', 'Ctrl+Z undoes');
  await t.p.keyboard.press('m'); ok(await ev(() => document.querySelector('.dw-ed').dataset.mir === '1'), 'M turns Mirror on'); await t.p.keyboard.press('m');
  // Done: first the heart, cell by cell through the editor (the keys 1-8 pick the crayon, a tap colours the cell)
  { const cur = await cells(); for (let i = 0; i < 64; i++) if (cur[i] !== HEART[i]) { await t.p.keyboard.press(String(+HEART[i] + 1)); await t.p.mouse.click(...at(bx, i % 8, Math.floor(i / 8))); } }
  ok((await cells()) === HEART, 'the heart drawn cell by cell with the keys and taps');
  const n0 = await ev(() => window.__paw.S.dw.n);
  await t.p.click('#dwDone');
  ok(await t.until(() => !!document.querySelector('#modal .dw-menupop'), null, 4000), 'Done opens the page menu');
  const C1 = await ev(() => ({ pg: window.__paw.S.dw.pg[1], n: window.__paw.S.dw.n, first: !!document.querySelector('#modal .dw-first') }));
  ok(C1.pg && C1.pg.c === HEART && C1.pg.k === 0 && C1.pg.f === 0 && C1.n === n0 + 1 && C1.first, 'Done writes page 2 (the heart) and S.dw.n, and the first drawing ever offers Share this drawing');
  // close without Done keeps the old page
  const old = C1.pg.c;
  await ev(() => window.__paw.dw.draw(1)); await t.until(() => !!document.querySelector('#dwCan'), null, 3000); await t.sleep(700); bx = await can();
  ok(!(await ev(() => window.__paw.dw.ed().guide)), 'the dotted paw is for the first new page only');
  await ev(() => window.__paw.dw.pick(6)); await t.p.mouse.click(...at(bx, 4, 4)); await t.closeX();
  ok((await ev(() => window.__paw.S.dw.pg[1].c)) === old && (await ev(() => window.__paw.S.dw.n)) === n0 + 1, 'the close button keeps the last saved page, no question, and counts nothing');
  // code review 4: the unsaved stroke is kept as a draft on the device and is there when the page opens again
  const DR0 = await ev(() => ({ d: window.__paw.dw.drafts(), save: JSON.stringify(window.__paw.S.dw).includes('"dr') }));
  const want = old.slice(0, 36) + '6' + old.slice(37);
  ok(DR0.d[1] && DR0.d[1].c === want && DR0.d[1].b === old && !DR0.save, 'closing without Done keeps the stroke as a draft on the device (prefs.dwDraft), not in the save: ' + JSON.stringify(DR0.d[1] || null).slice(0, 60));
  await ev(() => { document.getElementById('toasts').innerHTML = ''; window.__paw.dw.draw(1); }); await t.until(() => !!document.querySelector('#dwCan'), null, 3000);
  ok((await cells()) === want && (await t.until(() => { const n = document.querySelector('#dwMirNote[data-show="draft"] .dw-ndraft'); return !!n && getComputedStyle(n).visibility === 'visible' && /drawing you were working on/.test(n.textContent); }, null, 3000)) && !(await ev(() => /drawing you were working on/.test(document.getElementById('toasts').textContent))), 'opening the page again brings the draft back, with one kind line in the Mirror note\'s row (no toast: phone review 5)');
  await t.sleep(500); bx = await can(); await t.p.mouse.click(...at(bx, 5, 5)); await t.p.keyboard.press('Escape'); await t.until(() => !document.querySelector('#dwCan'), null, 3000);
  const want2 = want.slice(0, 45) + '6' + want.slice(46);
  ok((await ev(() => window.__paw.dw.drafts()[1] && window.__paw.dw.drafts()[1].c)) === want2 && (await ev(() => window.__paw.S.dw.pg[1].c)) === old, 'Escape keeps the draft too (two strokes now), the page itself unchanged');
  await ev(() => window.__paw.dw.draw(1)); await t.until(() => !!document.querySelector('#dwCan'), null, 3000); await t.p.click('#dwDone'); await t.until(() => !!document.querySelector('#modal .dw-menupop'), null, 4000);
  ok((await ev(() => window.__paw.S.dw.pg[1].c)) === want2 && (await ev(() => !window.__paw.dw.drafts()[1])), 'Done writes the draft to the page and lets the draft go');
  // a draft whose page changed another way is let go (a kept code, Start over)
  await ev(() => { const P = window.__paw; P.dw.draw(1); P.dw.pick(3); }); await t.sleep(500); bx = await can(); await t.p.mouse.click(...at(bx, 0, 0)); await t.closeX();
  await ev(() => { window.__paw.S.dw.pg[1] = { c: '3'.repeat(64), k: 0, f: 0 }; window.__paw.dw.draw(1); });
  ok((await cells()) === '3'.repeat(64) && (await ev(() => !window.__paw.dw.drafts()[1])), 'a page that changed since the draft opens as it is now and the draft goes');
  await t.closeX(); await ev((w) => { window.__paw.S.dw.pg[1] = { c: w, k: 0, f: 0 }; }, want2);
  // a full sketchbook: keeping a ninth drawing asks which page
  const codes = await ev(() => { const P = window.__paw.dw, out = []; for (let k = 0; k < 9; k++) { const a = new Array(64).fill(k % 8); a[k] = (k + 1) % 8; out.push(P.enc(a.join(''), 0)); } return out; });
  await ev((cs) => { const P = window.__paw.dw; cs.slice(0, 7).forEach((c) => P.keep(c)); }, codes);
  ok((await ev(() => window.__paw.S.dw.pg.every(Boolean))) && (await ev(() => window.__paw.S.dw.got)) === 7, 'seven kept codes fill the empty pages (f: 1, S.dw.got 7)');
  await ev((c) => window.__paw.dw.open(c), codes[8]); await t.until(() => !!document.getElementById('dwKeep'), null, 4000); await t.p.click('#dwKeep');
  ok(await t.until(() => !!document.querySelector('#modal .dw-pickpop') && document.querySelectorAll('#modal .dw-pickpop [data-dwpage]').length === 8, null, 3000), 'the sketchbook is full: "Which page shall it go on?" with the 8 pages');
  // code review 5: a page with a drawing on it asks first; Pick another page goes back
  const pg4 = await ev(() => window.__paw.S.dw.pg[4].c);
  await t.p.click('#modal .dw-pickpop [data-dwpage="4"]');
  ok(await t.until(() => !!document.querySelector('#modal .dw-askpop #dwPickYes'), null, 3000) && (await ev(() => window.__paw.S.dw.pg[4].c)) === pg4, 'tapping a page with a drawing asks once ("Put the new drawing on page 5?"); nothing changes yet');
  await t.p.click('#dwPickNo'); ok(await t.until(() => !!document.querySelector('#modal .dw-pickpop'), null, 3000) && (await ev(() => window.__paw.S.dw.pg[4].c)) === pg4, 'Pick another page goes back to the pages, the drawing still there');
  await t.p.click('#modal .dw-pickpop [data-dwpage="4"]'); await t.until(() => !!document.getElementById('dwPickYes'), null, 3000); await t.p.click('#dwPickYes');
  const C2 = await ev((c) => ({ pg: window.__paw.S.dw.pg[4], want: window.__paw.dw.read(c).cells, menu: !!document.querySelector('#modal .dw-menupop') }), codes[8]);
  ok(C2.pg.c === C2.want && C2.pg.f === 1 && C2.menu, 'the picked page takes the drawing (from a code: f 1, the paper clip) and its menu opens');
  ok(await ev(() => !!document.querySelector('#modal .dw-mprev .dw-clip')), 'a kept page shows the paper clip');
  // Start over asks once
  await t.p.click('#dwOver');
  ok(await t.until(() => !!document.querySelector('#modal .dw-ask') && !!document.getElementById('dwOverYes'), null, 3000) && !!(await ev(() => window.__paw.S.dw.pg[4])), 'Start over asks once, gently; nothing goes yet');
  await t.p.click('#dwOverYes');
  ok(await t.until(() => !!document.querySelector('#modal .dw-bookpop'), null, 3000) && (await ev(() => window.__paw.S.dw.pg[4] === null)), 'after the answer the page is a clean sheet and the Sketchbook shows');
  ok((await ev(() => document.querySelectorAll('#modal .dw-bookpop .dw-tile.dw-empty').length)) === 1, 'the Sketchbook shows it as the one empty page');
  await closeAll();
  ok((await coins0()) === c0, 'no coins changed while drawing, keeping and starting over');

  sec('D. wearing');
  await fresh(null, { daysPlayed: 2 });
  const d0c = await coins0();
  await ev(() => { window.__paw.S.daysPlayed = 2; });
  ok(await t.until(() => (window.__paw.S.mail || []).some((m) => m.id === 'dw_crayons'), null, 9000), 'on the 2nd day played Gerald\'s crayon letter arrives at a calm yard');
  const D1 = await ev(() => { const S = window.__paw.S; return { band: S.inv.clothes.includes('Doodle Bandana'), flag: S.decor['Doodle Flag'], gift: S.dw.gift }; });
  ok(D1.band && D1.flag && D1.flag.out && Array.isArray(D1.flag.at) && /^\d{4}-\d{2}-\d{2}$/.test(D1.gift), 'the letter gives the blank Doodle Bandana and the Doodle Flag (out, placed)');
  ok(JSON.stringify(D1.flag.at) === '[292,494]', 'art review (V236.md 18.5): in a clear yard the flag lands on its catalogue spot, open lawn at the front: ' + JSON.stringify(D1.flag.at));
  await closeAll(); await t.p.click('[data-act=wardrobe]');
  ok(await t.until(() => !!document.querySelector('#modal .wd-pop'), null, 3000), 'the Wardrobe opens');
  await ev(() => { const b = document.querySelector('#modal [data-wt="neck"]'); if (b) b.click(); });
  const D2 = await ev(() => { const g = document.querySelector('#modal .wd-pop section[data-slot="neck"] .wd-grid'); return g ? { first: g.firstElementChild && g.firstElementChild.dataset.dw, band: !!g.querySelector('[data-eq="Doodle Bandana"]'), name: g.firstElementChild.textContent.trim() } : null; });
  ok(D2 && D2.first === 'open' && D2.band && D2.name === 'Draw your own', 'the Neck tab: the first tile is Draw your own, and the Doodle Bandana tile is there');
  await t.p.click('#modal [data-dw="open"]');
  ok(await t.until(() => !!document.querySelector('#modal .dw-bookpop'), null, 3000), 'Draw your own opens the Sketchbook (computer: Wardrobe, Draw your own = 2 taps)');
  await closeAll();
  // two dogs, two pages
  const D3 = await ev((HEART) => {
    const P = window.__paw, S = P.S, B = P.addDog({ key: 'corgi', sex: 'male', months: 30 }, 'Bun'), C = P.addDog({ key: 'pug', sex: 'female', months: 30 }, 'Pip');
    const stripes = '1111111100000000111111110000000011111111000000001111111100000000';
    S.dw.pg[0] = { c: HEART, k: 0, f: 0 }; S.dw.pg[1] = { c: stripes, k: 0, f: 0 };
    const A = S.dog.id; P.dw.wear(A, 0); P.dw.wear(B.id, 1);
    C.outfit.neck = 'Doodle Bandana';
    return { A, B: B.id, C: C.id, keyA: P.dw.key(A), keyB: P.dw.key(B.id), keyC: P.dw.key(C.id), cA: P.dw.cellsOf(A), cB: P.dw.cellsOf(B.id), cC: P.dw.cellsOf(C.id), neckB: B.outfit.neck, stripes };
  }, HEART);
  ok(D3.cA === HEART && D3.cB === D3.stripes && D3.neckB === 'Doodle Bandana', 'Put on per dog: the leader wears page 1, Bun page 2 (and Bun puts the bandana on)');
  ok(D3.keyA === '|dw:' + HEART && D3.keyB === '|dw:' + D3.stripes && D3.keyC === '' && D3.cC === null, 'the render key holds the cells; Pip in the bandana with no page wears the plain bandana');
  // both drawn right: what the dog art is asked for
  const D4 = await ev(() => {
    const P = window.__paw, A = window.PawArt, f0 = A.dog, calls = []; A.dog = function (key, o) { calls.push({ key, dw: o && o.dw || null, neck: o && o.outfit && o.outfit.neck }); return f0.apply(this, arguments); };
    try { P.go('yard'); } finally { /* restored below */ }
    return new Promise((res) => setTimeout(() => { A.dog = f0; res(calls); }, 900));
  });
  const callFor = (k) => D4.filter((c) => c.key === k);
  ok(callFor('corgi').some((c) => c.dw === D3.stripes) && callFor('pug').length && callFor('pug').every((c) => !c.dw) && D4.some((c) => c.dw === HEART), 'the yard draws the leader with page 1, Bun with page 2 and Pip with no page');
  // the flag
  await ev(() => window.__paw.dw.fly(0)); await t.sleep(200);
  const F0 = await ev(() => { const g = document.querySelector('#decorG [data-decor="Doodle Flag"]'); return { cells: window.__paw.dw.flagCells(), html: g ? g.innerHTML.length : 0, h: g ? g.innerHTML : '' }; });
  await ev(() => window.__paw.dw.fly(1)); await t.sleep(200);
  const F1 = await ev(() => { const g = document.querySelector('#decorG [data-decor="Doodle Flag"]'); return { cells: window.__paw.dw.flagCells(), h: g ? g.innerHTML : '' }; });
  ok(F0.cells === HEART && F1.cells === D3.stripes && F0.html > 0 && F0.h !== F1.h, 'the flag in the yard shows S.dw.flag\'s page, and another page when it flies another');
  ok(await ev(() => { const P = window.__paw; P.S.dw.flag = -1; return P.dw.flagCells() === null; }), 'no page on the flag: the plain flag');
  // art review (V236.md 18.1, 18.2): the look by the page's outer ring, and a drawing reads the same way round when the dog faces left
  const DA = await ev((HEART) => {
    const A = window.PawArt, L = (c) => { const l = A.dwLook ? A.dwLook(c) : null; return l ? l.k + (l.k === 'plain' ? '' : ':' + l.bg) : 'none'; };
    const pages = { heart: HEART, face: '3333333333333333337337333373373331333313373333733377773333333333', stripes: '2222222233333333444444445555555566666666111111112222222233333333', checker: '6600660066006600006600660066006666006600660066000066006600660066', card: '01234567'.repeat(8), blank: '0'.repeat(64) };
    const looks = {}; Object.keys(pages).forEach((k) => { looks[k] = L(pages[k]); });
    const arrow = '0000000000002000000022002222222022222220000022000000200000000000', rev = (c) => c.match(/.{8}/g).map((r) => r.split('').reverse().join('')).join('');
    const fills = (svg) => (svg.match(/<path d="[^"]*" fill="#(?:E8322B|F47C9C|FFD84A|3FA45A|4FA8E6|A98BE3|5B3D32)"\/>/g) || []).join('');
    const o = { pose: 'idle', anim: false, outfit: { neck: 'Doodle Bandana' } }, same = ['shiba', 'dachs', 'corgi'].every((k) => { const a = fills(A.dog(k, Object.assign({ facing: 'left', dw: arrow }, o))), b = fills(A.dog(k, Object.assign({ facing: 'right', dw: rev(arrow) }, o))); return a.length > 100 && a === b; });
    const plain = A.dog('shiba', Object.assign({ dw: '0'.repeat(64) }, o)) === A.dog('shiba', o);
    return { looks, same, plain };
  }, HEART);
  ok(JSON.stringify(DA.looks) === JSON.stringify({ heart: 'patch:5', face: 'patch:3', stripes: 'pattern:2', checker: 'pattern:0', card: 'pattern:0', blank: 'plain' }), 'the bandana\'s look by the page\'s outer ring: a picture on a background is a patch on a cloth of that colour, stripes, checks and the 8-colour card a pattern, a blank page plain: ' + JSON.stringify(DA.looks));
  ok(DA.same && DA.plain, 'facing left the dog art reads each row backwards (the left dog\'s page fills are the right dog\'s with the rows reversed), and a blank page draws the plain bandana');
  await ev(() => { window.__paw.S.dw.flag = 1; });
  ok((await coins0()) === d0c && (await ev(() => window.__paw.S.dw.n >= 0)), 'S.coins unchanged through the letter, wearing and flying');

  sec('E. privacy: nothing of a drawing leaves the device');
  if (t.ctx) await t.ctx.close();
  await t.mk({ prefs: Object.assign({ frTest: true, ddTest: true, promoMode: 'ok', hpTest: true }, PREFS) });
  await t.ctx.addInitScript(mockInit, { hp: true });
  await t.ctx.addInitScript(() => { window.__dwReq = []; const wrap = () => { const M = window.__pawCloudMock; if (!M || M.__dw) return; const f0 = M.fetch; M.__dw = 1; M.fetch = (url, o) => { window.__dwReq.push({ url: String(url), body: o && o.body ? String(o.body) : '' }); return f0(url, o); }; }; const iv = setInterval(wrap, 5); setTimeout(() => clearInterval(iv), 20000); });
  await t.p.goto(URL); await t.p.waitForSelector('#tNew, #tContinue, #tGuest, #tPlay');
  if (await t.p.locator('#tGuest').count()) { await t.p.click('#tGuest'); await t.p.waitForSelector('#tNew'); }
  await t.adopt({}); await t.patch({ bond: { level: 7, pts: 1450 }, coins: 1000 }); await t.calm(); await hook();
  await t.until(() => !!(window.__paw.fr && window.__paw.hp && window.__frSrv && window.__pawCloudMock && window.__pawCloudMock.__dw), null, 8000);
  await ev(() => { const s = window.__frSrv; s.me = { fid: 'ownerxxxxxxxxxxxxxxxxx', code: 'DOG-23456', name: [3, 4] }; const sun = Object.keys(s.yardOf)[0]; s.friends = [{ fid: sun, name: [0, 0], dogs: s.yardOf[sun].dogs, seen: 'today', sent: { pet: false, note: false, gift: false, walk: false } }]; });
  await ev(() => window.__paw.hp.load());
  await ev((HEART) => { const P = window.__paw, S = P.S; P.dw.give(); S.dw.pg[0] = { c: HEART, k: 0, f: 0 }; P.dw.wear(S.dog.id, 0); P.dw.fly(0); S.dc.dogs = [{ id: S.dog.id }]; }, HEART);
  const E0 = await ev(() => { const P = window.__paw, y = P.fr.yard(), c = P.dc.payload(); return { y, c, yj: JSON.stringify(y), cj: JSON.stringify(c) }; });
  const clean = (s) => !/[0-7]{64}/.test(s) && !/DRAW-/.test(s) && !/"dw"/.test(s) && !/draw=/.test(s);
  ok(E0.y.dogs.some((d) => d.o === 75) && E0.y.decor.some((d) => d.i === 42) && clean(E0.yj), 'the yard snapshot holds outfit 75 and decor 42, and no cells, no code, no dw key');
  ok(E0.c.dogs.some((d) => d.o === 75) && clean(E0.cj), 'the Dog Card holds outfit 75 and no cells, no code, no dw key');
  await ev(() => window.__paw.hp.push());
  ok(await t.until(() => window.__dwReq.some((r) => /\/friends\/yard/.test(r.url)), null, 6000) && (await ev(() => { const y = window.__frSrv.yards[window.__frSrv.yards.length - 1]; return !!y && y.dogs.some((d) => d.o === 75) && y.decor.some((d) => d.i === 42); })), 'the snapshot went to the (mock) Worker with 75 and 42');
  // a walk guest's walk event and a sleepover go through their own sends (code review 9: the real sends, each read below)
  const EW = await ev(async () => {
    const P = window.__paw, sun = Object.keys(window.__frSrv.yardOf)[0], n0 = window.__dwReq.length;
    const walk = await P.fr.walkSend(sun, 0), sleep = await P.hp.sl.send(sun, P.S.dog.id);
    const mine = window.__dwReq.slice(n0).filter((r) => /\/friends\/send/.test(r.url)).map((r) => JSON.parse(r.body));
    return { walk, sleep, kinds: mine.map((b) => b.kind), o: mine.map((b) => (b.data.mine || b.data.dog || {}).o) };
  });
  ok(EW.walk === true && EW.sleep === 'ok' && EW.kinds.join() === 'walk,sleep' && EW.o.every((o) => o === 75), 'a walk event (my dog as the guest\'s walk mate) and a sleepover were sent, each with outfit 75 only: ' + JSON.stringify(EW));
  const E1 = await ev(() => window.__dwReq.filter((r) => !/\/save\b|\/backups\b/.test(r.url)).map((r) => r.url + ' ' + r.body)); // the player's own cloud save carries S.dw (V236.md 6: their own data)
  const E1bad = E1.filter((s) => /[0-7]{64}/.test(s) || /DRAW-/.test(s) || /"dw"/.test(s) || /draw=/.test(s));
  ok(E1.length > 0 && !E1bad.length, `every request body read (${E1.length}, the own cloud save aside): no 64-digit string, no DRAW-, no dw key, no link` + (E1bad.length ? ': ' + E1bad.map((x) => x.slice(0, 90)).join(' | ') : ''));
  // the friend's view: a friend's yard with the Doodle Bandana (75) and the Doodle Flag (42) draws the plain items
  const E2 = await ev((HEART) => {
    const P = window.__paw, y = P.fr.clean({ v: 1, name: [0, 0], house: 2, season: 'summer', dogs: [{ b: 0, c: null, o: 75, a: 'adult', s: 'f', sp: 0, n: 0 }], decor: [{ i: 42, x: 300, y: 450 }] });
    const friendDog = { id: 'd_friend1', key: 'shiba', outfit: { head: null, eyes: null, neck: 'Doodle Bandana', body: null, feet: null } };
    // the friend's view of a Doodle Flag never depends on my pages: the same with my flag on the heart, on another page, and on none
    const nf = () => P.dw.frFlag().replace(/pww[0-9a-z]+/g, 'id') /* the art gives every copy fresh ids (world W), so they are set aside */, ni = (x) => String(x).replace(/pww[0-9a-z]+/g, 'id'), f0 = nf(), stripes = '1111111100000000111111110000000011111111000000001111111100000000'; P.S.dw.pg[1] = { c: stripes, k: 1, f: 0 }; P.S.dw.flag = 1; const f1 = nf(); P.S.dw.flag = -1; const f2 = nf(); P.S.dw.flag = 0;
    const mineArt = ni(P.dw.flagArt(HEART)) !== ni(P.dw.flagArt(null));
    return { neck: P.dc.lists.outfits[y.dogs[0].o], decor: y.decor[0] && y.decor[0].n, noDw: P.dw.optsDw(friendDog) === null, plainFlag: f0.length > 100 && f0 === f1 && f1 === f2 && mineArt && !f0.includes('#E8322B') && !/data-dw="1"/.test(f0), mine: P.S.dw.pg[0].c === HEART };
  }, HEART);
  ok(E2.neck === 'Doodle Bandana' && E2.decor === 'Doodle Flag' && E2.noDw && E2.plainFlag && E2.mine, 'a friend\'s yard reads 75 as the Doodle Bandana and 42 as the Doodle Flag, and draws them plain (no page)');
  // the Have a code box: a drawing code opens the code sheet here and is never sent
  const n0req = await ev(() => window.__dwReq.length);
  const hc = await ev((H) => window.__paw.dw.show(window.__paw.dw.enc(H, 0)), HEART);
  await ev(() => window.__paw.pm && window.__paw.pm.open());
  if (await t.until(() => !!document.getElementById('pmCode'), null, 3000)) {
    await t.p.fill('#pmCode', hc); await t.p.click('#pmGo');
    ok(await t.until(() => !!document.querySelector('#modal .dw-codepop') && document.getElementById('dwLine').dataset.ok === '1', null, 4000), 'Have a code? with a drawing code opens the drawing\'s code sheet');
  } else {
    await ev((c) => window.__paw.pm.redeem(c), hc);
    ok(await t.until(() => !!document.querySelector('#modal .dw-codepop'), null, 4000), 'a drawing code given to the gift code path opens the drawing\'s code sheet');
  }
  await t.sleep(400);
  const hcBare = hc.replace(/^DRAW-|-/g, '');
  ok((await ev(([n, c]) => window.__dwReq.slice(n).filter((r) => /\/promo\/redeem/.test(r.url) || /DRAW/.test(r.body) || r.body.includes(c)).length, [n0req, hcBare])) === 0, 'and sends no request for it (no redeem, no body with the code)');
  await closeAll();
  // code review 2: gift codes that start with DRAW go on to the gift code path untouched; a typo'd DRAW- code stays here with the kind line
  const EP = await ev(() => { const P = window.__paw; return ['DRAWDAY', 'DRAW2027', 'drawing-gift', 'DOGGO-IG', 'DRAW-23RW-SJMR-Z4B'].map((c) => P.dw.promo(c)); });
  ok(EP.join() === 'false,false,false,false,true', 'DRAWDAY, DRAW2027, drawing-gift and DOGGO-IG are left to the gift codes, DRAW-... is a drawing (even one that does not read): ' + EP.join());
  ok(await t.until(() => !!document.querySelector('#modal .dw-codepop') && document.getElementById('dwLine').textContent.startsWith('Hmm'), null, 4000), 'the DRAW-... code that does not read opens the code sheet with the kind line');
  await closeAll();
  const n1req = await ev(() => window.__dwReq.length);
  await ev(() => window.__paw.pm.open()); await t.until(() => !!document.getElementById('pmCode'), null, 3000);
  await t.p.fill('#pmCode', 'DRAWDAY'); await t.p.click('#pmGo');
  ok(await t.until((n) => window.__dwReq.slice(n).some((r) => /\/promo\/redeem/.test(r.url) && /DRAWDAY/.test(r.body)), n1req, 4000) && !(await ev(() => !!document.querySelector('#modal .dw-codepop'))), 'the gift code DRAWDAY typed in Have a code? goes to the server as a gift code, no drawing sheet');
  await closeAll();
  // code review 3: while the Sketchbook cannot open (the first-day tour) the box stays open with one line, and the code sheet opens once it can
  await ev(() => { const P = window.__paw; P.dw.tour(true); P.S.guide = { step: 0 }; P.pm.open(); }); await t.until(() => !!document.getElementById('pmCode'), null, 3000);
  await t.p.fill('#pmCode', hc); await t.p.click('#pmGo'); await t.sleep(400);
  const ET = await ev(() => { const n = document.querySelector('#pmBox .pm-note'); return { box: !!document.getElementById('pmCode'), line: (document.getElementById('pmMsg') || {}).textContent || '', wait: window.__paw.dw.wait(), sheet: !!document.querySelector('#modal .dw-codepop'), note: !!n && !n.getClientRects().length }; });
  ok(ET.box && !ET.sheet && /opens for you as soon as the Sketchbook can/.test(ET.line) && ET.wait && ET.wait.h === 1, 'during the tour the box stays open and says the drawing opens as soon as it can; the code waits on the device: ' + JSON.stringify(ET).slice(0, 160));
  ok(ET.note, 'phone review 6: under the held line the box no longer says the code goes to our server (a drawing code never leaves the device)');
  await t.p.fill('#pmCode', 'DRAWDAY'); await t.p.click('#pmGo'); await t.sleep(300);
  ok(await ev(() => { const n = document.querySelector('#pmBox .pm-note'); return !!n && !!n.getClientRects().length; }), 'and a gift code typed after it shows the server note again');
  await closeAll(); await ev(() => { const P = window.__paw; P.S.guide.done = true; P.dw.tour(false); });
  ok(await t.until(() => !!document.querySelector('#modal .dw-codepop') && document.getElementById('dwLine').dataset.ok === '1', null, 9000) && (await ev(() => document.querySelector('#modal .panel h2').textContent.includes('Type a drawing code') && !window.__paw.dw.wait())), 'once the tour is over the code sheet opens with it (its own title, not the friend\'s link one)');
  await closeAll();
  // playtest P4: a guest (no account) gets a way to type a drawing code in Have a code?; gift codes stay for the free account; nothing is sent
  const n4 = await ev(() => { window.__ddPromoMode = 'guest'; window.__paw.pm.open(); return window.__dwReq.length; });
  ok(await t.until(() => !!document.getElementById('pmDraw') && !document.getElementById('pmCode') && !!document.getElementById('pmAcct'), null, 3000), 'a guest: "Type a drawing code" next to Make the free account, no gift code field');
  await t.p.click('#pmDraw');
  ok(await t.until(() => !!document.querySelector('#modal .dw-codepop #dwCodeIn'), null, 3000), 'it opens the code sheet');
  await t.p.fill('#dwCodeIn', hc); await t.sleep(400);
  ok((await ev(() => !!document.getElementById('dwKeep'))) && (await ev((n) => !window.__dwReq.slice(n).some((r) => /promo/.test(r.url)), n4)), 'the drawing opens on the device, nothing goes to the server');
  await closeAll(); await ev(() => { delete window.__ddPromoMode; });
  // code review 1: an older yard Worker steps down one release at a time; one Doodle Flag leaves out the flag alone, and Dog Cards keep every look
  const EO = await ev(async () => {
    const P = window.__paw, fr = P.fr, S = P.S, srv = window.__frSrv, list = fr.lists().decor, names = (y) => y.decor.map((d) => list[d.i]), out = {};
    S.decor['Neon Palm Sign'] = { out: true, at: [700, 420] }; S.decor['Bird Bath'] = { out: true, at: [120, 470] }; S.decor['Doodle Flag'].out = true; S.dog.outfit.neck = 'Doodle Bandana';
    fr.decorOld(false); P.dc.outfitOld(false); srv.yards = []; srv.badYards = 0;
    srv.decorLim = 42; srv.outfitLim = 75; out.ok1 = await fr.pushYard(true); out.y1 = names(srv.yards[srv.yards.length - 1]); out.o1 = srv.yards[srv.yards.length - 1].dogs.map((d) => d.o); out.bad1 = srv.badYards; out.step1 = fr.step();
    out.card = P.dc.payload().dogs.map((d) => d.o); out.cardOld = P.dc.outfitOld();
    fr.decorOld(false); srv.yards = []; srv.badYards = 0; srv.decorLim = 36; srv.outfitLim = 59;
    out.ok2 = await fr.pushYard(true); out.y2 = names(srv.yards[srv.yards.length - 1]); out.bad2 = srv.badYards; out.step2 = fr.step();
    delete srv.decorLim; delete srv.outfitLim; fr.decorOld(false); delete S.decor['Neon Palm Sign']; await fr.pushYard(true);
    return out;
  });
  ok(EO.ok1 && EO.bad1 === 2 && JSON.stringify(EO.step1) === '[42,75]' && EO.y1.includes('Neon Palm Sign') && EO.y1.includes('Bird Bath') && !EO.y1.includes('Doodle Flag') && EO.o1.every((o) => o < 75), 'a v2.35.1 Worker (decor 42, outfit 75; its first refusal also tries once without hp, v2.33): once more without the Doodle Flag and the Doodle Bandana alone, the Nice City sign still goes: ' + JSON.stringify(EO).slice(0, 200));
  ok(EO.card.includes(75) && EO.cardOld === false, 'and the Dog Card keeps every look (no outfit limit set for the cards by the yard)');
  ok(EO.ok2 && EO.bad2 === 3 && JSON.stringify(EO.step2) === '[36,59]' && !EO.y2.includes('Neon Palm Sign') && EO.y2.includes('Bird Bath'), 'a v2.30 Worker (decor 36): one step more, the Nice City sign left out too, the older yard still goes: ' + JSON.stringify({ y2: EO.y2, bad2: EO.bad2, step2: EO.step2 }));

  sec('F. the share picture');
  await fresh();
  await ev((HEART) => { const P = window.__paw, S = P.S; P.dw.give(); S.dw.pg[0] = { c: HEART, k: 0, f: 0 }; S.dw.pg[1] = { c: HEART.replace(/5/g, '3'), k: 1, f: 1 }; }, HEART);
  const net = await ev(() => { window.__dwNet = 0; const f0 = window.fetch; window.fetch = function () { window.__dwNet++; return f0.apply(this, arguments); }; const x0 = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function () { window.__dwNet++; return x0.apply(this, arguments); }; if (navigator.sendBeacon) { const b0 = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = function () { window.__dwNet++; return b0.apply(null, arguments); }; } return 0; });
  const F = await ev(async (HEART) => {
    const P = window.__paw, sh = P.sh, out = { outfit: Object.assign({}, P.S.dog.outfit, { neck: 'Doodle Bandana' }) };
    const size = async (o) => { const b = await sh.draw(Object.assign({ outfit: out.outfit }, o)); if (!b) return null; const im = await createImageBitmap(b); return [im.width, im.height, b.size]; };
    out.feed = await size({ size: 'feed', dw: { page: 0, code: true } }); out.story = await size({ size: 'story', dw: { page: 0, code: true } });
    const code = P.dw.show(P.dw.enc(HEART, 0));
    const svgOn = sh.svg({ dw: { page: 0, code: true }, outfit: out.outfit, size: 'feed' }), svgOff = sh.svg({ dw: { page: 0, code: false }, outfit: out.outfit, size: 'feed' }), svgSt = sh.svg({ dw: { page: 1, code: true }, outfit: out.outfit, size: 'story' });
    out.card = [svgOn.includes('dw-card'), svgOn.includes(code), svgOn.includes('Type this code in Doodle Doggo'), svgOn.includes('I drew this for my')];
    out.off = [svgOff.includes('dw-card'), svgOff.includes('DRAW-'), svgOff.includes('Type this code')];
    out.story2 = [svgSt.includes('dw-card'), svgSt.includes("a friend's drawing") || svgSt.includes('a friend&#39;s drawing') || svgSt.includes('friend&apos;s'), svgSt.includes('DRAW-')];
    out.plain = sh.svg({ outfit: out.outfit, size: 'feed' }).includes('dw-card');
    out.text = P.dw.shareText(0); out.code = code; out.link = P.dw.consts.LINK + P.dw.enc(HEART, 0);
    return out;
  }, HEART);
  ok(F.feed && F.feed[0] === 1080 && F.feed[1] === 1350 && F.story && F.story[0] === 1080 && F.story[1] === 1920, 'feed 1080 x 1350 and story 1080 x 1920 PNGs: ' + JSON.stringify([F.feed, F.story]));
  ok(F.card.every(Boolean), 'the taped card with the drawing, its code (' + F.code + '), "Type this code in Doodle Doggo" and "I drew this for my ..."');
  ok(F.off[0] && !F.off[1] && !F.off[2], 'with Show the code off the card keeps the drawing and both lines go');
  ok(F.story2[0] && F.story2[1] && F.story2[2], 'a kept page on the story picture: the card and "... a friend\'s drawing!"');
  ok(!F.plain, 'Share my dog without a page has no card');
  ok(F.text.includes(F.link) && F.text.includes(F.code) && F.link.startsWith('https://doodledoggo.app/play/?src=draw#draw='), 'the share text holds the code and the link ' + F.link);
  const sh0 = await ev(() => window.__paw.S.dw.sh);
  await ev(() => window.__paw.dw.share(0)); ok(await t.until(() => !!document.querySelector('#modal .sh-img'), null, 12000), 'the page menu\'s Share opens the share sheet with the picture');
  ok(await ev(() => !!document.getElementById('dwCodeSw') && document.getElementById('dwCodeSw').getAttribute('aria-checked') === 'true'), 'the switch Show the code is on by default');
  await shot('F_share_desk');
  await t.p.click('#dwCodeSw'); await t.until(() => !!document.querySelector('#modal .sh-img') && !document.querySelector('.sh-prev.sh-busy'), null, 8000);
  ok(await ev(() => document.getElementById('dwCodeSw').getAttribute('aria-checked') === 'false' && window.__paw.S && JSON.parse(localStorage.getItem('pawhaven_prefs_v1')).dwCode === false), 'Show the code off is remembered on the device (prefs.dwCode)');
  ok((await ev(() => window.__paw.S.dw.sh)) === sh0 + 1, 'S.dw.sh grows once when the sheet makes its picture');
  ok((await ev(() => window.__dwNet)) === 0 && net === 0, 'no network request while the pictures were made');
  // code review 7: with Show the code off, Share sends the plain words and the site, no code and no link; on again, the code and the link
  const shareOnce = async () => { await t.until(() => !!document.querySelector('#modal .sh-img') && document.getElementById('shGo').getAttribute('aria-disabled') !== 'true', null, 8000); await ev(() => { window.__shared = null; navigator.canShare = () => true; navigator.share = (d) => { window.__shared = { text: d.text || '', url: d.url || '' }; return Promise.resolve(); }; }); await t.p.click('#shGo'); await t.until(() => !!window.__shared, null, 4000); return ev(() => window.__shared); };
  const SO = await shareOnce(), sOff = await ev(() => window.__paw.dw.shareText(0));
  ok(SO && SO.text === 'My dog in Doodle Doggo!' && !/DRAW-|draw=/.test(SO.text + SO.url) && sOff === '', 'Show the code off: the shared text is the plain "My dog in Doodle Doggo!" and the site, no code, no link: ' + JSON.stringify(SO));
  await t.p.click('#dwCodeSw');
  const SN = await shareOnce();
  ok(SN && SN.text.includes(F.code) && SN.text.includes(F.link), 'Show the code on: the shared text holds the code and the link');
  await closeAll();

  sec('G. the link and the first day');
  const hcode = await ev((H) => window.__paw.dw.enc(H, 0), HEART);
  // an existing player opens a friend's link
  await ev((c) => { history.replaceState(null, '', location.pathname + '?src=draw#draw=' + c); window.__paw.dw.link(); }, hcode);
  const G0 = await ev(() => ({ hash: location.hash, search: location.search, wait: window.__paw.dw.wait() }));
  ok(!/draw=/.test(G0.hash) && G0.search === '?src=draw' && G0.wait && G0.wait.c === hcode, '#draw= is read once and leaves the address; ?src=draw stays for the arrivals count');
  ok(await t.until(() => !!document.querySelector('#modal .dw-codepop'), null, 9000) && (await ev(() => document.querySelector('#modal .panel h2').textContent.includes('A friend sent you a drawing'))), 'at the next calm yard the code sheet opens: "A friend sent you a drawing!"');
  ok((await ev(() => !window.__paw.dw.wait() && !!document.querySelector('#dwRes .dw-stage'))), 'the waiting code is used once, the dog tries it on');
  await closeAll();
  // code review 6: a link cut short by a chat app still opens the code sheet, with what was read and the kind line
  await ev((c) => { history.replaceState(null, '', location.pathname + '#draw=' + c.slice(0, 7)); window.__paw.dw.link(); }, hcode);
  ok(await t.until(() => !!document.querySelector('#modal .dw-codepop'), null, 9000) && (await ev((c) => document.getElementById('dwCodeIn').value === c.slice(0, 7) && document.getElementById('dwLine').textContent.startsWith('Hmm, that code') && !location.hash.includes('draw='), hcode)), 'a cut link: the code sheet with the part that came and the kind "doesn\'t open a drawing" line; the address is clean');
  await closeAll();
  // the first-day tour holds it back: nothing opens while it runs
  await ev((c) => { const P = window.__paw; P.dw.tour(true); P.S.guide = { step: 0 }; history.replaceState(null, '', location.pathname + '#draw=' + c); P.dw.link(); }, hcode);
  await t.sleep(4500);
  ok(!(await ev(() => !!document.querySelector('#modal .dw-codepop'))) && !!(await ev(() => window.__paw.dw.wait())), 'during the first-day tour the code waits (nothing opens)');
  await ev(() => { const P = window.__paw; P.S.guide.done = true; P.dw.tour(false); });
  ok(await t.until(() => !!document.querySelector('#modal .dw-codepop'), null, 9000), 'once the tour is over it opens');
  await closeAll();
  // a new player: the code waits through the title and the shelter
  if (t.ctx) await t.ctx.close();
  await t.mk({ prefs: PREFS }); await t.p.goto(URL + '?src=draw#draw=' + hcode); await t.p.waitForSelector('#tNew, #tContinue, #tGuest, #tPlay');
  const G1 = await t.ev(() => ({ hash: location.hash, wait: JSON.parse(localStorage.getItem('pawhaven_prefs_v1') || '{}').dwWait }));
  ok(!/draw=/.test(G1.hash) && G1.wait && G1.wait.c === hcode, 'a new player: the code is read at the title and waits on the device (prefs.dwWait)');
  await t.sleep(3500); ok(!(await ev(() => !!document.querySelector('#modal .dw-codepop'))), 'nothing opens on the title');
  await t.adopt({}); await t.calm(); await hook();
  ok(await t.until(() => !!document.querySelector('#modal .dw-codepop'), null, 12000), 'at the first calm yard after adoption the code sheet opens with the new dog');
  const G2 = await ev(() => ({ lead: (document.querySelector('#modal .dw-lead') || {}).textContent || '', name: window.__paw.S.dog.name, band: window.__paw.S.inv.clothes.includes('Doodle Bandana'), flag: !!window.__paw.S.decor['Doodle Flag'], gift: window.__paw.S.dw.gift }));
  ok(G2.lead.startsWith(G2.name + ' tries it on') && G2.band && G2.flag && G2.gift, 'the new dog tries the friend\'s drawing on, and the blanks are given then');
  await t.p.click('#dwKeep');
  ok(await t.until(() => (window.__paw.S.dw.pg[0] || {}).f === 1, null, 3000), 'Keep it: page 1, from a code');
  // playtest P3: kept from a friend's link with a bare neck, the new dog wears it straight away; Take it off is one tap
  ok(await t.until(() => { const S = window.__paw.S; return S.dw.band[S.dog.id] === 0 && S.dog.outfit.neck === 'Doodle Bandana' && /is wearing your drawing/.test((document.querySelector('#modal .dw-menupop .dw-said') || {}).textContent || ''); }, null, 3000), 'Keep it from a link with a free neck: the dog wears the friend\'s drawing at once, the menu says so');
  await ev(() => { const S = window.__paw.S, b = document.querySelector(`#modal [data-dwwear="${S.dog.id}"][data-dwoff]`); if (b) b.click(); }); await t.sleep(300);
  ok(await ev(() => { const S = window.__paw.S; return S.dw.band[S.dog.id] === undefined && !S.dog.outfit.neck; }), 'and Take it off is one tap');
  await closeAll();
  const P3 = await ev((H) => { const P = window.__paw, S = P.S; S.dog.outfit.neck = 'Red Bandana'; const c = P.dw.enc(H.replace(/5/g, '4'), 0); P.dw.open(P.dw.show(c), { sent: true }); return c; }, HEART);
  await t.until(() => !!document.getElementById('dwKeep'), null, 3000); await t.p.click('#dwKeep'); await t.until(() => !!document.querySelector('#modal .dw-menupop'), null, 3000);
  ok(await ev(() => { const S = window.__paw.S; return S.dog.outfit.neck === 'Red Bandana' && S.dw.band[S.dog.id] === undefined && /Kept on page 2/.test((document.querySelector('#modal .dw-said') || {}).textContent || ''); }), 'with the neck taken: nothing is changed, the page menu says where it was kept: ' + P3);
  await closeAll(); await ev(() => { window.__paw.S.dog.outfit.neck = null; });
  await ev(() => { window.__paw.S.daysPlayed = 2; }); await t.sleep(4200);
  ok(!(await ev(() => (window.__paw.S.mail || []).some((m) => m.id === 'dw_crayons'))), 'a player who came through a link gets no crayon letter later (the blanks came with the drawing)');
  // the letter: not on day 1, on the 2nd day played, once
  await fresh();
  await t.until(() => window.__paw.S.daysPlayed === 1, null, 5000); await t.sleep(4200); // today is the first day played (53_welcome.js counts it)
  ok((await ev(() => window.__paw.S.daysPlayed)) === 1 && !(await ev(() => (window.__paw.S.mail || []).some((m) => m.id === 'dw_crayons'))) && !(await ev(() => window.__paw.S.inv.clothes.includes('Doodle Bandana'))), 'no letter and no blanks on the first day played');
  // playtest P1: on the 2nd day played the letter is in the mailbox at load, with the morning mail: no calm yard to wait for (a sheet open, too)
  await ev(() => { window.__paw.dw.mail(); }); await t.until(() => !document.getElementById('modal').hidden, null, 3000);
  await ev(() => { window.__paw.dw.ready(Date.now()); window.__paw.S.daysPlayed = 2; });
  ok(await t.until(() => (window.__paw.S.mail || []).some((m) => m.id === 'dw_crayons'), null, 1500), 'Gerald\'s letter on the 2nd day played, at load (within a second, with a sheet open)');
  await closeAll();
  await ev(() => { const b = document.querySelector('[data-act="wardrobe"]'); if (b) b.click(); }); await t.until(() => !!document.querySelector('#modal .wd-pop'), null, 3000);
  ok(await ev(() => !!document.querySelector('#modal [data-dw="open"]')), 'a day-2 Wardrobe visit shows the Draw your own tile (the letter brought the blanks)');
  await closeAll();
  await t.sleep(4000);
  ok((await ev(() => window.__paw.S.mail.filter((m) => m.id === 'dw_crayons').length)) === 1 && (await ev(() => window.__paw.dw.letters)) === 1, 'once');
  await ev(() => window.__paw.go('yard'));
  await ev(() => window.__paw.dw.mail('dw_crayons'));
  if (await t.until(() => !!document.querySelector('#modal [data-dwgo]'), null, 3000)) {
    ok(await ev(() => getComputedStyle(document.querySelector('#modal .mb-text')).whiteSpace === 'pre-line'), 'the letter keeps its lines (MB_PRE dw_)');
    await t.p.click('#modal [data-dwgo]');
    ok(await t.until(() => !!document.querySelector('#modal .dw-bookpop'), null, 3000), 'the letter\'s Draw button opens the Sketchbook');
    await closeAll();
  } else ok(await ev(() => window.__paw.S.mail.some((m) => m.id === 'dw_crayons')), 'the letter is in the mailbox');
  // playtest P1: later in a session (the Japan day turned while playing) the letter lands with a toast whose Draw button opens the Sketchbook
  await fresh();
  await t.until(() => window.__paw.S.daysPlayed === 1, null, 5000);
  await ev(() => { document.getElementById('toasts').innerHTML = ''; window.__paw.dw.ready(Date.now() - 60000); window.__paw.S.daysPlayed = 2; });
  ok(await t.until(() => !!document.querySelector('#toasts .dw-ltoast [data-dwgo]'), null, 3000) && (await ev(() => window.__paw.S.mail.filter((m) => m.id === 'dw_crayons').length === 1)), 'a late letter: one toast with a Draw button, the letter in the mailbox once');
  await t.p.click('#toasts .dw-ltoast [data-dwgo]');
  ok(await t.until(() => !!document.querySelector('#modal .dw-bookpop'), null, 3000), 'the toast\'s Draw button opens the Sketchbook');
  await closeAll();
  // final review 5: a late letter that lands away from the yard (the garden here; a walk or a game the same) gets the plain toast: no Draw button that could not open
  await fresh();
  await t.until(() => window.__paw.S.daysPlayed === 1, null, 5000);
  await ev(() => window.__paw.go('garden')); await t.until(() => window.__paw.mode === 'garden', null, 5000);
  await ev(() => { document.getElementById('toasts').innerHTML = ''; window.__toasts = []; window.__paw.dw.ready(Date.now() - 60000); window.__paw.S.daysPlayed = 2; });
  ok(await t.until(() => (window.__paw.S.mail || []).some((m) => m.id === 'dw_crayons'), null, 3000), 'a late letter in the garden lands in the mailbox');
  const LT = await ev(() => ({ can: window.__paw.dw.canOpen(), btn: !!document.querySelector('#toasts [data-dwgo]'), said: (window.__toasts || []).filter((x) => /New mail: Crayons for you/.test(x)).length }));
  ok(!LT.can && !LT.btn && LT.said === 1, 'away from the yard its toast is the plain "New mail" line, with no Draw button: ' + JSON.stringify(LT));
  await ev(() => window.__paw.go('yard')); await t.untilMode('yard');
  // an old save: the letter is in the mailbox at load, What's new still comes, and nothing comes twice
  await fresh({ prefs: Object.assign({ nwTest: true }, PREFS) }, { daysPlayed: 5, newsSeen: '' });
  await ev(() => { const S = window.__paw.S; S.newsSeen = ''; S.daysPlayed = 5; });
  ok(await t.until(() => !!document.querySelector('#modal .nw-pop'), null, 9000) && (await ev(() => window.__paw.S.mail.filter((m) => m.id === 'dw_crayons').length === 1)), 'an old save: the letter is in the mailbox at load and What\'s new comes too');

  sec('H. What\'s new');
  const H0 = await ev(() => ({ list: window.__paw.nw.list(), title: (document.querySelector('#modal .nw-page.big h3') || {}).textContent, go: !!document.querySelector('#modal .panel > .foot [data-nwgo]'), lines: document.querySelectorAll('#modal .nw-page.big .nw-list li').length, seen: window.__paw.S.newsSeen }));
  ok(H0.list[0] === '2.36' && H0.title === 'Draw your own' && H0.lines === 4 && H0.go && H0.seen === '2.36', 'NEWS_V236 leads: Draw your own, four lines and a button; seen once');
  await t.p.click('#modal [data-nwgo]');
  ok(await t.until(() => !!document.querySelector('#modal .dw-bookpop'), null, 4000), 'the news button opens the Sketchbook');
  await closeAll();
  await t.sleep(4000);
  ok((await ev(() => window.__paw.S.mail.filter((m) => m.id === 'dw_crayons').length === 1)) && (await ev(() => window.__paw.S.inv.clothes.includes('Doodle Bandana') && !!window.__paw.S.dw.gift)) && (await ev(() => window.__paw.dw.letters)) === 1, 'one letter only, the blanks are there (S.dw.gift)');
  await t.sleep(3500); ok(!(await ev(() => !!document.querySelector('#modal .nw-pop'))), 'the news sheet does not come back');
  // off without prefs.dwTest: the older suites see nothing
  if (t.ctx) await t.ctx.close();
  await t.newGame({ prefs: { nwTest: true } }, { daysPlayed: 3 }); await t.until(() => !!(window.__paw && window.__paw.dw), null, 8000);
  await ev(() => { window.__paw.S.daysPlayed = 3; }); await t.sleep(4000);
  const H1 = await ev(() => ({ on: window.__paw.dw.on(), list: window.__paw.nw.list(), mail: (window.__paw.S.mail || []).some((m) => m.id === 'dw_crayons'), band: window.__paw.S.inv.clothes.includes('Doodle Bandana'), book: window.__paw.dw.book() }));
  ok(!H1.on && !H1.list.includes('2.36') && !H1.mail && !H1.band && H1.book === null, 'without prefs.dwTest under the harness: no entry, no letter, no blanks, no Sketchbook');
  await closeAll();
  await ev(() => { const b = document.querySelector('[data-act="wardrobe"]'); if (b) b.click(); }); await t.until(() => !!document.querySelector('#modal .wd-pop'), null, 3000);
  ok(!(await ev(() => !!document.querySelector('#modal [data-dw="open"]'))), 'and no Draw your own tile in the Wardrobe');

  }
  sec('S. the Sketchbook sticker page (V236.md 19)');
  {
    const SP = Object.assign({ ddTest: true }, PREFS), IDS = ['dw_first', 'dw_band', 'dw_flag', 'dw_share', 'dw_pal', 'dw_full'];
    const NAMES = /New sticker: (A first doodle|Dressed up|Flag day|Show and tell|Pen pal|Full sketchbook)!/;
    const stk = () => ev(() => window.__paw.dw.stk());
    const meters = () => ev(() => { const S = window.__paw.S; return JSON.stringify({ c: S.coins, b: S.bond, x: S.lv && S.lv.xp }); });
    const toasts = () => ev(() => (window.__toasts || []).slice());
    // the gate shut: drawings in the save, the blanks given, and still no page
    if (t.ctx) await t.ctx.close();
    await t.newGame({ prefs: { ddTest: true } }, { dw: { pg: [{ c: HEART, k: 0, f: 0 }, null, null, null, null, null, null, null], n: 1, gift: '2026-12-01' } });
    await t.until(() => !!(window.__paw && window.__paw.dw && window.__paw.msb), null, 8000);
    const G0 = await ev(() => { window.__paw.dw.pagesNow(); return window.__paw.dw.stk(); });
    ok(!G0.on && !G0.pages.includes('draw') && !G0.got.length && G0.chip === '', 'gate off (no prefs.dwTest): no Sketchbook page in the sticker book, no stickers, no chip');
    // a new player: no page before the blanks; with them, the page is last in the book, nothing given yet
    await fresh({ prefs: SP });
    await t.until(() => !!window.__paw.msb, null, 8000);
    const m0 = await meters();
    const N0 = await ev(() => { window.__paw.dw.pagesNow(); return window.__paw.dw.stk(); });
    ok(!N0.on && !N0.want, 'before the blanks (day 1): no Sketchbook page in the book');
    const pg0 = await ev(() => JSON.stringify(window.__paw.S.dd.pg || {}));
    await ev(() => window.__paw.dw.give());
    const N1 = await stk(), last = N1.pages.length - 1;
    ok(N1.on && N1.pages[last] === 'draw' && N1.pages[last - 1] !== 'draw' && N1.sp === 1 && !N1.got.length, 'the blanks bring the page, last in the book (after the Badges pages: ' + N1.pages.slice(-4).join(', ') + '), nothing given yet, S.dw.sp 1');
    ok(N1.chip.includes('Stickers 0/6') && N1.chip.includes('Draw a page and tap Done.'), 'the chip: Stickers 0/6 and the first hint');
    ok((await ev(() => JSON.stringify(window.__paw.S.dd.pg || {}))) === pg0, 'no page gift moved when the page came in');
    await ev(() => window.__paw.dw.book()); await t.until(() => !!document.querySelector('#modal #dwStk'), null, 3000); await shot('S_book_chip_desk');
    const CH = await ev(() => { const r = document.getElementById('dwStk').getBoundingClientRect(), b = document.querySelector('#modal .panel-body'); return { h: r.height, w: r.width, scroll: b.scrollHeight - b.clientHeight }; });
    ok(CH.h >= 44 && CH.scroll <= 1, 'the Sketchbook shows the chip (44 px or more, the sheet does not scroll): ' + JSON.stringify(CH));
    await t.p.click('#dwStk');
    const BK = await t.until(() => { const s = document.querySelector('#modal .dd-bookpop .dd-spage'); return !!s && /^Sketchbook/.test(s.querySelector('h3').textContent); }, null, 3000);
    ok(BK, 'a tap on the chip opens the sticker book at the Sketchbook page'); await shot('S_page_empty_desk');
    await closeAll();
    // each sticker by its own act, with the book's own toast
    const got = async (id) => { await t.until((id) => window.__paw.dw.stk().got.includes(id), id, 4000); return stk(); };
    await ev(() => { const S = window.__paw.S; S.dog.outfit.neck = 'Red Bandana'; if (!S.inv.clothes.includes('Red Bandana')) S.inv.clothes.push('Red Bandana'); window.__toasts = []; }); // a taken neck: Done puts nothing on
    await ev(() => window.__paw.dw.draw(0)); await t.until(() => !!document.querySelector('#dwCan'), null, 3000); await t.sleep(300);
    await t.p.click('#dwCan'); await ev(() => window.__paw.dw.done());
    let A = await got('dw_first');
    ok(A.got.join() === 'dw_first', 'A first doodle: Done on a new page (and nothing else): ' + A.got.join());
    await t.until(() => (window.__toasts || []).some((x) => /New sticker: A first doodle!/.test(x)), null, 3000); await t.sleep(5500); // the book's own tick may come round once more
    const FT = await ev(() => (window.__toasts || []).filter((x) => /New sticker: A first doodle!/.test(x)).length);
    ok(FT === 1, 'its toast says so once (counted after the book\'s next tick): "New sticker: A first doodle!" ' + FT + ' time(s)');
    await closeAll();
    const dogId = await ev(() => window.__paw.S.dog.id);
    await ev((id) => window.__paw.dw.wear(id, 0), dogId); A = await got('dw_band');
    ok(A.got.includes('dw_band') && !A.got.includes('dw_flag'), 'Dressed up: Put on (the dog wears page 1)');
    await ev(() => window.__paw.dw.fly(0)); A = await got('dw_flag');
    ok(A.got.includes('dw_flag') && !A.got.includes('dw_share'), 'Flag day: Fly on the flag');
    await closeAll();
    await ev(() => window.__paw.dw.share(0)); await t.until(() => !!document.querySelector('#modal .sh-img'), null, 12000);
    A = await got('dw_share');
    ok(A.got.includes('dw_share') && !A.got.includes('dw_pal'), 'Show and tell: the first share picture of a drawing (S.dw.sh)');
    await shot('S_half_toast_desk'); await closeAll();
    await ev((H) => window.__paw.dw.keep(window.__paw.dw.enc(H, 0)), HEART); A = await got('dw_pal');
    ok(A.got.includes('dw_pal') && !A.got.includes('dw_full'), 'Pen pal: a friend\'s drawing kept from its code');
    await ev(() => window.__paw.dw.stOpen()); await t.sleep(400); await shot('S_page_half_desk'); await closeAll();
    await ev(() => { for (let d = 1; d <= 6; d++) window.__paw.dw.keep(window.__paw.dw.enc(String(d).repeat(32) + '0'.repeat(32), 1)); });
    A = await got('dw_full');
    ok(IDS.every((id) => A.got.includes(id)), 'Full sketchbook: all 8 pages hold a drawing; all six are in');
    const PGI = A.pages.indexOf('draw');
    ok(await t.until((i) => !!window.__paw.S.dd.pg[i], PGI, 4000), 'a full page gives the book\'s usual page gift (' + (await ev((i) => window.__paw.S.dd.pg[i], PGI)) + ')');
    ok((await meters()) === m0, 'no coins, Bond or town XP moved through all six stickers');
    ok(await ev(() => { const P = window.__paw; return ['first', 'band', 'flag', 'share', 'pal', 'full'].every((k) => /^<svg/.test(P.dw.stArt(k))); }), 'every sticker has its crayon face (world W, or the paw stamp while the rest file loads)');
    const C6 = await stk(); ok(C6.chip.includes('Stickers 6/6') && C6.chip.includes('Every Sketchbook sticker is yours!'), 'the chip: Stickers 6/6, every Sketchbook sticker is yours');
    await ev(() => window.__paw.dw.book()); await t.until(() => !!document.querySelector('#modal #dwStk'), null, 3000); await shot('S_book_full_desk');
    await t.p.click('#dwStk'); await t.until(() => document.querySelectorAll('#modal .dd-spage .dd-st.on').length === 6, null, 3000);
    ok((await ev(() => document.querySelectorAll('#modal .dd-spage .dd-st.on .dd-sa > svg').length)) === 6, 'the page shows six stickers, each with its face'); await shot('S_page_full_desk');
    await closeAll();
    // an old save that did it all before the update: at load, quietly, one kind line (it names the page gift too); never again
    const others = await ev((i) => { const S = window.__paw.S, o = {}; window.__paw.dw.stk().pages.forEach((k, j) => { if (j !== i && j % 2 && !S.dd.pg[j]) { S.dd.pg[j] = 'p' + j; if (!S.dd.fr.includes('p' + j)) S.dd.fr.push('p' + j); } }); Object.keys(S.dd.pg).forEach((k) => { if (+k !== i) o[k] = S.dd.pg[k]; }); ['first', 'band', 'flag', 'share', 'pal', 'full'].forEach((k) => delete S.dd.st['dw_' + k]); delete S.dd.pg[i]; S.dw.sp = 0; window.__paw.saveNow(); return JSON.stringify(o); }, PGI);
    await t.reloadKeepingSave();
    await t.p.waitForSelector('#tContinue, #tPlay'); await t.p.click('#tContinue, #tPlay'); await t.untilMode('yard');
    await t.until(() => !!(window.__paw && window.__paw.dw && window.__paw.msb && window.__paw.S.dw.sp === 1), null, 9000); await t.sleep(6000);
    const O = await stk(), OT = await toasts();
    ok(IDS.every((id) => O.got.includes(id)) && O.pages[O.pages.length - 1] === 'draw', 'an old save: the six are given at load');
    const back = OT.filter((x) => /Sketchbook page now/.test(x));
    ok(!OT.some((x) => NAMES.test(x)) && back.length === 1 && /6 stickers/.test(back[0]) && /full sticker page/i.test(back[0]), 'quietly: no sticker toasts, one kind line that names the page gift: ' + JSON.stringify(back));
    ok((await ev((i) => { const S = window.__paw.S, o = {}; Object.keys(S.dd.pg).forEach((k) => { if (+k !== i) o[k] = S.dd.pg[k]; }); return JSON.stringify(o); }, PGI)) === others && (await ev((i) => !!window.__paw.S.dd.pg[i], PGI)), 'the other pages keep their gifts; the Sketchbook page has its own');
    await ev(() => { window.__toasts = []; window.__paw.hp.pgLoad(); }); await t.sleep(5500);
    ok(!(await toasts()).some((x) => /Sketchbook page now/.test(x) || NAMES.test(x)), 'once: a later load says nothing');
    // phone (360 x 640): the Sketchbook with the chip fits, and the sticker page empty, half full and full
    if (t.ctx) await t.ctx.close();
    await t.newGame({ prefs: SP, device: 'iPhone 15' }, { coins: 1000 });
    await t.p.setViewportSize({ width: 360, height: 640 }); await t.sleep(500); await hook(); await t.until(() => !!window.__paw.msb, null, 8000);
    await ev(() => window.__paw.dw.give());
    await ev(() => window.__paw.dw.book()); await t.until(() => !!document.querySelector('#modal #dwStk'), null, 3000); await t.sleep(700); await shot('S_book_chip_phone');
    const PF = await ev(() => { const P = document.querySelector('#modal .panel'), b = P.querySelector('.panel-body'), c = document.getElementById('dwStk').getBoundingClientRect(), bar = document.getElementById('bar'), br = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect() : null;
      return { h: c.height, scroll: b.scrollHeight - b.clientHeight, inView: c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth, under: br ? P.getBoundingClientRect().bottom > br.top + 1 : false, hs: document.documentElement.scrollWidth > innerWidth }; });
    ok(PF.h >= 44 && PF.scroll <= 1 && PF.inView && !PF.under && !PF.hs, 'phone 360 x 640: the Sketchbook with the chip fits, the chip 44 px and in view: ' + JSON.stringify(PF));
    await t.p.click('#dwStk'); await t.until(() => !!document.querySelector('#modal .dd-bookpop .dd-spage'), null, 3000); await t.sleep(500); await shot('S_page_empty_phone'); await closeAll();
    await ev((H) => { const P = window.__paw, D = P.S.dw; D.pg[0] = { c: H, k: 0, f: 0 }; D.n = 1; D.sh = 1; D.got = 1; D.pg[1] = { c: H.replace(/5/g, '3'), k: 0, f: 1 }; P.dw.stick(); }, HEART);
    await ev(() => window.__paw.dw.stOpen()); await t.sleep(600); await shot('S_page_half_phone'); await closeAll();
    await ev((H) => { const P = window.__paw, D = P.S.dw; for (let i = 2; i < 8; i++) D.pg[i] = { c: H.replace(/5/g, String(i % 7)), k: 1, f: 0 }; P.dw.wear(P.S.dog.id, 0); P.dw.fly(1); P.dw.stick(); }, HEART);
    await t.sleep(400); await ev(() => window.__paw.dw.stOpen()); await t.until(() => document.querySelectorAll('#modal .dd-spage .dd-st.on').length === 6, null, 3000); await t.sleep(500); await shot('S_page_full_phone');
    const PB = await ev(() => { const b = document.querySelector('#modal .panel-body'); return { on: document.querySelectorAll('#modal .dd-spage .dd-st.on').length, scroll: b.scrollHeight - b.clientHeight }; });
    ok(PB.on === 6, 'phone: the full page shows its six stickers: ' + JSON.stringify(PB));
    await closeAll();
    ok((await ev(() => { const s = { dw: { sp: 5 } }; window.__paw.dw.clean(s); const u = { dw: { sp: 1 } }; window.__paw.dw.clean(u); return s.dw.sp === 0 && u.dw.sp === 1; })), 'dwClean: S.dw.sp is 0 or 1');
    // final review 8a and 4: a book with gifts on many pages (the Helping paws page and the three Badges pages among them): the Sketchbook page coming in
    // moves none of them, across a reload too, and the book's tick rebuilds nothing while nothing changes
    if (t.ctx) await t.ctx.close();
    await t.mk({ prefs: Object.assign({ frTest: true, ddTest: true, hpTest: true, msTest: true }, PREFS) }); // msTest: the Badges pages under the harness (msAllowed)
    await t.ctx.addInitScript(mockInit, { hp: true });
    await t.p.goto(URL); await t.p.waitForSelector('#tNew, #tContinue, #tGuest, #tPlay');
    if (await t.p.locator('#tGuest').count()) { await t.p.click('#tGuest'); await t.p.waitForSelector('#tNew'); }
    await t.adopt({}); await t.patch({ bond: { level: 7, pts: 1450 }, coins: 1000 }); await t.calm(); await hook();
    await t.until(() => !!(window.__paw.fr && window.__paw.hp && window.__frSrv && window.__paw.msb), null, 8000);
    await ev(() => window.__paw.hp.load());
    const want = () => t.until(() => { window.__paw.dw.pagesNow(); const p = window.__paw.dw.stk().pages; return p.includes('pals') && p.includes('msb1') && p.includes('msb3'); }, null, 9000);
    ok(await want(), 'the Helping paws page and the Badges pages are in the book');
    const byKey = () => ev(() => { const P = window.__paw, S = P.S, o = {}; P.dw.stk().pages.forEach((k, i) => { if (S.dd.pg[i]) o[k] = S.dd.pg[i]; }); return JSON.stringify(o); });
    const seeded = await ev(() => { const P = window.__paw, S = P.S, pg = P.dw.stk().pages; pg.forEach((k, i) => { S.dd.pg[i] = 'p' + i; if (!S.dd.fr.includes('p' + i)) S.dd.fr.push('p' + i); }); P.dw.pagesNow(); P.saveNow(); return pg; });
    const G1 = await byKey();
    ok(Object.keys(JSON.parse(G1)).length === seeded.length && ['pals', 'msb1', 'msb2', 'msb3'].every((k) => JSON.parse(G1)[k]), 'a gift on every page: ' + seeded.join(', '));
    await ev(() => window.__paw.dw.give());
    const P1 = await stk(), G2 = await byKey();
    ok(P1.pages[P1.pages.length - 1] === 'draw' && G2 === G1, 'the blanks bring the Sketchbook page, last, and every page keeps its own gift: ' + P1.pages.slice(-5).join(', '));
    await t.reloadKeepingSave();
    await t.p.waitForSelector('#tContinue, #tPlay'); await t.p.click('#tContinue, #tPlay'); await t.untilMode('yard'); await hook();
    await t.until(() => !!(window.__paw.hp && window.__paw.msb), null, 9000); await ev(() => window.__paw.hp.load()); await want(); await t.sleep(5500);
    const P2 = await stk(), G3 = await byKey();
    ok(P2.pages[P2.pages.length - 1] === 'draw' && G3 === G1, 'after a reload: the Sketchbook page still last, every gift on its own page: ' + (G3 === G1 ? 'the same' : G3));
    await ev(() => { window.__paw.dd.defs(); window.__dd0 = window.__paw.dw.ddDefs(); window.__pg0 = window.__paw.dw.stk().pages.join(); });
    await t.sleep(7000);
    const R4 = await ev(() => ({ same: !!window.__dd0 && window.__paw.dw.ddDefs() === window.__dd0, pages: window.__paw.dw.stk().pages.join() === window.__pg0 }));
    ok(R4.same && R4.pages && (await byKey()) === G1, 'the book\'s tick changes nothing when nothing changed: the sticker definitions are not rebuilt, no page moves, no gift moves: ' + JSON.stringify(R4));
    // the missions suite round (V236.md 20): a badge burst with the Sketchbook page in the book is still one toast. The Sketchbook stickers it finds come
    // quietly, a full Sketchbook page's gift is named in the badge toast, and the soft dot it lights clears once the Badges tab is seen
    await t.until(() => Object.keys((window.__paw.S.dd && window.__paw.S.dd.cnt) || {}).some((k) => /^s_/.test(k)), null, 8000); // the book's tick has counted the season
    await ev(() => window.__paw.dd.stickers()); await t.sleep(1500); await closeAll();
    const BU = await ev((H) => {
      const P = window.__paw, S = P.S, D = S.dw, i = P.dw.stk().pages.indexOf('draw'), L = S.missions.life, pre = !P.msb.tier('walker') && !P.msb.tier('bath');
      for (let k = 0; k < 8; k++) D.pg[k] = { c: H, k: 0, f: 0 }; D.n = 8; D.sh = 1; D.got = 1; D.flag = 0;
      if (!S.inv.clothes.includes('Doodle Bandana')) S.inv.clothes.push('Doodle Bandana'); S.dog.outfit.neck = 'Doodle Bandana'; D.band[S.dog.id] = 0;
      ['first', 'band', 'flag', 'share', 'pal', 'full'].forEach((k) => delete S.dd.st['dw_' + k]); delete S.dd.pg[i];
      S.walks = P.msb.tiers('walker')[0]; L.bath = P.msb.tiers('bath')[0]; window.__toasts = [];
      const got = P.msb.check(false).map((g) => g.id + ':' + g.t).sort().join();
      return { pre, got, st: ['first', 'band', 'flag', 'share', 'pal', 'full'].every((k) => !!S.dd.st['dw_' + k]), gift: !!S.dd.pg[i], dot: P.msb.dot() };
    }, HEART);
    ok(BU.pre && BU.got === 'bath:b,walker:b' && BU.st && BU.gift && BU.dot, 'a badge burst gives the six Sketchbook stickers and the page gift with it, and lights the soft dot: ' + JSON.stringify(BU));
    await t.until(() => (window.__toasts || []).some((x) => /^2 new badges\./.test(x)), null, 6000); await t.sleep(1300);
    const BT = await ev(() => (window.__toasts || []).filter((x) => /new badges|^New badge|^New title|full sticker page|^New sticker|Sketchbook page now/i.test(x)));
    ok(BT.length === 1 && /A full sticker page: Sketchbook!/.test(BT[0]), 'still one toast, the Sketchbook page\'s gift named in it (no sticker or page toasts of its own): ' + JSON.stringify(BT));
    await ev(() => window.__paw.ms2.open('badges')); await t.until(() => document.querySelectorAll('#modal .ms-pop .msb-row').length === 17, null, 4000);
    const BD = await t.until(() => { const b = document.querySelector('#msBtn'); return !!b && !window.__paw.msb.dot() && !b.classList.contains('dot'); }, null, 2000);
    ok(BD, 'the Badges tab seen: the soft dot clears (' + JSON.stringify(await ev(() => ({ msb: window.__paw.msb.dot(), btn: (document.querySelector('#msBtn') || { className: 'none' }).className }))) + ')');
    await closeAll();
  }

  }
  if (process.env.DW_ONLY === 'S') { ok(!errs.length, 'no page errors in the suite' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : '')); return; }
  sec('P. phone (iPhone 15 at 360 x 640)');
  if (t.ctx) await t.ctx.close();
  await t.newGame({ prefs: PREFS, device: 'iPhone 15' }, { coins: 1000 });
  await t.p.setViewportSize({ width: 360, height: 640 }); await t.sleep(500); await hook();
  t.p.on('pageerror', (e) => errs.push(e.message));
  const hcodeP = await ev((H) => window.__paw.dw.enc(H, 0), HEART);
  await ev((HEART) => { const P = window.__paw, S = P.S; P.dw.give(); S.dw.pg[0] = { c: HEART, k: 0, f: 0 }; S.dw.pg[2] = { c: HEART.replace(/5/g, '6'), k: 1, f: 1 }; P.addDog({ key: 'corgi', sex: 'male', months: 30 }, 'Bartholomew'); }, HEART);
  const FIT = async (sel) => { await t.sleep(700); return FITx(sel); };
  const FITx = (sel) => ev((sel) => {
    const P = document.querySelector('#modal .panel'), bar = document.getElementById('bar'), br = bar && !bar.hidden && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect() : null;
    const pr = P.getBoundingClientRect(), body = P.querySelector('.panel-body');
    const btns = [...P.querySelectorAll(sel || 'button')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
    const small = btns.filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map((b) => (b.id || b.className) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height));
    const clip = btns.filter((b) => b.scrollWidth > b.clientWidth + 2).map((b) => b.id || b.textContent.trim().slice(0, 20));
    return { pr: [pr.top, pr.bottom].map(Math.round), br: br ? [br.top, br.bottom].map(Math.round) : null, ih: innerHeight, underBar: br ? pr.bottom > br.top + 1 : false, inView: pr.left >= 0 && pr.right <= innerWidth && pr.top >= 0 && pr.bottom <= innerHeight, small, clip, hscroll: document.documentElement.scrollWidth > innerWidth || (body && body.scrollWidth > body.clientWidth + 2) };
  }, sel);
  await ev(() => window.__paw.dw.book()); await t.until(() => !!document.querySelector('#modal .dw-bookpop'), null, 3000); await shot('P_book');
  let fp = await FIT();
  ok(!fp.underBar && fp.inView && !fp.small.length && !fp.clip.length && !fp.hscroll, 'the Sketchbook fits: ' + JSON.stringify(fp));
  ok(await ev(() => { const t = [...document.querySelectorAll('#modal .dw-tile')].map((x) => x.getBoundingClientRect()); return t.length === 8 && Math.abs(t[0].top - t[3].top) < 2 && t[4].top > t[0].bottom; }), 'phone: the 8 pages are 4 a row');
  await t.p.click('#modal [data-dwpage="0"]'); await t.until(() => !!document.querySelector('#modal .dw-menupop'), null, 3000); await shot('P_menu');
  fp = await FIT(); ok(!fp.underBar && fp.inView && !fp.small.length && !fp.clip.length && !fp.hscroll, 'the page menu fits (two dogs): ' + JSON.stringify(fp));
  await t.p.click('#dwRedraw'); await t.until(() => !!document.querySelector('#modal .dw-drawpop'), null, 3000); await t.sleep(900); await shot('P_draw'); // the sheet's pop-in has settled (a busy machine)
  const PD = await ev(() => {
    const can = document.getElementById('dwCan').getBoundingClientRect(), cr = [...document.querySelectorAll('#dwPal [data-dwcr]')].map((b) => b.getBoundingClientRect());
    const inV = (r) => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
    const btns = [...document.querySelectorAll('#modal .panel button')].filter((b) => b.getClientRects().length);
    return { side: Math.round(can.width), canIn: inV(can), crIn: cr.length === 8 && cr.every(inV), small: btns.filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map((b) => b.className + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)), allIn: btns.every((b) => inV(b.getBoundingClientRect())), bar: getComputedStyle(document.getElementById('bar')).display,
      room: [...document.querySelectorAll('.dw-tools .dw-tool')].map((b) => { const l = b.querySelector('.dw-tl').getBoundingClientRect(), r = b.getBoundingClientRect(); return Math.round(r.bottom - l.bottom); }) };
  });
  ok(PD.canIn && PD.crIn && PD.side >= 260 && PD.allIn && !PD.small.length, 'the drawing screen: the canvas (' + PD.side + ' px) and all 8 crayons fully in view, every button in view and 44 px or more: ' + JSON.stringify([PD.small, PD.canIn, PD.crIn, PD.allIn]));
  ok(PD.bar === 'none', 'the phone bar steps aside while drawing (nothing under it)');
  // art review (V236.md 18.3, 18.4): the little live bandana in the Bandana / Flag row (no extra height), hidden on the Flag tab; the stamps are doodles
  const PG = await ev(() => { const b = document.getElementById('dwBPrev'), r = b.getBoundingClientRect(), ch = document.querySelector('.dw-chips').getBoundingClientRect(); return { svg: !!b.querySelector('svg'), row: r.top >= ch.top - 8 && r.bottom <= ch.bottom + 8, inV: r.right <= innerWidth && r.left >= 0, vis: getComputedStyle(b).visibility }; });
  await t.p.click('[data-dwitem="1"]'); await t.sleep(100);
  const PG2 = await ev(() => getComputedStyle(document.getElementById('dwBPrev')).visibility); await t.p.click('[data-dwitem="0"]');
  ok(PG.svg && PG.row && PG.inV && PG.vis === 'visible' && PG2 === 'hidden', 'phone: the little bandana sits in the Bandana / Flag row, in view, and hides (keeping its place) on the Flag tab: ' + JSON.stringify([PG, PG2]));
  await ev(() => window.__paw.dw.stampKey('heart')); await t.sleep(100);
  ok(await ev(() => { const b = [...document.querySelectorAll('#dwPal [data-dwstamp] svg')]; return b.length === 4 && b.every((s) => !s.querySelector('rect') && s.querySelector('path,circle,ellipse')); }), 'the four stamp buttons are crayon doodles, not 3 x 3 squares');
  await ev(() => window.__paw.dw.tool('crayon'));

  ok(PD.room.length === 5 && PD.room.every((g) => g >= 4), 'the tool labels keep a few px from the bottom edge of their buttons: ' + PD.room.join());
  // a finger drag on the phone (touch): the pointer events paint
  const pb = await t.p.locator('#dwCan').boundingBox();
  await ev(() => { window.__paw.dw.pick(4); }); await t.p.touchscreen.tap(pb.x + pb.width * 0.95, pb.y + pb.height * 0.95);
  ok((await ev(() => window.__paw.dw.ed().cells[63])) === '4', 'a finger tap on the phone colours the cell');
  await ev(() => window.__paw.dw.tool('mirror')); await t.sleep(150); await shot('P_draw_mirror');
  const PD2 = await ev(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), inV = (x) => x.top >= 0 && x.bottom <= innerHeight; return [inV(r('#dwCan')), inV(r('#dwDone')), [...document.querySelectorAll('#dwPal [data-dwcr]')].every((b) => inV(b.getBoundingClientRect()))]; });
  ok(PD2.every(Boolean), 'with Mirror on (the note shows) everything still fits');
  await t.p.click('#dwTryBtn'); await t.sleep(300); await shot('P_tryon');
  ok(await ev(() => { const r = document.getElementById('dwTry').getBoundingClientRect(); return !document.getElementById('dwTry').hidden && r.width > 200 && !!document.querySelector('#dwTry svg'); }), 'Try on shows the yard window in place of the canvas');
  await t.p.click('#dwTryBtn'); await t.closeX();
  ok(await ev(() => getComputedStyle(document.getElementById('bar')).display !== 'none'), 'the phone bar is back once the drawing screen closes');
  // code review 10 and the phone review (V236.md 17): the code sheet with an 11- and a 42-character code, typed and from a friend's link: the whole
  // code in view in the field, Keep it, Try on and Not now in view above the phone bar, nothing scrolls; the share sheet (Post and Story): the
  // switches, the privacy note and Share in view, nothing scrolls. In English, German and Japanese (the long title and the long note)
  const long = await ev(() => { const a = []; for (let i = 0; i < 64; i++) a.push((i * 5 + (i >> 3)) % 8); return window.__paw.dw.enc(a.join(''), 0); });
  const inView = (sels) => ev((sels) => { const bar = document.getElementById('bar'), br = bar && getComputedStyle(bar).display !== 'none' && bar.getClientRects().length ? bar.getBoundingClientRect() : null;
    return [...document.querySelectorAll(sels)].filter((b) => b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(), e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
      return r.top >= 0 && r.bottom <= innerHeight && (!br || r.bottom <= br.top + 1) && !!e && (e === b || b.contains(e)) ? '' : (b.id || b.className) + ' ' + Math.round(r.top) + '-' + Math.round(r.bottom); }).filter(Boolean); }, sels);
  const fitP = async (lang) => {
    for (const [c, nm, sent] of [[hcodeP, 'code', false], [long, 'code42', false], [hcodeP, 'code_sent', true], [long, 'code42_sent', true]]) {
      await ev(([c, sent]) => { document.getElementById('toasts').innerHTML = ''; window.__paw.dw.open(window.__paw.dw.show(c), sent ? { sent: true } : undefined); }, [c, sent]); await t.until(() => !!document.querySelector('#dwRes .dw-stage'), null, 4000); await shot('P_' + lang + '_' + nm);
      fp = await FIT();
      const PC = await ev(() => { const f = document.getElementById('dwCodeIn'), b = document.querySelector('#modal .panel-body'); return { len: f.value.length, whole: f.scrollHeight <= f.clientHeight + 2 && f.scrollWidth <= f.clientWidth + 2, scroll: b.scrollHeight - b.clientHeight, foot: !!document.querySelector('#modal .panel > .foot #dwKeep') }; });
      const off = await inView('#dwKeep, #dwTryOther, #dwNotNow, #dwCodeIn');
      ok(!fp.underBar && fp.inView && !fp.small.length && !fp.clip.length && !fp.hscroll && PC.whole && PC.scroll <= 1 && PC.foot && !off.length, `${lang}: the code sheet (${sent ? 'from a link' : 'typed'}) with a ${c.length}-character code fits: the whole code in the field, Keep it, Try on and Not now in the footer and in view, no scrolling: ` + JSON.stringify([PC, off, fp]));
      // phone review 8: a code breaks only at its dashes, never inside a group of four
      const LB = await ev(() => { const f = document.getElementById('dwCodeIn'), cs = getComputedStyle(f), d = document.createElement('div'); d.style.cssText = `position:absolute;visibility:hidden;width:${f.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)}px;font:${cs.font};letter-spacing:${cs.letterSpacing};white-space:pre-wrap;word-break:${cs.wordBreak};overflow-wrap:${cs.overflowWrap};text-transform:uppercase`; d.textContent = f.value; document.body.appendChild(d);
        const tn = d.firstChild, lines = []; let top = null, s = ''; for (let i = 0; i < f.value.length; i++) { const rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + 1); const y = Math.round(rg.getBoundingClientRect().top); if (top !== null && y !== top) { lines.push(s); s = ''; } top = y; s += f.value[i]; } lines.push(s); d.remove(); return lines; });
      ok(LB.slice(0, -1).every((l) => l.endsWith('-')), `${lang}: the code in the field breaks only after a dash: ` + LB.join(' | '));
      await closeAll();
    }
    for (const sz of ['feed', 'story']) {
      await ev(() => { document.getElementById('toasts').innerHTML = ''; window.__paw.dw.share(0); }); await t.until(() => !!document.querySelector('#modal .sh-img'), null, 12000);
      await ev((sz) => { const b = document.querySelector(`#modal [data-shsize="${sz}"]`); if (b.getAttribute('aria-pressed') !== 'true') b.click(); }, sz); await t.until(() => !!document.querySelector('#modal .sh-img') && !document.querySelector('#modal .sh-busy'), null, 12000);
      await shot('P_' + lang + '_share_' + sz);
      fp = await FIT();
      const PS = await ev(() => { const n = document.querySelector('#modal .sh-note').getBoundingClientRect(), f = document.querySelector('#modal .panel .foot').getBoundingClientRect(), b = document.querySelector('#modal .panel-body'), pv = document.querySelector('#modal .sh-prev').getBoundingClientRect(); return { note: n.bottom <= f.top + 1, scroll: b.scrollHeight - b.clientHeight, prev: Math.round(pv.height) }; });
      const off = await inView('#shGo, [data-shsize], #shName, #dwCodeSw, .sh-note');
      ok(!fp.underBar && !fp.small.length && !fp.clip.length && !fp.hscroll && PS.note && PS.scroll <= 1 && !off.length && PS.prev >= 150, `${lang}: the share sheet (${sz === 'feed' ? 'Post' : 'Story'}) with Show the code fits: the switches, the privacy note and Share in view, nothing scrolls, the preview ${PS.prev} px: ` + JSON.stringify([PS, off, fp]));
      await ev(() => { const b = document.querySelector('#modal [data-shsize="feed"]'); if (b.getAttribute('aria-pressed') !== 'true') b.click(); });
      await closeAll();
    }
  };
  await fitP('en');
  // phone review 5: Copy code answers on the button itself, Put on and Fly in the menu; no toasts wait under the sheet
  await ev(() => { document.getElementById('toasts').innerHTML = ''; window.__paw.dw.page(0); }); await t.until(() => !!document.getElementById('dwCopy'), null, 3000);
  await t.p.click('#dwCopy');
  ok(await t.until(() => { const b = document.getElementById('dwCopy'); return !!b && b.classList.contains('dw-on') && /Copied/.test(b.textContent) && !!b.querySelector('.dw-tk'); }, null, 3000), 'phone review 5: Copy code says "Copied" with a tick on the button');
  ok(await t.until(() => { const b = document.getElementById('dwCopy'); return !!b && !b.classList.contains('dw-on') && /Copy code/.test(b.textContent); }, null, 4000), 'and turns back after 2 s');
  const bid = await ev(() => window.__paw.S.dogs.find((d) => d.name === 'Bartholomew').id);
  ok(await ev(() => /A friend can type this code to see it/.test((document.querySelector('#modal .dw-chint') || {}).textContent || '')), 'playtest P2a: the line under the code says what it is for');
  await t.p.click(`#modal [data-dwwear="${bid}"]`);
  ok(await t.until(() => /Bartholomew is wearing your drawing/.test((document.querySelector('#modal .dw-said') || {}).textContent || ''), null, 3000) && (await ev((id) => !!document.querySelector(`#modal [data-dwwear="${id}"][data-dwoff]`), bid)), 'Put on Bartholomew: the menu says so in place, and his button is now Take it off');
  ok(await ev(() => !!document.querySelector('#modal #dwFriend') && window.__paw.S.dw.fr === 1), 'playtest P2b: after the first Put on, a "Show a friend" chip, counted once in S.dw.fr');
  fp = await FIT(); const fsc = await ev(() => { const b = document.querySelector('#modal .panel-body'); return b.scrollHeight - b.clientHeight; });
  ok(!fp.underBar && fp.inView && !fp.small.length && !fp.clip.length && !fp.hscroll && fsc <= 1, 'the page menu (two dogs) with the line and the chip fits, nothing scrolls: ' + JSON.stringify([fsc, fp]));
  await shot('P_menu_friend');
  await t.p.click('#dwFriend'); ok(await t.until(() => !!document.querySelector('#modal .sh-pop'), null, 4000), 'Show a friend opens the share sheet');
  await closeAll(); await ev(() => window.__paw.dw.page(0)); await t.until(() => !!document.getElementById('dwFly'), null, 3000);
  await t.p.click('#dwFly');
  ok(await t.until(() => /flying in the yard/.test((document.querySelector('#modal .dw-said') || {}).textContent || '') && !!document.querySelector('#dwFly[data-dwoff]'), null, 3000), 'Fly on the flag: the menu says so in place, the button is now Take it down');
  ok(!(await ev(() => !!document.querySelector('#modal #dwFriend'))), 'the Show a friend chip comes once per save, not again after Fly');
  await closeAll(); await t.sleep(800);
  ok((await ev(() => document.querySelectorAll('#toasts .toast').length)) <= 1, 'closing the menu brings at most one toast');
  // phone review 13: after Done the first step is obvious, nothing forced
  const doneOn = async (i, flag) => {
    await ev(([i, flag]) => { document.getElementById('toasts').innerHTML = ''; window.__paw.dw.draw(i, { item: flag ? 1 : 0 }); }, [i, flag]); await t.until(() => !!document.querySelector('#dwCan'), null, 3000); await t.sleep(600);
    const b = await t.p.locator('#dwCan').boundingBox(); await ev(() => window.__paw.dw.pick(2)); await t.p.touchscreen.tap(b.x + b.width * 0.5, b.y + b.height * 0.2);
    await t.p.click('#dwDone'); await t.until(() => !!document.querySelector('#modal .dw-menupop'), null, 4000); await t.sleep(200);
    return ev(() => { const S = window.__paw.S, d = S.dog, first = document.querySelector('#dwMBtns > button'); return { neck: d.outfit.neck, band: S.dw.band[d.id], flag: S.dw.flag, said: (document.querySelector('#modal .dw-said') || {}).textContent || '', first: first ? (first.id || 'wear:' + first.dataset.dwwear) + (first.classList.contains('yes') ? ' yes' : '') : '', lead: d.id }; });
  };
  await ev(() => { const S = window.__paw.S; S.dog.outfit.neck = null; delete S.dw.band[S.dog.id]; });
  let R13 = await doneOn(4, false);
  ok(R13.neck === 'Doodle Bandana' && R13.band === 4 && /is wearing your drawing/.test(R13.said), 'Done from the Bandana chip with a bare neck: the leader puts it on, with a happy line: ' + JSON.stringify(R13));
  await t.p.click(`#modal [data-dwwear="${R13.lead}"][data-dwoff]`); await t.sleep(300);
  ok(await ev((id) => { const S = window.__paw.S; return S.dog.outfit.neck === null && S.dw.band[id] === undefined && !!document.querySelector(`#modal [data-dwwear="${id}"]:not([data-dwoff])`); }, R13.lead), 'Take it off is one tap: the neck is bare again');
  await closeAll(); await ev(() => { window.__paw.S.dog.outfit.neck = 'Red Bandana'; });
  R13 = await doneOn(5, false);
  ok(R13.neck === 'Red Bandana' && R13.band === undefined && R13.first === 'wear:' + R13.lead + ' yes' && !R13.said, 'with another neck item on: nothing is changed, Put on {name} comes first and raised: ' + JSON.stringify(R13));
  await closeAll();
  // V236.md 18.8: a flag that waits put away in a full yard says so kindly when a page goes on it
  const FW = await ev(() => { const P = window.__paw, r = P.S.decor['Doodle Flag'], o = r.out; r.out = false; const a = P.dw.flySaid(); r.out = true; const b = P.dw.flySaid(); r.out = o; return { a, b }; });
  ok(/comes out when your yard has room/.test(FW.a) && /flying in the yard/.test(FW.b), 'Fly says the flag waits for room when it is put away, and that it is flying when it is out: ' + JSON.stringify(FW));
  // final review 6: the "waiting for room" mark is in the save (S.dw.fw), so a waiting flag comes back out on any device; the old device mark is read once
  ok(await ev(() => { const c = window.__paw.dw.clean, a = { dw: { fw: 1, fp: 1 } }, b = { dw: { fw: 2, fp: 'x' } }; c(a); c(b); return a.dw.fw === 1 && a.dw.fp === 1 && b.dw.fw === 0 && b.dw.fp === 0; }), 'dwClean: S.dw.fw and S.dw.fp are 0 or 1');
  await ev(() => { const P = window.__paw, S = P.S; S.decor['Doodle Flag'].out = false; S.dw.fw = 1; S.dw.fp = 0; P.saveNow(); localStorage.setItem('pawhaven_prefs_v1', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('pawhaven_prefs_v1') || '{}'), { dwFlagAway: 0 }))); });
  await t.reloadKeepingSave(); await t.p.waitForSelector('#tContinue, #tPlay'); await t.p.click('#tContinue, #tPlay'); await t.untilMode('yard'); await hook();
  const FW2 = await t.until(() => { const S = window.__paw.S; return S.decor['Doodle Flag'].out && S.dw.fw === 0; }, null, 6000);
  ok(FW2, 'a flag waiting in the save (another device: no device mark) comes back out on the next yard visit, and the mark is cleared');
  await ev(() => { const P = window.__paw, S = P.S; S.decor['Doodle Flag'].out = false; S.dw.fw = 0; window.__paw.dw.prefs().dwFlagAway = 1; });
  const FW3 = await ev(() => { const P = window.__paw; P.dw.flagSettle(); return { out: P.S.decor['Doodle Flag'].out, fw: P.S.dw.fw, pref: 'dwFlagAway' in P.dw.prefs() }; });
  ok(FW3.out && FW3.fw === 0 && !FW3.pref, 'an older build\'s device mark (prefs.dwFlagAway) is read once: the waiting flag comes out, the mark is gone: ' + JSON.stringify(FW3));
  await ev(() => { const P = window.__paw, S = P.S; S.decor['Doodle Flag'].out = false; S.dw.fw = 0; P.dw.flagSettle(); });
  ok(await ev(() => !window.__paw.S.decor['Doodle Flag'].out), 'a flag the player put away stays away');
  // a flag the player places in Decorating keeps that spot (as every decoration there), even on top of another thing; the game never moves or hides it
  await t.home();
  const PM = await ev(() => { const P = window.__paw, S = P.S; S.decor['Bird Bath'] = { got: '2026-12-01', out: true, at: [420, 420] }; S.decor['Doodle Flag'].out = true; S.decor['Doodle Flag'].at = [292, 494]; S.dw.fp = 0; P.ho.place('Doodle Flag'); const at = P.ho.move('Doodle Flag', 424, 400); P.ho.done(); return { at, fp: S.dw.fp }; });
  await ev(() => window.__paw.go('map')); await t.untilMode('map'); await t.home(); await t.sleep(300);
  const PM2 = await ev(() => { const r = window.__paw.S.decor['Doodle Flag']; return { out: r.out, at: r.at, fp: window.__paw.S.dw.fp }; });
  ok(PM.fp === 1 && PM2.out && JSON.stringify(PM2.at) === JSON.stringify(PM.at), 'a flag the player moved onto the Bird Bath in Decorating stays there, out (S.dw.fp 1): ' + JSON.stringify(PM2));
  await ev(() => { const S = window.__paw.S; delete S.decor['Bird Bath']; S.decor['Doodle Flag'].at = [292, 494]; S.dw.fp = 0; });
  // art review (V236.md 18.5): the flag is seen whole in the first home view at 360 x 640 and 390 x 844, above the phone bar, clear of the place buttons
  for (const [w, h] of [[360, 640], [390, 844]]) {
    await t.p.setViewportSize({ width: w, height: h }); await t.home(); await t.sleep(500);
    const FV = await ev(() => { const g = document.querySelector('#decorG [data-decor="Doodle Flag"] svg') || document.querySelector('#decorG [data-decor="Doodle Flag"]'), r = g.getBoundingClientRect(), bar = document.getElementById('bar').getBoundingClientRect(), v = document.getElementById('view').getBoundingClientRect();
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, pb = [...document.querySelectorAll('[data-pb]')].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect());
      return { r: [r.left, r.top, r.right, r.bottom].map(Math.round), whole: r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= Math.min(v.bottom, bar.top), btn: pb.some((b) => hit(b, r)), at: window.__paw.S.decor['Doodle Flag'].at }; });
    ok(FV.whole && !FV.btn, `the Doodle Flag is whole in the first home view at ${w} x ${h}, above the phone bar and clear of the place buttons: ` + JSON.stringify(FV));
  }
  await t.p.setViewportSize({ width: 360, height: 640 }); await t.home(); await t.sleep(500);
  R13 = await doneOn(6, true);
  ok(R13.flag === 0 && R13.first === 'dwFly yes' && !R13.said, 'from the Flag chip while another page flies: Fly on the flag comes first and raised: ' + JSON.stringify(R13));
  await closeAll(); await ev(() => { window.__paw.S.dw.flag = -1; });
  R13 = await doneOn(7, true);
  ok(R13.flag === 7 && /flying in the yard/.test(R13.said), 'from the Flag chip with no page flying: it flies, with a happy line: ' + JSON.stringify(R13));
  await t.p.click('#dwFly[data-dwoff]'); await t.sleep(300);
  ok((await ev(() => window.__paw.S.dw.flag)) === -1, 'Take it down is one tap');
  await closeAll();
  for (const lang of ['de', 'ja']) {
    if (t.ctx) await t.ctx.close();
    await t.newGame({ prefs: PREFS, device: 'iPhone 15', lang }, { coins: 1000 });
    await t.p.setViewportSize({ width: 360, height: 640 }); await t.sleep(500); await hook();
    t.p.on('pageerror', (e) => errs.push(e.message));
    await ev((HEART) => { const P = window.__paw, S = P.S; P.dw.give(); S.dw.pg[0] = { c: HEART, k: 0, f: 0 }; S.dw.pg[2] = { c: HEART.replace(/5/g, '6'), k: 1, f: 1 }; }, HEART);
    await fitP(lang);
  }
  // computer screenshots for the review (desktop 1280 x 720)
  if (SHOTS) {
    if (t.ctx) await t.ctx.close();
    await t.newGame({ prefs: PREFS }); await hook();
    await ev((HEART) => { const P = window.__paw, S = P.S; P.dw.give(); S.dw.pg[0] = { c: HEART, k: 0, f: 0 }; S.dw.pg[2] = { c: HEART.replace(/5/g, '6'), k: 1, f: 1 }; P.dw.wear(S.dog.id, 0); P.dw.fly(0); }, HEART);
    await closeAll(); await shot('D_yard'); await ev(() => window.__paw.dw.book()); await shot('D_book'); await ev(() => window.__paw.dw.page(0)); await shot('D_menu');
    await ev(() => window.__paw.dw.draw(0)); await shot('D_draw'); await t.p.click('#dwTryBtn'); await shot('D_tryon'); await closeAll();
    await ev((c) => window.__paw.dw.open(c), hcodeP); await t.until(() => !!document.querySelector('#dwRes .dw-stage'), null, 4000); await shot('D_code'); await closeAll();
    const png = await ev(async () => { const b = await window.__paw.sh.draw({ size: 'feed', dw: { page: 0, code: true }, outfit: Object.assign({}, window.__paw.S.dog.outfit, { neck: 'Doodle Bandana' }) }); const r = new FileReader(); return new Promise((res) => { r.onload = () => res(r.result); r.readAsDataURL(b); }); });
    fs.writeFileSync(path.join(SHOTS, 'F_picture_feed.png'), Buffer.from(png.split(',')[1], 'base64'));
    const png2 = await ev(async () => { const b = await window.__paw.sh.draw({ size: 'story', dw: { page: 2, code: true }, outfit: Object.assign({}, window.__paw.S.dog.outfit, { neck: 'Doodle Bandana' }) }); const r = new FileReader(); return new Promise((res) => { r.onload = () => res(r.result); r.readAsDataURL(b); }); });
    fs.writeFileSync(path.join(SHOTS, 'F_picture_story.png'), Buffer.from(png2.split(',')[1], 'base64'));
  }
  ok(!errs.length, 'no page errors in the suite' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
}, { timeout: 600000 });
