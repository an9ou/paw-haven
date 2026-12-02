/* ======================= v1.6: the bigger town + trick training ======================= */
/* ---- data: places, routes, loot ---- */
const NEW_PLACES = ['square', 'cafe', 'dogpark', 'vet', 'salon', 'hilltop', 'pier'];
Object.assign(PLACES, {
  square: { n: 'Town Square', bond: 1, out: true }, cafe: { n: 'Pupuccino Café', bond: 1, out: false }, dogpark: { n: 'Dog Park', bond: 2, out: true },
  vet: { n: 'Vet Clinic', bond: 1, out: false }, salon: { n: 'Grooming Salon', bond: 3, out: false }, hilltop: { n: 'Hilltop Meadow', bond: 4, out: true }, pier: { n: 'Lighthouse Pier', bond: 6, out: true }
});
Object.assign(ROUTES, {
  town: { n: 'Town Loop', bond: 1, secs: 60, energy: 15, happy: 15, clean: 5, coins: [25, 35], bp: 9, pool: ['coin', 'leaf', 'bone'] },
  hilltop: { n: 'Hilltop Trail', bond: 4, secs: 75, energy: 25, happy: 25, clean: 10, coins: [45, 60], bp: 12, pool: ['coin', 'flower', 'leaf'] },
  pier: { n: 'Pier Boardwalk', bond: 6, secs: 75, energy: 25, happy: 25, clean: 10, coins: [55, 70], bp: 13, pool: ['coin', 'shell'] }
});
// v2.14 i18n: the shown names of places and routes. The definitions above and below stay English (ids and save values); the v1.6 and v2.8 names are
// tt() keys because they are added with Object.assign (not a table the extractor knows), the older ones come from the places / routes tables of 00_core.js.
function townPlaceName(k) {
  const p = PLACES[k]; if (!p) return k; const mp = mpPlaceName(k); if (mp) return mp; // v2.15: the new places and Kibble Corner while mpOn()
  switch (k) {
    case 'square': return tt('town.place_square', 'Town Square');
    case 'cafe': return tt('town.place_cafe', 'Pupuccino Café');
    case 'dogpark': return tt('town.place_dogpark', 'Dog Park');
    case 'vet': return tt('town.place_vet', 'Vet Clinic');
    case 'salon': return tt('town.place_salon', 'Grooming Salon');
    case 'hilltop': return tt('town.place_hilltop', 'Hilltop Meadow');
    case 'pier': return tt('town.place_pier', 'Lighthouse Pier');
    case 'fujihill': return tt('town.place_fujihill', 'Mt. Fuji Lookout');
    default: return typeof TK_PLACES !== 'undefined' && TK_PLACES[k] ? tkPlaceName(k) : tdata('places.' + k + '.n', p.n); // overlap leftovers: the six Tokyo places have their names in data.tk_places (39_tokyo.js), PLACES[k].n is only the English copy
  }
}
function townRouteName(k) {
  const r = ROUTES[k]; if (!r) return k;
  switch (k) {
    case 'town': return tt('town.route_town', 'Town Loop');
    case 'hilltop': return tt('town.route_hilltop', 'Hilltop Trail');
    case 'pier': return tt('town.route_pier', 'Pier Boardwalk');
    default: return tdata('routes.' + k + '.n', r.n);
  }
}
// "a, b or c" for a list of shown words (tlist is the "and" list)
function townOrList(a) { return a.length < 2 ? a.join('') : tt('town.or_join', '{head} or {last}', { head: a.slice(0, -1).join(tt('town.or_sep', ', ')), last: a[a.length - 1] }); }
function townRouteWord(k) {
  switch (k) {
    case 'town': return tt('town.route_word_town', 'around town');
    case 'hilltop': return tt('town.route_word_hilltop', 'up on the hilltop');
    case 'pier': return tt('town.route_word_pier', 'on the pier');
    default: return tdata('route_word.' + k, ROUTE_WORD[k] || '');
  }
}
function townRouteHint(k) {
  switch (k) {
    case 'town': return tt('town.route_hint_town', 'Found around town...');
    case 'hilltop': return tt('town.route_hint_hilltop', 'Found up on the hilltop...');
    case 'pier': return tt('town.route_hint_pier', 'Found on the pier...');
    default: return tdata('route_hint.' + k, ROUTE_HINT[k] || '');
  }
}
const LOOT16 = { town: ['Lucky Penny', "Duck's Picnic Sandwich", 'Rubber Chicken', 'Wild Berries'], hilltop: ['Acorn Cap', 'Explorer Goggles', 'Glow Ball', 'Wild Berries', 'Golden Bone'], pier: ['Seashell Necklace', 'Driftwood Stick', 'Sparkle Stone', 'Golden Bone'] };
Object.keys(LOOT16).forEach((r) => LOOT16[r].forEach((n) => { const t = TREASURES.find((x) => x.n === n); if (t && !t.routes.includes(r)) t.routes.push(r); }));
Object.assign(ROUTE_WORD, { town: 'around town', hilltop: 'up on the hilltop', pier: 'on the pier' });
Object.assign(ROUTE_HINT, { town: 'Found around town...', hilltop: 'Found up on the hilltop...', pier: 'Found on the pier...' });
/* ---- v2.8 Mt. Fuji Lookout (V28.md section 12.4): a town place only while jpOn() and JAPAN SCENE ART's PawArt.scene('fujihill') exists
   (world C lists it in WORLD_C_SCENES). Under the harness it needs prefs.jpTest. FUJI HILL adds its lines to PLACE_LINES (00_core.js) from 33_japan.js. */
const JP_PLACE = { n: 'Mt. Fuji Lookout', bond: 2, out: true };
const jpSceneReady = () => !!(window.PawArt && Array.isArray(PawArt.WORLD_C_SCENES) && PawArt.WORLD_C_SCENES.includes('fujihill'));
// adds or removes PLACES.fujihill; call it again after changing prefs.jpTest at run time (a save standing on the hill goes home)
function jpPlaceSync() {
  if (jpOn() && jpSceneReady()) { if (!PLACES.fujihill) PLACES.fujihill = Object.assign({}, JP_PLACE); }
  else { delete PLACES.fujihill; if (S && S.place === 'fujihill') S.place = 'yard'; }
  return !!PLACES.fujihill;
}
jpPlaceSync();
// the hill is on the map and open (Bond 2): the gate of the Fuji missions and the letter
function jpHillOpen() { return !!(S && PLACES.fujihill && wOpen('place', 'fujihill', PLACES.fujihill.bond)); } // v2.22: the town level with lvOn
const PUBLIC_AUDIENCE = ['park', 'square', 'dogpark'];
const isIndoor = () => !!(S && PLACES[S.place] && PLACES[S.place].out === false);

/* ---- scene fallback while world C is missing: a similar existing scene + a doodle sign ---- */
const SCENE_FB = { square: 'market', cafe: 'house', dogpark: 'park', vet: 'shelter', salon: 'house', hilltop: 'woods', pier: 'beach' };
function placeSign(name) {
  const t = townPlaceName(name);
  return `<g class="fbsign" transform="translate(820 140) rotate(3)" pointer-events="none"><path d="M0 70 V170" stroke="#5B3D32" stroke-width="6"/><rect x="-120" y="0" width="240" height="72" rx="10" fill="#FFF3DA" stroke="#5B3D32" stroke-width="4"/><text x="0" y="48" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="${t.length > 13 ? 30 : 36}" fill="#5B3D32">${esc(t)}</text></g>`;
}

/* ---- place features ---- */
function cafeMenu() {
  const d = D(), done = d.cafeDay === todayKey();
  const items = [{ n: 'Pupuccino', dn: tt('town.cafe_pupuccino', 'Pupuccino'), price: 12, happy: 10, hunger: 5, note: tt('town.cafe_pupuccino_note', 'A tiny cup of frothed, lactose-free milk foam. Dog-safe, no coffee, no sugar.') }, { n: 'Doggy Donut', dn: tt('town.cafe_donut', 'Doggy Donut'), price: 18, happy: 15, hunger: 8, note: tt('town.cafe_donut_note', 'Oat flour, pumpkin and a yoghurt drizzle. A dog-safe recipe: no chocolate, no xylitol, no sugar glaze.') }];
  const p = openModal(townPlaceName('cafe'), `<p class="small">${tt('town.cafe_welcome_html', '"Welcome! One café treat per pup per day." {done, select, yes {<b>{name} already had today\'s treat.</b>} other {}} {coins, plural, one {You have # Paw Coin.} other {You have # Paw Coins.}}', { done: done ? 'yes' : 'no', name: d.name, coins: S.coins })}</p><div class="shopgrid">${items.map((it) => `<div class="sitem"><span class="art">${art('item', it.n)}</span><b>${esc(it.dn)}</b><span class="desc">${esc(it.note)}<br>${esc(tt('town.cafe_gain', '+{happy} Happiness, +{hunger} Hunger', { happy: it.happy, hunger: it.hunger }))}</span>${priceHTML(it.price)}<button class="btn yes" data-cafe="${esc(it.n)}" ${done ? 'aria-disabled="true"' : ''}>${tt('town.cafe_order', 'Order and serve')}</button></div>`).join('')}</div>`, { cls: 'shop' });
  p.querySelectorAll('[data-cafe]').forEach((b) => { b.onclick = () => {
    const it = items.find((x) => x.n === b.dataset.cafe); if (D().cafeDay === todayKey()) { nope(tt('town.cafe_once', 'One café treat per dog per day. {name} is pretending not to know that.', { name: NAME() })); return; }
    if (S.coins < it.price) { nope(tt('town.cafe_broke', 'Not enough coins. The barista is sympathetic but firm.')); return; }
    S.coins -= it.price; D().cafeDay = todayKey(); SFX.kaching(); closeModal(); markDirty();
    // v2.5: the treat is served in the bowl (shown only while the dog eats), like every other food
    busy = true; hideBubble(); setBowl(it.n); dogTo(-125, 0, 1, 0.8); renderDog('walk', 'left'); setTimeout(() => { renderDog('eat', 'left', true); SFX.slurp(); }, 850);
    setTimeout(() => { setBowl(null); dogTo(0, 0, 1, 0.8); addStat('happy', it.happy); addStat('hunger', it.hunger); setTimeout(() => { busy = false; renderDog(dogPoseNow()); }, 900); setTemp('happy', 1400); updateHUD(); toast(tt('town.cafe_enjoyed', '{name} enjoyed a {item}. {treat, select, pupuccino {{sex, select, female {She has a foam moustache now.} other {He has a foam moustache now.}}} other {{sex, select, female {She ate it in one bite. Of course.} other {He ate it in one bite. Of course.}}}} +{happy} Happiness.', { name: NAME(), item: it.dn, treat: it.n === 'Pupuccino' ? 'pupuccino' : 'other', sex: S.dog.sex, happy: it.happy }), 'good'); }, 2300);
  }; });
}
function vetCheck(id) {
  const d = (id && dogById(id)) || D(), done = d.vetDay === todayKey();
  const preg = !!(d.preg && d.preg.due);
  const pick = S.dogs.length > 1 ? `<div class="vdogs" role="group" aria-label="${tt('town.vet_which', 'Which dog?')}">${S.dogs.map((x) => `<button class="dchip vdog" data-vdog="${esc(x.id)}" aria-pressed="${x.id === d.id}" title="${esc(x.name)}">${headSVG(x)}<span>${esc(x.name)}</span></button>`).join('')}</div>` : '';
  const p = openModal(townPlaceName('vet'), `<div class="vetcard vet2">${pick}<p>${tt('town.vet_intro', 'Dr. Paws peers over tiny glasses. "Check-up is 30 coins, once a day per pup."')}</p>
    <div class="wrap"><button class="btn yes big" id="vetGo" ${done ? 'aria-disabled="true"' : ''}>${done ? tt('town.vet_checked', 'Checked today') : preg ? tt('town.vet_check_preg', 'Expecting check-up (30)') : tt('town.vet_check', 'Check-up (30)')}</button></div>
    ${vetV2Options(d)}</div>`);
  p.querySelectorAll('[data-vdog]').forEach((b) => { b.onclick = () => { SFX.click(); vetCheck(b.dataset.vdog); }; });
  vetV2Bind(p, d);
  $('#vetGo', p).onclick = () => withDog(d, () => {
    if (D().vetDay === todayKey()) { nope(tt('town.vet_already', 'Already checked today. The vet says go have fun.')); return; }
    if (S.coins < 30) { nope(tt('town.vet_broke', 'Not enough coins for a check-up.')); return; }
    S.coins -= 30; D().vetDay = todayKey(); SFX.kaching(); barkDog(D(), 'huff', { player: true }); const b = addBond(5, { raw: true }); if (d.id === S.activeId) tempPose = null; markDirty(); updateHUD();
    const kg = (dogInfo(d.key).breed.length / 2 + 6).toFixed(1);
    openModal(tt('town.vet_card', 'Health card: {name}', { name: esc(d.name) }), `<div class="vetcard"><p>${tt('town.vet_weight_html', '<b>Weight:</b> {kg} kg of pure opinion.', { kg: tnum(+kg, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}</p><p>${tt('town.vet_coat_html', '<b>Coat:</b> {coat}. Shiny enough to see your future in it.', { coat: coatShown(coatNameOf(d), d.key) || tt('town.vet_shiny', 'Shiny') })}</p><p>${tt('town.vet_teeth_html', '<b>Teeth:</b> All present. Several are suspicious of carrots.')}</p><p>${tt('town.vet_nose_html', '<b>Nose:</b> Cold and wet. As it should be.')}</p>${preg ? vetScanHTML(d) : ''}<p class="small">${tt('town.vet_sniffles', '{sex, select, female {No sniffles. +{bond} Bond (brave girl).} other {No sniffles. +{bond} Bond (brave boy).}}', { sex: d.sex, bond: b })}</p></div>`, { foot: `<button class="btn yes" id="vetOk">${tt('town.vet_ok', 'Good dog!')}</button>` });
    $('#vetOk').onclick = () => closeModal(); toast(tt('town.vet_survived', '{name} survived the vet. Barely. Dramatically. +{bond} Bond.', { name: NAME(), bond: b }), 'good');
  });
}
const fluffyOn = (d = D()) => !!(d && d.fluffyUntil && S.gameMin < d.fluffyUntil);
function salonGroom() {
  const p = openModal(townPlaceName('salon'), `<p>${tt('town.salon_intro_html', '"Full groom: bath, blow-dry, a bow if they allow it. 40 coins." Cleanliness goes to 100 and {name} gets <b>Fresh &amp; Fluffy</b> for a game day: Happiness drops at half speed.', { name: NAME() })}</p>`, { foot: `<button class="btn no" id="slNo">${tt('town.salon_no', 'Not today')}</button><button class="btn yes big" id="slGo">${tt('town.salon_go', 'Full groom (40)')}</button>` });
  $('#slNo', p).onclick = () => closeModal();
  $('#slGo', p).onclick = () => {
    if (S.coins < 40) { nope(tt('town.salon_broke', 'Not enough coins. The groomer gives a sad little snip of the scissors.')); return; }
    S.coins -= 40; SFX.kaching(); S.stats.clean = 100; D().fluffyUntil = S.gameMin + 1440; closeModal(); markDirty(); SFX.splash(); setTimeout(() => SFX.shake(), 300);
    exTrig(D(), 'brush', { pose: 'idle', draw: false }); renderDog('shake', 'right', true); setTimeout(() => { renderDog(dogPoseNow(), 'right', true); drawFluff(); }, 900); // v2.13: a face after the groom
    toast(tt('town.salon_done', '{sex, select, female {{name} is Fresh & Fluffy! She smells like a cloud that went to university.} other {{name} is Fresh & Fluffy! He smells like a cloud that went to university.}}', { name: NAME(), sex: S.dog.sex }), 'gold'); updateHUD();
  };
}
function drawFluff() { const g = $('#fluffFx'); if (!g) return; g.innerHTML = fluffyOn() ? `<g class="fluffspark">${doodle('spark', 330, 330, 0.7)}${doodle('spark', 545, 300, 0.55, 20)}${doodle('spark', 470, 270, 0.45, 40)}</g>` : ''; }
function squareNotice() {
  dailyCheck(); const n = S.daily.squareShows || 0, done = !!S.daily.squareGoal;
  openModal(tt('town.notice_title', 'Town notice'), `<div class="notice"><p>${tt('town.notice_goal_html', "<b>Today's mini-goal:</b> Show 3 tricks here in Town Square.")}</p><p>${tt('town.notice_reward_html', 'Reward: +30 coins. {done, select, yes {<b>Done! The mayor clapped (one hand).</b>} other {Progress: {n}/3.}}', { done: done ? 'yes' : 'no', n })}</p><p class="small">${tt('town.notice_board_html', "Also on the board: \"LOST: one tennis ball. Answers to 'ball'.\" · \"Fountain is not a water bowl (it is a little bit).\"")}</p></div>`);
}
function socialise() {
  if (busy) return; const now = S.gameMin;
  if (now - (S.socialAt || -99) < 10) { nope(tt('town.social_wait', 'Everyone is still sniffing from last time. Give it a minute.')); return; }
  S.socialAt = now; const k = PICK(dogsList().filter((d) => d.key !== S.dog.key)).key; SFX.bark(BARK[k] || 1); addStat('happy', 8);
  toast(tt('town.social_met', '{name} met a {breed}. They sniffed, ran in circles and agreed to be best friends forever (5 minutes). +8 Happiness.', { name: NAME(), breed: tbreed(k) }), 'good'); updateHUD();
}
function kiteWatch() {
  const fx = $('#fx'); if (!fx) return;
  const c = typeof grWide === 'function' && grOn() && grWide() ? grCam() : null, dx = c ? Math.round(c.x + c.w * 0.65 - 650) : 0; // v2.15: on a wide floor (the 1600-wide hilltop) the kite flies in the camera's window
  fx.insertAdjacentHTML('beforeend', `<g class="kitefx"${dx ? ` transform="translate(${dx} 0)"` : ''}><path d="M0 0 L24 -30 L48 0 L24 30 Z" fill="#F28FA5" stroke="#5B3D32" stroke-width="3" transform="translate(650 120)"/><path d="M674 150 Q700 220 660 300" fill="none" stroke="#5B3D32" stroke-width="2" stroke-dasharray="4 5"/></g>`);
  setTimeout(() => { const k = fx.querySelector('.kitefx'); if (k) k.remove(); }, 4200);
  const h = dogHeadWorld(); say(PICK([tt('town.kite_1', 'A kite! I will catch it with my mind.'), tt('town.kite_2', 'That bird is rectangular. Suspicious.'), tt('town.kite_3', 'I could fly too. I just choose not to.')]), h.x, h.y, 2600);
}

/* ---- the town map: pan + zoom ---- */
const FB_PINS = { square: [1900, 330], cafe: [2180, 560], vet: [1880, 760], salon: [2170, 980], dogpark: [1920, 1220], hilltop: [760, 150], pier: [1300, 1390] };
let MAPV = null;
function mapArt(locked) {
  if (mpMapReady()) return mpMapArt(); // v2.15: the new town map (world F, 42_map215.js)
  const bonds = {}; Object.keys(PLACES).forEach((k) => { bonds[k] = PLACES[k].bond; });
  const tags = lvOn() ? lvTags(locked) : null; // v2.22: the lock tags say "Level {n}" (the art draws "Bond {n}" without them)
  const raw = art('scene', 'map', Object.assign({ locked, bonds }, tags ? { tags } : {}, jpOn() ? { jp: true } : {}, PLACES.fujihill ? { fujiPin: JP_MAP_PIN.big } : {}, tkMapOpts())); // v2.11: station = the Station pin (TOKYO ART D) // v2.8: jp = the Fuji landmark, fujiPin = where SCENE ART draws <g data-area="fujihill">
  const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(raw || ''), W0 = m ? +m[1] : 1000, H0 = m ? +m[2] : 600;
  const big = W0 > 1500 && Array.isArray(PA().MAP_AREAS);
  if (big) return { W: W0, H: H0, svg: `<g id="sceneG" data-scene="map" data-noenv="1">${place(raw, 0, 0, W0, H0)}</g>${jpMapPin(raw, JP_MAP_PIN.big)}${tkMapPin(raw, TK_MAP_PIN.big)}`, areas: PA().MAP_AREAS };
  // fallback town: today's map, enlarged, with doodle pins for the new places around it
  const W = 2400, H = 1500, ox = 100, oy = 260, sc = 1.6;
  const roads = `<g fill="none" stroke="#D9C7AB" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 18"><path d="M1700 700 C1800 650 1850 400 1900 330 M1700 700 C1900 640 2050 600 2180 560 M1700 760 L1880 760 M1700 820 C1900 900 2050 950 2170 980 M1700 900 C1800 1000 1880 1150 1920 1220 M760 150 C760 250 700 260 700 320 M1100 1210 C1150 1300 1250 1350 1300 1390"/></g>`;
  const deco = [[1780, 180], [2300, 260], [2300, 1350], [600, 1350], [300, 160], [1500, 160], [2050, 1400]].map(([x, y], i) => i % 2 ? `<g transform="translate(${x} ${y})" stroke="#5B3D32" stroke-width="3"><rect x="-26" y="-20" width="52" height="40" fill="#F9E3C8"/><path d="M-32 -20 L0 -46 L32 -20 Z" fill="#E8A598"/></g>` : `<g transform="translate(${x} ${y})" stroke="#5B3D32" stroke-width="3"><path d="M0 30 V8" /><circle r="26" cy="-6" fill="#BFD8A6"/></g>`).join('');
  const pins = NEW_PLACES.filter((k) => !new RegExp(`data-area="${k}"`).test(raw)).map((k) => fbPinSVG(k, FB_PINS[k], k)).join('') + jpMapPin(raw, JP_MAP_PIN.fb) + tkMapPin(raw, TK_MAP_PIN.fb);
  return { W, H, areas: null, svg: `<rect width="${W}" height="${H}" fill="#FFFBF3"/><text x="${W / 2}" y="90" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="72" fill="#5B3D32">${esc(tt('town.map_title', 'Doodle Doggo Town'))}</text>${roads}${deco}<g id="sceneG" data-scene="map" data-noenv="1">${place(raw, ox, oy, 1000 * sc, 600 * sc)}</g>${pins}` };
}
// a plain doodle pin for a place the map art does not draw yet (the v1.6 town places, v2.8 Mt. Fuji Lookout). icon: the PawArt.icon name
function fbPinSVG(k, [x, y], icon) {
  const P = PLACES[k], lock = lvPlaceLocked(k), pn = townPlaceName(k);
  return `<g data-area="${k}" class="fbpin${lock ? ' locked' : ''}" transform="translate(${x} ${y})"><circle r="78" fill="#FFFBF3" stroke="#5B3D32" stroke-width="5"/><g transform="translate(-44 -62)">${place(iconOr(icon, `<circle r="14" fill="#F28FA5" stroke="#5B3D32" stroke-width="2"/>`), 0, 0, 88, 88)}</g><text y="${lock ? 62 : 58}" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="${pn.length > 13 ? 26 : 30}" fill="#5B3D32">${esc(pn)}</text>${lock ? `<g transform="translate(40 -66) rotate(8)"><rect x="-44" y="-18" width="88" height="34" rx="8" fill="#F28FA5" stroke="#5B3D32" stroke-width="3"/><text y="8" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="24" fill="#fff">${esc(lvOn() ? lvChip(lvPlaceN(k)) : tt('town.bond_tag', 'Bond {bond}', { bond: P.bond }))}</text></g>` : ''}</g>`;
}
// UI/UX T7 (phones): the location chip floats over the top of the map, so the map can be pulled down past it and the top place names (Hilltop Meadow) come clear
function mapTopPad() { if (!isPhone()) return 40; const st = $('#status'), pan = $('#mapPan'); if (!st || st.hidden || !st.offsetParent || !pan) return 40; return Math.max(40, Math.round(st.getBoundingClientRect().bottom - pan.getBoundingClientRect().top + 10)); }
function mapApply() {
  const M = MAPV; if (!M) return; const inner = $('#mapInner'); if (!inner) return;
  const s = M.base * M.z, vw = M.vw, vh = M.vh, mw = M.W * s, mh = M.H * s;
  M.tx = mw <= vw ? (vw - mw) / 2 : clamp(M.tx, vw - mw - 40, 40); M.ty = mh <= vh ? (vh - mh) / 2 : clamp(M.ty, vh - mh - 40, mapTopPad());
  inner.style.transform = `translate(${M.tx.toFixed(1)}px, ${M.ty.toFixed(1)}px) scale(${s.toFixed(4)})`; inner.style.setProperty('--inv', (1 / s).toFixed(4));
  const zl = $('#mapZoomLbl'); if (zl) zl.textContent = Math.round(M.z * 100) + '%';
  const pb = M.pinBox, pin = $('#mapPin'); if (pb && pin) { const lx = pb.x - 46 / s, rx = pb.x + pb.w + 46 / s; pin.style.left = ((M.tx + lx * s >= 46 || M.tx + rx * s > M.vw - 46) ? lx : rx).toFixed(1) + 'px'; pin.style.top = (pb.y + pb.h * 0.62).toFixed(1) + 'px'; } // phones: the pin keeps a fixed screen gap from its place at every zoom, on the side with room for its label
}
function mapCenter(k, anim) { const M = MAPV; if (!M) return; const c = M.centers[k]; if (!c) return; const s = M.base * M.z; M.tx = M.vw / 2 - c[0] * s; M.ty = M.vh / 2 - c[1] * s; const inner = $('#mapInner'); if (inner) inner.style.transition = anim ? 'transform .35s ease-out' : ''; mapApply(); if (anim) setTimeout(() => { if (inner) inner.style.transition = ''; }, 380); }
function mapZoomAt(f, px, py) { const M = MAPV; if (!M) return; const z0 = M.z, z1 = clamp(z0 * f, 0.6, 1.6); if (z1 === z0) return; const s0 = M.base * z0, s1 = M.base * z1; const mx = (px - M.tx) / s0, my = (py - M.ty) / s0; M.z = z1; M.tx = px - mx * s1; M.ty = py - my * s1; mapApply(); }
// overlap leftovers (24 Nov 2026): the desktop hover tip goes above its place, else below, else to a side, where it covers no other place's name or
// ribbon (map text outside the place it names) and none of the map's controls (at 1280 "Town Square: go hang out" lay on the Winter Market's
// "Festival!" ribbon, "Winter Market: go hang out" on the Shelter's name); with no clear spot, the one that covers the least
function mapTipPlace(tip, g, r, vr) {
  const tw = tip.offsetWidth, th = tip.offsetHeight || 40, cx = r.left - vr.left + r.width / 2, X = (x) => clamp(x, 8, vr.width - tw - 8);
  const keep = [...view.querySelectorAll('#mapInner svg text')].filter((e) => !g.contains(e) && e.textContent.trim().length > 1).map((e) => e.getBoundingClientRect())
    .concat(['#mapZoom', '#mapX', '#status', '#mapGo:not([hidden])'].map((q) => $(q)).filter((e) => e && e.offsetParent).map((e) => e.getBoundingClientRect()))
    .filter((b) => b.width && b.height).map((b) => [b.left - vr.left, b.top - vr.top, b.right - vr.left, b.bottom - vr.top]);
  const top = r.top - vr.top, bot = r.bottom - vr.top, ys = [top - 46, bot + 8, top - 46 - th, bot + 8 + th].filter((y) => y >= 8 && y + th <= vr.height - 8);
  const xs = [cx - tw / 2, cx - tw + 24, cx - 24, cx - tw * 1.25, cx + tw * 0.25];
  let best = null;
  (ys.length ? ys : [Math.max(8, top - 46)]).forEach((y, i) => xs.forEach((x0, j) => {
    const x = X(x0), a = keep.reduce((m, b) => m + Math.max(0, Math.min(x + tw, b[2]) - Math.max(x, b[0])) * Math.max(0, Math.min(y + th, b[3]) - Math.max(y, b[1])), 0), sc = a * 10 + i * 40 + j * 15;
    if (!best || sc < best.sc) best = { sc, x, y };
  }));
  tip.style.left = best.x + 'px'; tip.style.top = best.y + 'px';
}
// v2.5 FIXES A: on phones the X and the zoom column float over the map, so on opening the map slides sideways by the smallest step that leaves no place name under them
function mapClearCtl() {
  const M = MAPV, ctl = ['#mapX', '#mapZoom'].map((s) => $(s)).filter(Boolean).map((e) => e.getBoundingClientRect()); if (!M || !ctl.length) return;
  const labs = [...view.querySelectorAll('#mapInner svg text')].filter((e) => e.textContent.trim().length > 1);
  const hits = () => labs.some((e) => { const r = e.getBoundingClientRect(); return ctl.some((c) => r.right > c.left && r.left < c.right && r.bottom > c.top && r.top < c.bottom); });
  if (!hits()) return; const tx0 = M.tx;
  for (let d = 8; d <= 200; d += 8) for (const sg of [1, -1]) { M.tx = tx0 + sg * d; mapApply(); if (Math.abs(M.tx - (tx0 + sg * d)) < 0.5 && !hits()) return; }
  M.tx = tx0; mapApply();
}
// v2.15 phones: the place / time pill (#status) floats over the top of the map; when the "Doodle Doggo Town" banner (map y 20 to 115, world F) shows, it opens just below the pill
function mapClearTitle() { const M = MAPV; if (!M) return; const s = M.base * M.z, pad = mapTopPad(); if (M.ty + 115 * s > 0 && M.ty + 20 * s < pad) { M.ty = pad - 20 * s; mapApply(); } }
function enterMap() {
  if (mpMapNeedsWait()) { mpMapWait(); return; } // v2.15: world F is a lazy chunk in the split build: a short paper wobble while it loads
  setChrome(true, false); hideBubble(); // a yard speech bubble must not linger over the pin
  const locked = lockedAreas(), A = mapArt(locked);
  view.innerHTML = `<div id="mapPan" class="mappan"><div id="mapInner" style="width:${A.W}px;height:${A.H}px"><svg class="world mapsvg" viewBox="0 0 ${A.W} ${A.H}" width="${A.W}" height="${A.H}" style="background:radial-gradient(#E3D2BA 1.1px,transparent 1.6px) 0 0/22px 22px,#FFFBF3">${A.svg}</svg><div id="mapHi" hidden></div><div id="mapPin" hidden>${PIN_SVG}<span>${tt('town.you_are_here', 'you are here')}</span></div></div></div>
    <button class="xbtn" id="mapX" aria-label="${esc(tt('town.back_to', 'Back to {place}', { place: PLACES[S.place] ? townPlaceName(S.place) : tt('town.your_place', 'your place') }))}">x</button>
    <div id="mapZoom"><button class="btn" id="mapZin" aria-label="${tt('town.zoom_in', 'Zoom in')}">+</button><span id="mapZoomLbl">100%</span><button class="btn" id="mapZout" aria-label="${tt('town.zoom_out', 'Zoom out')}">−</button></div>
    <div id="mapTip" hidden role="tooltip"></div><div id="mapGo" hidden></div><div id="status"></div><button id="devBtn">dev</button>`;
  $('#mapX').onclick = () => { SFX.click(); go('yard'); };
  const pan = $('#mapPan'), inner = $('#mapInner'), svg = $('svg.world', view);
  const vw = pan.clientWidth || view.clientWidth, vh = pan.clientHeight || view.clientHeight;
  const base = isPhone() ? Math.max(vh / A.H, vw / (0.6 * A.W), A.v215 ? MP_CAP_PX / 31 : 0) : vw / (0.6 * A.W); // v2.15: on a short phone the map is a little taller than the pane, so a caption (31 units) is 15 px
  MAPV = { W: A.W, H: A.H, vw, vh, base, z: 1, tx: 0, ty: 0, centers: {} };
  mapApply();
  // area centres in map units (MAP_AREAS when the art gives them, else measured)
  const measure = () => { const s = MAPV.base * MAPV.z, ir = inner.getBoundingClientRect(); svg.querySelectorAll('[data-area]').forEach((g) => { const r = g.getBoundingClientRect(); MAPV.centers[g.getAttribute('data-area')] = [(r.left + r.width / 2 - ir.left) / s, (r.top + r.height / 2 - ir.top) / s]; }); (A.areas || []).forEach((a) => { MAPV.centers[a.id] = [a.x, a.y]; }); };
  measure(); mapCenter(A.v215 ? mpHere() : S.place === 'house' ? 'yard' : S.place, false); if (A.v215) mpMapOpened(); mapClearCtl(); if (isPhone() && A.v215) mapClearTitle(); // overlap leftovers: the desktop's zoom column too (it lay on "Training Ground" at 1280) // v2.15: the house is its own building, the leader's dog stands at the pack's place
  const label = (k) => k === 'shelter' ? tt('town.visit_shelter', 'Visit the shelter') : PLACES[k] ? lvGoTo(k, townPlaceName(k)) : k;
  if (A.v215) mpBindMap(svg); // v2.15: the buildings are buttons (lift, squash, shake; phones: tap travels, long-press names it), the travel walk
  else hotify(svg, '[data-area]', 'data-area', (k) => (isPhone() ? mapPick(k) : pickArea(k)), label);
  // drag pan, pinch + wheel zoom (pointer events: mouse and touch alike)
  const pts = new Map(); let moved = 0, pinch = null, last = null;
  pan.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = 0; last = { x: e.clientX, y: e.clientY }; } if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: MAPV.z }; } });
  pan.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size >= 2 && pinch) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = pan.getBoundingClientRect(); mapZoomAt((pinch.z * d / pinch.d) / MAPV.z, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); moved = 99; return; }
    const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 6) { if (!pan.classList.contains('dragging')) { pan.classList.add('dragging'); try { pan.setPointerCapture(e.pointerId); } catch (er) { /* none */ } } MAPV.tx += dx; MAPV.ty += dy; mapApply(); }
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) setTimeout(() => pan.classList.remove('dragging'), 0); };
  pan.addEventListener('pointerup', up); pan.addEventListener('pointercancel', up);
  pan.addEventListener('click', (e) => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);
  pan.addEventListener('wheel', (e) => { e.preventDefault(); const r = pan.getBoundingClientRect(); mapZoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  $('#mapZin').onclick = () => mapZoomAt(1.2, MAPV.vw / 2, MAPV.vh / 2); $('#mapZout').onclick = () => mapZoomAt(1 / 1.2, MAPV.vw / 2, MAPV.vh / 2);
  const onRs = () => { if (cur.mode !== 'map') return; MAPV.vw = pan.clientWidth; MAPV.vh = pan.clientHeight; mapApply(); }; window.addEventListener('resize', onRs); onCleanup(() => window.removeEventListener('resize', onRs));
  mapOverlay(); updateHUD(); bindDev();
}
function mapOverlay() {
  const svg = $('svg.world', view); if (!svg) return;
  const tip = $('#mapTip'), hi = $('#mapHi'), pin = $('#mapPin'), inner = $('#mapInner');
  const rel = (g) => { const s = MAPV.base * MAPV.z, ir = inner.getBoundingClientRect(), r = g.getBoundingClientRect(); return { x: (r.left - ir.left) / s, y: (r.top - ir.top) / s, w: r.width / s, h: r.height / s }; };
  const v215 = !!svg.querySelector('.pa-wf-map'); // v2.15: the buildings glow and lift themselves, so no highlight box and no pin (the leader's dog stands there)
  mapHighlight = (g) => { if (v215) return; const r = rel(g); hi.hidden = false; Object.assign(hi.style, { left: r.x - 8 + 'px', top: r.y - 8 + 'px', width: r.w + 16 + 'px', height: r.h + 16 + 'px' }); };
  const show = (g) => { if ($('#mapPan').classList.contains('dragging')) return; mapHighlight(g); const k = g.getAttribute('data-area'), vr = view.getBoundingClientRect(), r = g.getBoundingClientRect(); tip.textContent = k === 'station' ? tkTownTip() : mapTipText(k); tip.hidden = false; mapTipPlace(tip, g, r, vr); };
  const hide = () => { hi.hidden = true; tip.hidden = true; };
  svg.querySelectorAll('[data-area]').forEach((g) => { g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !isPhone()) show(g); }); g.addEventListener('focus', () => { if (!isPhone()) show(g); }); g.addEventListener('pointerleave', hide); g.addEventListener('blur', hide); });
  const k = S.place === 'house' ? 'yard' : S.place, c = MAPV.centers[k];
  if (c && pin && !v215) {
    pin.hidden = false; pin.style.left = c[0] + 'px'; pin.style.top = (c[1] - 30) + 'px';
    // phones: the pin stands beside its place (on the open side), so neither the place's art nor the name above it is covered
    const here = svg.querySelector(`[data-area="${k}"]`);
    if (isPhone() && here) { MAPV.pinBox = rel(here); mapApply(); }
  }
}

