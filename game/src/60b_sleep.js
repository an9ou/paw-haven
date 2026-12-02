/* ======================= v2.33 "Helping paws": 60b_sleep.js (tag sl, V233.md 4) =======================
   The sleepover. My side: a dog goes to a friend's yard for the night (the friend row's "..." pop and the visit's Sleepover button open the
   sheet: who can go, who stays home with a kind line), one a Japan day to anyone; it comes home by breakfast with a diary page and a picture
   (slHome). My dog stays in my game all day: nothing is hidden, locked or changed (the fiction: it slips out at night and is back by breakfast).
   The save keeps only the recipe in S.hp.sl (about 300 bytes: no pixels, the picture is drawn from it at display time, slPicSVG).
   The friend's side: HP_DO.sleep turns a sleep act into a guest in S.hp.gu (at most HP_GUESTS a Japan day: a third waits unclaimed for
   tomorrow) and a postcard; the guests stand in my home yard (#hpGuests, before #pack like #yvHost) with the friend ribbon and a tag chip, play
   with my leader the first time, have a card with Pet (once) and are gone on the next Japan day (no goodbye: a guest is never a dog to keep).
   No coins. Sounds: SFX.whoosh (sent), SFX.bark (a guest), PawAudio.stinger('discover') (home). Test hook: window.__paw.hp.sl. */
// the guests' preferred spots (feet x, y, facing, scale as PACK_SPOTS; the drawn scale is the pack's own at that depth). Each guest takes the
// free spot nearest its own that is clear of every dog, the bowl, the mailbox, a yard visitor, the place buttons and the chips, and on a phone
// fits in one crop with my leader (slSpot), never over or under it; the phone camera then keeps them in view (slCropFit). Phone check: V233.md 4.1
const HP_SPOTS = [[860, 470, 'left', 0.56], [200, 424, 'right', 0.55]]; // desktop: near the yard's sides, so the pack's walks across the yard need not pass them (review fix B2)
const SL_LEAD_GAP = 20; // world units kept between a guest's drawing (in its own poses) and my leader's reach in every pose (slLeadReach): a wag, and room
const SLV = { busy: false, came: [], drawn: [], tick: 0, play: 0, spots: [], rc: new Map() }; // rc: the pack's reach boxes this draw (slClear) // spots: the drawn guests' x spans (the one-crop rule) // came: sleepovers home this load; drawn: the guests in the scene { g, d, x, y, face, k, box, tag }
const slToday = () => jstISO();
function slMoon() { let s = ''; try { const P = window.PawArt; if (P && P.FRIENDS && typeof P.FRIENDS.moon === 'function') s = P.FRIENDS.moon(); } catch (e) { s = ''; } return s || ICON('zzz'); } // TODO art fallback
const slName = (pair) => frPairName(pair) || tt('fr.a_friend', 'A friend');

/* ---------------- who may go (V233.md 4) ---------------- */
// '' = may go; else the kind line for why this dog stays home tonight
function slWhy(d) {
  if (!d) return tt('hp.no_card', '{name} stays home tonight.', { name: '' });
  if (typeof isNursing === 'function' && isNursing(d)) return tt('hp.no_pups', '{name} stays with the puppies tonight.', { name: d.name });
  if (typeof isExpecting === 'function' && isExpecting(d)) return tt('hp.no_expect', '{name} is expecting and rests at home.', { name: d.name });
  if (dogMonths(d) < 3) return tt('hp.no_little', '{name} is too little for sleepovers. Yard play only.', { name: d.name });
  if (!frCardOf(d)) return tt('hp.no_card', '{name} stays home tonight.', { name: d.name });
  return '';
}
// one sleepover a Japan day to anyone: mine (S.hp.slDay) or one a friend row says went today (sent on another device)
function slSentToday() {
  if (!S || !S.hp) return false;
  if (S.hp.slDay === slToday()) return true;
  return ((S.fr && S.fr.cache && S.fr.cache.friends) || []).some((f) => f && frSentToday(f.fid, 'sleep'));
}
const slTonight = () => (S && S.hp ? S.hp.sl.slice().reverse().find((r) => r && r.day === slToday()) || null : null);
function slUsed() {
  const r = slTonight(), d = r && dogById(r.my);
  if (r) toast(tt('hp.sleep_used', "One sleepover a night. {dog} is at {name}'s tonight.", { dog: d ? d.name : r.n, name: slName(r.f) }), 'good');
  else toast(tt('hp.sleep_done_btn', 'Sleepover sent'), 'good');
}
// the visit's button (50_friends.js frBtns, before Go home) and the friend row's "..." pop row (frRowHTML, above Remove friend)
function slBtnHTML() {
  if (typeof hpOn !== 'function' || !hpOn()) return '';
  const done = slSentToday();
  return `<button class="btn sl-vbtn${done ? ' soon' : ''}" type="button" id="hpSleepBtn"${done ? ' aria-disabled="true"' : ''}><span class="sl-moon" aria-hidden="true">${slMoon()}</span><span>${esc(done ? tt('hp.sleep_done_btn', 'Sleepover sent') : tt('hp.sleep_btn', 'Sleepover'))}</span></button>`;
}
function slRowHTML() {
  if (typeof hpOn !== 'function' || !hpOn()) return '';
  const done = slSentToday();
  return `<button class="btn sl-rowbtn${done ? ' soon' : ''}" type="button" data-fr="sleep"${done ? ' aria-disabled="true"' : ''}><span class="sl-moon" aria-hidden="true">${slMoon()}</span><span>${esc(done ? tt('hp.sleep_done_btn', 'Sleepover sent') : tt('hp.sleep_row', 'Sleepover tonight'))}</span></button>`;
}
function slTap(fid) {
  if (!S || !fid || typeof hpOn !== 'function' || !hpOn()) return null;
  if (slSentToday()) { SFX.click(); slUsed(); return null; }
  return slOpen(fid);
}

/* ---------------- the sheet ---------------- */
function slSheetHTML(fid) {
  const f = frFriend(fid), name = slName(f && f.name);
  const rows = S.dogs.map((d) => {
    const why = slWhy(d), head = `<span class="sl-head" aria-hidden="true">${headSVG(d)}</span>`;
    return why ? `<div class="sl-dog no" data-slno="${esc(d.id)}">${head}<span class="sl-dt"><b>${esc(d.name)}</b><span class="small">${esc(why)}</span></span></div>`
      : `<button class="sl-dog" type="button" data-sldog="${esc(d.id)}">${head}<span class="sl-dt"><b>${esc(d.name)}</b></span><span class="sl-go" aria-hidden="true">${slMoon()}</span></button>`;
  }).join('');
  return `<div class="sl-sheet"><div class="sl-top"><span class="sl-art" aria-hidden="true">${slMoon()}</span><p>${esc(tt('hp.sleep_lead', "Who goes to {name}'s yard tonight? Back by morning.", { name }))}</p></div><div class="sl-dogs">${rows}</div></div>`;
}
function slOpen(fid) {
  if (!S || !fid || !hpOn()) return null;
  SFX.click(); v233Fields(S);
  const f = frFriend(fid), name = slName(f && f.name);
  const p = openModal(esc(tt('hp.sleep_title', 'Sleepover tonight')), slSheetHTML(fid), { cls: 'frsheet hp-sleep' });
  p.querySelectorAll('[data-sldog]').forEach((b) => {
    b.onclick = async () => {
      SFX.click();
      const d = dogById(b.dataset.sldog); if (!d || SLV.busy || slWhy(d)) return;
      const ask = confirmIn(p, esc(tt('hp.sleep_ask', "Send {dog} for a sleepover at {name}'s yard?", { dog: d.name, name })), esc(tt('hp.sleep_go', 'Sleepover!')), esc(tt('hp.sleep_no', 'Not tonight')));
      const no = p.querySelector('.confirm .no'); if (no) no.focus({ preventScroll: true }); // the safe answer has the focus (review 13)
      const ok = await ask;
      if (ok) slSend(fid, d, p);
    };
  });
  p.querySelectorAll('[data-slno]').forEach((r) => { r.onclick = () => SFX.click(); });
  return p;
}

/* ---------------- the send and the recipe ---------------- */
// the recipe (no pixels, V233.md 4): { day, fid, my, n, k, me, f, h, s, de, ld, home: 0 }
function slRecipe(fid, d, raw) {
  const y = raw && typeof raw === 'object' ? raw : null, f = frFriend(fid);
  const pair = y && Array.isArray(y.name) ? y.name.slice(0, 2) : f && Array.isArray(f.name) ? f.name.slice(0, 2) : null;
  const h = y && Number.isInteger(y.house) && FR_HOUSES[y.house] ? y.house : -1;
  const de0 = y && Array.isArray(y.decor) ? y.decor.find((x) => x && Number.isInteger(x.i) && FR_DECOR[x.i] && frDecorLive(FR_DECOR[x.i])) : null;
  const ld = y && Array.isArray(y.dogs) && y.dogs[0] && typeof y.dogs[0] === 'object' && Number.isInteger(y.dogs[0].b) ? Object.assign({}, y.dogs[0]) : null;
  return { day: slToday(), fid, my: d.id, n: d.name, k: d.key, me: frCardOf(d), f: pair, h, s: y && SEASONS.includes(y.season) ? y.season : seasonNow(), de: de0 ? de0.i : -1, ld, home: 0 };
}
// the friend's snapshot first (today's copy, else GET /friends/yard; { yard: null } is fine: a generic page), then the send. Every effect waits for { ok: true }
async function slSend(fid, d, p) {
  if (!S || SLV.busy || !hpOn() || slSentToday()) return 'busy';
  const me = frCardOf(d), f = frFriend(fid), name = slName(f && f.name); if (!me || slWhy(d)) return 'no';
  SLV.busy = true;
  let raw = null, r = null;
  const c = S.fr.yards && S.fr.yards[fid];
  if (c && c.day === frToday() && c.yard) raw = c.yard;
  else {
    try { r = await frApi('GET', '/friends/yard?fid=' + encodeURIComponent(fid)); } catch (e) { r = null; }
    if (r && r.ok && r.data && r.data.yard && typeof r.data.yard === 'object') { raw = r.data.yard; frYardKeep(fid, raw); }
  }
  r = null;
  try { r = await frApi('POST', '/friends/send', { fid, kind: 'sleep', data: { dog: me } }); } catch (e) { r = null; }
  SLV.busy = false;
  const shut = () => { if (!modal.hidden && modal.querySelector('.hp-sleep')) closeModal(); };
  if (r && r.ok) {
    v233Fields(S); hpDay(); frMarkSent(fid, 'sleep');
    S.hp.slDay = slToday(); S.hp.sl.push(slRecipe(fid, d, raw)); if (S.hp.sl.length > HP_SL_KEEP) S.hp.sl = S.hp.sl.slice(-HP_SL_KEEP);
    markDirty(); shut(); slSync();
    try { SFX.whoosh(); } catch (e) { /* audio off */ }
    toast(tt('hp.sleep_sent', '{dog} packed a toothbrush. See you in the morning!', { dog: d.name }), 'good');
    return 'ok';
  }
  const err = frErr(r);
  if (err === 'limit') { frMarkSent(fid, 'sleep'); S.hp.slDay = slToday(); markDirty(); shut(); slSync(); slUsed(); return 'limit'; } // sent on another device tonight
  if (err === 'bad') { shut(); hpGone(); toast(tt('hp.failed', "That didn't reach {name}. Try again later.", { name }), 'bad'); slSync(); return 'bad'; }
  if (r && r.status === 404) { shut(); toast(tt('fr.not_friend', 'That friend is not on your list any more.'), ''); return 'gone'; }
  toast(tt('fr.offline', 'Friends need an internet connection. Your dog is happy at home.'), 'bad');
  return 'off';
}
// the visit's buttons and an open Friends sheet show "Sleepover sent" at once
function slSync() {
  if (cur.mode === 'fryard' && typeof frBtns === 'function') { frBtns(); if (typeof frScan === 'function') frScan(); }
  const P = !modal.hidden && modal.querySelector('.panel.frsheet .fr-sheet'); if (P && FR.menu && typeof frRowPatch === 'function') frRowPatch(P.closest('.panel'), FR.menu);
}

/* ---------------- the friend's side: a guest (V233.md 4.1) ---------------- */
function slGuestDog(g) {
  if (!g || !g.dog) return null;
  try { return dcDog({ id: 'hp:' + g.id, name: Array.isArray(g.f) ? g.f : [0, 0], dogs: [g.dog] }, 0); } catch (e) { return null; }
}
const slGuests = () => (S && S.hp && Array.isArray(S.hp.gu) ? S.hp.gu.filter((g) => g && g.day === slToday() && slGuestDog(g)) : []);
// a sleep act from before yesterday (Japan days) is claimed and dropped with nothing shown: a guest never comes days late (code review 3)
const slYesterday = () => new Date(Date.now() + 9 * 3600e3 - 864e5).toISOString().slice(0, 10);
HP_DO.sleep = (ev) => {
  if (typeof ev.day === 'string' && ev.day < slYesterday()) return true;
  const a = ev.data || {}, dog = a.dog;
  if (!dog || typeof dog !== 'object' || Array.isArray(dog) || !Number.isInteger(dog.b)) return true; // a broken act: claimed and dropped
  if (!(Number.isInteger(ev.id) && ev.id > 0) && !dogIdOk(ev.id)) return true; // the act's number names the guest (the same check as v233Fields)
  const today = slToday(); S.hp.gu = S.hp.gu.filter((g) => g && g.day === today);
  if (S.hp.gu.length >= HP_GUESTS) return false; // a third guest waits (unclaimed) for tomorrow
  const g = { id: ev.id, fid: ev.from.fid, f: Array.isArray(ev.from.name) ? ev.from.name.slice(0, 2) : [0, 0], dog: Object.assign({}, dog), day: today, pet: 0, pl: 0, t: Date.now() };
  const d = slGuestDog(g); if (!d) return true; // a breed this copy does not know yet: nothing to draw
  S.hp.gu.push(g); S.hp.host++; markDirty(); setTimeout(hpStick, 0); // the first guest's sticker
  const name = slName(g.f);
  if (typeof mailPush === 'function') mailPush({ kind: 'postcard', id: 'hp_guest_' + ev.id, from: name, frPaw: true, title: tt('hp.g_title', 'A sleepover guest!'), text: tt('hp.g_text', "{dog} from {name}'s yard is staying over today. Say hello in your yard!", { dog: d.name, name }) });
  clearTimeout(SLV.at); SLV.at = setTimeout(() => { if (slHere()) slDraw(); }, 0); // here now: it comes in at once (two guests in one claim: one draw, so the first meeting is not cut short)
  return true;
};

/* ---------------- the guests in my home yard ---------------- */
function slHere() { return !!(S && cur.mode === 'yard' && S.place === 'yard' && !(typeof HO !== 'undefined' && HO.pl)); }
// the drawn scale at feet y (as a pack dog there) and the tag's font size (phones: 13 px or more on screen)
const slK = (d, y) => rmScale(y) * sizeK(d);
// the tag's font size in world units: #hpTags is drawn in world units, outside any dog's scale (dcTagFs is for text inside a scaled dog), so it is
// sized from the scene's scale on screen: 15 CSS px on a phone, 16 on desktop, as the place chip's small text and the place buttons (review S1).
// Worked out once a draw (SLV.fs), so the measure and the drawing agree
const SL_TAG_PX = () => (isPhone() ? 15 : 16);
function slTagFs() {
  if (SLV.fs) return SLV.fs;
  const svg = $('#view > svg.world'), M = svg && svg.getScreenCTM(), px = M ? Math.hypot(M.a, M.b) : 0;
  return (SLV.fs = px > 0.05 ? Math.max(12, SL_TAG_PX()) / px : 19);
}
// one guest's drawing with its feet at 0, 0 (the group is moved to the spot): the dog, then the tag chip with the ribbon pinned on its left end
// the tag's text in one line, or two when it is wider than the dog (split where the two lines are most even; no spaces: in the middle)
function slTagLines(txt, fs, max) {
  const W = (t) => frTextW(t, fs, "'Caveat',cursive", 700); if (W(txt) <= max) return [txt];
  const cut = [...txt.matchAll(/ /g)].map((m) => m.index); let best = null;
  (cut.length ? cut : [Math.ceil(txt.length / 2)]).forEach((i) => { const a = txt.slice(0, i).trim(), b = txt.slice(i).trim(), v = Math.max(W(a), W(b)); if (a && b && (!best || v < best.v)) best = { v, l: [a, b] }; });
  return best ? best.l : [txt];
}
function slGuestInner(g, d, k, face, pose, ty, tw0) { // ty: the tag's top (feet at 0): over the head by default, under the feet where over has no room (slMeasure); tw0: the text's width as drawn (slMeasure)
  const fs = slTagFs(), name = slName(g.f), lines = slTagLines(tt('hp.g_tag', '{dog}, from {name}', { dog: d.name, name }), fs, Math.max(150, 190 * k)), tw = Math.max(tw0 || 0, ...lines.map((l) => frTextW(l, fs, "'Caveat',cursive", 700)));
  const rb = fs * 1.5, w = tw + fs * 1.1 + rb * 0.7, h = fs * (0.42 + lines.length), x0 = -w / 2, tx = x0 + rb * 0.7 + (w - rb * 0.7) / 2;
  const dog = slGuestArt(d, k, face, pose);
  const tag = `<g class="sl-tag" pointer-events="none" transform="translate(0 ${f1(ty == null ? fs * 0.25 : ty)})"><rect x="${f1(x0)}" y="0" width="${f1(w)}" height="${f1(h)}" rx="${f1(fs * 0.42)}" fill="#FFF3DA" stroke="#5B3D32" stroke-width="2"/>`
    + `<text text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="${f1(fs)}" fill="#5B3D32">${lines.map((l, i) => `<tspan x="${f1(tx)}" y="${f1(fs * (0.98 + i))}">${esc(l)}</tspan>`).join('')}</text>`
    + `<g class="sl-rib">${place(frRibbonSVG(), x0 - rb * 0.3, h / 2 - rb / 2, rb, rb)}</g></g>`;
  return ty === false ? dog : dog + tag; // false: no room for a tag anywhere (slSpot lax 3): the dog alone, its card on a tap as ever
}
const slGuestArt = (d, k, face, pose) => `<g class="sl-gart" transform="scale(${k.toFixed(3)}) translate(-430 -500)">${place(dogSVG(d, wetOpt(d, { pose, outfit: d.outfit, facing: face })), DX, DY, DW, DH)}</g>`;
// the guest in #hpGuests (behind the pack, which keeps off it) and its tag in #hpTags (after #pack: no dog ever covers it, and the pack keeps off it too)
function slGuestSVG(o, i) {
  const { g, d } = o, name = slName(g.f);
  return `<g class="hp-guest hot" id="hpGuest${i}" data-slg="${esc(g.id)}" tabindex="0" role="button" transform="translate(${f1(o.x)} ${f1(o.y)})" aria-label="${esc(tt('hp.g_aria', '{dog} from {name}, sleeping over. Tap to say hello.', { dog: d.name, name }))}">`
    + `<rect class="sl-hit" x="${f1(o.hit[0])}" y="${f1(o.hit[1])}" width="${f1(o.hit[2])}" height="${f1(o.hit[3])}" fill="transparent"/><g class="sl-in">${slGuestArt(d, o.k, o.face, o.pose)}</g></g>`;
}
function slTagSVG(o) {
  if (o.ty === false) return '';
  const full = slGuestInner(o.g, o.d, o.k, o.face, o.pose, o.up ? o.tyU[slRest(o)] : o.ty, o.tw), i = full.indexOf('<g class="sl-tag"');
  return i < 0 ? '' : `<g class="sl-tagat" data-slt="${esc(o.g.id)}" transform="translate(${f1(o.x)} ${f1(o.y)})"${o.shown === false ? ' visibility="hidden"' : ''}>${full.slice(i)}</g>`;
}
// the tag's drawn box now (world): over the head of the pose the guest rests in, or under its feet
const slTagNow = (o) => (o.tagP ? o.tagP[slRest(o)] : o.tag);
function slTagRedraw(o) { const el = $(`#hpTags [data-slt="${esc(o.g.id)}"]`); if (!el) return; el.insertAdjacentHTML('beforebegin', slTagSVG(o)); el.remove(); }
// review M1: a tag shows only while its whole chip and its whole dog are on screen (the visible part of the scene above the phone bar), clear of the
// place chip, the wish chip, the camera arrow, the look chips, the place buttons and the bar, wherever the camera is (a pan, a look, the follow);
// otherwise it is not drawn at all (the look chip names a guest off screen). Run by every camera move (camApply), the look chips' sync (every
// 200 ms on phones), the guard (every second) and a draw. Hidden while the first meeting plays (o.hush: the bow and the happy jump reach up)
const SL_UI = '#status, #ddWish:not([hidden]), #placeBtns .btn, #phPeek, #rmLookL, #rmLookR, #slLook, #msBtn, #shMoment, #bar';
function slScreen() {
  const svg = $('#view > svg.world'), M = svg && svg.getScreenCTM(); if (!M) return null;
  const vr = view.getBoundingClientRect(), sr = svg.getBoundingClientRect(), bar = $('#bar'), bt = bar && !bar.hidden && bar.getClientRects().length ? bar.getBoundingClientRect().top : Infinity;
  const V = [Math.max(vr.left, sr.left, 0), Math.max(vr.top, sr.top, 0), Math.min(vr.right, sr.right, innerWidth), Math.min(vr.bottom, sr.bottom, bt, innerHeight)], ui = [];
  document.querySelectorAll(SL_UI).forEach((el) => { if (el.hidden || !el.getClientRects().length) return; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return; const r = el.getBoundingClientRect(); if (r.width > 1 && r.height > 1) ui.push([r.left, r.top, r.right, r.bottom]); });
  return { M, V, ui };
}
const slScr = (b, M) => [b[0] * M.a + M.e, b[1] * M.d + M.f, b[2] * M.a + M.e, b[3] * M.d + M.f];
function slTagFree(o, T, sc) {
  if (!sc || o.hush || o.ty === false) return false;
  const V = sc.V, D = slScr(o.box, sc.M), R = slScr(T, sc.M), inV = (b, m) => b[0] >= V[0] + m && b[1] >= V[1] + m && b[2] <= V[2] - m && b[3] <= V[3] - m;
  return inV(D, -1) && inV(R, 2) && !sc.ui.some((u) => slHit(R, u, 2));
}
function slTagVis() {
  if (!SLV.drawn.length) return;
  const sc = slHere() ? slScreen() : null;
  SLV.drawn.forEach((o) => {
    const el = $(`#hpTags [data-slt="${esc(o.g.id)}"]`), on = slTagFree(o, slTagNow(o), sc); o.shown = on; if (!el) return;
    if (on) { if (el.hasAttribute('visibility')) el.removeAttribute('visibility'); } else if (el.getAttribute('visibility') !== 'hidden') el.setAttribute('visibility', 'hidden');
  });
}
// after the camera's fit: a tag that the chips, the arrow or the screen edge would hide takes its other place (over the head or under the feet)
// when that one is clear of them, and of the other guest and its tag
function slTagPick() {
  const sc = slHere() ? slScreen() : null; if (!sc) return;
  SLV.drawn.forEach((o) => {
    const a = o.alt; if (!a || o.ty === false || slTagFree(o, slTagNow(o), sc)) return;
    const now = a.tagP ? a.tagP[slRest(o)] : a.tag;
    if (!slTagFree(o, now, sc) || SLV.drawn.some((p) => p !== o && (slHit(a.tag, p.box, 2) || (p.ty !== false && slHit(a.tag, p.tag, 2))))) return;
    o.alt = { up: o.up, tag: o.tag, tagP: o.tagP }; o.up = a.up; o.tag = a.tag; o.tagP = a.tagP; slTagRedraw(o);
  });
}
if (typeof camApply === 'function') { const slCam0 = camApply; camApply = function () { const r = slCam0.apply(this, arguments); if (SLV.drawn.length) try { slTagVis(); } catch (e) { /* the yard is changing */ } return r; }; } // eslint-disable-line no-func-assign
// world boxes [x0, y0, x1, y1] of what a guest must keep clear of (the drawn dog and its tag): every dog in the scene, a yard visitor, the
// Dog Card visitors, the mailbox, the bowl, every small tappable thing, the place buttons and chips
// hard (every tier, review must-fix 2): the place buttons, the chips, the wish, the mailbox, the bowl, a yard visitor standing there, the Dog Card
// visitors; in the first tier only, with the decorations and the tappable things: my leader's reach at its errands (the bowl, the nap at the
// dog-house door) and the yard visitor's spot (YV_SPOT). A visitor who comes later redraws the guests (slVisitor), and so does my leader
// standing over one after an errand (slGuard)
function slObstacles(svg, M) {
  const out = [], wb = (el, f) => { const b = rmWorldBox(svg, M, el); if (b && b[2] > 2 && b[3] > 2) { const o = [b[0], b[1], b[0] + b[2], b[1] + b[3]]; Object.assign(o, f || {}); out.push(o); } };
  svg.querySelectorAll('#visitorG, #mailboxG, #bowlG, #dcVis .dcvis:not([style*="none"])').forEach((el) => wb(el, /^(mailboxG|bowlG)$/.test(el.id) ? { hard: 1 } : { hard: 1, dog: 1 })); // my own dogs: slSpot keeps clear of my leader, the pack steps aside (rmOk, slClear); a yard visitor stands still
  rmDogs().forEach((d) => { if (d === D() || !rmSt(d).fix) return; const el = rmEl(d); if (el) wb(el, { hard: 1, dog: 1 }); }); // a pack dog napping at the door or on furniture stays where it is
  if (!svg.querySelector('#visitorG') && typeof YV_SPOT !== 'undefined') { const [x, y] = YV_SPOT; out.push([x - 78, y - 124, x + 78, y + 6]); } // kept free in the first tier; a visitor who comes later redraws the guests (slVisitor)
  (RM.no || []).forEach((b) => { if (/^hpGuest/.test(b[4]) || b[4] === 'scene' || b[4] === 'dctag' || b[4] === 'btn') return; const o = [b[0], b[1], b[0] + b[2], b[1] + b[3]]; if (b[4] === 'house' || b[4] === 'houseG' || b[2] * b[3] >= RM_HUGE) o.big = 1; out.push(o); });
  ['#status', '#ddWish:not([hidden])', '#placeBtns .btn', '#phPeek', '#rmLookL', '#rmLookR', '#msBtn', '#shMoment'].forEach((q) => document.querySelectorAll(q).forEach((el) => { if (el.hidden || !el.getClientRects().length) return; wb(el, { hard: 1, ui: 1 }); })); // ui: fixed on the screen (slSpot moves them with the camera)
  slErrands(svg).forEach((b) => out.push(b)); // kept free in the first tier; my leader on an errand over a guest moves the guests (slGuard)
  return out;
}
// my leader's reach at the two errands it walks to from its spot in the yard: the bowl (03_yard.js dogTo(-125)) and a nap at the dog-house door (napSpot)
function slErrands(svg) {
  const d = D(); if (!d || S.place !== 'yard') return [];
  const e = slReachU(svg, d), sz = sizeK(d), at = (x, y, k) => [x + k * e[0], y + k * e[1], x + k * e[2], y + k * e[3]], out = [];
  try { out.push(at(430 - 125 + (typeof eatBowlDX === 'function' ? eatBowlDX(d, 0) : 0), 500, rmScale(500) * sz)); } catch (er) { /* no bowl errand */ }
  try { const n = napSpot(); out.push(at(430 * n[2] + n[0], 500 * n[2] + n[1], rmPropK(n[2]) * sz)); } catch (er) { /* no nap */ }
  return out;
}
// the visible world window: [x0, y0, x1, y1] (phones: the camera's crop above the bar)
function slView(svg, M) {
  const vr = view.getBoundingClientRect(), bar = $('#bar'), bt = bar && !bar.hidden && bar.getClientRects().length ? bar.getBoundingClientRect().top : vr.bottom;
  const a = new DOMPoint(vr.left, vr.top).matrixTransform(M), b = new DOMPoint(vr.right, Math.min(vr.bottom, bt)).matrixTransform(M);
  return [Math.max(0, a.x), Math.max(0, a.y), Math.min(1000, b.x), Math.min(600, b.y)];
}
// a guest's footprint relative to its feet, per facing, measured once from its own drawing: the dog in every pose it takes here (sit, happy,
// the bow of the first meeting), the tag under that box (never over its own paws or a tail curled on the ground); up: the tag just over the head of
// the pose it rests in (sit; happy once petted), a small gap (review S1: the union of the poses left a sitting Great Dane's tag 40 units up in the sky).
// up is the box of both (a pet never moves the tag onto anything); upP: each one
const SL_GPOSES = ['sit', 'happy', 'bow'], SL_REST = ['sit', 'happy'];
const slRest = (o) => (o.g.pet ? 'happy' : 'sit');
function slMeasure(svg, M, g, d, k, pose) {
  const out = {}, fs = slTagFs(), wb = (el) => { const b = el && rmWorldBox(svg, M, el); return b ? [b[0] - 500, b[1] - 300, b[0] + b[2] - 500, b[1] + b[3] - 300] : null; };
  ['left', 'right'].forEach((face) => {
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'g'); t.setAttribute('transform', 'translate(500 300)'); t.setAttribute('opacity', '0'); svg.appendChild(t);
    let dog = null; const by = {};
    [...new Set([pose].concat(SL_GPOSES))].forEach((p) => { t.innerHTML = slGuestInner(g, d, k, face, p, false); const a = wb(t.querySelector('.sl-gart')); if (a) { by[p] = a; dog = frU(dog, a); } });
    dog = dog || [-60, -100, 60, 4];
    t.innerHTML = slGuestInner(g, d, k, face, pose, 0);
    let tw = 0; try { t.querySelectorAll('.sl-tag tspan').forEach((x) => { tw = Math.max(tw, x.getComputedTextLength()); }); } catch (e) { tw = 0; } // the text as the browser draws it (another font for the language, a wide word): the chip fits it
    if (tw) t.innerHTML = slGuestInner(g, d, k, face, pose, 0, tw + 2);
    const t0 = wb(t.querySelector('.sl-tag')) || [-60, 0, 60, 24]; t.remove(); // the tag with its top at the feet (ty 0)
    const ty = Math.max(fs * 0.25, dog[3] + 3), tyU = {}, upP = {};
    SL_REST.forEach((p) => { tyU[p] = (by[p] || dog)[1] - fs * 0.3 - t0[3]; upP[p] = [t0[0], t0[1] + tyU[p], t0[2], t0[3] + tyU[p]]; });
    out[face] = { dog, tag: [t0[0], t0[1] + ty, t0[2], t0[3] + ty], up: frU(upP.sit, upP.happy), upP, ty, tyU, tw: tw ? tw + 2 : 0 };
  });
  return out;
}
// how far a dog's drawing can reach around its feet in every pose it may take in the yard (lying, rolling over, a curled or a long tail, a long
// body), both ways: its own units at scale 1 [x0, y0, x1, y1], measured once per look (off screen, as frMeasure does)
const SL_REACH_POSES = ['idle', 'happy', 'pet', 'eat', 'sleep', 'walk', 'jump', 'sit', 'sad', 'dirty', 'crouch', 'shake', 'cold', 'hot', 'dig', 'beg', 'squat', 'leglift', 'paw', 'down', 'rollover', 'playdead', 'speak', 'dance', 'bow', 'scratch', 'sniff', 'yawn', 'howl'];
const SL_REACH = new Map();
function slReachU(svg, d) {
  let key = null; try { key = d.key + '|' + JSON.stringify(dogOpts(d, wetOpt(d, { outfit: outfitOf(d) }))); } catch (e) { key = null; }
  if (key && SL_REACH.has(key)) return SL_REACH.get(key);
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'g'); t.setAttribute('visibility', 'hidden'); t.setAttribute('aria-hidden', 'true'); svg.appendChild(t);
  let e = null, roll = null;
  SL_REACH_POSES.forEach((pose) => ['right', 'left'].forEach((facing) => {
    let s = ''; try { s = dogSVG(d, wetOpt(d, { pose, outfit: outfitOf(d), facing })); } catch (er) { s = ''; } if (!s) return;
    if (facing === 'left' && !/<text\b/.test(s) && e) return; // mirrored below: the art flips round its feet
    t.innerHTML = place(s, DX, DY, DW, DH); let b = null; try { b = t.getBBox(); } catch (er) { b = null; }
    if (b && b.width > 1) {
      e = frU(e, [b.x - 430, b.y - 500, b.x + b.width - 430, b.y + b.height - 500]);
      if (pose === 'rollover' && !roll) { // the leader's roll (#dogFx tk-roll: a turn round 50% 85% of the art and its tap rect, and 30 units to the right): its sweep
        const F = frU([b.x - 430, b.y - 500, b.x + b.width - 430, b.y + b.height - 500], [DX + 40 - 430, DY + 40 - 500, DX + DW - 40 - 430, DY + DH - 10 - 500]);
        const ox = (F[0] + F[2]) / 2, oy = F[1] + 0.85 * (F[3] - F[1]), r = Math.max(...[[F[0], F[1]], [F[2], F[1]], [F[0], F[3]], [F[2], F[3]]].map(([x, y]) => Math.hypot(x - ox, y - oy)));
        roll = [ox - r, oy - r, ox + r + 30, oy + r];
      }
    }
  }));
  t.remove();
  if (!e) return [-130, -190, 130, 12]; // no layout yet: a long dog's guess, not kept
  e = frU(e, frMirror(e)); if (roll) e.roll = roll;
  if (key) { SL_REACH.set(key, e); if (SL_REACH.size > 60) SL_REACH.delete(SL_REACH.keys().next().value); }
  return e;
}
// my leader's reach in the world: every pose, both ways, at its own spot (its home spot while it runs an errand), with its drawing now
function slLeadReach(svg, M) {
  const d = D(), [x, y, k] = rmDest(d), e = slReachU(svg, d), now = slLeadBox(svg, M);
  return frU([x + k * e[0], y + k * e[1], x + k * e[2], y + k * e[3]], now);
}
// how far the pack's drawings reach past their tap rects sideways (RM_TAP, world units at feet y): the guests' keep rects are that much wider,
// so a dog that walks up (the roam keeps its tap rect off them) never puts a tail or a nose over a guest
function slPackReach(svg, y) { let o = 0; rmDogs().forEach((d) => { const e = slReachU(svg, d); o = Math.max(o, (Math.max(-e[0], e[2]) - RM_TAP[2] / 2) * rmKd(d, y)); }); return Math.max(0, o); }
const slHit = (a, b, m) => a[0] - m < b[2] && a[2] + m > b[0] && a[1] - m < b[3] && a[3] + m > b[1];
const slAt = (r, x, y) => [r[0] + x, r[1] + y, r[2] + x, r[3] + y];
// the leader's drawn box now (world), for the one-crop rule
function slLeadBox(svg, M) { const el = rmEl(D()) || $('#dogG'); const b = el ? rmWorldBox(svg, M, el) : null; return b ? [b[0], b[1], b[0] + b[2], b[1] + b[3]] : [343, 344, 517, 505]; }
// where guest i stands: the free spot nearest HP_SPOTS[i] (see HP_SPOTS); null: none clear. lax 0: clear of everything; 1 and 2: only the hard
// things and the dogs; 3: the same, without its tag; 4: the same, and
// its feet may stand on a decoration's spot (never the house, the garden or a tappable spot). The hard things, the dogs, the other guest and my
// leader's reach (every pose, both ways, 20 units of room) bind every tier; a tag never covers a dog, a hard thing or the other guest
function slSpot(i, ext, ob, lead, win, W, lax, reach) {
  const z = rmZoneOf(S.place), lc = (lead[0] + lead[2]) / 2, side = lc < 500 ? 1 : -1;
  const pref = W ? [side > 0 ? lead[2] + 70 + i * 150 : lead[0] - 70 - i * 150, Math.min(z.y1, 538)] : HP_SPOTS[i] || HP_SPOTS[0]; // phones: close beside my leader, the second beside the first (both in one crop)
  // phones, in one crop with my leader: the chips, the arrows and the buttons stay on the screen while slCropFit moves the camera, so they are
  // checked where they will be once it has (review M1: the camera arrow sat on a tag placed before the camera moved). dx: that move in world units
  const camDx = (l0, r0) => {
    if (!W) return 0; let L = lead[0] - 8, Rr = lead[2] + 8;
    SLV.spots.concat([[l0, r0]]).forEach((q) => { const l = Math.min(L, q[0] - 8), r = Math.max(Rr, q[1] + 8); if (r - l <= W) { L = l; Rr = r; } });
    return clamp(clamp(SLV.camHome, Rr - W / 2, L + W / 2), W / 2, 1000 - W / 2) - SLV.camNow;
  };
  const at = (o, dx) => (o.ui && dx ? [o[0] + dx, o[1], o[2] + dx, o[3]] : o);
  const hitA = (A, y, dx) => ob.some((o) => (o.big ? y < o[3] + 6 && slHit(A, o, 2) : o.hard || o.dog || o.gu ? slHit(A, at(o, dx), 4) : !lax && slHit(A, o, 4))); // a big thing (the dog house): only in front of it
  const hitT = (T, y, dx) => ob.some((o) => (o.big ? !lax && y < o[3] + 6 && slHit(T, o, 2) : o.hard || o.dog || o.gu ? slHit(T, at(o, dx), 2) : !lax && slHit(T, o, 4)));
  const feet = lax >= 4 ? (x, y) => rmBoxes().some((b) => !/^(decor|fest|prop|dctag)$/.test(b[4]) && x > b[0] - 8 && x < b[0] + b[2] + 8 && y > b[1] - 8 && y < b[1] + b[3] + 8) : rmHard;
  // the laxer tiers still prefer the spot that covers the least of the soft things (a decoration, a tappable spot): a cost per square unit covered
  const ov = (a, o) => Math.max(0, Math.min(a[2], o[2]) - Math.max(a[0], o[0])) * Math.max(0, Math.min(a[3], o[3]) - Math.max(a[1], o[1]));
  const cost = (B, w) => (lax ? ob.reduce((c, o) => (o.hard || o.dog || o.gu || o.big ? c : c + ov(B, o) * w), 0) : 0);
  const R = reach || lead; let best = null;
  const tOk = (T, y, A) => { // a tag's place: inside the window, clear of the hard things, the dogs, the other guest and my leader's reach; phones: in the crop
    const dx = camDx(Math.min(A[0], T[0]), Math.max(A[2], T[2]));
    if (T[0] < win[0] + 4 || T[2] > win[2] - 4 || T[3] > win[3] - 2 || T[1] < win[1] + 2 || hitT(T, y, dx) || (dx && hitA(A, y, dx)) || slHit(T, R, 4)) return false;
    if (W) { const l = Math.min(lead[0], A[0], T[0], ...SLV.spots.map((q) => q[0])), r = Math.max(lead[2], A[2], T[2], ...SLV.spots.map((q) => q[1])); if (r - l > W - 16) return false; }
    return true;
  };
  for (let y = z.y0 + 6; y <= z.y1; y += 6) {
    for (let x = z.x0; x <= z.x1; x += 6) {
      if (z.poly && typeof grIn === 'function' && !grIn(z.poly, x, y)) continue;
      if (feet(x, y)) continue; // the feet: never on the house, the garden or anything tappable
      const face = x < (lead[0] + lead[2]) / 2 ? 'right' : 'left', e = ext[face], A = slAt(e.dog, x, y), d0 = -Math.hypot(x - pref[0], (y - pref[1]) * 1.4);
      if (best && d0 <= best.s) continue;
      if (A[0] < win[0] + 4 || A[2] > win[2] - 4 || A[1] < win[1] + 2 || A[3] > win[3] - 2) continue;
      if (hitA(A, y, camDx(A[0], A[2])) || slHit(A, R, SL_LEAD_GAP)) continue; // never over or under my leader in any pose (lying down, a tail, a wag: its reach, and room)
      const s0 = d0 - cost(A, 1 / 40); if (best && s0 <= best.s) continue;
      if (W) { const l = Math.min(lead[0], A[0], ...SLV.spots.map((q) => q[0])), r = Math.max(lead[2], A[2], ...SLV.spots.map((q) => q[1])); if (r - l > W - 16) continue; } // phones: in one crop with my leader
      if (lax >= 3) { best = { s: s0, x, y, face, A, T: null, up: 0 }; continue; } // the last tiers: no tag (none fits anywhere)
      [1, 0].forEach((up) => { // the tag just over the head, else under the feet (review S1: a name reads best over its dog)
        const T = slAt(up ? e.up : e.tag, x, y), s = s0 - (up ? 0 : 40) - cost(T, 1 / 60);
        if ((best && s <= best.s) || !tOk(T, y, A)) return;
        best = { s, x, y, face, A, T, up };
      });
    }
  }
  if (best && best.T) { const e = ext[best.face], T2 = slAt(best.up ? e.tag : e.up, best.x, best.y); best.alt = tOk(T2, best.y, best.A) ? T2 : null; } // the other place for its tag (slTagPick)
  return best;
}
// the tiers (slSpot's lax) and the scales tried in each, as further back (smaller); the last ones a little smaller still
const SL_SCALES = { 0: [1, 0.88, 0.76], 1: [1, 0.88, 0.76], 3: [1, 0.88, 0.76, 0.64], 4: [0.88, 0.76, 0.64, 0.52] }, SL_TIERS = [0, 1, 3, 4];
const SL_PH_ORDER = [[0, 1], [1, 1], [0, 0], [1, 0], [3, 1], [3, 0], [4, 1], [4, 0]];
// the first guest: in one crop with my leader in every tier (smaller, or without its tag) before anywhere, so the greeting plays on screen; only the
// second guest may wait behind the look chip (review S8: a pack of 3 at 360 and 390 put both off screen)
const SL_PH_FIRST = [[0, 1], [1, 1], [3, 1], [4, 1], [0, 0], [1, 0], [3, 0], [4, 0]];
// draw today's guests (yard:enter, a guest arriving, a new Japan day). A guest drawn for the first time plays with my leader
function slDraw() {
  const old = $('#hpGuests', view); if (old) old.remove(); const ot = $('#hpTags', view); if (ot) ot.remove();
  SLV.drawn = []; SLV.spots = []; SLV.fs = 0; const lk = $('#slLook'); if (lk) lk.hidden = true;
  if (!slHere()) return [];
  const list = slGuests(); if (!list.length) return [];
  const svg = $('#view > svg.world'), pack = svg && $('#pack', svg), M0 = svg && svg.getScreenCTM(); if (!pack || !M0) return [];
  const M = M0.inverse(); rmScan();
  const [hx, hy, hk] = rmDest(D()), tb = rmTapBox(hx, hy, hk), lead = [tb[0], tb[1], tb[0] + tb[2], tb[1] + tb[3]]; // my leader's own spot (not an errand it is on now), as slCropFit keeps it in view
  const ob = slObstacles(svg, M), reach = slLeadReach(svg, M), ph = isPhone(), vb = svg.viewBox.baseVal;
  // phones: anywhere the camera can show together with my leader (slCropFit moves the camera there); desktop: the view
  const v = slView(svg, M), W = ph && vb && vb.width ? vb.width : 0, win = ph ? [0, v[1], 1000, v[3]] : v; SLV.rc.clear();
  SLV.camNow = W ? vb.x + W / 2 : 500; SLV.camHome = W && typeof phHomeCx === 'number' ? phHomeCx : SLV.camNow; // where the camera is, and the home slCropFit starts from
  // phones: first in one crop with my leader (slCropFit moves the camera there), then anywhere the camera can show above the bar (the look chip
  // finds it); desktop: the view. A guest that fits nowhere at the full scale sits a little further back (drawn smaller, as the pack does)
  list.slice(0, HP_GUESTS).forEach((g, i) => {
    const d = slGuestDog(g), pref = HP_SPOTS[i] || HP_SPOTS[0], k0 = slK(d, pref[1]), pose = g.pet ? 'happy' : 'sit', ms = {};
    const ext = (f) => ms[f] || (ms[f] = slMeasure(svg, M, g, d, k0 * f, pose));
    let at = null, k = k0, f0 = 1, tier = -1;
    for (const [lax, w1] of W ? (i ? SL_PH_ORDER : SL_PH_FIRST).map(([l, c]) => [l, c ? W : 0]) : SL_TIERS.map((l) => [l, 0])) { // phones: in one crop with my leader before anywhere, tier by tier
      for (const f of SL_SCALES[lax]) { at = slSpot(i, ext(f), ob, lead, win, w1, lax, reach); if (at) { k = k0 * f; f0 = f; tier = w1 ? lax : lax + 0.5; break; } }
      if (at) break;
    }
    if (!at) return; // nowhere clear of the dogs and the buttons even small and without a tag (never seen): not drawn today rather than over a dog
    const e = ext(f0)[at.face], T = at.T || at.A, o = { g, d, x: at.x, y: at.y, face: at.face, k, pose, tier, ty: at.T ? e.ty : false, tyU: e.tyU, tw: e.tw, up: at.up, box: at.A, tag: T, hit: [at.A[0] - at.x, at.A[1] - at.y, at.A[2] - at.A[0], at.A[3] - at.A[1]] };
    o.tagP = at.T && at.up ? { sit: slAt(e.upP.sit, at.x, at.y), happy: slAt(e.upP.happy, at.x, at.y) } : null; // where the tag is drawn (o.tag: its keep box)
    o.alt = at.alt ? { up: at.up ? 0 : 1, tag: at.alt, tagP: at.up ? null : { sit: slAt(e.upP.sit, at.x, at.y), happy: slAt(e.upP.happy, at.x, at.y) } } : null;
    if (SLV.meet === g.id) o.hush = true; // its first meeting is still on (slPlay)
    SLV.drawn.push(o); SLV.spots.push([Math.min(at.A[0], T[0]), Math.max(at.A[2], T[2])]);
    const kA = at.A.slice(), kT = T.slice(); kA.dog = 1; kA.gu = 1; kT.gu = 1; ob.push(kA, kT); // the next guest keeps clear of this one and its tag
  });
  // the roam keeps the pack off each piece (a small thing, under 15000 square units: at most 8% covered, 37_roam.js rmSoft), 12 units wider each side
  // and as far again as a pack dog's drawing reaches past its tap rect; as many pieces as keep each one small
  const keep = SLV.drawn.map((o) => { const [x0, y0, x1, y1] = o.box, p = 12 + slPackReach(svg, o.y), W0 = x1 - x0 + 2 * p, n = Math.max(2, Math.ceil(W0 * (y1 - y0) / 12000)), h = W0 / n; return Array.from({ length: n }, (_, j) => `<rect class="hot sl-keep" x="${f1(x0 - p + j * h)}" y="${f1(y0)}" width="${f1(h)}" height="${f1(y1 - y0)}" fill="none" pointer-events="none"/>`).join(''); }).join('');
  pack.insertAdjacentHTML('beforebegin', `<g id="hpGuests">${keep}${SLV.drawn.map((o, i) => slGuestSVG(o, i)).join('')}</g>`);
  pack.insertAdjacentHTML('afterend', `<g id="hpTags" pointer-events="none" aria-hidden="true">${SLV.drawn.map(slTagSVG).join('')}</g>`);
  document.querySelectorAll('#hpGuests .hp-guest').forEach((el) => {
    const open = (e) => { if (e) { e.stopPropagation(); e.preventDefault(); } slCard(+el.dataset.slg); }, tg = () => $(`#hpTags [data-slt="${el.dataset.slg}"]`);
    el.addEventListener('click', open); el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') open(e); });
    el.addEventListener('focus', () => { const t = tg(); if (t && el.matches(':focus-visible')) t.classList.add('focus'); }); el.addEventListener('blur', () => { const t = tg(); if (t) t.classList.remove('focus'); });
  });
  try { rmScan(); if (typeof rmValidate === 'function') rmValidate(true); } catch (e) { /* roam off */ } // the pack keeps off them (hot)
  const fresh = SLV.drawn.filter((o) => !o.g.pl);
  if (fresh.length) { fresh.forEach((o) => { o.g.pl = 1; }); markDirty(); slPlay(fresh[0]); }
  slCropFit(); slTagPick(); slTagVis();
  return SLV.drawn;
}
// phones: the home camera keeps my leader's spot and the guests in view together (as phHomeRefit keeps a yard visitor), after its own fit
function slCropFit() {
  if (!isPhone() || !slHere() || !SLV.drawn.length) return;
  const svg = $('#view > svg.world'), vb = svg && svg.viewBox.baseVal; if (!vb || !vb.width) return;
  const [hx, hy, hk] = rmDest(D()), T = rmTapBox(hx, hy, hk), half = vb.width / 2; // my leader's spot as slDraw took it (where it is going, not where it set off)
  let L = T[0] - 8, R = T[0] + T[2] + 8;
  SLV.spots.forEach((q) => { const l = Math.min(L, q[0] - 8), r2 = Math.max(R, q[1] + 8); if (r2 - l <= vb.width) { L = l; R = r2; } }); // as many guests as fit, the first first
  const cx = clamp(clamp(phHomeCx, R - half, L + half), half, 1000 - half); if (Math.abs(cx - phHomeCx) < 1) return;
  phHomeCx = cx; if (!S.sleeping) { phCamHome = cx; camCx = cx; } camApply(camCx);
}
// phones: a guest the camera cannot show with my leader (two guests on a narrow screen) gets a look chip like an off-screen pack dog's
// (37_roam.js rmLookSync: its head and an arrow; the pack's own chip on that side wins). A tap brings the guests into view
function slLookSync() {
  let b = $('#slLook'); const svg = $('#view > svg.world'), vb = svg && svg.viewBox.baseVal;
  let off = isPhone() && slHere() && vb && vb.width && !(typeof phPeekOn !== 'undefined' && phPeekOn) ? SLV.drawn.filter((o) => o.box[2] > vb.x + vb.width + 12 || o.box[0] < vb.x - 12) : [];
  const side = off.length && off[0].box[0] > vb.x + vb.width / 2 ? 1 : -1, pk = off.length && $(side > 0 ? '#rmLookR' : '#rmLookL');
  if (off.length) off = off.filter((o) => (o.box[0] > vb.x + vb.width / 2 ? 1 : -1) === side); // one side at a time: once those are in view, the chip turns to the other side's
  if (!off.length || (pk && !pk.hidden)) { if (b) b.hidden = true; return; }
  if (!b) {
    b = document.createElement('button'); b.type = 'button'; b.id = 'slLook'; view.appendChild(b);
    b.onclick = (e) => {
      e.stopPropagation(); SFX.click(); const v2 = $('#view > svg.world'), w = v2 && v2.viewBox.baseVal; if (!w || !w.width) return;
      const sd = +b.dataset.side, ids = (b.dataset.k || '').split(',').map(Number), on = SLV.drawn.filter((o) => ids.includes(o.g.id)), h = w.width / 2; if (!on.length) return;
      const L = Math.min(...on.map((o) => Math.min(o.box[0], o.tag[0]))), R = Math.max(...on.map((o) => Math.max(o.box[2], o.tag[2])));
      clearTimeout(phPanT); phCamHome = clamp(sd > 0 ? Math.min(R + 16 - h, L - 16 + h) : Math.max(L - 16 + h, R + 16 - h), h, 1000 - h); camTo(phCamHome, 0.6); // the guests on that side whole, the nearest edge first
    };
  }
  b.className = 'iconbtn rm-look sl-look ' + (side > 0 ? 'right' : 'left'); b.dataset.side = side;
  const key = off.map((o) => o.g.id).join(); if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = `<span class="rm-head">${headSVG(off[0].d)}</span><svg class="rm-arrow" viewBox="0 0 20 24" aria-hidden="true"><path d="M6 4 Q13 10 14 12 Q12 15 6 20" fill="none" stroke="#5B3D32" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
  b.hidden = false; const n = off.map((o) => o.d.name); b.setAttribute('aria-label', tt('roam.look', '{side, select, left {Look left: {names}} other {Look right: {names}}}', { side: side < 0 ? 'left' : 'right', names: tlist(n) })); b.title = n.join(', ');
}
if (typeof rmLookSync === 'function') { const slLook0 = rmLookSync; rmLookSync = function () { slLook0.apply(this, arguments); try { slLookSync(); if (SLV.drawn.length) slTagVis(); } catch (e) { /* the yard is changing */ } }; } // eslint-disable-line no-func-assign
if (typeof phHomeRefit === 'function') { const slRefit0 = phHomeRefit; phHomeRefit = function () { slRefit0.apply(this, arguments); try { slCropFit(); } catch (e) { /* the yard is changing */ } }; } // eslint-disable-line no-func-assign
// review must-fix 3: no dog of mine ever stands with any of its drawing (every pose, both ways: lying, rolling, a wag) over a guest or a tag.
// slClear(d, x, y, k): dog d's reach with its feet at x, y (scale k) keeps 6 units off every guest and 4 off every tag. It binds the roam
// (rmOk: every spot the pack and my leader walk to, the front spot, the validation), the least-crowded fallback (rmLeast) and my leader's
// own idle moves (sniff, zoomies, a nap at the door, the bowl, lying down beside a pack dog, a roll that would sweep over one: slIdleSafe turns
// it into a sit where it stands)
function slClear(d, x, y, k) {
  if (!SLV.drawn.length || !d || !slHere()) return true;
  let e = SLV.rc.get(d.id); if (!e) { const svg = $('#view > svg.world'); if (!svg) return true; e = slReachU(svg, d); SLV.rc.set(d.id, e); }
  const R = [x + k * e[0], y + k * e[1], x + k * e[2], y + k * e[3]];
  return !SLV.drawn.some((o) => slHit(R, o.box, 6) || (o.ty !== false && slHit(R, o.tag, 4)));
}
if (typeof rmOk === 'function') { const slOk0 = rmOk; rmOk = function (d, x, y, k) { return slOk0.apply(this, arguments) && slClear(d, x, y, k); }; } // eslint-disable-line no-func-assign
if (typeof rmLeast === 'function') {
  const slLeast0 = rmLeast;
  rmLeast = function (d, x0, y0) { // eslint-disable-line no-func-assign
    const p = slLeast0.apply(this, arguments); if (!p || !SLV.drawn.length || slClear(d, p[0], p[1], rmKd(d, p[1]))) return p;
    const z = rmZoneOf(S.place); let best = null, bv = 1e9; // the least crowded spot that is clear of the guests (the feet still off every box)
    for (let y = z.y0; y <= z.y1; y += 14) for (let x = z.x0; x <= z.x1; x += 20) {
      if (rmHard(x, y) || (z.poly && !grIn(z.poly, x, y))) continue; const k = rmKd(d, y); if (!slClear(d, x, y, k)) continue;
      const v = rmOvFrac(d, x, y, k) + (x0 != null ? Math.hypot(x - x0, y - y0) / 5000 : 0); if (v < bv) { bv = v; best = [x, y]; }
    }
    return best || p;
  };
}
// the walks too: a point whose walking dog (its tap rect, as wide as a long dog's stride) would be over a guest or a tag counts as soft, so the
// route goes round them (rmRoute's cost, rmLineOk) and no spot is taken there (rmOk, rmLeastAt)
if (typeof rmSoft === 'function') {
  const slSoft0 = rmSoft;
  rmSoft = function (x, y, k) { // eslint-disable-line no-func-assign
    if (slSoft0.apply(this, arguments)) return true; if (!SLV.drawn.length || !slHere()) return false;
    return slWalkHit(x, y, k);
  };
}
// and a walk whose route would still pass over a guest (the soft cost only prefers the way round) is routed again with the guests' ground
// blocked (rmHard), when that finds a way; a guest standing across the whole yard can still be passed (the walk is never stopped)
const slWalkHit = (x, y, k) => SLV.drawn.some((o) => { const B = [x - 125 * k, y - 175 * k, x + 125 * k, y + 10 * k]; return slHit(B, o.box, 2) || (o.ty !== false && slHit(B, o.tag, 2)); });
function slPathHits(x0, y0, path, sz) {
  let px = x0, py = y0;
  for (const [x, y] of path) { const n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 12)); for (let i = 1; i <= n; i++) { const qx = px + ((x - px) * i) / n, qy = py + ((y - py) * i) / n; if (Math.hypot(qx - x0, qy - y0) >= 16 && slWalkHit(qx, qy, rmScale(qy) * (sz || 1))) return true; } px = x; py = y; }
  return false;
}
if (typeof rmHard === 'function') { const slHard0 = rmHard; rmHard = function (x, y) { return slHard0.apply(this, arguments) || (SLV.block && slWalkHit(x, y, rmScale(y))); }; } // eslint-disable-line no-func-assign
if (typeof rmRoute === 'function') {
  const slRoute0 = rmRoute;
  rmRoute = function (x0, y0, x1, y1, sz) { // eslint-disable-line no-func-assign
    const p = slRoute0.apply(this, arguments); if (!SLV.drawn.length || !slHere() || !slPathHits(x0, y0, p, sz)) return p;
    let q = null; SLV.block = true; try { q = slRoute0.apply(this, arguments); } catch (e) { q = null; } SLV.block = false;
    return q && !slPathHits(x0, y0, q, sz) ? q : p;
  };
}
function slIdleSafe(steps) {
  const d = D(); if (!Array.isArray(steps) || !d || !SLV.drawn.length || !slHere()) return steps;
  const r = rmSt(d), sz = rmSz(r);
  const bad = steps.some((st) => {
    if (!st) return false;
    if (st.fx === 'tk-roll') { const svg = $('#view > svg.world'), e = svg && slReachU(svg, d), R = e && e.roll, k = rmK(r); return !!R && SLV.drawn.some((o) => slHit([r.x + k * R[0], r.y + k * R[1], r.x + k * R[2], r.y + k * R[3]], o.box, 4) || (o.ty !== false && slHit([r.x + k * R[0], r.y + k * R[1], r.x + k * R[2], r.y + k * R[3]], o.tag, 2))); } // a roll that would sweep over a guest
    if (st.roam) return !slClear(d, st.roam[0], st.roam[1], rmKd(d, st.roam[1]));
    if (!st.move) return false;
    const [tx, ty, sc] = st.move; if (!tx && !ty && sc === 1) return false; // back home: its own spot, clear by slSpot
    const X = 430 * sc + tx, Y = 500 * sc + ty; return !slClear(d, X, Y, (sc === 1 ? rmScale(Y) : rmPropK(sc)) * sz);
  });
  return bad ? [{ pose: 'sit', fb: 'idle', facing: r.face || 'right', ms: 4000 * IDLE.speed }] : steps;
}
if (typeof idleSteps === 'function') { const slIdle0 = idleSteps; idleSteps = function () { const st = slIdle0.apply(this, arguments); try { return slIdleSafe(st); } catch (e) { return st; } }; } // eslint-disable-line no-func-assign
// a visitor who comes while the guests are out (the yard visitors, 54_visitors.js yvDraw; a puppy family, 14b drawVisitor): the guests step clear of it
// the guard (every second while guests are out): a dog of mine that stands still over a guest or a tag for two looks running (a nap at the door,
// the bowl, a trick, a pack dog fixed on its bed) moves the guests clear of it (slDraw keeps off my leader's drawing now and a fixed pack dog);
// at most every 20 s, so a crowded yard never makes them hop about
function slGuard() {
  if (SLV.drawn.length) try { slTagVis(); } catch (e) { /* the yard is changing */ }
  if (!SLV.drawn.length || !slHere() || !modal.hidden || performance.now() < (SLV.gAt || 0)) { SLV.bad = 0; return; }
  const svg = $('#view > svg.world'), M0 = svg && svg.getScreenCTM(); if (!M0) return; const M = M0.inverse();
  const over = rmDogs().some((d) => {
    const r = rmSt(d); if (r.tw) return false; const el = d === D() ? $('#dogArt') : rmEl(d) && rmEl(d).querySelector('.rm-art'), b = el && rmWorldBox(svg, M, el); if (!b) return false;
    const B = [b[0], b[1], b[0] + b[2], b[1] + b[3]]; return SLV.drawn.some((o) => slHit(B, o.box, 0) || (o.ty !== false && slHit(B, o.tag, 0)));
  });
  if (!over) { SLV.bad = 0; return; }
  if (++SLV.bad >= 2) { SLV.bad = 0; SLV.gAt = performance.now() + 20000; slDraw(); }
}
function slVisitor() { try { if (SLV.drawn.length && slHere() && $('#visitorG', view)) slDraw(); } catch (e) { /* the yard is changing */ } }
if (typeof yvDraw === 'function') { const slYv0 = yvDraw; yvDraw = function () { const r = slYv0.apply(this, arguments); slVisitor(); return r; }; } // eslint-disable-line no-func-assign
if (typeof drawVisitor === 'function') { const slDv0 = drawVisitor; drawVisitor = function () { const r = slDv0.apply(this, arguments); slVisitor(); return r; }; } // eslint-disable-line no-func-assign
// the first meeting: my leader and the guest (already beside it) both bow, then happy with two hearts, a bark.
// Reduced motion: no walk; the guest's bow and one heart
function slGuestPose(o, pose) { const el = $(`#hpGuests [data-slg="${esc(o.g.id)}"] .sl-in`); o.pose = pose; if (el) el.innerHTML = slGuestArt(o.d, o.k, o.face, pose); }
function slHearts(x, y, n) { fxText('♥', x, y); if (n > 1) setTimeout(() => fxText('♥', x + 22, y - 26), 200); }
function slPlay(o0) {
  const now = Date.now(); if (now - SLV.play < 1500) return; SLV.play = now;
  // the guest as drawn now (a redraw during the meeting, a font that came in, makes a new one: the meeting goes on with it, its tag still waiting)
  const id = o0.g.id, cur = () => (slHere() ? SLV.drawn.find((x) => x.g.id === id) || null : null), hx = () => { const o = cur(); return o ? [o.x, o.box[1] - 10] : null; };
  const calm = () => { if (SLV.meet === id) SLV.meet = null; const o = cur(); if (o) o.hush = false; try { slTagVis(); } catch (e) { /* the yard is changing */ } };
  SLV.meet = id; o0.hush = true; // its tag waits until the meeting is over (the bow and the happy jump reach up into it)
  const pose = (p) => { const o = cur(); if (o) slGuestPose(o, p || (o.g.pet ? 'happy' : 'sit')); return o; };
  const hearts = (n) => { const h = hx(); if (h) slHearts(h[0], h[1], n); };
  try { SFX.bark(BARK[o0.d.key] || 1); } catch (e) { /* audio off */ }
  if (motionOff()) { pose('bow'); hearts(1); setTimeout(() => { pose(); calm(); }, 1600); return; }
  const lead = D();
  // my leader's pose for a moment (03_yard.js tempPose, as setTemp, but facing the guest), its hearts over its own drawn head
  const leadPose = (p, face, ms) => { try { tempPose = p; tempUntil = performance.now() + ms; rmSet(lead, { face }); renderDog(p, face, true); } catch (e) { /* busy */ } };
  const leadHead = (face) => { const svg = $('#view > svg.world'), M0 = svg && svg.getScreenCTM(); if (!M0) return null; const b = slLeadBox(svg, M0.inverse()), w = b[2] - b[0]; return { x: face === 'right' ? b[2] - w * 0.25 : b[0] + w * 0.25, y: b[1] + 6 }; };
  const bow = () => {
    const o = cur(); if (!o) return calm();
    const svg = $('#view > svg.world'), M0 = svg && svg.getScreenCTM(), lb = M0 ? slLeadBox(svg, M0.inverse()) : null, face = (lb ? (lb[0] + lb[2]) / 2 : rmSt(lead).x) < o.x ? 'right' : 'left';
    pose('bow'); leadPose('bow', face, 1000);
    setTimeout(() => {
      if (!pose('happy')) return calm();
      leadPose('happy', face, 2200);
      hearts(2); const h = leadHead(face); if (h) slHearts(h.x, h.y, 2);
      setTimeout(() => { pose(); calm(); }, 2200);
    }, 900);
  };
  // the guest stands beside my leader (slSpot), facing it: my leader turns to it where it stands (no walk needed, V233.md 4.1)
  setTimeout(bow, 200);
}
// the guest card (like yvCard): Pet once (+1 Bond to my leader), OK
function slCard(id) {
  const o = SLV.drawn.find((x) => x.g.id === id); if (!o) return null;
  const { g, d } = o, name = slName(g.f), petted = !!g.pet;
  SFX.boop(700);
  const p = openModal(esc(tt('hp.g_card', '{dog} is sleeping over', { dog: d.name })), `<div class="visitcard yv-card sl-card"><span class="vzdog">${dogSVG(d, { pose: 'sit', outfit: d.outfit })}</span><div><p><b>${esc(d.name)}</b> · ${esc(tbreed(d.key))}</p><p>${esc(tt('hp.g_body', "{dog} came from {name}'s yard and is staying until tomorrow.", { dog: d.name, name }))}</p></div></div>`,
    { cls: 'yv-pop hp-gcard', foot: `<button class="btn" type="button" id="slOk">${esc(tt('cards.ok', 'OK'))}</button><button class="btn yes big" type="button" id="slPet"${petted ? ' aria-disabled="true"' : ''}>${esc(petted ? tt('hp.g_petted', 'Petted today') : tt('hp.g_pet', 'Pet'))}</button>` });
  $('#slOk', p).onclick = () => { SFX.click(); closeModal(); };
  $('#slPet', p).onclick = () => slPet(id);
  return p;
}
function slPet(id) {
  const o = SLV.drawn.find((x) => x.g.id === id), g = o ? o.g : ((S.hp && S.hp.gu) || []).find((x) => x && x.id === id); if (!g) return 0;
  if (g.pet) { SFX.click(); return 0; }
  g.pet = 1; const n = addBond(1, { raw: true }); markDirty(); SFX.boop(820); updateHUD();
  if (!modal.hidden && modal.querySelector('.hp-gcard')) closeModal();
  const d = o ? o.d : slGuestDog(g);
  if (o) { slGuestPose(o, 'happy'); slTagRedraw(o); slTagVis(); slHearts(o.x, o.box[1] - 10, motionOff() ? 1 : 2); } // petted: it rests happy, its tag over that head
  toast(tt('hp.g_pet_ok', '{dog} and {guest} play together. +{n} Bond.', { dog: NAME(), guest: d ? d.name : '', n }), 'good');
  return n;
}

/* ---------------- my side: home by morning (V233.md 4.2) ---------------- */
// each sleepover from before today that is not home yet: a diary page, +2 Bond for that dog, one toast for all, the stinger
function slHome() {
  if (!S || !S.hp || !Array.isArray(S.hp.sl) || ['title', 'adopt'].includes(cur.mode)) return 0;
  const today = slToday(), back = S.hp.sl.filter((r) => r && r.day < today && !r.home); if (!back.length) return 0;
  let bond = 0;
  back.forEach((r) => {
    r.home = 1; r.ht = Date.now(); SLV.came.push(r);
    slPage(r);
    const d = dogById(r.my); if (d) bond += withDog(d, () => addBond(2, { raw: true })); // none if it is no longer mine
  });
  markDirty();
  const r0 = back[back.length - 1], d0 = dogById(r0.my);
  toast(tt('hp.home_toast', '{dog} is home from the sleepover! +{n} Bond. A new page in the diary.', { dog: d0 ? d0.name : r0.n, n: bond }), 'gold');
  try { if (window.PawAudio && typeof PawAudio.stinger === 'function') PawAudio.stinger('discover'); } catch (e) { /* audio off */ }
  if (hpOn()) hpStick(); else if (typeof ddStickers === 'function') try { ddStickers(); } catch (e) { /* the book is not ready */ } // the first sleepover's sticker (the page may have just come in)
  return back.length;
}
// the page: a normal diary page placed by its Japan day (j), trimmed to DD_DIARY_MAX
function slPage(r) {
  if (!S.dd || !Array.isArray(S.dd.diary)) return null;
  const p = { g: typeof day === 'function' ? day() : 1, j: r.day, d: r.day, id: r.my, n: r.n, k: r.k, w: [], p: [], f: [], t: [], x: '', wi: '', fr: [], sl: Object.assign({}, r) };
  delete p.sl.home; delete p.sl.ht;
  const L = S.dd.diary, i = L.findIndex((x) => x && (x.j || '') > r.day);
  if (i < 0) L.push(p); else L.splice(i, 0, p);
  if (L.length > DD_DIARY_MAX) L.splice(0, L.length - DD_DIARY_MAX);
  markDirty(); return p;
}
// generic (no name, house or pal) when the friend is no longer on my list (removed or blocked) or the recipe has no friend or house
function slGeneric(sl) {
  if (!sl || !Array.isArray(sl.f) || !Number.isInteger(sl.h) || sl.h < 0 || !FR_HOUSES[sl.h]) return true;
  return !((S.fr && S.fr.cache && S.fr.cache.friends) || []).some((f) => f && f.fid === sl.fid);
}
function slPal(sl) { if (!sl || !sl.ld) return null; try { return dcDog({ id: 'hpsl:' + sl.fid + ':' + sl.day, name: Array.isArray(sl.f) ? sl.f : [0, 0], dogs: [sl.ld] }, 0); } catch (e) { return null; } }
const slDecor = (sl) => (sl && Number.isInteger(sl.de) && sl.de >= 0 && FR_DECOR[sl.de] && frDecorLive(FR_DECOR[sl.de]) && HM_DECOR[FR_DECOR[sl.de]] ? FR_DECOR[sl.de] : '');
// the page's lines (48_dogdays.js ddPageLines asks for a page with sl): the opener, the night, the season, home by breakfast, the closer
function slLines(p) {
  const sl = p.sl, v = ddVoice(p.k), r = seeded(hashId('dd|' + p.j + '|' + p.id + '|sl')), L = [ddOpener(v, Math.floor(r() * 2) % 2)];
  if (slGeneric(sl)) L.push(tt('hp.d_generic', "I went to a sleepover at a friend's yard. We played until the stars came out."));
  else {
    const name = slName(sl.f), pal = slPal(sl), de = slDecor(sl);
    L.push(tt('hp.d_l1', "I slept over at {name}'s yard. Their {house} was very cosy.", { name, house: shNameAny(FR_HOUSES[sl.h]) }));
    L.push(de && pal ? tt('hp.d_l2', '{pal} showed me the {decor}. We sniffed it together.', { pal: pal.name, decor: homeName(de) }) : tt('hp.d_l2b', '{pal} and I played until the stars came out.', { pal: pal ? pal.name : name }));
    const s = SEASONS.includes(sl.s) ? sl.s : 'spring';
    L.push(s === 'summer' ? tt('hp.d_s_summer', 'We counted fireflies.') : s === 'autumn' ? tt('hp.d_s_autumn', 'We rolled in the leaves.') : s === 'winter' ? tt('hp.d_s_winter', 'We kept warm nose to nose.') : tt('hp.d_s_spring', 'The night smelled of blossom.'));
  }
  L.push(tt('hp.d_back', 'Home by breakfast, of course.'));
  L.push(ddCloser(v, Math.floor(r() * 2) % 2));
  return L;
}
/* ---------------- the picture (drawn from the recipe at display time; nothing stored, no friend name, no text) ---------------- */
// the yard without dogs, in scene units 0 0 1000 600: their season at dusk, their house, the decoration, the moon and three stars. Generic: the
// default yard and house (index 1). 58_share.js draws it as the share picture's yard (opts.yard) with the dogs on top
// review fixes: night without the sun and its clouds (slPicSky); the moon right of the diary's "Sleepover!" stamp; the decoration moved into
// the part of the yard every crop shows (SL_PIC_X: the diary and both share sizes, 58_share.js shPalLay), on the ground beside their house
const SL_PIC_X = [370, 870];
function slDecorAt(at) {
  const [x0, x1] = SL_PIC_X, w = Math.min(at[2], x1 - x0), ground = at[1] + at[3] > 470;
  return [ground ? FR_HOUSE_AT[0] + FR_HOUSE_AT[2] + 2 - w : clamp(at[0], x0, x1 - w), at[1], w, at[3] * (w / at[2]), ground]; // on the ground: in front of the house's right side, clear of the pair
}
function slPicInner(sl) {
  const gen = slGeneric(sl), env = { time: 'dusk', weather: 'sunny', season: !gen && SEASONS.includes(sl.s) ? sl.s : seasonNow() };
  let s = '';
  try { s += slPicSky(sceneArt('yard', env, { patch: 'empty' }), env.season); } catch (e) { s += '<rect width="1000" height="600" fill="#CFE8B8"/>'; }
  const de = gen ? '' : slDecor(sl); let deS = '', A = null;
  if (de) try { A = slDecorAt(HM_DECOR[de].at); deS = place(frDecorArt(de), A[0], A[1], A[2], A[3]); } catch (e) { deS = ''; } // no decoration art
  if (deS && !A[4]) s += deS; // hanging or at the back: behind the house
  try { s += place(art('house', FR_HOUSES[gen ? 1 : sl.h]), ...FR_HOUSE_AT); } catch (e) { /* no house art */ }
  if (deS && A[4]) s += deS; // on the ground: in front of it
  s += `<g class="sl-sky">${place(slMoon(), 572, 50, 88, 88)}${doodle('spark', 700, 74, 1.5)}${doodle('spark', 770, 156, 1.1)}${doodle('spark', 486, 146, 1.2)}</g>`;
  s = slPicTidy(s);
  return s.replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, '').replace(/\s(?:on[a-z]+|tabindex|role|aria-label)="[^"]*"/gi, '').replace(/\s(?:xlink:)?href="(?!#|data:)[^"]*"/g, '');
}
// the yard's dusk sky without its setting sun (its glow, face and rays), its two clouds and its birds: the picture is a night (world A's yard
// sky: low sun 770, 268; clouds 520, 80 and 760, 140; birds 640, 70 and 668, 86, and the autumn flock by 720, 92). The sky comes first in the art, before anything below y 380;
// only those small sky pieces wholly inside one of these circles go. Measured once per season (getBBox, off screen)
const SL_SKY_CUT = [[770, 268, 112], [520, 80, 54], [760, 140, 40], [640, 70, 20], [668, 86, 18], [720, 92, 44]], SL_SKY_MEMO = new Map();
function slPicSky(s, season) {
  const key = season + '|' + s.length; if (SL_SKY_MEMO.has(key)) return SL_SKY_MEMO.get(key);
  let out = s, host = null;
  try {
    host = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); host.setAttribute('viewBox', '0 0 1000 600'); host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-3000px;top:0;width:1000px;height:600px;visibility:hidden;pointer-events:none'; host.innerHTML = s; document.body.appendChild(host);
    const root = [...host.querySelectorAll('svg')].find((x) => x.querySelector(':scope > defs')) || null;
    if (root) {
      for (const el of [...root.children]) {
        if (/^(defs|style|title)$/i.test(el.tagName)) continue;
        let b = null; try { b = el.getBBox(); } catch (e) { b = null; } if (!b || (!b.width && !b.height)) continue;
        if (b.width >= 900) continue; // the sky's own colour and its streaks
        if (b.y + b.height > 381) break; // the yard itself: the sky is done
        if (!el.hasAttribute('transform') && SL_SKY_CUT.some(([x, y, r]) => [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].every(([px, py]) => Math.hypot(px - x, py - y) <= r))) el.remove();
      }
      out = host.innerHTML;
    }
  } catch (e) { out = s; }
  if (host) host.remove();
  SL_SKY_MEMO.set(key, out); if (SL_SKY_MEMO.size > 8) SL_SKY_MEMO.delete(SL_SKY_MEMO.keys().next().value);
  return out;
}
// the yard scene's game parts are not in a picture: a tappable spot (data-hot: the veggie patch's "garden" tag and the pink dashed outline the game
// shows on hover, which a share file or the diary would draw as a box) and any hover outline; the yard under them stays as it is
function slPicTidy(s) {
  if (!/data-hot|pa-wa-h/.test(s)) return s;
  try {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = s;
    g.querySelectorAll('[data-hot], .pa-wa-hl, .pa-wa-hit').forEach((el) => el.remove());
    return g.innerHTML;
  } catch (e) { return s.replace(/<path class="pa-wa-h[^"]*"[^>]*\/?>(<\/path>)?/g, ''); }
}
// the diary's picture: the yard above, their leader sitting and my dog happy, face to face 16 units apart, both whole (58_share.js shPair, as the
// share picture). Generic: my dog alone
const SL_PIC = { vb: [150, 40, 760, 520], me: [372, 300, 340, 284] };
const slPicEx = (d, face, pose) => ({ pose, outfit: d.outfit ? (dogById(d.id) ? outfitOf(d) : d.outfit) : undefined, facing: face, anim: false });
function slPicDog(d, ex, b) {
  if (!d) return '';
  try { return place(dogSVG(d, ex).replace(/\s(?:role|aria-label)="[^"]*"/g, ''), f1(b.x), f1(b.y), f1(b.w), f1(b.h)); } catch (e) { return ''; }
}
function slPicSVG(sl) {
  if (!sl) return '';
  const gen = slGeneric(sl), pal = gen ? null : slPal(sl);
  let me = dogById(sl.my);
  if (!me && sl.me) { try { me = dcDog({ id: 'hpme:' + sl.day, name: [0, 0], dogs: [sl.me] }, 0); } catch (e) { me = null; } } // no longer mine: its card look
  let dogs = '';
  if (pal && me) { const pe = slPicEx(pal, 'right', 'sit'), me2 = slPicEx(me, 'left', 'happy'), x0 = SL_PIC.vb[0], P = shPair(SH_PAL_R - x0 + 16, pal, pe, me, me2, (x0 + SH_PAL_R) / 2 + 8, -30); dogs = slPicDog(pal, pe, P.pal) + slPicDog(me, me2, P.me); } // as the share picture: the pair left of their house (58_share.js shPalLay)
  else if (me) { const [x, y, w, h] = SL_PIC.me; dogs = slPicDog(me, slPicEx(me, 'right', 'happy'), { x, y, w, h }); }
  return `<svg class="sl-picsvg" viewBox="${SL_PIC.vb.join(' ')}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(tt('hp.d_title', 'Sleepover!'))}"><rect x="0" y="0" width="1000" height="600" fill="#D3E9F6"/>${slPicInner(sl)}${dogs}</svg>`;
}
// the diary page's picture block and its Share this moment (48_dogdays.js ddDiaryHTML)
function slPageHTML(p) {
  if (!p || !p.sl) return '';
  const can = !!dogById(p.sl.my) && typeof shareDog === 'function';
  return `<div class="sl-pic"><b class="sl-ptitle">${esc(tt('hp.d_title', 'Sleepover!'))}</b>${slPicSVG(p.sl)}</div>${can ? `<div class="sh-mrow sl-mrow"><button class="btn sh-moment" type="button" data-slshare="${esc(p.sl.day)}|${esc(p.sl.my)}"><span class="sh-ic">${typeof shIcon === 'function' ? shIcon() : ''}</span>${esc(tt('sh.moment', 'Share this moment'))}</button></div>` : ''}`;
}
const slShareOpts = (sl) => ({ id: sl.my, from: 'sleep', pose: 'happy', wet: false, yard: slPicInner(sl), pal: slGeneric(sl) ? null : slPal(sl), back: () => openJournal('diary') });
function slShare(sl) {
  if (!sl || typeof shareDog !== 'function' || !dogById(sl.my)) return null;
  return shareDog(slShareOpts(sl));
}
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest ? e.target.closest('[data-slshare]') : null; if (!b || !S || !S.dd) return;
  e.stopPropagation(); const [d, id] = b.dataset.slshare.split('|');
  const p = S.dd.diary.find((x) => x && x.sl && x.sl.day === d && x.sl.my === id); if (!p) return;
  if (!modal.hidden) closeModal();
  setTimeout(() => slShare(p.sl), 60);
});
// While you were out (53_welcome.js wbHTML): one line under the visitors: a sleepover that came home during the absence, else a guest who came
function slWbHTML(pend, vis) {
  if (!S || !S.hp || (vis && vis.length >= 3 && isPhone())) return ''; // only when it fits
  const lo = ((pend && pend.at) || Date.now()) - (((pend && pend.h) || 4) + 1) * 3600e3, friend = (pair, fid) => (frFriend(fid) ? slName(pair) : tt('fr.a_friend', 'A friend'));
  const r = S.hp.sl.slice().reverse().find((x) => x && x.home && +x.ht > lo);
  let line = '';
  if (r) { const d = dogById(r.my); line = tt('hp.wb_sleep', "{dog} went to a sleepover at {name}'s yard and came home happy.", { dog: d ? d.name : r.n, name: friend(r.f, r.fid) }); }
  else { const g = slGuests().find((x) => +x.t > lo), d = g && slGuestDog(g); if (g && d) line = tt('hp.wb_guest', "{guest} from {name}'s yard came for a sleepover.", { guest: d.name, name: friend(g.f, g.fid) }); }
  return line ? `<div class="wb-vis wb-sl"><p>${esc(line)}</p></div>` : '';
}

/* ---------------- wiring ---------------- */
function slTick() {
  if (!S || !S.hp) return;
  SLV.rc.clear(); // a new outfit: the reach is measured again
  if (slHome() && slHere()) slDraw();
  if (slHere() && SLV.drawn.some((o) => o.g.day !== slToday())) { hpDay(); slDraw(); } // a new Japan day: the guests are gone
}
on('game:ready', () => { setTimeout(() => { try { slHome(); } catch (e) { console.warn('sl home', e); } }, 0); clearInterval(SLV.tick); SLV.tick = setInterval(() => { try { slTick(); } catch (e) { console.warn('sl tick', e); } }, 4000); clearInterval(SLV.gt); SLV.gt = setInterval(() => { try { slGuard(); } catch (e) { /* the yard is changing */ } }, 1000); });
on('yard:enter', () => { if (!S || !S.hp) return; try { slHome(); slDraw(); } catch (e) { console.warn('sl draw', e); } });
try { document.fonts.ready.then(() => { if (SLV.drawn.length && slHere()) slDraw(); }); } catch (e) { /* no font loading API */ } // the tags are measured again with the language's own font
// test hook: window.__paw.hp.sl
function slExpose() {
  if (!window.__paw || !window.__paw.hp || window.__paw.hp.sl) return;
  window.__paw.hp.sl = {
    why: (id) => slWhy(dogById(id)), sent: () => slSentToday(), open: (fid) => slTap(fid), send: (fid, id) => slSend(fid, dogById(id), null), busy: () => SLV.busy,
    recipes: () => JSON.parse(JSON.stringify(S.hp.sl)), guests: () => JSON.parse(JSON.stringify(S.hp.gu)), home: () => slHome(), draw: () => slDraw().length,
    look: () => { slLookSync(); const b = $('#slLook'); return b && !b.hidden ? b.getAttribute('aria-label') : ''; },
    drawn: () => SLV.drawn.map((o) => ({ id: o.g.id, x: o.x, y: o.y, face: o.face, k: o.k, up: o.up, box: o.box.slice(), tag: o.tag.slice(), tagNow: slTagNow(o).slice(), shown: !!o.shown, hush: !!o.hush, pose: o.pose, name: o.d.name, tier: o.tier, notag: o.ty === false })),
    vis: () => { slTagVis(); return SLV.drawn.map((o) => !!o.shown); }, fs: () => SLV.fs,
    pan: (cx) => { if (!isPhone()) return false; cancelAnimationFrame(camRaf); clearTimeout(phPanT); phPeekOn = false; camCx = cx == null ? phCamHome : cx; camApply(camCx); return true; }, // the phone camera at world x cx (null: home)
    clear: (id, x, y, k) => { const d = dogById(id); return d ? slClear(d, x, y, k == null ? rmKd(d, y) : k) : null; },
    card: (id) => !!slCard(id), pet: (id) => slPet(id), lines: (p) => slLines(p), pic: (sl) => slPicSVG(sl), inner: (sl) => slPicInner(sl), generic: (sl) => slGeneric(sl),
    share: (sl) => !!slShare(sl), shareSvg: (sl, size) => shSVG(Object.assign(slShareOpts(sl), { size: size || 'feed' })), pal: (sl) => { const d = slPal(sl); return d ? { key: d.key, name: d.name } : null; }, wb: (pend) => slWbHTML(pend || { at: Date.now(), h: 4 }, []), spots: () => HP_SPOTS.map((s) => s.slice()), came: () => SLV.came.length,
    // part 4 (the keep-out): my leader's reach (every pose, both ways); my leader drawn in a pose and the guests in theirs, as drawn now (world boxes)
    reach: () => { const svg = $('#view > svg.world'), M = svg.getScreenCTM().inverse(); return slLeadReach(svg, M).map(Math.round); },
    leadPose: (pose, face) => { const svg = $('#view > svg.world'); try { tempPose = pose; tempUntil = performance.now() + 60000; renderDog(pose, face, true); } catch (e) { return null; } const M = svg.getScreenCTM().inverse(), el = $('#dogArt') || rmEl(D()), b = el && rmWorldBox(svg, M, el); return b ? [b[0], b[1], b[0] + b[2], b[1] + b[3]].map(Math.round) : null; },
    leadFree: () => { try { tempUntil = 0; } catch (e) { /* none */ } return true; },
    guestPose: (id, pose) => { const o = SLV.drawn.find((x) => x.g.id === id); if (!o) return null; slGuestPose(o, pose); const svg = $('#view > svg.world'), M = svg.getScreenCTM().inverse(), q = (c) => { const el = $(c === '.sl-tag' ? `#hpTags [data-slt="${id}"] .sl-tag` : `#hpGuests [data-slg="${id}"] ${c}`), b = el && rmWorldBox(svg, M, el); return b ? [b[0], b[1], b[0] + b[2], b[1] + b[3]].map(Math.round) : null; }; return { dog: q('.sl-gart'), tag: q('.sl-tag') }; },
    keep: () => [...document.querySelectorAll('#hpGuests .sl-keep')].map((r) => ['x', 'y', 'width', 'height'].map((n) => Math.round(+r.getAttribute(n)))),
    geo: () => { const svg = $('#view > svg.world'), M = svg.getScreenCTM().inverse(); return { ob: slObstacles(svg, M).map((o) => [o.map(Math.round), o.keep ? 'keep' : '', o.dog ? 'dog' : '', o.big ? 'big' : '', o.hard ? 'hard' : ''].join(' ')), lead: slLeadBox(svg, M).map(Math.round), view: slView(svg, M).map(Math.round), vb: svg.getAttribute('viewBox'), zone: rmZoneOf(S.place), no: (RM.no || []).map((b) => b.map((v) => (typeof v === 'number' ? Math.round(v) : v)).join(' ')) }; }
  };
}
on('game:ready', () => setTimeout(slExpose, 0)); setTimeout(slExpose, 0);
