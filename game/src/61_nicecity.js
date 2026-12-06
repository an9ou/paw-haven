/* ======================= v2.34 NICE CITY (V234.md, tag nc, test hook window.__paw.nc) =======================
   Rosa from Nice City, a sunny seaside town where everyone is nice, has opened her stalls on our seafront: the Nice City Boardwalk, a permanent
   place on the town map ('nicecity'), open all year, from town level 5 (Bond 2 with levels off). Not a row of FM_MARKETS (V234.md 3): it has
   its own small stall sheet and reuses the market's helpers (fmRow, fmOwned, fmGive, fmSignText, fmCatName, fmCatShort).
   The 25 items live in the game's own tables with fest: 'nicecity' (off every normal shop, stall, level and Bond list; festOn('nicecity') is never
   set) and nc: true (what this stall reads); the Kind shop looks (ks: 'nicecity'; six in v2.34, eleven from v2.35.1, V234.md 5b) are in CLOTHES and the Kind shop's (52_kindshop.js).
   Coins only, everything stays forever, no new coin source (the toys play older toy games inside FF_CAPS.toys and the ball-play caps).
   Art (world/pawart_world_n.js, PawArt.prop 'ncscene' | 'ncmapstall' | the six decorations, PawArt.item, PawArt.house, the beds) may not be
   there yet: every call is guarded, with a plain fallback drawing (no words in any drawing: the game writes the only words, V234.md 0.1).
   Under the test harness it needs prefs.ncTest (and the v2.15 map, prefs.mpTest).
   API
     ncOn()            the place exists (prefs.ncTest under the harness, the v2.15 map)
     ncSync()          adds PLACES.nicecity and the map road node (at load, on game:ready, on every yard); never removes them while ncOn()
     ncItems(cat)      the stall's rows (fmRow: name, price, Bond, kind, text), in the order of NC_ITEMS
     ncSheet(cat)      the stall sheet (the shop sheet pattern; panel class 'shop nc-pop', never fm-pop)
     ncSceneArt()      the scene (sceneArt('nicecity'), 00_core.js), memoised per time phase + lit
     ncMapSpot()       the map building (42_map215.js mpMapArt), ncRoute(from, k) its travel walk
   Save S.nc = { seen, letter, bought } (v234Fields, from migrate() and freshState(); S.v stays 1). */
function ncOn() { return (!navigator.webdriver || !!prefs.ncTest) && typeof mpOn === 'function' && mpOn(); }
// the stall rows, names only, in the order of the contract's table (V234.md 2): price, Bond, kind and texts come from the game's tables
const NC_ITEMS = {
  decor: ['Neon Palm Sign', 'Sunset Deckchair', 'Felt Palm Tree', 'Little Boombox', 'Plastic Flamingo Pair', 'Coconut Water Bowl'],
  clothes: ['Flamingo Suit', 'Palm Tree Hat', 'Neon Sweatband', 'Beach Towel Poncho', 'Sunset Bandana'],
  homes: ['Sunset Bungalow', 'Surfboard Bed', 'Flamingo Float Bed'],
  toys: ['Squeaky Flamingo', 'Pineapple Plush', 'Sunset Beach Ball'],
  treats: ['Frozen Mango Pops', 'Banana Palm Biscuits']
};
const NC_CATS = ['decor', 'clothes', 'homes', 'toys', 'treats'];
/* the map: the building on the seafront in the south-east (docs/design/nice-city.md), between the Splash Pool, Seashell Beach and the Seaside Cliffs
   Run. The art part may move it (PawArt.NC_MAP = { spot, via, clear }); via = the road node the last short leg starts from (else the nearest node) */
const NC_SPOT = [2040, 1130], NC_CLEAR = [2040, 1120, 150, 130];
// the scene's five stall buttons [stall, x, y, w, h], the stall boards [x centre, y top, w] and the name board's centre: the art's (PawArt.NC_STALLS,
// NC_BOARDS, NC_SIGN) once world N is there, else the fallback drawing's (the market's frame, V234.md 4)
const NC_STALLS_FB = [['decor', 40, 216, 250, 244], ['clothes', 375, 216, 250, 244], ['toys', 710, 216, 250, 244], ['homes', 292, 418, 90, 152], ['treats', 626, 418, 84, 152]];
const NC_BOARDS_FB = { decor: [165, 386, 96], clothes: [500, 386, 96], toys: [835, 386, 96], homes: [335, 428, 70], treats: [667, 428, 70] };
const NC_SIGN_FB = [500, 192];
const NC = { hello: null, letters: 0, svg: new Map(), acts: [] };

/* ---------------- the items: the six yard decorations (HM_DECOR, appended after the v2.26 yard toys so FR_DECOR keeps the table order) ----------------
   Wall props hang on the fence band, floor props stand on the grass; catalogue spots inside what a phone shows (x 140-912); a buy lands at hoFreeSpot.
   The catalogue spots are where the picker puts each in an empty yard: the sign on the fence right of the clothesline pole (never on the washing),
   the palm by the fence right of the dog house, the deckchair, boombox and coconut bowl along the front, the flamingos by the path (off the bowl
   and the veggie patch); none on the door, mailbox, bowl, garden or buttons.
   Props by world N (viewBox = vb). The Coconut Water Bowl is a look only: the real water bowl is unchanged */
Object.assign(HM_DECOR, {
  'Neon Palm Sign': { prop: 'ncpalmsign', at: [690, 196, 84, 102], vb: [120, 146], price: 2000, bond: 2, room: 'yard', zone: 'wall', kind: 'decor', lit: true, fest: 'nicecity', nc: true, story: 'A palm tree in pink and teal light tubes. After dark the whole fence feels like a holiday.' },
  'Sunset Deckchair': { prop: 'ncdeckchair', at: [536, 496, 120, 100], vb: [180, 150], price: 1500, bond: 2, room: 'yard', zone: 'floor', kind: 'decor', fest: 'nicecity', nc: true, story: 'A striped deckchair under a little parasol. Someone always sits in it. It is usually the dog.' },
  'Felt Palm Tree': { prop: 'ncfeltpalm', at: [832, 230, 80, 150], vb: [120, 220], price: 1400, room: 'yard', zone: 'floor', kind: 'decor', fest: 'nicecity', nc: true, story: 'A soft felt palm in a striped pot. Real sago palms are very poisonous to dogs, so this one is felt all the way through.' },
  'Little Boombox': { prop: 'ncboombox', at: [676, 532, 84, 64], vb: [140, 100], price: 1200, room: 'yard', zone: 'floor', kind: 'decor', fest: 'nicecity', nc: true, story: 'A chunky little stereo with big round speakers. It plays nothing at all. The dog hums along anyway.' },
  'Plastic Flamingo Pair': { prop: 'ncflamingos', at: [290, 486, 84, 110], vb: [140, 180], price: 1000, room: 'yard', zone: 'floor', kind: 'decor', fest: 'nicecity', nc: true, story: 'Two pink lawn flamingos on wire legs. They stand on one leg all day and never get tired. Show-offs.' },
  'Coconut Water Bowl': { prop: 'nccocobowl', at: [440, 540, 72, 48], vb: [120, 80], price: 1000, room: 'yard', zone: 'floor', kind: 'decor', fest: 'nicecity', nc: true, story: 'A bowl painted like half a coconut, full of plain fresh water. No straw, no umbrella: water is the best drink for a dog on a hot day.' }
});
// the beach ball: a ball-play toy (38_ball.js BL_TOYS, FETCH_TOYS; real coins under the ball-play caps), out of the toy-game list like the Tennis Ball (BL_BALLS)
const NC_BALLS = { 'Sunset Beach Ball': { g: 1500, bounce: 0.6, fric: 2.2, spin: 0.5, vzK: 0.9 } }; // light and floaty: a slower fall, a bigger bounce
Object.keys(NC_BALLS).forEach((n) => {
  if (!BL_TOYS[n]) BL_TOYS[n] = Object.assign({ prop: ['item', n], coin: 2, hap: 15, en: 1 }, NC_BALLS[n]);
  if (!FETCH_TOYS.includes(n)) FETCH_TOYS.push(n);
  if (!BL_BALLS.includes(n)) BL_BALLS.push(n);
});
// "Buy something on Market Street" (24_missions.js) never counts a Nice City buy, as it never counts a market buy (V234.md 2)
(() => { const r = typeof MS_POOL !== 'undefined' && Array.isArray(MS_POOL) ? MS_POOL.find((x) => x && x.id === 'buy') : null; if (r && typeof r.m === 'function') { const m0 = r.m; r.m = (a) => m0(a) && !(a && a.shop === 'nicecity'); } })();

/* ---------------- save (V234.md 8): additive, S.v stays 1 ---------------- */
function v234Fields(s) {
  if (!s || typeof s !== 'object') return s;
  if (!s.nc || typeof s.nc !== 'object' || Array.isArray(s.nc)) s.nc = {};
  const n = s.nc;
  if (typeof n.seen !== 'string') n.seen = ''; if (typeof n.letter !== 'string') n.letter = '';
  n.bought = Number.isFinite(+n.bought) && +n.bought > 0 ? Math.floor(+n.bought) : 0;
  return s;
}

/* ---------------- the place ---------------- */
const ncMapCfg = () => (window.PawArt && PawArt.NC_MAP && typeof PawArt.NC_MAP === 'object' ? PawArt.NC_MAP : {});
function ncSpot() { const s = ncMapCfg().spot; return Array.isArray(s) && s.length >= 2 ? s.slice(0, 2) : NC_SPOT.slice(); }
function ncMapClear() { if (!ncOn() || !PLACES.nicecity) return []; const c = ncMapCfg().clear; return [Array.isArray(c) && c.length >= 4 ? c.slice(0, 4) : NC_CLEAR.slice()]; }
// the map road node (the v2.15 map's MAP_ROADS, world F; in the split build a lazy chunk, so this runs again whenever the map draws)
function ncNode() { const R = window.PawArt && PawArt.MAP_ROADS; if (!ncOn() || !R || !R.nodes) return false; if (!R.nodes.nicecity) R.nodes.nicecity = ncSpot(); return true; }
function ncSync() {
  const on = ncOn();
  if (on && !PLACES.nicecity) PLACES.nicecity = { n: 'Nice City Boardwalk', bond: 2, out: true, nc: true };
  if (!on && PLACES.nicecity) { delete PLACES.nicecity; if (S && S.place === 'nicecity') { S.place = 'yard'; markDirty(); } } // only a suite turns it off (ncTest); in the game it never goes
  if (!on && window.PawArt && PawArt.MAP_ROADS && PawArt.MAP_ROADS.nodes) delete PawArt.MAP_ROADS.nodes.nicecity;
  if (typeof lvLate === 'function') lvLate('place:nicecity', on); // the level-5 row (51_levels.js)
  ncNode(); ncRoamSync(); return on;
}
// the stalls, the boards and the name board: the art's, else the fallback drawing's
const ncStalls = () => { const A = window.PawArt && PawArt.NC_STALLS; return Array.isArray(A) && A.length ? A : NC_STALLS_FB; };
const ncBoards = () => { const A = window.PawArt && PawArt.NC_BOARDS; return A && typeof A === 'object' && Object.keys(A).length ? A : NC_BOARDS_FB; };
const ncBoard = () => { const A = window.PawArt && PawArt.NC_SIGN; return Array.isArray(A) && A.length >= 2 ? A : NC_SIGN_FB; };
// roaming (37_roam.js): the stall boards keep every dog's feet off, the leader comes in at the open front, phones stand the dogs in the front row
function ncRoamSync() {
  if (typeof RM_SCENERY !== 'object') return;
  const B = ncBoards(); RM_SCENERY.nicecity = Object.keys(B).map((c) => { const [x, y, w] = B[c]; return [x - w / 2, y, w, 28, 'board']; });
  RM_LEAD.nicecity = [500, 586]; RM_ZONES_PH.nicecity = [478, 590];
}
function ncPlaceName() { return tt('nc.place', 'Nice City Boardwalk'); }
function ncSign() { return tt('nc.sign', '{place} · open all year', { place: ncPlaceName() }); }
function ncCatName(c) { return c === 'treats' ? tt('nc.c_treats', 'Dog-safe treats') : fmCatName(c); } // the market's "Festival treats" is not this place's: it is open all year
ncSync(); // at load (after the helpers above): before migrate() reads S.place at boot, so a save that stood here reloads here

/* ---------------- the items (from the game's own tables, through the market's fmRow) ---------------- */
function ncItems(cat) { return (NC_ITEMS[cat] || []).map((n) => { const r = fmRow(n); return r ? Object.assign({ cat, mk: 'nicecity' }, r) : null; }).filter(Boolean); }
const ncCats = () => NC_CATS.filter((c) => ncItems(c).length);
const ncAll = () => [].concat(...NC_CATS.map((c) => NC_ITEMS[c]));
// a plain item card until world N draws it (no words)
function ncFbCard(n) {
  const h = [...String(n)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), col = ['#F7A8B8', '#7FD1C7', '#F9C48B', '#C9B3EA'][h % 4];
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" data-ncfb="1"><rect x="14" y="18" width="72" height="66" rx="12" fill="${col}" stroke="#5B3D32" stroke-width="3"/><path d="M28 64 Q50 36 72 64" fill="none" stroke="#5B3D32" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="40" r="7" fill="#FFF3B0" stroke="#5B3D32" stroke-width="2.5"/></svg>`;
}
function ncPic(it) {
  if (it.kind === 'houses') return artReal('house', it.n) || ncFbCard(it.n);
  if (it.kind === 'decor') return artReal('item', it.n) || (HM_DECOR[it.n] && artReal('prop', HM_DECOR[it.n].prop, {}) ? hmDecorArt(it.n) : ncFbCard(it.n));
  if (it.kind === 'beds') return artReal('item', it.n) || (typeof bedSVG === 'function' && bedSVG(it.n)) || ncFbCard(it.n);
  return artReal('item', it.n) || ncFbCard(it.n);
}

/* ---------------- the scene (sceneArt('nicecity'), V234.md 4) ---------------- */
// a plain fallback drawing until world N's ncscene is there: sky, sea, sand, the boardwalk, three stalls with striped awnings, the homes stand and the
// treats cart in front, the stall boards and the name board (the game writes on them). Every fill is its own outlined shape; no words
function ncFbScene(phase) {
  const N = phase === 'night', D = phase === 'dusk', ink = '#5B3D32';
  const sky = N ? '#2E3A63' : D ? '#F6B38E' : '#CFEAF5', sea = N ? '#2D5C73' : D ? '#E08AA0' : '#7FCFD6', sand = N ? '#B9A57E' : '#F6E3B4', wood = N ? '#8E6E52' : '#D9B38C';
  const awn = (x, w, a, b) => { const n = 5, sw = w / n; let o = ''; for (let i = 0; i < n; i++) o += `<path d="M${x + i * sw} 216 h${sw} v40 q${-sw / 2} 12 ${-sw} 0 Z" fill="${i % 2 ? b : a}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`; return o; };
  const stall = (x, w, a, b) => `<rect x="${x + 10}" y="256" width="${w - 20}" height="204" fill="#FFF6E8" stroke="${ink}" stroke-width="3"/><rect x="${x}" y="330" width="${w}" height="40" rx="4" fill="${wood}" stroke="${ink}" stroke-width="3"/>${awn(x, w, a, b)}`;
  const B = NC_BOARDS_FB, boards = Object.keys(B).map((c) => { const [x, y, w] = B[c]; return `<rect x="${x - w / 2}" y="${y}" width="${w}" height="28" rx="5" fill="#E9C99D" stroke="${ink}" stroke-width="2.5"/>`; }).join('');
  const lamp = N || D ? '#FFE27A' : '#FFF6E8';
  return `<svg viewBox="0 0 1000 600" xmlns="http://www.w3.org/2000/svg" data-ncfb="1"><rect width="1000" height="600" fill="${sky}"/>`
    + (D ? `<path d="M0 150 H1000 V230 H0 Z" fill="#F28FA5" stroke="${ink}" stroke-width="2"/><path d="M430 230 a70 70 0 0 1 140 0 Z" fill="#FFC75A" stroke="${ink}" stroke-width="2.5"/>` : '')
    + `<path d="M0 230 H1000 V300 H0 Z" fill="${sea}" stroke="${ink}" stroke-width="2.5"/>`
    + `<path d="M40 214 h60 v16 h-60 Z M120 200 h44 v30 h-44 Z M860 206 h70 v24 h-70 Z" fill="${N ? '#4A4F7A' : '#F4D6E4'}" stroke="${ink}" stroke-width="2"/>`
    + `<path d="M0 300 H1000 V600 H0 Z" fill="${sand}" stroke="${ink}" stroke-width="2.5"/><path d="M0 470 H1000 V600 H0 Z" fill="${wood}" stroke="${ink}" stroke-width="3"/>`
    + `<g stroke="${ink}" stroke-width="2" opacity=".5">${[520, 560].map((y) => `<path d="M0 ${y} H1000"/>`).join('')}</g>`
    + stall(40, 250, '#F7A8B8', '#FFF6E8') + stall(375, 250, '#7FD1C7', '#FFF6E8') + stall(710, 250, '#F7A8B8', '#FFF6E8')
    + `<rect x="352" y="170" width="296" height="44" rx="8" fill="#E9C99D" stroke="${ink}" stroke-width="3"/>`
    + `<rect x="292" y="418" width="90" height="152" rx="6" fill="#C9E7F2" stroke="${ink}" stroke-width="3"/><rect x="626" y="418" width="84" height="152" rx="6" fill="#FDE2E4" stroke="${ink}" stroke-width="3"/>`
    + `<circle cx="648" cy="410" r="10" fill="${lamp}" stroke="${ink}" stroke-width="2"/><circle cx="352" cy="410" r="10" fill="${lamp}" stroke="${ink}" stroke-width="2"/>`
    + boards + `</svg>`;
}
function ncSceneSvg(phase, lit) {
  const key = phase + '|' + (lit ? 1 : 0); if (NC.svg.has(key)) return NC.svg.get(key);
  let sv = artReal('prop', 'ncscene', { phase, lit }), real = !!sv;
  if (sv && window.PawArt && typeof PawArt.tint === 'function') sv = PawArt.tint(sv, { time: phase, lit }); // the winter scene's way: the night tint, the neon and bulbs kept bright
  if (!sv) sv = ncFbScene(phase);
  sv = place(sv, 0, 0, 1000, 600);
  if (real) { if (NC.svg.size >= 4) NC.svg.delete(NC.svg.keys().next().value); NC.svg.set(key, sv); }
  return sv;
}
function ncSceneArt() {
  const phase = timePhase(), lit = phase === 'dusk' || phase === 'night', cats = ncCats();
  const sv = ncSceneSvg(phase, lit);
  const sign = fmSignText(ncSign(), isPhone(), ncBoard());
  const B = ncBoards();
  const boards = Object.keys(B).filter((c) => cats.includes(c)).map((c) => { const [x, y, w] = B[c], t = fmCatShort(c), f = Math.min(19, Math.max(11, w * 1.7 / Math.max(4, [...t].length))); return `<text class="fm-stall-sign nc-stall-sign" x="${x}" y="${(y + 20).toFixed(1)}" text-anchor="middle" font-family="'Caveat',cursive" font-weight="700" font-size="${f.toFixed(1)}" fill="#5B3D32">${esc(t)}</text>`; }).join('');
  // the five stalls are buttons (data-fmstall: the roam's stall rule and the market's hover look; this place binds its own listener, ncStallBind)
  const stalls = ncStalls().filter(([c]) => cats.includes(c)).map(([c, x, y, w, h]) => `<g data-fmstall="${c}" data-ncstall="${c}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/></g>`).join('');
  return `<g class="nc-scene">${sv}</g>${sign}${boards}${stalls}`;
}
function ncPlaceBtn() {
  const pb = $('#placeBtns'); if (!pb) return; pb.querySelectorAll('[data-ncb]').forEach((b) => b.remove());
  if (!ncOn() || !S || S.place !== 'nicecity' || !PLACES.nicecity) return;
  const html = `<button class="btn yes" data-ncb="stalls">${esc(tt('fm.browse', 'Browse the stalls'))}</button>`, home = pb.querySelector('[data-pb="yard"]');
  if (home) home.insertAdjacentHTML('beforebegin', html); else pb.insertAdjacentHTML('beforeend', html);
  pb.querySelector('[data-ncb]').onclick = () => ncSheet();
  ncStallBind();
}
// the stall hit boxes (inside #sceneG, redrawn on a time or weather change): one listener on the svg, which survives the redraw (the market's way)
function ncStallBind() {
  const svg = $('svg.world', view); if (!svg) return;
  svg.querySelectorAll('#sceneG [data-ncstall]').forEach((g) => {
    const k = g.getAttribute('data-ncstall');
    g.classList.add('hot'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
    g.setAttribute('aria-label', tt('fm.stall_label', 'Stall: {stall}', { stall: ncCatName(k) }));
  });
  if (svg.dataset.ncstalls) return;
  svg.dataset.ncstalls = '1';
  const pick = (g) => { if (!g || (typeof blOn === 'function' && blOn()) || !S || S.place !== 'nicecity') return; ncSheet(g.getAttribute('data-ncstall')); };
  svg.addEventListener('click', (e) => { const g = e.target.closest && e.target.closest('[data-ncstall]'); if (g && svg.contains(g)) pick(g); });
  svg.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const g = e.target.closest && e.target.closest('[data-ncstall]');
    if (!g || !svg.contains(g)) return;
    e.preventDefault(); pick(g);
  });
}
function ncArrive() {
  if (!ncOn() || !S || S.place !== 'nicecity' || !PLACES.nicecity) return; v234Fields(S); ncPlaceBtn();
  stage.classList.add('nchere'); onCleanup(() => stage.classList.remove('nchere')); // wide screens hang the HUD's Next tags at the right, clear of the sign (64_nicecity.css)
  if (!S.nc.seen) { S.nc.seen = localISO(); markDirty(); setTimeout(() => { if (S.place === 'nicecity' && modal.hidden) NC.hello = toast(tt('nc.hello', 'Welcome to the Nice City Boardwalk! Rosa brought a little of her sunny home town. Everything you get here stays yours forever.'), 'gold'); }, 800); }
}
on('yard:enter', () => { ncSync(); ncArrive(); });
on('scene:redraw', () => { if (!(ncOn() && S && S.place === 'nicecity')) return; if (!$('#placeBtns [data-ncb]')) ncPlaceBtn(); else ncStallBind(); });

/* ---------------- the stall sheet (the shop sheet pattern: tabs, a scrollable grid, the purchase window; coins only) ---------------- */
let ncTab = 'decor';
const ncOpenSheet = () => (!modal.hidden && $('#modal .panel.nc-pop')) || null;
function ncSheet(cat) {
  if (!S || !ncSync() || !PLACES.nicecity) return null; v234Fields(S);
  const cats = ncCats(); if (cat && cats.includes(cat)) ncTab = cat; if (!cats.includes(ncTab)) ncTab = cats[0]; if (!ncTab) return null;
  const op = ncOpenSheet(), keep = op ? (($('.panel-body', op) || {}).scrollTop || 0) : 0;
  SFX.boop(560); if (typeof audioPlace === 'function') audioPlace('shop');
  const items = ncItems(ncTab), L = topBond();
  const card = (it) => {
    const owned = fmOwned(it), lock = it.bond > L, have = it.kind === 'food' ? (S.inv.food[it.n] || 0) : 0;
    const act = owned ? `<span class="chip own">${esc(tt('fm.owned', 'Owned'))}</span>` : lock ? `<button class="btn" data-ncbuy="${esc(it.n)}" aria-disabled="true">${esc(tt('fm.bond', 'Bond {bond}', { bond: it.bond }))}</button>` : `<button class="btn yes" data-ncbuy="${esc(it.n)}">${esc(it.kind === 'food' ? tt('fm.buy_more', 'Buy…') : tt('fm.buy', 'Buy'))}</button>`;
    return `<div class="sitem nc-card${lock ? ' lockd' : ''}" data-n="${esc(it.n)}" data-kind="${it.kind}"><span class="art${it.kind === 'houses' ? ' house' : ''}">${ncPic(it)}</span><b>${esc(it.name)}</b><span class="desc">${esc(it.desc)}</span>${it.tip ? `<span class="small sh-tip">${esc(it.tip)}</span>` : ''}${priceHTML(it.kind === 'food' ? tt('fm.each', '{n} each', { n: tnum(it.price) }) : tnum(it.price))}${have ? `<span class="small">${esc(tt('fm.in_bag', 'In bag: {n}', { n: have }))}</span>` : ''}${act}</div>`;
  };
  const tabs = `<div class="tabs nc-tabs" role="tablist">${cats.map((c) => `<button class="btn" role="tab" aria-selected="${c === ncTab}" data-nctab="${c}">${esc(ncCatName(c))}</button>`).join('')}</div>`;
  // decision 2 (V234.md 12): one pencil line in the clothes sheet's foot, a button to the Kind shop's Looks tab, no price
  const ks = ncTab === 'clothes' && typeof ksOn === 'function' && ksOn() && typeof ksOpen === 'function'
    ? `<p class="small nc-ks">${esc(tt('nc.ks_line', 'The Nice City Sunset looks are in the Kind shop.'))} <button class="btn" type="button" data-ncks="looks">${esc(tt('ks.btn', 'Kind shop'))}</button></p>` : '';
  const p = openModal(esc(ncPlaceName()), `<p class="small nc-lead">${esc(tt('nc.lead', "Rosa's stalls from Nice City, open all year. Coins only. Everything you get here stays yours forever."))}</p>${tabs}<div class="shopgrid nc-grid">${items.map(card).join('')}</div>`,
    { cls: 'shop nc-pop', foot: `${ks}<p class="small nc-foot">${esc(ncSign())}</p>` });
  const bd = $('.panel-body', p); if (bd && keep) bd.scrollTop = keep;
  // phone review (the market's): the chosen tab in view in its own swipe row, and the first-visit welcome toast off the cards
  const tr = p.querySelector('.nc-tabs'), sel = tr && tr.querySelector('[aria-selected="true"]');
  if (sel && tr.scrollWidth > tr.clientWidth) { const a = sel.getBoundingClientRect().left - tr.getBoundingClientRect().left + tr.scrollLeft, b = a + sel.offsetWidth; if (a < tr.scrollLeft) tr.scrollLeft = a; else if (b > tr.scrollLeft + tr.clientWidth) tr.scrollLeft = b - tr.clientWidth; }
  if (NC.hello) { NC.hello.remove(); NC.hello = null; }
  p.querySelectorAll('[data-nctab]').forEach((b) => { b.onclick = () => { ncTab = b.dataset.nctab; SFX.click(); ncSheet(); }; });
  p.querySelectorAll('[data-ncbuy]').forEach((b) => { b.onclick = () => { const it = items.find((x) => x.n === b.dataset.ncbuy); if (!it) return; if (b.getAttribute('aria-disabled') === 'true') { nope(tt('fm.locked', '{item} opens at Bond {bond}.', { item: it.name, bond: it.bond })); return; } ncBuy(p, it); }; });
  const kb = p.querySelector('[data-ncks]'); if (kb) kb.onclick = () => { SFX.click(); ksOpen('looks'); };
  return p;
}
async function ncBuy(p, it) {
  if (!it || !ncSync() || !ncAll().includes(it.n)) return; SFX.click();
  const stack = it.kind === 'food', owned = fmOwned(it);
  const q = await buyWindow(p, { art: ncPic(it), name: it.name, desc: it.desc, price: it.price, stack, owned, have: stack ? (S.inv.food[it.n] || 0) : owned ? 1 : 0, haveLabel: stack ? tt('fm.in_bag_l', 'In bag') : tt('fm.owned', 'Owned') });
  if (!q || !ncSync() || (!stack && fmOwned(it))) return;
  if (S.coins < it.price * q) { nope(tt('nc.poor', 'Not enough coins. Walks pay well, and Rosa is here every day.')); return; }
  v234Fields(S); fmGive(it, q, 'nicecity');
  ncSheet();
  if (it.kind === 'clothes') { const pp = $('.panel', modal); const w = await confirmIn(pp, esc(tt('fest.wear_q', 'Put the {item} on {name} now?', { item: it.name, name: NAME() })), tt('fm.wear', 'Wear it'), tt('fm.later', 'Later')); if (w) equip(it.n, true); if (!modal.hidden && ncOpenSheet()) ncSheet(); }
}

/* ---------------- the map: the building on the seafront, locked below level 5, "New!" until the first visit; the travel walk ---------------- */
// a plain fallback building until world N's ncmapstall is there (about 260 x 230, like the market tent): a boardwalk, a striped stall and a palm. No words
function ncFbMap(locked) {
  const ink = '#5B3D32', a = locked ? '#D9D4CC' : '#F7A8B8', b = locked ? '#EFEAE3' : '#FFF6E8', w = locked ? '#C9BFB2' : '#D9B38C';
  let awn = ''; for (let i = 0; i < 6; i++) awn += `<path d="M${50 + i * 27} 86 h27 v26 q-13.5 9 -27 0 Z" fill="${i % 2 ? b : a}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 260 230" xmlns="http://www.w3.org/2000/svg" data-ncfb="1"><path d="M10 176 H250 V206 H10 Z" fill="${w}" stroke="${ink}" stroke-width="3"/>`
    + `<rect x="58" y="112" width="146" height="64" fill="${b}" stroke="${ink}" stroke-width="3"/><rect x="50" y="146" width="162" height="22" rx="4" fill="${w}" stroke="${ink}" stroke-width="3"/>${awn}`
    + `<path d="M226 176 q-6 -50 4 -96" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><path d="M230 80 q-30 -14 -46 6 q22 -2 46 -6 Z M230 80 q26 -16 22 12 q-10 -10 -22 -12 Z M230 80 q-6 -28 20 -34 q-10 16 -20 34 Z" fill="${locked ? '#C9C3B8' : '#7FC47A'}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
}
function ncMapSpot() {
  if (!ncOn() || !PLACES.nicecity || typeof mpOn !== 'function' || !mpOn()) return '';
  ncNode();
  const [x, y] = ncSpot(), locked = !!(S && lvPlaceLocked('nicecity')), lit = typeof isNight === 'function' && isNight(), name = esc(ncPlaceName());
  const a = artReal('prop', 'ncmapstall', { lit, locked }) || ncFbMap(locked);
  const aria = S ? lvGoTo('nicecity', ncPlaceName()) : tt('town.go_to', '{locked, select, yes {Go to {place} (locked, Bond {bond})} other {Go to {place}}}', { locked: 'no', place: ncPlaceName(), bond: 2 });
  let chip = '';
  if (locked) { const t = lvOn() ? lvChip(lvPlaceN('nicecity')) : tt('map215.lock', 'Bond {bond}', { bond: PLACES.nicecity.bond }), cw = Math.max(84, [...t].length * 11 + 24); chip = `<g class="mb-lock nc-lock" pointer-events="none"><path d="M-42 -14v-12a14 14 0 0 1 28 0v12" fill="none" stroke="#5B3D32" stroke-width="5" stroke-linecap="round"/><rect x="-50" y="-16" width="44" height="36" rx="6" fill="#FCE59A" stroke="#5B3D32" stroke-width="2.4"/><circle cx="-28" cy="-2" r="4" fill="#5B3D32"/><rect x="0" y="-12" width="${cw}" height="30" rx="8" fill="#F28FA5" stroke="#5B3D32" stroke-width="1.8"/><text x="${(cw / 2).toFixed(1)}" y="11" text-anchor="middle" font-family="'Caveat',cursive" font-weight="700" font-size="24" fill="#fff">${esc(t)}</text></g>`; }
  const stk = !locked && S && S.nc && !S.nc.seen ? (() => { const t = tt('nc.new', 'New!'), w = Math.max(68, [...t].length * 12 + 22); return `<g class="mb-sticker nc-new" data-kind="new" pointer-events="none" transform="translate(74 -96) rotate(8)"><rect x="${-w / 2}" y="-15" width="${w}" height="28" rx="8" fill="#F28FA5" stroke="#5B3D32" stroke-width="2"/><text y="7" text-anchor="middle" font-family="'Caveat',cursive" font-weight="700" font-size="22" fill="#5B3D32">${esc(t)}</text></g>`; })() : '';
  return `<g class="mb nc-mb" data-area="nicecity"${locked ? ' data-locked="1"' : ''}${stk ? ' data-sticker="new"' : ''} role="button" tabindex="0" aria-label="${esc(aria)}" transform="translate(${x} ${y})">`
    + `<ellipse class="mb-shadow" cx="0" cy="40" rx="96" ry="14" fill="#5B3D32" opacity=".13"/><g class="mb-lift" style="transform-box:fill-box;transform-origin:50% 80%"><rect class="mb-box" x="-150" y="-140" width="300" height="260" fill="none"/>${place(a, -130, -130, 260, 230)}${chip}`
    + `<text class="mb-cap" x="0" y="96" text-anchor="middle" font-family="'Caveat',cursive" font-weight="700" font-size="31" fill="#5B3D32" stroke="#FFFBF3" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${name}</text>${stk}</g>`
    + `<ellipse class="mb-hit" cx="0" cy="-10" rx="132" ry="120" fill="transparent"/></g>`;
}
// the road node the last short leg starts from: the art's (PawArt.NC_MAP.via), else the nearest node on the roads
function ncVia() {
  const R = window.PawArt && PawArt.MAP_ROADS; if (!R || !R.nodes) return null;
  const v = ncMapCfg().via; if (v && R.nodes[v] && v !== 'nicecity') return v;
  const [x, y] = ncSpot(), linked = new Set(); (R.edges || []).forEach((e) => { linked.add(e.a); linked.add(e.b); });
  let best = null, bd = Infinity; Object.keys(R.nodes).forEach((k) => { if (k === 'nicecity' || k === 'fmarket' || !linked.has(k)) return; const n = R.nodes[k], d = Math.hypot(n[0] - x, n[1] - y); if (d < bd) { bd = d; best = k; } });
  return best;
}
// the travel walk: to the boardwalk along the roads to its node, then the last short leg; from it, that leg first
function ncRoute(from, k) {
  if (from !== 'nicecity' && k !== 'nicecity') return null;
  if (!ncNode()) return null;
  const R = PawArt.MAP_ROADS, via = ncVia(), spot = R.nodes.nicecity; if (!via || !spot) return null;
  const other = from === 'nicecity' ? k : from; if (other === 'nicecity') return null;
  const r = other === via ? { pts: [R.nodes[via].slice()], nodes: [via] } : (from === 'nicecity' ? mpRoute(via, other) : mpRoute(other, via));
  if (!r) return null;
  if (k === 'nicecity') return { pts: r.pts.concat([spot.slice()]), nodes: r.nodes.concat('nicecity') };
  return { pts: [spot.slice()].concat(r.pts), nodes: ['nicecity'].concat(r.nodes) };
}

/* ---------------- Gerald's letter (once ever): the first home yard visit with the place open (level 5, or at once for an old save already past it) ---------------- */
function ncLetter() {
  if (!ncOn() || !S || !PLACES.nicecity || typeof mailPush !== 'function' || S.place !== 'yard') return false; v234Fields(S);
  if (S.nc.letter || lvPlaceLocked('nicecity')) return false;
  S.nc.letter = localISO(); markDirty();
  mailPush({ kind: 'news', id: 'nc_open', from: tt('dd.news_from', 'Gerald'), title: tt('nc.letter_title', 'A little Nice City on our seafront'), text: tt('nc.letter_text', 'Rosa has come all the way from Nice City, a sunny seaside town where everyone is nice, and opened her stalls on our seafront. They are there all year, by day and by night, when the neon palms light up. Look for the boardwalk on the map.'), ps: tt('nc.letter_ps', 'Gerald, who has been told that a sun visor is not a hat. It is half a hat.') });
  NC.letters++; return true;
}
on('yard:enter', () => { if (ncOn()) setTimeout(() => { if (cur.mode === 'yard') ncLetter(); }, 1700); });
on('game:ready', () => { setTimeout(() => { ncSync(); ncExpose(); }, 0); });
on('act', (a) => { if (a && a.kind === 'buy' && a.shop === 'nicecity') { NC.acts.push(a); if (NC.acts.length > 60) NC.acts.shift(); } }); // the test hook reads them

/* ---- tests: window.__paw.nc ---- */
function ncExpose() {
  if (!window.__paw || window.__paw.nc) return;
  window.__paw.nc = {
    on: () => ncOn(), sync: () => ncSync(), allow: (v) => { prefs.ncTest = !!v; return ncSync(); }, items0: JSON.parse(JSON.stringify(NC_ITEMS)), cats: () => ncCats(), all: () => ncAll(),
    items: (c) => ncItems(c).map((x) => ({ n: x.n, kind: x.kind, price: x.price, bond: x.bond })), row: (n) => fmRow(n), owned: (n) => { const r = fmRow(n); return r ? fmOwned(r) : false; },
    sheet: (c) => ncSheet(c), sign: () => ncSign(), signText: (ph) => fmSignText(ncSign(), !!ph, ncBoard()), name: () => ncPlaceName(), mapSpot: () => ncMapSpot(), spot: () => ncSpot(), via: () => ncVia(), route: (a, b) => ncRoute(a, b),
    letter: () => ncLetter(), get letters() { return NC.letters; }, svgCache: () => [...NC.svg.keys()], stalls: () => ncStalls().map((s) => s.slice()), boards: () => ncBoards(), board: () => ncBoard(), balls: Object.keys(NC_BALLS), fb: (n) => ncFbCard(n), fbScene: (ph) => ncFbScene(ph || 'day'), fbMap: (l) => ncFbMap(!!l), migrate: (s) => v234Fields(s), cap: (n) => HOUSE_CAP[n] || 1, move: (n) => { switchHouse(n); return S.house; },
    acts: () => NC.acts.slice(), msBuy: (a) => { const r = MS_POOL.find((x) => x.id === 'buy'); return !!(r && r.m(a)); }, smBuy: (a) => { let r = null; if (typeof SM_CH !== 'undefined') SM_CH.forEach((c) => c.tasks.forEach((k) => { if (k.id === 'c3_buy') r = k; })); return !!(r && r.m(a)); }, festOn: () => festOn('nicecity'), unlocks: (L) => unlocksFor(L), track: (L) => ddTrackRows(L, D()),
    tables: () => JSON.parse(JSON.stringify({ clothes: CLOTHES.filter((x) => x.nc || x.ks === 'nicecity'), toys: TOYS.filter((x) => x.nc), houses: HOUSES.filter((x) => x.nc), beds: BEDS.filter((x) => x.nc), food: FOOD.filter((x) => x.nc), decor: Object.keys(HM_DECOR).filter((n) => HM_DECOR[n].nc).map((n) => Object.assign({ n }, HM_DECOR[n])) })),
    stall: () => (typeof fsStallItems === 'function' ? fsStallItems().map((x) => x.n) : []), fav: (k) => { try { const st = freshState(k || 'mutt', 'Test', 'male'); return [].concat(st.dog.favFood, [st.dog.favToy]); } catch (e) { return ['ERR ' + e.message]; } }
  };
}
setTimeout(ncExpose, 0);
