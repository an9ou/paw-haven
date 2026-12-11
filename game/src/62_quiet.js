/* ======================= v2.35 QUIET TIME (V235.md, tag qt, test hook window.__paw.qt) =======================
   A study and work timer: pick 15, 25 or 50 minutes, the dog naps in its own yard (or on its own bed inside) with the calm music and a small
   clock (V235.md 10c: the time on a taped paper sign at the top left, a crayon ring round the moon button at the top right). Stopping early is
   always kind: the whole 5-minute steps done count. No coins: a small capped Bond gift, the nap counts, and keepsakes (12
   dreams in a Dream book, the Dream Jar, a diary line, the minutes). Nothing leaves the device: device choices live in prefs, the run in the save.
   Under the test harness it needs prefs.qtTest (the older suites never see a tile, a button, a card or a hold).
   Art (world/pawart_world_q.js, PawArt.prop 'qtsign' | 'qtmoon' | 'qtring' | 'qtbubble' | 'qtdream' | 'qtjar', PawArt.item('Dream Jar')) may not be there yet: every call is
   guarded with a plain fallback drawing (no words in any drawing: the game writes the digits and every word).
   API
     qtOn()             the feature is there (prefs.qtTest under the harness)
     qtHold()           a run is on screen: the game is held (gameHeld(), 00_core.js) the way a story scene holds it
     qtOpen()           the start sheet (away from home: only "Go home")
     qtStart(len, at)   a run of len minutes in 'yard' or 'house' (walks there first)
     qtHeldSec(a, b)    seconds of [a, b] (ms) inside the run: applyAway (21_time_loop.js) holds them
   Save S.qt = { run, day, b, min, mo, n, dr, nd, ndDay, last, jar } (v235Fields, from migrate() and freshState(); S.v stays 1). */
const QT_LENS = [15, 25, 50], QT_STEP = 5, QT_BOND_DAY = 10, QT_NAP_MIN = 5, QT_DREAM_AT = [4, 12, 20, 30, 40], QT_NEW_DAY = 2, QT_PAUSE_MAX = 60, QT_BREAK = 5;
const QT_DREAMS = ['squirrel', 'bigbone', 'sock', 'moonball', 'puddle', 'cloudpup', 'ball', 'duck', 'chicken', 'stick', 'gold', 'biscuit'];
const QT_ITEM = { ball: 'Tennis Ball', duck: 'Squeaky Duck', chicken: 'Rubber Chicken', stick: 'Driftwood Stick', gold: 'Golden Bone', biscuit: 'Bone-shaped Biscuit' }; // the existing item art
const QT_JAR = 'Dream Jar', QT_BUB_MS = 20000, QT_MO_KEEP = 13;
const QT = { off: 0, shown: false, t: 0, ring: -1, aria: -1, dim: false, lock: null, lockP: false, lockOff: false, hint: false, brk: null, pend: null, again: null, ending: false, booted: false, late: 0, last: null, acts: [], days: 0 };
function qtOn() { return !navigator.webdriver || !!prefs.qtTest; }
const qtNow = () => Date.now() + QT.off; // QT.off: a test clock offset (__paw.qt.now)
const qtU = (r) => (r && r.u === 1000 ? 1000 : 60000); // ms in a minute (the dev panel's "1 minute = 1 second" runs keep u: 1000)
const qtLenMs = (r) => r.len * qtU(r);
function qtLeft(r, now) { now = now == null ? qtNow() : now; if (now < r.id) return qtLenMs(r); return clamp(r.pz ? r.left : r.end - now, 0, qtLenMs(r)); } // a clock turned back before the start: the full length
const qtDoneMs = (r, now) => qtLenMs(r) - qtLeft(r, now);
const qtDoneMin = (r, now) => Math.min(r.len, Math.floor(qtDoneMs(r, now) / qtU(r) + 1e-9));
function qtHold() { return !!(QT.shown && S && S.qt && S.qt.run); }
const qtHome = () => !!S && (S.place === 'yard' || S.place === 'house');
const qtTour = () => typeof gdLive === 'function' && gdLive() && typeof gdAllowed === 'function' && gdAllowed();
function qtTileOn() { return qtOn() && !!S && cur.mode !== 'fryard' && !qtTour() && !qtHold(); } // the More tile and the Care card

/* ---------------- save (V235.md 7): additive, S.v stays 1 ---------------- */
const qtDate = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
const qtCount = (v) => { const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v; return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; };
function qtRunOk(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  const f = (v) => typeof v === 'number' && Number.isFinite(v);
  if (!QT_LENS.includes(r.len) || !f(r.id) || !f(r.end) || r.id <= 0 || r.end < r.id) return null;
  if (r.at !== 'yard' && r.at !== 'house') r.at = 'yard';
  r.pz = f(r.pz) && r.pz > 0 ? r.pz : 0; r.left = f(r.left) && r.left > 0 ? Math.min(r.left, qtLenMs(r)) : 0;
  r.dr = Array.isArray(r.dr) ? r.dr.filter((x) => QT_DREAMS.includes(x)).slice(0, QT_DREAM_AT.length) : [];
  r.nap = r.nap ? 1 : 0; r.mk = f(r.mk) && r.mk > 0 ? Math.min(QT_DREAM_AT.length, Math.floor(r.mk)) : 0; // mk: the dream marks already handled
  if (r.u !== 1000) delete r.u;
  return r;
}
function v235Fields(s) {
  if (!s || typeof s !== 'object') return s;
  if (!s.qt || typeof s.qt !== 'object' || Array.isArray(s.qt)) s.qt = {};
  const q = s.qt;
  q.run = qtRunOk(q.run);
  q.day = qtDate(q.day); q.b = Math.min(QT_BOND_DAY, qtCount(q.b));
  q.min = qtCount(q.min); q.n = qtCount(q.n);
  const mo = q.mo && typeof q.mo === 'object' && !Array.isArray(q.mo) ? q.mo : {}, keep = {};
  Object.keys(mo).filter((k) => /^\d{4}-\d{2}$/.test(k) && qtCount(mo[k])).sort().slice(-QT_MO_KEEP).forEach((k) => { keep[k] = qtCount(mo[k]); });
  q.mo = keep;
  q.dr = Array.isArray(q.dr) ? q.dr.filter((x, i, a) => QT_DREAMS.includes(x) && a.indexOf(x) === i) : [];
  q.nd = Math.min(QT_NEW_DAY, qtCount(q.nd)); q.ndDay = qtDate(q.ndDay);
  q.last = qtCount(q.last); q.jar = qtDate(q.jar);
  return s;
}

/* ---------------- words ---------------- */
function qtTime(m) { m = Math.max(0, Math.floor(m)); return m >= 60 ? tt('qt.time', '{h} h {m} min', { h: Math.floor(m / 60), m: m % 60 }) : tt('qt.mins', '{m} min', { m }); }
function qtDreamName(id) {
  switch (id) {
    case 'squirrel': return tt('qt.dr_squirrel', 'a squirrel that got away');
    case 'bigbone': return tt('qt.dr_bigbone', 'a bone as big as the house');
    case 'sock': return tt('qt.dr_sock', 'one sock (where is the other one?)');
    case 'moonball': return tt('qt.dr_moonball', 'the moon, but it is a ball');
    case 'puddle': return tt('qt.dr_puddle', 'the biggest puddle in the world');
    case 'cloudpup': return tt('qt.dr_cloudpup', 'a cloud that looks exactly like me');
    case 'ball': return tt('qt.dr_ball', 'a tennis ball that comes back by itself');
    case 'duck': return tt('qt.dr_duck', 'a duck that squeaks back');
    case 'chicken': return tt('qt.dr_chicken', 'the rubber chicken, giving a speech');
    case 'stick': return tt('qt.dr_stick', 'the perfect stick');
    case 'gold': return tt('qt.dr_gold', 'a golden bone, very shiny');
    default: return tt('qt.dr_biscuit', 'biscuits, and then more biscuits');
  }
}
// the diary line (48_dogdays.js ddPageLines): the minutes of the Japan day's page and its last dream
function qtDiaryLine(p) {
  const n = Math.min(600, qtCount(p && p.qt));
  return p && QT_DREAMS.includes(p.qd) ? tt('qt.d_line', '{n, plural, one {# minute} other {# minutes}} of quiet time with you. My dream: {dream}', { n, dream: qtDreamName(p.qd) })
    : tt('qt.d_line0', '{n, plural, one {# minute} other {# minutes}} of quiet time with you.', { n });
}

/* ---------------- art (world Q, else a plain fallback: every fill its own outlined shape, no words) ---------------- */
const QT_INK = '#5B3D32';
function qtRingSVG(p, night, mini) { // mini: drawn small as an icon (the NEWS entry): the art puts a small crayon moon in the middle (older art ignores it)
  p = clamp(+p || 0, 0, 1);
  const a = artReal('prop', 'qtring', mini ? { p, night: !!night, mini: true } : { p, night: !!night }); if (a) return a;
  const paper = night ? '#ECE6F4' : '#FFFBF3', arc = p > 0.004 ? `<circle cx="100" cy="100" r="78" fill="none" stroke="#9C8FD0" stroke-width="13" stroke-linecap="round" pathLength="100" stroke-dasharray="${(p * 100).toFixed(2)} 100" transform="rotate(-90 100 100)"/>` : '';
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" data-qtfb="1"><circle cx="100" cy="100" r="95" fill="${paper}" stroke="${QT_INK}" stroke-width="3.5"/><circle cx="100" cy="100" r="78" fill="none" stroke="#E3D2BA" stroke-width="13"/>${arc}<circle cx="100" cy="100" r="85.5" fill="none" stroke="${QT_INK}" stroke-width="2"/><circle cx="100" cy="100" r="70.5" fill="none" stroke="${QT_INK}" stroke-width="2"/></svg>`;
}
const QT_BUB_FB_IN = [52, 34, 112, 72];
function qtBubbleSVG(w) { // w picks one of the art's three wobbles (w % 3)
  const a = artReal('prop', 'qtbubble', { w: w == null ? 0 : w }); if (a) return a;
  return `<svg viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg" data-qtfb="1"><path d="M58 116 C28 118 24 82 50 76 C42 46 78 28 100 42 C114 16 162 22 162 52 C190 52 196 94 170 106 C166 126 132 128 118 116 C104 130 72 130 58 116 Z" fill="#FFFBF3" stroke="${QT_INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="42" cy="132" r="10" fill="#FFFBF3" stroke="${QT_INK}" stroke-width="3.5"/><circle cx="25" cy="146" r="6.5" fill="#FFFBF3" stroke="${QT_INK}" stroke-width="3"/><circle cx="12" cy="155" r="3.8" fill="#FFFBF3" stroke="${QT_INK}" stroke-width="2.5"/></svg>`;
}
// the running clock (V235.md 10c): the taped paper sign (w x h px, the label's pencil rule at ry) and the crayon ring round the moon button (it fills)
function qtSignSVG(w, h, ry, night) {
  const a = artReal('prop', 'qtsign', { w, h, ry, night: !!night }); if (a) return a;
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" data-qtfb="1"><rect x="4" y="4" width="${w - 8}" height="${h - 10}" rx="16" fill="${night ? '#CEC9CD' : '#FFFBF3'}" stroke="${QT_INK}" stroke-width="2.6"/></svg>`;
}
function qtMoonRingSVG(p, night) {
  p = clamp(+p || 0, 0, 1);
  const a = artReal('prop', 'qtmoon', { p, night: !!night }); if (a) return a;
  const arc = p > 0.004 ? `<circle cx="50" cy="50" r="41.7" fill="none" stroke="#A68CEA" stroke-width="8" stroke-linecap="round" pathLength="100" stroke-dasharray="${(p * 100).toFixed(2)} 100" transform="rotate(-90 50 50)"/>` : '';
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" data-qtfb="1"><circle cx="50" cy="50" r="41.7" fill="none" stroke="${night ? '#C7C0D0' : '#F2EEFA'}" stroke-width="12.5"/>${arc}<circle cx="50" cy="50" r="48" fill="none" stroke="${QT_INK}" stroke-width="2.4"/><circle cx="50" cy="50" r="35.5" fill="none" stroke="${QT_INK}" stroke-width="2.2"/></svg>`;
}
// the sign's paper follows its words (a language, a paused line, a turned phone): redrawn only when its size changes
function qtSignFit(L) {
  const c = $('.qt-card', L), art = $('.qt-signart', L), lbl = $('.qt-lbl', L); if (!c || !art || !lbl || QT.dim) return;
  const w = c.offsetWidth, h = c.offsetHeight, ry = lbl.offsetTop + lbl.offsetHeight + 1, night = isNight(), k = [w, h, ry, night].join(':'); if (!w || !h || art.dataset.k === k) return;
  art.dataset.k = k; art.innerHTML = qtSignSVG(w, h, ry, night);
}
function qtBubbleIn() { const b = window.PawArt && PawArt.QT_BUBBLE_IN; return Array.isArray(b) && b.length >= 4 && artReal('prop', 'qtbubble', { w: 0 }) ? b.slice(0, 4) : QT_BUB_FB_IN.slice(); }
const qtBubbleVB = () => { const s = artReal('prop', 'qtbubble', { w: 0 }), m = s && /viewBox="([\d.\s-]+)"/.exec(s); const v = m ? m[1].trim().split(/\s+/).map(Number) : [0, 0, 200, 160]; return v.length === 4 && v[2] > 0 && v[3] > 0 ? v : [0, 0, 200, 160]; };
function qtDreamArt(id) {
  const a = QT_ITEM[id] ? artReal('item', QT_ITEM[id]) : artReal('prop', 'qtdream', { id }); if (a) return qtNoWords(a); // no words in a dream (the Rubber Chicken's HONK! is left out)
  return `<svg viewBox="-24 -20 48 40" xmlns="http://www.w3.org/2000/svg" data-qtfb="1">${doodle('spark', 0, 0, 1.2)}</svg>`; // a crayon spark until world Q draws the dream
}
// fix round 2: no <text>, no <title> (an English hover tooltip) and no English aria-label: every place a dream shows is aria-hidden, the words are the game's
function qtNoWords(a) {
  return a.replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, '').replace(/<title\b[^>]*>[\s\S]*?<\/title>/g, '')
    .replace(/^(\s*)(<svg\b[^>]*>)/, (m, sp, t) => sp + t.replace(/\s(?:role="img"|aria-label="[^"]*"|aria-hidden="[^"]*")/g, '').replace(/>$/, ' aria-hidden="true">'));
}
function qtUnknownArt() { return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M16 17 Q16 8 24 8 Q33 8 33 16 Q33 22 25 25 L24 31" fill="none" stroke="#A8968A" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="39" r="2.8" fill="#A8968A"/></svg>`; } // a pencil question mark
function qtMoonSVG() { return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 6 C14 7 8 15 9 23 C10 31 18 36 27 33 C20 32 15 26 15 19 C15 13 19 8 25 6 Z" fill="#FFE3A1" stroke="${QT_INK}" stroke-width="2.4" stroke-linejoin="round"/></svg>`; }
function qtHead() { const d = D(); let o = {}; try { o = lookOpts(d, coatInfo(d)) || {}; } catch (e) { o = {}; } return artReal('dogHead', d.key, Object.assign({}, o, { expr: 'sleepy' })) || headSVG(d); }

/* ---------------- the entry points: the Care card, the computer top bar (the phone More tile is in 47_firstweek.js) ---------------- */
function qtCareCard() {
  if (!qtTileOn()) return '';
  return `<button class="card qt-care" data-care="quiet"><span class="art">${ICON('sleep')}</span><b>${esc(tt('qt.menu', 'Quiet time'))}</b><span class="small">${esc(tt('qt.card_line', 'nap and music'))}</span></button>`;
}
const qtBtn = document.createElement('button');
qtBtn.id = 'qtBtn'; qtBtn.className = 'iconbtn'; qtBtn.type = 'button'; qtBtn.hidden = true; qtBtn.innerHTML = ICON('sleep');
qtBtn.onclick = () => { firstGesture(); SFX.click(); qtOpen(); };
(($('#stPcBtn') || $('#phBtn') || $('#muteBtn'))).insertAdjacentElement('afterend', qtBtn);
const qtCan = () => qtTileOn() && !isPhone() && cur.mode === 'yard' && qtHome() && modal.hidden && !busy && !hud.hidden && !(typeof PH === 'object' && PH && PH.on) && !(typeof HO === 'object' && HO && HO.pl);
function qtBtnSync() {
  const on = qtCan(), l = tt('qt.menu', 'Quiet time');
  if (on && qtBtn.title !== l) { qtBtn.title = l; qtBtn.setAttribute('aria-label', l); }
  if (qtBtn.hidden === on) qtBtn.hidden = !on;
}

/* ---------------- the start sheet ---------------- */
function qtLenPref() { return QT_LENS.includes(+prefs.qtLen) ? +prefs.qtLen : 25; }
function qtWherePref() { return prefs.qtWhere === 'house' || prefs.qtWhere === 'yard' ? prefs.qtWhere : S.place === 'house' ? 'house' : 'yard'; }
const qtAwakeOk = () => 'wakeLock' in navigator && !QT.lockOff;
function qtMinsLine() {
  const k = localISO().slice(0, 7), m = (S.qt.mo || {})[k] || 0;
  return `${esc(m ? tt('qt.month', 'This month: {time}', { time: qtTime(m) }) : tt('qt.month_new', 'A new month of quiet time'))} · ${esc(tt('qt.total', 'All together: {time}', { time: qtTime(S.qt.min) }))}`;
}
function qtOpen() {
  if (!S || !qtOn() || qtHold() || cur.mode === 'fryard' || qtTour()) return null;
  v235Fields(S);
  const title = esc(tt('qt.menu', 'Quiet time'));
  if (!qtHome()) {
    const p = openModal(title, `<div class="qt-sheet qt-away"><span class="qt-face" aria-hidden="true">${qtHead()}</span><p>${esc(tt('qt.home', 'Quiet time happens at home.'))}</p><button class="btn yes big" type="button" id="qtHomeGo">${esc(tt('yard.go_home', 'Go home'))}</button></div>`, { cls: 'qt-pop' });
    $('#qtHomeGo', p).onclick = () => { SFX.click(); closeModal(); QT.pend = { open: true, t: Date.now() }; travelTo('yard'); };
    return p;
  }
  let len = qtLenPref(), where = qtWherePref();
  const lens = QT_LENS.map((n) => `<button class="btn qt-len" type="button" data-qtlen="${n}" aria-pressed="${n === len}">${esc(tt('qt.min', '{n} min', { n }))}</button>`).join('');
  const chips = [['yard', tt('qt.where_yard', 'In the yard')], ['house', tt('qt.where_in', 'Inside')]].map(([k, l]) => `<button class="btn qt-chip" type="button" data-qtwhere="${k}" aria-pressed="${k === where}">${esc(l)}</button>`).join('');
  const awake = qtAwakeOk() ? `<label class="tog qt-awake"><input type="checkbox" id="qtAwakeIn"${prefs.qtAwake === false ? '' : ' checked'}> ${esc(tt('qt.awake', 'Keep the screen on'))}</label>` : '';
  const body = `<div class="qt-sheet"><div class="qt-head"><span class="qt-face" aria-hidden="true">${qtHead()}</span><p class="qt-lead">${esc(tt('qt.lead', '{name} naps beside you while you study or work. Music, a clock, and nothing else.', { name: NAME() }))}</p></div>`
    + `<div class="qt-lens" role="group" aria-label="${title}">${lens}</div><div class="qt-where" role="group">${chips}</div>${awake}`
    + `<button class="btn yes big qt-go" type="button" id="qtGo">${esc(tt('qt.start_n', 'Start {n} min', { n: len }))}</button>`
    + `<p class="small qt-mins">${qtMinsLine()}</p>`
    + `<button class="btn qt-dreamsbtn" type="button" id="qtDreamsBtn"><span class="qt-dbic" aria-hidden="true">${qtDreamArt(S.qt.dr[S.qt.dr.length - 1] || 'moonball')}</span><span>${esc(tt('qt.dreams_n', 'Dream book: {n} of {all}', { n: S.qt.dr.length, all: QT_DREAMS.length }))}</span><span class="qt-chev" aria-hidden="true">›</span></button></div>`;
  const p = openModal(title, body, { cls: 'qt-pop' });
  const sync = () => {
    p.querySelectorAll('[data-qtlen]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.qtlen === len)));
    p.querySelectorAll('[data-qtwhere]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.qtwhere === where)));
    $('#qtGo', p).textContent = tt('qt.start_n', 'Start {n} min', { n: len });
  };
  p.querySelectorAll('[data-qtlen]').forEach((b) => { b.onclick = () => { SFX.click(); len = +b.dataset.qtlen; prefs.qtLen = len; savePrefs(); sync(); }; });
  p.querySelectorAll('[data-qtwhere]').forEach((b) => { b.onclick = () => { SFX.click(); where = b.dataset.qtwhere; prefs.qtWhere = where; savePrefs(); sync(); }; });
  const aw = $('#qtAwakeIn', p); if (aw) aw.onchange = () => { prefs.qtAwake = !!aw.checked; savePrefs(); };
  $('#qtGo', p).onclick = () => { firstGesture(); SFX.boop(620); qtStart(len, where); };
  $('#qtDreamsBtn', p).onclick = () => { SFX.click(); qtBook(); };
  return p;
}

/* ---------------- a run: start, the dogs asleep, the screen ---------------- */
function qtStart(len, where) {
  if (!S || !qtOn() || qtHold() || !QT_LENS.includes(+len)) return false;
  len = +len; where = where === 'house' ? 'house' : 'yard';
  prefs.qtLen = len; prefs.qtWhere = where; savePrefs();
  if (!modal.hidden) closeModal(); if (popOpen()) dockIdle();
  QT.brk = null; qtBreakDraw();
  if (cur.mode !== 'yard' || S.place !== where) {
    if (S.sleeping) { S.sleeping = false; showZzz(false); markDirty(); } // a plain nap gives way: the dog walks to the room it will nap in
    QT.pend = { len, where, t: Date.now() }; travelTo(where); return true;
  }
  return qtBegin(len, where);
}
function qtBegin(len, where) {
  QT.pend = null;
  if (!S || qtHold() || cur.mode !== 'yard' || S.place !== where || !QT_LENS.includes(len)) return false;
  v235Fields(S);
  const now = qtNow(), u = prefs.qtFast ? 1000 : 60000;
  S.qt.run = { id: now, len, end: now + len * u, at: where, pz: 0, left: 0, dr: [], nap: S.sleeping ? 0 : 1, mk: 0 }; if (u === 1000) S.qt.run.u = 1000; // nap 0: the dog was already napping here (its nap was counted when it lay down)
  markDirty(); saveNow();
  qtShow(true);
  return true;
}
// the dog and the pack asleep, as startSleep() does (03_yard.js): no Energy check, no nap count yet (the end counts it once)
function qtTuck(anim) {
  hideBubble(); try { clearCurl(); } catch (e) { /* nothing curling */ } try { crFree(D()); } catch (e) { /* no furniture */ }
  busy = false; S.sleeping = true; markDirty();
  try { dogTo(...napSpot(), 1); } catch (e) { /* the scene is not drawn */ }
  if (anim) { renderDog('walk'); setTimeout(() => { if (S && S.sleeping && qtHold()) { renderDog('sleep'); showZzz(true); } }, 1000); } else { renderDog('sleep'); showZzz(true); }
  others().forEach((d) => { if (d.sleeping) return; try { crFree(d); } catch (e) { /* no furniture */ } d.sleeping = true; delete packPose[d.id]; redrawPackDog(d); });
  qtSettle(anim ? 3 : 1, 20);
}
// v2.35.2 review (12): a dog busy when the run starts (a meal: its timers still run, a happy pose and a step back from the bowl at the end) lies
// down again when they are done: for 8 s, every 0.4 s, a leader drawn awake while nothing is busy goes back to its nap spot, asleep
function qtSettle(wait, n) {
  clearTimeout(QT.settle); if (!n) return;
  QT.settle = setTimeout(() => {
    if (!S || !qtHold() || !S.sleeping || cur.mode !== 'yard') return;
    if (!busy && dogPoseDrawn !== 'sleep') { tempPose = null; tempUntil = 0; try { dogTo(...napSpot(), 0.6); } catch (e) { /* the scene is not drawn */ } renderDog('sleep'); showZzz(true); }
    qtSettle(1, n - 1);
  }, wait * 400);
}
/* ---------------- the pack naps together (owner, 9 Dec 2026: "can the dogs sleep together") ----------------
   During a run every pack dog drawn here (rmDogs) naps in one snug group beside the leader's nap spot: the leader's row first, then a row in front, then
   one behind. Every dog faces the way the leader lies (right): spooned, a nose by the next dog's back, touching or tucked in by QT_TUCK of the smaller
   one, and drawn in front of the dog whose back it tucks into (a feet y QT_TILT lower for each unit further left), so no face is covered. A dog of
   another row covers only the bottom QT_LEGS of the dog behind it and never its face (the QT_FACE of its width on the side it faces). Every drawing
   stays inside the screen, clear of the clock's sign, the note, the moon ring and the buttons (qtKeep); on a phone the camera centres on the group. The feet stay
   on the floor and out of the hard boxes (then out of the house, the bowl and the buttons only, then on the floor). rmFixed (37_roam.js) takes the spot
   while the run is on screen (qtNapAt); when it ends each dog walks back to where it stood (rmApplyFixed). Where four dogs do not fit (a 360 px phone
   inside, the leader's bed across the crop) the camera tries further left and right and the rows are filled from one side, then the pack curls up a
   little (0.92, 0.85 of its size). A dog with no spot at all keeps its old one. A run is quiet: playBark and barkDog (16_voices_idle.js) start nothing.
   v2.35.2 review (V235.md 10d): a spot is a lesser fit when a thing drawn in front of the dogs would cover it (the floor props sorted with the dogs, such
   as the dog house, a bush or the mailbox, by their feet y; the house's front layer #hoFrontG, the leader's bed lip, over every dog) or when the dog
   would lie over a guest (a Dog Card visitor, a sleepover guest or its tag); a dog more than QT_NEAR screen px from every other is a lesser fit too, so
   a curled-up pack that lies together wins over one with a dog off on its own. The search is quick (each dog's spots and floor levels worked out once
   per call, every camera tried once) and kept for the same screen, pack and scene (QT_GC), so a resize or a turned phone does not repeat it. */
const QT_TUCK = 0.1, QT_LEGS = 0.28, QT_FACE = 0.42, QT_ROWY = 12, QT_TILT = 0.004, QT_EDGE = 10, QT_NEAR = 18, QT_ART = new Map(), QT_GC = { key: '', g: null, c: 0 };
function qtNapAt(d) { const g = QT.grp; if (!g || !d || !d.sleeping || !S || S.place !== g.place || !qtHold()) return null; const a = g.at[d.id]; return a ? a.slice() : null; }
// the sleeping drawing's box round its feet (430, 500) at scale 1, facing right, without its "z Z" letters: [x0, y0, x1, y1]
function qtArtBox(d) {
  const o = { pose: 'sleep', outfit: typeof shSleepOutfit === 'function' ? shSleepOutfit(d, 'sleep') : outfitOf(d), facing: 'right' };
  let key = d.key; try { key += '|' + JSON.stringify(dogOpts(d, wetOpt(d, Object.assign({}, o)))); } catch (e) { /* the breed only */ }
  const m = QT_ART.get(key); if (m) return m;
  const svg = $('#view > svg.world'); if (!svg) return null;
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'g'); t.setAttribute('visibility', 'hidden'); t.setAttribute('aria-hidden', 'true'); svg.appendChild(t);
  let b = null; try { t.innerHTML = place(dogSVG(d, wetOpt(d, o)), DX, DY, DW, DH); t.querySelectorAll('text').forEach((e) => e.remove()); b = t.getBBox(); } catch (e) { b = null; }
  t.remove(); if (!b || b.width < 2) return null;
  const r = [b.x - 430, b.y - 500, b.x + b.width - 430, b.y + b.height - 500]; QT_ART.set(key, r); if (QT_ART.size > 60) QT_ART.delete(QT_ART.keys().next().value); return r;
}
// may two sleeping dogs lie like this? a, b: { b: [x0, y0, x1, y1] world box, y: feet y }
function qtPairOk(a, b) {
  const ox = Math.min(a.b[2], b.b[2]) - Math.max(a.b[0], b.b[0]), oy = Math.min(a.b[3], b.b[3]) - Math.max(a.b[1], b.b[1]); if (ox <= 0 || oy <= 0) return true;
  if (a.bed || b.bed) { const [o, f] = a.bed ? [a, b] : [b, a]; return f.y >= o.y + QT_ROWY && oy <= 0.14 * (f.b[3] - f.b[1]); } // the leader's bed: the others lie beside it or in front of it (its front edge over the top of a back at most)
  if (Math.abs(a.y - b.y) < QT_ROWY) return ox <= QT_TUCK * Math.min(a.b[2] - a.b[0], b.b[2] - b.b[0]); // side by side: touching, or tucked in a little
  const [bk, fr] = a.y < b.y ? [a, b] : [b, a], h = bk.b[3] - bk.b[1], w = bk.b[2] - bk.b[0]; if (fr.lead) return false; // nobody behind the leader (in the dog house, on its bed)
  return fr.b[1] >= bk.b[3] - QT_LEGS * h && fr.b[2] <= bk.b[2] - QT_FACE * w; // the row in front: over the legs and the back half only
}
// the clock's parts the dogs keep clear of (screen px): the sign (measured with its "Paused" line, so a pause never puts it on a dog), the note under
// it, the moon and its ring, the buttons
function qtKeep(L) {
  const pz = $('.qt-pz', L), was = pz && pz.hidden; if (was) pz.hidden = false;
  const r = [...L.querySelectorAll('.qt-card, .qt-hint, .qt-moon, .qt-btns .btn')].filter((e) => !e.hidden && e.getClientRects().length && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect());
  if (was) pz.hidden = true; return r;
}
const qtOver = (p, B) => p[0] < B[2] && B[0] < p[2] && p[1] < B[3] && B[1] < p[3];
const qtShown = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
// fresh: search again even when this screen, pack and scene were fitted before (the suite's timing)
function qtGroup(fresh) {
  QT.grp = null;
  if (!S || !qtHold() || cur.mode !== 'yard' || !$('#pack')) return null;
  const lead = D(), pk = rmDogs().filter((d) => d !== lead && d.sleeping); if (!pk.length) return null; // one dog: nothing changes
  if (isPhone()) try { camApply(camCx); } catch (e) { /* no camera */ } // the crop as the screen is now (the bar and the dock just went)
  const L = $('#qtLayer'), svg = $('#view > svg.world'), M = svg && svg.getScreenCTM(); if (!L || !M) return null;
  const ns = napSpot(), LS = ns[2], LX = 430 * LS + ns[0], LY = 500 * LS + ns[1], lb = qtArtBox(lead); if (!lb) return null;
  const inv = M.inverse(), wpt = (x, y) => new DOMPoint(x, y).matrixTransform(inv), wbox = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return null; const a = wpt(r.left, r.top), c = wpt(r.right, r.bottom); return [a.x, a.y, c.x, c.y]; };
  const lart = [LX, LY, LX, LY].map((v, i) => v + rmPropK(LS) * rmSz(rmSt(lead)) * lb[i]); let lbox = lart.slice();
  // the things drawn in front of a dog lying behind them: the floor props sorted with the dogs by their feet y (the dog house, the mailbox, a bush, a
  // toy on the floor) and, inside, the house's front layer (the leader's bed lip, a piece's front), drawn over every dog
  const props = [...svg.querySelectorAll('#pack > .gr-prop:not(.dcvis)')].map((e) => ({ b: wbox(e), fy: +e.dataset.fy || 0 })).filter((p) => p.b && p.fy)
    .concat([...svg.querySelectorAll('#hoFrontG > *')].filter(qtShown).map((e) => ({ b: wbox(e), fy: Infinity })).filter((p) => p.b));
  // the guests no dog lies over: a Dog Card visitor, a sleepover guest and its tag
  const guests = [...svg.querySelectorAll('#pack > .dcvis, #hpGuests .hp-guest, #hpTags .sl-tag')].filter(qtShown).map(wbox).filter(Boolean);
  const bed = S.place === 'house' && typeof hoBedFor === 'function' && hoBedFor(S.dog) && $('#bedG', svg); // in its own bed the leader is fitted inside the bed (fbNapFit): the bed is its place
  const bb = bed && wbox(bed); if (bb) lbox = [Math.min(bb[0], lbox[0]), Math.min(bb[1], lbox[1]) - (lbox[3] - lbox[1]), Math.max(bb[2], lbox[2]), Math.max(bb[3], lbox[3])]; // lying on the mattress, it shows above the bed
  // the leader's own drawing, the one the others lie close to: on its bed, centred on it, at most 0.78 of the lip wide and sunk 0.14 behind the lip (fbNapFit)
  let lnear = lart; if (bb) { const fr = $('#bedFront .pa-bed-front', svg), fb = fr && qtShown(fr) && wbox(fr), lip = fb ? fb[1] : bb[1] + 0.62 * (bb[3] - bb[1]), w = lart[2] - lart[0], h = lart[3] - lart[1], k = Math.min(1, 0.78 * (fb ? fb[2] - fb[0] : bb[2] - bb[0]) / w), mx = (bb[0] + bb[2]) / 2, y1 = lip + 0.14 * h * k; lnear = [mx - w * k / 2, y1 - h * k, mx + w * k / 2, y1]; }
  const lr = L.getBoundingClientRect(), keep = qtKeep(L).map((k) => [k.left - 4, k.top - 4, k.right + 4, k.bottom + 4]);
  const vb = svg.viewBox.baseVal, W = grW(), cam = isPhone() && vb && vb.width && vb.width < W; // a phone shows a crop of the scene: its camera can move
  const order = pk.map((d) => { const b = qtArtBox(d); return { d, b, sz: rmSz(rmSt(d)), w: b ? (b[2] - b[0]) * rmSz(rmSt(d)) : 0 }; }).filter((o) => o.b).sort((p, q) => q.w - p.w); // the bigger dogs first: they lie in the leader's row
  // the same screen, pack and scene as the last search: its answer again (a resize that changes nothing, a phone turned and back)
  const R = (a) => a.map((v) => Math.round(v)), hard = rmBoxes();
  const key = JSON.stringify([S.place, timePhase(), lead.id, R(ns.map((v) => v * 10)), R(lart), bb ? R(bb) : 0, R(lnear), W, cam ? Math.round(vb.width) : 0, R([lr.left, lr.top, lr.right, lr.bottom]), keep.map(R),
    order.map((o) => [o.d.id, o.sz, R(o.b)]), props.map((p) => R(p.b).concat(isFinite(p.fy) ? Math.round(p.fy) : -1)), guests.map(R), hard.map((b) => R(b.slice(0, 4)))]);
  let g = null, c = 0;
  if (!fresh && QT_GC.key === key && QT_GC.g) { g = QT_GC.g; c = QT_GC.c; } else {
    const z = rmZoneOf(S.place), floor = [(x, y) => (z.poly ? grIn(z.poly, x, y) : y >= z.y0 && y <= z.y1 && x >= z.x0 && x <= z.x1) && !rmHard(x, y), (x, y) => (z.poly ? grIn(z.poly, x, y) : y >= z.y0 && y <= z.y1) && !rmHardLite(x, y), (x, y) => (z.poly ? grIn(z.poly, x, y) : y >= z.y0 && y <= z.y1)];
    const ys = [LY]; for (let j = 1; j <= 24; j++) ys.push(LY + 6 * j); for (let j = 1; j <= 12; j++) ys.push(LY - 6 * j);
    const xs = []; for (let x = 20; x <= W - 20; x += 6) xs.push(x);
    // each spot's floor: 0 out of the hard boxes, 1 out of the house, the bowl and the buttons, 2 on the floor, 3 off it (each level holds the one before)
    const lvs = ys.map((y) => xs.map((x) => { const i = floor.findIndex((f) => f(x, y)); return i < 0 ? 3 : i; }));
    const top = lr.top + QT_EDGE, bot = lr.bottom - QT_EDGE, left = lr.left + QT_EDGE, right = lr.right - QT_EDGE, ma = M.a, md = M.d, me = M.e, mf = M.f, near = QT_NEAR / (ma || 1); // the matrix as plain numbers (an SVGMatrix is slow to read)
    const hid = (B, y) => props.some((p) => p.fy > y + 1 && qtOver(p.b, B)) || guests.some((q) => qtOver(q, B));
    const P0 = { b: lbox, y: LY, lead: true, bed: !!bb };
    // every spot a dog could take at size q (on the floor, within the screen's height, fine by the leader), in the search's order (rows, then left to right: i), and byX
    // the same spots from left to right, so a camera looks only at the ones it shows
    const spots = new Map(), spotsOf = (o, q) => {
      const sk = o.d.id + '|' + q; let a = spots.get(sk); if (a) return a; a = [];
      ys.forEach((y, iy) => {
        const s = q * LS * rmScale(y) / rmScale(LY), k = rmPropK(s) * o.sz, b1 = y + k * o.b[1], b3 = y + k * o.b[3], s1 = md * b1 + mf, s3 = md * b3 + mf; if (s1 < top || s3 > bot) return;
        const rw = (y >= LY ? 1.8 : 4) * Math.abs(y - LY);
        xs.forEach((x, ix) => { const lv = lvs[iy][ix]; if (lv > 2) return; const B = [x + k * o.b[0], b1, x + k * o.b[2], b3]; if (!qtPairOk({ b: B, y }, P0)) return; const hd = hid(B, y); a.push({ i: a.length, iy, x, y, s, B, pb: { b: B, y }, b0: B[0], b2: B[2], s1, s3, hd, lv: hd ? 2 : lv, mx: x + k * (o.b[0] + o.b[2]) / 2, rw }); }); // behind a prop or over a guest: only at the last level
      });
      a.byX = a.slice().sort((p, r) => p.b0 - r.b0); spots.set(sk, a); return a;
    };
    // the spots a camera (shifted sh) shows whole, clear of the clock's parts: the same for every way of filling the rows
    const seens = new Map(), seenOf = (o, q, sh, A) => {
      const vk = o.d.id + '|' + q + '|' + Math.round(sh); let V = seens.get(vk); if (V) return V; V = [];
      const X = A.byX, wx0 = (left - me) / ma + sh, wx1 = (right - me) / ma + sh; // the world x this camera shows (within the edge)
      let j = 0, j1 = X.length; while (j < j1) { const m = (j + j1) >> 1; if (X[m].b0 < wx0) j = m + 1; else j1 = m; } // the first spot it shows
      for (; j < X.length && X[j].b0 <= wx1; j++) {
        const p = X[j]; if (p.b2 > wx1) continue; const s0 = ma * (p.b0 - sh) + me, s2 = ma * (p.b2 - sh) + me;
        if (keep.every((k) => !(s2 > k[0] && s0 < k[2] && p.s3 > k[1] && p.s1 < k[3]))) V.push(p);
      }
      seens.set(vk, V); return V;
    };
    const lays = new Map(), lay = (cx, q, mode) => { // q: the pack a little curled up (smaller) when nothing else lets them all fit; mode 1 or 2: the rows filled from the left or the right
      const sh = cam ? clamp(cx - vb.width / 2, 0, W - vb.width) - vb.x : 0, lk = Math.round(sh) + '|' + q + '|' + mode; if (lays.has(lk)) return lays.get(lk);
      const put = [Object.assign({ n: lnear }, P0)], at = {}, rowOn = new Uint8Array(ys.length); rowOn[0] = 1; let hn = 0, out; // hn: dogs that could only lie behind a prop or over a guest
      if (ma * (lart[0] - sh) + me < left || ma * (lart[2] - sh) + me > right) out = { at, n: -1, mid: LX }; // this camera would leave the leader out
      else {
        order.forEach((o) => {
          const A = spotsOf(o, q), V = seenOf(o, q, sh, A), F = new Float64Array(V.length); let gx = 0; put.forEach((p) => { gx += (p.n[0] + p.n[2]) / 2; }); gx /= put.length;
          // the score: touching a dog of the group (the gap to the nearest drawing counts twice), near its middle, a row in front before one behind, a row already begun
          V.forEach((p, i) => {
            let gp = Infinity; for (const w of put) { const n = w.n, v = Math.max(p.b0 - n[2], n[0] - p.b2, p.B[1] - n[3], n[1] - p.B[3]); if (v < gp) gp = v; }
            F[i] = Math.round((2 * Math.max(0, gp) + (mode === 1 ? p.mx : mode === 2 ? -p.mx : 0.5 * Math.abs(p.mx - gx)) + p.rw - (rowOn[p.iy] ? 22 : 0)) * 64) * 65536 + p.i;
          });
          // by score, the earlier spot first on a tie (a numeric sort of the score and the spot together); then the first that fits on the best floor level
          const ord = F.sort(), best = [null, null, null];
          for (let i = 0; i < ord.length && !best[0]; i++) {
            const p = A[((ord[i] % 65536) + 65536) % 65536], l = p.lv; if (l > 2 || best[l] || (l > 1 && best[1])) continue;
            if (put.every((w, i) => !i || qtPairOk(p.pb, w))) best[l] = p; // the leader was asked already (spotsOf)
          }
          const hit = best[0] || best[1] || best[2];
          if (hit) { put.push({ b: hit.B, n: hit.B, y: hit.y }); rowOn[hit.iy] = 1; if (hit.hd) hn++; at[o.d.id] = [hit.x, hit.y - QT_TILT * (hit.x - LX), 'right', hit.s]; }
        });
        // lone: a dog lying more than QT_NEAR screen px from every other dog's drawing
        const lone = put.slice(1).filter((p) => !put.some((w) => w !== p && Math.max(0, p.n[0] - w.n[2], w.n[0] - p.n[2], p.n[1] - w.n[3], w.n[1] - p.n[3]) <= near)).length;
        const xa = put.map((p) => p.b[0]).concat(put.map((p) => p.b[2])); out = { at, n: Object.keys(at).length, hn, lone, mid: (Math.min(...xa) + Math.max(...xa)) / 2 };
      }
      lays.set(lk, out); return out;
    };
    // a phone: the camera where the most dogs fit (the leader in view), then centred on the group when they all still fit there; nearest the leader's first.
    // A dog that could only lie behind a prop (or over a guest) counts as a lesser fit, then a dog off on its own: other cameras, rows and a
    // curled-up pack are tried first (v2.35.3: at 390 x 844 one dog lay behind the dog house; v2.35.2 review: a Great Dane alone, 66 px away)
    const c1 = cam ? clamp(typeof phCamHome === 'number' ? phCamHome : LX, vb.width / 2, W - vb.width / 2) : 0; c = c1;
    const better = (h, o) => !o || h.n > o.n || (h.n === o.n && (h.hn < o.hn || (h.hn === o.hn && h.lone < o.lone))), done = () => g && g.n === order.length && !g.hn && !g.lone;
    for (const q of [1, 0.92, 0.85]) for (const mode of cam ? [0, 1, 2] : [0]) { if (done()) break; for (const f of cam ? [0, -0.22, 0.22, -0.4, 0.4] : [0]) {
      const cc = cam ? clamp(c1 + f * vb.width, vb.width / 2, W - vb.width / 2) : 0; let h = lay(cc, q, mode), hc = cc; if (h.n < 0) continue;
      if (cam) { const c2 = clamp(h.mid, vb.width / 2, W - vb.width / 2); if (Math.abs(c2 - cc) > 2) { const h2 = lay(c2, q, mode); if (h2.n >= 0 && !better(h, h2)) { h = h2; hc = c2; } } }
      if (better(h, g)) { g = h; c = hc; } if (done()) break;
    } }
    if (!g) g = { at: {}, n: 0 };
    QT_GC.key = key; QT_GC.g = g; QT_GC.c = c;
  }
  QT.grp = { place: S.place, at: g.at, cam: cam ? c : null, lead: lbox.map(f1), n: order.length };
  if (cam) { phCamHome = c; cancelAnimationFrame(camRaf); camCx = c; camApply(c); } // the run's screen comes up at once: so does its view (no pan under the dogs)
  pk.forEach((d) => redrawPackDog(d));
  return QT.grp;
}
function qtShow(fresh) {
  const r = S.qt.run; if (!r) return;
  QT.shown = true; QT.dim = false; QT.ring = -1; QT.aria = -1; QT.late = 0;
  if (!modal.hidden) closeModal(); if (popOpen()) dockIdle(); hideBubble();
  try { if (typeof toastPark === 'function') toastPark(); } catch (e) { /* no toasts */ } // toasts on screen wait and come back after the end card (scPlay's way)
  qtTuck(fresh);
  try { rmPause('qt'); } catch (e) { /* no roaming */ }
  stage.classList.add('qt-on');
  let L = $('#qtLayer'); if (L) L.remove();
  L = document.createElement('div'); L.id = 'qtLayer'; L.setAttribute('role', 'region'); L.setAttribute('aria-label', tt('qt.menu', 'Quiet time'));
  const phone = isPhone(), hint = phone && !QT.hint;
  // v2.35.3 (V235.md 10c): the sign (.qt-card: the label, the digits, "Paused") at the top left, the moon button in its crayon ring at the top right
  L.innerHTML = `<div class="qt-top"><div class="qt-card"><span class="qt-signart" aria-hidden="true"></span><span class="qt-lbl">${esc(tt('qt.label', 'Quiet time · {n} min', { n: r.len }))}</span><div class="qt-dig" role="timer"></div><div class="qt-pz small"${r.pz ? '' : ' hidden'}>${esc(tt('qt.paused', 'Paused'))}</div><p class="qt-undim" aria-hidden="true">${esc(tt('qt.undim', 'Tap to brighten'))}</p></div>`
    + `<div class="qt-moon"><span class="qt-ring" aria-hidden="true"></span><button class="iconbtn qt-dimb" type="button" aria-label="${esc(tt('qt.dim', 'Dim the screen'))}" title="${esc(tt('qt.dim', 'Dim the screen'))}">${qtMoonSVG()}</button></div></div>`
    + (hint ? `<p class="qt-hint small">${esc(tt('qt.hint_lock', 'The music stops when the screen locks. The clock keeps going.'))}</p>` : '')
    + `<div class="qt-bubs" aria-hidden="true"></div>`
    + `<div class="qt-btns"><button class="btn qt-pause" type="button"></button><button class="btn yes qt-stop" type="button">${esc(tt('yard.wake_up', 'Wake up'))}</button></div>`
    + `<button class="qt-veil" type="button" aria-label="${esc(tt('qt.undim', 'Tap to brighten'))}" hidden></button>`;
  stage.appendChild(L);
  qtDraw(true); // the digits and the sign in place before the dogs lie down round them
  try { qtGroup(); } catch (e) { QT.grp = null; } // the pack naps together beside the leader, clear of the clock and the buttons
  qtInert(true); // fix round 2: Tab and the screen reader stay on the quiet-time screen (00_core.js a11yTop keeps Tab inside #qtLayer too)
  if (hint) QT.hint = true;
  $('.qt-dimb', L).onclick = () => { SFX.click(); qtDim(true); };
  $('.qt-veil', L).onclick = () => qtDim(false);
  $('.qt-pause', L).onclick = () => { SFX.click(); qtPauseToggle(); };
  $('.qt-stop', L).onclick = () => { SFX.click(); qtAskStop(); };
  // marks passed while the run was off screen (a reload, a hidden tab): one bubble, the last one
  const passed = QT_DREAM_AT.filter((m) => qtDoneMs(r) >= m * qtU(r)).length;
  if (!fresh && passed > r.mk) { r.mk = passed - 1; }
  audioPlace(); if (!r.pz) qtLockOn();
  qtDraw(true); qtSched();
  if (!fresh) setTimeout(() => { if (qtHold()) qtDreamTick(); }, 1500);
  setTimeout(() => { const b = $('#qtLayer .qt-pause'); if (b && a11yKeys) try { b.focus({ preventScroll: true }); } catch (e) { /* gone */ } }, 60);
  qtLockCard();
}
// the scene, the top bar, the phone bar and the dock behind the screen: no Tab stop, no click, not read out while a run is on
function qtInert(on) { [view, hud, bar, dock].forEach((e) => { if (!e) return; if (on) e.setAttribute('inert', ''); else e.removeAttribute('inert'); }); }
// fix round 2: a phone held sideways keeps the run (and its end or break card) on screen; the "Turn your phone upright" card (22c_phone_shell.js) waits
function qtSideways() { return qtHold() || (!!S && !modal.hidden && !!modal.querySelector('.panel.qt-endpop, .panel.qt-brkpop')); }
function qtLockCard() { try { if (typeof psLockCheck === 'function') psLockCheck(); } catch (e) { /* no phone shell */ } }
function qtHide() {
  QT.shown = false; QT.dim = false; QT.grp = null; clearTimeout(QT.t);
  const L = $('#qtLayer'); if (L) L.remove();
  stage.classList.remove('qt-on', 'qt-dim'); qtInert(false);
  try { rmResume('qt'); } catch (e) { /* no roaming */ }
  qtLockOff();
}
function qtDraw(force) {
  const r = S && S.qt && S.qt.run, L = $('#qtLayer'); if (!r || !L) return;
  const now = qtNow(), left = qtLeft(r, now), u = qtU(r), shown = Math.ceil(left * (60000 / u) / 1000 - 1e-6), mm = Math.floor(shown / 60), ss = shown % 60;
  const dig = $('.qt-dig', L), txt = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  if (dig.textContent !== txt) dig.textContent = txt;
  const minLeft = Math.ceil(left / u - 1e-9);
  if (force || minLeft !== QT.aria) { QT.aria = minLeft; dig.setAttribute('aria-label', tt('qt.left', '{time} left', { time: qtTime(minLeft) })); } // once a minute, never aria-live
  const p = qtDoneMs(r, now) / qtLenMs(r), step = Math.floor(qtDoneMs(r, now) / (10000 * u / 60000));
  if (force || step !== QT.ring) { QT.ring = step; $('.qt-ring', L).innerHTML = qtMoonRingSVG(p, isNight()); } // the ring round the moon fills, a step every 10 seconds (no animation)
  const pb = $('.qt-pause', L), pl = r.pz ? tt('qt.go', 'Go on') : tt('qt.pause', 'Pause'); if (pb.textContent !== pl) pb.textContent = pl;
  const pz = $('.qt-pz', L); if (pz.hidden === !!r.pz) pz.hidden = !r.pz;
  L.classList.toggle('paused', !!r.pz);
  qtSignFit(L);
}
// one timer lined up to the next second of the digits (no animation loop of its own)
function qtSched() {
  clearTimeout(QT.t); if (!qtHold()) return;
  const r = S.qt.run, left = qtLeft(r), u = qtU(r), tick = 1000 * u / 60000, ms = r.pz ? 1000 : (left % tick) || tick;
  QT.t = setTimeout(qtStep, Math.max(u === 1000 ? 250 : 30, Math.min(1000, ms + 12)));
}
function qtStep() {
  QT.t = 0; if (!qtHold()) return;
  const r = S.qt.run, now = qtNow(), u = qtU(r);
  if (r.pz && now - r.pz >= QT_PAUSE_MAX * u) { qtEnd({ why: 'pause' }); return; } // paused an hour: it ends kindly with the minutes done
  if (!r.pz && qtLeft(r, now) <= 0) { qtEnd({ why: 'done' }); return; }
  qtDraw(false); qtDreamTick(); qtSched();
}
function qtPauseToggle() {
  const r = qtHold() && S.qt.run; if (!r) return;
  const now = qtNow();
  if (r.pz) { r.end = now + r.left; r.pz = 0; r.left = 0; qtLockOn(); } else { r.left = qtLeft(r, now); r.pz = Math.max(now, r.id); qtLockOff(); }
  markDirty(); saveNow(); qtDraw(true); qtSched();
}
function qtDim(on) {
  const L = $('#qtLayer'); if (!L) return;
  QT.dim = !!on; L.classList.toggle('dim', QT.dim); stage.classList.toggle('qt-dim', QT.dim);
  const v = $('.qt-veil', L); v.hidden = !QT.dim;
  if (QT.dim) { try { v.focus({ preventScroll: true }); } catch (e) { /* not focusable */ } } else if (a11yKeys) { const b = $('.qt-dimb', L); if (b) try { b.focus({ preventScroll: true }); } catch (e) { /* gone */ } }
}

/* ---------------- the screen lock (where the browser allows it) ---------------- */
const qtLockWanted = () => qtHold() && !S.qt.run.pz && !document.hidden && prefs.qtAwake !== false;
async function qtLockOn() {
  if (!qtAwakeOk() || prefs.qtAwake === false || QT.lock || QT.lockP || document.hidden || !qtHold()) return; // one request at a time
  QT.lockP = true;
  try { const l = await navigator.wakeLock.request('screen'); if (!qtLockWanted() || QT.lock) { try { l.release(); } catch (e) { /* gone */ } return; } QT.lock = l; l.addEventListener('release', () => { if (QT.lock === l) QT.lock = null; }); } // a lock that arrives after the run ended (or paused, or hidden) is let go at once
  catch (e) { QT.lock = null; QT.lockOff = true; } // refused (the itch.io frame, a browser setting): the switch hides for this load
  finally { QT.lockP = false; }
}
function qtLockOff() { const l = QT.lock; QT.lock = null; if (l) try { l.release(); } catch (e) { /* gone */ } }
document.addEventListener('visibilitychange', () => {
  if (!qtHold()) return;
  if (document.hidden) { qtLockOff(); clearTimeout(QT.t); } else { if (!S.qt.run.pz) qtLockOn(); qtStep(); }
});

/* ---------------- the dreams ---------------- */
function qtNdToday() { const t = jstISO(); if (S.qt.ndDay !== t) { S.qt.ndDay = t; S.qt.nd = 0; } return S.qt.nd; }
function qtDreamPick(r) {
  const book = S.qt.dr, fresh = QT_DREAMS.filter((x) => !book.includes(x));
  if (!r.dr.length && fresh.length && qtNdToday() < QT_NEW_DAY) return fresh[Math.floor(Math.random() * fresh.length)]; // the run's first bubble: a new dream (2 a Japan day)
  const pool = book.length ? book : QT_DREAMS; return pool[Math.floor(Math.random() * pool.length)];
}
function qtDreamTick() {
  const r = qtHold() && S.qt.run; if (!r) return;
  const passed = QT_DREAM_AT.filter((m) => qtDoneMs(r) >= m * qtU(r)).length;
  if (passed <= r.mk) return;
  r.mk = passed; const id = qtDreamPick(r);
  if (r.dr.length < QT_DREAM_AT.length) r.dr.push(id);
  if (!S.qt.dr.includes(id)) { S.qt.dr.push(id); qtNdToday(); S.qt.nd = Math.min(QT_NEW_DAY, S.qt.nd + 1); }
  markDirty(); saveNow();
  qtBubble(id);
}
// fix round 2: the bubble near the dog's head in a clear spot of the screen: never over the clock, a button, the top line or the hint, always inside the
// layer (y at most its height - the bubble's - 8); beside the clock when it cannot sit under it (a short or sideways screen). null: no clear spot
function qtBubSpot(L, w, h) {
  const lay = L.getBoundingClientRect(), W = lay.width, H = lay.height, rel = (r) => [r.left - lay.left, r.top - lay.top, r.right - lay.left, r.bottom - lay.top];
  const keep = (sel) => sel.flatMap((q) => [...L.querySelectorAll(q)]).filter((e) => !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none').map((e) => rel(e.getBoundingClientRect()));
  let hx = W * 0.55, hy = H * 0.7;
  try { const svg = $('svg.world', view), hd = rmHead(D()); if (svg && hd) { const p = worldToStage(svg, hd.x, hd.y), sr = stage.getBoundingClientRect(); hx = p.x - (lay.left - sr.left); hy = p.y - (lay.top - sr.top); } } catch (e) { /* the middle */ }
  const ix = clamp(hx + 6, 8, Math.max(8, W - w - 8)), iy = clamp(hy - h - 4, 8, Math.max(8, H - h - 8));
  for (const K of [keep(['.qt-card', '.qt-btns .btn', '.qt-moon', '.qt-hint']), keep(['.qt-card', '.qt-btns .btn', '.qt-moon'])]) {
    const free = (x, y) => K.every((k) => x + w + 6 <= k[0] || x - 6 >= k[2] || y + h + 6 <= k[1] || y - 6 >= k[3]);
    if (free(ix, iy)) return [ix, iy];
    let best = null, bd = Infinity;
    for (let y = 8; y <= H - h - 8; y += 6) for (let x = 8; x <= W - w - 8; x += 6) { if (!free(x, y)) continue; const d = Math.hypot(x - ix, (y - iy) * 1.3); if (d < bd) { bd = d; best = [x, y]; } }
    if (best) return best;
  }
  return null;
}
function qtBubble(id) {
  const B = $('#qtLayer .qt-bubs'), L = $('#qtLayer'); if (!B || !L) return;
  QT.bn = ((QT.bn || 0) + 1) % 3; const vb = qtBubbleVB(), ib = qtBubbleIn();
  let w = isPhone() ? 118 : 170, h = Math.round(w * vb[3] / vb[2]), at = qtBubSpot(L, w, h);
  for (let i = 0; i < 2 && !at; i++) { w = Math.round(w * 0.82); h = Math.round(w * vb[3] / vb[2]); at = qtBubSpot(L, w, h); } // a crowded screen: a smaller bubble
  B.querySelectorAll('.qt-bub').forEach((o) => o.remove());
  if (!at) return; // no clear spot at all: the dream still counts (the end card and the Dream book show it)
  const b = document.createElement('div'); b.className = 'qt-bub'; b.dataset.dream = id;
  b.style.cssText = `left:${at[0].toFixed(0)}px;top:${at[1].toFixed(0)}px;width:${w}px;height:${h}px`;
  const ix = (ib[0] - vb[0]) / vb[2] * 100, iy = (ib[1] - vb[1]) / vb[3] * 100, iw = ib[2] / vb[2] * 100, ih = ib[3] / vb[3] * 100;
  const dim = (svg) => (/data-qtfb/.test(svg) ? svg : propTint(svg, false, true)); // at dawn, dusk and night the bubble and its dream take the indoor tint, in the yard too (the outdoor night tint made the bubble a slate blob)
  b.innerHTML = `<span class="qt-bubart">${dim(qtBubbleSVG(QT.bn))}</span><span class="qt-bubin" style="left:${ix.toFixed(1)}%;top:${iy.toFixed(1)}%;width:${iw.toFixed(1)}%;height:${ih.toFixed(1)}%">${dim(qtDreamArt(id))}</span>`;
  B.appendChild(b);
  setTimeout(() => b.classList.add('out'), QT_BUB_MS - 1200); setTimeout(() => b.remove(), QT_BUB_MS);
}
// a turned phone or a resized window: the sign fits its words again and the bubble finds a clear spot again (or goes)
window.addEventListener('resize', () => {
  if (!QT.shown) return;
  clearTimeout(QT.rz); QT.rz = setTimeout(() => {
    if (!qtHold()) return; qtDraw(false);
    try { qtGroup(); } catch (e) { /* the spots they have */ } // a new screen: the group fits it again
    const L = $('#qtLayer'), b = L && $('.qt-bub', L); if (!b) return;
    const at = qtBubSpot(L, b.offsetWidth, b.offsetHeight); if (!at) { b.remove(); return; }
    b.style.left = at[0].toFixed(0) + 'px'; b.style.top = at[1].toFixed(0) + 'px';
  }, 150);
});

/* ---------------- stopping and the end ---------------- */
function qtAskStop() {
  const r = qtHold() && S.qt.run; if (!r) return;
  if (qtDoneMs(r) < qtU(r)) { qtEnd({ why: 'stop' }); return; } // under a minute: Wake up ends at once
  if (QT.dim) qtDim(false);
  const p = openModal(esc(tt('qt.menu', 'Quiet time')), `<p class="qt-q">${esc(tt('qt.stop_q', 'Wake {name} now? That was {n, plural, one {# minute} other {# minutes}} of quiet time.', { name: NAME(), n: qtDoneMin(r) }))}</p>`,
    { cls: 'qt-ask', foot: `<button class="btn qt-keep" type="button">${esc(tt('qt.keep', 'Keep going'))}</button><button class="btn yes qt-wake" type="button">${esc(tt('yard.wake_up', 'Wake up'))}</button>` });
  $('.qt-keep', p).onclick = () => { SFX.click(); closeModal(); };
  $('.qt-wake', p).onclick = () => { SFX.click(); qtEnd({ why: 'stop' }); };
  return p;
}
// the gifts (V235.md 5), once per run.id: Bond inside the Japan day's cap, the minutes, the nap count, the diary, the Dream Jar
function qtGifts(r, done) {
  const g = { done, give: 0, steps: Math.floor(done / QT_STEP), full: false, nap: done >= QT_NAP_MIN, dream: r.dr[r.dr.length - 1] || '', dup: false };
  if (S.qt.last === r.id) { g.dup = true; g.nap = false; return g; }
  S.qt.last = r.id;
  const today = jstISO();
  if (!(S.qt.day && today < S.qt.day)) { // the day only moves forward: a clock turned back gives no Bond (the minutes and dreams still count)
    if (S.qt.day !== today) { S.qt.day = today; S.qt.b = 0; }
    g.give = Math.max(0, Math.min(g.steps, QT_BOND_DAY - S.qt.b)); S.qt.b += g.give; g.full = g.give < g.steps;
  } else g.full = g.steps > 0; // that later day's Bond counts as given: the card says so kindly (qt.bond_full), the minutes and dreams still count
  if (done > 0) {
    S.qt.min += done; const k = localISO().slice(0, 7); S.qt.mo[k] = (S.qt.mo[k] || 0) + done;
    const ks = Object.keys(S.qt.mo).sort(); ks.slice(0, Math.max(0, ks.length - QT_MO_KEEP)).forEach((x) => delete S.qt.mo[x]);
    try { if (typeof ddReady === 'function' && ddReady()) { const p = ddToday(); if (p) { p.qt = Math.min(600, qtCount(p.qt) + done); if (g.dream) p.qd = g.dream; } } } catch (e) { /* no diary */ }
  }
  if (g.nap) S.qt.n++;
  markDirty(); return g;
}
function qtEnd(o) {
  o = o || {};
  const r = S && S.qt && S.qt.run; if (!r || QT.ending) return null;
  QT.ending = true;
  try {
    if (!modal.hidden) closeModal();
    const now = qtNow(), done = qtDoneMin(r, now), dogs = [D()].concat(others().filter((d) => d.sleeping));
    S.qt.run = null; qtHide();
    // the dogs wake happy and rested (Energy 100), as a nap would leave them
    dogs.forEach((d) => { d.stats.energy = 100; });
    S.sleeping = false; showZzz(false);
    if (cur.mode === 'yard') { try { dogTo(0, 0, 1, 0.9); setTemp('happy', 1500); } catch (e) { /* not drawn */ } }
    others().forEach((d) => { if (!d.sleeping) return; d.sleeping = false; packPose[d.id] = 'happy'; packNext[d.id] = performance.now() + 1500; if (cur.mode === 'yard') redrawPackDog(d); });
    try { lastTick = performance.now(); } catch (e) { /* the loop has its own clock */ }
    const g = qtGifts(r, done), act = g.nap && !!r.nap; // act: the nap is sent only when quiet time put the dog to sleep (a nap already on was counted when it began)
    QT.last = { why: o.why || 'done', done, give: g.give, full: g.full, nap: g.nap, act, dream: g.dream, dup: g.dup, id: r.id };
    // a Japan day that changed during the run arrives as after any held time (dayTurn, 21_time_loop.js): "A new day in town!" (on phones it waits
    // behind the end card) and day:new { real: true }, before the nap counts and before dockIdle, whose dailyCheck() would turn it silently
    if (typeof dayTurn === 'function') dayTurn();
    if (cur.mode === 'yard') dockIdle();
    audioPlace();
    try { barkDog(D(), 'yawn', { player: true, volume: 0.7 }); } catch (e) { /* no voice */ }
    const card = g.dup ? null : qtCard(g); qtLockCard(); // sideways: the end card stays usable; the upright card comes back once it closes (qtTick)
    if (g.give > 0) { if (card) jfSrc('bond', $('.qt-end', card) || card); addBond(g.give, { noWish: true }); } // noWish: a wish never doubles the quiet gift (it stays inside QT_BOND_DAY)
    if (act) trackAct('nap', { ids: dogs.map((d) => d.id), dogs: dogs.length, quiet: 1 }); // the nap wish (its own normal reward), the Nap time help, the notebook step, the care XP: nothing new
    qtJar(false);
    saveNow();
    try { toastNext(); } catch (e) { /* no toasts */ }
    setTimeout(maybeLevelUp, 300);
    return QT.last;
  } finally { QT.ending = false; }
}
function qtCard(g) {
  const d = D(), dream = g.dream ? qtDreamName(g.dream) : '';
  const body = `<div class="qt-end"><span class="qt-endart" aria-hidden="true">${g.dream ? qtDreamArt(g.dream) : qtHead()}<span class="qt-endring">${qtRingSVG(1, isNight())}</span></span>`
    + `<p>${esc(tt('qt.done', '{name} wakes up, stretches, and is glad you are here. {n, plural, one {# minute} other {# minutes}} together.', { name: d.name, n: g.done }))}</p>`
    + (dream ? `<p class="qt-dline">${esc(tt('qt.done_dream', 'Dream: {dream}', { dream }))}</p>` : '')
    + (g.full ? `<p class="small qt-full">${esc(tt('qt.bond_full', "Today's quiet-time Bond is all given. The minutes and dreams still count."))}</p>` : '') + `</div>`;
  const foot = `<button class="btn qt-brkb" type="button">${esc(tt('qt.break', 'Short break (5 min)'))}</button><button class="btn qt-again" type="button">${esc(tt('qt.again', 'Another quiet time'))}</button><button class="btn yes qt-ok" type="button">${esc(tt('home.done', 'Done'))}</button>`;
  const p = openModal(`<span class="hl">${esc(tt('qt.done_title', 'Quiet time done'))}</span>`, body, { cls: 'celebrate qt-endpop', foot });
  const last = { len: qtLenPref(), where: qtWherePref() }; // the same length and place
  $('.qt-ok', p).onclick = () => { SFX.boop(700); closeModal(); };
  $('.qt-brkb', p).onclick = () => { SFX.click(); closeModal(); qtBreakStart(); };
  $('.qt-again', p).onclick = () => { SFX.click(); closeModal(); if (qtCardsWait()) { QT.again = Object.assign({ t: Date.now(), calm: 0 }, last); setTimeout(maybeLevelUp, 0); return; } qtStart(last.len, last.where); }; // a Bond or town level card shows first; the run starts once it closes
  return p;
}
// cards that wait for a calm screen right after a run: a Bond level (levelQueue) and a town level (51_levels.js)
function qtCardsWait() { return (typeof levelQueue !== 'undefined' && levelQueue.length > 0) || (typeof lvOn === 'function' && lvOn() && !!S.lv && S.lv.lv > S.lv.shown); }
function qtAgainTick() {
  const a = QT.again; if (!a) return;
  if (Date.now() - a.t > 10 * 60000 || !titleEl.hidden || !['yard', 'market'].includes(cur.mode) || qtHold()) { QT.again = null; return; } // gone elsewhere: the button press is forgotten
  if (cur.mode !== 'yard' || !modal.hidden || busy || qtCardsWait() || (typeof popOpen === 'function' && popOpen())) { a.calm = 0; return; }
  if (!a.calm) { a.calm = Date.now(); return; }
  if (Date.now() - a.calm < 1500) return; // a moment for a card that follows another (the star card after a level card)
  QT.again = null; qtStart(a.len, a.where);
}
// the Dream Jar (once, the full book): the Framed Paw Print's way (56_stories.js). Until world Q draws it, the gift waits
function qtJar(quiet) {
  if (!S || !S.qt || S.qt.jar || S.qt.dr.length < QT_DREAMS.length || !HM_DECOR[QT_JAR]) return false;
  if (!artReal('prop', 'qtjar', {})) return false;
  S.decor = S.decor || {};
  if (!S.decor[QT_JAR]) { S.decor[QT_JAR] = { got: localISO(), out: true }; if (typeof hoFreeSpot === 'function') try { S.decor[QT_JAR].at = hoFreeSpot(QT_JAR, null, true); } catch (e) { /* its catalogue spot */ } } // its row spot beside the Moon Lamp sits on the dog's bed: the nearest clear floor spot to it
  S.qt.jar = jstISO(); markDirty();
  if (!quiet) setTimeout(() => toast(tt('qt.jar', 'The Dream book is full! {name} gets a Dream Jar for the house.', { name: NAME() }), 'gold'), 900);
  return true;
}

/* ---------------- the short break (memory only: a reload forgets it) ---------------- */
const qtBrkU = () => (prefs.qtFast ? 1000 : 60000);
function qtBreakStart() {
  const u = qtBrkU(); QT.brk = { end: Date.now() + QT_BREAK * u, drop: Date.now() + (QT_BREAK + 30) * u, len: qtLenPref(), where: qtWherePref(), done: false };
  qtBreakDraw();
}
function qtBreakDraw() {
  let el = $('#qtBrk');
  const b = QT.brk, on = !!b && !b.done && Date.now() < b.end && !qtHold() && ['yard', 'market', 'map'].includes(cur.mode) && titleEl.hidden;
  if (!on) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'qtBrk'; el.setAttribute('role', 'timer'); stage.appendChild(el); }
  const s = Math.max(0, Math.ceil((b.end - Date.now()) * (60000 / qtBrkU()) / 1000)), t = tt('qt.break_on', 'Break {time}', { time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` });
  if (el.textContent !== t) el.textContent = t;
  // under the top bar, and below the place pill and the chips when they are in its way (phones: the status pill and the wish chip fill the width)
  const hb = hud.hidden ? null : hud.getBoundingClientRect(), sb = stage.getBoundingClientRect(), er = el.getBoundingClientRect(), x0 = sb.left + (sb.width - er.width) / 2, x1 = x0 + er.width;
  let y = (hb && hb.height ? hb.bottom : sb.top) + 8;
  const box = [...view.children].filter((c) => c.tagName.toLowerCase() !== 'svg' && c.id !== 'placeBtns' && !c.hidden && c.offsetParent).map((c) => c.getBoundingClientRect()).filter((r) => r.width && r.height && r.left < x1 && r.right > x0 && r.top < sb.top + sb.height * 0.45);
  for (let i = 0; i < 6; i++) { const hit = box.find((r) => r.top < y + er.height + 2 && r.bottom > y - 2); if (!hit) break; y = hit.bottom + 6; }
  el.style.top = Math.round(y - sb.top) + 'px';
}
function qtBreakTick() {
  const b = QT.brk; if (!b) return;
  if (Date.now() > b.drop) { QT.brk = null; qtBreakDraw(); return; } // dropped unshown after 30 minutes
  qtBreakDraw();
  if (Date.now() < b.end || b.done) return;
  if (!(typeof nwCalmNow === 'function' ? nwCalmNow() : cur.mode === 'yard' && modal.hidden)) return;
  b.done = true; QT.brk = null; qtBreakDraw();
  const p = openModal(esc(tt('qt.menu', 'Quiet time')), `<p class="qt-q">${esc(tt('qt.break_end', 'Break over. Another quiet time?'))}</p>`,
    { cls: 'qt-brkpop', foot: `<button class="btn qt-later" type="button">${esc(tt('qt.not_now', 'Not now'))}</button><button class="btn yes qt-again" type="button">${esc(tt('qt.start_n', 'Start {n} min', { n: b.len }))}</button>` });
  $('.qt-later', p).onclick = () => { SFX.click(); closeModal(); };
  $('.qt-again', p).onclick = () => { firstGesture(); SFX.boop(620); closeModal(); qtStart(b.len, b.where); };
}

/* ---------------- the Dream book ---------------- */
function qtBook() {
  if (!S) return null; v235Fields(S);
  const tiles = QT_DREAMS.map((id) => { const got = S.qt.dr.includes(id); return `<div class="qt-tile${got ? ' got' : ''}" data-qtdream="${id}"><span class="qt-tart" aria-hidden="true">${got ? qtDreamArt(id) : qtUnknownArt()}</span><span class="qt-tline">${esc(got ? qtDreamName(id) : tt('qt.dream_unknown', 'Not dreamt yet'))}</span></div>`; }).join('');
  return openModal(esc(tt('qt.dreams', 'Dream book')), `<p class="small qt-bookn">${esc(tt('qt.dreams_n', 'Dream book: {n} of {all}', { n: S.qt.dr.length, all: QT_DREAMS.length }))}</p><div class="qt-book">${tiles}</div>`, { cls: 'qt-dreams' });
}

/* ---------------- keys (22_input.js leaves them here while a run is on screen) ---------------- */
window.addEventListener('keydown', (e) => {
  if (!qtHold() || e.key === 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (QT.dim) { stop(); qtDim(false); return; } // any key brightens
  if (!modal.hidden) { if (e.key === 'Escape') { stop(); closeModal(); } return; } // the stop question: Esc keeps going, its buttons take Enter
  if (e.key === ' ' || e.key === 'Spacebar') { stop(); qtPauseToggle(); return; }
  if (e.key === 'Escape') { stop(); qtAskStop(); return; }
  if (e.key === 'Enter' && document.activeElement && document.activeElement.closest && document.activeElement.closest('#qtLayer')) return;
  e.stopImmediatePropagation(); // every other shortcut waits for the end
}, true);

/* ---------------- holding time away (applyAway, 21_time_loop.js) ---------------- */
function qtHeldSec(from, to) {
  const r = S && S.qt && S.qt.run; if (!r || !qtOn()) return 0;
  const hi = Math.min(+to || 0, r.pz ? r.pz + QT_PAUSE_MAX * qtU(r) : r.end), lo = Math.max(+from || 0, r.id);
  return hi > lo ? (hi - lo) / 1000 : 0;
}

/* ---------------- back on the yard: a run reopens (paused ones paused), an ended one ends once at the next calm moment ---------------- */
function qtResume() {
  const r = S && S.qt && S.qt.run; if (!r || QT.shown || QT.ending || !qtOn() || !titleEl.hidden) return;
  if (cur.mode !== 'yard' && cur.mode !== 'market') return;
  const now = qtNow(), over = r.pz ? now - r.pz >= QT_PAUSE_MAX * qtU(r) : qtLeft(r, now) <= 0;
  if (over) { if (modal.hidden && !busy && cur.mode === 'yard' && !(typeof SC === 'object' && SC && SC.on)) qtEnd({ why: 'late' }); return; }
  if (cur.mode === 'yard' && S.place === r.at) { qtShow(false); return; }
  if (busy || !modal.hidden || (QT.pend && Date.now() - QT.pend.t < 6000)) return;
  if (S.sleeping) { S.sleeping = false; showZzz(false); } // a run from another device or another room: the dog walks to its room first
  QT.pend = { resume: true, where: r.at, t: Date.now() }; travelTo(r.at);
}
on('yard:enter', () => {
  if (!S || !qtOn()) return; v235Fields(S);
  const P = QT.pend;
  if (S.qt.run && !QT.shown) { qtResume(); if (QT.shown) QT.pend = null; return; }
  if (!P || Date.now() - P.t > 8000) { QT.pend = null; return; }
  if (P.open && S.place === 'yard') { QT.pend = null; setTimeout(() => { if (cur.mode === 'yard' && modal.hidden && !qtHold()) qtOpen(); }, 700); return; }
  if (P.len && S.place === P.where) setTimeout(() => { if (QT.pend === P && cur.mode === 'yard') qtBegin(P.len, P.where); }, 300);
});
on('game:ready', () => { setTimeout(() => { if (S) v235Fields(S); qtExpose(); }, 0); });
function qtTick() {
  qtExpose(); qtBtnSync();
  const sd = qtSideways(); if (sd !== QT.side) { QT.side = sd; qtLockCard(); } // the end or break card closed: a phone still sideways gets its upright card back
  if (!S || !qtOn()) return;
  if (QT.shown && !(S.qt && S.qt.run)) { qtHide(); S.sleeping = false; showZzz(false); if (typeof dayTurn === 'function') dayTurn(); if (cur.mode === 'yard') dockIdle(); } // the run was finished on another device (a cloud save came in): its gifts were given there
  if (S.qt && S.qt.run && !QT.shown) qtResume();
  qtBreakTick(); qtAgainTick();
  if (QT.shown && !document.hidden && !QT.t) qtSched();
}
setInterval(() => { try { qtTick(); } catch (e) { console.warn('qt tick', e); } }, 1000);
on('act', (a) => { if (a && a.kind === 'nap' && a.quiet) { QT.acts.push(a); if (QT.acts.length > 20) QT.acts.shift(); } }); // the test hook reads them
on('day:new', (e) => { if (e && e.real) QT.days++; }); // the test hook reads them

/* ---- tests: window.__paw.qt ---- */
function qtExpose() {
  if (!window.__paw || window.__paw.qt) return;
  window.__paw.qt = {
    get on() { return qtOn(); }, test: (v) => { prefs.qtTest = !!v; savePrefs(); return qtOn(); }, fast: (v) => { prefs.qtFast = !!v; savePrefs(); return !!prefs.qtFast; },
    S: () => S && S.qt, start: (len, where) => qtStart(len, where), pause: () => { if (qtHold() && !S.qt.run.pz) qtPauseToggle(); return !!(S.qt.run && S.qt.run.pz); }, go: () => { if (qtHold() && S.qt.run.pz) qtPauseToggle(); return !!(S.qt.run && !S.qt.run.pz); },
    stop: () => qtAskStop(), end: () => qtEnd({ why: 'stop' }), now: (ms) => { if (ms != null) QT.off = +ms || 0; if (qtHold()) qtStep(); return qtNow(); }, step: () => { if (qtHold()) qtStep(); }, dreams: () => S.qt.dr.slice(),
    held: () => qtHold(), place: () => modePlace(), tour: (v) => { prefs.gdTest = !!v; }, open: () => qtOpen(), book: () => qtBook(), migrate: (s) => v235Fields(s), heldSec: (a, b) => qtHeldSec(a, b), left: () => (S.qt.run ? qtLeft(S.qt.run) : null), last: () => QT.last, acts: () => QT.acts.slice(), days: () => QT.days, more: () => (typeof FW_MORE_ON === 'object' && FW_MORE_ON.quiet ? !!FW_MORE_ON.quiet() : null), again: () => (QT.again ? Object.assign({}, QT.again) : null), lock: (reset) => { if (reset) QT.lockOff = false; return { lock: !!QT.lock, pend: QT.lockP }; },
    dim: (v) => qtDim(v), breakStart: () => qtBreakStart(), brk: () => (QT.brk ? Object.assign({}, QT.brk) : null), breakEnd: () => { if (QT.brk) { QT.brk.end = Date.now() - 1; QT.brk.drop = Date.now() + 1800e3; } qtBreakTick(); }, jar: () => qtJar(true),
    grp: () => (QT.grp ? JSON.parse(JSON.stringify(QT.grp)) : null), group: (fresh) => { qtGroup(!!fresh); return QT.grp ? JSON.parse(JSON.stringify(QT.grp)) : null; },
    line: (p) => qtDiaryLine(p), name: (id) => qtDreamName(id), ring: (p, n) => qtRingSVG(p, n), bubble: () => qtBubbleSVG(0), art: (id) => qtDreamArt(id), can: () => qtCan(), tile: () => qtTileOn(), hide: () => qtHide(), resume: () => qtResume(),
    DREAMS: QT_DREAMS.slice(), LENS: QT_LENS.slice(), AT: QT_DREAM_AT.slice(), BOND_DAY: QT_BOND_DAY, NEW_DAY: QT_NEW_DAY, PAUSE_MAX: QT_PAUSE_MAX
  };
}
setTimeout(qtExpose, 0);
