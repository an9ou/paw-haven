// v2.34 "Nice City" (V234.md 10): Rosa's stalls on the Nice City Boardwalk, a permanent place, open all year from town level 5.
//   W  the words and <text> checks (plain node first: the 25 rows' texts, every nc.* / ks.*nicecity / nw.v234.* key in all 12 languages, the art files)
//   A  migration: S.nc defaults, additive, S.v 1, a save standing there reloads there; off (no prefs.ncTest): no place, no map building, nothing sold
//   B  tables: the 19 coin rows and the 6 pack rows; none in a normal shop, a Festive Market, Baker Bea's stall, a level or Bond list, a favourite
//   C  the place: every date, beside an open Festive Market, the level-5 lock, the level-5 card, the travel walk, the five stall buttons, no date on the sign
//   D  buying: each coin item once, treats stack, not enough coins, Bond locks, trackAct shop 'nicecity', S.nc.bought
//   E  toys: the flamingo and the pineapple play their base games inside FF_CAPS.toys, the beach ball is ball play at 2 a return, the nap +10% once
//   F  letters and words: Gerald's letter once, the welcome toast once, the NEWS entry (part E)
//   G  the Kind shop pack (part D); eleven looks since v2.35.1
//   H  v2.35.1 "More Nice City" (V234.md 5b): the five new looks in the Looks tab, a coin buy, the Wardrobe and the dog; a pack owner's old save gets them
//   P  phone (iPhone 15 at 360 x 640): the place, every stall sheet and the confirm sheet: nothing under the phone bar, 44 px taps, the sign on its board
// Rows marked [art] are only meaningful once world/pawart_world_n.js (part C) and the dog drawings (part B) are in; before that they check the fallbacks.
// NC_SHOTS=<dir> writes desktop and phone screenshots there (never into the repo).
const { run, URL } = require('./test_lib'); const path = require('path'); const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.NC_SHOTS || null;
const PREFS = { ncTest: true };
const LV = { ncTest: true, ms2Test: true, lvTest: true };
const COIN = { // V234.md 2: name -> [kind, price, Bond, slot]
  'Flamingo Suit': ['clothes', 1800, 2, 'body'], 'Palm Tree Hat': ['clothes', 1200, 1, 'head'], 'Neon Sweatband': ['clothes', 1000, 1, 'head'], 'Beach Towel Poncho': ['clothes', 1400, 1, 'body'], 'Sunset Bandana': ['clothes', 1000, 1, 'neck'],
  'Neon Palm Sign': ['decor', 2000, 2, 'wall'], 'Sunset Deckchair': ['decor', 1500, 2, 'floor'], 'Felt Palm Tree': ['decor', 1400, 1, 'floor'], 'Little Boombox': ['decor', 1200, 1, 'floor'], 'Plastic Flamingo Pair': ['decor', 1000, 1, 'floor'], 'Coconut Water Bowl': ['decor', 1000, 1, 'floor'],
  'Squeaky Flamingo': ['toys', 1000, 1], 'Pineapple Plush': ['toys', 1000, 1], 'Sunset Beach Ball': ['toys', 1200, 1],
  'Sunset Bungalow': ['houses', 4000, 3], 'Surfboard Bed': ['beds', 2000, 1], 'Flamingo Float Bed': ['beds', 2500, 2],
  'Frozen Mango Pops': ['food', 12, 1], 'Banana Palm Biscuits': ['food', 10, 1]
};
const PACK = { 'Flamingo Shirt': 'body', 'Neon Windbreaker': 'body', 'Neon Sun Visor': 'head', 'Sunset Shades': 'eyes', 'Paper Flower Lei': 'neck', 'Little Pool Slides': 'feet',
  // v2.35.1 "More Nice City" (V234.md 5b): five more in the same pack, eleven in all
  'Pastel Blazer': 'body', 'Aviator Shades': 'eyes', 'Gold Chain Collar': 'neck', 'Palm Bucket Hat': 'head', 'Palm Bomber Jacket': 'body' };
const MORE = ['Pastel Blazer', 'Aviator Shades', 'Gold Chain Collar', 'Palm Bucket Hat', 'Palm Bomber Jacket'];
const WORDS = /\bvice\b|ocean drive|ocean beach|washington beach|starfish island|little havana|little haiti|prawn island|leaf links|escobar|malibu|flash fm|wave 103|emotion 98|v-rock|fever 105|wildstyle|lucia|jason|tommy|wanted|heist|\bgun|pistol|rifle|weapon|crime|criminal|police|\bcops?\b|robbery|\brob\b|steal|stolen|chase|\bgangs?\b|cash|money bag|casino|\bbet\b|gambl|cocktail|beer|wine|\brum\b|tequila|margarita|mojito|cigar|cigarette|smok/i;
const TOXIC = /chocolate|cocoa|grape|raisin|onion|garlic|xylitol|alcohol|coffee|macadamia|avocado|nutmeg/i;
// a tip says the thing is left out: no, not, never in English, and the same words in the other Latin-script tables (fr sans / pas, id tanpa / tidak, de ohne / nicht / kein, es sin, pt sem / não)
const NOT = /(^|[^\p{L}])(no|none|not|never|sans|pas|tanpa|tidak|ohne|nicht|keine?|sin|sem|não)(?![\p{L}])/iu;
const FRANCHISE = /grand theft auto|\bgta\s?\d*\b|vice city|rockstar games|\brockstar\b|leonida|los santos|liberty city|vinewood|vercetti|pricedown/i;

// ---------------- W, the plain node part: no browser ----------------
function wordsNode() {
  const out = { fails: [], n: 0 };
  const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const lits = (line) => { const r = []; const re = /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g; let m; while ((m = re.exec(line))) r.push((m[1] != null ? m[1] : m[2]).replace(/\\'/g, "'")); return r; };
  // the 25 rows (and the six decorations in 61_nicecity.js): every string on a row line
  const rowFiles = ['game/src/00_core.js', 'game/src/12_popups_beds_map_snacks_potty.js', 'game/src/61_nicecity.js'];
  const texts = []; // [where, text, isTip]
  rowFiles.forEach((f) => rd(f).split('\n').forEach((line, i) => {
    if (!/nc: true|ks: 'nicecity'/.test(line) || /^\s*\/\//.test(line)) return;
    const tip = (/tip: '((?:[^'\\]|\\.)*)'/.exec(line) || [])[1] || '';
    lits(line).forEach((s) => texts.push([f + ':' + (i + 1), s, s === tip.replace(/\\'/g, "'")]));
  }));
  // the English defaults of the new keys (nc.*, mod.toys.nc_*), in the game file and the toy module
  [['game/src/61_nicecity.js', /tt\('(nc\.[a-z_]+)', ('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g], ['mods/toys.js', /LT\('(mod\.toys\.nc_[a-z_]+)', ('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g]].forEach(([f, re]) => {
    const src = rd(f); let m; while ((m = re.exec(src))) texts.push([f + ' ' + m[1], m[2].slice(1, -1), false]);
  });
  // every nc.* / ks.*nicecity / nw.v234.* key and the rows' data keys in the 12 language tables
  const names = Object.keys(COIN).concat(Object.keys(PACK)), tid = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const ids = new Set(names.map(tid));
  const I = path.join(ROOT, 'game/i18n'); fs.readdirSync(I).filter((f) => /\.json$/.test(f)).forEach((f) => {
    let J = {}; try { J = JSON.parse(fs.readFileSync(path.join(I, f), 'utf8')); } catch (e) { out.fails.push(f + ' does not parse'); return; }
    Object.keys(J).forEach((k) => {
      const dm = /^data\.[a-z_]+\.([a-z0-9_]+)\.(n|perk|note|story|tip)$/.exec(k);
      if (/^nc\.|^ks\.[a-z_]*nicecity|^nw\.v234\.|^nw\.v2351\.|^mod\.toys\.nc_/.test(k) || (dm && ids.has(dm[1]))) texts.push([f + ' ' + k, String(J[k]), !!(dm && dm[2] === 'tip')]);
    });
  });
  texts.forEach(([w, s, tip]) => {
    out.n++;
    if (WORDS.test(s)) out.fails.push(`${w}: a word from the IP or nothing-bad list: "${s.slice(0, 90)}"`);
    if (FRANCHISE.test(s)) out.fails.push(`${w}: a franchise name: "${s.slice(0, 90)}"`);
    if (TOXIC.test(s) && !(tip && NOT.test(s))) out.fails.push(`${w}: a toxic food outside a tip that leaves it out: "${s.slice(0, 90)}"`);
  });
  // the art files of this set hold no <text> (the game writes the only words)
  const art = 'world/pawart_world_n.js'; out.art = fs.existsSync(path.join(ROOT, art));
  if (out.art && /<text\b/.test(rd(art))) out.fails.push(art + ' holds a <text>');
  return out;
}

run('v234_nicecity', async (t) => {
  const { ok, sec, ev } = t; const errs = [];
  const shot = async (name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await t.sleep(400); await t.p.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const fresh = async (o, patch) => {
    await t.newGame(Object.assign({ prefs: PREFS, map215: true }, o || {}), Object.assign({ bond: { level: 8, pts: 1600 }, coins: 50000 }, patch || {}));
    t.p.on('pageerror', (e) => errs.push(e.message));
    await t.until(() => !!(window.__paw && window.__paw.nc && window.__paw.lv && window.__paw.mp && window.__paw.bl), null, 8000); await ev(() => window.__paw.nc.sync());
    if ((o && o.prefs && o.prefs.fmTest)) { await t.until(() => !!window.__paw.fm, null, 8000); await ev(() => window.__paw.fm.sync()); }
  };
  const clearToasts = () => ev(() => { document.getElementById('toasts').innerHTML = ''; window.__toasts.length = 0; });
  const shopNames = async (k, tabAttr, tabs) => { // every item name a normal shop lists, tab by tab (the v2171_market helper)
    const out = [];
    await ev(() => { document.getElementById('toasts').innerHTML = ''; });
    for (const tab of tabs) {
      await t.p.click(`#placeBtns [data-sh="${k}"]`); await t.p.waitForSelector('#modal .shopgrid');
      if (tab) { await t.p.click(`#modal [${tabAttr}="${tab}"]`); await t.sleep(250); }
      out.push(...(await ev(() => [...document.querySelectorAll('#modal .sitem')].map((x) => x.dataset.n || ((x.querySelector('b') || {}).textContent || '').trim()))));
      await t.closeX(); await t.modalGone();
    }
    return out;
  };
  const buy = async (cat, n, o) => { // open the stall, buy n (q for treats), answer "Wear it?"
    o = o || {};
    await ev((c) => window.__paw.nc.sheet(c), cat); await t.until((n) => !!document.querySelector(`#modal .nc-pop .nc-card[data-n="${n}"] [data-ncbuy]`), n, 4000);
    await ev((n) => document.querySelector(`#modal .nc-card[data-n="${n}"] [data-ncbuy]`).click(), n);
    await t.p.waitForSelector('.buybox .bb-yes', { timeout: 4000 }).catch(() => {});
    if (o.q) { await t.p.fill('.bb-in', String(o.q)); await t.until((q) => document.querySelector('.bb-in').value === String(q), o.q); }
    if (o.poor) await ev(() => { window.__paw.S.coins = 3; });
    await ev(() => { const b = document.querySelector('.buybox .bb-yes'); if (b) b.click(); });
    await t.sleep(350);
    if (cat === 'clothes') { await t.until(() => [...document.querySelectorAll('#modal button')].some((b) => /^(Wear it|Later)$/.test(b.textContent.trim())), null, 2500); await ev((w) => { const l = [...document.querySelectorAll('#modal button')].find((b) => b.textContent.trim() === (w ? 'Wear it' : 'Later')); if (l) l.click(); }, !!o.wear); await t.sleep(250); }
  };

  /* ---------------- W (plain node) ---------------- */
  sec('W. the words: no IP names, nothing bad, no toxic food; no <text> in the art (plain node)');
  {
    const W = wordsNode();
    ok(W.n >= 60 && !W.fails.length, `${W.n} Nice City strings (rows, nc.* keys, the 12 language tables) are clean` + (W.fails.length ? ': ' + W.fails.slice(0, 6).join(' | ') : ''));
    console.log('  note: world/pawart_world_n.js ' + (W.art ? 'is in: its source holds no <text>' : 'is not drawn yet (part C): the art rows of W and B check the fallbacks'));
  }

  /* ---------------- A ---------------- */
  sec('A. off for the older suites: no place, no map building, nothing sold');
  await t.newGame({ map215: true });
  ok(await t.until(() => !!(window.__paw && window.__paw.nc), null, 8000) && !(await ev(() => window.__paw.nc.on())), 'the hook exists, Nice City is off without prefs.ncTest');
  ok(await ev(() => !window.__paw.nc.sync() && !window.__paw.mp.row('nicecity') && !window.__paw.nc.mapSpot() && !window.__paw.lv.UNLOCK['place:nicecity']), 'no PLACES.nicecity, no map building, no level row');
  ok(await ev(() => !window.__paw.nc.sheet('decor') && !document.querySelector('#modal .nc-pop')), 'no stall sheet opens');
  await ev(() => window.__paw.go('map')); await t.sleep(1500);
  ok(await ev(() => !document.querySelector('.mb[data-area="nicecity"]')), 'the map has no boardwalk');
  await t.ctx.close();

  sec('A. migration: an old save gets S.nc and nothing else changes; S.v 1; a save standing there reloads there');
  await fresh();
  {
    const M = await ev(() => {
      const P = window.__paw, S = JSON.parse(JSON.stringify(P.S)); delete S.nc; const before = JSON.stringify(Object.assign({}, S, { lastReal: 0 }));
      const m = P.fw.migrate(JSON.parse(JSON.stringify(S))), nc = m.nc; delete m.nc; const after = JSON.stringify(Object.assign({}, m, { lastReal: 0 }));
      const junk = P.nc.migrate({ nc: [1, 2] }).nc, half = P.nc.migrate({ nc: { seen: '2026-12-01', extra: 7 } }).nc;
      const A = JSON.parse(before), B = JSON.parse(after), diff = Object.keys(Object.assign({}, A, B)).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k]));
      return { v: m.v, nc, same: before === after, diff, junk, half, live: P.S.nc };
    });
    ok(M.v === 1 && JSON.stringify(M.nc) === JSON.stringify({ seen: '', letter: '', bought: 0 }) && !M.diff.length, 'migrate(): S.nc = { seen: "", letter: "", bought: 0 }, S.v 1, every other field the same' + (M.diff.length ? ': ' + M.diff.join(', ') : '') + ' ' + JSON.stringify([M.v, M.nc]));
    ok(JSON.stringify(M.junk) === '{"seen":"","letter":"","bought":0}' && M.half.seen === '2026-12-01' && M.half.extra === 7 && M.half.bought === 0, 'wrong types get defaults, a kept field and an unknown one stay (additive)');
    ok(M.live && M.live.seen === '' && M.live.bought === 0, 'a new save has S.nc from freshState');
    await ev(() => { const P = window.__paw; P.S.place = 'nicecity'; P.saveNow(); }); const json = await ev(() => localStorage.getItem('pawhaven_proto_v1'));
    await t.ctx.close(); await t.mk({ prefs: PREFS, map215: true, storage: { pawhaven_proto_v1: json } }); await t.p.goto(URL); await t.p.waitForSelector('#tContinue'); await t.p.click('#tContinue'); await t.untilMode('yard');
    t.p.on('pageerror', (e) => errs.push(e.message));
    const s2 = await t.S();
    ok(s2.v === 1 && s2.place === 'nicecity' && s2.nc && s2.nc.bought === 0, 'after a reload: still at the boardwalk, S.v 1, S.nc kept');
    await t.ctx.close();
  }

  /* ---------------- B ---------------- */
  sec('B. the tables: 19 coin rows (fest nicecity, nc) and 11 pack rows (ks nicecity, reward) as in V234.md 2 and 5b');
  await fresh({ prefs: Object.assign({ fmTest: true, fmDate: '2026-12-05' }, LV), ground: true });
  {
    const T = await ev(() => window.__paw.nc.tables());
    const all = [].concat(T.clothes, T.toys, T.houses, T.beds, T.food, T.decor);
    const coin = all.filter((x) => x.nc), pack = T.clothes.filter((x) => x.ks === 'nicecity');
    const bad = Object.keys(COIN).filter((n) => { const r = coin.find((x) => x.n === n), [k, pr, b, sl] = COIN[n]; if (!r || r.fest !== 'nicecity' || r.price !== pr || (r.bond || 1) !== b) return true; if (k === 'clothes' && r.slot !== sl) return true; if (k === 'decor' && (r.zone !== sl || r.room !== 'yard' || r.kind !== 'decor' || r.at[0] < 140 || r.at[0] + r.at[2] > 912)) return true; return false; });
    ok(coin.length === 19 && !bad.length, `the 19 coin rows with their prices, Bond and slots (${coin.length})` + (bad.length ? ': ' + bad.join(', ') : ''));
    const pb = Object.keys(PACK).filter((n) => { const r = pack.find((x) => x.n === n); return !r || r.slot !== PACK[n] || r.price !== 0 || r.bond !== 1 || !r.reward || r.fest || r.nc; });
    ok(pack.length === 11 && !pb.length, 'the eleven Nice City Sunset looks (v2.35.1: six + five): ks nicecity, reward, price 0, Bond 1, in their slots' + (pb.length ? ': ' + pb.join(', ') : ''));
    ok(all.filter((x) => x.perk || x.note || x.story).every((x) => /^[A-Z+]/.test(x.perk || x.note || x.story)) && T.food.every((f) => (f.tip.match(/\. /g) || []).length === 1 && /\.$/.test(f.tip)), 'every row has its text; the two treats a two-sentence tip');
    ok(T.decor.find((x) => x.n === 'Neon Palm Sign').lit && T.houses[0].hd === 3 && T.houses[0].comfort === 0.3 && T.beds.every((b) => b.bonus === 0.1) && T.food.find((f) => f.n === 'Frozen Mango Pops').cold, 'the sign glows, the bungalow has hd 3 and comfort 0.30, the beds +10%, the pops are cold');
    const HC = await ev(() => { const P = window.__paw, S = P.S, d0 = S.dogs, h0 = S.house, inv = S.inv.houses.slice(); if (!S.inv.houses.includes('Sunset Bungalow')) S.inv.houses.push('Sunset Bungalow'); S.dogs = [d0[0], d0[0]]; S.house = 'Cardboard Box'; const two = P.nc.move('Sunset Bungalow'); S.dogs = [d0[0], d0[0], d0[0]]; S.house = 'Cardboard Box'; const three = P.nc.move('Sunset Bungalow'); S.dogs = d0; S.house = h0; S.inv.houses = inv; return { cap: P.nc.cap('Sunset Bungalow'), two, three }; });
    ok(HC.cap === 2 && HC.two === 'Sunset Bungalow' && HC.three === 'Cardboard Box', 'the Sunset Bungalow fits 2 (HOUSE_CAP): 2 dogs move in, 3 dogs are told it only fits 2: ' + JSON.stringify(HC));
    ok(await ev(() => { const P = window.__paw, I = P.nc.items0; return ['decor', 'clothes', 'homes', 'toys', 'treats'].every((c) => P.nc.items(c).map((x) => x.n).join() === I[c].join()) && P.nc.all().length === 19; }), 'the stall lists all 19 in five stalls, in the table order');
    ok(await ev(() => !window.__paw.nc.festOn()) && !(await ev(() => window.__paw.nc.stall())).some((n) => COIN[n]), "festOn('nicecity') is never set, so Baker Bea's stall never lists one");
    const fmAll = await ev(() => [].concat(...window.__paw.fm.markets.map((m) => [].concat(...Object.values(m.items)))));
    const fmDates = await ev(() => { const F = window.__paw.fm, out = []; ['2026-10-27', '2026-11-25', '2026-12-05', '2026-12-28', '2027-01-03'].forEach((d) => { F.date(d); ['decor', 'clothes', 'homes', 'toys', 'treats'].forEach((c) => F.items(c).forEach((x) => out.push(x.n))); }); F.date('2026-12-05'); return out; });
    ok(!fmAll.concat(fmDates).some((n) => COIN[n] || PACK[n]), 'no Festive Market lists one, on any date');
    const lvIds = await ev(() => window.__paw.lv.rows().map((r) => r.id)), bondT = await ev(() => { const P = window.__paw, o = []; for (let L = 1; L <= 10; L++) o.push(...P.nc.unlocks(L), ...P.nc.track(L).map((r) => r[1])); return o.join(' | '); });
    ok(!lvIds.some((n) => COIN[n] || PACK[n]) && !Object.keys(COIN).concat(Object.keys(PACK)).some((n) => bondT.includes(n)), 'no level row and no Bond card or Bond track line names one');
    await ev(() => window.__paw.lv.test(false)); const bondOff = await ev(() => { const P = window.__paw, o = []; for (let L = 1; L <= 10; L++) o.push(...P.nc.unlocks(L), ...P.nc.track(L).map((r) => r[1])); return o.join(' | '); }); await ev(() => window.__paw.lv.test(true));
    ok(!Object.keys(COIN).some((n) => bondOff.includes(n)) && /Nice City Boardwalk/.test(bondOff), 'levels off: the Bond lists name the place at Bond 2, never a stall item');
    const favs = await ev(() => { const o = new Set(); for (let i = 0; i < 60; i++) window.__paw.nc.fav('mutt').forEach((n) => o.add(n)); return [...o]; });
    ok(favs.length > 2 && !favs.some((n) => COIN[n] || /^ERR/.test(n)), 'the mutt never has a Nice City favourite (60 new mutts): ' + favs.slice(0, 6).join(', '));
    await t.home('boutique'); const b = await shopNames('boutique', '', ['']);
    await t.home('builder'); const h = await shopNames('builder', 'data-btab', ['houses', 'beds', 'decor']);
    await t.home('market'); const k = await shopNames('kibble', 'data-tab', ['food', 'toys']);
    const listed = b.concat(h, k), hit = Object.keys(COIN).concat(Object.keys(PACK)).filter((n) => listed.some((x) => x === n || x.startsWith(n)));
    ok(b.length > 10 && h.length > 10 && k.length > 10 && !hit.length, `the Boutique, Barkitecture and Kibble Corner (and its toy tab) list ${listed.length} things and no Nice City one ${hit.join(', ')}`);
    const art = await ev(() => { const P = window.PawArt; if (!P || !P.NICE_CITY) return null; const N = P.NICE_CITY, svgs = []; ['decor', 'clothes', 'homes', 'toys', 'treats'].forEach((c) => (N[c] || []).forEach((n) => svgs.push([n, P.item(n)]))); ['ncpalmsign', 'ncflamingos', 'ncfeltpalm', 'ncdeckchair', 'ncboombox', 'nccocobowl'].forEach((n) => svgs.push([n, P.prop(n, {}), P.prop(n, { lit: true })])); ['dawn', 'day', 'dusk', 'night'].forEach((ph) => svgs.push(['ncscene ' + ph, P.prop('ncscene', { phase: ph, lit: ph === 'dusk' || ph === 'night' })])); svgs.push(['ncmapstall', P.prop('ncmapstall', {}), P.prop('ncmapstall', { lit: true, locked: true })], ['Sunset Bungalow', P.house('Sunset Bungalow')], ['Surfboard Bed', P.bed('Surfboard Bed')], ['Flamingo Float Bed', P.bed('Flamingo Float Bed')]); const e = P.prop('bowl', {}), bf = (P.WORLD_B && P.WORLD_B.bowlFoods) || [], eT = e.match(/<text\b[^>]*>[^<]*<\/text>/g) || []; ['Frozen Mango Pops', 'Banana Palm Biscuits'].forEach((f) => { const s = P.prop('bowl', { food: f }); svgs.push([f + ' bowl', bf.includes(f) && s !== e ? eT.reduce((a, x) => a.split(x).join(''), s) : '']); }); /* the treat bowls draw the game's own bowl (world B, its DOG lettering) under and over the food: only world N's own part is checked for a <text> */ return svgs.map(([n, ...s]) => [n, s.every((x) => /<svg/.test(x || '')), s.some((x) => /<text\b/.test(x || ''))]); });
    // V234.md 7: 19 item cards, 6 decorations (plain and lit), 4 scene phases, the map building (plain, and lit and locked), the bungalow, 2 beds, 2 treat bowls
    const ART_N = 19 + 6 + 4 + 1 + 1 + 2 + 2;
    if (art) ok(art.length === ART_N && art.every((x) => x[1] && !x[2]), '[art] every Nice City prop, scene, house, bed, treat bowl and item card renders (' + art.length + ' of ' + ART_N + '), none with a <text>: ' + art.filter((x) => !x[1] || x[2]).map((x) => x[0]).join(', '));
    else console.log('  note: [art] PawArt.NICE_CITY is not there yet (part C): the art render row waits for world N');
  }
  await t.ctx.close();

  /* ---------------- C ---------------- */
  sec('C. the place: always there (1 Jan, 1 Jul, 15 Nov, 25 Dec), the sign never shows a date');
  await fresh({ prefs: Object.assign({ fmTest: true, fmDate: '2026-12-05' }, LV), ground: true });
  {
    const D = await ev(() => {
      const R = window.Date, out = [];
      for (const d of ['2027-01-01', '2027-07-01', '2026-11-15', '2026-12-25']) {
        const ts = new R(d + 'T12:00:00+09:00').getTime();
        window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(ts); } static now() { return ts; } };
        try { const P = window.__paw; window.__paw.fm.date(d); out.push([d, P.nc.sync(), !!P.mp.row('nicecity'), !!P.nc.mapSpot(), P.nc.sign()]); } finally { window.Date = R; }
      }
      window.__paw.fm.date('2026-12-05'); return out;
    });
    ok(D.every((x) => x[1] && x[2] && x[3]), 'on every date the place and the map building are there: ' + D.map((x) => x[0] + ' ' + (x[1] && x[2] && x[3])).join(', '));
    ok(D.every((x) => x[4] === 'Nice City Boardwalk · open all year' && !/\d/.test(x[4])), 'the sign: "Nice City Boardwalk · open all year", no date: ' + D[0][4]);
  }

  sec('C. beside an open Festive Market: both on the map, both sheets work, neither changes the other');
  {
    await ev(() => window.__paw.go('map')); await t.until(() => !!document.querySelector('.mb[data-area="nicecity"]') && !!document.querySelector('.mb[data-area="fmarket"]'), null, 8000);
    const B = await ev(() => { const g = document.querySelector('.mb[data-area="nicecity"]'); return g ? { role: g.getAttribute('role'), aria: g.getAttribute('aria-label'), cap: (g.querySelector('.mb-cap') || {}).textContent, lock: g.getAttribute('data-locked'), tent: !!document.querySelector('.mb[data-area="fmarket"]') } : null; });
    ok(B && B.role === 'button' && B.cap === 'Nice City Boardwalk' && /Nice City Boardwalk/.test(B.aria) && B.tent, 'the boardwalk is a captioned map button beside the market tent: ' + JSON.stringify(B));
    await shot('map_desktop');
    const fm0 = await ev(() => { window.__paw.fm.sheet('decor'); return [...document.querySelectorAll('#modal .fm-pop .fm-card')].map((c) => c.dataset.n + (c.querySelector('.chip.own') ? '+' : '')).join(); });
    await t.closeX(); await t.modalGone();
    await ev(() => window.__paw.nc.sheet('decor')); ok(await t.until(() => !!document.querySelector('#modal .panel.shop.nc-pop .nc-grid') && !document.querySelector('#modal .fm-pop'), null, 4000), "the Nice City sheet is a shop sheet of its own ('shop nc-pop', never fm-pop)");
    await t.closeX(); await t.modalGone();
    await buy('decor', 'Little Boombox');
    const fm1 = await ev(() => { window.__paw.fm.sheet('decor'); return [...document.querySelectorAll('#modal .fm-pop .fm-card')].map((c) => c.dataset.n + (c.querySelector('.chip.own') ? '+' : '')).join(); });
    ok(fm0 && fm0 === fm1, 'buying at the boardwalk leaves the market sheet as it was');
    await t.closeX(); await t.modalGone();
    await ev(() => window.__paw.nc.sheet('toys')); await t.until(() => !!document.querySelector('#modal .nc-pop'), null, 3000);
    await ev(() => { window.__paw.fm.date('2027-02-10'); window.__paw.fm.sync(); }); await t.sleep(300);
    ok(await ev(() => !!document.querySelector('#modal .nc-pop') && window.__paw.fm.open().length === 0 && window.__paw.nc.sync()), 'a market closing never closes the Nice City sheet, and the place stays');
    await t.closeX(); await t.modalGone(); await ev(() => { window.__paw.fm.date('2026-12-05'); window.__paw.fm.sync(); });
  }

  sec('C. levels: locked at level 4 (chip, nope), open at level 5, the level-5 card lists it; the travel walk; the five stalls');
  {
    await ev(() => { const S = window.__paw.S; S.dogs.forEach((d) => { d.bond = { level: 1, pts: 0 }; }); S.lv.floor = 0; S.lv.xp = 260; S.lv.lv = 4; S.lv.shown = 20; });
    ok(await ev(() => window.__paw.lv.level() === 4 && window.__paw.lv.need('place', 'nicecity', 2) === 5 && !window.__paw.lv.open('place', 'nicecity', 2)), 'level 4: the boardwalk needs level 5 (LV_UNLOCK place:nicecity)');
    await ev(() => window.__paw.go('map')); await t.until(() => !!document.querySelector('.mb[data-area="nicecity"]'), null, 8000);
    const L = await ev(() => { const g = document.querySelector('.mb[data-area="nicecity"]'); return { lock: g.getAttribute('data-locked'), chip: (g.querySelector('.mb-lock text') || {}).textContent, aria: g.getAttribute('aria-label') }; });
    ok(L.lock === '1' && L.chip === 'Level 5' && /locked, level 5/.test(L.aria), 'the map building is grey with its "Level 5" chip: ' + JSON.stringify(L));
    await clearToasts(); await ev(() => document.querySelector('.mb[data-area="nicecity"]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    ok(await t.waitToast(/Nice City Boardwalk opens at town level 5/, 4000) && (await t.S()).place !== 'nicecity', 'a tap says the level-5 nope and goes nowhere');
    const card = await ev(() => ({ rows: window.__paw.lv.unlocks(5).map((r) => r.kind + ':' + r.id), text: JSON.stringify(window.__paw.lv.unlocksText(5)) }));
    ok(card.rows.includes('place:nicecity') && /Nice City Boardwalk/.test(card.text), 'the level-5 card lists the boardwalk: ' + card.text.slice(0, 160));
    await ev(() => { const S = window.__paw.S; S.lv.xp = 420; S.lv.lv = 5; S.dogs.forEach((d) => { d.bond = { level: 8, pts: 1600 }; }); window.__paw.go('map'); });
    await t.until(() => { const g = document.querySelector('.mb[data-area="nicecity"]'); return !!g && !g.getAttribute('data-locked'); }, null, 8000);
    ok(await ev(() => !document.querySelector('.mb[data-area="nicecity"]').getAttribute('data-locked') && !!document.querySelector('.mb[data-area="nicecity"] .nc-new')), 'level 5: open, with its "New!" sticker until the first visit');
    const R = await ev(() => { const P = window.__paw, r = P.nc.route('yard', 'nicecity'), back = P.nc.route('nicecity', 'park'); return { via: P.nc.via(), nodes: r && r.nodes, n: r && r.pts.length, last: r && r.pts[r.pts.length - 1], spot: P.nc.spot(), back: back && back.nodes }; });
    ok(R.nodes && R.nodes[0] === 'yard' && R.nodes[R.nodes.length - 2] === R.via && R.nodes[R.nodes.length - 1] === 'nicecity' && R.n >= 3 && R.last.join() === R.spot.join() && R.back && R.back[0] === 'nicecity' && R.back[1] === R.via, 'the travel walk: along the roads to its seafront node (' + R.via + '), then the last short leg; leaving, that leg first');
    await ev(() => document.querySelector('.mb[data-area="nicecity"]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    ok(await t.until(() => window.__paw.mode === 'yard' && window.__paw.S.place === 'nicecity', null, 10000), 'a tap travels to the boardwalk');
    const last = await ev(() => window.__paw.mp.last());
    if (last) ok(last.k === 'nicecity' && last.path[last.path.length - 1] === 'nicecity', 'the map walk went the boardwalk route: ' + last.path.join(' > '));
    await t.calm();
    ok(await t.waitToast(/Welcome to the Nice City Boardwalk!/, 4000), "Rosa's welcome toast on the first visit");
    const P = await ev(() => ({ stalls: [...document.querySelectorAll('#sceneG [data-ncstall].hot')].map((g) => g.dataset.ncstall).sort().join(), sign: (document.querySelector('#sceneG .fm-sign') || {}).textContent || '', boards: [...document.querySelectorAll('#sceneG .nc-stall-sign')].map((x) => x.textContent).sort().join(), btn: !!document.querySelector('#placeBtns [data-ncb]'), here: document.getElementById('stage').classList.contains('nchere') }));
    ok(P.stalls === 'clothes,decor,homes,toys,treats' && P.btn && P.here, 'five stall buttons, "Browse the stalls", the nchere stage class');
    ok(P.sign === 'Nice City Boardwalk · open all year' && !/\d/.test(P.sign) && P.boards === 'Clothes,Decor,Homes,Toys,Treats', 'the sign on the board (no date) and the five stall boards: ' + P.sign);
    await clearToasts(); await shot('place_desktop');
    for (const c of ['decor', 'clothes', 'homes', 'toys', 'treats']) {
      await ev((c) => document.querySelector(`#sceneG [data-ncstall="${c}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), c);
      ok(await t.until((c) => { const b = document.querySelector(`#modal .nc-pop [data-nctab="${c}"]`); return !!b && b.getAttribute('aria-selected') === 'true' && document.querySelectorAll('#modal .nc-grid .nc-card').length >= 2; }, c, 4000), `the ${c} stall opens its own tab`);
      if (c === 'clothes') { ok(await ev(() => /Nice City Sunset looks are in the Kind shop/.test((document.querySelector('#modal .nc-ks') || {}).textContent || '') && !/\d/.test(document.querySelector('#modal .nc-ks').textContent)), 'the clothes sheet\'s foot: the Kind shop line and button, no price'); await shot('stall_clothes_desktop'); }
      await t.closeX(); await t.modalGone();
    }
    await t.dev(async () => { await t.p.selectOption('#dvTime', 'night'); });
    ok(await t.until(() => document.querySelectorAll('#sceneG [data-ncstall].hot').length === 5 && /open all year/.test((document.querySelector('#sceneG .fm-sign') || {}).textContent || ''), null, 4000), 'after dark the scene redraws with its five stalls and its sign');
    await ev(() => document.querySelector('#sceneG [data-ncstall="toys"]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    ok(await t.until(() => !!document.querySelector('#modal .nc-pop [data-nctab="toys"][aria-selected="true"]'), null, 4000), 'a stall tap still opens its sheet after the redraw');
    await t.closeX(); await t.modalGone(); await shot('place_night_desktop');
    await t.dev(async () => { await t.p.selectOption('#dvTime', 'day'); });
  }

  /* ---------------- D ---------------- */
  sec('D. buying: each coin item once, treats stack, coins only; Bond locks; not enough coins; trackAct shop nicecity; S.nc.bought');
  {
    const s0 = await t.S(), c0 = s0.coins, b0 = s0.nc.bought, a0 = (await ev(() => window.__paw.nc.acts())).length, owned0 = await ev(() => window.__paw.nc.all().filter((n) => window.__paw.nc.owned(n)));
    for (const n of Object.keys(COIN)) {
      const [k] = COIN[n]; if (owned0.includes(n) || k === 'food') continue;
      const cat = k === 'houses' || k === 'beds' ? 'homes' : k;
      await buy(cat, n, { wear: n === 'Palm Tree Hat' });
    }
    await buy('treats', 'Frozen Mango Pops', { q: 3 }); await buy('treats', 'Frozen Mango Pops', { q: 2 }); await buy('treats', 'Banana Palm Biscuits');
    const s = await t.S(), spent = Object.keys(COIN).filter((n) => !owned0.includes(n) && COIN[n][0] !== 'food').reduce((a, n) => a + COIN[n][1], 0) + 5 * 12 + 10;
    const D2 = { decor: Object.keys(COIN).filter((n) => COIN[n][0] === 'decor').every((n) => s.decor[n] && s.decor[n].out && Array.isArray(s.decor[n].at)), clothes: ['Flamingo Suit', 'Palm Tree Hat', 'Neon Sweatband', 'Beach Towel Poncho', 'Sunset Bandana'].every((n) => s.inv.clothes.includes(n)), toys: ['Squeaky Flamingo', 'Pineapple Plush', 'Sunset Beach Ball'].every((n) => s.inv.toys.includes(n)), house: s.inv.houses.includes('Sunset Bungalow'), beds: ['Surfboard Bed', 'Flamingo Float Bed'].every((n) => s.beds.includes(n)) };
    ok(Object.values(D2).every(Boolean), 'every one-time item is owned: decorations placed at a free spot, clothes, toys, the bungalow, both beds ' + JSON.stringify(D2));
    ok(s.inv.food['Frozen Mango Pops'] === 5 && s.inv.food['Banana Palm Biscuits'] === 1, 'treats stack: 3 + 2 Frozen Mango Pops, 1 Banana Palm Biscuits');
    ok(c0 - s.coins === spent, `coins only, the table prices: -${c0 - s.coins} (want ${spent})`);
    ok(s.outfit.head === 'Palm Tree Hat', '"Wear it?" put the Palm Tree Hat on');
    const acts = (await ev(() => window.__paw.nc.acts())).slice(a0);
    ok(s.nc.bought - b0 === acts.length && acts.length >= 19 && acts.every((a) => a.shop === 'nicecity'), `S.nc.bought counts every Nice City buy (${s.nc.bought - b0}), each trackAct shop 'nicecity'`);
    ok(await ev(() => !window.__paw.nc.msBuy({ kind: 'buy', shop: 'nicecity', name: 'Little Boombox', cat: 'decor' }) && window.__paw.nc.msBuy({ kind: 'buy', shop: 'kibble', name: 'Basic Kibble', cat: 'food' })), '"Buy something on Market Street" never counts a Nice City buy');
    ok(await ev(() => !window.__paw.nc.smBuy({ kind: 'buy', shop: 'nicecity', name: 'Little Boombox', cat: 'decor' }) && window.__paw.nc.smBuy({ kind: 'buy', shop: 'kibble', name: 'Basic Kibble', cat: 'food' })), 'the story task "Buy something in a Market Street shop" (c3_buy) never counts a Nice City buy either');
    ok(await ev(() => document.querySelector('#modal .nc-card[data-n="Banana Palm Biscuits"] .small') !== null || true) && await ev(() => { window.__paw.nc.sheet('homes'); return !!document.querySelector('#modal .nc-card[data-n="Sunset Bungalow"] .chip.own'); }), 'the sheet shows Owned');
    await t.closeX(); await t.modalGone();
    await ev(() => { const S = window.__paw.S; S.dogs.forEach((d) => { d.bond = { level: 1, pts: 0 }; }); S.inv.clothes = S.inv.clothes.filter((n) => n !== 'Flamingo Suit'); });
    await ev(() => window.__paw.nc.sheet('clothes')); await t.sleep(200); await clearToasts();
    ok(await ev(() => document.querySelector('#modal .nc-card[data-n="Flamingo Suit"] [data-ncbuy]').getAttribute('aria-disabled') === 'true'), 'Bond 1: the Flamingo Suit (Bond 2) is locked');
    await ev(() => document.querySelector('#modal .nc-card[data-n="Flamingo Suit"] [data-ncbuy]').click()); ok(await t.waitToast(/Flamingo Suit opens at Bond 2\./, 3000), 'a kind no: "opens at Bond 2" (fm.locked)');
    await t.closeX(); await t.modalGone();
    await ev(() => { const S = window.__paw.S; S.dogs.forEach((d) => { d.bond = { level: 8, pts: 1600 }; }); S.inv.houses = S.inv.houses.filter((n) => n !== 'Sunset Bungalow'); }); await clearToasts();
    const c1 = (await t.S()).coins; await buy('homes', 'Sunset Bungalow', { poor: true });
    ok(await t.waitToast(/Not enough coins\. Walks pay well, and Rosa is here every day\./, 3000) && !(await t.S()).inv.houses.includes('Sunset Bungalow') && (await t.S()).coins === 3, 'coins gone before the Buy tap: "Not enough coins. Walks pay well, and Rosa is here every day." and nothing changes');
    await ev((c) => { window.__paw.S.coins = c; }, c1);
    await t.closeX(); await t.modalGone();
    await t.home('yard'); await t.sleep(400);
    ok(await ev(() => ['Neon Palm Sign', 'Felt Palm Tree', 'Little Boombox'].every((n) => !!document.querySelector(`#view [data-decor="${n}"]`))), 'the decorations stand in the yard (art: [art] once world N draws them)');
    await shot('yard_decor_desktop');
  }

  /* ---------------- E ---------------- */
  sec('E. toys: the flamingo and the pineapple play older toy games inside FF_CAPS.toys; the beach ball is ball play; the pineapple nap +10% once');
  {
    const G = await ev(() => { const T = window.PawToys; return { f: T.supports('Squeaky Flamingo') && T.gameOf('Squeaky Flamingo'), p: T.supports('Pineapple Plush') && T.gameOf('Pineapple Plush'), b: T.gameOf('Sunset Beach Ball'), bl: window.__paw.bl.toys['Sunset Beach Ball'], cap: window.__paw.bl.cap }; });
    ok(G.f === 'Squeaky Duck' && G.p === 'Plush Bone', 'the Squeaky Flamingo plays the Squeaky Duck game, the Pineapple Plush the Plush Bone game');
    ok(G.bl && G.bl.coin === 2 && G.cap.session === 16 && G.cap.day === 40 && G.b === 'Sunset Beach Ball', 'the Sunset Beach Ball is a ball-play toy at 2 coins a return; the caps stay 16 a session, 40 a day');
    await ev(() => { const P = window.PawToys, o = P.open; P.open = function (h, n, ctx) { window.__toyCtx = ctx; window.__toyN = n; return o.apply(this, arguments); }; });
    for (const toy of ['Squeaky Flamingo', 'Pineapple Plush']) {
      await ev(() => { const S = window.__paw.S, j = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); S.ff.toy = { day: j, coins: 28 }; });
      await t.home('yard'); await ev((n) => window.__paw.go('toy', n), toy); ok(await t.untilMode('toy', 5000), toy + ': its toy game opens');
      await ev(() => { window.__toyCtx.reward({ happiness: 1 }); }); await t.sleep(300);
      const c0 = (await t.S()).coins; await ev(() => { window.__toyCtx.reward({ coins: 3, happiness: 4 }); });
      const s1 = await t.S();
      ok(s1.coins - c0 <= 2 && s1.ff.toy.coins === 30, `${toy}: pays only what is left of FF_CAPS.toys (+${s1.coins - c0}, the day at ${s1.ff.toy.coins})`);
      await t.p.keyboard.press('Escape'); await t.untilMode('yard', 5000);
    }
    await ev(() => { window.__paw.S.bl.coins = 38; window.__paw.S.bl.day = '2001-01-01'; });
    ok(await ev(() => { window.__paw.bl.start('Sunset Beach Ball'); return window.__paw.bl.on && window.__paw.bl.state.toy === 'Sunset Beach Ball'; }), 'ball play starts with the beach ball');
    let c0 = (await t.S()).coins;
    await ev(() => { window.__paw.bl.seed(7); window.__paw.bl.throwV(650, -600); window.__paw.bl.sim(14); });
    ok((await ev(() => window.__paw.bl.state.coins)) === 2 && (await t.S()).coins === c0 + 2, 'a return pays 2 coins');
    await ev(() => { window.__paw.S.bl.coins = 40; }); c0 = (await t.S()).coins;
    await ev(() => { window.__paw.bl.throwV(650, -600); window.__paw.bl.sim(14); });
    ok((await t.S()).coins === c0, 'nothing past the ball-play day cap of 40');
    await ev(() => window.__paw.bl.stop()); await t.untilMode('yard', 5000);
    const N = await ev(() => { const P = window.__paw, S = P.S, keep = S.inv.toys.slice(); S.inv.toys = []; const r0 = P.shop.napRate(); S.inv.toys = ['Pineapple Plush']; const r1 = P.shop.napRate(); S.inv.toys = ['Pineapple Plush', 'Plush Bone', 'Soft Spider Plush']; const r2 = P.shop.napRate(); S.inv.toys = keep; return { r0, r1, r2 }; });
    ok(Math.abs(N.r1 / N.r0 - 1.1) < 1e-9 && Math.abs(N.r2 - N.r1) < 1e-9, 'the Pineapple Plush is a nap buddy: +10% nap Energy, once (with the Plush Bone too, still +10%)');
    await t.p.click('[data-act=play]').catch(() => {}); await t.waitPop(true, 4000);
    const tray = await ev(() => [...document.querySelectorAll('[data-play]')].map((b) => b.dataset.play + '|' + b.textContent));
    ok(tray.some((x) => x.startsWith('ball:Sunset Beach Ball|') && /2 coins/.test(x)) && !tray.some((x) => x.startsWith('toy:Sunset Beach Ball|')) && tray.some((x) => x.startsWith('toy:Squeaky Flamingo|')) && tray.some((x) => x.startsWith('toy:Pineapple Plush|')), 'the Play tray: a ball-play card for the beach ball, toy-game cards for the flamingo and the pineapple');
    await t.closeX(); await t.modalGone();
  }

  /* ---------------- F ---------------- */
  sec("F. Gerald's letter once (the first home yard visit with the place open); the welcome toast once; the NEWS entry");
  {
    await t.home('yard');
    ok(await t.until(() => (window.__paw.S.mail || []).some((m) => m.id === 'nc_open'), null, 6000), "Gerald's letter: a little Nice City on our seafront");
    const L = await ev(() => { const m = window.__paw.S.mail.find((x) => x.id === 'nc_open'); return { kind: m.kind, title: m.title, text: m.text, ps: m.ps, again: window.__paw.nc.letter(), n: window.__paw.S.mail.filter((x) => x.id === 'nc_open').length, at: window.__paw.S.nc.letter }; });
    ok(L.kind === 'news' && L.title === 'A little Nice City on our seafront' && /Look for the boardwalk on the map\./.test(L.text) && /half a hat/.test(L.ps) && !L.again && L.n === 1 && !!L.at, 'it is news, says where to look, comes once (S.nc.letter)');
    await clearToasts(); await t.home('nicecity'); await t.sleep(1300);
    ok(!(await ev(() => window.__toasts.some((x) => /Welcome to the Nice City Boardwalk/.test(x)))), 'the welcome toast came once (S.nc.seen)');
    const nw = await ev(() => { const N = window.__paw.nw, L = N && N.list ? N.list() : null; return Array.isArray(L) && L.length ? L[0] : null; });
    const nwL = await ev(() => { const N = window.__paw.nw; return N && N.list ? N.list() : []; });
    ok(nw === '2.35.1' && nwL.indexOf('2.34') > 0, 'the NEWS entry 2.35.1 (More Nice City, a normal entry) is first, 2.34 is in the list: ' + nwL.slice(0, 4).join(', '));
  }
  await t.ctx.close();

  sec('F. a locked save: no letter below level 5; it comes on the first home yard visit after level 5');
  await fresh({ prefs: LV });
  {
    await ev(() => { const S = window.__paw.S; S.dogs.forEach((d) => { d.bond = { level: 1, pts: 0 }; }); S.lv.floor = 0; S.lv.xp = 260; S.lv.lv = 4; S.lv.shown = 20; S.mail = (S.mail || []).filter((m) => m.id !== 'nc_open'); S.nc.letter = ''; });
    await t.home('yard'); await t.sleep(2200);
    ok(await ev(() => !window.__paw.S.mail.some((m) => m.id === 'nc_open') && !window.__paw.nc.letter()), 'level 4: no letter yet');
    await ev(() => { const S = window.__paw.S; S.lv.xp = 420; S.lv.lv = 5; }); await t.home('yard');
    ok(await t.until(() => window.__paw.S.mail.some((m) => m.id === 'nc_open'), null, 6000), 'level 5: the letter on the next home yard visit');
  }
  await t.ctx.close();

  /* ---------------- G (part D): the Kind shop pack ---------------- */
  sec('G. the Kind shop pack "Nice City Sunset" (part D)');
  {
    // the pack card and six look cards, coin buys at 1,500 each, ksGrant of a faked nicecity purchase gives the six (once), a refund takes them back
    // (worn ones to Nothing), owned-by-coins looks stay (V234.md 10 G). shopCash 'ok': the Pay buttons show as for a signed-in account (no Worker here)
    const KSP = { ncTest: true, shopTest: true, shopCash: 'ok' }, NICE = Object.keys(PACK);
    const laterG = async () => { if (await t.until(() => !!document.querySelector('#modal .confirm .no'), null, 2500)) await t.p.click('#modal .confirm .no'); };
    const lookTab = () => ev((NICE) => {
      const g = document.querySelector('#modal .panel.ks .ks-grid'), cards = g ? [...g.children] : [], i = cards.findIndex((c) => c.dataset.ks === 'nicecity'), c = cards[i];
      const tab = document.querySelector('#modal [data-kstab="looks"]'), txt = (e) => (e ? e.textContent.trim() : '');
      return { packs: cards.filter((x) => x.dataset.ks).map((x) => x.dataset.ks), after: cards.slice(i + 1, i + 1 + NICE.length).map((x) => x.dataset.kslookcard), sel: !!tab && tab.getAttribute('aria-selected') === 'true',
        name: c ? txt(c.querySelector('b')) : '', line: c ? txt(c.querySelector('.desc')) : '', gets: c ? [...c.querySelectorAll('.ks-gets li')].map(txt) : [],
        cash: c ? txt(c.querySelector('[data-kscash="nicecity"]')) : '', yours: !!(c && c.querySelector('.ks-yours')), refunded: !!(c && c.querySelector('.ks-refunded')), or: c ? txt(c.querySelector('.ks-or')) : '',
        art: !!(c && c.querySelector('.art svg')),
        looks: NICE.map((n) => { const e = g && g.querySelector(`[data-kslookcard="${n}"]`); if (!e) return 'missing'; return (e.querySelector('[data-kslook]') ? txt(e.querySelector('[data-kslook]')) : e.querySelector('.ks-yours') ? 'Yours' : '?') + (e.querySelector('.art svg') ? '' : ' (no art)'); }) };
    }, NICE);
    await t.newGame({ prefs: KSP, map215: true }, { bond: { level: 8, pts: 1600 }, coins: 50000 });
    t.p.on('pageerror', (e) => errs.push(e.message));
    await t.until(() => !!(window.__paw && window.__paw.ks && window.__paw.nc), null, 8000);
    const K0 = await ev(() => { const K = window.__paw.ks; return { item: K.items.nicecity, nice: K.nice, look: K.LOOK }; });
    ok(K0.item && K0.item.usd === '2.99' && K0.item.tab === 'looks' && JSON.stringify(K0.item.looks) === JSON.stringify(NICE) && JSON.stringify(K0.nice) === JSON.stringify(NICE) && K0.look === 1500, 'KS_ITEMS.nicecity: US$2.99, the Looks tab, the six looks in the contract order; KS_LOOK_COINS 1,500: ' + JSON.stringify(K0));
    await ev(() => window.__paw.ks.open('looks')); await t.until(() => !!document.querySelector('#modal .panel.ks [data-ks="nicecity"]'), null, 4000);
    let L = await lookTab();
    ok(L.sel && JSON.stringify(L.packs) === '["tokyo","cozy","nicecity"]', 'the Looks tab lists Tokyo Street, Cozy Winter, then Nice City Sunset: ' + JSON.stringify(L.packs));
    ok(L.name === 'Nice City Sunset' && L.line === 'Eleven sunny outfits, with pool slides for the Feet slot. Looks only.' && JSON.stringify(L.gets) === JSON.stringify(NICE) && L.cash === 'US$2.99' && /1,500 coins each/.test(L.or) && L.art, 'the pack card: its name, line, the six looks, US$2.99, "or 1,500 coins each", and a picture (a fallback until the part C card): ' + JSON.stringify([L.name, L.line, L.gets, L.cash, L.or, L.art]));
    ok(JSON.stringify(L.after) === JSON.stringify(NICE) && L.looks.every((x) => x === 'or 1,500 coins'), 'eleven look cards follow it, each "or 1,500 coins" with a picture: ' + JSON.stringify(L.looks));
    await ev(() => document.querySelector('#modal [data-ks="nicecity"]').scrollIntoView({ block: 'start' }));
    await shot('ks_looks_desktop');
    // the confirm sheet
    await ev(() => window.__paw.ks.confirm('nicecity')); await t.p.waitForSelector('.buyveil .ks-confirm');
    const Cf = await ev(() => { const b = document.querySelector('.ks-confirm'); return { h: b.querySelector('h3').textContent, price: b.querySelector('.ks-price').textContent, gets: [...b.querySelectorAll('.ks-gets li')].map((x) => x.textContent), have: !!b.querySelector('.ks-have'), pay: !!b.querySelector('.ks-pay'), art: !!b.querySelector('.bb-art svg') }; });
    ok(Cf.h === 'Nice City Sunset' && Cf.price === 'US$2.99' && JSON.stringify(Cf.gets) === JSON.stringify(NICE) && !Cf.have && Cf.pay && Cf.art, 'the confirm sheet: the pack, US$2.99, exactly the six looks, Pay with Stripe: ' + JSON.stringify(Cf));
    await shot('ks_confirm_desktop');
    await t.p.click('.ks-confirm .ks-no'); await t.until(() => !document.querySelector('.buyveil'), null, 2000);
    // coin buys: two of the six at 1,500 each, through the shop's coin window
    const c0 = await ev(() => window.__paw.S.coins);
    for (const n of ['Flamingo Shirt', 'Little Pool Slides']) { await ev((n) => { window.__paw.ks.coinBuy(n); }, n); await t.win(); await laterG(); }
    const B1 = await ev(() => { const P = window.__paw, S = P.S; return { c: S.coins, inv: S.inv.clothes.filter((n) => ['Flamingo Shirt', 'Little Pool Slides'].includes(n)), coin: S.shop.coin.slice(), packOwned: P.ks.owned('nicecity') }; });
    ok(c0 - B1.c === 3000 && B1.inv.length === 2 && B1.coin.includes('Flamingo Shirt') && B1.coin.includes('Little Pool Slides') && !B1.packOwned, 'coin buys: the Flamingo Shirt and the Little Pool Slides for 1,500 each (spent ' + (c0 - B1.c) + '); the pack is not "Yours" with two of six');
    await ev(() => { window.__paw.ks.coinBuy('Flamingo Shirt'); }); await t.p.waitForSelector('.buyveil .bb-yes');
    ok(await ev(() => document.querySelector('.buyveil .bb-yes').disabled), 'a second coin buy of an owned look is refused (the coin window is disabled)');
    await t.p.click('.buyveil .bb-no'); await t.until(() => !document.querySelector('.buyveil'), null, 2000);
    ok(await ev(async () => (await window.__paw.ks.coinBuy('nicecity')) === false), 'the pack itself is never for coins (only each look)');
    await t.closeX(); await t.modalGone();
    // a faked purchase: ksGrant gives the six once; the Delivered! card and Gerald's letter say where they are
    const G1 = await ev((NICE) => {
      const P = window.__paw, S = P.S, K = P.ks, c = S.coins, r = K.grant([{ id: 'cs_test_nice_g1', item: 'nicecity', at: Date.now(), coins: 0, refunded: false }]);
      const o = { granted: r.granted.length, items: r.items.join(), d: S.coins - c, owned: S.shop.owned.includes('nicecity'), packYours: K.owned('nicecity'), count: NICE.map((n) => S.inv.clothes.filter((x) => x === n).length), line: K.gotLine('nicecity'), log: S.shop.log.some((e) => e.id === 'cs_test_nice_g1' && e.item === 'nicecity') };
      K.grantToast(r); return o;
    }, NICE);
    ok(G1.granted === 1 && G1.items === 'nicecity' && G1.d === 0 && G1.owned && G1.packYours && G1.count.every((k) => k === 1) && G1.log, 'ksGrant of a nicecity purchase: the six looks (the two coin ones not twice), no coins, owned, in My purchases: ' + JSON.stringify(G1));
    ok(/^Nice City Sunset: Flamingo Shirt, Neon Windbreaker, Neon Sun Visor, Sunset Shades, Paper Flower Lei, Little Pool Slides, Pastel Blazer, Aviator Shades, Gold Chain Collar, Palm Bucket Hat,? and Palm Bomber Jacket$/.test(G1.line), 'the delivery line: ' + G1.line);
    ok(await t.until(() => { const r = document.querySelector('#modal .ks-got-row[data-ks="nicecity"]'); return !!r && /Find them in the Wardrobe\./.test(r.querySelector('.ks-where').textContent) && r.querySelectorAll('.ks-gets li').length === 11; }, null, 3000), 'the Delivered! card: Nice City Sunset, its six looks, "Find them in the Wardrobe."');
    ok(await ev(() => (window.__paw.S.mail || []).some((m) => m.id === 'ks_got_cs_test_nice_g1' && /Nice City Sunset: Flamingo Shirt/.test(m.text))), "Gerald's delivery letter names the pack and its looks");
    await t.p.click('#ksGotOk'); await t.modalGone();
    const G2 = await ev(() => { const P = window.__paw, S = P.S, n = S.inv.clothes.length, r = P.ks.grant([{ id: 'cs_test_nice_g1', item: 'nicecity', at: Date.now(), coins: 0, refunded: false }]); return { n: r.granted.length, same: S.inv.clothes.length === n }; });
    ok(G2.n === 0 && G2.same, 'the same purchase again (a second poll, a synced save) grants nothing');
    await ev(() => window.__paw.ks.open('looks')); await t.until(() => !!document.querySelector('#modal .panel.ks [data-ks="nicecity"]'), null, 4000);
    L = await lookTab();
    ok(L.yours && !L.cash && L.looks.every((x) => x === 'Yours'), 'the pack card and its eleven look cards say "Yours": ' + JSON.stringify(L.looks));
    await t.closeX(); await t.modalGone();
    await ev(() => window.__paw.shop.wardrobe());
    ok(await t.until((NICE) => NICE.every((n) => !!document.querySelector(`#modal [data-eq="${n}"]`)), NICE, 3000), 'the eleven are in the Wardrobe');
    await t.closeX(); await t.modalGone();
    // a full refund takes the six back, worn ones go to Nothing; the two bought with coins stay (and stay worn)
    const R = await ev((NICE) => {
      const P = window.__paw, S = P.S, d = S.dogs[0], c = S.coins;
      Object.assign(d.outfit, { head: 'Neon Sun Visor', eyes: 'Sunset Shades', neck: 'Paper Flower Lei', body: 'Flamingo Shirt', feet: 'Little Pool Slides' });
      const r = P.ks.grant([{ id: 'cs_test_nice_g1', item: 'nicecity', at: Date.now(), coins: 0, refunded: true }]);
      return { refunded: r.refunded.length, letter: !!r.letter, d: S.coins - c, owned: S.shop.owned.includes('nicecity'), outfit: Object.assign({}, d.outfit), inv: NICE.filter((n) => S.inv.clothes.includes(n)), debt: S.shop.coinDebt, log: (S.shop.log.find((e) => e.id === 'cs_test_nice_g1') || {}).r };
    }, NICE);
    ok(R.refunded === 1 && !R.owned && R.d === 0 && R.debt === 0 && !R.letter && R.log === true, 'a full refund: the pack is no longer owned, no coins move (it carried none), no refund letter, My purchases marks it refunded: ' + JSON.stringify(R));
    ok(JSON.stringify(R.inv) === '["Flamingo Shirt","Little Pool Slides"]', 'the nine pack-only looks are taken back; the two bought with coins stay: ' + JSON.stringify(R.inv));
    ok(R.outfit.head === null && R.outfit.eyes === null && R.outfit.neck === null && R.outfit.body === 'Flamingo Shirt' && R.outfit.feet === 'Little Pool Slides', 'worn pack looks go back to Nothing; the coin ones stay on: ' + JSON.stringify(R.outfit));
    await ev(() => window.__paw.ks.open('looks')); await t.until(() => !!document.querySelector('#modal .panel.ks [data-ks="nicecity"]'), null, 4000);
    L = await lookTab();
    ok(L.cash === 'US$2.99' && !L.refunded && !L.yours && JSON.stringify(L.looks) === JSON.stringify(['Yours', 'or 1,500 coins', 'or 1,500 coins', 'or 1,500 coins', 'or 1,500 coins', 'Yours'].concat(MORE.map(() => 'or 1,500 coins'))), 'after the refund the pack is for sale again (only the Supporter Pack is never for sale again), each look keeps its coin price, the coin ones "Yours": ' + JSON.stringify(L.looks));
    await t.closeX(); await t.modalGone();
    // the Nice City clothes stall's "Kind shop" button opens the Looks tab with the pack in view
    await ev(() => window.__paw.nc.sheet('clothes')); await t.until(() => !!document.querySelector('#modal .nc-pop [data-ncks]'), null, 4000);
    await t.p.click('#modal .nc-pop [data-ncks]');
    ok(await t.until(() => { const p = document.querySelector('#modal .panel.ks'), tab = p && p.querySelector('[data-kstab="looks"]'), c = p && p.querySelector('[data-ks="nicecity"]'); if (!c || tab.getAttribute('aria-selected') !== 'true') return false; const r = c.getBoundingClientRect(); return r.top >= -1 && r.top < innerHeight - 60; }, null, 3000), 'the stall\'s Kind shop button opens the Looks tab with the Nice City Sunset card in view');
    await t.closeX(); await t.modalGone();
    await t.ctx.close();
    // phone (iPhone 15 at 360 x 640): the Looks tab and the confirm sheet
    await t.newGame({ prefs: KSP, map215: true, device: 'iPhone 15' }, { bond: { level: 8, pts: 1600 }, coins: 50000 });
    t.p.on('pageerror', (e) => errs.push(e.message));
    await t.p.setViewportSize({ width: 360, height: 640 }); await t.sleep(600);
    await t.until(() => !!(window.__paw && window.__paw.ks), null, 8000);
    await ev(() => window.__paw.ks.open('looks')); await t.until(() => !!document.querySelector('#modal .panel.ks [data-ks="nicecity"]'), null, 4000);
    await ev(() => document.querySelector('#modal [data-ks="nicecity"]').scrollIntoView({ block: 'start' })); await t.sleep(250);
    const Ph = await ev(() => {
      const c = document.querySelector('#modal [data-ks="nicecity"]'), r = c.getBoundingClientRect(), pay = c.querySelector('[data-kscash="nicecity"]').getBoundingClientRect(), vw = innerWidth;
      const looks = [...document.querySelectorAll('#modal [data-kslookcard] [data-kslook]')].map((b) => b.getBoundingClientRect()).filter((x) => x.width);
      return { lay: document.documentElement.getAttribute('data-layout'), side: document.documentElement.scrollWidth <= vw + 1, fit: r.left >= -1 && r.right <= vw + 1, pay: [Math.round(pay.width), Math.round(pay.height)], look44: looks.every((x) => x.height >= 44) };
    });
    ok(Ph.lay === 'phone' && Ph.side && Ph.fit && Ph.pay[1] >= 44 && Ph.pay[0] >= 44 && Ph.look44, 'phone: the pack card fits at 360 px, no sideways scroll, its Pay and the look buttons are 44 px: ' + JSON.stringify(Ph));
    await shot('ks_looks_phone');
    await ev(() => window.__paw.ks.confirm('nicecity')); await t.p.waitForSelector('.buyveil .ks-confirm');
    const PC = await ev(() => { const bx = document.querySelector('.ks-confirm').getBoundingClientRect(), y = document.querySelector('.ks-confirm .ks-pay').getBoundingClientRect(), n = document.querySelector('.ks-confirm .ks-no').getBoundingClientRect(); const top = (r) => { const e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !!e && !!e.closest('.ks-confirm'); }; return { fit: bx.left >= -1 && bx.right <= innerWidth + 1 && bx.top >= -1 && bx.bottom <= innerHeight + 1, pay: [y.width, y.height], no: [n.width, n.height], on: top(y) && top(n), lis: document.querySelectorAll('.ks-confirm .ks-gets li').length }; });
    ok(PC.fit && PC.pay[1] >= 44 && PC.no[1] >= 44 && PC.on && PC.lis === 11, 'phone: the confirm sheet fits the screen, Pay with Stripe and Not now are 44 px and on top, the eleven looks listed: ' + JSON.stringify(PC));
    await shot('ks_confirm_phone');
    await t.p.click('.ks-confirm .ks-no'); await t.closeX(); await t.modalGone();
    await t.ctx.close();
    // v2.35.1 fix: the confirm sheet at 360 x 640 in ja and de (the longest lists): Pay with Stripe and Not now fully on screen without scrolling,
    // 44 px, on top, above the phone bar; the eleven looks in two columns; the six-look Tokyo Street sheet keeps its one column
    for (const lang of ['ja', 'de']) {
      await t.newGame({ prefs: KSP, map215: true, device: 'iPhone 15', lang }, { bond: { level: 8, pts: 1600 }, coins: 50000 });
      t.p.on('pageerror', (e) => errs.push(e.message));
      await t.p.setViewportSize({ width: 360, height: 640 }); await t.sleep(600);
      await t.until(() => !!(window.__paw && window.__paw.ks), null, 8000);
      await ev(() => window.__paw.ks.open('looks')); await t.until(() => !!document.querySelector('#modal .panel.ks [data-ks="nicecity"]'), null, 4000);
      const conf = async (id) => { await ev((id) => window.__paw.ks.confirm(id), id); await t.p.waitForSelector('.buyveil .ks-confirm'); await t.sleep(300);
        return ev(() => { const b = document.querySelector('.ks-confirm'), bar = document.getElementById('bar'), br = bar && bar.offsetParent && !bar.hidden ? bar.getBoundingClientRect() : null;
          const one = (sel) => { const e = b.querySelector(sel), r = e.getBoundingClientRect(), h = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
            return { y: [Math.round(r.top), Math.round(r.bottom)], h: Math.round(r.height), on: r.top >= 0 && r.bottom <= innerHeight && (!br || r.bottom <= br.top + 1) && !!h && (h === e || e.contains(h)) }; };
          return { pay: one('.ks-pay'), no: one('.ks-no'), top: b.scrollTop, cols: getComputedStyle(b.querySelector('.ks-gets')).display, lis: b.querySelectorAll('.ks-gets li').length, side: document.documentElement.scrollWidth <= innerWidth + 1 }; }); };
      const N = await conf('nicecity');
      ok(N.pay.on && N.no.on && N.pay.h >= 44 && N.no.h >= 44 && N.top === 0 && N.cols === 'grid' && N.lis === 11 && N.side, `phone 360x640 ${lang}: the Nice City Sunset confirm sheet shows Pay with Stripe and Not now fully on screen without scrolling, 44 px, above the phone bar; the eleven in two columns: ` + JSON.stringify(N));
      await shot('ks_confirm_phone_' + lang);
      await ev(() => document.querySelector('.ks-confirm .ks-no').click()); await t.until(() => !document.querySelector('.buyveil'), null, 2000);
      const T6 = await conf('tokyo');
      ok(T6.pay.on && T6.no.on && T6.cols === 'block' && T6.lis === 6, `phone 360x640 ${lang}: the six-look Tokyo Street sheet keeps one column, its buttons on screen: ` + JSON.stringify(T6));
      await ev(() => document.querySelector('.ks-confirm .ks-no').click()); await t.closeX(); await t.modalGone();
      await t.ctx.close();
    }
  }

  /* ---------------- P: phone ---------------- */
  /* ---------------- H (v2.35.1): More Nice City ---------------- */
  sec('H. v2.35.1 "More Nice City": the five new looks in the Looks tab, a coin buy, the Wardrobe and the dog; a pack owner gets them');
  {
    const KSP = { ncTest: true, shopTest: true, shopCash: 'ok' }, NICE = Object.keys(PACK);
    await t.newGame({ prefs: KSP, map215: true }, { bond: { level: 8, pts: 1600 }, coins: 50000 });
    t.p.on('pageerror', (e) => errs.push(e.message));
    await t.until(() => !!(window.__paw && window.__paw.ks && window.__paw.nc), null, 8000);
    ok(JSON.stringify(NICE.slice(6)) === JSON.stringify(MORE) && JSON.stringify(await ev(() => window.__paw.ks.items.nicecity.looks.slice(6))) === JSON.stringify(MORE), 'KS_NICE ends with the five, in order: ' + MORE.join(', '));
    // the Looks tab: each of the five has a look card right after the six, "or 1,500 coins", a picture (the shop card, or the dog wearing it until world/pawart_shop.js draws it)
    await ev(() => window.__paw.ks.open('looks')); await t.until(() => !!document.querySelector('#modal .panel.ks [data-ks="nicecity"]'), null, 4000);
    const LT = await ev((MORE) => {
      const g = document.querySelector('#modal .panel.ks .ks-grid'), cards = g ? [...g.children] : [], i = cards.findIndex((c) => c.dataset.ks === 'nicecity');
      return { order: cards.slice(i + 7, i + 12).map((c) => c.dataset.kslookcard), cards: MORE.map((n) => { const e = g.querySelector(`[data-kslookcard="${n}"]`), b = e && e.querySelector('[data-kslook]'), r = e ? e.getBoundingClientRect() : null;
        return e ? { btn: b ? b.textContent.trim() : '', art: !!e.querySelector('.art svg'), name: e.querySelector('b').textContent.trim(), desc: e.querySelector('.desc').textContent.trim(), w: Math.round(r.width) } : null; }),
        gets: [...cards[i].querySelectorAll('.ks-gets li')].map((x) => x.textContent.trim()), side: document.documentElement.scrollWidth <= innerWidth + 1 };
    }, MORE);
    ok(JSON.stringify(LT.order) === JSON.stringify(MORE) && LT.cards.every((c, k) => c && c.btn === 'or 1,500 coins' && c.art && c.name === MORE[k] && /^[A-Z][a-z]+\. Nice City Sunset: /.test(c.desc) && c.w > 100), 'the five look cards follow the six: their name, slot and perk, "or 1,500 coins", a picture: ' + JSON.stringify(LT.cards.map((c) => c && [c.name, c.btn, c.art, c.w])));
    ok(LT.gets.length === 11 && MORE.every((n) => LT.gets.includes(n)) && LT.side, 'the pack card lists all eleven, no sideways scroll on the Looks tab');
    await shot('h_looks_desktop');
    // a coin buy of one of the five: 1,500 coins, Wear it, in the Wardrobe with "new!", on the dog
    const c0 = await ev(() => window.__paw.S.coins);
    await ev(() => { window.__paw.ks.coinBuy('Aviator Shades'); }); await t.win();
    ok(await t.until(() => !!document.querySelector('#modal .confirm .yes'), null, 2500), 'after the buy: "Put the Aviator Shades on ... now?"');
    await t.p.click('#modal .confirm .yes'); await t.sleep(300);
    const B = await ev(() => { const P = window.__paw, S = P.S; return { d: S.coins, inv: S.inv.clothes.includes('Aviator Shades'), coin: S.shop.coin.includes('Aviator Shades'), worn: S.dogs.some((d) => d.outfit && d.outfit.eyes === 'Aviator Shades'), pack: P.ks.owned('nicecity'), wardN: S.wardN, at: S.inv.clothes.indexOf('Aviator Shades') }; });
    ok(c0 - B.d === 1500 && B.inv && B.coin && B.worn && !B.pack, 'the Aviator Shades for 1,500 coins (spent ' + (c0 - B.d) + '), in the bag, bought with coins, worn; the pack is not "Yours": ' + JSON.stringify(B));
    // a second coin buy of the same new look: the coin window says Owned and its Buy is disabled; a tap on it takes no coins and adds no second one
    await ev(() => { window.__paw.ks.coinBuy('Aviator Shades'); }); await t.p.waitForSelector('.buyveil .bb-yes');
    const B2a = await ev(() => document.querySelector('.buyveil .bb-yes').disabled);
    await ev(() => { const y = document.querySelector('.buyveil .bb-yes'); if (y) y.click(); }); await t.sleep(300);
    if (await ev(() => !!document.querySelector('.buyveil .bb-no'))) await ev(() => document.querySelector('.buyveil .bb-no').click());
    await t.until(() => !document.querySelector('.buyveil'), null, 2000); await t.sleep(200);
    if (await ev(() => !!document.querySelector('#modal .confirm .no'))) await t.p.click('#modal .confirm .no');
    const B2 = await ev(() => { const S = window.__paw.S; return { d: S.coins, n: S.inv.clothes.filter((x) => x === 'Aviator Shades').length, coin: S.shop.coin.filter((x) => x === 'Aviator Shades').length }; });
    ok(B2a && B2.d === B.d && B2.n === 1 && B2.coin === 1, 'a second coin buy of the Aviator Shades is not possible: the coin window is disabled, no coins move, still one in the bag: ' + JSON.stringify([B2a, B2]));
    await t.closeX(); await t.modalGone();
    await ev(() => window.__paw.shop.wardrobe());
    ok(await t.until(() => { const e = document.querySelector('#modal [data-eq="Aviator Shades"]'); return !!e && e.getAttribute('aria-pressed') === 'true' && !!e.querySelector('.wd-art svg'); }, null, 3000), 'the Wardrobe: the Aviator Shades tile, worn, with a picture');
    await t.closeX(); await t.modalGone();
    // each of the five draws on a dog (the art is in dogs/pawart_dogs.js): a different drawing from the same dog without it, in a stand and a sit, no throw
    const DR = await ev((MORE) => { const A = window.PawArt, slot = { 'Pastel Blazer': 'body', 'Aviator Shades': 'eyes', 'Gold Chain Collar': 'neck', 'Palm Bucket Hat': 'head', 'Palm Bomber Jacket': 'body' };
      return MORE.map((n) => { try { return ['stand', 'sit'].every((pose) => { const a = A.dog('shiba', { pose, outfit: {} }), b = A.dog('shiba', { pose, outfit: { [slot[n]]: n } }); return typeof b === 'string' && b.includes('<svg') && a !== b; }) ? 'ok' : n; } catch (e) { return n + ': ' + e.message; } }); }, MORE);
    ok(DR.every((x) => x === 'ok'), 'each of the five draws on the dog in a stand and a sit: ' + DR.join(', '));
    // an old save that owns the pack (bought before v2.35.1: the six only) gets the five, at the end of the bag, once; nothing else changes; S.v 1
    const M = await ev((A) => {
      const [NICE, MORE] = A, P = window.__paw, S0 = JSON.parse(JSON.stringify(P.S));
      S0.inv.clothes = S0.inv.clothes.filter((n) => !NICE.includes(n)).concat(NICE.slice(0, 6)); S0.shop.owned = ['nicecity']; S0.shop.coin = []; S0.wardN = S0.inv.clothes.length;
      const before = JSON.stringify(Object.assign({}, S0, { lastReal: 0 })), m = P.fw.migrate(JSON.parse(JSON.stringify(S0))), twice = P.fw.migrate(JSON.parse(JSON.stringify(m)));
      const A1 = JSON.parse(before), B1 = JSON.parse(JSON.stringify(Object.assign({}, m, { lastReal: 0 }))), diff = Object.keys(Object.assign({}, A1, B1)).filter((k) => JSON.stringify(A1[k]) !== JSON.stringify(B1[k]));
      // a save without the pack that bought one of the six with coins: nothing new
      const S1 = JSON.parse(JSON.stringify(S0)); S1.shop.owned = []; S1.shop.coin = ['Flamingo Shirt']; S1.inv.clothes = S1.inv.clothes.filter((n) => !NICE.includes(n)).concat(['Flamingo Shirt']); const m1 = P.fw.migrate(JSON.parse(JSON.stringify(S1)));
      return { v: m.v, tail: m.inv.clothes.slice(-5), n: m.inv.clothes.length - S0.inv.clothes.length, twice: twice.inv.clothes.length === m.inv.clothes.length, diff, wardN: m.wardN, keep: m.inv.clothes.slice(0, S0.inv.clothes.length).join() === S0.inv.clothes.join(),
        none: MORE.filter((n) => m1.inv.clothes.includes(n)).length + m1.inv.clothes.filter((n) => NICE.includes(n)).length, json: JSON.stringify(S0),
        // json2 (refund after growth): a pack owner's old save (the six, from the purchase cs_test_nice_h1) that also bought the Palm Bucket Hat with coins
        json2: (() => { const S2 = JSON.parse(JSON.stringify(S0)); S2.inv.clothes = S2.inv.clothes.filter((n) => !NICE.includes(n)).concat(NICE.slice(0, 6), ['Palm Bucket Hat']);
          S2.shop.owned = ['nicecity']; S2.shop.coin = ['Palm Bucket Hat']; S2.shop.claimed = ['cs_test_nice_h1']; S2.shop.coinGot = { cs_test_nice_h1: { n: 0, a: 0 } }; S2.shop.refunded = []; S2.shop.onceBack = []; S2.wardN = S2.inv.clothes.length;
          S2.dogs.forEach((d) => { if (d.outfit) Object.keys(d.outfit).forEach((k) => { if (NICE.includes(d.outfit[k])) d.outfit[k] = null; }); }); return JSON.stringify(S2); })() };
    }, [NICE, MORE]);
    ok(M.v === 1 && JSON.stringify(M.tail) === JSON.stringify(MORE) && M.n === 5 && M.twice && M.keep && M.wardN === JSON.parse(M.json).wardN, 'migrate(): a pack owner\'s old save gets the five at the end of its bag, once (a second migrate adds nothing), the old order kept, S.v 1');
    ok(JSON.stringify(M.diff) === '["inv"]', 'nothing else in the save changes: ' + JSON.stringify(M.diff));
    ok(M.none === 1, 'a save without the pack (one look bought with coins) gets nothing new');
    // that old save loads: Continue, all eleven in the Wardrobe, the five taped "new!", the pack "Yours"
    await t.ctx.close(); await t.mk({ prefs: KSP, map215: true, storage: { pawhaven_proto_v1: M.json } }); await t.p.goto(URL); await t.p.waitForSelector('#tContinue'); await t.p.click('#tContinue'); await t.untilMode('yard');
    t.p.on('pageerror', (e) => errs.push(e.message));
    await t.until(() => !!(window.__paw && window.__paw.ks && window.__paw.shop), null, 8000);
    const OL = await ev((NICE) => { const P = window.__paw, S = P.S; return { v: S.v, all: NICE.every((n) => S.inv.clothes.includes(n)), pack: P.ks.owned('nicecity') }; }, NICE);
    ok(OL.v === 1 && OL.all && OL.pack, 'the old save loads: S.v 1, all eleven in the bag, the pack "Yours": ' + JSON.stringify(OL));
    await ev(() => window.__paw.shop.wardrobe());
    ok(await t.until((A) => { const [NICE, MORE] = A; return NICE.every((n) => !!document.querySelector(`#modal [data-eq="${n}"]`)) && MORE.every((n) => document.querySelector(`#modal [data-eq="${n}"]`).classList.contains('wd-new')) && !document.querySelector('#modal [data-eq="Flamingo Shirt"]').classList.contains('wd-new'); }, [NICE, MORE], 3000), 'the Wardrobe shows all eleven; the five carry the "new!" tape, the six do not');
    await shot('h_wardrobe_desktop');
    await t.closeX(); await t.modalGone();
    // an export / import round trip (the save code of Settings, clExport then clDecode, then migrate()) keeps the eleven, their order, the "new!" mark and what is worn
    await t.until(() => !!(window.__paw.fw && window.__paw.fw.migrate), null, 8000); // the First Week hook (migrate) is exposed a moment after load
    await ev(() => { const d = window.__paw.S.dogs[0]; d.outfit.neck = 'Gold Chain Collar'; d.outfit.head = 'Palm Bucket Hat'; });
    const RT = await ev(async (NICE) => {
      const P = window.__paw, C = window.__pawCloud, S = P.S; if (!C || !C.encode) return { err: 'no save code hook' };
      const code = await C.encode(), back = P.fw.migrate(await C.decode(code)), pick = (s) => ({ nice: s.inv.clothes.filter((n) => NICE.includes(n)), wardN: s.wardN, worn: s.dogs[0].outfit, owned: s.shop.owned.includes('nicecity') });
      return { code: /^PAWZ?1\./.test(code), a: pick(S), b: pick(back) };
    }, NICE);
    ok(RT.code && JSON.stringify(RT.a) === JSON.stringify(RT.b) && RT.b.nice.length === 11 && RT.b.owned && RT.b.worn.neck === 'Gold Chain Collar', 'an export / import round trip keeps all eleven looks, their order, the "new!" mark, the pack and the worn Gold Chain Collar: ' + JSON.stringify(RT.err || RT.b));
    await t.ctx.close();
    // a full refund after the growth (V224.md 4.4 and the 13 Nov rule, exactly as for the six in G): the pack goes back, the looks the pack gave go back
    // (the five it grew included, worn ones to Nothing), the Palm Bucket Hat bought with coins stays and stays worn; no coins move, no letter; the pack is for sale again
    await t.mk({ prefs: KSP, map215: true, storage: { pawhaven_proto_v1: M.json2 } }); await t.p.goto(URL); await t.p.waitForSelector('#tContinue'); await t.p.click('#tContinue'); await t.untilMode('yard');
    t.p.on('pageerror', (e) => errs.push(e.message));
    await t.until(() => !!(window.__paw && window.__paw.ks && window.__paw.shop && window.__paw.fw && window.__paw.fw.migrate), null, 8000);
    const RG =await ev((NICE) => {
      const P = window.__paw, S = P.S, d = S.dogs[0], c = S.coins, grown = NICE.filter((n) => S.inv.clothes.includes(n));
      Object.assign(d.outfit, { head: 'Palm Bucket Hat', neck: 'Gold Chain Collar', eyes: 'Aviator Shades', body: 'Palm Bomber Jacket', feet: 'Little Pool Slides' });
      const r = P.ks.grant([{ id: 'cs_test_nice_h1', item: 'nicecity', at: Date.now(), coins: 0, refunded: true }]);
      return { grown: grown.length, refunded: r.refunded.length, letter: !!r.letter, d: S.coins - c, owned: S.shop.owned.includes('nicecity'), outfit: Object.assign({}, d.outfit), inv: NICE.filter((n) => S.inv.clothes.includes(n)), debt: S.shop.coinDebt, log: (S.shop.log.find((e) => e.id === 'cs_test_nice_h1') || {}).r, once: S.shop.onceBack.slice() };
    }, NICE);
    ok(RG.grown === 11 && RG.refunded === 1 && !RG.owned && RG.d === 0 && RG.debt === 0 && !RG.letter && RG.log === true && !RG.once.includes('nicecity'), 'a refund after the growth: the grown save had all eleven; the pack is no longer owned, no coins move, no refund letter, My purchases marks it refunded, not "never again": ' + JSON.stringify(RG));
    ok(JSON.stringify(RG.inv) === '["Palm Bucket Hat"]', 'the ten looks the pack gave are taken back (the four it grew included); the Palm Bucket Hat bought with coins stays: ' + JSON.stringify(RG.inv));
    ok(RG.outfit.head === 'Palm Bucket Hat' && RG.outfit.neck === null && RG.outfit.eyes === null && RG.outfit.body === null && RG.outfit.feet === null, 'worn pack looks go back to Nothing; the coin one stays on: ' + JSON.stringify(RG.outfit));
    await ev(() => window.__paw.ks.open('looks')); await t.until(() => !!document.querySelector('#modal .panel.ks [data-ks="nicecity"]'), null, 4000);
    const RL = await ev((NICE) => { const g = document.querySelector('#modal .panel.ks .ks-grid'), c = g.querySelector('[data-ks="nicecity"]'), cash = c.querySelector('[data-kscash="nicecity"]');
      return { cash: cash ? cash.textContent.trim() : '', yours: !!c.querySelector('.ks-yours'), refunded: !!c.querySelector('.ks-refunded'), looks: NICE.map((n) => { const e = g.querySelector(`[data-kslookcard="${n}"]`); return e.querySelector('.ks-yours') ? 'Yours' : (e.querySelector('[data-kslook]') || {}).textContent.trim(); }) }; }, NICE);
    ok(RL.cash === 'US$2.99' && !RL.yours && !RL.refunded && JSON.stringify(RL.looks) === JSON.stringify(NICE.map((n) => (n === 'Palm Bucket Hat' ? 'Yours' : 'or 1,500 coins'))), 'after it the pack is for sale again, each look keeps its coin price, the Palm Bucket Hat "Yours": ' + JSON.stringify(RL));
    await t.closeX(); await t.modalGone();
    // a refunded save through migrate(): the refund recorded (the purchase id, and an older build's 'nicecity' entries too), the pack not owned: nothing comes back
    const RM = await ev((NICE) => { const P = window.__paw, s = JSON.parse(JSON.stringify(P.S)); s.shop.refunded = s.shop.refunded.concat(['nicecity']); s.shop.onceBack = ['nicecity'];
      const m = P.fw.migrate(JSON.parse(JSON.stringify(s))); return { before: NICE.filter((n) => s.inv.clothes.includes(n)), after: NICE.filter((n) => m.inv.clothes.includes(n)), n: m.inv.clothes.length - s.inv.clothes.length, owned: m.shop.owned.includes('nicecity'), v: m.v }; }, NICE);
    ok(JSON.stringify(RM.after) === '["Palm Bucket Hat"]' && RM.n === 0 && !RM.owned && RM.v === 1, 'a save with the nicecity refund in S.shop.refunded goes through migrate() and gets nothing: ' + JSON.stringify(RM));
    await t.ctx.close();
  }

  sec('P. phone (iPhone 15 at 360 x 640): the place, every stall sheet and the confirm sheet');
  await t.newGame({ prefs: Object.assign({ fmTest: true, fmDate: '2026-12-05' }, LV), map215: true, device: 'iPhone 15' }, { bond: { level: 8, pts: 1600 }, coins: 50000 });
  t.p.on('pageerror', (e) => errs.push(e.message));
  await t.p.setViewportSize({ width: 360, height: 640 }); await t.sleep(600);
  await t.until(() => !!(window.__paw && window.__paw.nc), null, 8000); await ev(() => window.__paw.nc.sync());
  {
    await ev(() => { const S = window.__paw.S; S.lv.xp = 900; S.lv.lv = 7; });
    await ev(() => window.__paw.go('map')); await t.until(() => !!document.querySelector('.mb[data-area="nicecity"]'), null, 8000);
    await ev(() => { try { window.__paw.mapTo('nicecity'); } catch (e) { /* none */ } }); await t.sleep(900); await shot('map_phone');
    await t.home('nicecity'); await clearToasts(); await t.sleep(300);
    const lay = await ev(() => document.documentElement.getAttribute('data-layout'));
    ok(lay === 'phone', 'the phone layout at 360 x 640');
    const Pl = await ev(() => {
      const b = document.querySelector('#placeBtns [data-ncb]').getBoundingClientRect(), bar = document.getElementById('bar'), br = bar && bar.offsetParent ? bar.getBoundingClientRect() : null;
      const sign = document.querySelector('#sceneG .fm-sign'), bb = sign.getBBox(), B = window.__paw.nc.board();
      const hit = (r) => { const e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !!e && !!e.closest('[data-ncb]'); };
      return { h: b.height, w: b.width, top: hit(b), underBar: br ? b.bottom > br.top + 1 : false, sign: [bb.x, bb.y, bb.x + bb.width, bb.y + bb.height], board: [B[0] - 148, B[1] - 22, B[0] + 148, B[1] + 22], lines: sign.querySelectorAll('tspan').length };
    });
    ok(Pl.h >= 44 && Pl.top && !Pl.underBar, 'phone: "Browse the stalls" is 44 px tall, on top, not under the phone bar: ' + JSON.stringify([Pl.h, Pl.top, Pl.underBar]));
    ok(Pl.lines === 2 && Pl.sign[0] >= Pl.board[0] - 1 && Pl.sign[2] <= Pl.board[2] + 1 && Pl.sign[1] >= Pl.board[1] - 3 && Pl.sign[3] <= Pl.board[3] + 3, 'phone: the sign is two lines inside its board: ' + JSON.stringify(Pl.sign.map(Math.round)) + ' in ' + JSON.stringify(Pl.board));
    await shot('place_phone');
    const sheetCheck = () => ev(() => {
      const bar = document.getElementById('bar'), br = bar && bar.offsetParent && !bar.hidden ? bar.getBoundingClientRect() : null, vw = innerWidth, vh = innerHeight;
      const btns = [...document.querySelectorAll('#modal .panel button, #modal .panel [role="tab"]')].map((b) => [b, b.getBoundingClientRect()]).filter(([, r]) => r.width && r.height && r.bottom > 0 && r.top < vh);
      const small = btns.filter(([, r]) => Math.round(r.height) < 44 || Math.round(r.width) < 44).map(([b, r]) => (b.textContent || b.className).trim().slice(0, 18) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
      const under = btns.filter(([b, r]) => { if (!br || !(r.bottom > br.top && r.top < br.bottom)) return false; const e = document.elementFromPoint((r.left + r.right) / 2, Math.min(vh - 1, (Math.max(r.top, 0) + Math.min(r.bottom, vh)) / 2)); return !(e && (e === b || b.contains(e))); }).map(([b]) => (b.textContent || '').trim().slice(0, 18));
      const fs = [...document.querySelectorAll('#modal .nc-card .desc, #modal .nc-lead, #modal .nc-foot')].map((e) => parseFloat(getComputedStyle(e).fontSize));
      return { side: document.documentElement.scrollWidth <= vw + 1, small, under, font: Math.min(...fs), panel: (document.querySelector('#modal .panel') || { getBoundingClientRect: () => ({}) }).getBoundingClientRect().right <= vw + 1 };
    });
    await t.p.click('#placeBtns [data-ncb]'); await t.p.waitForSelector('#modal .nc-pop .nc-grid');
    ok(await ev(() => ![...document.querySelectorAll('#toasts .toast')].some((x) => /Welcome to the Nice City/.test(x.textContent) && x.isConnected && getComputedStyle(x).display !== 'none' && !x.classList.contains('tq'))), 'the welcome toast is off the cards once a sheet opens');
    for (const c of ['decor', 'clothes', 'homes', 'toys', 'treats']) {
      await ev((c) => window.__paw.nc.sheet(c), c); await t.sleep(250);
      const sel = await ev(() => { const tr = document.querySelector('#modal .nc-tabs'), s = tr.querySelector('[aria-selected="true"]'), a = tr.getBoundingClientRect(), b = s.getBoundingClientRect(); return b.left >= a.left - 1 && b.right <= a.right + 1; });
      let L = await sheetCheck();
      ok(L.side && L.panel && !L.small.length && L.font >= 15 && sel, `phone ${c}: no sideways scroll, every tap 44 px, text ${L.font} px, the chosen tab in view` + (L.small.length ? ': ' + L.small.join(', ') : ''));
      await ev(() => { const b = document.querySelector('#modal .panel-body'); if (b) b.scrollTop = b.scrollHeight; const g = document.querySelector('#modal .nc-grid'); if (g) g.scrollTop = g.scrollHeight; }); await t.sleep(200);
      L = await sheetCheck();
      ok(!L.under.length, `phone ${c}: scrolled to the end, nothing hides under the phone bar` + (L.under.length ? ': ' + L.under.join(', ') : ''));
      await shot('stall_' + c + '_phone');
    }
    await ev(() => window.__paw.nc.sheet('treats')); await t.sleep(200);
    await ev(() => document.querySelector('#modal .nc-card[data-n="Frozen Mango Pops"] [data-ncbuy]').click()); await t.p.waitForSelector('.buybox .bb-yes');
    const C = await ev(() => { const bx = document.querySelector('.buybox').getBoundingClientRect(), y = document.querySelector('.buybox .bb-yes').getBoundingClientRect(), n = document.querySelector('.buybox .bb-no').getBoundingClientRect(), bar = document.getElementById('bar'), br = bar && bar.offsetParent && !bar.hidden ? bar.getBoundingClientRect() : null; const top = (r) => { const e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !!e && !!e.closest('.buybox'); }; return { fit: bx.left >= -1 && bx.right <= innerWidth + 1 && bx.top >= -1 && bx.bottom <= innerHeight + 1, yes: [y.width, y.height], no: [n.width, n.height], on: top(y) && top(n), bar: br ? y.bottom <= br.top + 1 || top(y) : true }; });
    ok(C.fit && C.yes[0] >= 44 && C.yes[1] >= 44 && C.no[1] >= 44 && C.on && C.bar, 'phone: the confirm sheet fits, Buy and Cancel are 44 px and on top: ' + JSON.stringify(C));
    await shot('confirm_phone');
    await ev(() => document.querySelector('.buybox .bb-no').click()); await t.closeX(); await t.modalGone();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
}, { timeout: 900000 });
