/* ======================= v2.7 HOME lane (tag ho): house and yard decorating, placement mode, beds for every dog, furniture the dogs use. See V27.md sections 1 and 5 =======================
   Owned by the HOME lane (with css/31_home.css). The names napSpot, hoBedFor, hoPackSpot and hoFree are called by PACK CARE and SHELTER: keep their signatures.
   Items: every HM_DECOR entry (yard or house) and every bed name. A decoration is out when S.decor[n].out, a bed when S.bedAt[n] exists. Position: S.decor[n].at
   (or the catalogue spot HM_DECOR[n].at), S.bedAt[n]. Size and room always come from HM_DECOR (beds are 260 x 160, house only). Nothing is drawn differently
   until the player buys, moves or puts something out: an old save draws the same yard decorations and the one bed where they always stood. */

// zones a placed item must stay in, world units of the 1000 x 600 scene. floor: the item's bottom edge y within [y0, y1] and x within [x0, x1 - w].
// wall: the whole box inside [x0, y0, x1, y1]. The desktop crop hides the scene above y 147, so the wall bands start at y 150. The house floor starts at the
// sofa's front (y 424), so nothing seems to stand on the sofa. The yard floor starts on the grass in front of the fence (y 380). V27.md section 10.
const HO_ZONES = {
  yard: { floor: { x0: 0, x1: 1000, y0: 380, y1: 596 }, wall: { x0: 0, x1: 1000, y0: 150, y1: 420 } },
  house: { floor: { x0: 0, x1: 1000, y0: 424, y1: 596 }, wall: { x0: 16, x1: 864, y0: 150, y1: 384 } }
};
const HO_BED_WH = [260, 160]; // every bed in the house is drawn 260 x 160 (BED_BOX w, h), sleep area ~(130, 95) of the bed's own viewBox
// where a dog without a bed of its own naps in the house: [feet x, feet y, facing, scale] on the big pink rug, clear of #dogHit at rest and the bowl
const HO_RUG_NAPS = [[310, 582, 'right', 0.6], [560, 586, 'left', 0.6], [440, 594, 'right', 0.6]];
// the v2.1 and v2.6 yard decorations have no zone in HM_DECOR: these hang on the fence or a wire, the rest stand on the grass
const HO_OLD_ZONE = { 'Family Photo Frame': 'wall', 'Paper Bat Bunting': 'wall', 'Ghost Garland': 'wall' };
// boxes a free spot keeps clear of (x, y, w, h): the dog's tap box at rest, the bowl, and per room the mailbox, the missions clipboard, the dog house, the place buttons
// a phone shows the yard at world x 140-534, and 518-912 after the look-right arrow (Winter Market phone review): a new thing never lands outside
const HO_PH_SEEN = [140, 912];
const HO_DOG_REST = [328, 335, 204, 180], HO_STATUS = [0, 147, 262, 42]; // the place and time chip (top left) covers the wall under it
const HO_KEEP = {
  yard: [[210, 470, 80, 80], [286, 288, 90, 120], [208, 318, 50, 64], [640, 340, 204, 186], [850, 525, 150, 50], [179, 258, 66, 88], [140, 288, 60, 118], [10, 430, 205, 160]], // v2.16.1: + the mailbox by the front door (07b_mailbox.js MB_BOX_BACK); v2.33 fix: + the front door and its step (overlap review S3); v2.34: + the veggie patch (the scene's data-hot garden box, kept also when a thing is bought away from the yard)
  house: [[210, 470, 80, 80], [850, 525, 150, 50]]
};
// a few short lines a dog says on a piece of furniture (by prop and spot)
const HO_LINES = {
  playtower: { top: ['Top step. Mine.', 'I can see the whole house from here.', 'King of the tower.'], cubby: ['Cubby time. Do not disturb.', 'This hole is my office.'] },
  tunnelsofa: { tunnel: ['Tunnel! Tunnel! Tunnel!', 'You cannot see me. I am in the tunnel.'], seat: ['The good cushion. Finally.', 'Sofa. Mine. Thank you.'] },
  ballpit: { a: ['So many balls.', 'I live here now.'], b: ['Ball bath!', 'Do not tell anyone where I am.'] },
  sofaramp: { top: ['Up the ramp. No jumping needed.', 'Nice and easy. Like a lift.'] },
  windowseat: { seat: ['Postman watch. On duty.', 'A bird! Two birds!', 'Nothing out there. Still watching.'] }
};
const HO = { pl: null, uses: {}, fav: {}, want: null, pending: null, sRef: null, syncFor: null, lit: null, rugDay: '', watch: 0, acts: [], plus: null };
on('act', (a) => { if (a && ['buy', 'decorate', 'furniture'].includes(a.kind)) { HO.acts.push(a); if (HO.acts.length > 40) HO.acts.shift(); } }); // the test hook reads them

/* ---------------- items: kind, room, size, position ---------------- */
const hoIsBed = (n) => !HM_DECOR[n] && BEDS.some((b) => b.n === n);
// the player-facing name of a bed or a decoration (the English name stays the key everywhere else, V214.md 4.3)
const hoName = (n) => tdata((hoIsBed(n) ? 'beds.' : 'hm_decor.') + tid(n) + '.n', n);
function hoRoomOf(name) { if (hoIsBed(name)) return 'house'; const D = HM_DECOR[name]; return (D && D.room) || 'yard'; }
const hoKind = (n) => (hoIsBed(n) ? 'bed' : (HM_DECOR[n] && HM_DECOR[n].kind) || 'decor');
const hoZoneOf = (n) => (hoIsBed(n) ? 'floor' : (HM_DECOR[n] && HM_DECOR[n].zone) || HO_OLD_ZONE[n] || 'floor');
const hoLayer = (n) => (hoZoneOf(n) === 'wall' ? 0 : HM_DECOR[n] && HM_DECOR[n].flat ? 1 : 2);
function hoSize(n) { if (hoIsBed(n)) return HO_BED_WH.slice(); const a = HM_DECOR[n].at; return [a[2], a[3]]; }
function hoHome(n) { return hoIsBed(n) ? [BED_BOX[0], BED_BOX[1]] : HM_DECOR[n].at.slice(0, 2); } // the catalogue spot
function hoPos(n) {
  if (HO.pl && HO.pl.pos[n]) return HO.pl.pos[n];
  if (hoIsBed(n)) return (S.bedAt && S.bedAt[n]) || hoHome(n);
  const r = S.decor && S.decor[n]; return r && Array.isArray(r.at) && r.at.length === 2 && isFinite(r.at[0]) && isFinite(r.at[1]) ? r.at : hoHome(n);
}
const hoBox = (n) => hoPos(n).concat(hoSize(n));
/* v2.34 Nice City, the crowded yard (owner, 2 Dec 2026: "Shrink all to 90%"). 42 yard decorations do not fit the yard at full size with each 60% in
   sight (overlap review S3, suite yard_spacing). When the yard is crowded EVERY yard decoration is drawn at HO_CROWD_S, old and new alike; a normal yard
   is drawn as always. Crowded: the catalogue boxes (w x h, world units²) of the decorations out add up to more than HO_CROWD_AREA, a little more
   than the 36 yard decorations before Nice City fill (309,130: the old "everything out" yard stays full size, as it passed). All 42 come to 359,770;
   any 40 to at least 333,730, any 39 321,730 to 349,370, any 38 309,730 to 345,270, any 37 297,730 to 340,470: 39 or more out is always crowded,
   38 nearly always, 37 by what is out. Measured (picker in the suite's order, the same at every screen size; least seen of everything out):
   full size: the old 36 0.634, + Neon Palm Sign 0.634 (317,698), + Flamingo Pair 0.634, + Flamingos, Boombox and Coconut Bowl 0.634 (327,202), but
   + the Sunset Deckchair 0.513 (321,130), + the Felt Palm Tree 0.476 (321,130), and old 36 less the Hammock + the Deckchair 0.544 (308,026):
   the deckchair and the palm do not fit a nearly full yard at full size, so the line is not the owner's first "about 330k" (at 330k all 42 put out
   one by one end at 0.569: the deckchair goes out at full size before the yard turns crowded). At 90% with this line: all 42 0.633, + Deckchair
   0.666, + Palm 0.635, + both 0.662. No gap between on and off (that needs a saved flag, and a friend's copy could not know it): the size is a pure
   function of what is out, so one thing out or away changes it once, cleanly. A friend's copy holds at most 40 of them (the Worker's FR_DECOR_N):
   40 is crowded either way, and fewer is the same list, so the friend sees the size the owner sees. Saved spots (S.decor[n].at) stay the full-size
   box's top-left: a thing shrinks about the middle of its foot (bottom centre), a hung thing about its hanging point (top centre). */
const HO_CROWD_AREA = 310000, HO_CROWD_S = 0.9;
const hoArea = (n) => { const D = HM_DECOR[n]; return D && (D.room || 'yard') === 'yard' ? D.at[2] * D.at[3] : 0; };
// the scale of a yard with these decorations out (names; a friend's copy passes its own list)
const hoCrowdS = (names) => (names.reduce((a, n) => a + hoArea(n), 0) > HO_CROWD_AREA ? HO_CROWD_S : 1);
// the owner's yard now; HO.plus: a thing about to go out (hoFreeSpot places it at the size it will have once it is out)
function hoYardS() {
  if (!S || !S.decor || typeof S.decor !== 'object') return 1; let a = 0;
  for (const n in S.decor) { const r = S.decor[n]; if ((r && r.out) || n === HO.plus) a += hoArea(n); }
  return a > HO_CROWD_AREA ? HO_CROWD_S : 1;
}
const hoScale = (n) => (hoIsBed(n) || !HM_DECOR[n] || hoRoomOf(n) !== 'yard' ? 1 : hoYardS());
// the drawn box of n with its full-size top-left at x, y, at scale s (default: the owner's yard now)
function hoDrawAt(n, x, y, s) {
  const [w, h] = hoSize(n); if (s == null) s = hoScale(n); if (s === 1) return [x, y, w, h];
  return [x + (w * (1 - s)) / 2, hoZoneOf(n) === 'wall' ? y : y + h * (1 - s), w * s, h * s];
}
// the part of an item's box that is really drawn, for keeping things apart: a bed's art fills only the lower part of its 260 x 160 box
const HO_BED_TOP = { 'Royal Canopy Bed': 0, 'Hammock Cot': 24, 'Cloud Bed': 40 };
function hoFoot(n) { const b = hoBox(n); if (!hoIsBed(n)) return hoDrawAt(n, b[0], b[1]); const t = HO_BED_TOP[n] ?? 64; return [b[0], b[1] + t, b[2], b[3] - t]; }
function hoIsOut(n) { return hoIsBed(n) ? !!(S.bedAt && S.bedAt[n] && S.beds.includes(n)) : hmDecorOut(n); }
function hoOwned(room) { // decorations and furniture owned in this room, catalogue order
  hmDecorFields(); return Object.keys(HM_DECOR).filter((n) => S.decor[n] && hoRoomOf(n) === room);
}
function hoOutIn(room) { const a = hoOwned(room).filter(hmDecorOut); if (room === 'house') a.push(...S.beds.filter((n) => S.bedAt && S.bedAt[n])); return a; }
const hoFurnOut = () => (S && S.place === 'house' ? hoOwned('house').filter((n) => hmDecorOut(n) && hoKind(n) === 'furniture') : []);
// drawing order: wall items, then flat items, then everything standing on the floor by its bottom edge (stable)
function hoOrder(names) { return names.map((n, i) => ({ n, i, l: hoLayer(n), b: hoBox(n)[1] + hoBox(n)[3] })).sort((a, b) => a.l - b.l || (a.l === 2 ? a.b - b.b : 0) || a.i - b.i).map((o) => o.n); }
const ho2 = (v) => Math.round(v / 2) * 2;
// clamp a top-left to the item's zone (the same rule for a drag, a tap, a key and __paw.ho.move), rounded to 2 world units
function hoClamp(n, x, y) {
  const room = hoRoomOf(n), z = HO_ZONES[room][hoZoneOf(n)], [w, h] = hoSize(n);
  x = clamp(ho2(x), z.x0, Math.max(z.x0, z.x1 - w));
  y = hoZoneOf(n) === 'wall' ? clamp(ho2(y), z.y0, Math.max(z.y0, z.y1 - h)) : clamp(ho2(y) + h, z.y0, z.y1) - h;
  return [x, y];
}
const hoHit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
// boxes a new spot keeps clear of: the fixed ones, the nursery basket, the scene hotspots on show, every other item out in the room.
// hard (v2.34): only what a thing may never stand on, even in a full yard (the door, mailbox, bowl, dog house, buttons, chip, the scene's hot spots
// such as the veggie patch, the nursery basket, festival props); the dog at rest, the pack's spots and the visitor's spot stay soft
function hoKeepBoxes(room, skip, noItems, hard) {
  const mbOff = hard && room === 'yard' && typeof mbBox === 'function' ? (mbBox() === MB_BOX ? MB_BOX_BACK : MB_BOX).join() : ''; // (the mailbox not drawn in this yard)
  const out = (hard ? [] : [HO_DOG_REST]).concat([HO_STATUS], (HO_KEEP[room] || []).filter((b) => b.join() !== mbOff));
  // where the pack dogs stand (13_more_dogs.js PACK_SPOTS): a tall thing behind a standing dog would look like the dog stands on it
  // and the phone spots (PACK_SPOTS_PH, UI/UX): one save is played on both, so a spot keeps clear of both sets
  const sets = [typeof PACK_SPOTS === 'object' && PACK_SPOTS[room], typeof PACK_SPOTS_PH === 'object' && PACK_SPOTS_PH[room]].filter(Boolean);
  if (S.dogs.length > 1 && !hard) sets.forEach((ps) => ps.slice(0, Math.min(3, S.dogs.length - 1)).forEach(([fx, fy, , sc]) => { const w = DW * sc, h = DH * sc; out.push([fx - w / 2 + 20 * sc, fy - h * 205 / 220 + 30 * sc, w - 40 * sc, h - 30 * sc]); }));
  if (room === 'yard' && Array.isArray(S.litters) && S.litters.length && typeof NURSERY_AT !== 'undefined') out.push(NURSERY_AT.art);
  const svg = cur.mode === 'yard' && S.place === room && $('svg.world', view);
  if (svg) svg.querySelectorAll('#sceneG [data-hot]').forEach((el) => { const r = el.getBoundingClientRect(); if (!r.width) return; const a = toWorld(svg, r.left, r.top), b = toWorld(svg, r.right, r.bottom); out.push([a.x, a.y, b.x - a.x, b.y - a.y]); });
  if (room === 'yard' && hoYvKeep() && !hard) out.push(HO_YV_KEEP);
  if (!noItems && !hard) hoOutIn(room).forEach((m) => { if (m !== skip) out.push(hoFoot(m)); });
  if (typeof fsKeepOut === 'function') { try { (fsKeepOut(room) || []).forEach((b) => { if (Array.isArray(b) && b.length === 4) out.push(b); }); } catch (e) { /* festival boxes unavailable */ } } // v2.8: festival props up now (V28.md section 2)
  return out;
}
// v2.33 fix (overlap review S3, S4): the yard visitor's own spot (54_visitors.js YV_SPOT: the dog and its name chip under it, a big visitor) is kept
// free like the dog at rest, while yard visitors are on; a very full yard may still use it, and the visitor then finds another spot (yvPickSpot)
const HO_YV_KEEP = [484, 330, 132, 156]; // a big visitor at feet (550, 452) with its phone chip under it: left of the dog house, which a phone chip at YV_SPOT touches
const hoYvKeep = () => typeof yvOn === 'function' && yvOn();
// how much of each thing out must stay in sight (overlap review S3): its own box, less what is drawn over it (things in front of it, the dog house,
// the mailbox and the bowl, which the yard draws after every decoration). Nothing out is ever hidden completely.
const HO_SEEN = 0.6, HO_SEEN_PICK = 0.63, HO_FENCE_Y = 344; // the picker keeps a little margin over the rule (an art's ink differs a little drawn in the yard)
// what a thing's art really covers: the art may reach past its box (overflow is visible, and a wide art in a narrow box spills sideways), so a thing is
// kept in sight by its drawn ink, measured once per art in a hidden svg (1 unit = 1 px), as [x, y, w, h] fractions of the box
const HO_INK = {};
function hoInkFr(key, svgFn, w, h) {
  if (HO_INK[key]) return HO_INK[key];
  try {
    if (typeof document === 'undefined' || !document.body || (typeof restReady === 'function' && !restReady())) return [0, 0, 1, 1]; // (the split build's rest file holds some art: measure once it is here)
    let host = HO.inkHost; if (!host || !host.isConnected) { host = HO.inkHost = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); host.setAttribute('width', '1200'); host.setAttribute('height', '800'); host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:fixed;left:-4000px;top:0;visibility:hidden;pointer-events:none;overflow:visible'; document.body.appendChild(host); }
    host.innerHTML = `<g transform="translate(100 100)">${place(svgFn(), 0, 0, w, h)}</g>`;
    const o = host.getBoundingClientRect(), root = host.querySelector('g > svg'); let b = null;
    [...(root ? root.children : [])].forEach((c) => { if (c.tagName === 'defs' || c.tagName === 'title') return; const r = c.getBoundingClientRect(); if (!r.width && !r.height) return; b = b ? [Math.min(b[0], r.left), Math.min(b[1], r.top), Math.max(b[2], r.right), Math.max(b[3], r.bottom)] : [r.left, r.top, r.right, r.bottom]; });
    host.innerHTML = '';
    if (!b || !o.width) return [0, 0, 1, 1];
    const sx = o.width / 1200, sy = o.height / 800; // the page may be zoomed
    return (HO_INK[key] = [(b[0] - o.left) / sx / w - 100 / w, (b[1] - o.top) / sy / h - 100 / h, (b[2] - b[0]) / sx / w, (b[3] - b[1]) / sy / h]);
  } catch (e) { return [0, 0, 1, 1]; }
}
const hoInkAt = (b, f) => [b[0] + f[0] * b[2], b[1] + f[1] * b[3], f[2] * b[2], f[3] * b[3]];
// a thing's drawn box for keeping it in sight (a bed: its foot box, as before)
function hoInk(n, lb) {
  if (hoIsBed(n) || !HM_DECOR[n]) return lb;
  const k = hoKind(n), [w, h] = hoSize(n);
  return hoInkAt(lb, hoInkFr('d|' + n, () => (k === 'furniture' ? hoFurnArt(n) : hmDecorArt(n)), w, h));
}
// drawn after every yard decoration: the dog house (by its art), the mailbox, the bowl; on desktop the place buttons and chip sit over the scene's corners
function hoFrontFixed(room) {
  if (room !== 'yard') return [];
  const hs = S && S.house, hb = [620, 330, 240, 200], hse = hs && typeof art === 'function' ? hoInkAt(hb, hoInkFr('h|' + hs, () => art('house', hs), 240, 200)) : HO_KEEP.yard[3];
  const mb = typeof mbBox === 'function' ? mbBox() : null, mbe = mb && typeof mailboxArt === 'function' ? hoInkAt(mb, hoInkFr('mailbox', mailboxArt, mb[2], mb[3])) : HO_KEEP.yard[5];
  return [hse, mbe, HO_KEEP.yard[0], HO_KEEP.yard[4], HO_STATUS];
}
// the part of a box not covered by any of `occ` (0..1): exact, by cutting the box at every edge
function hoSeenFrac(b, occ) {
  const o = occ.filter((c) => hoHit(b, c)); if (!o.length) return 1;
  const cut = (i) => [...new Set([b[i], b[i] + b[i + 2]].concat(...o.map((c) => [c[i], c[i] + c[i + 2]])).map((v) => clamp(v, b[i], b[i] + b[i + 2])))].sort((p, q) => p - q);
  const xs = cut(0), ys = cut(1); let cov = 0;
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; if (o.some((c) => cx > c[0] && cx < c[0] + c[2] && cy > c[1] && cy < c[1] + c[3])) cov += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]); }
  return 1 - cov / Math.max(1, b[2] * b[3]);
}
// drawing order as hoOrder: [layer, bottom edge (standing things), catalogue index]; true when a is drawn after (in front of) b
function hoIdx(n) { const i = Object.keys(HM_DECOR).indexOf(n); return i >= 0 ? i : 1e4 + (S.beds || []).indexOf(n); }
const hoKeyOf = (n, b) => [hoLayer(n), hoLayer(n) === 2 ? b[1] + b[3] : 0, hoIdx(n)];
const hoAfter = (ka, kb) => ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2];
function hoFootAt(n, x, y) { const [w, h] = hoSize(n); if (!hoIsBed(n)) return hoDrawAt(n, x, y); const t = HO_BED_TOP[n] ?? 64; return [x, y + t, w, h - t]; }
// every thing out in a room (but `skip`) with its box, its drawing key, what covers it and how much of it is seen
function hoSeenAll(room, skip) {
  const L = hoOutIn(room).filter((m) => m !== skip).map((m) => { const lb = hoFoot(m); return { n: m, b: hoInk(m, lb), k: hoKeyOf(m, lb) }; }), F = hoFrontFixed(room);
  L.forEach((a) => { a.occ = L.filter((o) => o !== a && hoAfter(o.k, a.k) > 0).map((o) => o.b).concat(F); a.f = hoSeenFrac(a.b, a.occ); });
  return L;
}
// a top-left p for n among the others out (hoSeenAll): n's own seen part and the least seen part of a thing it would stand in front of
function hoSeenAt(n, p, L, room) {
  const lb = hoFootAt(n, p[0], p[1]), k = hoKeyOf(n, lb), b = hoInk(n, lb);
  const own = hoSeenFrac(b, L.filter((o) => hoAfter(o.k, k) > 0).map((o) => o.b).concat(hoFrontFixed(room)));
  let low = 1, ok = own >= HO_SEEN_PICK, over = 0;
  L.forEach((o) => { if (!hoHit(b, o.b)) return; over += hoOverlap(b, o.b); if (hoAfter(k, o.k) < 0) return; const f = hoSeenFrac(o.b, o.occ.concat([b])); low = Math.min(low, f); if (f < Math.min(HO_SEEN_PICK, o.f) - 1e-6) ok = false; });
  return { ok, own, low: Math.min(own, low), over };
}
// the house scene's own wall furniture (bookshelf, picture, window, sign, kitchen): a hung item looks for bare wall first. The yard: the cottage, and
// (v2.34) the washing line's clothes, the towel and the pink shirt right of the cottage box (world A, the clothesline cl(t) from x 250 to 588 at y 216-244)
const HO_WALL_KEEP = { house: [[25, 147, 190, 252], [233, 147, 82, 88], [340, 147, 236, 114], [578, 160, 68, 56], [676, 147, 154, 58]], yard: [[40, 147, 345, 248], [385, 226, 180, 60]] };
const hoOverlap = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
// a free spot: the catalogue spot if clear, else the first clear box scanning the zone (back to front, left to right, step 24).
// v2.33 fix (overlap review S3): when nothing is clear (a full room) it takes, on a finer scan, the spot where the new thing and every thing it
// would stand in front of stay at least HO_SEEN in sight, the least in the way of the dog at rest, the door, the mailbox and the rest of the keep boxes,
// then the least on other things. When no spot keeps everything that much in sight (dozens of big things out), the spot that leaves the most of
// everything in sight: never on top of another thing. A new bed never lands right on another bed.
// v2.34: n is placed at the size it will have once out (HO.plus counts it in the crowded yard, hoYardS): its boxes are hoDrawAt's
function hoFreeSpot(n, start, near) {
  const was = HO.plus; HO.plus = n;
  try { return hoFreeSpot1(n, start, near); } finally { HO.plus = was; }
}
function hoFreeSpot1(n, start, near) {
  const room = hoRoomOf(n), z = HO_ZONES[room][hoZoneOf(n)], [w, h] = hoSize(n), wall = hoZoneOf(n) === 'wall', s = hoScale(n), at0 = (x, y) => hoDrawAt(n, x, y, s);
  const area = (keep) => (x, y) => keep.reduce((a, b, i) => a + hoOverlap(at0(x, y), b) * (i === 0 ? 12 : 1), 0); // [0] is the dog at rest: overlap it last of all
  const yv = room === 'yard' && hoYvKeep(), onYv = (p) => yv && hoHit(hoInk(n, at0(p[0], p[1])), HO_YV_KEEP); // the visitor's spot, by the art's ink (it may spill past its box)
  const cost = area(hoKeepBoxes(room, n).concat(wall ? HO_WALL_KEEP[room] || [] : []));
  const L = hoSeenAll(room, n), ok = (p) => !cost(p[0], p[1]) && !onYv(p) && hoSeenAt(n, p, L, room).ok; // clear of the keep boxes, and it and what it stands in front of stay in sight
  const at = hoClamp(n, ...(start || hoHome(n))); if (ok(at)) return at;
  const x0 = room === 'yard' ? Math.max(z.x0, HO_PH_SEEN[0]) : z.x0, x1 = room === 'yard' ? Math.min(z.x1, HO_PH_SEEN[1]) : z.x1; // the yard scan stays where a phone can see it (both halves)
  const y1 = wall && room === 'yard' ? Math.min(z.y1, HO_FENCE_Y) : z.y1; // a thing hung up by the picker hangs on the fence, not over the lawn (a player may still hang it lower)
  const scan = (st, fn) => { for (let v = z.y0; v <= y1 - (wall ? h : 0); v += st) for (let x = x0; x <= x1 - w + st - 1; x += st) { const r = fn(hoClamp(n, Math.min(x, x1 - w), wall ? v : v - h)); if (r) return r; } return null; };
  if (near) { // v2.35 (the Dream Jar, a gift): the clear spot nearest its own, on the same floor line first, not the first clear one at the back left
    let nb = null; scan(12, (p) => { if (!ok(p)) return null; const dd = Math.abs(p[0] - at[0]) + 3 * Math.abs(p[1] - at[1]); if (!nb || dd < nb.dd) nb = { p, dd }; return null; });
    if (nb) return nb.p;
  }
  const clear = scan(24, (p) => (ok(p) ? p : null)); if (clear) return clear;
  // tiers: 7 everything in sight, off the visitor's spot; 6 everything in sight (a full yard: the visitor finds another spot or stands at the front),
  // both the least on the keep boxes; 3 and 2 the most of everything in sight, off the hard keep boxes (v2.34: a full yard never puts a thing on the
  // door, the mailbox, the bowl, the dog house, the veggie patch or the buttons while a spot off them is left); 1 and 0 the most in sight anywhere
  const fixed = area(hoKeepBoxes(room, n, true).concat(wall ? HO_WALL_KEEP[room] || [] : [])), hard = hoKeepBoxes(room, n, true, true), onHard = (p) => hard.some((b) => hoHit(hoInk(n, at0(p[0], p[1])), b)); let best = null;
  scan(12, (p) => {
    const s = hoSeenAt(n, p, L, room), sc = fixed(p[0], p[1]) * 3 + s.over, tier = (s.ok ? 4 : 0) + (s.ok || !onHard(p) ? 2 : 0) + (onYv(p) ? 0 : 1);
    if (!best || tier > best.tier || (tier === best.tier && (tier >= 4 ? sc < best.sc : s.low > best.low + 1e-6 || (s.low > best.low - 1e-6 && sc < best.sc)))) best = { p, tier, low: s.low, sc };
    return null;
  });
  return best ? best.p : at;
}
// v2.33 fix (overlap review S3): things out that are hidden behind others move to hoFreeSpot, the one hidden most first. all: every decoration out
// (the one-time tidy of a save, S.hoTidy); else only one still on its catalogue spot (a gift put out without a spot of its own). A spot the player
// chose is kept while the thing is HO_SEEN in sight. A move is kept only when it shows the thing better. Never while arranging. Returns the names moved.
function hoTidy(room, all) {
  if (!S || !S.decor || HO.pl) return [];
  const moved = [], tried = new Set();
  for (let i = 0; i < 80; i++) {
    const bad = hoSeenAll(room).filter((o) => !hoIsBed(o.n) && !tried.has(o.n) && o.f < HO_SEEN - 1e-6 && (all || !Array.isArray(S.decor[o.n].at))).sort((a, b) => a.f - b.f)[0];
    if (!bad) break; tried.add(bad.n);
    const r = S.decor[bad.n], had = Object.prototype.hasOwnProperty.call(r, 'at'), was = r.at;
    r.at = hoFreeSpot(bad.n);
    const now = hoSeenAll(room).find((o) => o.n === bad.n);
    if (now && now.f > bad.f + 1e-6) moved.push(bad.n); else if (had) r.at = was; else delete r.at;
  }
  if (moved.length) markDirty();
  return moved;
}
// once per save (S.hoTidy, an additive flag: absent on every older save): a yard with things piled up is tidied gently, once. After that only a
// thing still on its catalogue spot (a gift put out without a spot) moves, and only while it is hidden
function hoTidyOnce(room) {
  if (!S || !S.decor || HO.pl || (typeof restReady === 'function' && !restReady())) return []; // the art is measured: wait for the rest file (the yard waits too)
  if (S.hoTidy !== 1) { const m = hoTidy('yard', true); S.hoTidy = 1; markDirty(); if (room !== 'house') return m; }
  return hoTidy(room || 'yard', false);
}
// v2.34 the crowded yard: when things put away bring the yard back to full size (hoYardS 0.9 -> 1), what grew back over its neighbours is less
// than HO_SEEN in sight: those (only those) move to a free spot, as the one-time tidy does. HO.lastS: the scale the yard was last drawn at
// (this session only, no save field); never while arranging (the size changes when Done redraws it)
function hoScaleTidy() {
  if (!S || HO.pl) return [];
  const s = hoYardS(), was = HO.lastS; HO.lastS = s;
  return was != null && was < 1 && s === 1 ? hoTidy('yard', true) : [];
}
// a decoration given out with no spot (a treasure, a family's thank-you, a vet gift, a Halloween prize, a welcome-back gift): the same picker as a buy
function hoGiftSpot(n) {
  const r = n && S && S.decor && S.decor[n]; if (!r || !r.out || !HM_DECOR[n] || Array.isArray(r.at)) return false;
  r.at = hoFreeSpot(n); markDirty(); return true;
}
/* ---------------- beds for every dog ---------------- */
function hoSync() {
  if (!S || !Array.isArray(S.dogs) || !S.dogs.length || !Array.isArray(S.beds)) return;
  if (typeof v27Fields === 'function') v27Fields(S);
  const before = JSON.stringify([S.bed, S.bedAt, S.bedOf]), act = S.activeId, ids = S.dogs.map((d) => d.id);
  Object.keys(S.bedAt).forEach((n) => { const p = S.bedAt[n]; if (!S.beds.includes(n) || !Array.isArray(p) || !isFinite(p[0]) || !isFinite(p[1])) delete S.bedAt[n]; });
  Object.keys(S.bedOf).forEach((id) => { if (!ids.includes(id)) delete S.bedOf[id]; });
  if (HO.sRef !== S) { HO.sRef = S; HO.syncFor = act; }
  const takenBy = (n, but) => S.dogs.some((d) => d.id !== but && S.bedOf[d.id] === n);
  if (HO.syncFor !== act) { // the active dog changed: S.bed follows it (its own bed, else a free bed, else it keeps S.bed)
    HO.syncFor = act; const mine = S.bedOf[act];
    if (mine && S.bedAt[mine]) S.bed = mine;
    else if (!(S.bedAt[S.bed] && !takenBy(S.bed, act))) { const free = Object.keys(S.bedAt).find((n) => !takenBy(n, act)); if (free) S.bed = free; }
  }
  if (!S.beds.includes(S.bed)) S.bed = Object.keys(S.bedAt)[0] || S.beds[0];
  if (!S.bedAt[S.bed]) { // S.bed is owned but not in the house (old code or a test set it): it takes the place of the active dog's previous bed, or BED_BOX
    const prev = S.bedOf[act];
    if (prev && prev !== S.bed && S.bedAt[prev]) { S.bedAt[S.bed] = S.bedAt[prev].slice(); delete S.bedAt[prev]; } else S.bedAt[S.bed] = [BED_BOX[0], BED_BOX[1]];
  }
  S.bedOf[act] = S.bed; const taken = new Set([S.bed]);
  S.dogs.forEach((d) => {
    if (d.id === act) return; const b = S.bedOf[d.id];
    if (b && S.bedAt[b] && !taken.has(b)) { taken.add(b); return; }
    const free = Object.keys(S.bedAt).find((n) => !taken.has(n)); if (free) { S.bedOf[d.id] = free; taken.add(free); } else delete S.bedOf[d.id];
  });
  if (JSON.stringify([S.bed, S.bedAt, S.bedOf]) !== before) markDirty();
}
// the bed a dog naps on (a name in S.bedAt) or null (it naps on the rug). d: a dog or a dog id
function hoBedFor(d) {
  if (!S) return null; hoSync(); const id = d && typeof d === 'object' ? d.id : d || S.activeId;
  const b = id === S.activeId ? S.bed : S.bedOf[id]; return b && S.bedAt[b] ? b : null;
}
// [tx, ty, scale] for dogTo() when the ACTIVE dog naps: in the house its own bed (feet at x + 130, y + 145), else the rug; in the yard the dog-house door
function napSpot() {
  if (S && S.place === 'fujihill') return [107.5, 140, 0.75]; // v2.8: on Mt. Fuji Lookout the dog naps where it stands, inside the hill's phone crop (phHomeRefit)
  if (!S || S.place !== 'house') return [417.5, 140, 0.75];
  const b = hoBedFor(S.dog); if (b) { const [x, y] = S.bedAt[b]; return [x - 192.5, y - 230, 0.75]; }
  const r = HO_RUG_NAPS[0]; return [r[0] - 430 * r[3], r[1] - 500 * r[3], r[3]];
}
// is the active dog standing at its bed's nap spot right now (fbNapFit, 03_yard.js)
function hoAtBedNap() {
  const p = $('#dogPos'); if (!p || !S || S.place !== 'house' || !hoBedFor(S.dog)) return false;
  const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([\d.]+)\)/.exec(p.style.transform), ns = napSpot();
  return !!m && Math.abs(+m[1] - ns[0]) < 0.6 && Math.abs(+m[2] - ns[1]) < 0.6 && Math.abs(+m[3] - ns[2]) < 0.01;
}
// the Zzz (03_yard.js showZzz draws it over the v2.5 bed spot) follows the active dog's bed
function hoZzzSync() {
  const z = $('#zzz'); if (!z) return; const b = S && S.place === 'house' && hoBedFor(S.dog);
  if (b && (S.bedAt[b][0] !== BED_BOX[0] || S.bedAt[b][1] !== BED_BOX[1])) z.setAttribute('transform', `translate(${S.bedAt[b][0] - BED_BOX[0]} ${S.bedAt[b][1] - BED_BOX[1]})`); else z.removeAttribute('transform');
}
// give bed b to dog id, swapping with whoever had it
function hoGiveBed(id, b) {
  const d = dogById(id); if (!d || !S.bedAt[b]) return; hoSync();
  const prev = hoBedFor(d), o = S.dogs.find((x) => x !== d && hoBedFor(x) === b);
  if (o && o.id === S.activeId && !prev) { nope(tt('home.needs_bed', '{name} needs a bed too. A second bed from Barkitecture would suit everyone.', { name: o.name })); return false; }
  if (o) { if (prev) S.bedOf[o.id] = prev; else delete S.bedOf[o.id]; if (o.id === S.activeId) S.bed = prev || S.bed; }
  S.bedOf[d.id] = b; if (d.id === S.activeId) S.bed = b; if (o && o.id === S.activeId && prev) S.bed = prev;
  hoSync(); markDirty(); return true;
}
// once a day; every dog on the rug in one toast (the napping dogs are drawn one after the other, so gather them for a moment first)
function hoRugHint(d) {
  const day = localISO(); if (HO.rugDay === day || !d) return;
  (HO.rugWho || (HO.rugWho = [])).includes(d.name) || HO.rugWho.push(d.name); if (HO.rugT) return;
  HO.rugT = setTimeout(() => {
    const who = HO.rugWho || []; HO.rugT = 0; HO.rugWho = null; if (!S || S.place !== 'house' || !who.length) return; HO.rugDay = day;
    if (who.length === 1) toast(tt('home.rug_one', '{name} naps on the rug tonight. A second bed from Barkitecture would suit {name}.', { name: who[0] }), '');
    else toast(tt('home.rug_many', '{names} nap on the rug tonight. More beds from Barkitecture would suit them.', { names: tlist(who) }), '');
  }, 600);
}

/* ---------------- drawing ---------------- */
// the house scene takes the indoor time tint, so its beds and furniture do too (PawArt.tint indoor; day is unchanged). A lit Window Seat keeps its moon.
function hoFurnArt(n) {
  const D = HM_DECOR[n], on = Object.values(HO.uses).some((u) => u.name === n && u.on), o = { use: on }; if (D.lit) o.lit = isNight();
  return `<svg viewBox="0 0 ${D.vb[0]} ${D.vb[1]}" xmlns="http://www.w3.org/2000/svg">${place(propTint(art('prop', D.prop, o), o.lit, true), 0, 0, D.vb[0], D.vb[1])}</svg>`;
}
function hoBedArt(n) { const sv = bedSVG(n); return sv && propTint(sv, false, true); }
// placement extras: the outline (and a tap rect at least 48 px on phones), only while placing this room
function hoPlaceBits(n, x, y, w, h) {
  if (!HO.pl || HO.pl.room !== hoRoomOf(n)) return '';
  let [hx, hy, hw, hh] = [x, y, w, h]; if (isPhone()) { const svg = $('svg.world', view), M = svg && svg.getScreenCTM(), s = M && M.a > 0 ? M.a : ((view.clientHeight || 500) - 60) / 600, m = 50 / s; /* the tray shrinks the scene: measure the real scale */ if (hw < m) { hx -= (m - hw) / 2; hw = m; } if (hh < m) { hy -= (m - hh) / 2; hh = m; } }
  return `<rect class="ho-hit" x="${f1(hx)}" y="${f1(hy)}" width="${f1(hw)}" height="${f1(hh)}" fill="transparent"/><rect class="ho-ol${HO.pl.sel === n ? ' ho-sel' : ''}" x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="8" fill="none" vector-effect="non-scaling-stroke"/>`;
}
function hoItemSVG(n) {
  const [x, y, w, h] = hoDrawAt(n, ...hoPos(n)), k = hoKind(n), pl = HO.pl && HO.pl.room === hoRoomOf(n) ? ` data-ho-item="${esc(n)}"` : '';
  if (k === 'bed') {
    const sv = hoBedArt(n); if (!sv) return '';
    if (n === S.bed) return `<g id="bedG" class="hot" tabindex="0" role="button" aria-label="${esc(tt('home.label_pet_bed', 'Pet bed: {bed}', { bed: hoName(n) }))}"${pl}>${place(sv, x, y, w, h)}${hoPlaceBits(n, x, y, w, h)}</g>`;
    const who = S.dogs.find((d) => hoBedFor(d) === n);
    return `<g class="hot ho-bed" data-bed="${esc(n)}" tabindex="0" role="button" aria-label="${esc(who ? tt('home.label_pet_bed_who', 'Pet bed: {bed} ({name})', { bed: hoName(n), name: who.name }) : tt('home.label_pet_bed', 'Pet bed: {bed}', { bed: hoName(n) }))}"${pl}>${place(sv, x, y, w, h)}${hoPlaceBits(n, x, y, w, h)}</g>`;
  }
  if (k === 'furniture') return `<g class="hot ho-furn" data-furn="${esc(n)}" tabindex="0" role="button" aria-label="${esc(hoName(n))}"${pl}>${place(hoFurnArt(n), x, y, w, h)}${hmDecorHit(x, y, w, h)}${hoPlaceBits(n, x, y, w, h)}</g>`;
  return `<g class="hot hm-decor" data-decor="${esc(n)}" tabindex="0" role="button" aria-label="${esc(hoName(n))}"${pl}>${place(hmDecorArt(n), x, y, w, h)}${hmDecorHit(x, y, w, h)}${hoPlaceBits(n, x, y, w, h)}</g>`;
}
function hoFrontSVG(n) {
  const [x, y] = hoPos(n), [w, h] = hoSize(n), k = hoKind(n);
  if (k === 'bed') { const sv = hoBedArt(n); if (!sv || !sv.includes('pa-bed-front')) return ''; return n === S.bed ? `<g id="bedFront" class="bedfront" pointer-events="none">${place(sv, x, y, w, h)}</g>` : `<g class="bedfront ho-bedfront" data-bed="${esc(n)}" pointer-events="none" style="display:none">${place(sv, x, y, w, h)}</g>`; }
  if (k === 'furniture') return `<g class="ho-front" data-furn="${esc(n)}" pointer-events="none"${hoFrontOn(n) ? '' : ' style="display:none"'}>${place(hoFurnArt(n), x, y, w, h)}</g>`;
  return '';
}
// the whole house room (bedLayers, 12_popups): back = wall, flat, then floor items, beds and furniture by bottom edge; front = bed lips and furniture fronts
function hoRoomSVG() {
  const names = hoOrder(hoOutIn('house'));
  return { back: `<g id="hoRoomG" data-tod="${timePhase()}">${names.map(hoItemSVG).join('')}</g>`, front: `<g id="hoFrontG" pointer-events="none">${names.map(hoFrontSVG).join('')}</g>` };
}
// redraw the room's items in place (yard: #decorG, house: #hoRoomG + #hoFrontG), keep the dog's nap fit and the pack on their beds
function hoRoomRedraw() {
  if (!S || cur.mode !== 'yard') return;
  if (S.place === 'yard') { const old = $('#decorG'); if (old) old.outerHTML = hmDecorSVG(); }
  else if (S.place === 'house') {
    hoSync(); const r = hoRoomSVG(), b = $('#hoRoomG'), f = $('#hoFrontG'); if (b) b.outerHTML = r.back; if (f) { f.outerHTML = r.front; hoFrontSync(); }
    const bf = $('#bedFront'); if (bf) bf.style.display = dogKey.startsWith('sleep|') ? '' : 'none';
    if (typeof fbNapFit === 'function') fbNapFit(dogKey.split('|')[0]);
  } else return;
  hmDecorBind(); fbPackNapFit();
}
function hoFrontOn(n) { return Object.values(HO.uses).some((u) => u.name === n && hoSpot(u.name, u.spot) && hoSpot(u.name, u.spot).front); }
// a piece's front layer is drawn over everything, so a bed, decoration or piece standing nearer (lower bottom edge) and overlapping it would jump
// behind it while a dog uses it. Right after each visible front layer those nearer things are drawn again, clipped to the piece's box (art review).
// A bed with a dog napping on it is left out (the copy would hide the napping dog).
function hoNapOn(m) { return hoIsBed(m) && ((S.sleeping && m === S.bed) || S.dogs.some((d) => d.id !== S.activeId && hoNapping(d) && hoBedFor(d) === m)); }
function hoOverSVG(n) {
  const order = hoOrder(hoOutIn('house')), i0 = order.indexOf(n), fb = hoBox(n); if (i0 < 0) return '';
  const one = (m) => { const [x, y] = hoPos(m), [w, h] = hoSize(m), k = hoKind(m), sv = k === 'bed' ? hoBedArt(m) : k === 'furniture' ? hoFurnArt(m) : hmDecorArt(m); return sv ? place(sv, x, y, w, h) : ''; };
  const near = order.slice(i0 + 1).filter((m) => hoLayer(m) === 2 && hoHit(hoFoot(m), fb) && !hoNapOn(m)).map(one).join(''); if (!near) return '';
  const [x, y, w, h] = fb;
  return `<g class="ho-over" data-over="${esc(n)}" pointer-events="none"><svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden">${near}</svg></g>`;
}
function hoFrontSync() {
  document.querySelectorAll('#hoFrontG .ho-over').forEach((g) => g.remove());
  document.querySelectorAll('#hoFrontG .ho-front[data-furn]').forEach((g) => { const on = hoFrontOn(g.dataset.furn); g.style.display = on ? '' : 'none'; const o = on && hoOverSVG(g.dataset.furn); if (o) g.insertAdjacentHTML('afterend', o); });
}
// the prop's use state (balls up, a dented cushion) while a dog is on it: redraw that piece and its front copy
function hoFurnRefresh(n) {
  if (cur.mode !== 'yard' || !S || S.place !== 'house') return; const [x, y] = hoPos(n), [w, h] = hoSize(n), sel = CSS.escape(n);
  [`#hoRoomG [data-furn="${sel}"]`, `#hoFrontG [data-furn="${sel}"]`].forEach((q) => { const g = $(q), s = g && g.querySelector(':scope > svg'); if (s) s.outerHTML = place(hoFurnArt(n), x, y, w, h); });
  hoFrontSync();
}

/* ---------------- furniture use ---------------- */
// a spot in world units: feet fx, fy, dog scale s, pose, facing, front, via (world point). PawArt.FURN_SPOTS wins over the catalogue spots.
function hoSpots(n) { const D = HM_DECOR[n]; if (!D || D.kind !== 'furniture') return {}; const FS = PA().FURN_SPOTS; return (FS && FS[D.prop]) || D.spots || {}; }
function hoSpot(n, sk) {
  const D = HM_DECOR[n], s0 = hoSpots(n)[sk]; if (!D || !s0) return null; const [ax, ay] = hoPos(n), k = hoSize(n)[0] / D.vb[0];
  return { name: n, key: sk, prop: D.prop, fx: ax + s0.x * k, fy: ay + s0.y * k, s: s0.w * k / 264, pose: s0.pose, face: s0.face || 'right', front: !!s0.front, via: s0.via ? [ax + s0.via.x * k, ay + s0.via.y * k] : null };
}
// free spots for dog d: pieces out in the house, spots nobody else uses; a pack dog skips a piece whose front layer would cover the active dog at rest
function hoFreeSpots(d) {
  const act = d.id === S.activeId, st = lifeStage(ageMonths(d)), list = [];
  hoFurnOut().forEach((n) => {
    const box = hoBox(n), sp = hoSpots(n); if (!act && Object.values(sp).some((s) => s.front) && hoHit(box, HO_DOG_REST)) return;
    Object.keys(sp).forEach((k) => {
      if (Object.entries(HO.uses).some(([id, u]) => id !== d.id && u.name === n && u.spot === k)) return;
      const prop = HM_DECOR[n].prop; let wt = 1;
      if (st === 'puppy' && (prop === 'ballpit' || prop === 'playtower')) wt *= 1.5;
      if (st === 'senior' && (prop === 'windowseat' || prop === 'sofaramp')) wt *= 1.5;
      if (st === 'senior' && prop === 'playtower' && k === 'top') wt *= 0.2; // old knees take the ramp, not the tower
      list.push({ name: n, spot: k, wt });
    });
  });
  return list;
}
function hoPickSpot(d) { const l = hoFreeSpots(d); if (!l.length) return null; let r = Math.random() * l.reduce((a, b) => a + b.wt, 0); for (const o of l) { r -= o.wt; if (r <= 0) return o; } return l[0]; }
const HO_POSE_FB = { sleep: 'down', rollover: 'happy', down: 'sit' };
function hoPoseFor(d, pose) { return poseReal(d.key, pose) ? pose : poseReal(d.key, HO_POSE_FB[pose] || 'sit') ? HO_POSE_FB[pose] || 'sit' : 'sit'; }
function hoUseStart(d, name, spot) {
  HO.uses[d.id] = Object.assign(HO.uses[d.id] || {}, { name, spot, on: false });
  const f = HO.fav[name] = HO.fav[name] || {}; f[d.id] = (f[d.id] || 0) + 1;
  trackAct('furniture', { name, dog: d.id }); hoFrontSync();
}
function hoUseOn(d) { const u = HO.uses[d.id]; if (!u) return; u.on = true; hoFurnRefresh(u.name); }
function hoUseEnd(d) { const u = HO.uses[d.id]; if (!u) return; delete HO.uses[d.id]; hoFurnRefresh(u.name); hoFrontSync(); }
function hoSayOn(d, sp, wx, wy) { const L = HO_LINES[sp.prop] && HO_LINES[sp.prop][sp.key]; if (L && Math.random() < 0.45) say(PICK(L.map((s, i) => tdata('ho_lines.' + sp.prop + '.' + sp.key + '.' + i, s))), wx, wy, 2200); }
// the active dog's idle weights: furniture in the house (never while hot, dirty or sad, never while placing)
function hoIdleWeights(w, d, stage) {
  if (!S || S.place !== 'house' || HO.pl || !d || d.id !== S.activeId) return;
  const st = d.stats; if (isHot() || st.clean < 25 || Math.min(st.hunger, st.happy, st.energy, st.clean) < 25 || !hoFreeSpots(d).length) return;
  const props = hoFurnOut().map((n) => HM_DECOR[n].prop); let m = 1;
  if (stage === 'puppy' && props.some((p) => p === 'ballpit' || p === 'playtower')) m = 1.5;
  if (stage === 'senior' && props.some((p) => p === 'windowseat' || p === 'sofaramp')) m = 1.5;
  w.furn = 2.5 * m;
}
// the steps of the 'furn' idle: walk there (the ramp: to its foot, then up), the spot's pose for 6 to 14 s, walk home
function hoIdleSteps(name) {
  if (name !== 'furn') return null;
  const d = D(), pick = HO.want || hoPickSpot(d); HO.want = null; const sp = pick && hoSpot(pick.name, pick.spot);
  if (!sp) return [{ pose: 'idle', ms: 1500 * IDLE.speed }];
  const to = (x, y, s, secs) => [x - 430 * s, y - 500 * s, s, secs], sp0 = { name: sp.name, spot: sp.key }, from = [430, 500];
  const secs = (a, b) => clamp(Math.hypot(a[0] - b[0], a[1] - b[1]) / 380, 0.7, 1.8) * IDLE.speed, steps = [];
  if (sp.via) {
    const t1 = secs(from, sp.via), t2 = secs(sp.via, [sp.fx, sp.fy]);
    steps.push({ move: to(sp.via[0], sp.via[1], sp.s, t1), pose: 'walk', facing: sp.via[0] < 430 ? 'left' : 'right', ms: t1 * 1000 + 100, ho: Object.assign({ ph: 'go' }, sp0) });
    steps.push({ move: to(sp.fx, sp.fy, sp.s, t2), pose: 'walk', facing: sp.fx > sp.via[0] ? 'right' : 'left', ms: t2 * 1000 + 100, ho: Object.assign({ ph: 'up' }, sp0) });
  } else { const t1 = secs(from, [sp.fx, sp.fy]); steps.push({ move: to(sp.fx, sp.fy, sp.s, t1), pose: 'walk', facing: sp.fx < 430 ? 'left' : 'right', ms: t1 * 1000 + 100, ho: Object.assign({ ph: 'go' }, sp0) }); }
  steps.push({ pose: sp.pose, fb: HO_POSE_FB[sp.pose] || 'sit', fx: sp.pose === 'rollover' ? 'tk-roll' : sp.pose === 'down' ? 'tk-lie' : null, facing: sp.face, ms: R2(6000, 14000), ho: Object.assign({ ph: 'on' }, sp0) });
  const back = secs([sp.fx, sp.fy], from);
  steps.push({ move: [0, 0, 1, back], pose: 'walk', facing: sp.fx < 430 ? 'right' : 'left', ms: back * 1000 + 100, ho: Object.assign({ ph: 'off' }, sp0) });
  return steps;
}
function hoIdleStep(s) {
  const d = D(), o = s.ho; if (!o || !d) return;
  if (o.ph === 'go') hoUseStart(d, o.name, o.spot);
  else if (o.ph === 'on') { hoUseOn(d); const sp = hoSpot(o.name, o.spot); if (sp) setTimeout(() => { if (HO.uses[d.id] && cur.mode === 'yard') { const h = dogHeadWorld(); hoSayOn(d, sp, h.x, h.y); } }, 500); }
  else if (o.ph === 'off') hoUseEnd(d);
}
function hoIdleEnd(a) { if (a && a.name === 'furn' && S) hoUseEnd(D()); }
function hoIdleMoves(name) { return name === 'furn'; }
// a pack dog's idle turn: about one in three (puppies one in two) goes to a free piece of furniture for 8 to 16 s. True while it is there.
function hoPackIdle(d) {
  if (!S || !d) return false; const u = HO.uses[d.id], now = performance.now();
  if (u) { if (now < u.until && S.place === 'house' && !HO.pl) return true; hoFree(d, true); return false; }
  if (S.place !== 'house' || cur.mode !== 'yard' || HO.pl || HO.noPack || busy || d.sleeping || d.id === S.activeId) return false;
  if (Math.random() >= (lifeStage(ageMonths(d)) === 'puppy' ? 0.5 : 0.34)) return false;
  const pick = hoPickSpot(d); if (!pick) return false;
  return hoPackUse(d, pick.name, pick.spot);
}
function hoPackUse(d, name, spot, ms) {
  const sp = hoSpot(name, spot); if (!sp || !d || d.id === S.activeId) return false;
  hoUseStart(d, name, spot); const u = HO.uses[d.id]; u.on = true; u.until = performance.now() + (ms || RINT(8000, 16000) * IDLE.speed);
  if (typeof packNext === 'object') packNext[d.id] = u.until;
  packPose[d.id] = hoPoseFor(d, sp.pose); redrawPackDog(d); hoFurnRefresh(name);
  hoSayOn(d, sp, sp.fx, sp.fy - 150 * sp.s);
  return true;
}
// [feet x, feet y, facing, scale] for a pack dog: napping in the house = its own bed (or the rug), on furniture = the spot; else null (13_more_dogs.js packDogSVG)
function hoPackSpot(d, i) {
  if (!S || !d || S.place !== 'house') return null;
  const u = HO.uses[d.id];
  if (d.sleeping || (u && u.bed)) { // v2.19 fix: a daytime nap in its own bed (hoPackNap) lies in the same spot as the night's sleep
    const b = hoBedFor(d); if (b && (d.sleeping || b === u.name)) { const [x, y] = S.bedAt[b]; return [x + 130, y + 145, 'right', 0.75]; }
    if (!d.sleeping) return null;
    // no bed of its own tonight: the rug, a spot no bed, piece of furniture or decoration stands on (the player may have put one there)
    const rug = S.dogs.filter((o) => o.id !== S.activeId && o.sleeping && !hoBedFor(o)), k = Math.max(0, rug.indexOf(d)), n = HO_RUG_NAPS.length;
    const ring = HO_RUG_NAPS.map((_, j) => HO_RUG_NAPS[(j + 1) % n]), free = ring.filter((p) => !hoOnItem(p[0], p[1]));
    hoRugHint(d); return (free.length ? free[k % free.length] : ring[k % n]).slice();
  }
  const sp = u && hoSpot(u.name, u.spot); return sp ? [sp.fx, sp.fy, sp.face, sp.s] : null;
}
// v2.19 fix (owner, 2 Nov 2026: Saffron napped under the sofa, not in her bed). A pack dog's roaming nap in the house (43_ground.js grAct rest) is in its
// own bed, lying inside the bed's outline (fitted like the night's sleep, 03_yard.js fbPackNapFit), held like a piece of furniture (HO.uses, bed: true)
// until it wakes (hoPackIdle). Every dog has its own bed while there are enough (hoSync); a dog without one naps on the open rug (hoRugRest)
function hoPackNap(d, ms) {
  if (!S || !d || S.place !== 'house' || cur.mode !== 'yard' || d.id === S.activeId || d.sleeping || HO.pl || HO.noPack || HO.uses[d.id]) return false;
  const b = hoBedFor(d); if (!b) return false;
  const u = HO.uses[d.id] = { name: b, spot: 'nap', bed: true, on: true, until: performance.now() + (ms || RINT(14000, 28000) * IDLE.speed) };
  if (typeof packNext === 'object') packNext[d.id] = u.until;
  packPose[d.id] = hoPoseFor(d, 'sleep'); redrawPackDog(d); return true;
}
const hoNapping = (d) => !!d && (d.sleeping || !!(HO.uses[d.id] && HO.uses[d.id].bed)); // asleep in the house's beds: the night, or a nap in its own bed
// a point on a bed, a piece of furniture or a floor decoration out in the house (their drawn boxes)
function hoOnItem(x, y) { return hoOutIn('house').some((m) => { if (hoLayer(m) !== 2) return false; const b = hoFoot(m); return x > b[0] - 6 && x < b[0] + b[2] + 6 && y > b[1] - 6 && y < b[1] + b[3] + 6; }); } // a flat rug or a wall picture does not count
// where a pack dog without a free bed rests in the house: the open rug (the floor's rug spot, then the rug nap spots), a free point nobody stands on,
// else an open spot in front. Never a point snapped next to the sofa or behind a bed
function hoRugRest(d) {
  const f = typeof grFloor === 'function' ? grFloor() : null, sp = f && f.spots.find((s) => (s.tags || []).includes('rug'));
  const l = (sp ? [[sp.x, sp.y]] : []).concat(HO_RUG_NAPS.map((r) => [r[0], Math.min(r[1], (f ? f.front : 594) - 8)]));
  for (const p of l) if ((f ? grFree(p[0], p[1]) : !rmHard(p[0], p[1])) && !(typeof grCrowd === 'function' && grCrowd(d, p))) return p;
  return rmPick(d, { like: ['open', 'front'] });
}
// stop dog d using any furniture at once (PACK CARE calls it before feeding, bathing or tucking a dog in); it goes back to its normal spot
function hoFree(d, quiet) {
  if (!S || !d) return; d = typeof d === 'object' ? d : dogById(d); if (!d) return;
  if (d.id === S.activeId) { if (IDLE.act && IDLE.act.name === 'furn') idleStop(); hoUseEnd(d); return; }
  const u = HO.uses[d.id]; if (!u) return; delete HO.uses[d.id];
  if (packPose[d.id] && !d.sleeping) packPose[d.id] = 'idle';
  if (cur.mode === 'yard' && !quiet) redrawPackDog(d); else if (cur.mode === 'yard') { /* the caller redraws */ }
  hoFurnRefresh(u.name); hoFrontSync();
}
function hoFreeAllPack() { Object.keys(HO.uses).forEach((id) => { if (id !== S.activeId) hoFree(dogById(id) || { id }); }); }

/* ---------------- placement mode ---------------- */
function hoPlaceStart(name, inRoom) {
  if (!S) return; const room = name && (HM_DECOR[name] || hoIsBed(name)) ? hoRoomOf(name) : inRoom === 'house' || inRoom === 'yard' ? inRoom : S.place === 'house' ? 'house' : 'yard';
  if (name && !hoIsBed(name) && !(S.decor && S.decor[name])) return;
  if (HO.pl && HO.pl.room === room && cur.mode === 'yard' && S.place === room) { if (name) hoPut(name); return; }
  if (HO.pl) hoDone();
  if (cur.mode !== 'yard' || S.place !== room) { HO.pending = { name: name || null, room, t: Date.now() }; if (!modal.hidden) closeModal(); travelTo(room); return; }
  const svg = $('svg.world', view); if (!svg) return;
  idleStop(); clearCurl(); hideBubble(); busy = true; hoFreeAllPack();
  HO.pl = { room, sel: null, pos: {}, moved: {}, cam: phCamHome, svg, drag: null, ground: null };
  svg.classList.add('ho-placing'); hoRoomRedraw(); hoTray(); hoCamSel();
  const pl = HO.pl;
  pl.down = (e) => hoPtrDown(e); pl.move = (e) => hoPtrMove(e); pl.up = (e) => hoPtrUp(e); pl.key = (e) => hoKey(e);
  svg.addEventListener('pointerdown', pl.down, true); svg.addEventListener('pointermove', pl.move); svg.addEventListener('pointerup', pl.up); svg.addEventListener('pointercancel', pl.up);
  window.addEventListener('keydown', pl.key, true);
  pl.obs = new MutationObserver(() => { if (HO.pl === pl && !dock.querySelector('.ho-tray')) hoDone(); }); pl.obs.observe(dock, { childList: true });
  onCleanup(() => { if (HO.pl === pl) hoDone(true); });
  if (name) hoPut(name);
  emit('ho:place', { room, on: true });
}
// put an item out at a free spot (if it is not out) and select it
function hoPut(n) {
  const pl = HO.pl; if (!pl) return;
  if (!hoIsOut(n)) {
    const at = hoFreeSpot(n);
    if (hoIsBed(n)) { if (!S.beds.includes(n)) return; S.bedAt[n] = at; hoSync(); } else { S.decor[n].out = true; pl.pos[n] = at; pl.moved[n] = true; }
    markDirty(); SFX.pop(); hoRoomRedraw();
  }
  hoSelect(n);
}
function hoSelect(n) {
  const pl = HO.pl; if (!pl) return; pl.sel = n || null;
  document.querySelectorAll('svg.world .ho-ol').forEach((r) => r.classList.toggle('ho-sel', !!n && r.parentNode && r.parentNode.dataset.hoItem === n));
  hoTray(); hoCamSel();
}
// phones: once the tray has resized the scene, ease the camera to the selected item and redraw the tap rects at the new scale
function hoCamSel() {
  if (!isPhone() || !HO.pl) return; clearTimeout(HO.camT);
  HO.camT = setTimeout(() => { const pl = HO.pl; if (!pl || pl.drag) return; hoRoomRedraw(); if (pl.sel && hoIsOut(pl.sel)) { const [x, , w] = hoBox(pl.sel); phCamHome = x + w / 2; camTo(phCamHome, 0.5); } }, 150);
}
function hoTray() {
  const pl = HO.pl; if (!pl) return; const room = pl.room, sel = pl.sel;
  const away = room === 'house' ? hoOwned('house').filter((n) => !hmDecorOut(n)).concat(S.beds.filter((n) => !S.bedAt[n])) : hoOwned('yard').filter((n) => !hmDecorOut(n));
  const icon = (n) => (hoIsBed(n) ? art('item', n) : itemArt(n));
  setTray(room === 'yard' ? tt('home.arrange_yard', 'Arrange the yard') : tt('home.arrange_house', 'Arrange the house'), `<div class="ho-tray-in"><p class="small ho-hint">${esc(sel ? (isPhone() ? tt('home.sel_hint_phone', '{item}: drag it, or tap where it should go.', { item: hoName(sel) }) : tt('home.sel_hint_desk', '{item}: drag it, click where it should go, or use the arrow keys.', { item: hoName(sel) })) : isPhone() ? tt('home.hint_phone', 'Tap a thing to pick it up. Then drag it, or tap where it should go.') : tt('home.hint_desk', 'Click a thing to pick it up. Then drag it, or click where it should go.'))}</p>
    <div class="ho-trow"><button class="btn yes" id="hoDone">${esc(tt('home.done', 'Done'))}</button><button class="btn" id="hoAway"${sel ? '' : ' disabled aria-disabled="true"'}>${esc(tt('home.put_away', 'Put away'))}</button></div>
    ${away.length ? `<div class="ho-put" role="group" aria-label="${esc(tt('home.label_put_away_things', 'Put away things'))}">${away.map((n) => `<button class="ho-putb" data-hoput="${esc(n)}" aria-label="${esc(tt('home.label_put_out', 'Put out the {item}', { item: hoName(n) }))}"><span class="art">${icon(n)}</span><span class="nm">${esc(hoName(n))}</span></button>`).join('')}</div>` : ''}</div>`, { mini: true });
  const tr = dock.querySelector(':scope > .tray'); if (tr) tr.classList.add('ho-tray');
  $('#trayX').onclick = () => { SFX.click(); hoDone(); };
  $('#hoDone').onclick = () => { SFX.click(); hoDone(); };
  $('#hoAway').onclick = () => { if (pl.sel) hoAwaySel(); };
  dock.querySelectorAll('[data-hoput]').forEach((b) => { b.onclick = () => { SFX.click(); hoPut(b.dataset.hoput); }; });
}
function hoAwaySel() {
  const pl = HO.pl, n = pl && pl.sel; if (!n) return;
  if (!hoAway(n)) return; pl.sel = null; delete pl.pos[n]; hoRoomRedraw(); hoTray();
}
// put an item away (keeps its record). The last bed stays: someone has to nap somewhere
function hoAway(n) {
  if (hoIsBed(n)) {
    if (Object.keys(S.bedAt).length <= 1) { nope(tt('home.last_bed', 'Someone has to nap somewhere. Pop another bed in first.')); return false; }
    delete S.bedAt[n]; hoSync();
  } else { if (!S.decor[n]) return false; S.decor[n].out = false; Object.keys(HO.uses).forEach((id) => { if (HO.uses[id].name === n) hoFree(dogById(id) || { id }); }); }
  markDirty(); SFX.pop(); toast(tt('home.tucked_away', '{item} is tucked away. It will keep.', { item: hoName(n) })); return true;
}
// move an item to a top-left (clamped) during placement; returns the spot
function hoMoveTo(n, x, y, redraw) {
  const pl = HO.pl, p = hoClamp(n, x, y);
  if (pl) { pl.pos[n] = p; pl.moved[n] = true; if (redraw !== false) hoRoomRedraw(); }
  return p;
}
function hoItems() { return hoOrder(hoOutIn(HO.pl.room)); }
function hoCycle(dir) { const l = hoItems(); if (!l.length) return; const i = l.indexOf(HO.pl.sel); hoSelect(l[(i + dir + l.length) % l.length]); }
function hoKey(e) {
  const pl = HO.pl; if (!pl || !modal.hidden || cur.mode !== 'yard') return;
  const inDock = e.target && e.target.closest && e.target.closest('#dock'); if (e.target && e.target.closest && e.target.closest('input,textarea,select')) return;
  const k = e.key; let done = true;
  if (k === 'Tab' && !inDock) hoCycle(e.shiftKey ? -1 : 1);
  else if (k.startsWith('Arrow')) { if (!pl.sel) hoCycle(1); else { const st = e.shiftKey ? 32 : 8, [x, y] = hoPos(pl.sel); hoMoveTo(pl.sel, x + (k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0), y + (k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0)); } }
  else if ((k === 'Delete' || k === 'Backspace') && !inDock) hoAwaySel();
  else if (k === 'Escape' || (k === 'Enter' && !inDock)) hoDone();
  else done = false;
  if (done) { e.preventDefault(); e.stopImmediatePropagation(); }
}
function hoPtrDown(e) {
  const pl = HO.pl; if (!pl || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const el = e.target.closest && e.target.closest('[data-ho-item]'), svg = pl.svg, w = toWorld(svg, e.clientX, e.clientY);
  if (el) {
    e.stopPropagation(); e.preventDefault(); const n = el.dataset.hoItem; if (pl.sel !== n) hoSelect(n);
    if (isPhone() && typeof psTipStart === 'function') psTipStart(e, n);
    pl.drag = { n, id: e.pointerId, w0: [w.x, w.y], c0: [e.clientX, e.clientY], p0: hoPos(n).slice(), moved: false };
    try { svg.setPointerCapture(e.pointerId); } catch (er) { /* none */ }
    return;
  }
  pl.ground = { id: e.pointerId, c0: [e.clientX, e.clientY] };
}
function hoPtrMove(e) {
  const pl = HO.pl, dr = pl && pl.drag; if (!dr || e.pointerId !== dr.id) return;
  if (!dr.moved && Math.hypot(e.clientX - dr.c0[0], e.clientY - dr.c0[1]) < 6) return; dr.moved = true;
  const w = toWorld(pl.svg, e.clientX, e.clientY), p = hoMoveTo(dr.n, dr.p0[0] + w.x - dr.w0[0], dr.p0[1] + w.y - dr.w0[1], false);
  const g = pl.svg.querySelector(`[data-ho-item="${CSS.escape(dr.n)}"]`); if (g) g.setAttribute('transform', `translate(${p[0] - dr.p0[0]} ${p[1] - dr.p0[1]})`);
}
function hoPtrUp(e) {
  const pl = HO.pl; if (!pl) return; const dr = pl.drag;
  if (dr && e.pointerId === dr.id) { pl.drag = null; if (dr.moved) { hoRoomRedraw(); if (isPhone()) { const [x, , w] = hoBox(dr.n); phCamHome = x + w / 2; } } return; }
  const gr = pl.ground; pl.ground = null;
  if (gr && gr.id === e.pointerId && pl.sel && e.type === 'pointerup' && Math.hypot(e.clientX - gr.c0[0], e.clientY - gr.c0[1]) < FB_DRAG) {
    const w = toWorld(pl.svg, e.clientX, e.clientY), [bw, bh] = hoSize(pl.sel); hoMoveTo(pl.sel, w.x - bw / 2, w.y - bh / 2); SFX.pop();
  }
}
// Done: save the moved spots, one 'decorate' act if anything moved, redraw, back to the dock
function hoDone(fromCleanup) {
  const pl = HO.pl; if (!pl) return; HO.pl = null;
  const svg = pl.svg; svg.removeEventListener('pointerdown', pl.down, true); svg.removeEventListener('pointermove', pl.move); svg.removeEventListener('pointerup', pl.up); svg.removeEventListener('pointercancel', pl.up);
  window.removeEventListener('keydown', pl.key, true); if (pl.obs) pl.obs.disconnect(); svg.classList.remove('ho-placing');
  const moved = Object.keys(pl.moved).filter((n) => pl.pos[n] && hoIsOut(n)).filter((n) => { const p = pl.pos[n]; if (hoIsBed(n)) { const o = S.bedAt[n]; if (o[0] === p[0] && o[1] === p[1]) return false; S.bedAt[n] = p.slice(); return true; } S.decor[n].at = p.slice(); return true; });
  busy = false;
  if (moved.length) { markDirty(); trackAct('decorate', { room: pl.room, moved: moved.length }); }
  emit('ho:place', { room: pl.room, on: false, moved }); // moved: what the player moved or put out (v2.36: the Doodle Flag then keeps the player's spot, 63_draw.js)
  if (fromCleanup || cur.mode !== 'yard') return;
  hoRoomRedraw(); const pk = $('#pack'); if (pk) { pk.innerHTML = packSVG(); bindPack(); }
  if (S.sleeping && S.place === 'house') { dogTo(...napSpot(), 0); renderDog('sleep', 'right', true); showZzz(true); }
  hoZzzSync(); phCamHome = pl.cam; if (isPhone()) camTo(phCamHome, 0.6);
  if (dock.querySelector('.ho-tray')) S.sleeping ? sleepTray() : dockIdle();
  if (moved.length) toast(pl.room === 'yard' ? tt('home.yard_just_right', 'The yard looks just right.') : tt('home.house_just_right', 'The house looks just right.'), 'good');
}

/* ---------------- popups and sheets ---------------- */
function hoFurnPop(name) {
  const D = HM_DECOR[name]; if (!D) return; const f = HO.fav[name] || {}, top = Object.keys(f).filter((id) => dogById(id)).sort((a, b) => f[b] - f[a]).slice(0, 2).map((id) => dogById(id).name);
  const fav = top.length ? tt('home.favourite_of', 'Favourite of: {names}.', { names: tlist(top) }) : tt('home.nobody_claimed', 'Nobody has claimed it yet. Give it a minute.');
  const p = openModal(esc(hoName(name)), `<div class="hm-pop"><span class="art hm-art">${hoFurnArt(name)}</span><div><p>${esc(tdata('hm_decor.' + tid(name) + '.story', D.story))}</p><p class="small ho-fav">${esc(fav)}</p></div></div>`, { cls: 'hm-decor-pop ho-furn-pop', foot: `<button class="btn" id="hoMove">${esc(tt('home.move', 'Move'))}</button><button class="btn yes" id="hmAway">${esc(tt('home.put_away', 'Put away'))}</button>` });
  $('#hoMove', p).onclick = () => { SFX.click(); closeModal(); hoPlaceStart(name); };
  $('#hmAway', p).onclick = () => { SFX.click(); closeModal(); if (hoAway(name)) hoRoomRedraw(); };
}
function hoBedsCard(b, inHouse) {
  const n = b.n, who = S.dogs.filter((d) => hoBedFor(d) === n), many = S.dogs.length > 1;
  let act;
  if (!inHouse) act = `<button class="btn yes" data-usebed="${esc(n)}">${esc(tt('home.put_in_house', 'Put in the house'))}</button>`;
  else if (many) act = `<span class="small">${esc(who.length ? tt('home.naps_here', '{n, plural, one {{names} naps here} other {{names} nap here}}', { n: who.length, names: tlist(who.map((d) => d.name)) }) : tt('home.nobody_naps', 'Nobody naps here yet'))}</span><div class="ho-bedchips" role="group" aria-label="${esc(tt('home.label_who_naps', 'Who naps on the {bed}', { bed: hoName(n) }))}">${S.dogs.map((d) => `<button class="ho-dchip" data-bedfor="${esc(d.id + '|' + n)}" aria-pressed="${who.includes(d)}" aria-label="${esc(tt('home.label_naps_on', '{name} naps on the {bed}', { name: d.name, bed: hoName(n) }))}"><span class="hd">${headSVG(d)}</span><span class="nm">${esc(d.name)}</span></button>`).join('')}</div>`;
  else act = n === S.bed ? `<span class="chip own">${esc(tt('home.in_use', 'In use'))}</span>` : `<button class="btn" data-bedfor="${esc(S.activeId + '|' + n)}">${esc(tt('home.nap_here', 'Nap here'))}</button>`;
  return `<div class="sitem"><span class="art">${art('item', n)}</span><b>${esc(hoName(n))}</b><span class="desc">${esc(tt('home.house_nap', 'House nap +{bonus}% (plus +25% indoors)', { bonus: Math.round(b.bonus * 100) }))}</span>${act}</div>`;
}

/* ---------------- shop (Barkitecture Decor and Furniture tabs) ---------------- */
// v2.26 fix batch (code review 1): a decoration of a feature that is not live yet (the four v2.26 yard toys, v226) is not sold or offered anywhere
// until its launch (yvOn, 54_visitors.js). One already owned still draws as before.
function hmLive(d) { return !d || !d.v226 || (typeof yvOn === 'function' && yvOn()); }
function hoShopItems(kind) {
  const it = (n) => { const D = HM_DECOR[n]; return { cat: kind, n, price: D.price, bond: D.bond || 1, desc: tdata('hm_decor.' + tid(n) + '.story', D.story) }; };
  const names = Object.keys(HM_DECOR).filter((n) => HM_DECOR[n].v27 && !HM_DECOR[n].fest && HM_DECOR[n].kind === kind && hmLive(HM_DECOR[n])); // v2.8: festival decorations are sold at their stall only
  if (kind === 'furniture') return names.map(it);
  return [{ head: tt('home.for_yard', 'For the yard') }].concat(names.filter((n) => hoRoomOf(n) === 'yard').map(it), [{ head: tt('home.for_house', 'For the house') }], names.filter((n) => hoRoomOf(n) === 'house').map(it));
}

/* ---------------- events, watchdog, test hook ---------------- */
on('game:ready', () => { HO.uses = {}; HO.pl = null; hoSync(); if (typeof dwFlagSettle === 'function') dwFlagSettle(); hoTidyOnce('yard'); }); // v2.36: the Doodle Flag steps off another thing first, so nothing else moves for it
on('decor:new', (o) => { const n = o && o.name; if (hoGiftSpot(n) && cur.mode === 'yard' && S.place === hoRoomOf(n)) hoRoomRedraw(); });
on('dog:added', () => setTimeout(hoSync, 0));
on('yard:enter', () => {
  hoSync(); HO.lit = isNight();
  if (S.place === 'yard' && typeof dwFlagSettle === 'function') dwFlagSettle(); // v2.36 (63_draw.js): before the tidy, so only the flag ever moves for the flag
  if ((S.place === 'yard' || S.place === 'house') && hoTidyOnce(S.place).length) hoRoomRedraw(); // v2.33 fix (overlap review S3)
  if (S.place !== 'house') HO.uses = {}; else Object.keys(HO.uses).forEach((id) => { if (id === S.activeId || !dogById(id)) { const n = HO.uses[id].name; delete HO.uses[id]; hoFurnRefresh(n); } }); // (the room is drawn already: put the piece back to empty)
  hoZzzSync(); fbPackNapFit(); if (S.place === 'house') hoFrontSync();
  const pend = HO.pending; HO.pending = null;
  if (pend && pend.room === S.place && Date.now() - pend.t < 10000) setTimeout(() => { if (cur.mode === 'yard' && S.place === pend.room && !HO.pl) hoPlaceStart(pend.name || undefined, pend.room); }, 60);
  clearInterval(HO.watch); // the idle can be dropped without idleEnd (busy, a nap): switch the front layer off then
  HO.watch = setInterval(() => { if (!S || cur.mode !== 'yard') return; const u = HO.uses[S.activeId]; if (u && (!IDLE.act || IDLE.act.name !== 'furn')) hoUseEnd(D()); }, 400);
  onCleanup(() => clearInterval(HO.watch));
});
// lit things (String Lights, Moon Lamp, Window Seat) glow after dark: redraw the room when night comes or goes
on('scene:redraw', () => {
  if (!S || cur.mode !== 'yard' || HO.pl || (S.place !== 'yard' && S.place !== 'house') || HO.lit === isNight()) return; HO.lit = isNight();
  if (hoOutIn(S.place).some((n) => HM_DECOR[n] && HM_DECOR[n].lit)) hoRoomRedraw();
});
function hoExpose() {
  if (!window.__paw) return;
  window.__paw.ho = {
    napSpot: () => napSpot(), bedFor: (id) => hoBedFor(id ? dogById(id) : (S && S.dog)), room: (n) => hoRoomOf(n), place: (n) => hoPlaceStart(n), zones: HO_ZONES, specs: HM_DECOR,
    sync: () => { hoSync(); return { bed: S.bed, bedAt: S.bedAt, bedOf: S.bedOf }; },
    get placing() { return HO.pl ? { room: HO.pl.room, sel: HO.pl.sel, moved: Object.keys(HO.pl.moved) } : null; },
    move: (n, x, y) => { if (HO.pl) return hoMoveTo(n, x, y); const p = hoClamp(n, x, y); if (hoIsBed(n)) { if (S.bedAt[n]) S.bedAt[n] = p; } else if (S.decor[n]) S.decor[n].at = p; markDirty(); hoRoomRedraw(); return p; },
    nap: (id, ms) => hoPackNap(dogById(id), ms), napping: (id) => hoNapping(dogById(id)), rugRest: (id) => hoRugRest(dogById(id)), // v2.19 fix: a pack dog's nap in its own bed
    done: () => hoDone(), select: (n) => hoSelect(n), pos: (n) => hoPos(n).slice(), box: (n) => hoBox(n), free: (id) => hoFree(dogById(id) || id),
    use: (id, name, spot) => { const d = dogById(id); if (!d) return false; if (!spot) spot = Object.keys(hoSpots(name))[0]; if (d.id !== S.activeId) return hoPackUse(d, name, spot); if (IDLE.act) { IDLE.steps = []; idleEnd(); } HO.want = { name, spot }; idleStart('furn'); return true; },
    uses: () => JSON.parse(JSON.stringify(HO.uses)), acts: () => HO.acts.slice(), hold: (on) => { HO.noPack = !!on; }, spot: (n, k) => hoSpot(n, k), spots: (n) => Object.keys(hoSpots(n)), freeSpot: (n, s, near) => hoFreeSpot(n, s, near), tidy: (all) => hoTidy('yard', !!all), tidyOnce: () => hoTidyOnce('yard'), giftSpot: (n) => hoGiftSpot(n),
    seen: (room) => hoSeenAll(room || 'yard').map((o) => ({ n: o.n, box: o.b.map(Math.round), f: +o.f.toFixed(3) })), seenMin: HO_SEEN,
    crowd: (names) => { const l = Array.isArray(names) ? names : hoOutIn('yard'); return { area: l.reduce((a, n) => a + hoArea(n), 0), s: Array.isArray(names) ? hoCrowdS(l) : hoYardS(), min: HO_CROWD_AREA, at: HO_CROWD_S }; }, // v2.34 the crowded yard
    drawBox: (n) => hoDrawAt(n, ...hoPos(n)), zone: (n) => hoZoneOf(n), yvKeep: HO_YV_KEEP, keep: (room, skip) => hoKeepBoxes(room || 'yard', skip).map((b) => b.map(Math.round)), rug: HO_RUG_NAPS
  };
}
on('game:ready', () => setTimeout(hoExpose, 0));
on('yard:enter', () => { if (!window.__paw || !window.__paw.ho || !window.__paw.ho.sync) hoExpose(); });
setTimeout(hoExpose, 0);
