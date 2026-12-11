/* ======================= v2.10 FREE TO ROAM: the roam engine (lane ROAM, V210.md sections 1 and 5) =======================
   Every dog in the scene is its own character: one <g class="rmdog" data-dog="id"> per dog in #pack, the leader too, drawn at the depth scale
   (rmScale) times its size class (v2.11.1: sizeK, 36_personality.js; rmKd / rmK) and placed by their feet in world units (viewBox 0 0 1000 600). Inside each group a .rm-at group carries
   translate(x y) scale(k) translate(-430 -500), so the art keeps its v2.9 box (DX, DY, DW, DH: feet at 430, 500) and the dog art never changes.
   The leader's group holds #dogPos / #dogArt / #dogHit / #dogFx (renderDog, the bath, tricks, the old suites), and dogTo() moves it here.
   Pack dogs wander, sit, sniff, nap and ask for pets by their breed personality (persOf, 36_personality.js); the leader does the same through
   the idle system (16_voices_idle.js idles 'roam' and 'ask'). Positions are not saved. Under the test harness the dogs only walk on their own
   when a suite sets prefs.rmTest (the older suites measure still scenes). Test hook: window.__paw.rm. */
const RM = { paused: new Set(), d: {}, place: '', no: null, noAt: 0, raf: 0, lead: null, tickAt: 0, order: '', t0: 0, petT: {}, askAt: 0, cam: 0 };
const RM_BASE = 0.88; // rmScale at feet y 500: the v2.10 one size (the leader's v2.9 size was 1; four dogs fit the yard at 0.88). v2.11.1: each dog is drawn at rmScale(y) x sizeK(d) = x 1.25 growth x its class (small 0.72, medium 0.86, big 1), V2111.md section 2
const RM_DEPTH = 0.0012; // a dog further back is a little smaller: y 400 = 0.88 of the base, y 590 = 1.1
// feet y band per place [back line, front line] (V210.md section 5.2, tuned on screenshots); x is always 60 to 940
const RM_ZONES = { yard: [404, 590], house: [414, 590], square: [414, 590], cafe: [414, 590], vet: [414, 590], salon: [410, 590], hilltop: [410, 590], park: [410, 590], woods: [410, 590], market: [452, 585], dogpark: [410, 590], pier: [410, 588], river: [452, 588], beach: [452, 588], fujihill: [424, 588],
  shibuya: [426, 588], yoyogi: [422, 590], asakusa: [432, 588], ueno: [426, 588], tokyotower: [430, 588], odaiba: [434, 588], default: [424, 588] }; // v2.11 Tokyo (TRAVEL, tuned on the world D / E art)
const RM_ZONES_PH = { yard: [424, 594], fmarket: [478, 590] };
const RM_TAP = [-88, -170, 176, 180]; // every dog's tap rect around its feet at scale 1 (DX + 44, DY + 35, DW - 88, 180): the drawn body, so four dogs fit
const RM_WALK = 150, RM_RUN = 360; // world units a second
const RM_CROP = 700, RM_WIDEN = 1.3; // the phone crop in world units (section 5.2): at most 700, and at most 1.3 x the v2.9 crop, so the props' 48 px tap rects keep clear of the dog
const RM_OUT = ['yard', 'park', 'beach', 'hilltop', 'dogpark', 'woods', 'pier', 'river', 'fujihill', 'square', 'shibuya', 'yoyogi', 'asakusa', 'ueno', 'tokyotower', 'odaiba']; // v2.11: the six Tokyo places
const rmWander = () => !navigator.webdriver || !!prefs.rmTest; // autonomous walking (the harness pins it off unless a suite asks)
// v2.15: the scene the roam runs in: the yard scene (cur.mode 'yard', every place) and Kibble Corner's street (cur.mode 'market') once it has the deep floor (grOn)
function rmScene() { return cur.mode === 'yard' || (cur.mode === 'market' && grOn()); }
function rmOn() { return !!S && rmScene() && RM.paused.size === 0; } // roaming runs now (the scene is up and nothing holds it)
// the autonomous part may act now: walks, asks, ambient lines (never during ball play, photo mode, a modal, training or the pinned test pose)
function rmFree() { return rmOn() && rmWander() && !!$('#pack') && modal.hidden && !(typeof blOn === 'function' && blOn()) && !(typeof phActive === 'function' && phActive()) && !idlePin && !TRN && !curling && !(typeof FS === 'object' && FS && FS.walking); }
function rmDogs() { if (!S || !S.dogs) return []; return [D()].concat(others().slice(0, 3).filter((d) => !hmMumIn(d))); } // every dog drawn in this scene, the leader first
function rmZoneOf(place) { if (grOn(place)) return grZone(place); const z = (isPhone() && RM_ZONES_PH[place]) || RM_ZONES[place] || RM_ZONES.default; return { y0: z[0], y1: z[1], x0: 60, x1: 940 }; }
function rmZone(place) { const p = place || (S && S.place) || 'yard', z = rmZoneOf(p); z.no = (S && p === S.place && RM.no ? RM.no : rmStaticNo(p)).map((b) => b.slice(0, 4)); return z; } // section 5.2
function rmScale(y) { if (grOn()) return RM_BASE * grScale(S.place, y == null ? 500 : y); return RM_BASE * clamp(1 + ((y == null ? 500 : y) - 500) * RM_DEPTH, 0.86, 1.12); } // the depth scale at feet y (a big dog; rmKd adds the size class)
function rmSt(d) { let r = RM.d[d.id]; if (!r) r = RM.d[d.id] = { x: 430, y: 500, face: 'right', k: null, tw: null, hx: 430, hy: 500, seeded: false, fix: false, q: null, qAt: 0, hold: 0, ask: 0, drawn: '', sz: 1, nosz: false }; r.sz = sizeK(d); return r; }
// v2.11.1 sizes: r.k and the walk tweens hold the base scale (depth, or a size fitted to a prop); the size class multiplies it when drawn and measured.
// nosz: the leader on the old fixed stage (the bath tub, rmLegacyTo off the scene) keeps the stage size
const rmSz = (r) => (r.nosz ? 1 : r.sz || 1);
const rmKb = (r) => (r.k != null ? r.k : rmScale(r.y));
const rmK = (r) => rmKb(r) * rmSz(r);
const rmKd = (d, y) => rmScale(y) * rmSz(rmSt(d)); // dog d's drawn scale with its feet at y
const rmPropK = (s) => s / SIZE_GROW; // a size fitted to a prop (nap door, bed, bench, sofa, chair) as a base scale: drawn at s x the class, without the growth
function rmLeadPose() { return (dogKey || 'idle|right').split('|'); }
function rmPos(d) { if (!d) return null; const r = rmSt(d), lead = d === D(); return { x: r.x, y: r.y, face: lead ? rmLeadPose()[1] || r.face : r.face, sc: rmK(r), pose: lead ? rmLeadPose()[0] || 'idle' : rmPackPose(d) }; } // feet in world units
function rmEl(d) { return d ? document.querySelector(`#view [data-dog="${esc(d.id)}"]`) : null; } // the dog's <g data-dog> in the scene
function rmXf(r) { return `translate(${f1(r.x)} ${f1(r.y - (r.lift || 0))}) scale(${rmK(r).toFixed(3)}) translate(-430 -500)`; }
const rmTapBox = (x, y, k) => [x + RM_TAP[0] * k, y + RM_TAP[1] * k, RM_TAP[2] * k, RM_TAP[3] * k];
const rmOver = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));

/* ---------------- no-go boxes (section 5.2) ---------------- */
// before the scene exists: the bowl and the dog house. Once it is up, rmScan reads every tappable thing from the live DOM.
// scenery a dog must not stand in (feet only; its tap rect may cover it): the Town Square fountain basin
// Winter Market fixes: the Festive Market's stall boards (PawArt.FM_STALL_SIGNS: [x, y, w], board y to y + 28) keep every dog's feet off (rmHard);
// phone review: on a phone its drawn body mostly off too (rmSoft, RM_BOARD; the dogs stand in the front, RM_ZONES_PH.fmarket), a cost when nothing is free (rmLeastAt)
const RM_SCENERY = { square: [[20, 400, 222, 92, 'scene']], fmarket: [[117, 386, 96, 28, 'board'], [452, 386, 96, 28, 'board'], [787, 386, 96, 28, 'board'], [300, 428, 70, 28, 'board'], [632, 428, 70, 28, 'board']] };
// the leader's spot on entering a place (default the v2.9 spot, feet at 430, 500); the Festive Market: the open snow in front, between the homes stand and the treats cart
const RM_LEAD = { fmarket: [500, 586] };
// a stall board and a dog's drawn body (rmSoft, phones): the tap rect's width (RM_TAP x rmKd) and the drawing's height over the feet (the tallest pose, sit,
// measures 148 at scale 1; RM_TAP's top, 170, is the art box), and how much of the board it may cover (30%, the phone review's "covered"). On a phone the dogs
// stand in the market front (RM_ZONES_PH.fmarket, a grid row at y 590, where even a big dog's head stays under a back board). Not on desktop: there the bowl and
// the place buttons stand in that front and a big dog would find no spot at all
const RM_BOARD = [148, 0.3];
const rmBoardBox = (x, y, k) => [x + RM_TAP[0] * k, y - RM_BOARD[0] * k, RM_TAP[2] * k, (RM_BOARD[0] + 10) * k];
const GR_SCENERY = { square: [[20, 428, 184, 64, 'scene']] }; // v2.15: a grOn square's fountain rim (the deep floor's fountain stands further back)
const rmScenery = (place) => (grOn(place) && GR_SCENERY[place]) || RM_SCENERY[place] || [];
function rmStaticNo(place) { const l = (grOn(place) ? [] : [[205, 462, 90, 90, 'bowl']]).concat(rmScenery(place)); if (place === 'yard' && !grOn(place)) l.push([620, 330, 240, 200, 'house']); if (grOn(place)) grNo(place).forEach((b) => l.push(b)); return l; }
function rmWorldBox(svg, M, el) {
  const r = el.getBoundingClientRect(); if (!r.width || !r.height) return null;
  const a = new DOMPoint(r.left, r.top).matrixTransform(M), b = new DOMPoint(r.right, r.bottom).matrixTransform(M);
  return [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)];
}
// a seasonal decoration (a festival item: fest in HM_DECOR, the Halloween 2026 ones; tag 'fest') keeps every dog's tap rect off it, as the seasonal props do
const rmFestDecor = (el) => { const n = el.closest('[data-decor]').dataset.decor; return !!(HM_DECOR[n] && HM_DECOR[n].fest); };
const RM_TUB_SUDS = 40; // the suds and the dog in the tub stand this far above the tub's rim (world units)
function rmScan() {
  RM.noAt = performance.now() + 3000; const svg = $('#view > svg.world'); if (!svg || !svg.getScreenCTM()) { RM.no = null; return; }
  const M = svg.getScreenCTM().inverse(), out = [];
  const Q = '.hot, [data-hot], [data-shop], [data-decor], [data-drift], [data-pile], [role="button"], .fs-hit, #mailboxG';
  svg.querySelectorAll(Q).forEach((el) => {
    if (el.closest('#pack, #fx, #ballLayer, #zzz, #fbPackBowls, #dcVis') || el.parentElement.closest(Q) || grGameEl(el)) return; // dogs are not no-go, and a nested hot thing is covered by its parent
    const b = rmWorldBox(svg, M, el); if (b && b[2] > 4 && b[3] > 4 && b[1] < 600 && b[1] + b[3] > 0) out.push(b.concat(el.closest('[data-decor]') ? (rmFestDecor(el) ? 'fest' : 'decor') : el.closest('[data-drift], [data-pile], #wnDogG, #hwPopG') ? 'prop' : el.closest('[data-fmstall]') ? 'stall' : el.id || el.dataset.hot || el.dataset.shop || 'hot'));
  });
  [...(($('#placeBtns') || {}).children || [])].concat([$('#phPeek'), $('#rmLookL'), $('#rmLookR')]).forEach((el) => { if (!el || el.hidden) return; const b = rmWorldBox(svg, M, el); if (b && b[1] < 600) out.push(b.concat('btn')); });
  const vt = svg.querySelector('#visitorG .vtag rect'), vb = vt && rmWorldBox(svg, M, vt); if (vb) out.push(vb.concat('vtag')); // v2.11.1: the visiting pup's name tag keeps readable next to the grown dogs (a small box of its own: at most 8% covered)
  svg.querySelectorAll('.dcvis:not([style*="none"]) .dc-tag > rect').forEach((el) => { const b = rmWorldBox(svg, M, el); if (b && b[1] < 600) out.push(b.concat('dctag')); }); // v2.12 LAYOUT: the Dog Card visitors' "visitor" tags, the same rule (40_dogcards.js dcOk ignores them for the visitors themselves)
  if (S.place === 'yard' && !grOn() && !out.some((b) => b[4] === 'houseG')) out.push([620, 330, 240, 200, 'house']);
  rmScenery(S.place).forEach((b) => out.push(b.slice()));
  if (grOn()) grNo().forEach((b) => out.push(b)); // v2.15: the floor props' feet boxes (PawArt.FLOOR, 43_ground.js)
  grBackNo(svg, M, out); // v2.19 fix: indoors, the floor behind and beside the placed beds, furniture and decorations (43_ground.js)
  // overlap review N5 (24 Nov 2026): in the bath a pack dog lay pressed against the tub (a Great Dane's nose in the suds at 360): the tub's drawing
  // and the suds over it are a prop (no tap rect on it, 37_roam.js rmSoft), so the others wait a step away
  if (cur.mode === 'bath') { const tub = svg.querySelector('#tubG svg'); let tb = null; [...(tub ? tub.children : [])].forEach((c) => { const b = rmWorldBox(svg, M, c); if (b) tb = tb ? [Math.min(tb[0], b[0]), Math.min(tb[1], b[1]), Math.max(tb[0] + tb[2], b[0] + b[2]) - Math.min(tb[0], b[0]), Math.max(tb[1] + tb[3], b[1] + b[3]) - Math.min(tb[1], b[1])] : b; }); if (tb) out.push([tb[0], tb[1] - RM_TUB_SUDS, tb[2], tb[3] + RM_TUB_SUDS, 'prop']); }
  RM.no = out; RM.keep = rmKeepScan(svg, M);
}
/* keep clear (overlap review S2, 24 Nov 2026): a dog resting in front of the mailbox hid it and its new-letter badge (the deep yard sorts the
   mailbox with the dogs and keeps only its feet box, so nothing kept the drawn body off it). RM.keep, on the deep yard: the mailbox's drawn box (its
   tap rect) and the front door and its step (RM_DOOR, as HO_KEEP.yard). No resting spot covers them (rmOk, rmLeastAt, the FLOOR spot acts:
   43_ground.js grSpotSteps sniffs the mailbox from its side); a dog may walk past; a pack dog that ends up on one anyway walks off (rmPackAct, rmStep) */
const RM_DOOR = [140, 288, 60, 118], RM_KEEP_MAX = 0.04; // the most of a keep-clear box a resting dog's tap rect and head may cover
function rmKeepScan(svg, M) { // the deep yard only (the old flat yard of the harness draws the mailbox behind every dog, a soft box in RM.no)
  if (!S || S.place !== 'yard' || !grOn('yard')) return [];
  const out = [], mb = svg.querySelector('#mailboxG > rect'), b = mb && rmWorldBox(svg, M, mb);
  if (b && b[2] > 4 && b[3] > 4) out.push(b.concat('mailbox'));
  return out.concat([RM_DOOR.concat('door')]);
}
// dog d (its whole drawing in every resting pose, either way it faces: psBody less nothing) or any dog (its tap rect and head, as rmSoft) at x, y
function rmKeepHit(x, y, k, d) {
  const L = S && S.place === 'yard' && RM.keep || []; if (!L.length) return false;
  const T = rmTapBox(x, y, k), Th = [T[0], T[1] - T[3] / 6, T[2], T[3] * 7 / 6], A = d ? rmArtBox(d, x, y, k) : null;
  return L.some((b) => rmOver(Th, b) > b[2] * b[3] * RM_KEEP_MAX || (A && rmOver(A, b) > b[2] * b[3] * RM_KEEP_MAX));
}
const rmArtBox = (d, x, y, k) => { const e = psBody(d).e, w = (e[2] - e[0]) * PS_IN / (1 - 2 * PS_IN), h = (e[3] - e[1]) * PS_IN / (1 - PS_IN); return [x + k * (e[0] - w), y + k * (e[1] - h), k * (e[2] - e[0] + 2 * w), k * (e[3] - e[1] + h)]; }; // psBody's box with its tail and ears back on
// a pack dog that stands, sits or lies over the mailbox or the door now (not while it walks or runs an act)
function rmKeepOn(d) { const r = rmSt(d); return !!r.seeded && !r.tw && !r.q && !r.fix && rmKeepHit(r.x, r.y, rmK(r), d); }
// the feet (hard: never) and the tap rect (soft) against the no-go boxes. Soft: the tap rect covers no small tappable thing, no more than 40% of a bigger
// one and never its middle, a decoration no more than 10%, a seasonal prop (a snow drift, a leaf pile) not at all (only huge scenery like a shop front keeps just the feet out), and a dog standing behind a prop on the floor (its feet
// above the prop's base) keeps its body off it (at most a fifth of its width), or it would be drawn in front of the prop it stands behind
const RM_HUGE = 70000;
function rmBoxes() { return RM.no || rmStaticNo(S.place); }
function rmHard(x, y) { return rmBoxes().some((b) => b[4] !== 'dctag' && x > b[0] - 8 && x < b[0] + b[2] + 8 && y > b[1] - 8 && y < b[1] + b[3] + 8); } // a Dog Card visitor's tag is soft only (rmSoft: at most 8% covered)
function rmSoft(x, y, k, flat) { // flat: no depth rule (the last fallback when nothing else is free)
  const T = rmTapBox(x, y, k), y0 = rmZoneOf(S.place).y0, Th = [T[0], T[1] - T[3] / 6, T[2], T[3] * 7 / 6]; // v2.11.1: against a tappable thing, the drawing's head and ears (up to 30 units over the tap rect at scale 1) catch taps too
  for (const b of rmBoxes()) {
    if (b[4] === 'floor') continue; // v2.15: a floor prop is sorted with the dogs (43_ground.js grDepth): its box keeps only the feet out (rmHard)
    const A = b[2] * b[3], base = b[1] + b[3];
    if (!flat && b[4] !== 'btn' && A < RM_HUGE && base > y0 && y < base && T[1] < base && Math.min(T[0] + T[2], b[0] + b[2] - 6) - Math.max(T[0], b[0] + 6) > T[2] * 0.2 && T[1] + T[3] > b[1]) return true; // a fifth of its width over the prop
    if (b[4] === 'board') { if (isPhone() && rmOver(rmBoardBox(x, y, k), b) > A * RM_BOARD[1]) return true; continue; } // phone review: on a phone a stall board keeps the dog's drawn body off (a tap there would pet the dog)
    if (b[4] === 'scene' || A >= RM_HUGE) continue;
    if (b[4] === 'stall' && A >= 15000) { if (rmOver(Th, b) && Th[1] < b[1] + b[3] / 4) return true; continue; } // a Festive Market stall (a shop front): a dog in front keeps off its awning and sign (the top quarter), so big dogs fit in front too // a Festive Market stall board keeps only the feet out (rmHard); covering it is a cost in rmLeastAt
    const pr = b[4] === 'prop' || b[4] === 'decor' || b[4] === 'fest', U = pr ? T : Th, o = rmOver(U, pr ? [b[0] - 3, b[1] - 3, b[2] + 6, b[3] + 6] : b); if (!o) continue;
    if (pr ? o > (b[4] === 'decor' ? A * 0.1 : 0) : A < 15000 ? o > A * 0.08 : o > A * 0.4 || (b[0] + b[2] / 2 > U[0] && b[0] + b[2] / 2 < U[0] + U[2] && b[1] + b[3] / 2 > U[1] && b[1] + b[3] / 2 < U[1] + U[3])) return true;
  }
  return false;
}
// where a dog is headed (its feet and scale), the leader by its own spot while it runs an errand (the bowl, the bath)
function rmDest(o) { const r = rmSt(o), w = r.tw; if (o === D() && r.away) return [r.hx, r.hy, rmScale(r.hy) * (r.sz || 1)]; if (!w) return [r.x, r.y, rmK(r)]; const e = w.end || [w.x1, w.y1]; return [e[0], e[1], (w.k1 != null ? w.k1 : r.k != null && r.fix ? r.k : rmScale(e[1])) * rmSz(r)]; }
// may dog d stand with its feet at x, y (scale k)? In the zone, rmHard and rmSoft clear, and the other dogs: their bodies apart (psClash: strict, no
// more than PS_MAX of the smaller body; the looser levels also a clear stagger, the dog behind showing all but its legs), nobody overlaps the leader
// over 15% of its tap rect (in front: its #dogHit stays tappable; behind: the leader would hide it), and the dogs in front of a dog never cover more
// than 45% of its tap rect together (no clumps where one dog disappears). Pack spacing (24 Nov 2026): the bodies replaced the old rule of 30% (50%)
// of the tap rects, which let a dog lie across another; the leader counts where it is on an errand (a nap at the door, the bowl) too
function rmOk(d, x, y, k, strict) {
  const z = rmZoneOf(S.place); if (y < z.y0 || y > z.y1 || x < z.x0 || x > z.x1) return false; if (z.poly && !grIn(z.poly, x, y)) return false; // v2.15: the floor polygon
  const T = rmTapBox(x, y, k); if (T[0] < 4 || T[0] + T[2] > (z.W || 1000) - 4) return false;
  const loose = strict === 'loose'; if (rmHard(x, y) || rmSoft(x, y, k, loose) || rmKeepHit(x, y, k, d)) return false;
  const most = strict === true ? 0 : 1, ll = strict === false || loose ? 0.3 : 0.15, A = T[2] * T[3], L = D(); let front = 0;
  for (const o of rmDogs()) {
    if (o === d || !rmSt(o).seeded) continue;
    for (const [ox, oy, ok] of psHolds(o)) {
      if (psClash(d, x, y, k, o, ox, oy, ok) > most) return false;
      const U = rmTapBox(ox, oy, ok), v = rmOver(T, U); if (!v) continue;
      if ((o === L && v > U[2] * U[3] * ll) || (d === L && v > A * ll)) return false;
      if (oy >= y) front += v;
    }
  }
  return loose || front <= A * 0.45;
}
/* ---------------- pack spacing (24 Nov 2026, the owner: "no overlapping") ----------------
   A dog's body is its drawing less its tail and ears: PS_IN of the width off each side and of the height off the top, in every resting pose it
   takes on a spot (PS_POSES, both ways it may face), measured once per look off screen (psBody, as frMeasure and slReachU do). Two dogs clash
   (psClash) when their bodies overlap by more than PS_MAX of the smaller one's smallest pose: 0 apart, 1 a clear stagger (the dog behind at least
   PS_ROW further back, only the bottom PS_LEGS of its body behind the one in front: the yard's depth draws it higher and smaller), 2 on top of
   each other. Spots (rmOk), the last fallback (rmLeastAt), my leader's own idle moves (psIdleSafe) and a pack dog's nap at the door (psNapAt)
   keep to it. A walk past another dog is fine. */
const PS_POSES = ['idle', 'sit', 'down', 'sleep', 'happy', 'scratch', 'bow', 'sniff'], PS_IN = 0.15, PS_MAX = 0.12, PS_ROW = 30, PS_LEGS = 0.3, PS_MEMO = new Map();
function psBody(d) {
  let key = d.key; try { key += '|' + JSON.stringify(dogOpts(d, wetOpt(d, { outfit: outfitOf(d) }))); } catch (e) { /* the breed only */ }
  const m = PS_MEMO.get(key); if (m) return m;
  const svg = $('#view > svg.world'), fb = { e: [-88, -150, 88, 0], a: 176 * 120, h: 80 }; if (!svg) return fb; // before the scene: about the tap rect
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'g'); t.setAttribute('visibility', 'hidden'); t.setAttribute('aria-hidden', 'true'); svg.appendChild(t);
  let e = null, a = 1e9, h = 1e9;
  PS_POSES.forEach((pose) => {
    let s = ''; try { s = dogSVG(d, wetOpt(d, { pose, outfit: outfitOf(d), facing: 'right' })); } catch (er) { s = ''; } if (!s) return;
    t.innerHTML = place(s, DX, DY, DW, DH); let b = null; try { b = t.getBBox(); } catch (er) { b = null; } if (!b || b.width < 2) return;
    const w = b.width * PS_IN, B = [b.x + w - 430, b.y + b.height * PS_IN - 500, b.x + b.width - w - 430, b.y + b.height - 500];
    e = e ? [Math.min(e[0], B[0], -B[2]), Math.min(e[1], B[1]), Math.max(e[2], B[2], -B[0]), Math.max(e[3], B[3])] : [Math.min(B[0], -B[2]), B[1], Math.max(B[2], -B[0]), B[3]]; // either way it faces (the art flips round its feet)
    a = Math.min(a, (B[2] - B[0]) * (B[3] - B[1])); h = Math.min(h, B[3] - B[1]);
  });
  t.remove(); if (!e) return fb;
  const r = { e, a, h }; PS_MEMO.set(key, r); if (PS_MEMO.size > 200) PS_MEMO.delete(PS_MEMO.keys().next().value); return r;
}
const psBox = (d, x, y, k) => { const e = psBody(d).e; return [x + k * e[0], y + k * e[1], x + k * e[2], y + k * e[3]]; };
function psClash(a, xa, ya, ka, b, xb, yb, kb) {
  const A = psBox(a, xa, ya, ka), B = psBox(b, xb, yb, kb), ix = Math.min(A[2], B[2]) - Math.max(A[0], B[0]), iy0 = Math.max(A[1], B[1]), iy = Math.min(A[3], B[3]) - iy0;
  if (ix <= 1 || iy <= 1 || ix * iy <= PS_MAX * Math.min(psBody(a).a * ka * ka, psBody(b).a * kb * kb)) return 0;
  if (Math.abs(ya - yb) < PS_ROW) return 2;
  const [bk, kk, Bb] = ya < yb ? [a, ka, A] : [b, kb, B];
  return iy0 >= Bb[3] - PS_LEGS * psBody(bk).h * kk ? 1 : 2;
}
// where dog o stands or will stand: its destination (rmDest), and my leader on an errand also where it is now and where that errand takes it
function psHolds(o) {
  const h = [rmDest(o)], r = rmSt(o);
  if (o === D() && r.away) { if (r.tw) { const w = r.tw, e = w.end || [w.x1, w.y1]; h.push([e[0], e[1], (w.k1 != null ? w.k1 : rmScale(e[1])) * rmSz(r)]); } else h.push([r.x, r.y, rmK(r)]); }
  return h;
}
// dog d on top of another dog with its feet at x, y (scale k)
const psOver = (d, x, y, k) => rmDogs().some((o) => o !== d && rmSt(o).seeded && psHolds(o).some((p) => psClash(d, x, y, k, o, p[0], p[1], p[2]) > 1));
// my leader's idle moves that would end on another dog (the nap at the door, the bowl, a sniff, zoomies, a mutt's lie-down): a nap where it
// stands (when it fits there), else a sit where it stands. The roam idles pick their spots with rmOk already
function psIdleSafe(steps) {
  const d = D(); if (!Array.isArray(steps) || !d || !S || !rmScene() || rmDogs().length < 2) return steps;
  const r = rmSt(d), sz = rmSz(r); let nap = false;
  const bad = steps.some((st) => {
    if (!st || !st.move) return false;
    const [tx, ty, sc] = st.move; if (!tx && !ty && sc === 1) return false; // back home: its own spot (the pack keeps off it)
    const X = 430 * sc + tx, Y = 500 * sc + ty;
    if (!psOver(d, X, Y, (sc === 1 ? rmScale(Y) : rmPropK(sc)) * sz)) return false;
    nap = steps.some((q) => q && q.zzz); return true;
  });
  if (!bad) return steps;
  if (nap && !psOver(d, r.x, r.y, rmK(r))) return [{ pose: 'down', fb: 'sit', facing: r.face || 'right', ms: 1200 * IDLE.speed }, { pose: 'sleep', facing: r.face || 'right', ms: RINT(15000, 40000) * IDLE.speed, zzz: true }];
  return [{ pose: 'sit', fb: 'idle', facing: r.face || 'right', ms: 4000 * IDLE.speed }];
}
if (typeof idleSteps === 'function') { const psIdle0 = idleSteps; idleSteps = function () { const st = psIdle0.apply(this, arguments); try { return psIdleSafe(st); } catch (e) { return st; } }; } // eslint-disable-line no-func-assign
// a pack dog's nap at the dog-house door (rmFixed): the door when no dog that stays put lies or stands there (my leader, a dog napping or on its
// spot), else beside it, as near as there is room. A roaming dog at the door steps off for the napper (rmValidate: the napper's spot is its hold)
function psNapAt(d, nz, i) {
  const k = rmPropK(nz[2]) * rmSz(rmSt(d)), base = [nz[0] + [-36, 36, 0][i % 3], nz[1]];
  if (!rmSt(d).seeded || !$('#view > svg.world')) return base;
  const still = (o) => o === D() || o.sleeping || rmSt(o).fix;
  const free = (x, y, door) => (door || !rmHard(x, y)) && !rmDogs().some((o) => o !== d && still(o) && rmSt(o).seeded && psHolds(o).some((p) => psClash(d, x, y, k, o, p[0], p[1], p[2]) > 1));
  if (free(nz[0], nz[1], true)) return [nz[0], nz[1]]; // the doorway is inside the house's no-go box (it always was): only the dogs count there
  for (const dx of [-140, 140, -280, 200, -420]) for (const dy of [24, 50]) { const x = nz[0] + dx, y = nz[1] + dy; if (x > 70 && x < 930 && free(x, y)) return [x, y]; }
  return base;
}
// every free spot, each level looser than the last: strict, the dogs a little closer (false), and 'loose': no depth rule, the dogs only 50% apart
// (four decorations out can leave nothing else), then the least crowded spot. The feet keep out of every box at every level
function rmCandsAny(d) { for (const lv of [true, false, 'loose']) { const c = rmCands(d, lv); if (c.length) return c; } const p = rmLeast(d); return p ? [p] : []; }
// when no level has a free spot (a small yard, four dogs, four decorations out): the spot that covers the least of the props, the small tappable
// things and the other dogs (the leader counts three times), the feet still out of every box
// v2.11.1: a spot whose tap rect would cover a hot spot, a place button or the bowl (rmSoft, flat) is only taken when every spot does
// pack spacing (24 Nov 2026): first a spot on top of no other dog (it may stand in front of a decoration or a prop: a dog on a dog is worse),
// only then the old least-covering spot
// A yard full of decorations can leave no such ground at all (20 out at 360 px: about 75 spots of the grid, three dogs fill them): then the
// dog may stand on a decoration's ground, in front of it, before it stands on a dog ('decor': the house, the bowl, the mailbox, the garden
// and the buttons stay hard)
function rmLeast(d, x0, y0) { return rmLeastAt(d, x0, y0, true, true) || rmLeastAt(d, x0, y0, false, true) || rmLeastAt(d, x0, y0, false, 'decor') || rmLeastAt(d, x0, y0, true) || rmLeastAt(d, x0, y0, false); }
const RM_DECOR_FLOOR = ['decor', 'fest', 'prop'];
function rmHardLite(x, y) { return rmBoxes().some((b) => b[4] !== 'dctag' && !RM_DECOR_FLOOR.includes(b[4]) && x > b[0] - 8 && x < b[0] + b[2] + 8 && y > b[1] - 8 && y < b[1] + b[3] + 8); }
function rmLeastAt(d, x0, y0, clear, apart) {
  const z = rmZoneOf(S.place), L = D(), W = rmCropWin(); let best = null, bv = 1e9; // W: phones (v2.12), a spot the crop cuts costs a little (a whole tap rect off screen as much as covering 60% of a pack dog: stacking is worse)
  for (let y = z.y0; y <= z.y1; y += 14) for (let x = z.x0; x <= z.x1; x += 20) {
    if ((apart === 'decor' ? rmHardLite(x, y) : rmHard(x, y)) || (z.poly && !grIn(z.poly, x, y))) continue; const k = rmKd(d, y), T = rmTapBox(x, y, k), A = T[2] * T[3]; if (T[0] < 4 || T[0] + T[2] > (z.W || 1000) - 4 || (clear && rmSoft(x, y, k, true)) || (apart && psOver(d, x, y, k))) continue; let v = 0;
    rmBoxes().forEach((b) => { const Ab = b[2] * b[3]; if (b[4] === 'scene' || Ab >= RM_HUGE) return; if (b[4] === 'board') { v += 6 * rmOver(rmBoardBox(x, y, k), b) / Ab; return; } const o = rmOver(T, b); if (o) v += (o / Ab) * (b[4] === 'prop' || b[4] === 'decor' || b[4] === 'fest' || Ab < 15000 ? 3 : 1) + (b[4] === 'fest' ? 3 : 0); }); // a seasonal decoration costs more than standing on a pack dog; a stall board by how much of it the dog's body covers (all of it: 6)
    rmDogs().forEach((o) => { if (o === d || !rmSt(o).seeded) return; const [ox, oy, ok] = rmDest(o), w = rmOver(T, rmTapBox(ox, oy, ok)) / A; if (w) v += w * (o === L ? 3 : 1); psHolds(o).forEach((p) => { const c = psClash(d, x, y, k, o, p[0], p[1], p[2]); if (c) v += c > 1 ? 4 : 0.3; }); }); // pack spacing: on top of a dog costs more than anything but a seasonal prop
    if (W) v += 0.6 * (Math.max(0, W[0] - T[0]) + Math.max(0, T[0] + T[2] - W[1])) / T[2];
    if (rmKeepHit(x, y, k, d)) { if (clear) continue; v += 6; } // keep clear (S2): over the mailbox or the door costs more than standing on a dog
    if (x0 != null) v += Math.hypot(x - x0, y - y0) / 5000; if (v < bv) { bv = v; best = [x, y]; }
  }
  return best;
}
function rmCands(d, strict) { const z = rmZoneOf(S.place), out = []; for (let y = z.y0; y <= z.y1; y += 14) for (let x = z.x0; x <= z.x1; x += 20) if (rmOk(d, x, y, rmKd(d, y), strict)) out.push([x, y]); return out; }
/* v2.12 LAYOUT: phones. With ten big dogs a pack of four often stood half off the crop (the old rule only weighted the feet against an 84-unit
   margin). Every spot a dog picks on a phone (the first placement, rmPick, the front spot, the nearest free spot, zoomies) now keeps its whole tap rect
   inside the home crop while any level has such a spot, rmValidate moves a dog the crop cuts, and rmPick and the first placement spread the dogs apart
   (less tap rect overlap weighs more). The look chips count a dog whose tap rect the crop cuts. Desktop is unchanged. */
function rmCropWin() { // the home crop in world x on a phone (where the camera rests), null on desktop
  if (!isPhone() || !S || !rmScene() || grWide()) return null; const w = Math.min(1000, rmCropW()), h = w / 2, c = clamp(typeof phHomeCx === 'number' ? phHomeCx : 358, h, 1000 - h); return [c - h, c + h]; // v2.15: a wide place's camera follows the pack (43_ground.js), no home crop
}
const rmInWin = (x, k, W) => !W || (x + RM_TAP[0] * k >= W[0] + 6 && x + (RM_TAP[0] + RM_TAP[2]) * k <= W[1] - 6); // the whole tap rect (feet x, scale k) inside window W
const rmWinOnly = (d, l, W) => (W ? l.filter((p) => rmInWin(p[0], rmKd(d, p[1]), W)) : l);
function rmCandsCrop(d) { const W = rmCropWin(); if (W) for (const lv of [true, false, 'loose']) { const c = rmWinOnly(d, rmCands(d, lv), W); if (c.length) return c; } return rmCandsAny(d); } // phones: the strictest level with a spot inside the crop
function rmOvFrac(d, x, y, k) { const T = rmTapBox(x, y, k), A = T[2] * T[3]; let v = 0; rmDogs().forEach((o) => { if (o === d || !rmSt(o).seeded) return; const [ox, oy, ok] = rmDest(o); v += rmOver(T, rmTapBox(ox, oy, ok)) / A; }); return v; } // how much of the other dogs this spot's tap rect covers
// spot kinds (section 5.2): open, shade, edge, gate, bowl, dig, front, sun (bed is the nap spots, handled by the nap itself)
function rmTags(x, y) {
  if (grOn()) return grTags(x, y); // v2.15: by where on the deep floor, and the place's own spots
  const z = rmZoneOf(S.place), out = RM_OUT.includes(S.place), t = [];
  if (x >= 290 && x <= 710) t.push('open'); if (x < 236 || x > 764) t.push('edge'); if (y >= z.y1 - 34) t.push('front'); if (y <= z.y0 + 44) t.push('shade');
  if (S.place === 'yard' ? x < 190 : x < 170 || x > 830) t.push('gate'); if (Math.hypot(x - 250, y - 507) < 210) t.push('bowl');
  if (GRASSY.includes(S.place) && y < z.y1 - 20) t.push('dig'); if (out && !isNight() && x >= 260 && x <= 740) t.push('sun');
  return t;
}
// a spot for dog d: like = spot kinds it likes, near = [x, y] to stay close to, far = keep away from the front (aloof)
function rmPick(d, o = {}) {
  const W = rmCropWin(), c = W ? rmCandsCrop(d) : rmCandsAny(d); if (!c.length) return null; // phones (v2.12): spots inside the crop
  const r = rmSt(d), like = o.like || persOf(d).spots || [], vb = isPhone() && $('#view > svg.world') ? $('#view > svg.world').viewBox.baseVal : null;
  const w = c.map(([x, y]) => {
    const tg = rmTags(x, y), dist = Math.hypot(x - r.x, y - r.y); let v = 1;
    like.forEach((k) => { if (tg.includes(k)) v *= o.like ? 6 : 2.5; });
    if (o.near) v *= 1 / (1 + Math.hypot(x - o.near[0], y - o.near[1]) / 60);
    if (dist < 60) v *= 0.15; else if (dist > 520) v *= 0.4;
    if (vb && vb.width && (x < vb.x + 84 || x > vb.x + vb.width - 84)) v *= 0.12; // phones: mostly inside the crop on screen (the look chips find the others)
    if (W) v /= 1 + 5 * rmOvFrac(d, x, y, rmKd(d, y)); // phones (v2.12): the big dogs spread out (a spot covering less of the others weighs more)
    return v;
  });
  let s = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < c.length; i++) { s -= w[i]; if (s <= 0) return c[i]; } return c[c.length - 1];
}
// the nearest free spot to x, y (a dog that stands somewhere it should not, or the front for a petted dog)
function rmNear(d, x, y, strict, W) { const c = rmWinOnly(d, rmCands(d, strict), W); if (!c.length) return null; let best = null, bd = 1e9; c.forEach((p) => { const v = Math.hypot(p[0] - x, (p[1] - y) * 1.6); if (v < bd) { bd = v; best = p; } }); return best; } // W: only spots whose tap rect is inside that window (phones, v2.12)

/* ---------------- placing (seed, legacy spots, validate) ---------------- */
// entering a place: the leader stands where it always did (x 430, feet y 500), the others spread out over the free floor (farthest first, so a fresh
// scene looks the same every time). Re-entering the same place keeps everybody where they were.
function rmSeed() {
  if (!S || !S.dogs) return; const key = S.place + (isPhone() ? '|ph' : '');
    if (RM.place !== key) { RM.place = key; RM.no = null; Object.values(RM.d).forEach((r) => { r.seeded = false; r.tw = null; r.q = null; r.fix = false; r.k = null; r.lift = 0; r.grIn = null; r.grSpot = null; r.grHid = false; }); RM.t0 = performance.now(); }
  const ds = rmDogs(), placed = [];
  // phones: the feet x where a dog's whole tap rect shows in the home crop (about the v2.3 home's middle, x 358, at most 700 units wide)
  const cw = isPhone() ? Math.min(RM_CROP, rmCropW()) : 1000, cx = clamp(358, cw / 2, 1000 - cw / 2), win = isPhone() ? [cx - cw / 2 + 84, cx + cw / 2 - 84] : [0, 1000];
  ds.forEach((d) => { const r = rmSt(d); if (r.seeded) placed.push(r); });
  ds.forEach((d) => {
    const r = rmSt(d); if (r.seeded) return; r.seeded = true; r.tw = null; r.q = null;
    if (d === D() && grOn()) { const h = grHome(); r.x = h[0]; r.y = h[1]; r.face = 'right'; } // v2.15: its v2.9 spot when that is on the floor and free, else the nearest free point
    else if (d === D() && (!rmWander() || rmOk(d, ...(RM_LEAD[S.place] || [430, 500]), rmKd(d, (RM_LEAD[S.place] || [430, 500])[1]), false))) { [r.x, r.y] = RM_LEAD[S.place] || [430, 500]; r.face = 'right'; } // under the harness the leader keeps its v2.9 spot
    else {
      let c = rmCandsAny(d); if (!c.length) c = [[[150, 560], [800, 560], [560, 440]][placed.length % 3]];
      if (grWide() && !isPhone()) { const lx = rmSt(D()).x, nc = c.filter((p) => Math.abs(p[0] - lx) < 400); if (nc.length) c = nc; } // v2.15: a wide place starts the pack round the leader, inside the camera's window
      if (isPhone()) { // phones: the whole tap rect inside the home crop while there is room, at the strictest level that has such a spot (v2.12: the big dogs)
        const W = [cx - cw / 2, cx + cw / 2]; let inC = rmWinOnly(d, c, W); for (const lv of [false, 'loose']) if (!inC.length) inC = rmWinOnly(d, rmCands(d, lv), W);
        if (!inC.length) inC = c.filter((p) => p[0] >= win[0] && p[0] <= win[1]); if (inC.length) c = inC;
      }
      let best = c[0], bv = -1e9;
      c.forEach(([x, y]) => { const m = placed.reduce((a, p) => Math.min(a, Math.abs(p.x - x) + Math.abs(p.y - y) * 0.6), 1e9); const v = Math.min(m, 400) - Math.abs(y - 520) * 0.7 - (isPhone() ? 400 * rmOvFrac(d, x, y, rmKd(d, y)) : 0); if (v > bv) { bv = v; best = [x, y]; } }); // phones: and as little tap rect overlap as there can be
      r.x = best[0]; r.y = best[1]; r.face = r.x > 500 ? 'left' : 'right';
    }
    r.hx = r.x; r.hy = r.y; placed.push(r);
  });
}
// the visiting dog's spot (14b visitorSpot reads it through packSpots): the v1.7 spot after the pack's, as before v2.10 (the festival stall, the
// Fortune box and the phone crop are placed around it); the roaming dogs step off it (#visitorG is a no-go box)
function rmFreeSpot() {
  if (!S) return null; const sp = PACK_SPOTS[S.place] || PACK_SPOTS.default, used = Math.min(3, Math.max(0, S.dogs.length - 1));
  return (sp[used] || (typeof VISIT_EXTRA === 'object' && VISIT_EXTRA[S.place]) || [905, 432, 'left', 0.5]).slice();
}
// the v1.7 / v2.7 fixed spots that still win: napping at the dog-house door or on its own bed, on a piece of furniture, the Proud Mum by the Rocking Chair
function rmFixed(d, i) {
  const qt = typeof qtNapAt === 'function' ? qtNapAt(d) : null; if (qt) return qt; // v2.35: during a quiet-time run the pack naps together beside the leader (62_quiet.js)
  let f = null;
  const nz = d.sleeping && NAP_ZONE[S.place]; if (nz) f = psNapAt(d, nz, i).concat(['right', nz[2]]); // pack spacing: beside the door when a dog lies there
  const hs = typeof hoPackSpot === 'function' ? hoPackSpot(d, i) : null; if (hs) f = hs.slice();
  if (hmChairDown(d)) { const cp = typeof hoFoot === 'function' ? hoFoot('Rocking Chair') : [910, 452, 84, 84]; f = [clamp(868 + cp[0] - 910, 40, 960), 530 + cp[1] + cp[3] - 536, 'right', 0.48]; } // v2.34: by the chair as drawn (a crowded yard draws it at 90%, 28_home.js hoDrawAt)
  return f;
}
function rmApplyFixed(d, i) {
  const r = rmSt(d), f = rmFixed(d, i), held = RM.paused.size > 0 && r.seeded;
  if (held && f && !d.sleeping && !r.fix) return; // held (ball play): nobody walks off to the sofa or the chair
  const walk = rmWander() && rmScene() && !!$('#pack') && r.seeded; // a dog in the scene walks over (onto the sofa, off its bed); a fresh scene just places it
  if (f) {
    const far = Math.hypot(f[0] - r.x, f[1] - r.y) > 30; if (!r.fix) r.fx0 = [r.x, r.y]; r.q = null; r.fix = true; r.face = f[2];
    if (walk && far && !d.sleeping) { r.tw = { x0: r.x, y0: r.y, k0: rmKb(r), x1: f[0], y1: f[1], k1: rmPropK(f[3] || 0.6), t0: performance.now(), dur: Math.min(2600, (Math.hypot(f[0] - r.x, f[1] - r.y) / RM_WALK) * 1000), o: { pose: packPose[d.id], done: () => { if (typeof fbPackNapFit === 'function' && cur.mode === 'yard') fbPackNapFit(); } } }; r.face = f[0] < r.x ? 'left' : 'right'; rmLoop(); return; } // v2.19: a nap in its bed is fitted inside the bed once there
    r.x = f[0]; r.y = f[1]; r.k = rmPropK(f[3] || 0.6); r.tw = null; return;
  }
  if (r.fix) { // back where it was before the nap or the sofa
    r.fix = false; const to = held ? [r.x, r.y] : r.fx0 || [r.x, r.y], k0 = rmKb(r); // held: a dog that wakes stands up where it lay
    if (walk && !held) { r.tw = { x0: r.x, y0: r.y, k0, x1: to[0], y1: to[1], k1: null, t0: performance.now(), dur: Math.min(2600, (Math.hypot(to[0] - r.x, to[1] - r.y) / RM_WALK) * 1000), o: { anchor: true } }; r.face = to[0] < r.x ? 'left' : 'right'; rmLoop(); }
    else { r.k = null; r.x = to[0]; r.y = to[1]; }
    r.wake = true;
  }
}
// after the scene is up (and every few seconds): a dog that stands on something tappable or another dog's tap rect steps to the nearest free spot
function rmValidate(instant) {
  rmDogs().forEach((d) => {
    const r = rmSt(d); if (r.fix || r.tw || r.grIn || (d === D() && (!rmWander() || busy || IDLE.act || S.sleeping || curling || pottyBusy))) return;
    const W = rmCropWin(), inW = rmInWin(r.x, rmK(r), W); // phones (v2.12): a dog whose tap rect the home crop cuts moves too (W is null on desktop: inW)
    if (inW && rmOk(d, r.x, r.y, rmK(r))) { r.wake = false; return; }
    // v2.11.1: a petted or asking dog keeps its front spot for its moment (r.hold) while the spot stays free at the level it was picked at
    // ('least': only off the hot spots, place buttons and the bowl, rmSoft flat); the bigger dogs often only find a front spot at a looser level
    if (r.hold > performance.now() && r.holdLv != null && (r.holdLv === 'least' ? !rmHard(r.x, r.y) && !rmSoft(r.x, r.y, rmK(r), true) : rmOk(d, r.x, r.y, rmK(r), r.holdLv))) return;
    let p = null;
    if (W) { // phones: the nearest spot inside the crop at the strictest level that has one (never looser than the dog's own spot when that is inside)
      for (const lv of [true, false, 'loose']) { if (inW && rmOk(d, r.x, r.y, rmK(r), lv)) break; p = rmNear(d, r.x, r.y, lv, W); if (p) break; }
      if (!p && rmOk(d, r.x, r.y, rmK(r), 'loose')) { r.wake = false; return; } // nothing better inside the crop: it stays (if cut, the look chip shows it)
    }
    if (!p) p = rmNear(d, r.x, r.y); for (const lv of [false, 'loose']) if (!p && !rmOk(d, r.x, r.y, rmK(r), lv)) p = rmNear(d, r.x, r.y, lv); // the nearest spot at the strictest level that has one
    if (!p && !rmOk(d, r.x, r.y, rmK(r), 'loose')) { p = rmLeast(d, r.x, r.y); if (p && Math.hypot(p[0] - r.x, p[1] - r.y) < 10) p = null; } // or the least crowded one
    if (!p) { r.wake = false; return; }
    if (instant) { r.x = p[0]; r.y = p[1]; r.hx = r.x; r.hy = r.y; rmPaint(d); } else rmTo(d, p[0], p[1], { anchor: true });
    r.wake = false;
  });
}

/* ---------------- drawing ---------------- */
function rmPackPose(d) { const r = rmSt(d); if (r.tw && !r.tw.o.legacy) return 'walk'; return d.sleeping ? 'sleep' : packPose[d.id] || (Math.min(...Object.values(d.stats)) < 25 ? 'sad' : 'idle'); }
function rmPackInner(d, i) {
  const r = rmSt(d), pose = rmPackPose(d), ex = exNow(d, pose), wet = wetDog(d); r.drawn = pose + '|' + r.face + (ex ? '|' + ex : '') + (wet ? '|wet' : ''); // v2.13: the face (41_expressions.js)
  return `<g class="rm-at" transform="${rmXf(r)}"><g class="pd-wander" style="animation-delay:-${i * 2.3}s"><rect x="${DX + 44}" y="${DY + 35}" width="${DW - 88}" height="180" fill="transparent"/><g class="rm-art">${place(dogSVG(d, wetOpt(d, exOpt(d, pose, { pose, outfit: typeof shSleepOutfit === 'function' ? shSleepOutfit(d, pose) : outfitOf(d), facing: r.face }))), DX, DY, DW, DH)}</g></g></g>`;
}
// the leader's shell: the scene build (full) carries the #dogPos markup, a rebuild of #pack gets an empty shell and rmAdopt moves the live #dogPos in
function rmLeadSVG(full) {
  const d = D(), r = rmSt(d);
  // #dogHit is 184 x 170 units, its bottom 5 units below the feet: 44 px wide with a tray open, and clear of the winter snowdog's tap rect on iPhone 15
  const inner = full ? `<g id="dogPos"><g id="dogFx"><g id="dogArt"></g><rect id="dogHit" x="${DX + 40}" y="${DY + 40}" width="${DW - 80}" height="${DH - 50}" fill="transparent" pointer-events="all" class="hot" tabindex="0" role="button" aria-label="${esc(tt('roam.pet_dog', 'Pet the dog'))}"/></g><g id="fluffFx" pointer-events="none"></g></g>` : '';
  return `<g class="rmdog rmlead" data-dog="${esc(d.id)}"><g class="rm-at" transform="${rmXf(r)}">${inner}</g></g>`;
}
function rmAdopt() {
  const sh = $('#pack .rmlead > .rm-at'); if (!sh) return;
  const p = $('#dogPos'); if (p && sh.contains(p)) { RM.lead = p; return; }
  if (p) { sh.appendChild(p); RM.lead = p; return; } // the scene markup put it elsewhere (an old caller): move it in
  if (RM.lead) sh.appendChild(RM.lead);
}
// redraw dog d's transform (every frame while it moves) and, for a pack dog, its art when the pose or facing changed
function rmPaint(d) {
  const el = rmEl(d); if (!el) return; const r = rmSt(d), at = el.querySelector(':scope > .rm-at'); if (at) at.setAttribute('transform', rmXf(r));
  if (d === D()) return;
  const pose = rmPackPose(d), ex = exNow(d, pose), wet = wetDog(d), key = pose + '|' + r.face + (ex ? '|' + ex : '') + (wet ? '|wet' : ''); if (key === r.drawn) return; r.drawn = key; // v2.13: a face change redraws this dog's art
  const a = el.querySelector('.rm-art'); if (a) a.innerHTML = place(dogSVG(d, wetOpt(d, exOpt(d, pose, { pose, outfit: typeof shSleepOutfit === 'function' ? shSleepOutfit(d, pose) : outfitOf(d), facing: r.face }))), DX, DY, DW, DH);
}
// back to front by feet y. Only the pack dogs' nodes move (moving the leader's node would drop a rub's pointer capture on #dogHit)
function rmDepth() {
  if (grOn() && rmScene()) return grDepth(); // v2.15: the floor props sort with the dogs
  const pk = $('#pack'); if (!pk) return; const els = [...pk.children].filter((e) => e.classList.contains('rmdog')); if (els.length < 2) return;
  const y = (e) => { const d = dogById(e.dataset.dog); return d ? rmSt(d).y : 0; };
  const want = els.slice().sort((a, b) => y(a) - y(b)), key = want.map((e) => e.dataset.dog).join(','); if (key === els.map((e) => e.dataset.dog).join(',')) return;
  const lead = els.find((e) => e.classList.contains('rmlead')), li = want.indexOf(lead);
  want.forEach((e, i) => { if (e === lead) return; if (!lead) { pk.appendChild(e); return; } if (i < li) pk.insertBefore(e, lead); else pk.appendChild(e); });
}

/* ---------------- moving ---------------- */
const rmEase = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
function rmFrame(t) {
  RM.raf = 0; if (!S) return; let any = false;
  rmDogs().forEach((d) => {
    const r = rmSt(d), w = r.tw; if (!w) return;
    if (w.gr) { if (grAdvance(d, r, w, t)) any = true; return; } // v2.15: a path on the deep floor (43_ground.js)
    const k = w.dur > 0 ? Math.min(1, (t - w.t0) / w.dur) : 1, e = w.o.legacy ? rmEase(k) : k < 1 ? k : 1;
    r.x = w.x0 + (w.x1 - w.x0) * e; r.y = w.y0 + (w.y1 - w.y0) * e;
    const k1 = w.k1 != null ? w.k1 : rmScale(w.y1); r.k = k < 1 ? w.k0 + (k1 - w.k0) * e : w.k1;
    if (k >= 1 && w.rest && w.rest.length) { r.x = w.x1; r.y = w.y1; rmLeg(d, w.rest, w.o, w.spd); rmPaint(d); any = true; return; } // the next waypoint
    if (k >= 1) { r.tw = null; if (w.o.anchor) { r.hx = r.x; r.hy = r.y; } if (w.o.face) r.face = w.o.face; rmPaint(d); rmArrive(d, w.o); } else { rmPaint(d); any = true; }
  });
  rmDepth(); if (any) RM.raf = requestAnimationFrame(rmFrame);
}
function rmLoop() { if (!RM.raf) RM.raf = requestAnimationFrame(rmFrame); }
function rmArrive(d, o) {
  if (d === D() && !o.legacy && rmScene()) { const p = o.pose || (busy || IDLE.act ? null : dogPoseNow()); if (p) renderDog(p, o.face || rmSt(d).face, true); }
  if (d !== D() && o.pose) { packPose[d.id] = o.pose; rmPaint(d); }
  if (typeof o.done === 'function') { try { o.done(); } catch (e) { console.error(e); } }
}
// the way from x0, y0 to x1, y1 (review A): straight when the line is clear, else over a coarse grid of the zone where the feet never enter a no-go
// box and the tap rect keeps off tappable things where it can (a soft cost), smoothed to a few waypoints. The last point is always x1, y1
function rmLineOk(x0, y0, x1, y1, soft, sz) { // sz: the walking dog's size factor (v2.11.1)
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12)), z = sz || 1;
  for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (Math.hypot(x - x0, y - y0) < 16) continue; if (rmHard(x, y) || (soft && rmSoft(x, y, rmScale(y) * z))) return false; } // the start may stand somewhere it is stepping off
  return true;
}
function rmRoute(x0, y0, x1, y1, sz) {
  sz = sz || 1; if (rmLineOk(x0, y0, x1, y1, true, sz)) return [[x1, y1]];
  const z = rmZoneOf(S.place), xs = [], ys = []; for (let x = z.x0; x <= z.x1 + 0.1; x += 30) xs.push(x); for (let y = z.y0; y <= z.y1 + 0.1; y += 16) ys.push(y);
  const W = xs.length, N = W * ys.length, P = (i) => [xs[i % W], ys[Math.floor(i / W)]], cost = new Float32Array(N);
  for (let i = 0; i < N; i++) { const [x, y] = P(i); cost[i] = rmHard(x, y) ? 0 : rmSoft(x, y, rmScale(y) * sz) ? 4 : 1; }
  const near = (x, y) => { let b = -1, bd = 1e9; for (let i = 0; i < N; i++) { if (!cost[i]) continue; const [px, py] = P(i), v = Math.hypot(px - x, py - y); if (v < bd) { bd = v; b = i; } } return b; };
  const s = near(x0, y0), e = near(x1, y1); if (s < 0 || e < 0 || s === e) return [[x1, y1]];
  const dist = new Float64Array(N).fill(1e12), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N); dist[s] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < N; i++) if (!done[i] && cost[i] && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || dist[u] >= 1e12 || u === e) break; done[u] = 1; const ui = u % W, uj = Math.floor(u / W), [ux, uy] = P(u);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const vi = ui + di, vj = uj + dj; if ((!di && !dj) || vi < 0 || vi >= W || vj < 0 || vj >= ys.length) continue; const v = vj * W + vi; if (!cost[v] || done[v]) continue;
      const [vx, vy] = P(v), nd = dist[u] + Math.hypot(vx - ux, vy - uy) * (cost[u] + cost[v]) / 2; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; }
    }
  }
  if (prev[e] < 0) return [[x1, y1]];
  const pts = [[x1, y1]]; for (let i = e; i >= 0; i = prev[i]) pts.unshift(P(i)); pts.unshift([x0, y0]);
  const out = []; for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !rmLineOk(pts[i][0], pts[i][1], pts[j][0], pts[j][1], true, sz)) j--; out.push(pts[j]); i = j; }
  return out;
}
// walk there (o.run runs, o.speed in world units a second, o.secs a fixed time), then o.pose, o.face, o.done(). o.k: a fixed scale (null = rmScale).
// The walk goes round the no-go boxes (rmRoute) unless it is a legacy errand (dogTo), a fixed-time move or o.direct
function rmTo(d, x, y, o = {}) {
  if (!d || !S) return; const r = rmSt(d), now = performance.now();
  if (d !== D() && r.fix) { if (typeof o.done === 'function') o.done(); return; }
  const spd = o.speed || (o.run ? RM_RUN : RM_WALK) * (o.legacy ? 1 : 1 / Math.max(0.05, IDLE.speed));
  if (!o.legacy) r.nosz = false; r.holdLv = null; // a new walk: its front-spot hold level (rmPetted, rmAsk) is set again on arrival
  if (grOn() && rmScene() && !o.legacy && o.secs == null && !o.direct) { grWalk(d, x, y, o); return; } // v2.15: a smooth path over the deep floor, gaits (43_ground.js)
  const path = o.legacy || o.secs != null || o.direct || !rmScene() ? [[x, y]] : rmRoute(r.x, r.y, x, y, rmSz(r));
  const dur = rmLeg(d, path, o, spd, true); if (dur <= 0) rmFrame(now); else rmLoop();
}
// the next leg of a walk: path is what is left of it (its last point is where the walk ends)
function rmLeg(d, path, o, spd, first) {
  const r = rmSt(d), now = performance.now(), [x, y] = path.shift(), end = path.length ? path[path.length - 1] : [x, y];
  const dist = Math.hypot(x - r.x, y - r.y), dur = o.secs != null ? o.secs * 1000 : (dist / spd) * 1000, f0 = r.face;
  if (Math.abs(x - r.x) > 3 && !o.legacy) r.face = x < r.x ? 'left' : 'right';
  r.tw = { x0: r.x, y0: r.y, k0: rmKb(r), x1: x, y1: y, k1: o.k != null ? o.k : null, t0: now, dur, o, rest: path, spd, end };
  if (d === D() && !o.legacy && rmScene() && dist > 3 && (first || f0 !== r.face)) renderDog('walk', r.face, true);
  else if (d !== D()) rmPaint(d);
  return dur;
}
// place a dog at once: any of { x, y, face, pose }. Cheap: moves the transform, redraws the art only when the pose or facing changes
function rmSet(d, o = {}) {
  if (!d || !S) return; const r = rmSt(d); r.tw = null; if (rmScene()) r.nosz = false;
  if (o.x != null) r.x = o.x; if (o.y != null) r.y = o.y; if (o.face) r.face = o.face; if (o.x != null || o.y != null) { r.hx = r.x; r.hy = r.y; if (!r.fix) r.k = null; }
  if (d === D()) { if (o.pose || o.face) { const lp = rmLeadPose(); renderDog(o.pose || lp[0] || 'idle', o.face || lp[1] || 'right'); } }
  else if (o.pose) packPose[d.id] = o.pose;
  rmPaint(d); rmDepth();
}
function rmStop(d) { const r = rmSt(d); if (r.tw) { r.tw = null; r.hx = r.x; r.hy = r.y; rmPaint(d); } r.q = null; }
// the steps dropped here held the reset of packNext (an errand sets it 60 s ahead): a pack dog picks its next move a few seconds after the release
function rmPause(tag) { RM.paused.add(tag); const t = performance.now() + RINT(2000, 4000); rmDogs().forEach((d) => { const r = rmSt(d); if (r.q && d !== D()) packNext[d.id] = t; r.q = null;
  if (r.lift || r.grIn || r.grSpot || r.grHid) { r.lift = 0; r.grIn = null; r.grSpot = null; if (typeof grHide === 'function') grHide(d, false); try { rmPaint(d); } catch (e) { /* not drawn */ } } }); } // v2.15: a dropped queue skips its ground act's `free` step (43_ground.js), so do it here
function rmResume(tag) { RM.paused.delete(tag); }
// dogTo (03_yard.js) for the leader: the v2.9 calls give the box offset (feet at 430 * s + tx, 500 * s + ty). 0, 0, 1 means "back to where it stands"
// (its roam spot). s = 1 is the normal size (rmScale), another s is a size fitted to a prop (the nap door, a bed, the Mt. Fuji bench, a sofa)
function rmLegacyTo(tx, ty, s, secs) {
  const d = D(); if (!d) return; const r = rmSt(d), home = tx === 0 && ty === 0 && s === 1;
  if (!home && !r.away) { r.hx = r.x; r.hy = r.y; } r.away = !home;
  const scene = rmScene(), X = home ? (scene ? r.hx : 430) : 430 * s + tx, Y = home ? (scene ? r.hy : 500) : 500 * s + ty, k = !scene ? s : home || s === 1 ? null : rmPropK(s); // the bath and the old Fetch keep the v2.9 stage: home is 430, 500 at size 1
  r.nosz = !scene; // v2.11.1: in the scene the size class multiplies (a prop-fitted size too: a small dog on the bench is a small dog); the bath tub is fitted to the one dog in it
  rmTo(d, X, Y, { legacy: true, secs: Math.max(0, secs), k });
}
// the leader's head in world units (speech bubbles, hearts)
function rmHead(d) { const r = rmSt(d || D()), k = rmK(r), lf = (d && d !== D() ? r.face : rmLeadPose()[1]) === 'left'; return { x: r.x + (lf ? -43 : 43) * k, y: r.y - 175 * k }; }

/* ---------------- the pack's own moves (personality, section 5.1) ---------------- */
// a personality with the puppy boost (energy and zoomies x1.3, attention x1.2 under 6 months) and today's Energy
function rmPers(d) {
  const p = persOf(d), pup = ageMonths(d) < 6, cap = (v) => Math.min(1, v);
  const e = d.stats ? d.stats.energy / 100 : 0.7;
  return hbPers(d, Object.assign({}, p, { energy: cap(p.energy * (pup ? 1.3 : 1)) * (0.45 + 0.55 * e), zoomies: cap(p.zoomies * (pup ? 1.3 : 1)) * (e > 0.4 ? 1 : 0.3), attention: cap(p.attention * (pup ? 1.2 : 1)) })); // v2.22: Bond 4, 5 and 7 with lvOn (51b_habits.js), off the same object
}
// one step list per dog: { to: [x, y], run, pose, face, ms, say, bark, fn }
function rmQueue(d, steps) { const r = rmSt(d); r.q = steps.slice(); r.qAt = 0; rmStep(d); }
function rmStep(d) {
  const r = rmSt(d); if (!r.q) return; const s = r.q.shift(); if (!s) { r.q = null; if (d !== D() && rmKeepOn(d)) packNext[d.id] = 0; return; } // keep clear (S2): an act that ended on the mailbox or the door: off it at the next pack tick
  const sp = IDLE.speed, next = () => { r.qAt = performance.now() + (s.ms || 0) * sp; };
  if (s.fn) s.fn();
  if (s.say && !S.sleeping && (bubble.hidden || s.ask)) { const h = rmHead(d); say(s.say, h.x, h.y, s.ask ? 3400 : 2600); }
  if (s.bark) barkDog(d, s.bark, { ambient: true, volume: 0.7 });
  if (s.to) { r.qAt = Infinity; rmTo(d, s.to[0], s.to[1], { run: s.run, pose: s.pose, face: s.face, done: next, gait: s.gait, via: s.via, act: s.act }); return; }
  if (s.pose && d !== D() && !r.fix && rmKeepHit(r.x, r.y, rmK(r), d)) { r.q = null; packNext[d.id] = 0; return; } // keep clear (S2): no sit, sniff or nap on the mailbox or the door (a follow, a play's end): off it at the next pack tick
  if (s.pose) { if (s.face) r.face = s.face; packPose[d.id] = poseReal(d.key, s.pose) ? s.pose : s.fb || 'sit'; rmPaint(d); }
  next();
}
function rmQTick(d, now) { const r = rmSt(d); if (r.q && !r.tw && now >= r.qAt) rmStep(d); }
// the weights of a pack dog's next move (v2.22: moved out of rmPackAct unchanged, so the habits suite can read them; 51b_habits.js hbTraitW adds Bond 3)
function rmPackW(d, p, out) {
  const w = { wander: 2, zoomies: p.zoomies * (out ? 2.2 : 0.6), follow: p.follows * 1.6, sniff: p.trait === 'sniff' ? 2.5 : out ? 0.6 : 0.2, herd: p.trait === 'herd' && S.dogs.length > 2 ? 2 : 0, guard: p.trait === 'guard' ? 2 : 0, beg: p.trait === 'beg' ? 1.6 : 0, dig: p.trait === 'needy' && GRASSY.includes(S.place) ? 1.2 : 0, doze: (1 - p.energy) * 1.4, front: p.trait === 'follow' || p.trait === 'polite' ? 1 : 0, loyal: p.trait === 'loyal' ? 2 : 0, show: p.trait === 'show' ? 1.8 : 0, spin: p.trait === 'spin' ? 2.2 : 0 };
  if (p.trait === 'burst' && packPose[d.id] === 'sleep') w.zoomies += 3; // the greyhound: a nap, then a burst
  return w;
}
// a zoomies run off the floor (v2.22: moved out of rmPackAct unchanged; the habits' bath zoomies reuse it). slow: a slow lap (no run). null when there is no room
function rmZoomSteps(d, p, slow) {
  const r = rmSt(d);
  const z = rmZoneOf(S.place), y = clamp(r.y + RINT(-30, 30), z.y0 + 10, z.y1 - 10), a = clamp(r.x < 500 ? r.x + RINT(260, 380) : r.x - RINT(260, 380), 90, 910);
  const W = rmCropWin(), p1 = rmNear(d, a, y, false, W), p2 = rmNear(d, clamp(r.x + RINT(-60, 60), 90, 910), y, false, W); if (!p1 || !p2) return null; // free spots, not a box (phones, v2.12: inside the crop)
  const steps = [{ to: p1, run: !slow }, { to: p2, run: !slow }, { pose: 'happy', ms: 900 }];
  const back = rmNear(d, r.x, r.y, false, W); if (back) steps.push({ to: back }); steps.push({ pose: p.trait === 'burst' ? 'down' : 'idle', ms: RINT(2000, 4000) });
  return steps;
}
// a pack dog's turn (packIdleTick, 16_voices_idle.js): true when it set off on a walk of its own
function rmPackAct(d) {
  if (!rmFree() || d === D() || d.sleeping || !RM.no || performance.now() - (RM.up || 0) < 1500) return false; const r = rmSt(d); if (r.fix || r.tw || r.q) return false;
  if (rmKeepOn(d)) { const to = rmPick(d); if (to && !rmKeepHit(to[0], to[1], rmKd(d, to[1]), d)) { rmQueue(d, [{ to }, { pose: 'idle', ms: RINT(1500, 3000) }]); return true; } } // keep clear (S2): off the mailbox and the door first
  if (grOn()) return grAct(d); // v2.15: the behaviours on the deep floor (43_ground.js)
  const p = rmPers(d), now = performance.now();
  if (Math.random() > 0.3 + 0.55 * p.energy) return false; // lazy dogs mostly change pose where they are
  const out = outdoorsNow(), w = hbTraitW(d, rmPackW(d, p, out), p); // v2.22: with lvOn and Bond 3 the trait's own weight x1.5 (51b_habits.js), off exactly today's
  let t = Math.random() * Object.values(w).reduce((a, b) => a + b, 0), kind = 'wander'; for (const k in w) { t -= w[k]; if (t <= 0) { kind = k; break; } }
  const sec = (a, b) => RINT(a, b);
  const go = (o) => rmPick(d, o || {});
  let to = null, steps = null;
  if (kind === 'zoomies') {
    steps = rmZoomSteps(d, p); if (!steps) return false;
  } else if (kind === 'follow' || kind === 'herd') {
    const os = rmDogs().filter((o) => o !== d); const o = PICK(os); if (!o) return false; const ro = rmSt(o);
    if (kind === 'herd') { const cx = os.reduce((a, b) => a + rmSt(b).x, 0) / os.length, cy = os.reduce((a, b) => a + rmSt(b).y, 0) / os.length; to = go({ near: [cx + (r.x < cx ? -150 : 150), cy] }); if (!to) return false; steps = [{ to, run: true }, { pose: 'bow', fb: 'sit', ms: 1400, bark: Math.random() < 0.3 ? 'alert' : null }, { pose: 'idle', ms: sec(2000, 4000) }]; }
    else { to = go({ near: [ro.x + (ro.x > 500 ? -140 : 140), ro.y] }); if (!to) return false; steps = [{ to }, { pose: 'sit', face: ro.x < to[0] ? 'left' : 'right', ms: sec(3000, 7000) }]; }
  } else if (kind === 'sniff' || kind === 'dig') {
    to = go({ like: kind === 'dig' ? ['dig'] : ['edge', 'dig', 'shade'] }); if (!to) return false;
    steps = [{ to }, { pose: kind === 'dig' ? 'dig' : 'sniff', fb: 'eat', ms: 1800 }, { pose: 'idle', ms: kind === 'dig' && exOn() ? 1800 : 600, fn: kind === 'dig' ? () => exTrig(d, 'dig', { pose: 'idle', draw: false }) : null }, { pose: 'sniff', fb: 'eat', ms: 1400 }, { pose: 'idle', ms: sec(1500, 3000) }]; // v2.13: after digging, the guilty face
  } else if (kind === 'guard') {
    to = go({ like: ['gate', 'edge'] }); if (!to) return false; const f = to[0] < 500 ? 'left' : 'right';
    steps = [{ to }, { pose: 'idle', face: f, ms: 1200 }, { pose: 'idle', face: f, ms: sec(3000, 6000), bark: Math.random() < 0.5 ? 'alert' : null, say: Math.random() < 0.25 ? PICK(CHI_ALERT) : null }];
  } else if (kind === 'beg') {
    to = go({ like: ['bowl'] }); if (!to) return false; steps = [{ to }, { pose: 'sit', face: to[0] > 250 ? 'left' : 'right', ms: sec(4000, 8000) }];
  } else if (kind === 'doze') {
    to = go({ like: ['shade', 'edge'] }); if (!to) return false; steps = [{ to }, { pose: 'down', fb: 'sit', ms: 1500 }, { pose: 'sleep', ms: sec(12000, 30000) }, { pose: 'idle', ms: 1000 }];
  } else if (kind === 'front') {
    to = go({ like: ['front'] }); if (!to) return false; steps = [{ to }, { pose: 'sit', ms: sec(4000, 9000) }];
  } else if (kind === 'loyal') { // v2.11 akita: sits quietly at the gate or the front, facing the player (the Hachiko link), no barking
    to = go({ like: ['gate', 'front'] }); if (!to) return false; steps = [{ to }, { pose: 'sit', face: to[0] < 500 ? 'right' : 'left', ms: sec(6000, 12000) }];
  } else if (kind === 'show') { // v2.11 Japanese spitz: walks to the front and does a happy pose
    to = go({ like: ['front'] }); if (!to) return false; steps = [{ to }, { pose: 'happy', face: to[0] < 500 ? 'right' : 'left', ms: 1600 }, { pose: 'sit', ms: sec(3000, 6000) }];
  } else if (kind === 'spin') { // v2.11 pomeranian: short happy spins in place (a quick face-left / face-right flip, 3 to 4 times) with a small yip
    steps = [{ pose: 'happy', face: 'left', ms: 220, bark: 'yip' }]; for (let i = 1, n = RINT(3, 4); i < n * 2; i++) steps.push({ pose: 'happy', face: i % 2 ? 'right' : 'left', ms: 220 }); steps.push({ pose: 'idle', ms: sec(1500, 3500) });
  } else {
    to = go(hbLike(d)); if (!to) return false; steps = [{ to }, { pose: PICK(['idle', 'sit', 'sit', 'down']), fb: 'sit', ms: sec(2500, 6000) }];
  }
  if (p.trait === 'chatty' && Math.random() < hbChatP(d)) steps.splice(1, 0, { bark: 'talk', ms: 0 });
  packNext[d.id] = now + 60000; // the steps run first; the pose picker waits for them
  steps.push({ fn: () => { packNext[d.id] = performance.now() + RINT(3000, 7000) * IDLE.speed; } });
  rmQueue(d, steps); return true;
}

/* ---------------- attention: asking for pets (section 1) ---------------- */
// a dog with high attention that has not been petted for a while comes to the front and asks: a pose, and a short line once it has been ignored
// for a while (the dachshund asks most). Ignoring it never hurts anything: it just asks again now and then.
const rmAskGap = (d) => (100000 - 70000 * rmPers(d).attention) * Math.max(0.05, IDLE.speed);
function rmPetAgo(d) { return performance.now() - (RM.petT[d.id] || RM.t0 || 0); }
// the front of the scene (towards the player), near the middle of the view: the front row first, else the nearest free spot
function rmFrontSpot(d) {
  const z = rmZoneOf(S.place), r = rmSt(d), gw = grWide(), cx = isPhone() || gw ? camCx : 500, tx = gw ? clamp((r.x + cx) / 2, z.x0 + 120, z.x1 - 120) : clamp((r.x + cx) / 2, 120, 880); const fr = (l) => l.filter((p) => p[1] >= z.y1 - 50); // v2.15: a wide place's front is in front of the camera
  // v2.11.1: the grown dogs fill the floor sooner, so the front row is looked for at each level (the dogs a little closer) before any spot further back
  // the spot carries the level it was found at (lv), so the petted dog may stay on it for its moment (rmValidate, r.hold)
  const W = rmCropWin(); // phones (v2.12): only spots whose tap rect is inside the crop, while any level has one
  let c = null, cl = true, row = [], rl = true; for (const lv of [true, false, 'loose']) { const l = rmWinOnly(d, rmCands(d, lv), W); if (!c && l.length) { c = l; cl = lv; } row = fr(l); rl = lv; if (row.length) break; }
  if (!c) { c = rmCandsAny(d); row = fr(c); cl = rl = 'least'; } if (!c.length) return null; const pool = row.length ? row : c, lv = row.length ? rl : cl;
  let best = null, bv = 1e9; pool.forEach((p) => { const v = Math.abs(p[0] - tx) + (z.y1 - p[1]) * 3; if (v < bv) { bv = v; best = p; } }); return best && Object.assign(best.slice(), { lv });
}
function rmAsk(d, force) {
  const r = rmSt(d), now = performance.now(); if (!d || d.sleeping || r.fix || (!force && (r.tw || r.q))) return false;
  const to = rmFrontSpot(d); if (!to) return false; r.ask = (r.ask || 0) + 1; RM.askAt = now;
  const line = force || r.ask > 1 || rmPers(d).trait === 'needy' ? persLine(d) : null, pose = PICK(['sit', 'happy']);
  if (d === D()) { IDLE.ask = { to, line, pose }; IDLE.force = 'ask'; return true; }
  packNext[d.id] = now + 60000;
  rmQueue(d, [{ to }, { fn: () => { r.holdLv = to.lv; r.hold = Math.max(r.hold, performance.now() + 4800 * IDLE.speed); } }, { pose, face: to[0] < (isPhone() || grWide() ? camCx : 500) ? 'right' : 'left', ms: 600 }, { say: line, ask: true, bark: Math.random() < 0.4 ? 'whine' : null, ms: 4200 }, { fn: () => { packNext[d.id] = performance.now() + 2000; } }]);
  return true;
}
function rmAttention(now) {
  if (now - RM.askAt < 25000 * Math.max(0.05, IDLE.speed) || !bubble.hidden) return;
  const due = rmDogs().filter((d) => !d.sleeping && rmPetAgo(d) > rmAskGap(d) && now > (rmSt(d).askNext || 0) && !rmSt(d).fix);
  if (!due.length) return; const d = due.sort((a, b) => rmPers(b).attention - rmPers(a).attention)[0];
  if (Math.random() > 0.35 + rmPers(d).attention * 0.5) { rmSt(d).askNext = now + 15000; return; }
  if (d === D() && (busy || IDLE.act || S.sleeping)) return;
  if (rmAsk(d)) rmSt(d).askNext = now + rmAskGap(d) * 0.6;
}

/* ---------------- petting: the touched dog comes to the front (section 1) ---------------- */
// called on every good pet tick of dog d (the leader from petTick, a pack dog from crPetAt). The first one walks it to the front, where it stays
// about 4 s (happy), then it wanders off again
function rmPetted(d) {
  const r = rmSt(d), now = performance.now(); RM.petT[d.id] = now; r.ask = 0; r.askNext = now + 30000;
  if (grWide()) grFocus(d, 4500); // v2.15: the camera keeps the petted dog in view
  exTrig(d, 'pet', { pose: 'pet' }); // v2.13: every petted dog makes a face now and then (41_expressions.js, its own cooldown)
  if (!rmWander() || !rmScene() || r.fix || d.sleeping) return;
  r.hold = now + 4000; if (d !== D()) packNext[d.id] = Math.max(packNext[d.id] || 0, now + 4000);
  if (RM.paused.size || (typeof blOn === 'function' && blOn())) return; // held (ball play): the pet counts, the dog stays where the game put it
  if (r.petFront && now - r.petFront < 9000) return; r.petFront = now;
  const z = rmZoneOf(S.place); if (r.y >= z.y1 - 40) return;
  const to = rmFrontSpot(d); if (!to || Math.hypot(to[0] - r.x, to[1] - r.y) < 30) return;
  const there = () => { r.holdLv = to.lv; r.hold = Math.max(r.hold, performance.now() + 4000); if (d !== D()) packNext[d.id] = Math.max(packNext[d.id] || 0, r.hold); }; // the moment starts once it is there
  if (d === D()) { if (busy || S.sleeping) return; if (IDLE.act) idleStop(); rmTo(d, to[0], to[1], { anchor: true, pose: 'happy', done: there }); }
  else { r.q = null; rmTo(d, to[0], to[1], { pose: 'happy', done: there }); }
}

/* ---------------- the scene ---------------- */
function rmTick() {
  if (!S || !rmScene() || !$('#pack')) return; const now = performance.now(); if (now < RM.tickAt) return; RM.tickAt = now + 200;
  if (!RM.no || now > RM.noAt || now > (RM.valAt || 0)) { // held (ball play, photo mode, a modal, training): nobody is walked off its spot
    RM.valAt = now + 3000; // v2.12 LAYOUT: its own 3 s clock (the Dog Card visitors rescan every 400 ms, 40_dogcards.js dcFrame, which kept RM.noAt ahead and starved this check)
    const n0 = RM.no ? RM.no.length : -1; rmScan();
    if (rmFree()) rmValidate(false);
    else if (!rmWander() && n0 >= 0 && RM.no && RM.no.length !== n0 && rmOn() && modal.hidden && !TRN && !(typeof blOn === 'function' && blOn())) rmValidate(true); // the harness: a prop that came later (a snow drift) is stepped off at once
  }
  if (isPhone() || grWide()) rmLookSync(); // v2.15: the look chips on desktop too in a wide place
  exRoamTick(now); // v2.13: the occasional face while a dog stands or sniffs (its own gates, also with the walking pinned off)
  if (!rmFree()) return;
  rmDogs().forEach((d) => { if (d !== D()) rmQTick(d, now); });
  if (grOn()) grSep(0.2); // v2.15: standing dogs ease apart
  rmAttention(now);
}
function rmSceneUp() {
  if (!S || !$('#pack')) return; rmAdopt(); RM.up = performance.now(); if (rmScene()) { const lr = rmSt(D()); if (lr.nosz) { lr.nosz = false; rmPaint(D()); } } // back from the bath: the leader takes its size again
  rmScan(); rmValidate(true); rmDepth(); // the scene is in the DOM now: read its tappable things and step anybody off them before the first frame (phones, v2.12: and into the crop)
  requestAnimationFrame(() => { if (!rmScene() && cur.mode !== 'bath') return; rmScan(); rmValidate(true); rmDepth(); if (isPhone()) rmLookSync(); });
}
on('yard:enter', rmSceneUp);

/* ---------------- phones: the wide crop and the look-left / look-right chips (section 5.2) ---------------- */
function rmCropW() { const svg = $('#view > svg.world'); if (!svg) return RM_CROP; const vb = svg.viewBox.baseVal; return vb && vb.width ? vb.width : RM_CROP; }
// the crop width on this phone: about RM_CROP, but never so wide that a tappable thing in the scene (the missions clipboard is the smallest,
// 120 x 71 units) drops under 44 px. vw: the view's width in px, native: the crop at zoom 1
function rmCropFit(vw, native) {
  // the smallest side is read once per scene build, before the seasonal props come (they size their own 48 px tap rects): a later read would narrow
  // the crop after the festival stall or the Fortune box had picked their spot inside it
  const svg = $('#view > svg.world');
  if (!RM.side || RM.side.svg !== svg) { rmScan(); const small = (RM.no || []).filter((b) => b[4] !== 'btn' && b[4] !== 'scene' && b[4] !== 'dctag' && b[4] !== 'msCardG' && b[4] !== 'prop' && b[4] !== 'decor' && b[4] !== 'fest' && b[2] < 330 && b[3] < 270).map((b) => Math.min(b[2], b[3])); RM.side = { svg, v: small.length ? Math.min(...small) : 1e9 }; } // the clipboard grows its own 48 px tap rect (24_missions.js)
  // the nursery basket comes after the read (13c_litter.js, on yard:enter): its own hit rect counts whenever a litter is drawn
  const nb = (S.place === 'yard' || S.place === 'house') && (S.litters || []).some((x) => dogById(x.mum)), side = Math.min(RM.side.v, nb ? Math.min(NURSERY_AT.hit[2], NURSERY_AT.hit[3]) : 1e9); return clamp(Math.min(RM_CROP, native * RM_WIDEN, (vw * side) / 46), native, RM_CROP);
}
// the world x span of every dog's tap rect (and the bowl at home): where the phone camera centres
function rmSpan() {
  let L = 1e9, R = -1e9; rmDogs().forEach((d) => { const r = rmSt(d), lead = d === D(), T = rmTapBox(lead ? r.hx : r.tw ? (r.tw.end || [r.tw.x1])[0] : r.x, lead ? r.hy : r.y, rmK(r)); L = Math.min(L, T[0]); R = Math.max(R, T[0] + T[2]); }); // the leader by its own spot (its errands do not move the home crop)
  if (L > R) { L = 186; R = 530; } return [L, R];
}
function rmLookSync() {
  const svg = $('#view > svg.world'); if (!svg || (!isPhone() && !grWide()) || !rmScene()) return;
  const vb = svg.viewBox.baseVal; if (!vb || !vb.width) return; const cw = grWide() ? grCam() : null, x0 = cw ? cw.x : vb.x, x1 = cw ? cw.x + cw.w : vb.x + vb.width; // v2.15: what shows of a wide place
  // v2.12 LAYOUT: a dog counts when its tap rect is cut by the crop edge (more than 12 world units of it off screen), not only when its feet are off
  // (a big dog stood half off screen with no chip)
  const off = (side) => rmDogs().filter((d) => { const r = rmSt(d), T = rmTapBox(r.x, r.y, rmK(r)); return side < 0 ? T[0] < x0 - 12 && T[0] + T[2] / 2 < (x0 + x1) / 2 : T[0] + T[2] > x1 + 12 && T[0] + T[2] / 2 >= (x0 + x1) / 2; });
  [['rmLookL', -1], ['rmLookR', 1]].forEach(([id, side]) => {
    const l = off(side); let b = $('#' + id);
    if (!l.length || (typeof phPeekOn !== 'undefined' && phPeekOn)) { if (b) b.hidden = true; return; }
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'iconbtn rm-look ' + (side < 0 ? 'left' : 'right'); view.appendChild(b);
      b.onclick = (e) => { e.stopPropagation(); SFX.click(); const ds = off(side); if (!ds.length) return; const v = rmCropW() / 2, tb = ds.map((d) => { const r = rmSt(d); return rmTapBox(r.x, r.y, rmK(r)); }), x = side < 0 ? Math.min(...tb.map((T) => T[0])) - 16 + v : Math.max(...tb.map((T) => T[0] + T[2])) + 16 - v; clearTimeout(phPanT); if (grWide()) { grLookAt(x); return; } phCamHome = clamp(x, v, 1000 - v); camTo(phCamHome, 0.6); }; // v2.15: a wide place looks there a while (43_ground.js) // v2.12: the whole tap rect comes into view
    }
    // a dog chip, not the scene's look-around arrow (#phPeek): the head of the dog out there (as in the HUD row) with a small arrow pointing to it
    const key = l.map((d) => d.id + coatNameOf(d)).join(); if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = `<span class="rm-head">${headSVG(l[0])}</span><svg class="rm-arrow" viewBox="0 0 20 24" aria-hidden="true"><path d="M6 4 Q13 10 14 12 Q12 15 6 20" fill="none" stroke="#5B3D32" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>${l.length > 1 ? `<i class="rm-n">${l.length}</i>` : ''}`; }
    b.hidden = false; rmLookPlace(b); const n = l.map((d) => d.name); b.setAttribute('aria-label', tt('roam.look', '{side, select, left {Look left: {names}} other {Look right: {names}}}', { side: side < 0 ? 'left' : 'right', names: tlist(n) })); b.title = n.join(', ');
  });
}

// overlap leftovers (24 Nov 2026): on a narrow phone a look chip at its usual height (39_roam.css) can sit over a decoration or the yard visitor
// and its name chip. It moves up or down the screen's side, by the least, to where it covers none of them (nor the house, the mailbox, the bowl)
// and none of the buttons and chips on the view; with no clear height, to the one that covers the least of them. Measured again only when the crop, the view or what is out there changes
const RM_LOOK_STEP = 8, RM_LOOK_REACH = 200;
function rmLookPlace(b) {
  const svg = $('#view > svg.world'), vb = svg && svg.viewBox.baseVal; if (!svg || !vb) return;
  const art = [...svg.querySelectorAll('[data-decor], #visitorG, #houseG, #mailboxG, #bowlG')].filter((e) => !e.closest('#pack')), vr = view.getBoundingClientRect();
  const box = (e) => { const r = e.getBoundingClientRect(); return r.width && r.height ? [r.left, r.top, r.right, r.bottom] : null; };
  const hard = [...document.querySelectorAll('#status, #placeBtns .btn, #ddWish:not([hidden]), #phPeek, #msBtn:not([hidden]), #hpStrip, #hpWish:not([hidden]), #slLook, #bar:not([hidden]), #view .rm-look')].filter((e) => e !== b && !e.hidden && e.getClientRects().length > 0).map(box).filter(Boolean);
  const key = [Math.round(vb.x), Math.round(vb.width), Math.round(vr.width), Math.round(vr.height), art.length, b.className, hard.map((q) => Math.round(q[1]) + ':' + Math.round(q[0])).join(' ')].join();
  if (b.dataset.at === key) return; b.dataset.at = key; b.style.top = '';
  // v2.34: a decoration counts by its drawing (the ink of its art), not its catalogue box (the art's <svg> is as big as the box), and a decoration
  // or the visitor (pri 1) weighs before the house, the mailbox and the bowl: in a full yard (the veggie patch kept clear) the side of a 360 px
  // phone can have no height clear of everything, and the chip then rather sits on the house than on a thing in the yard
  const ink = (e) => { const s = e.matches('[data-decor]') && e.querySelector('svg'); if (!s) return box(e); let q = null; [...s.children].forEach((c) => { if (c.tagName === 'defs' || c.tagName === 'title') return; const r = c.getBoundingClientRect(); if (!r.width) return; q = q ? [Math.min(q[0], r.left), Math.min(q[1], r.top), Math.max(q[2], r.right), Math.max(q[3], r.bottom)] : [r.left, r.top, r.right, r.bottom]; }); return q || box(e); };
  const soft = art.map((e) => { const q = ink(e); return q && q.concat(e.matches('[data-decor], #visitorG') ? 1 : 0); }).filter(Boolean);
  const r0 = b.getBoundingClientRect(); if (!r0.height) return;
  const at = (dy) => [r0.left, r0.top + dy, r0.right, r0.bottom + dy], ov = (a, q) => Math.max(0, Math.min(a[2], q[2]) - Math.max(a[0], q[0])) * Math.max(0, Math.min(a[3], q[3]) - Math.max(a[1], q[1]));
  const cost = (dy) => { const a = at(dy); if (a[1] < vr.top + 4 || a[3] > vr.bottom - 4 || hard.some((q) => ov(a, q) > 0)) return null; const c = [0, 0]; soft.forEach((q) => { c[q[4] ? 0 : 1] += ov(a, q); }); return c; };
  const less = (c, d) => c[0] < d[0] - 1e-6 || (c[0] <= d[0] + 1e-6 && c[1] < d[1] - 1e-6), clear = (c) => c[0] + c[1] < 1e-6;
  // the heights tried, nearest first: the steps, and (v2.34) the chip just above or below each thing and button in reach, so a gap barely the
  // chip's height is found
  const dys = [];
  for (let d = RM_LOOK_STEP; d <= RM_LOOK_REACH; d += RM_LOOK_STEP) dys.push(d, -d);
  soft.concat(hard).forEach((q) => { dys.push(q[3] - r0.top, q[1] - r0.bottom); });
  const seq = dys.filter((dy) => dy && Math.abs(dy) <= RM_LOOK_REACH).sort((p, q) => Math.abs(p) - Math.abs(q) || q - p);
  let best = { dy: 0, c: cost(0) }; if (best.c && clear(best.c)) return; if (best.c == null) best.c = [1e9, 1e9];
  for (const dy of seq) { const c = cost(dy); if (c != null && less(c, best.c)) { best = { dy, c }; if (clear(c)) break; } } // the first clear height, else the one that covers the least (of the things first)
  if (best.dy) b.style.top = (r0.top - vr.top + best.dy) + 'px';
}
// the colour above the scene when the phone zooms out: the top of the scene's sky (or wall) rect
function rmSky() {
  const svg = $('#view > svg.world'); if (!svg) return ''; let col = '';
  [...svg.querySelectorAll('#sceneG rect')].slice(0, 12).forEach((r) => {
    if (+(r.getAttribute('width') || 0) < 1000 || +(r.getAttribute('y') || 0) > 0 || r.getAttribute('opacity')) return;
    const f = r.getAttribute('fill') || '', m = /url\(#([^)]+)\)/.exec(f), g = m && svg.querySelector('#' + CSS.escape(m[1]));
    if (g && /Gradient$/.test(g.tagName)) { const st = g.querySelector('stop'); if (st) col = st.getAttribute('stop-color') || col; } else if (!m && f) col = f; // a pattern (paper grain) is drawn over the sky: skip it
  });
  return col;
}

/* ---------------- test hook ---------------- */
function rmExpose() {
  if (!window.__paw) return;
  window.__paw.rm = { on: () => rmOn(), free: () => rmFree(), dogs: () => rmDogs().map((d) => d.id), pos: (id) => rmPos(dogById(id) || D()), scale: (y) => rmScale(y), zone: (p) => rmZone(p),
    set: (id, o) => rmSet(dogById(id), o), to: (id, x, y, o) => rmTo(dogById(id), x, y, o || {}), pause: (t) => rmPause(t), resume: (t) => rmResume(t), ok: (id, x, y) => rmOk(dogById(id), x, y, rmKd(dogById(id) || D(), y)),
    size: (id) => { const d = dogById(id) || D(); return { cls: sizeOf(d), k: sizeK(d), ck: sizeClassK(d) }; }, sizeK: (key) => sizeK(key), grow: SIZE_GROW, // v2.11.1: k = the scene factor (growth x class), ck = the class
    scan: () => { rmScan(); return RM.no; }, validate: () => { rmScan(); rmValidate(true); }, act: (id) => rmPackAct(dogById(id)), ask: (id) => rmAsk(dogById(id) || D(), true), petAgo: (id) => rmPetAgo(dogById(id)), span: () => rmSpan(),
    keep: () => { rmScan(); return (RM.keep || []).map((b) => b.slice()); }, // overlap review S2: the keep-clear boxes (the mailbox, the door)
    hard: (x, y) => rmHard(x, y), soft: (x, y) => rmSoft(x, y, rmScale(y)), softAt: (id, x, y) => rmSoft(x, y, rmKd(dogById(id) || D(), y)), route: (x0, y0, x1, y1) => rmRoute(x0, y0, x1, y1), cands: (id, lv) => rmCands(dogById(id) || D(), lv == null ? true : lv).length,
    least: (id) => rmLeast(dogById(id) || D()),
    gst: (id) => { const r = rmSt(dogById(id) || D()); return { lift: r.lift || 0, grIn: r.grIn == null ? null : r.grIn, grSpot: r.grSpot == null ? null : r.grSpot, grHid: !!r.grHid }; }, // v2.15: the ground act state (lift, in a prop, hidden)
    spot: (id, sid) => { const d = dogById(id), f = typeof grFloor === 'function' ? grFloor() : null, s = f && (f.spots || []).find((x) => String(x.id) === String(sid)), st = s ? grSpotSteps(d, s) : null; if (!st) return false; rmStop(d); rmQueue(d, st); return true; }, // v2.15: run one floor spot act now
    crop: () => rmCropWin(), info: (id) => { const r = rmSt(dogById(id) || D()); return { x: r.x, y: r.y, fix: !!r.fix, walk: !!r.tw, q: !!r.q, hold: r.hold > performance.now(), inCrop: rmInWin(r.x, rmK(r), rmCropWin()) }; }, // v2.12 LAYOUT: the phone home crop
    calm: (id, ms) => { const d = dogById(id), t = performance.now() + ms; rmSt(d).askNext = t; RM.askAt = Math.max(RM.askAt, t - 25000); if (d === D()) { IDLE.nextAt = t; if (IDLE.act) idleStop(); } else packNext[d.id] = t; }, // this dog stops what it does and starts nothing of its own for ms
    tap: (id) => { const d = dogById(id), r = rmSt(d); return rmTapBox(r.x, r.y, rmK(r)); }, get moving() { return rmDogs().filter((d) => rmSt(d).tw || rmSt(d).q).map((d) => d.id); } };
}
on('game:ready', () => setTimeout(rmExpose, 0));
on('yard:enter', () => { if (!window.__paw || !window.__paw.rm) rmExpose(); });
setTimeout(rmExpose, 0);
// rainy days: a weather change redraws the pack dogs and the Dog Card visitors, wet or dry (rmPaint and dcPaint redraw only a dog whose look changed)
on('scene:redraw', () => { if (!S || !rmScene()) return; rmDogs().forEach((d) => { if (d !== D()) rmPaint(d); }); if (typeof DC === 'object' && DC && Array.isArray(DC.vis) && typeof dcPaint === 'function') DC.vis.forEach((v) => dcPaint(v)); });
