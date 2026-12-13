/* ======================= v2.36 "Draw your own": 63_draw.js (tag dw, V236.md; design docs/design/draw-your-own.md) =======================
   Players draw a crayon picture on an 8 x 8 grid with 8 crayons, their dog wears it on the Doodle Bandana, it flies on the Doodle Flag in the
   yard, and every drawing has a short code (DRAW-xxxx-...) to pass on. The code IS the drawing: nothing is stored on our server, and a drawing
   shows in another player's game only when that player typed or opened its code (V236.md 0.2, 6). Free: no coins anywhere (V236.md 0.5).
   Screens (openModal): the Sketchbook (dwBook), the page menu (dwPage), the drawing screen (dwDraw), the code sheet (dwCode), the share
   picture (dwShare, through shareDog in 58_share.js). Gerald's crayon letter (dwLetter) and a link code (#draw=, dwLinkRead) wait for a calm yard.
   Under the test harness nothing of it shows without prefs.dwTest (dwOn). Save S.dw by v236Fields (migrate, freshState; cleaned first by dwClean).
   Art: dwSVG (the page picture) is game code. The Doodle Bandana on the dog (NECK2 in dogs/pawart_dogs.js, option dw), the Doodle Flag
   (PawArt.prop('dwflag', { c }) in world/pawart_world_w.js) and the two item cards (PawArt.item) are art (V236.md 9).
   Test hook: window.__paw.dw. */
function dwOn() { return !navigator.webdriver || !!(typeof prefs !== 'undefined' && prefs && prefs.dwTest); }

/* ---------------- the crayons and the code (V236.md 4: append only, index order for ever) ---------------- */
const DW_PAL = [['cream', '#FFF6E4'], ['pink', '#F47C9C'], ['red', '#E8322B'], ['yellow', '#FFD84A'], ['green', '#3FA45A'], ['blue', '#4FA8E6'], ['purple', '#A98BE3'], ['ink', '#5B3D32']];
const DW_HEX = DW_PAL.map((p) => p[1]);
const DW_ALPH = '023456789ABCDEFGHJKMNPQRSTUVWXYZ'; // 32: no 1, I, L, O
const DW_LENS = [4, 11, 18, 19, 23, 32, 42]; // every length a v1 code can have (characters, without DRAW- and dashes)
const DW_PAGES = 8, DW_UNDO = 20, DW_MAXN = 1000000;
const DW_BAND = 'Doodle Bandana', DW_FLAG = 'Doodle Flag';
const DW_LINK = 'https://doodledoggo.app/play/?src=draw#draw=';
const DW_CELLS_RE = /^[0-7]{64}$/;
const DW_BLANK = '0'.repeat(64);
// the four stamps, 3 x 3 cells row by row (1 = the current crayon), placed with their middle on the tapped cell and cut at the edges
const DW_STAMPS = { heart: '101111010', paw: '101010111', star: '010111101', bone: '101111101' };
const DW_STAMP_KEYS = Object.keys(DW_STAMPS);
const DRW = { calm: 0, ed: null, flagOver: null, letters: 0, keyOn: false, exposed: false, prev: {}, off: {}, readyAt: Date.now() }; // prev, off: Put on / Take it off in this visit (memory only)

const dwBits = (v, n) => v.toString(2).padStart(n, '0');
// FNV-1a 32 over the bits packed into bytes, most significant first, the last byte padded with 0
function dwFnv(bits) { let h = 0x811c9dc5; for (let i = 0; i < bits.length; i += 8) { h ^= parseInt((bits.slice(i, i + 8) + '0000000').slice(0, 8), 2); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const dwCellsOk = (c) => typeof c === 'string' && DW_CELLS_RE.test(c);
// item: 0 the bandana, 1 the flag. One drawing has one code: mirrored when every row is its own mirror, the smallest mode that holds its colours,
// the palette = the colours used, then the lowest unused indices, ascending
function dwEnc(cells, item) { return dwEncRaw(cells, item === 1 ? 1 : 0); }
// it: the item bits as they stand (0-3: dwDec compares a code with the one the encoder makes, so only canonical codes read)
function dwEncRaw(cells, it) {
  if (!dwCellsOk(cells)) return '';
  const c = [...cells].map(Number);
  const mir = [0, 1, 2, 3, 4, 5, 6, 7].every((y) => [0, 1, 2, 3].every((x) => c[y * 8 + x] === c[y * 8 + 7 - x]));
  const used = [...new Set(c)].sort((a, b) => a - b), mode = used.length === 1 ? 3 : used.length <= 2 ? 0 : used.length <= 4 ? 1 : 2;
  const want = [2, 4, 8, 1][mode], pal = mode === 2 ? [0, 1, 2, 3, 4, 5, 6, 7] : used.slice();
  for (let k = 0; pal.length < want; k++) if (!pal.includes(k)) pal.push(k);
  pal.sort((a, b) => a - b);
  const per = [1, 2, 3, 0][mode];
  let s = dwBits(0, 2) + dwBits(it, 2) + (mir ? '1' : '0') + dwBits(mode, 2);
  if (mode !== 2) pal.forEach((p) => { s += dwBits(p, 3); });
  if (per) for (let y = 0; y < 8; y++) for (let x = 0; x < (mir ? 4 : 8); x++) s += dwBits(pal.indexOf(c[y * 8 + x]), per);
  s += dwBits(dwFnv(s) & 1023, 10);
  while (s.length % 5) s += '0';
  let out = ''; for (let i = 0; i < s.length; i += 5) out += DW_ALPH[parseInt(s.slice(i, i + 5), 2)];
  return out;
}
// a bare code -> { cells, item } (item 0 or 1), or { err: 'newer' | 'bad' }. The result is only ever drawn as coloured cells
function dwDec(code) {
  const bad = { err: 'bad' };
  if (typeof code !== 'string' || !DW_LENS.includes(code.length)) return bad;
  let b = ''; for (const ch of code) { const i = DW_ALPH.indexOf(ch); if (i < 0) return bad; b += dwBits(i, 5); }
  const rd = (at, n) => parseInt(b.slice(at, at + n), 2);
  if (rd(0, 2) !== 0) return { err: 'newer' };
  const item = rd(2, 2) === 1 ? 1 : 0, mir = b[4] === '1', mode = rd(5, 2), palN = [2, 4, 0, 1][mode], per = [1, 2, 3, 0][mode];
  const nCells = per ? (mir ? 32 : 64) : 0, total = 7 + palN * 3 + nCells * per + 10;
  if (code.length !== Math.ceil(total / 5)) return bad;
  let at = 7; const pal = [];
  for (let k = 0; k < palN; k++) { const v = rd(at, 3); at += 3; if (pal.length && v <= pal[pal.length - 1]) return bad; pal.push(v); }
  const look = mode === 2 ? [0, 1, 2, 3, 4, 5, 6, 7] : pal, c = new Array(64);
  if (mode === 3) c.fill(pal[0]);
  else for (let y = 0; y < 8; y++) for (let x = 0; x < (mir ? 4 : 8); x++) { const v = rd(at, per); at += per; if (v >= look.length) return bad; c[y * 8 + x] = look[v]; if (mir) c[y * 8 + 7 - x] = look[v]; }
  if ((dwFnv(b.slice(0, at)) & 1023) !== rd(at, 10)) return bad;
  if (/1/.test(b.slice(at + 10))) return bad; // the pad bits are zeros
  const cells = c.join('');
  if (dwEncRaw(cells, rd(2, 2)) !== code) return bad; // review: one drawing, one code (no unmirrored twin, no spare palette entries); the item bits 2 and 3 stay readable (V236.md 4.2)
  return { cells, item };
}
// step 1-2 of reading (V236.md 4.3): a pasted link's code (up to &, a space or #), upper case, no spaces, dashes, dots or underscores, O as 0, no leading DRAW
const DW_SEP = /[\s\-_.‐-―−ー・－]/g;
function dwNormP(text) {
  let s = String(text == null ? '' : text).slice(0, 200), pre = false;
  const m = s.match(/draw=([^&\s#]*)/i); if (m) { s = m[1]; pre = true; }
  try { s = s.normalize('NFKC'); } catch (e) { /* an old engine */ }
  s = s.toUpperCase().replace(DW_SEP, '').replace(/O/g, '0');
  if (s.startsWith('DRAW')) { s = s.slice(4); pre = true; }
  return { s, pre };
}
const dwNorm = (text) => dwNormP(text).s;
// review fix 8 (V236.md 15): a DRAW-... token inside a sentence ("My code is DRAW-23RW-SJMR-Z4A, try it!"): DRAW, a separator, then letters and digits
// joined by dashes, dots or underscores; a space or other punctuation ends it. Never cut shorter: the token is read whole or not at all
function dwTokens(text) {
  let s = String(text == null ? '' : text).slice(0, 200); try { s = s.normalize('NFKC'); } catch (e) { /* an old engine */ }
  const out = [], re = /(?:^|[^0-9A-Za-z])DRAW[\s\-_.:]*([0-9A-Za-z]+(?:[\-_.][0-9A-Za-z]+)*)/gi; let m;
  while ((m = re.exec(s)) && out.length < 4) out.push(m[1].toUpperCase().replace(DW_SEP, '').replace(/O/g, '0'));
  return out;
}
// why a bare candidate opens no drawing ('' when it does). pre: it came with DRAW or a link. The version comes before the length (a newer game may make
// other lengths), and "newer" is said only when it is the likeliest reading: never when one changed first character makes a v1 code (then it is a typo),
// and without DRAW or a link only for a length a code has
function dwWhy(s, pre) {
  if (!s) return '';
  const odd = [...s].filter((ch) => !DW_ALPH.includes(ch));
  if (odd.length) return odd.every((ch) => /[1IL]/.test(ch)) ? 'bad_letter' : 'bad';
  if (DW_ALPH.indexOf(s[0]) >= 8) {
    if (DW_LENS.includes(s.length) && [...DW_ALPH.slice(0, 8)].some((ch) => !dwDec(ch + s.slice(1)).err)) return 'bad';
    return (pre ? s.length >= 4 && s.length <= 60 : DW_LENS.includes(s.length)) ? 'newer' : 'bad';
  }
  if (!DW_LENS.includes(s.length)) return 'bad';
  const r = dwDec(s); return r.err ? 'bad' : '';
}
// the whole reading: { ok, code, cells, item } or { ok: false, why: '' (nothing typed) | 'bad' | 'bad_letter' | 'newer' }. The whole text first (a code typed
// with spaces), then each DRAW-... token in it; the kind line is the first token's when the whole text is more than a code
function dwRead(text) {
  const w = dwNormP(text); if (!w.s) return { ok: false, why: '' };
  const cands = [w].concat(w.pre && /draw=/i.test(String(text)) ? [] : dwTokens(text).map((s) => ({ s, pre: true })));
  for (const c of cands) if (!dwWhy(c.s, c.pre)) { const r = dwDec(c.s); return { ok: true, code: c.s, cells: r.cells, item: r.item }; }
  const c = cands.length > 1 ? cands[1] : w;
  return { ok: false, why: dwWhy(c.s, c.pre) || 'bad' };
}
// shown as DRAW- and groups of 4
const dwShow = (code) => (code ? 'DRAW-' + code.match(/.{1,4}/g).join('-') : '');
const dwLinkOf = (code) => DW_LINK + code;
function dwKindLine(why) {
  return why === 'bad_letter' ? tt('dw.bad_letter', 'Drawing codes never use I, L or 1. Check that letter.')
    : why === 'newer' ? tt('dw.newer', 'This drawing was made in a newer Doodle Doggo. Update the game to see it.')
      : why ? tt('dw.bad', 'Hmm, that code doesn\'t open a drawing. Check the letters and try again.') : '';
}

/* ---------------- save (V236.md 7): additive, S.v stays 1 ---------------- */
const dwDefault = () => ({ pg: new Array(DW_PAGES).fill(null), band: {}, flag: -1, n: 0, sh: 0, got: 0, gift: '', fr: 0, sp: 0, fw: 0, fp: 0 }); // fr: the "Show a friend" chip was shown (playtest P2b); sp: the Sketchbook sticker page has been in this save's book (V236.md 19); fw: the Doodle Flag waits put away for room, fp: the player placed the flag in Decorating (V236.md 20)
const dwWhole = (v) => (Number.isInteger(v) && v >= 0 && v <= DW_MAXN ? v : 0);
// at the top of migrate(), right after the security round: every field checked, a bad one gets its default; keys S.dw does not know are kept as they are
function dwClean(s) {
  if (!s || typeof s !== 'object') return s;
  const o = s.dw;
  if (!o || typeof o !== 'object' || Array.isArray(o)) { s.dw = dwDefault(); return s; }
  const pg = (Array.isArray(o.pg) ? o.pg.slice(0, DW_PAGES) : []).map((p) => (p && typeof p === 'object' && !Array.isArray(p) && dwCellsOk(p.c) && (p.k === 0 || p.k === 1) && (p.f === 0 || p.f === 1) ? { c: p.c, k: p.k, f: p.f } : null));
  while (pg.length < DW_PAGES) pg.push(null);
  o.pg = pg;
  const band = {}; if (o.band && typeof o.band === 'object' && !Array.isArray(o.band)) Object.keys(o.band).forEach((id) => { const i = o.band[id]; if (dogIdOk(id) && Number.isInteger(i) && i >= 0 && i < DW_PAGES && pg[i]) band[id] = i; });
  o.band = band;
  o.flag = Number.isInteger(o.flag) && o.flag >= 0 && o.flag < DW_PAGES && pg[o.flag] ? o.flag : -1;
  o.n = dwWhole(o.n); o.sh = dwWhole(o.sh); o.got = dwWhole(o.got);
  o.gift = typeof o.gift === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.gift) ? o.gift : '';
  o.fr = o.fr === 1 ? 1 : 0;
  o.sp = o.sp === 1 ? 1 : 0;
  o.fw = o.fw === 1 ? 1 : 0; o.fp = o.fp === 1 ? 1 : 0;
  return s;
}
// from migrate() (after v235Fields) and freshState(): defaults, then the bandana pages of dogs that are not in the save go
function v236Fields(s) {
  if (!s || typeof s !== 'object') return s;
  dwClean(s);
  if (Array.isArray(s.dogs)) { const ids = new Set(s.dogs.filter((d) => d && typeof d === 'object').map((d) => d.id)); Object.keys(s.dw.band).forEach((id) => { if (!ids.has(id)) delete s.dw.band[id]; }); }
  return s;
}
const dwS = () => (S ? (v236Fields(S), S.dw) : null);
const dwHas = () => !!S && (owns('clothes', DW_BAND) || !!(S.decor && S.decor[DW_FLAG]));

/* ---------------- the items (V236.md 7) ---------------- */
// the Doodle Flag: a yard decoration given by Gerald's letter, a reward never sold. Appended after the Nice City decorations (61_nicecity.js), so the yard
// rows of HM_DECOR keep FR_DECOR's order (the friends list, 50_friends.js: index 42). The catalogue spot (art review, V236.md 18): open lawn at the front, between
// the bowl and the dog at rest, in the first home view at 360 x 640, 390 x 844 and 1280 x 720 (a phone at 390 x 844 shows world x 79-591 at first), clear of the
// mailbox, the veggie patch and its sign, the Garden and Go inside buttons, the phone bar and the pack dogs' spots; only its knob comes near the corner of the dog's
// tap box at rest. A gift lands there when nothing is in the way, else at the clear spot nearest to it (dwFlagSpot)
Object.assign(HM_DECOR, {
  'Doodle Flag': { prop: 'dwflag', at: [292, 494, 66, 102], vb: [110, 170], room: 'yard', zone: 'floor', kind: 'decor', reward: true, dw: true, story: 'A garden flag on a little crossbar, made for your own crayon drawing. Fly any page of your sketchbook on it.' }
});
// the page a dog's Doodle Bandana shows: only for my own dogs, only while it wears the bandana (outfit: what it is drawn in, default what it wears)
function dwDogCells(d, outfit) {
  if (!S || !S.dw || !d || typeof d !== 'object') return null;
  const neck = outfit && typeof outfit === 'object' ? outfit.neck : d.outfit && d.outfit.neck;
  if (neck !== DW_BAND || !Array.isArray(S.dogs) || !S.dogs.some((x) => x && x.id === d.id)) return null;
  const i = S.dw.band[d.id], pg = Number.isInteger(i) ? S.dw.pg[i] : null;
  return pg ? pg.c : null;
}
// the dog render keys that hold the outfit (03_yard.js renderDog) add the cells
function dwKey(d, outfit) { const c = dwDogCells(d, outfit); return c ? '|dw:' + c : ''; }
const dwFlagCells = () => { const D0 = S && S.dw; if (DRW.flagOver) return DRW.flagOver.c || null; const pg = D0 && D0.flag >= 0 ? D0.pg[D0.flag] : null; return pg ? pg.c : null; };

// the flag in the yard: world W's prop with the page's cells (world/pawart_world_w.js); no cells: the plain cream flag
function dwFlagArt(cells) { return artReal('prop', 'dwflag', cells ? { c: cells } : {}); }
const dwItemArt = (n) => (typeof itemArt === 'function' ? itemArt(n) : art('item', n));

/* ---------------- the page picture: dwSVG(cells, size) (pure: crayon cells, waxy strokes, a faint pencil grid; no ids) ---------------- */
// the cells' corners wobble a little inside the grid (the outer edge stays on the frame, so every fill stays inside its outline); the same wobble on every page
const DW_JIT = (() => { const r = seeded(236), J = []; for (let i = 0; i < 81; i++) J.push([(r() - 0.5) * 2.4, (r() - 0.5) * 2.4]); return J; })();
const DW_WAX = (() => { const r = seeded(4236), W = []; for (let i = 0; i < 64; i++) { const x0 = (i % 8) * 40, y0 = Math.floor(i / 8) * 40; let d = ''; for (let k = 0; k < 3; k++) { const a = x0 + 40 * (0.14 + r() * 0.18), b = y0 + 40 * (0.26 + k * 0.24 + (r() - 0.5) * 0.06); d += `M${f1(a)} ${f1(b + 4.4)}L${f1(a + 22)} ${f1(b - 4)}`; } W.push(d); } return W.join(''); })();
function dwCorner(x, y) { const j = DW_JIT[y * 9 + x], ex = x === 0 || x === 8, ey = y === 0 || y === 8; return [f1(x * 40 + (ex ? 0 : j[0])), f1(y * 40 + (ey ? 0 : j[1]))]; }
function dwCellPath(i) { const x = i % 8, y = Math.floor(i / 8), p = [dwCorner(x, y), dwCorner(x + 1, y), dwCorner(x + 1, y + 1), dwCorner(x, y + 1)]; return 'M' + p.map((q) => q[0] + ' ' + q[1]).join('L') + 'Z'; }
const DW_CELLP = Array.from({ length: 64 }, (_, i) => dwCellPath(i));
const DW_GRID = (() => { let g = ''; for (let i = 1; i < 8; i++) g += `M${i * 40} 2V318M2 ${i * 40}H318`; return g; })();
const DW_FRAME = 'M1.5 2.2 Q80 0.6 160 1.8 T318.6 1.4 Q319.6 80 318.2 160 T318.8 318.4 Q240 319.6 160 318.2 T1.2 318.8 Q0.4 240 1.8 160 T1.5 2.2 Z';
function dwCellsSVG(cells, o) {
  o = o || {}; let s = '';
  for (let i = 0; i < 64; i++) s += `<path${o.live ? ` data-dwc="${i}"` : ''} d="${DW_CELLP[i]}" fill="${DW_HEX[+cells[i]] || DW_HEX[0]}"/>`;
  return s + `<path d="${DW_WAX}" stroke="#fff" stroke-opacity=".26" stroke-width="2.8" stroke-linecap="round" fill="none"/>`
    + (o.grid === false ? '' : `<path d="${DW_GRID}" stroke="#5B3D32" stroke-opacity="${o.gridOp || 0.18}" stroke-width="1" fill="none"/>`);
}
function dwSVG(cells, size, o) {
  o = o || {}; const c = dwCellsOk(cells) ? cells : DW_BLANK, sz = Math.max(8, +size || 72);
  return `<svg class="dw-pic" viewBox="-3 -3 326 326" width="${sz}" height="${sz}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="0" y="0" width="320" height="320" fill="#fff"/>${dwCellsSVG(c, o)}<path d="${DW_FRAME}" fill="none" stroke="#5B3D32" stroke-width="${o.frameW || 5}" stroke-linejoin="round"/></svg>`;
}

// the guide for the Bandana tab (art review, V236.md 18): a little live bandana beside the canvas that shows what the dog will wear, by the dog art's own
// rule (PawArt.dwLook, dogs/pawart_dogs.js): a picture on one background colour as a patch sewn on a cloth of that colour, a pattern over the whole cloth,
// a blank page as the plain cream bandana. Seen from the front, so it reads the way it was drawn (the dog art turns the rows round when the dog faces left)
const DW_BP_OUT = 'M7 12 Q50 8.6 93 12.2 L51.4 75.4 Q50 77.6 48.6 75.4 Z';
function dwBandSVG(cells) {
  const c = dwCellsOk(cells) ? cells : DW_BLANK, PA = window.PawArt, lk = PA && PA.dwLook ? PA.dwLook(c) : { k: /^0{64}$/.test(c) ? 'plain' : 'pattern', bg: +c[0] };
  const Q = (u, v) => { const x = 7 + 86 * u, y = 12; return [f1(x + (50 - x) * v), f1(y + 64 * v)]; };
  let in_ = '';
  if (lk.k === 'plain') in_ = '<path d="M17 19.5H83" stroke="#B39C80" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>';
  else if (lk.k === 'pattern') { for (let i = 0; i < 64; i++) { const k = +c[i]; if (k === lk.bg) continue; const x = i % 8, y = i >> 3, a = Q(x / 8, y / 8), b = Q((x + 1) / 8, y / 8), d = Q((x + 1) / 8, (y + 1) / 8), e = Q(x / 8, (y + 1) / 8); in_ += `<path d="M${a}L${b}L${d}L${e}Z" fill="${DW_HEX[k]}" stroke="${DW_HEX[k]}" stroke-width=".6"/>`; } }
  else { const S = 37, x0 = 50 - S / 2, y0 = 13.5, g = S / 8; for (let i = 0; i < 64; i++) { const k = +c[i]; if (k === lk.bg) continue; in_ += `<rect x="${f1(x0 + (i % 8) * g - 0.15)}" y="${f1(y0 + (i >> 3) * g - 0.15)}" width="${f1(g + 0.3)}" height="${f1(g + 0.3)}" fill="${DW_HEX[k]}"/>`; }
    in_ += `<path d="M${f1(x0)} ${f1(y0)}V${f1(y0 + S)}H${f1(x0 + S)}V${f1(y0)}" fill="none" stroke="#5B3D32" stroke-width="1.6" stroke-linejoin="round" opacity=".75"/>`; }
  const bg = DW_HEX[lk.k === 'plain' ? 0 : lk.bg];
  return `<svg viewBox="0 0 100 84" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="dwBpClip"><path d="${DW_BP_OUT}"/></clipPath></defs><path d="${DW_BP_OUT}" fill="${bg}"/><g clip-path="url(#dwBpClip)">${in_}</g><path d="${DW_BP_OUT}" fill="none" stroke="#5B3D32" stroke-width="4.4" stroke-linejoin="round"/><path d="M3 7.4 q4.6-3 8.4 .6 q2.6 4.4-1.4 7.6 q-4.8 2.2-7.6-1.6 q-2-3.6 .6-6.6z" fill="${bg}" stroke="#5B3D32" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
}

/* ---------------- little crayon icons (no <text>) ---------------- */
const DW_IC = {
  draw: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 30 L26 11 L31 16 L12 35 L6 36 Z" fill="#FFD84A" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 36 L7 30 L12 35 Z" fill="#5B3D32"/><path d="M26 11 L29 8 L34 13 L31 16" fill="#F47C9C" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M27 33 L36 24 L38 26 L29 35 Z" fill="#4FA8E6" stroke="#5B3D32" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  crayon: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 30L28 8l6 6-22 22H6z" fill="#F47C9C" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 12l6 6M6 30l6 6" stroke="#5B3D32" stroke-width="2"/></svg>',
  fill: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 18l12-12 12 12-12 12z" fill="#CBE0F4" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 20c2 4 4 7 4 9a4 4 0 0 1-8 0c0-2 2-5 4-9z" fill="#4FA8E6" stroke="#5B3D32" stroke-width="1.8"/></svg>',
  mirror: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4V36" stroke="#5B3D32" stroke-width="2" stroke-dasharray="3 3"/><path d="M16 10L5 30h11z" fill="#F47C9C" stroke="#5B3D32" stroke-width="2" stroke-linejoin="round"/><path d="M24 10l11 20H24z" fill="#F9D0D9" stroke="#5B3D32" stroke-width="2" stroke-linejoin="round"/></svg>',
  stamp: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 22 h16 v8 h-16 z" fill="#E8322B" stroke="#5B3D32" stroke-width="2" stroke-linejoin="round"/><path d="M16 22 q0-6 4-10 q4 4 4 10" fill="#C98E5A" stroke="#5B3D32" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="9" r="4" fill="#C98E5A" stroke="#5B3D32" stroke-width="2"/><path d="M8 35 h24" stroke="#E8322B" stroke-width="2.4" stroke-linecap="round"/></svg>',
  undo: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 14h13a9 9 0 0 1 0 18H14" fill="none" stroke="#5B3D32" stroke-width="2.8" stroke-linecap="round"/><path d="M15 7l-7 7 7 7" fill="none" stroke="#5B3D32" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  plus: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 9V31M9 20H31" stroke="#8A7468" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5.2"/></svg>',
  clip: '<svg viewBox="0 0 24 40" aria-hidden="true"><path d="M8 36 V8 a5 5 0 0 1 10 0 V30 a3 3 0 0 1 -6 0 V12" fill="none" stroke="#7E8A96" stroke-width="2.6" stroke-linecap="round"/></svg>',
  code: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 12 h30 v18 h-30 z" fill="#FFF3B8" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M10 18 h4 M18 18 h4 M26 18 h4 M10 24 h20" stroke="#5B3D32" stroke-width="2.4" stroke-linecap="round"/></svg>',
  copy: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 9 h18 v22 h-18 z" fill="#FFFBF3" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 14 v20 h17" fill="none" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  flag: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 36 V6" stroke="#5B3D32" stroke-width="2.6" stroke-linecap="round"/><path d="M11 8 H32 L30 24 H11 Z" fill="#FFD84A" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M15 13 l4 4 l6 -6" fill="none" stroke="#E8322B" stroke-width="2.2" stroke-linecap="round"/></svg>',
  band: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 12 Q20 8 34 12 L21 33 Q20 35 19 33 Z" fill="#4FA8E6" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M16 17 q2-2 4 0 q2-2 4 0 q0 3-4 6 q-4-3-4-6z" fill="#E8322B"/></svg>',
  start: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 10 h24 v22 h-24 z" fill="#FFFBF3" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 30 L30 14" stroke="#F9D0D9" stroke-width="6" stroke-linecap="round"/><path d="M27 6 l6 6" stroke="#F47C9C" stroke-width="4" stroke-linecap="round"/></svg>',
  tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#FFFDF6" stroke="#5B3D32" stroke-width="1.6"/><path d="M7 12.6l3.4 3.5 6.9-7.6" fill="none" stroke="#3E9A5B" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
// a stamp's little picture in a crayon colour: a crayon doodle of the shape (art review: the 3 x 3 bitmaps read as four checker squares); the stamp itself stays 3 x 3
const DW_STAMP_ART = {
  heart: (c) => `<path d="M20 33.4C10.6 27 5.2 21.2 6.4 14.6C7.6 8.4 15.4 6.6 20 12.6C24.4 6.4 32.6 8.2 33.8 14.4C35 21 29.4 27 20 33.4Z" fill="${c}" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M11.4 14.8q1.2-3 4-3.2" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  paw: (c) => `<path d="M20 19.6c5.4 0 9.6 4.6 9.4 9.2c-.2 3.4-3.2 4.4-5.4 4c-2-.4-2.6-1.4-4-1.4s-2 1-4 1.4c-2.2.4-5.2-.6-5.4-4c-.2-4.6 4-9.2 9.4-9.2Z" fill="${c}" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/>`
    + [[8.6, 17.4, -20], [15, 10.2, -6], [25, 10.2, 6], [31.4, 17.4, 20]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="4.6" transform="rotate(${r} ${x} ${y})" fill="${c}" stroke="#5B3D32" stroke-width="2"/>`).join(''),
  star: (c) => `<path d="M20 4.6L24.4 14.6L35.2 15.4L27 22.6L29.6 33.4L20 27.6L10.4 33.6L13 22.6L4.8 15.6L15.6 14.4Z" fill="${c}" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/>`,
  bone: (c) => `<g transform="rotate(-28 20 20)">${[[9.4, 15.6], [9.4, 24.4], [30.6, 15.6], [30.6, 24.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${c}" stroke="#5B3D32" stroke-width="2.1"/>`).join('')}<path d="M9.6 16.4H30.4V23.6H9.6Z" fill="${c}"/><path d="M11.4 16.2Q20 17.4 28.6 16.2M11.4 23.8Q20 22.6 28.6 23.8" fill="none" stroke="#5B3D32" stroke-width="2.1" stroke-linecap="round"/></g>`
};
function dwStampIc(k, col) { const f = DW_STAMP_ART[k] || DW_STAMP_ART.heart; return `<svg viewBox="0 0 40 40" aria-hidden="true">${f(col)}</svg>`; }
// a crayon stick: a pointed tip, a paper wrapper with two lines; on = the picked one (raised, with a tick)
function dwCrayonIc(i, on) {
  const col = DW_HEX[i], r = seeded(20 + i), J = () => f1((r() - 0.5) * 1.2);
  return `<svg viewBox="0 0 34 64" aria-hidden="true"><path d="M9 ${20 + J()}L17 ${4 + J()}L25 ${20 + J()}Z" fill="${col}" stroke="#5B3D32" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 ${20 + J()}L27 ${20 + J()}L27 ${60 + J()}L7 ${60 + J()}Z" fill="${col}" stroke="#5B3D32" stroke-width="2" stroke-linejoin="round"/><path d="M7 30H27M7 50H27" stroke="#5B3D32" stroke-width="1.4" opacity=".7"/><path d="M9 33H25V47H9Z" fill="#FFFBF3" opacity=".55"/>${on ? '<path d="M11 41l4 4 8-9" stroke="#5B3D32" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg>`;
}
// the first new page: a dotted pencil paw print to colour in (drawn over the cells, never part of the page)
const DW_GUIDE = '<g class="dw-guide" fill="none" stroke="#8A7468" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"><ellipse cx="160" cy="214" rx="70" ry="56"/><ellipse cx="86" cy="128" rx="24" ry="30"/><ellipse cx="134" cy="92" rx="24" ry="30"/><ellipse cx="186" cy="92" rx="24" ry="30"/><ellipse cx="234" cy="128" rx="24" ry="30"/></g>';
const DW_CNAME = { cream: () => tt('dw.c_cream', 'Cream'), pink: () => tt('dw.c_pink', 'Pink'), red: () => tt('dw.c_red', 'Red'), yellow: () => tt('dw.c_yellow', 'Yellow'), green: () => tt('dw.c_green', 'Green'), blue: () => tt('dw.c_blue', 'Blue'), purple: () => tt('dw.c_purple', 'Purple'), ink: () => tt('dw.c_ink', 'Ink') };
const DW_SNAME = { heart: () => tt('dw.s_heart', 'Heart'), paw: () => tt('dw.s_paw', 'Paw'), star: () => tt('dw.s_star', 'Star'), bone: () => tt('dw.s_bone', 'Bone') };
const dwCName = (i) => DW_CNAME[DW_PAL[i][0]]();
const dwStampName = (k) => DW_SNAME[k]();

/* ---------------- where it may open (V236.md 2) ---------------- */
function dwCanOpen() {
  if (!S || !dwOn() || !titleEl.hidden || !['yard', 'market', 'map'].includes(cur.mode)) return false;
  if (typeof gameHeld === 'function' && gameHeld()) return false;
  if (typeof gdLive === 'function' && gdLive() && typeof gdAllowed === 'function' && gdAllowed()) return false; // never during the first-day tour
  return true;
}
// the blank bandana and flag (Gerald's letter, a link code, or the first visit to the Sketchbook by any other way): free, once
// a friend's yard (50_friends.js frDecorSVG): a Doodle Flag standing on another of their things (a snapshot from an older build) is left out of the view.
// The owner's own test (final review 2): the drawn boxes at the size their yard is drawn (hoCrowdS of their list), on by more than DW_COVER, so a friend
// sees exactly the flags the owner's game keeps out
function dwFrDecorKeep(list) {
  const yd = list.filter((d) => HM_DECOR[d.n] && (HM_DECOR[d.n].room || 'yard') === 'yard'), s = hoCrowdS(yd.map((d) => d.n)), box = (d) => hoDrawAt(d.n, d.x, d.y, s);
  return list.filter((d) => d.n !== DW_FLAG || !yd.some((e) => e !== d && e.n !== DW_FLAG && dwCovers(box(d), box(e), DW_COVER)));
}
// where a new flag goes (art and phone review, V236.md 18.5): the catalogue spot while no yard thing and no fixed part of the yard (the bowl, the
// mailbox, the dog house, the veggie patch, the buttons, a festival prop) is on it; else the clear spot nearest to it inside what every phone shows at
// first (world x DW_FIRST: 390 to 430 wide phones show x 79-591, 360 x 640 shows 0-700), off the pack dogs' spots and the visitor's, and at most the
// knob's corner on the dog's tap box at rest; in a full yard the same without the soft keep boxes (still off the dog), then anywhere a phone can scroll to;
// in a busy yard (final review 1) with a placed flag's tolerance and the yard's own in-sight rule, first off the dog at rest, then (as the yard's own
// picker does for every thing in a busy yard) the spot least on the dog at rest. Never over another thing (playtest: the v2.33.1 no-overlap round):
// with no such spot it returns null and the flag waits put away (dwFlagSettle).
// Boxes are drawn boxes (a crowded yard draws everything at 90%), measured as if the flag were out (HO.plus)
const DW_FIRST = [100, 570];
function dwFlagBoxes() {
  const hard = hoKeepBoxes('yard', DW_FLAG, true, true), soft = hoKeepBoxes('yard', DW_FLAG, true).filter((b) => b !== HO_DOG_REST);
  return { items: hoOutIn('yard').filter((n) => n !== DW_FLAG).map(hoFoot), hard, soft };
}
const dwOver = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
// is the flag's drawn box at x, y clear? lvl 0: a placed flag covers no yard thing or fixed part (it overlaps none by more than DW_COVER of the smaller
// box: drawn boxes have empty corners, so a flag dragged close to a thing is not "on" it); 1: a new spot, overlapping none by more than DW_NEAR, and off
// the dog at rest (all but the knob's corner); 2: and off the soft keep boxes (the pack dogs, the visitor, the old clipboard and mailbox spots);
// 3 (final review 1, a busy yard): a new spot with a placed flag's tolerance (DW_COVER) on the boxes, its drawn ink off every other thing's drawn ink
// (DW_NEAR), off the dog at rest, and the yard's own in-sight rule (hoSeenAt: the flag and every thing it stands in front of stay HO_SEEN_PICK in
// sight, as every decoration the yard places); 4: the same, on the dog at rest too
// (dwFlagSpot takes the spot least on it, as hoFreeSpot does in a busy yard)
const DW_NEAR = 0.04, DW_COVER = 0.15;
const dwCovers = (a, b, tol) => dwOver(a, b) > tol * Math.min(a[2] * a[3], b[2] * b[3]); // a is on b: one shared test, the owner's yard and a friend's view
function dwFlagClear(x, y, lvl, B) {
  const box = hoDrawAt(DW_FLAG, x, y), tol = lvl === 1 || lvl === 2 ? DW_NEAR : DW_COVER, on = (b) => dwCovers(box, b, tol);
  if (B.items.some(on) || B.hard.some(on)) return false;
  if (lvl >= 1 && lvl <= 3 && dwOver(box, HO_DOG_REST) > 700) return false;
  if (lvl === 2 && B.soft.some((b) => hoHit(b, box))) return false;
  if (lvl >= 3) {
    const L = B.L || (B.L = hoSeenAll('yard', DW_FLAG)), ib = hoInk(DW_FLAG, box); // what is really drawn: an art may spill past its box (a fountain's bubbles)
    if (L.some((o) => dwCovers(ib, o.b, DW_NEAR)) || !hoSeenAt(DW_FLAG, [x, y], L, 'yard').ok) return false;
  }
  return true;
}
function dwFlagSpot() {
  const was = HO.plus; HO.plus = DW_FLAG;
  try {
    const h = HM_DECOR[DW_FLAG].at, [w, ht] = [h[2], h[3]], z = HO_ZONES.yard.floor, B = dwFlagBoxes();
    if (dwFlagClear(h[0], h[1], 1, B)) return h.slice(0, 2);
    for (const [lvl, x0, x1] of [[2, DW_FIRST[0], DW_FIRST[1]], [1, DW_FIRST[0], DW_FIRST[1]], [1, HO_PH_SEEN[0], HO_PH_SEEN[1]], [3, DW_FIRST[0], DW_FIRST[1]], [3, HO_PH_SEEN[0], HO_PH_SEEN[1]], [4, HO_PH_SEEN[0], HO_PH_SEEN[1]]]) {
      let best = null;
      for (let y = z.y0 - ht; y <= z.y1 - ht; y += 6) for (let x = x0; x <= x1 - w; x += 6) {
        if (!dwFlagClear(x, y, lvl, B)) continue;
        const d = Math.abs(x - h[0]) + 2 * Math.abs(y - h[1]) + (lvl === 4 ? dwOver(hoDrawAt(DW_FLAG, x, y), HO_DOG_REST) : 0); if (!best || d < best.d) best = { p: [x, y], d };
      }
      if (best) return best.p;
    }
    return null;
  } finally { HO.plus = was; }
}
// the flag never covers another thing: one the game put out over a yard thing or a fixed part (an older build put it there) goes to a clear spot, or
// waits put away; one waiting (S.dw.fw, in the save: final review 6, so it comes back out on every device) comes back out when there is room. Only the
// flag ever moves. Never while arranging. A flag the player placed in Decorating (S.dw.fp) stays where they put it, as every other decoration does
function dwFlagSettle() {
  try { return dwFlagSettle1(); } catch (e) { return false; } // (the yard not ready yet: next time)
}
function dwFlagSettle1() {
  if (!S || !S.decor || (typeof HO !== 'undefined' && HO.pl) || !dwOn()) return false;
  const r = S.decor[DW_FLAG], D0 = dwS(); if (!r || !D0) return false;
  let ch = false;
  if (prefs.dwFlagAway) { if (!r.out) { D0.fw = 1; ch = true; } delete prefs.dwFlagAway; savePrefs(); } // the device mark of the build before (read once)
  if (r.out) {
    if (D0.fw) { D0.fw = 0; ch = true; }
    const at = Array.isArray(r.at) ? r.at : HM_DECOR[DW_FLAG].at; // out with no spot of its own: it stands on its catalogue spot
    if (!D0.fp && !dwFlagClear(at[0], at[1], 0, dwFlagBoxes())) { dwFlagOut(r); ch = true; }
  } else if (D0.fw) { const p = dwFlagSpot(); if (p) { r.at = p; r.out = true; D0.fw = 0; ch = true; } }
  if (ch) { markDirty(); dwYardRedraw(); }
  return ch;
}
// a flag going out with no spot of its own: its spot, or put away to wait for room (no word about it: it shows when there is room). The game chose
// the spot, so the flag is no longer one the player placed
function dwFlagOut(r) { const p = dwFlagSpot(), D0 = dwS(); if (p) { r.at = p; r.out = true; } else r.out = false; if (D0) { D0.fw = p ? 0 : 1; D0.fp = 0; } return !!p; }
// Decorating (28_home.js hoDone): the player moved the flag or put it out there; it then keeps that spot, under the rules of every other decoration
on('ho:place', (o) => { if (o && !o.on && o.room === 'yard' && Array.isArray(o.moved) && o.moved.includes(DW_FLAG) && S && S.dw) { S.dw.fp = 1; S.dw.fw = 0; markDirty(); } });
function dwGiveBlanks() {
  if (!S) return false; dwS(); let got = false;
  if (!owns('clothes', DW_BAND)) { S.inv.clothes.push(DW_BAND); got = true; }
  if (typeof hmDecorFields === 'function') hmDecorFields();
  if (!S.decor[DW_FLAG]) { S.decor[DW_FLAG] = { got: localISO(), out: false }; try { dwFlagOut(S.decor[DW_FLAG]); } catch (e) { /* put away: it comes out when there is room */ } got = true; }
  if (!S.dw.gift) S.dw.gift = jstISO(); // the letter then stays unsent: the blanks are here already
  if (got) { markDirty(); dwYardRedraw(); dwPagesNow(); } // the Sketchbook sticker page comes into the book before anything is drawn (V236.md 19)
  return got;
}
const dwPagesNow = () => { try { if (typeof msPagesSync === 'function') msPagesSync(); } catch (e) { /* the book is not ready */ } };
function dwYardRedraw() { try { if (cur.mode === 'yard' && S.place === 'yard' && !(typeof HO !== 'undefined' && HO.pl)) hmDecorRedraw(); } catch (e) { /* not on the yard */ } }
function dwDogsRedraw() {
  try {
    if (cur.mode !== 'yard') return;
    if (!(typeof pkDressing !== 'undefined' && pkDressing)) renderDog(dogPoseNow(), 'right', true);
    if (typeof others === 'function') others().forEach((d) => { try { redrawPackDog(d); } catch (e) { /* not drawn */ } });
  } catch (e) { /* not on the yard */ }
}

/* ---------------- the Sketchbook (V236.md 3) ---------------- */
function dwTileHTML(i) {
  const pg = S.dw.pg[i], n = i + 1;
  const lbl = pg ? (pg.f ? tt('dw.page_kept', 'Page {n}, from a code', { n }) : tt('dw.page_lbl', 'Page {n}', { n })) : tt('dw.new_page', 'New page');
  return `<button class="dw-tile${pg ? '' : ' dw-empty'}" type="button" data-dwpage="${i}" aria-label="${esc(lbl)}">${pg ? dwSVG(pg.c, 72) : `<span class="dw-plus">${DW_IC.plus}</span>`}${pg && pg.f ? `<span class="dw-clip" title="${esc(tt('dw.from_code', 'From a code'))}">${DW_IC.clip}</span>` : ''}<span class="dw-pn" aria-hidden="true">${n}</span></button>`;
}
function dwBook() {
  if (!dwCanOpen()) return null; dwS(); dwGiveBlanks(); dwPagesNow();
  const body = `<div class="dw-book"><button class="btn dw-type" type="button" id="dwType"><span class="dw-bic">${DW_IC.code}</span>${esc(tt('dw.type_code', 'Type a code'))}</button>`
    + `<div class="dw-pages" role="group" aria-label="${esc(tt('dw.book', 'Sketchbook'))}">${S.dw.pg.map((_, i) => dwTileHTML(i)).join('')}</div>`
    + `<p class="small dw-short">${esc(tt('dw.short', 'Fewer crayons, shorter code.'))}</p>${dwStChip()}</div>`;
  const p = openModal(esc(tt('dw.book', 'Sketchbook')), body, { cls: 'dw-pop dw-bookpop' });
  $('#dwType', p).onclick = () => { SFX.click(); dwCode('', {}); };
  const sk = $('#dwStk', p); if (sk) sk.onclick = () => { SFX.page ? SFX.page() : SFX.click(); dwStOpen(); }; // V236.md 19: the sticker page
  p.querySelectorAll('[data-dwpage]').forEach((b) => { b.onclick = () => { SFX.click(); const i = +b.dataset.dwpage; if (S.dw.pg[i]) dwPage(i); else dwDraw(i); }; });
  return p;
}
// the page menu: Draw, Put on {name} (each dog), Fly on the flag, Share, Copy code, Start over (asks once).
// o.said: a happy line at the top (what was just put on or flown: phone review 5, the confirmation in place of a toast that would wait under the
// sheet); o.hl: 'wear' or 'fly', that button first and raised (phone review 13: the first step after Done is obvious, nothing is forced)
function dwPage(i, o) {
  o = o || {}; if (!dwCanOpen()) return null; dwS();
  const pg = S.dw.pg[i]; if (!pg) return dwDraw(i);
  const code = dwEnc(pg.c, pg.k), wears = (d) => S.dw.band[d.id] === i && d.outfit && d.outfit.neck === DW_BAND;
  const hl = o.hl === 'wear' || o.hl === 'fly' ? o.hl : '';
  // a dog that wears this page: one tap takes it off again ("Take it off"); the leader first when its button is the highlighted one
  const dogBtn = (d, top) => `<button class="btn dw-mb${wears(d) ? ' dw-on' : ''}${top ? ' yes dw-first' : ''}" type="button" data-dwwear="${esc(d.id)}"${wears(d) ? ' data-dwoff="1"' : ''}><span class="dw-bic dw-head">${(() => { try { return headSVG(d); } catch (e) { return DW_IC.band; } })()}</span><span>${esc(wears(d) ? tt('dw.take_off', 'Take it off') : tt('dw.put_on', 'Put on {name}', { name: d.name }))}</span>${wears(d) ? `<span class="dw-tk">${DW_IC.tick}</span>` : ''}</button>`;
  const lead = hl === 'wear' && S.dog && !wears(S.dog) ? S.dog : null;
  const dogs = S.dogs.filter((d) => d !== lead).map((d) => dogBtn(d, false)).join('');
  const fly = S.dw.flag === i;
  const flyBtn = (top) => `<button class="btn dw-mb${fly ? ' dw-on' : ''}${top ? ' yes dw-first' : ''}" type="button" id="dwFly"${fly ? ' data-dwoff="1"' : ''}><span class="dw-bic">${DW_IC.flag}</span><span>${esc(fly ? tt('dw.take_down', 'Take it down') : tt('dw.fly', 'Fly on the flag'))}</span>${fly ? `<span class="dw-tk">${DW_IC.tick}</span>` : ''}</button>`;
  const flyTop = hl === 'fly' && !fly, top = lead ? dogBtn(lead, true) : flyTop ? flyBtn(true) : '';
  const share = `<button class="btn dw-mb${o.first ? (top ? ' dw-first' : ' yes dw-first') : ''}" type="button" id="dwShare"><span class="dw-bic">${typeof shIcon === 'function' ? shIcon() : ''}</span><span>${esc(o.first ? tt('dw.share_this', 'Share this drawing') : tt('dw.share', 'Share'))}</span></button>`;
  const said = o.said ? `<p class="dw-said" role="status"><span class="dw-tk">${DW_IC.tick}</span><span>${esc(o.said)}</span></p>` : '';
  // playtest P2b: once per save, after the first Put on or Fly, a "Show a friend" chip (the "Share this moment" look) opens the share sheet; the first
  // drawing ever already leads with Share this drawing, so there it only counts as shown
  let friend = '';
  if (o.worn && !S.dw.fr) { S.dw.fr = 1; markDirty(); if (!o.first) friend = `<div class="sh-mrow dw-friend"><button class="btn sh-moment" type="button" id="dwFriend"><span class="sh-ic">${typeof shIcon === 'function' ? shIcon() : ''}</span>${esc(tt('dw.show_friend', 'Show a friend'))}</button></div>`; }
  const body = `<div class="dw-menu"><div class="dw-mprev"><span class="dw-mpic">${dwSVG(pg.c, 150)}${pg.f ? `<span class="dw-clip">${DW_IC.clip}</span>` : ''}</span><div class="dw-mcode"><p class="dw-code" id="dwMCode">${esc(dwShow(code))}</p><p class="small dw-chint">${esc(tt('dw.code_hint', 'A friend can type this code to see it.'))}</p></div></div>`
    + `<div class="dw-mbtns" id="dwMBtns">${said}${friend}${top}${o.first ? share : ''}<button class="btn dw-mb" type="button" id="dwRedraw"><span class="dw-bic">${DW_IC.draw}</span><span>${esc(tt('dw.draw', 'Draw'))}</span></button>${dogs}`
    + `${flyTop ? '' : flyBtn(false)}${o.first ? '' : share}<button class="btn dw-mb" type="button" id="dwCopy"><span class="dw-bic">${DW_IC.copy}</span><span>${esc(tt('dw.copy', 'Copy code'))}</span></button>`
    + `<button class="btn dw-mb" type="button" id="dwOver"><span class="dw-bic">${DW_IC.start}</span><span>${esc(tt('dw.start_over', 'Start over'))}</span></button></div></div>`;
  const p = openModal(esc(tt('dw.page_title', 'Page {n}', { n: i + 1 })), body, { cls: 'dw-pop dw-menupop', foot: `<button class="btn" type="button" id="dwBack">${esc(tt('dw.back', 'Sketchbook'))}</button>` });
  $('#dwBack', p).onclick = () => { SFX.click(); dwBook(); };
  $('#dwRedraw', p).onclick = () => { SFX.click(); dwDraw(i); };
  p.querySelectorAll('[data-dwwear]').forEach((b) => { b.onclick = () => {
    SFX.click(); const id = b.dataset.dwwear, d = dogById(id);
    if (b.dataset.dwoff) { if (dwTakeOff(id, i)) dwPage(i, { first: o.first }); return; }
    if (dwWear(id, i, true)) dwPage(i, { first: o.first, worn: 1, said: tt('dw.worn', '{name} is wearing your drawing!', { name: d ? d.name : NAME() }) });
  }; });
  $('#dwFly', p).onclick = () => { SFX.click(); if (fly) { if (dwFlyOff(i)) dwPage(i, { first: o.first }); return; } if (dwFly(i, true)) dwPage(i, { first: o.first, worn: 1, said: dwFlySaid() }); };
  const fb = $('#dwFriend', p); if (fb) fb.onclick = () => { SFX.click(); closeModal(); setTimeout(() => dwShare(i, { back: () => dwPage(i) }), 60); };
  $('#dwShare', p).onclick = () => { SFX.click(); closeModal(); setTimeout(() => dwShare(i, { back: () => dwPage(i) }), 60); };
  $('#dwCopy', p).onclick = () => { SFX.click(); dwCopy(code, $('#dwCopy', p)); };
  $('#dwOver', p).onclick = () => { SFX.click(); dwAskOver(p, i); };
  return p;
}
// Start over asks once, gently, in place of the buttons
function dwAskOver(p, i) {
  const box = $('#dwMBtns', p); if (!box) return;
  box.innerHTML = `<p class="dw-ask">${esc(tt('dw.start_over_q', 'Start page {n} again with a clean sheet? This drawing will be wiped away.', { n: i + 1 }))}</p><div class="dw-askrow"><button class="btn" type="button" id="dwOverNo">${esc(tt('dw.keep_page', 'Keep it'))}</button><button class="btn yes" type="button" id="dwOverYes">${esc(tt('dw.clean_page', 'Clean sheet'))}</button></div>`;
  $('#dwOverNo', p).onclick = () => { SFX.click(); dwPage(i); };
  $('#dwOverYes', p).onclick = () => { SFX.click(); dwClear(i); dwBook(); };
  try { $('#dwOverNo', p).focus({ preventScroll: true }); } catch (e) { /* none */ }
}
function dwClear(i) {
  const D0 = dwS(); if (!D0 || !D0.pg[i]) return false;
  D0.pg[i] = null; Object.keys(D0.band).forEach((id) => { if (D0.band[id] === i) delete D0.band[id]; }); if (D0.flag === i) D0.flag = -1;
  markDirty(); saveNow(); dwDogsRedraw(); dwYardRedraw(); return true;
}
// Put on: that dog's Doodle Bandana shows the page; a dog who does not wear it puts it on. quiet: the page menu says it in place (no toast)
function dwWear(id, i, quiet) {
  const D0 = dwS(), d = D0 && dogById(id); if (!d || !D0.pg[i]) return false;
  if (!owns('clothes', DW_BAND)) S.inv.clothes.push(DW_BAND);
  const was = d.outfit ? d.outfit.neck || null : null;
  if (!(D0.band[d.id] === i && was === DW_BAND)) DRW.prev[d.id] = was === DW_BAND && Number.isInteger(D0.band[d.id]) ? { neck: DW_BAND, pg: D0.band[d.id] } : { neck: was }; // what "Take it off" gives back (this visit only)
  D0.band[d.id] = i; if (d.outfit && d.outfit.neck !== DW_BAND) d.outfit.neck = DW_BAND;
  markDirty(); saveNow(); dwDogsRedraw(); dwStick();
  if (!quiet) toast(tt('dw.worn', '{name} is wearing your drawing!', { name: d.name }), 'good');
  return true;
}
// Take it off (phone review 13): the dog goes back to what it wore before Put on in this visit (another neck item, the bandana with its old page,
// the blank bandana or nothing); with nothing remembered the neck is bare
function dwTakeOff(id, i) {
  const D0 = dwS(), d = D0 && dogById(id); if (!d || D0.band[d.id] !== i) return false;
  const pv = DRW.prev[d.id]; delete DRW.prev[d.id]; DRW.off[d.id + ':' + i] = 1;
  delete D0.band[d.id];
  if (pv && pv.neck === DW_BAND && Number.isInteger(pv.pg) && pv.pg !== i && D0.pg[pv.pg]) D0.band[d.id] = pv.pg;
  if (d.outfit) d.outfit.neck = pv ? pv.neck : null;
  markDirty(); saveNow(); dwDogsRedraw(); return true;
}
// what Fly says: in a full yard the page is on the flag, which waits put away and comes out when there is room (V236.md 18.8); a kind line, never a problem
function dwFlySaid() { const r = S.decor && S.decor[DW_FLAG]; return r && !r.out ? tt('dw.flag_wait', 'Your drawing is on the flag. It comes out when your yard has room.') : tt('dw.flying', 'Your drawing is flying in the yard!'); }
// Fly: the Doodle Flag flies the page (out in the yard if it was put away)
function dwFly(i, quiet) {
  const D0 = dwS(); if (!D0 || !D0.pg[i]) return false;
  if (typeof hmDecorFields === 'function') hmDecorFields();
  if (!S.decor[DW_FLAG]) S.decor[DW_FLAG] = { got: localISO(), out: false };
  const r = S.decor[DW_FLAG];
  if (!r.out) { if (Array.isArray(r.at) && dwFlagClear(r.at[0], r.at[1], 0, dwFlagBoxes())) { r.out = true; D0.fw = 0; } else { try { dwFlagOut(r); } catch (e) { /* put away: it comes out when there is room */ } } }
  D0.flag = i; markDirty(); saveNow(); dwYardRedraw(); dwStick();
  if (!quiet) toast(dwFlySaid(), 'good'); return true;
}
// Take it down: the flag stays where it is, plain again
function dwFlyOff(i) { const D0 = dwS(); if (!D0 || D0.flag !== i) return false; D0.flag = -1; DRW.off['flag:' + i] = 1; markDirty(); saveNow(); dwYardRedraw(); return true; }
// Copy code: the button itself says "Code copied" with a tick for 2 s (phone review 5: a toast waits under the sheet on a phone); a toast only
// when there is no button to say it (the test hook) or the copy fell back to showing the code
function dwCopy(code, btn) {
  const txt = dwShow(code);
  const done = () => {
    if (!(btn && btn.isConnected)) { toast(tt('dw.copied', 'Code copied: {code}', { code: txt }), 'good'); return; }
    const lbl = btn.querySelector('span:not(.dw-bic):not(.dw-tk)'); if (!btn.dataset.lbl) btn.dataset.lbl = lbl ? lbl.textContent : '';
    if (lbl) lbl.textContent = tt('dw.copied_short', 'Copied'); btn.classList.add('dw-on'); if (!btn.querySelector('.dw-tk')) btn.insertAdjacentHTML('beforeend', `<span class="dw-tk">${DW_IC.tick}</span>`);
    clearTimeout(btn._dwT); btn._dwT = setTimeout(() => { if (!btn.isConnected) return; if (lbl) lbl.textContent = btn.dataset.lbl; btn.classList.remove('dw-on'); const k = btn.querySelector('.dw-tk'); if (k) k.remove(); }, 2000);
  };
  const old = () => { try { const a = document.createElement('textarea'); a.value = txt; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-999px;top:0;opacity:0'; document.body.appendChild(a); a.select(); const ok = document.execCommand && document.execCommand('copy'); a.remove(); if (ok) done(); else toast(txt); } catch (e) { toast(txt); } };
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done, old); return txt; } } catch (e) { /* the old way */ }
  old(); return txt;
}

/* ---------------- the drawing screen (V236.md 3) ---------------- */
function dwDraw(i, o) {
  o = o || {}; if (!dwCanOpen()) return null; dwS(); dwGiveBlanks();
  if (DRW.ed && DRW.ed.i !== i) dwDraftKeep(DRW.ed);
  const pg = S.dw.pg[i] || null, dr = dwDraftGet(i);
  DRW.ed = { i, cells: dr ? dr.c : pg ? pg.c : DW_BLANK, item: dr ? dr.k : pg ? pg.k : o.item === 1 ? 1 : 0, tool: 'crayon', stamp: null, crayon: Number.isInteger(prefs.dwLast) && prefs.dwLast >= 0 && prefs.dwLast < 8 ? prefs.dwLast : 2, undo: [], guide: !pg && !S.dw.n && !dr, tryOn: false, drag: null, draft: !!dr };
  if (DRW.ed.crayon === 0 && !pg) DRW.ed.crayon = 2; // a new page is all Cream: start with a colour that shows
  // review fix 4: the unsaved strokes are back, no question; phone review 5: the kind line sits in the Mirror note's row (a toast would wait under the sheet)
  const E = DRW.ed, mir = !!prefs.dwMir;
  const body = `<div class="dw-ed" data-item="${E.item === 1 ? 1 : 0}">`
    + `<div class="dw-chips" role="group" aria-label="${esc(tt('dw.item_for', 'Made for'))}"><button class="btn dw-chip" type="button" data-dwitem="0" aria-pressed="${E.item === 0}"><span class="dw-bic">${DW_IC.band}</span><span class="dw-cl">${esc(tt('dw.item_band', 'Bandana'))}</span></button><button class="btn dw-chip" type="button" data-dwitem="1" aria-pressed="${E.item === 1}"><span class="dw-bic">${DW_IC.flag}</span><span class="dw-cl">${esc(tt('dw.item_flag', 'Flag'))}</span></button></div>`
    + `<div class="dw-bprev" id="dwBPrev" aria-hidden="true"></div>`
    + `<div class="dw-canbox"><div class="dw-can" id="dwCan" data-noswipe="1" role="img" aria-label="${esc(tt('dw.canvas', 'The drawing: 8 by 8 crayon squares'))}"><svg viewBox="-3 -3 326 326" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="0" y="0" width="320" height="320" fill="#fff"/><g id="dwCells">${dwCellsSVG(E.cells, { live: true })}</g>`
    + `<path class="dw-mirl" d="M160 6V314" stroke="#F47C9C" stroke-width="2.6" stroke-dasharray="2 7" stroke-linecap="round"/>${E.guide ? DW_GUIDE : ''}<path d="${DW_FRAME}" fill="none" stroke="#5B3D32" stroke-width="4" stroke-linejoin="round"/></svg></div>`
    + `<div class="dw-try" id="dwTry" hidden></div></div>`
    + `<div class="dw-side"><div class="dw-pal" id="dwPal"></div>`
    + `<div class="dw-tools" role="group" aria-label="${esc(tt('dw.tools', 'Crayon tools'))}">${[['crayon', tt('dw.t_crayon', 'Crayon')], ['fill', tt('dw.t_fill', 'Fill')], ['mirror', tt('dw.t_mirror', 'Mirror')], ['stamp', tt('dw.t_stamp', 'Stamp')], ['undo', tt('dw.t_undo', 'Undo')]].map(([k, l]) => `<button class="btn dw-tool" type="button" data-dwtool="${k}"><span class="dw-tic">${DW_IC[k]}</span><span class="dw-tl">${esc(l)}</span></button>`).join('')}</div>`
    + `<p class="small dw-mirnote" id="dwMirNote" aria-live="polite" data-show="${E.draft ? 'draft' : mir ? 'mir' : ''}"><span class="dw-nmir">${esc(tt('dw.mirror_on', 'Mirror is on: one side draws both.'))}</span><span class="dw-ndraft">${esc(tt('dw.draft_back', 'Here is the drawing you were working on.'))}</span></p></div></div>`;
  const foot = `<button class="btn dw-tryb" type="button" id="dwTryBtn">${esc(tt('dw.try_on', 'Try on {name}', { name: NAME() }))}</button><button class="btn yes dw-done" type="button" id="dwDone">${esc(tt('dw.done', 'Done'))}</button>`;
  const p = openModal(esc(tt('dw.page_n', 'Page {n} of {all}', { n: i + 1, all: DW_PAGES })), body, { cls: 'dw-pop dw-drawpop', foot });
  dwStageSync(); dwEdBind(p); dwEdSync(p); dwFit(p);
  try { document.fonts.ready.then(() => { if (dwEdP() === p) dwFit(p); }); } catch (e) { /* no font loading API: the first fit stands */ } // final review 3: the labels' face may come in after the first fit
  return p;
}
const dwEdP = () => { const p = $('#modal .panel.dw-drawpop'); return p && DRW.ed ? p : null; };
function dwPalHTML() {
  const E = DRW.ed;
  if (E.tool === 'stamp') return `<div class="dw-stamps" role="group" aria-label="${esc(tt('dw.t_stamp', 'Stamp'))}">${DW_STAMP_KEYS.map((k) => `<button class="btn dw-st" type="button" data-dwstamp="${k}" aria-pressed="${E.stamp === k}" aria-label="${esc(dwStampName(k))}">${dwStampIc(k, DW_HEX[E.crayon])}</button>`).join('')}<button class="btn dw-st dw-stback" type="button" data-dwtool="crayon" aria-label="${esc(tt('dw.crayons', 'Crayons'))}">${dwCrayonIc(E.crayon, false)}</button></div>`;
  return `<div class="dw-crayons" role="group" aria-label="${esc(tt('dw.crayons', 'Crayons'))}">${DW_PAL.map((_, k) => `<button class="dw-cr${k === E.crayon ? ' on' : ''}" type="button" data-dwcr="${k}" aria-pressed="${k === E.crayon}" aria-label="${esc(dwCName(k))}">${dwCrayonIc(k, k === E.crayon)}</button>`).join('')}</div>`;
}
// everything that shows the editor's state: the cells, the chips, the crayons, the tools, the mirror line, the Bandana triangle
function dwEdSync(p, cellsToo) {
  p = p || dwEdP(); const E = DRW.ed; if (!p || !E) return;
  if (cellsToo) p.querySelectorAll('[data-dwc]').forEach((c) => { const v = DW_HEX[+E.cells[+c.dataset.dwc]]; if (c.getAttribute('fill') !== v) c.setAttribute('fill', v); });
  const ed = $('.dw-ed', p); ed.dataset.item = E.item; ed.dataset.mir = prefs.dwMir ? '1' : '0';
  p.querySelectorAll('[data-dwitem]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.dwitem === E.item)));
  const pal = $('#dwPal', p); pal.innerHTML = dwPalHTML();
  pal.querySelectorAll('[data-dwcr]').forEach((b) => { b.onclick = () => { dwPick(+b.dataset.dwcr); }; });
  pal.querySelectorAll('[data-dwstamp]').forEach((b) => { b.onclick = () => { SFX.click(); E.stamp = b.dataset.dwstamp; dwEdSync(p); }; });
  pal.querySelectorAll('[data-dwtool]').forEach((b) => { b.onclick = () => dwTool(b.dataset.dwtool); });
  p.querySelectorAll('.dw-tools [data-dwtool]').forEach((b) => { const k = b.dataset.dwtool; if (k === 'undo') { b.disabled = !E.undo.length; b.setAttribute('aria-disabled', String(!E.undo.length)); } else b.setAttribute('aria-pressed', String(k === 'mirror' ? !!prefs.dwMir : E.tool === k)); });
  const mn = $('#dwMirNote', p); if (mn) mn.dataset.show = E.draft ? 'draft' : prefs.dwMir ? 'mir' : ''; // one row, both lines stacked in it: its height never changes
  const bp = $('#dwBPrev', p); if (bp && bp.dataset.c !== E.cells) { bp.innerHTML = dwBandSVG(E.cells); bp.dataset.c = E.cells; }
}
function dwPick(k) { const E = DRW.ed; if (!E || k < 0 || k > 7) return; SFX.click(); E.crayon = k; prefs.dwLast = k; savePrefs(); if (E.tool !== 'fill' && E.tool !== 'stamp') E.tool = 'crayon'; dwEdSync(); }
function dwTool(k) {
  const E = DRW.ed; if (!E) return; SFX.click();
  if (k === 'undo') { dwUndo(); return; }
  if (k === 'mirror') { prefs.dwMir = !prefs.dwMir; E.draft = false; savePrefs(); dwEdSync(); return; } // the note's line is always kept, so the canvas never jumps
  if (k === 'stamp') { E.tool = E.tool === 'stamp' ? 'crayon' : 'stamp'; if (E.tool === 'stamp' && !E.stamp) E.stamp = 'heart'; }
  else E.tool = k;
  dwEdSync();
}
function dwPush() { const E = DRW.ed; E.draft = false; E.undo.push(E.cells); if (E.undo.length > DW_UNDO) E.undo.shift(); }
function dwUndo() { const E = DRW.ed; if (!E || !E.undo.length) return false; E.cells = E.undo.pop(); dwEdSync(null, true); return true; }
const dwSet = (a, x, y, v) => { if (x >= 0 && x < 8 && y >= 0 && y < 8) a[y * 8 + x] = v; };
// one cell in the current crayon (and its mirror twin while Mirror is on)
function dwPaintAt(x, y) { const E = DRW.ed, a = [...E.cells], v = String(E.crayon); dwSet(a, x, y, v); if (prefs.dwMir) dwSet(a, 7 - x, y, v); const c = a.join(''); if (c === E.cells) return false; E.cells = c; return true; }
// 4-way flood of the touching cells of one colour
function dwFillAt(x, y) {
  const E = DRW.ed, a = [...E.cells], v = String(E.crayon);
  const flood = (sx, sy) => { const from = a[sy * 8 + sx]; if (from === v) return; const st = [[sx, sy]]; while (st.length) { const [cx, cy] = st.pop(); if (cx < 0 || cy < 0 || cx > 7 || cy > 7 || a[cy * 8 + cx] !== from) continue; a[cy * 8 + cx] = v; st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); } };
  flood(x, y); if (prefs.dwMir) flood(7 - x, y);
  const c = a.join(''); if (c === E.cells) return false; E.cells = c; return true;
}
function dwStampAt(x, y) {
  const E = DRW.ed, m = DW_STAMPS[E.stamp || 'heart'], a = [...E.cells], v = String(E.crayon);
  const put = (cx, flip) => { for (let k = 0; k < 9; k++) if (m[k] === '1') { const dx = (k % 3) - 1, dy = Math.floor(k / 3) - 1; dwSet(a, cx + (flip ? -dx : dx), y + dy, v); } };
  put(x, false); if (prefs.dwMir && 7 - x !== x) put(7 - x, true);
  const c = a.join(''); if (c === E.cells) return false; E.cells = c; return true;
}
function dwCellAt(can, ev) { const r = can.getBoundingClientRect(); if (!r.width) return null; const fx = ((ev.clientX - r.left) / r.width) * 326 - 3, fy = ((ev.clientY - r.top) / r.height) * 326 - 3; return { fx, fy, x: clamp(Math.floor(fx / 40), 0, 7), y: clamp(Math.floor(fy / 40), 0, 7) }; }
function dwEdBind(p) {
  const E = DRW.ed, can = $('#dwCan', p);
  can.addEventListener('pointerdown', (ev) => {
    if (DRW.ed !== E || E.tryOn || (ev.button != null && ev.button > 0)) return; ev.preventDefault();
    const at = dwCellAt(can, ev); if (!at) return;
    if (E.tool === 'fill' || E.tool === 'stamp') { dwPush(); const ch = E.tool === 'fill' ? dwFillAt(at.x, at.y) : dwStampAt(at.x, at.y); if (!ch) { E.undo.pop(); return; } SFX.pop(); dwEdSync(p, true); return; }
    dwPush(); const ch = dwPaintAt(at.x, at.y); E.drag = { id: ev.pointerId, last: at, changed: ch };
    try { can.setPointerCapture(ev.pointerId); } catch (e) { /* none */ }
    if (ch) { SFX.boop && SFX.boop(520 + E.crayon * 40); dwEdSync(p, true); }
  });
  can.addEventListener('pointermove', (ev) => {
    const dr = E.drag; if (!dr || dr.id !== ev.pointerId) return;
    const at = dwCellAt(can, ev); if (!at) return;
    // every cell crossed between the last sample and this one (a fast drag leaves no gaps)
    const steps = Math.max(1, Math.ceil(Math.hypot(at.fx - dr.last.fx, at.fy - dr.last.fy) / 10)); let ch = false;
    for (let s = 1; s <= steps; s++) { const fx = dr.last.fx + ((at.fx - dr.last.fx) * s) / steps, fy = dr.last.fy + ((at.fy - dr.last.fy) * s) / steps; if (dwPaintAt(clamp(Math.floor(fx / 40), 0, 7), clamp(Math.floor(fy / 40), 0, 7))) ch = true; }
    dr.last = at; if (ch) { dr.changed = true; dwEdSync(p, true); }
  });
  const end = (ev) => { const dr = E.drag; if (!dr || (ev && dr.id !== ev.pointerId)) return; E.drag = null; if (!dr.changed) E.undo.pop(); dwEdSync(p); };
  can.addEventListener('pointerup', end); can.addEventListener('pointercancel', end); can.addEventListener('lostpointercapture', end);
  p.querySelectorAll('[data-dwitem]').forEach((b) => { b.onclick = () => { SFX.click(); E.item = +b.dataset.dwitem; dwEdSync(p); if (E.tryOn) dwTryShow(p, true); }; });
  p.querySelectorAll('.dw-tools [data-dwtool]').forEach((b) => { b.onclick = () => dwTool(b.dataset.dwtool); });
  $('#dwTryBtn', p).onclick = () => { SFX.click(); dwTryShow(p, !E.tryOn); };
  $('#dwDone', p).onclick = () => { SFX.click(); dwDone(); };
  if (!DRW.keyOn) { DRW.keyOn = true; document.addEventListener('keydown', dwKey2); }
}
// keys on a computer: 1-8 pick a crayon, Ctrl/Cmd+Z undoes, M turns Mirror on and off
function dwKey2(ev) {
  const p = dwEdP(); if (!p || modal.hidden) return;
  const t = ev.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && (ev.key === 'z' || ev.key === 'Z')) { ev.preventDefault(); if (dwUndo()) SFX.click(); return; }
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (/^[1-8]$/.test(ev.key)) { ev.preventDefault(); if (DRW.ed.tool === 'stamp') DRW.ed.tool = 'crayon'; dwPick(+ev.key - 1); return; }
  if (ev.key === 'm' || ev.key === 'M') { ev.preventDefault(); dwTool('mirror'); }
}
// the Try on window inside the drawing screen (a preview: nothing is worn or saved)
function dwTryShow(p, on) {
  const E = DRW.ed, box = $('#dwTry', p), b = $('#dwTryBtn', p); if (!box) return;
  E.tryOn = !!on; box.hidden = !on; $('.dw-ed', p).classList.toggle('dw-trying', !!on);
  if (b) b.textContent = on ? tt('dw.back_draw', 'Keep drawing') : tt('dw.try_on', 'Try on {name}', { name: NAME() });
  box.innerHTML = on ? dwTryHTML(E.cells, E.item) : '';
}
// Done: the page is written; the first Done of a new page counts a drawing; then its page menu (the first drawing ever offers Share)
function dwDone() {
  const E = DRW.ed, D0 = dwS(); if (!E || !D0) return false;
  const pg0 = D0.pg[E.i], first = !pg0;
  D0.pg[E.i] = { c: E.cells, k: E.item, f: pg0 && pg0.f && pg0.c === E.cells ? 1 : 0 };
  if (first) D0.n = Math.min(DW_MAXN, D0.n + 1);
  dwDraftSet(E.i, null);
  markDirty(); saveNow();
  const worn = S.dogs.some((d) => D0.band[d.id] === E.i), flown = D0.flag === E.i, i = E.i, firstEver = first && D0.n === 1;
  // phone review 13: the first step is obvious. From the Bandana chip: a leader with a bare neck or the blank Doodle Bandana puts it on (a happy line
  // says so, Take it off is one tap); else its Put on comes first, raised. From the Flag chip the same with the flag when no page flies on it
  const go = dwAfterDone(i, E.item === 1 ? 1 : 0);
  dwStick(); // a first doodle, a full sketchbook, and what Done put on or flew (V236.md 19)
  DRW.ed = null; closeModal();
  if (worn) dwDogsRedraw(); if (flown) dwYardRedraw();
  setTimeout(() => dwPage(i, { first: firstEver, said: go.said, hl: go.hl, worn: go.said ? 1 : 0 }), 40);
  return true;
}
function dwAfterDone(i, item) {
  const D0 = dwS(), d = S.dog; if (!D0 || !D0.pg[i]) return {};
  if (item === 0) {
    if (!d || !d.outfit || (D0.band[d.id] === i && d.outfit.neck === DW_BAND)) return {};
    const neck = d.outfit.neck || null, bare = !neck || (neck === DW_BAND && !Number.isInteger(D0.band[d.id]));
    if (bare && !DRW.off[d.id + ':' + i] && dwWear(d.id, i, true)) return { said: tt('dw.worn', '{name} is wearing your drawing!', { name: d.name }) };
    return { hl: 'wear' };
  }
  if (D0.flag === i) return {};
  const r = S.decor && S.decor[DW_FLAG];
  if (D0.flag < 0 && (!r || r.out) && !DRW.off['flag:' + i] && dwFly(i, true)) return { said: dwFlySaid() };
  return { hl: 'fly' };
}
// the drawing screen's canvas: the sheet's width less 2 x 16 px, at most 400 px, and small enough that the crayons and buttons stay in view
function dwFit(p) {
  p = p || dwEdP(); if (!p) return;
  const can = $('#dwCan', p), body = $('.panel-body', p); if (!can || !body) return;
  const ph = isPhone(), w0 = ph ? body.clientWidth - 8 : 400;
  let side = Math.max(200, Math.min(400, w0)); can.style.setProperty('--dwside', side + 'px');
  for (let k = 0; k < 3; k++) { const over = body.scrollHeight - body.clientHeight; if (over <= 1) break; side = Math.max(200, side - over - 2); can.style.setProperty('--dwside', side + 'px'); }
  // a computer: the little bandana has only the height left beside the canvas (66_draw.css); too little, and it goes up beside the Bandana/Flag chips
  const ed = $('.dw-ed', p), bp = $('#dwBPrev', p);
  if (!ph && ed && bp) { ed.classList.remove('dw-bpup'); if (bp.getBoundingClientRect().height < 56) ed.classList.add('dw-bpup'); }
}
window.addEventListener('resize', () => { try { if (dwEdP()) dwFit(); } catch (e) { /* closed */ } });
// phones: the drawing screen takes the whole screen (the phone bar steps aside while it is open)
function dwStageSync() { try { stage.classList.toggle('dw-on', !modal.hidden && !!modal.querySelector('.panel.dw-drawpop')); } catch (e) { /* no stage */ } }
try { new MutationObserver(() => { dwStageSync(); if (!(!modal.hidden && modal.querySelector('.panel.dw-drawpop'))) { if (DRW.ed) dwDraftKeep(DRW.ed); DRW.ed = null; } }).observe(modal, { childList: true, attributes: true, attributeFilter: ['hidden'] }); } catch (e) { /* no modal */ }
// review fix 4 (V236.md 15): closing the drawing screen without Done (the X, Escape, leaving the page) keeps the strokes as a draft on this device:
// prefs.dwDraft = { <page>: { c, k, b } } (b: the page's cells when the draft began, '' for an empty page). It comes back when that page opens again
// and the page is still as it was; Done, or a page that changed another way (a kept code, Start over), lets it go. Never in the save or the cloud
function dwDrafts() { const d = prefs.dwDraft; return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; }
function dwDraftSet(i, v) {
  const d0 = dwDrafts(), d = {}; for (let k = 0; k < DW_PAGES; k++) if (k !== i && d0[k]) d[k] = d0[k];
  if (v) d[i] = v;
  if (Object.keys(d).length) prefs.dwDraft = d; else if (!('dwDraft' in prefs)) return; else delete prefs.dwDraft;
  try { savePrefs(); } catch (e) { /* no storage: the draft lives until the page closes */ }
}
function dwDraftGet(i) {
  const d = dwDrafts()[i], pg = S && S.dw ? S.dw.pg[i] : null;
  if (!d) return null;
  if (typeof d !== 'object' || !dwCellsOk(d.c) || !(d.k === 0 || d.k === 1) || !(d.b === '' || dwCellsOk(d.b)) || (pg ? pg.c : '') !== d.b) { dwDraftSet(i, null); return null; }
  return d;
}
function dwDraftKeep(E) {
  if (!E || !S || !S.dw || !Number.isInteger(E.i)) return;
  const pg = S.dw.pg[E.i];
  if (E.cells === (pg ? pg.c : DW_BLANK) && (!pg || E.item === pg.k)) { dwDraftSet(E.i, null); return; } // nothing new on it
  dwDraftSet(E.i, { c: E.cells, k: E.item === 1 ? 1 : 0, b: pg ? pg.c : '' });
}
window.addEventListener('pagehide', () => { try { if (DRW.ed && dwEdP()) dwDraftKeep(DRW.ed); } catch (e) { /* closing */ } });

/* ---------------- Try on: a yard window round the active dog (the share picture's yard), the dog in the happy pose wearing the page ---------------- */
function dwTryHTML(cells, item) {
  const d = S && S.dog; if (!d) return '';
  const vb = [212, 200, 560, 400];
  let yard = '';
  DRW.flagOver = item === 1 ? { c: cells, hide: true } : null; // the yard's own flag steps aside; the preview flag stands by the dog
  try { yard = typeof shYardInner === 'function' ? shYardInner() : ''; } catch (e) { yard = ''; } finally { DRW.flagOver = null; }
  let dog = '';
  try {
    const of = Object.assign({}, outfitOf(d)), o = { pose: 'happy', facing: 'right', anim: false, outfit: of };
    if (item !== 1) { of.neck = DW_BAND; o.dw = cells; }
    dog = place(dogSVG(d, o).replace(/\s(?:role|aria-label)="[^"]*"/g, ''), 300, 236, 400, 334);
  } catch (e) { dog = ''; }
  const flag = item === 1 ? place(dwFlagArt(cells), 224, 330, 150, 232) : '';
  return `<svg class="dw-trysvg" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="0" y="0" width="1000" height="600" fill="#D3E9F6"/>${yard}${flag}${dog}</svg>`;
}

/* ---------------- the code sheet (V236.md 3, 4.4) ---------------- */
// o.sent: a friend's link ("A friend sent you a drawing!"); o.item: start the Try on with that item
function dwCode(text, o) {
  o = o || {}; if (!dwCanOpen()) return null; dwS();
  const paste = !!(navigator.clipboard && typeof navigator.clipboard.readText === 'function');
  const title = o.sent ? tt('dw.sent_title', 'A friend sent you a drawing!') : tt('dw.code_title', 'Type a drawing code');
  // the field wraps onto more lines in the code face, so a long code is seen whole (review fix 10); Enter never adds a line
  const body = `<div class="dw-codebox"><div class="dw-frow"><textarea id="dwCodeIn" class="dw-field" rows="1" inputmode="text" autocapitalize="characters" autocorrect="off" autocomplete="off" spellcheck="false" maxlength="120" enterkeyhint="done" placeholder="DRAW-" aria-label="${esc(tt('dw.code_field', 'Drawing code'))}"></textarea>`
    + `${paste ? `<button class="btn dw-paste" type="button" id="dwPaste">${esc(tt('dw.paste', 'Paste'))}</button>` : ''}</div><p class="dw-line" id="dwLine" role="status" aria-live="polite"></p><div class="dw-res" id="dwRes"></div></div>`;
  const p = openModal(esc(title), body, { cls: 'dw-pop dw-codepop' });
  const inp = $('#dwCodeIn', p), st = { code: '', item: 0, last: '' };
  const grow = () => { try { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight + 5, 190) + 'px'; } catch (e) { /* not drawn yet */ } };
  const live = () => {
    if (/[\r\n]/.test(inp.value)) inp.value = inp.value.replace(/[\r\n]+/g, ' ');
    grow();
    const r = dwRead(inp.value), line = $('#dwLine', p), res = $('#dwRes', p);
    line.dataset.ok = r.ok ? '1' : ''; line.textContent = r.ok ? tt('dw.code_ok', 'This code opens a drawing.') : dwKindLine(r.why);
    if (!r.ok) { st.code = ''; res.innerHTML = ''; dwCodeFoot(p, ''); dwCodeFit(p); return; }
    if (r.code === st.code) { dwCodeFit(p); return; }
    st.code = r.code; st.item = o.item === 0 || o.item === 1 ? o.item : r.item; st.cells = r.cells; st.sent = !!o.sent; dwCodeRes(p, st);
  };
  inp.addEventListener('input', live);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); live(); const k = $('#dwKeep', p); if (k) k.focus(); } });
  const pb = $('#dwPaste', p); if (pb) pb.onclick = () => { SFX.click(); try { navigator.clipboard.readText().then((t) => { if (!inp.isConnected) return; inp.value = String(t || '').slice(0, 120); live(); }, () => inp.focus()); } catch (e) { inp.focus(); } };
  if (text) { const r0 = dwRead(text); inp.value = r0.ok ? dwShow(r0.code) : String(text).slice(0, 120); live(); }
  if (typeof rsKeyboard === 'function') rsKeyboard(p);
  if (!text && !isPhone()) setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) { /* gone */ } }, 40);
  return p;
}
// phone review 1-3: Keep it, Try on and Not now sit in the sheet's footer, which never scrolls away; the Try on window gives up height instead
function dwCodeFoot(p, html) {
  let f = $('.dw-cfoot', p);
  if (!html) { if (f) f.remove(); return null; }
  if (!f) { p.insertAdjacentHTML('beforeend', '<div class="foot dw-crow dw-cfoot"></div>'); f = $('.dw-cfoot', p); }
  f.innerHTML = html; return f;
}
// the code sheet never scrolls while it can help it: the Try on window (and its swatch) shrinks, keeping its shape, down to a small window
function dwCodeFit(p) {
  p = p || $('#modal .panel.dw-codepop'); if (!p || !p.isConnected) return;
  const stg = $('.dw-stage', p), body = $('.panel-body', p); if (!stg || !body) return;
  stg.style.width = '';
  for (let k = 0; k < 4; k++) {
    const over = body.scrollHeight - body.clientHeight, w = stg.offsetWidth, h = stg.offsetHeight; if (over <= 1 || !w || !h) break;
    const nh = Math.max(isPhone() ? 92 : 120, h - over - 2), nw = (nh * w) / h; if (nw >= w - 0.5) break;
    stg.style.width = Math.floor(nw) + 'px';
  }
}
window.addEventListener('resize', () => { try { dwCodeFit(); } catch (e) { /* closed */ } });
function dwCodeRes(p, st) {
  const res = $('#dwRes', p); if (!res) return;
  res.innerHTML = `<div class="dw-stage">${dwTryHTML(st.cells, st.item)}<span class="dw-sw">${dwSVG(st.cells, 84)}</span></div>`
    + `<p class="dw-lead">${esc(tt('dw.code_lead', '{name} tries it on. Keep it in your sketchbook to wear it, fly it, or draw on it.', { name: NAME() }))}</p>`;
  dwCodeFoot(p, `<button class="btn yes" type="button" id="dwKeep">${esc(tt('dw.keep', 'Keep it'))}</button><button class="btn" type="button" id="dwTryOther">${esc(st.item === 1 ? tt('dw.try_band', 'Try on the bandana') : tt('dw.try_flag', 'Try on the flag'))}</button><button class="btn" type="button" id="dwNotNow">${esc(tt('dw.not_now', 'Not now'))}</button>`);
  dwCodeFit(p); setTimeout(() => dwCodeFit(p), 350); // again once the sheet's pop-in and the fonts have settled
  $('#dwKeep', p).onclick = () => {
    SFX.click(); const had = S.dw.pg.findIndex((pg) => pg && pg.c === st.cells), i = dwKeep(st.code, st.item, undefined, true);
    if (i === null) { dwPickPage(st.code, st.item); return; }
    if (i < 0) return;
    // playtest P3: a friend's drawing kept from their link goes straight on the leader when its neck is free (bare or the blank Doodle Bandana), or on
    // the flag when no page flies (the Done rule, dwAfterDone); a taken neck keeps the plain page menu. The kept line is said in the menu, not a toast
    const go = st.sent && had < 0 ? dwAfterDone(i, st.item) : {};
    const kept = had >= 0 ? tt('dw.have', 'That drawing is already on page {n}.', { n: i + 1 }) : tt('dw.kept', 'Kept on page {n} of your sketchbook.', { n: i + 1 });
    setTimeout(() => dwPage(i, { said: go.said || kept, worn: go.said ? 1 : 0 }), 40);
  };
  $('#dwTryOther', p).onclick = () => { SFX.click(); st.item = st.item === 1 ? 0 : 1; dwCodeRes(p, st); };
  $('#dwNotNow', p).onclick = () => { SFX.click(); closeModal(); };
}
// Keep: the first empty page; null when the sketchbook is full (then the page picker asks which page). at: a page picked to draw over
function dwKeep(code, item, at, quiet) {
  const r = dwRead(code), D0 = dwS(); if (!r.ok || !D0) return -1;
  const it = item === 0 || item === 1 ? item : r.item;
  const had = D0.pg.findIndex((pg) => pg && pg.c === r.cells);
  if (had >= 0 && !Number.isInteger(at)) { if (!quiet) toast(tt('dw.have', 'That drawing is already on page {n}.', { n: had + 1 })); return had; }
  let i = Number.isInteger(at) && at >= 0 && at < DW_PAGES ? at : D0.pg.findIndex((pg) => !pg);
  if (i < 0) return null;
  if (D0.pg[i]) dwClear(i);
  dwGiveBlanks();
  D0.pg[i] = { c: r.cells, k: it, f: 1 }; D0.got = Math.min(DW_MAXN, D0.got + 1);
  markDirty(); saveNow(); dwStick();
  if (!quiet) toast(tt('dw.kept', 'Kept on page {n} of your sketchbook.', { n: i + 1 }), 'good');
  return i;
}
function dwPickPage(code, item) {
  const body = `<p class="dw-ask">${esc(tt('dw.full', 'Which page shall it go on?'))}</p><p class="small dw-short">${esc(tt('dw.full_note', 'The drawing on that page makes room for this one.'))}</p><div class="dw-pages">${S.dw.pg.map((_, i) => dwTileHTML(i)).join('')}</div>`;
  const p = openModal(esc(tt('dw.book', 'Sketchbook')), body, { cls: 'dw-pop dw-bookpop dw-pickpop' });
  p.querySelectorAll('[data-dwpage]').forEach((b) => { b.onclick = () => { SFX.click(); const i = +b.dataset.dwpage; if (S.dw.pg[i]) dwAskPick(code, item, i); else { const k = dwKeep(code, item, i); if (k >= 0) dwPage(k); } }; });
  return p;
}
// review fix 5: drawing over a page asks once, the way Start over does
function dwAskPick(code, item, i) {
  const pg = S.dw.pg[i]; if (!pg) return null;
  const body = `<div class="dw-askpick">${dwSVG(pg.c, 120)}<p class="dw-ask">${esc(tt('dw.over_q', 'Put the new drawing on page {n}? The drawing there now will be wiped away.', { n: i + 1 }))}</p>`
    + `<div class="dw-askrow"><button class="btn" type="button" id="dwPickNo">${esc(tt('dw.pick_other', 'Pick another page'))}</button><button class="btn yes" type="button" id="dwPickYes">${esc(tt('dw.over_yes', 'Put it here'))}</button></div></div>`;
  const p = openModal(esc(tt('dw.book', 'Sketchbook')), body, { cls: 'dw-pop dw-bookpop dw-askpop' });
  $('#dwPickNo', p).onclick = () => { SFX.click(); dwPickPage(code, item); };
  $('#dwPickYes', p).onclick = () => { SFX.click(); const k = dwKeep(code, item, i); if (k >= 0) dwPage(k); };
  try { $('#dwPickNo', p).focus({ preventScroll: true }); } catch (e) { /* none */ }
  return p;
}

/* ---------------- the share picture (V236.md 5): Share my dog with the page, a taped card with the drawing and its code ---------------- */
function dwShare(i, o) {
  const D0 = dwS(); if (!D0 || !D0.pg[i] || typeof shareDog !== 'function') return null;
  // review: the dog that wears this page when there is one (the active dog first), else the active dog trying it on
  const wears = (x) => x && D0.band[x.id] === i && x.outfit && x.outfit.neck === DW_BAND;
  const d = wears(S.dog) ? S.dog : S.dogs.find(wears) || S.dog, outfit = Object.assign({}, outfitOf(d), { neck: DW_BAND });
  return shareDog(Object.assign({ from: 'draw', pose: 'happy', outfit, id: d.id, dw: { page: i } }, o || {}));
}
const dwCodeOn = () => prefs.dwCode !== false;
const dwShareText = (code) => tt('dw.share_text', 'I drew this in Doodle Doggo! Open it with my code:') + ' ' + dwShow(code) + ' ' + dwLinkOf(code);
// the Web Share text for page i (58_share.js): with Show the code off, '' (the plain sh.share_text and the site; review fix 7)
function dwShareTextOf(i) { const pg = S && S.dw && Number.isInteger(i) ? S.dw.pg[i] : null; return pg && dwCodeOn() ? dwShareText(dwEnc(pg.c, pg.k)) : ''; }
// the switch in the share sheet (58_share.js shOptsHTML)
function dwShareSwitch() { const on = dwCodeOn(); return `<button type="button" class="btn sh-name dw-codesw" role="switch" aria-checked="${on}" id="dwCodeSw"><span class="sh-tog" aria-hidden="true"></span>${esc(tt('dw.show_code', 'Show the code'))}</button>`; }
// the layout of the card and the words under the yard window, in picture px (feed: the card taped over the window's bottom right; story: under the window)
const DW_SH_LAY = { feed: { cardX: 682, cardB: 1136, cardW: 352, line: 1210, wear: 1262, chip: 1310 }, story: { win: [46, 90, 988, 1120], cardX: 364, cardY: 1190, cardW: 352 } };
// shSVG's extra parts for a picture with a page: { ex (the dog's dw), win, card, lines, chip } or null
function dwShareParts(o, d, W) {
  const D0 = S && S.dw, i = o && o.dw ? o.dw.page : -1, pg = D0 && Number.isInteger(i) ? D0.pg[i] : null; if (!pg) return null;
  const story = o.size === 'story', L = DW_SH_LAY[story ? 'story' : 'feed'], code = dwEnc(pg.c, pg.k), showCode = o.dw.code !== false;
  // the code in groups, as many as fit on a line of 18 characters (a dash may end a line: dashes are never read)
  const groups = dwShow(code).split('-'), lines = []; let ln = '';
  groups.forEach((g, k) => { const piece = g + (k < groups.length - 1 ? '-' : ''); if (ln && (ln + g).length > 18) { lines.push(ln); ln = ''; } ln += piece; }); if (ln) lines.push(ln);
  const big = story && !showCode, cw = big ? L.cardW + 88 : L.cardW, g = big ? 360 : 272, top = 34, codeH = showCode ? 18 + lines.length * 36 + 6 + 34 : 0, ch = top + g + (showCode ? codeH + 14 : 28); // art review: the story picture with no code gives its room to a bigger page
  const cx0 = big ? (W - cw) / 2 : L.cardX, cy0 = story ? L.cardY : L.cardB - ch, mid = cx0 + cw / 2, gx = cx0 + (cw - g) / 2, gy = cy0 + top;
  let fs = 29; const wMax = Math.max(...lines.map((t) => frTextW(t, 29, FR_CODE_FONT, 700))); if (wMax > cw - 36) fs = Math.max(18, (29 * (cw - 36)) / wMax);
  const codeTx = showCode ? lines.map((t, k) => `<text x="${f1(mid)}" y="${f1(gy + g + 44 + k * 36)}" text-anchor="middle" font-size="${f1(fs)}" font-weight="700" fill="${INKG}" style="font-family:${FR_CODE_FONT}">${esc(t)}</text>`).join('')
    + dwTypeLine(tt('dw.pic_type', 'Type this code in Doodle Doggo'), mid, gy + g + 44 + (lines.length - 1) * 36 + 44, cw - 44) : '';
  const card = `<g class="dw-card" transform="rotate(3.5 ${f1(mid)} ${f1(cy0 + ch / 2)})"><path d="${shWob(cx0, cy0, cw, ch, 10, 9, 4)}" fill="#FFFBF3"/><path d="${shWob(cx0, cy0, cw, ch, 10, 9, 4)}" fill="none" stroke="${INKG}" stroke-width="3.4" stroke-linejoin="round"/>`
    + place(dwSVG(pg.c, g, { gridOp: 0.12 }), gx, gy, g, g) + codeTx + shTape(mid, cy0 - 4, -4, '#F9D0D9') + '</g>';
  const name = o.name && d.name ? String(d.name) : '', breed = tbreed(d.key);
  const pic = pg.f ? (name ? tt('dw.pic_friend_n', '{name} is wearing a friend\'s drawing!', { name }) : tt('dw.pic_friend', 'My {breed} is wearing a friend\'s drawing!', { breed }))
    : (name ? tt('dw.pic_mine_n', 'I drew this for {name}!', { name }) : tt('dw.pic_mine', 'I drew this for my {breed}!', { breed }));
  const lineY = story ? cy0 + ch + 66 : L.line, wearY = story ? lineY + 54 : L.wear, chipY = story ? Math.min(1884, wearY + 58) : L.chip;
  return { ex: pg.c, win: story ? L.win : null, card, pic, lineY, wearY, chipY, code };
}
// the card's small line under the code (phone review: "Doodle Doggo" in the hand face next to Japanese, Chinese or Korean text overlapped when the
// line was squeezed with textLength, or ran to the card's edge when the CJK part was measured in the wrong face). Each run is measured in the face
// that draws it (Latin letters in Caveat, the rest in the language's own face), with 6% to spare, and the size goes down until it fits (no squeeze);
// a thin space keeps a Latin word off the CJK letter after it
const DW_LATIN = /[\u0000-\u024F\u2000-\u206F]+|[^\u0000-\u024F\u2000-\u206F]+/g;
function dwTypeW(t, fs) { return (String(t).match(DW_LATIN) || []).reduce((n, r) => n + frTextW(r, fs, /^[\u0000-\u024F\u2000-\u206F]/.test(r) ? "'Caveat',cursive" : "'DD Local Title','DD Local',sans-serif", 400), 0) * 1.06; }
function dwTypeLine(t, cx, y, max) {
  t = String(t).replace(/([A-Za-z])(?=[^\u0000-\u024F\u2000-\u206F\s])/g, '$1\u2009'); // the hand face's last letter leans over into the next glyph: a thin space after it
  let fs = 26; const w = dwTypeW(t, fs); if (w > max) fs = Math.max(12, (fs * max) / w);
  return `<text xml:space="preserve" x="${f1(cx)}" y="${f1(y)}" text-anchor="middle" font-size="${f1(fs)}" font-weight="400" fill="#8A7468" style="font-family:${FR_FONT}">${esc(t)}</text>`;
}
// what the dog wears and the yard while a picture with a page is drawn: the flag shows the page when it flies it
function dwShareCount() { const D0 = dwS(); if (D0) { D0.sh = Math.min(DW_MAXN, D0.sh + 1); markDirty(); dwStick(); } }

/* ---------------- the Sketchbook sticker page (V236.md 19) ----------------
   One page, key 'draw', six stickers in the v2.17 sticker book (48_dogdays.js asks dwStickerAdd, its art prefix 'd:' asks dwStArt). Stickers only: no
   coins, no Bond, no XP; a full page gives the book's usual page gift (ddPageReward), as every page does. Each is earned from what S.dw already holds.
   dwPagesSync (24c_badges.js msPagesSync, after it has put the Badges pages at the end) keeps the page last in the book, so no page that was in the book
   before moves and no page gift (S.dd.pg, by page number) changes hands when it comes in. In the book while dwOn(), with a dog, once the blanks are given
   (S.dw.gift, the items, or a page), so a new player never sees a page for something not reachable yet. The first time the page is in a save's book
   (S.dw.sp 0), what was done before is given quietly with at most one kind line (dwPagesKeep). */
const DW_PG = 'draw', DW_STK = ['first', 'band', 'flag', 'share', 'pal', 'full'];
const DW_STK_COL = ['#F47C9C', '#FFD84A', '#4FA8E6', '#3FA45A', '#A98BE3', '#E8322B']; // the fallback paw stamps while the rest file (world W) loads
// the six stickers in the page's order: name, the one-line hint (the Sketchbook's chip shows the next one) and the test, all from the save alone
function dwStList() {
  const D0 = () => (S && S.dw && typeof S.dw === 'object' && Array.isArray(S.dw.pg) ? S.dw : dwDefault()), dogs = () => (S && Array.isArray(S.dogs) ? S.dogs.filter((d) => d && typeof d === 'object') : []);
  return [
    { k: 'first', label: () => tt('dw.st_first', 'A first doodle'), hint: () => tt('dw.sh_first', 'Draw a page and tap Done.'), test: () => D0().n >= 1 || D0().pg.some((p) => p && !p.f) },
    { k: 'band', label: () => tt('dw.st_band', 'Dressed up'), hint: () => tt('dw.sh_band', 'Put one of your drawings on your dog.'), test: () => dogs().some((d) => d.outfit && d.outfit.neck === DW_BAND && Number.isInteger(D0().band[d.id]) && !!D0().pg[D0().band[d.id]]) },
    { k: 'flag', label: () => tt('dw.st_flag', 'Flag day'), hint: () => tt('dw.sh_flag', 'Fly a drawing on your Doodle Flag.'), test: () => D0().flag >= 0 && !!D0().pg[D0().flag] },
    { k: 'share', label: () => tt('dw.st_share', 'Show and tell'), hint: () => tt('dw.sh_share', 'Make a share picture of a drawing.'), test: () => D0().sh >= 1 },
    { k: 'pal', label: () => tt('dw.st_pal', 'Pen pal'), hint: () => tt('dw.sh_pal', 'Keep a friend\'s drawing from their code.'), test: () => D0().got >= 1 || D0().pg.some((p) => p && p.f) },
    { k: 'full', label: () => tt('dw.st_full', 'Full sketchbook'), hint: () => tt('dw.sh_full', 'Fill all {n} pages of your Sketchbook.', { n: DW_PAGES }), test: () => D0().pg.every(Boolean) }
  ];
}
const dwPageWant = () => !!S && dwOn() && Array.isArray(S.dogs) && S.dogs.length > 0 && !!S.dw && typeof S.dw === 'object' && (!!S.dw.gift || dwHas() || (Array.isArray(S.dw.pg) && S.dw.pg.some(Boolean)));
const dwPageOn = () => typeof DD_PAGES !== 'undefined' && DD_PAGES.includes(DW_PG);
// msPagesSync (24c_badges.js): the page last in the book while wanted, else out
function dwPagesSync() {
  if (typeof DD_PAGES === 'undefined' || !S || !S.dd) return;
  const want = dwPageWant(), i = DD_PAGES.indexOf(DW_PG), last = DD_PAGES.length - 1;
  if (i >= 0 && (!want || i !== last)) { DD_PAGES.splice(i, 1); DD.defs = null; }
  if (want && DD_PAGES[DD_PAGES.length - 1] !== DW_PG) { DD_PAGES.push(DW_PG); DD.defs = null; }
}
// 48_dogdays.js ddStickerDefs: the six stickers, only while the page is in the book
function dwStickerAdd(add) {
  if (!S || !S.dw || !dwPageOn()) return;
  const pg = DD_PAGES.indexOf(DW_PG);
  dwStList().forEach((s) => add('dw_' + s.k, pg, 'd:' + s.k, s.label, s.test));
}
function dwPageTitle() { return tt('dw.book', 'Sketchbook'); }
// a sticker face (48_dogdays.js ddStArt, art prefix 'd:'): PawArt.DW_ART.stk (world W), else a paw stamp in the sticker's colour
function dwStArt(k) {
  let a = ''; try { const P = window.PawArt; if (P && P.DW_ART && typeof P.DW_ART.stk === 'function') a = P.DW_ART.stk(k); } catch (e) { a = ''; }
  if (a) return a;
  const c = DW_STK_COL[Math.max(0, DW_STK.indexOf(k))];
  return typeof fwPawSVG === 'function' ? fwPawSVG(c) : ICON('pet');
}
// end of msPagesSync: the first time the page is in this save's book, what was done before the update is given quietly, with one kind line (and a full
// page's gift named in it, msbHush), never a toast a sticker
function dwPagesKeep() {
  if (!S || !S.dd || !S.dd.st || !S.dw || typeof S.dw !== 'object' || S.dw.sp === 1 || !dwPageOn() || !(typeof ddReady === 'function' && ddReady())) return;
  S.dw.sp = 1; markDirty();
  let n = 0;
  dwStList().forEach((s) => { const id = 'dw_' + s.k; if (S.dd.st[id]) return; let yes = false; try { yes = !!s.test(); } catch (e) { yes = false; } if (yes) { S.dd.st[id] = 1; n++; } });
  if (!n) return;
  let line = tt('dw.st_back', '{n, plural, one {Your sticker book has a Sketchbook page now, and # sticker on it is already yours.} other {Your sticker book has a Sketchbook page now, and # stickers on it are already yours.}}', { n });
  const pg = DD_PAGES.indexOf(DW_PG);
  if (S.dd.pg && !S.dd.pg[pg] && typeof ddPageCount === 'function' && ddPageCount(pg) === 6 && typeof ddPageGift === 'function') {
    const had = typeof MSB !== 'undefined' ? MSB.hush : null;
    try { if (typeof MSB !== 'undefined') MSB.hush = []; ddPageGift(pg); if (typeof MSB !== 'undefined' && MSB.hush) MSB.hush.forEach((g) => { line += ' ' + g; }); } catch (e) { /* the gift waits for the book's own check */ }
    if (typeof MSB !== 'undefined') MSB.hush = had;
  }
  setTimeout(() => { try { toast(line, 'good'); } catch (e) { /* no toasts yet */ } }, 900);
}
// an act that may earn one (Done, Put on, Fly, a kept code, a share picture): the page first, then the book's own check with its toast ("New sticker: ...")
function dwStick() {
  if (!S || !dwOn()) return [];
  try { if (typeof msPagesSync === 'function') msPagesSync(); return typeof ddStickers === 'function' ? ddStickers(false) : []; } catch (e) { return []; } // the book is not ready
}
// the Sketchbook's chip: "Stickers n/6" and the next sticker's hint (or that all six are in); a tap opens the book at the page
function dwStChip() {
  if (!dwPageOn() || !(typeof ddReady === 'function' && ddReady())) return '';
  const L = dwStList(), got = L.filter((s) => S.dd.st['dw_' + s.k]).length, nx = L.find((s) => !S.dd.st['dw_' + s.k]);
  const line = nx ? nx.hint() : tt('dw.st_all', 'Every Sketchbook sticker is yours!');
  return `<button class="btn dw-stk" type="button" id="dwStk"><span class="dw-sic" aria-hidden="true">${typeof ddBookIcon === 'function' ? ddBookIcon() : ''}</span><span class="dw-stt"><b>${esc(tt('dw.st_chip', 'Stickers {n}/{all}', { n: got, all: L.length }))}</b><span class="small">${esc(line)}</span></span></button>`;
}
function dwStOpen() {
  if (!dwPageOn() || typeof ddBookOpen !== 'function') return null;
  if (!modal.hidden) closeModal(); DD.spg = DD_PAGES.indexOf(DW_PG); ddBookOpen();
  return $('#modal .dd-bookpop');
}

/* ---------------- Gerald's crayon letter (V236.md 8) and a friend's link code ---------------- */
// late: the letter comes later in a session (the Japan day turned while playing): it lands quietly and its own toast carries a Draw button
function dwLetter(force, late) {
  if (!S || !dwOn() || typeof mailPush !== 'function') return false; dwS();
  if (S.dw.gift && !force) return false;
  if (!force && (S.daysPlayed | 0) < 2) return false;
  if (force && Array.isArray(S.mail)) { const k = S.mail.findIndex((m) => m && m.id === 'dw_crayons'); if (k >= 0) S.mail.splice(k, 1); }
  S.dw.gift = ''; dwGiveBlanks(); S.dw.gift = jstISO(); markDirty();
  mailPush({ kind: 'news', id: 'dw_crayons', quiet: !!late, from: tt('dd.news_from', 'Gerald'), title: tt('dw.l_title', 'Crayons for you'),
    text: tt('dw.l_text', 'Dear friend,\nI found a box of crayons in the post office, far too many for one duck. Here is a Doodle Bandana and a Doodle Flag for {name}, both blank and waiting for your drawing.\nOpen the Sketchbook from the Wardrobe or with the button below. Every drawing gets its own code, so a friend can type it and see it too.\nWith a happy waddle,\nGerald', { name: NAME() }) });
  DRW.letters++; saveNow();
  if (late) dwLetterToast();
  return true;
}
// playtest P1: a letter that lands late in a session says so with a toast that is also a way in: its Draw button opens the Sketchbook
function dwLetterToast() {
  if (!dwCanOpen()) return toast(tt('mail.new_mail', 'New mail: {title}', { title: tt('dw.l_title', 'Crayons for you') }), 'gold'); // final review 5: away from the yard (a walk, a game) the Draw button could not open anything: the plain toast
  const tl = toast(tt('mail.new_mail', 'New mail: {title}', { title: tt('dw.l_title', 'Crayons for you') }), 'gold dw-ltoast'); if (!tl) return null;
  try { tl.insertAdjacentHTML('beforeend', `<button class="btn dw-tgo" type="button" data-dwgo="1">${esc(tt('dw.l_go', 'Draw'))}</button>`); } catch (e) { /* toast gone */ }
  return tl;
}
// the letter's button (07b_mailbox.js letterBody)
function dwLetterAct(m) { return m && m.id === 'dw_crayons' && dwOn() ? `<div class="mb-acts"><button class="btn yes" type="button" data-dwgo="1"><span class="dw-bic">${DW_IC.draw}</span>${esc(tt('dw.l_go', 'Draw'))}</button></div>` : ''; }
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest && e.target.closest('[data-dwgo]'); if (!b || !S) return;
  e.stopPropagation(); SFX.click(); if (!modal.hidden) closeModal(); setTimeout(() => dwBook(), 60);
});
// #draw=<code> in the address: read once, then taken out of it (the frReadInvite way); ?src=draw is left for the arrivals count
function dwLinkRead() {
  try {
    const hash = String(location.hash || '').replace(/^#/, ''), hm = hash.match(/(?:^|[?&])draw=([^&]*)/); if (!hm) return;
    let raw = hm[1]; try { raw = decodeURIComponent(raw); } catch (e) { /* as it is */ }
    // a link that does not read (cut short by a chat app) still opens the code sheet with what was read and the kind line (review fix 6)
    const r = dwRead(raw), cut = String(raw).replace(/[^0-9A-Za-z-]/g, '').slice(0, 120);
    if (r.ok) prefs.dwWait = { c: r.code, t: Date.now() }; else if (cut) prefs.dwWait = { c: cut, t: Date.now(), bad: 1 };
    savePrefs();
    const u = new URL(location.href); u.hash = hash.replace(/(^|[?&])draw=[^&]*&?/, '$1').replace(/[?&]$/, '');
    history.replaceState(history.state, '', u.href);
  } catch (e) { /* a bad address stays as it is */ }
}
function dwWaitGet() {
  const w = prefs.dwWait; if (!w) return null;
  const fine = w && typeof w === 'object' && typeof w.c === 'string' && (dwRead(w.c).ok || (w.bad === 1 && /^[0-9A-Za-z-]{1,120}$/.test(w.c)));
  if (!fine || !(Date.now() - (+w.t || 0) < 30 * 864e5)) { delete prefs.dwWait; savePrefs(); return null; }
  return w;
}
// the first calm yard: What's new and While you were out go first (nwCalmNow, 49c_news.js), then three calm seconds
function dwCalm() {
  if (typeof nwCalmNow !== 'function' || !nwCalmNow()) return false;
  if (typeof nwOn === 'function' && nwOn() && S.newsSeen !== nwLatest()) return false;
  if (typeof wbOn === 'function' && wbOn() && S.wbPend) return false;
  return true;
}
function dwTick() {
  if (!S || !dwOn() || !titleEl.hidden || ['title', 'adopt'].includes(cur.mode)) { DRW.calm = 0; return; }
  const wait = dwWaitGet(); if (!S.dw || typeof S.dw !== 'object') dwS(); // review: dwClean runs in migrate() and on actions, not twice a second
  // playtest P1: Gerald's crayon letter is in the mailbox at load on the 2nd day played, with the morning mail (no calm yard to wait for); later in a
  // session (the day turned while playing) it lands with a toast that opens the Sketchbook. Once: S.dw.gift. A friend's link waiting gives the blanks
  if (!wait && !S.dw.gift && (S.daysPlayed | 0) >= 2) { DRW.calm = 0; dwLetter(false, Date.now() - DRW.readyAt > 30000); return; }
  if (!wait) { DRW.calm = 0; return; }
  if (!dwCalm() || (wait && !dwCanOpen())) { DRW.calm = 0; return; }
  if (!DRW.calm) DRW.calm = Date.now();
  if (Date.now() - DRW.calm < 3000) return;
  DRW.calm = 0;
  delete prefs.dwWait; savePrefs(); if (!wait.bad) dwGiveBlanks(); saveNow(); dwCode(wait.c, { sent: !wait.h }); // h: typed in Have a code? while the Sketchbook could not open
}
setInterval(() => { try { dwTick(); } catch (e) { console.warn('dw tick', e); } }, 500);

/* ---------------- Have a code? (55_promo.js): a drawing code opens the code sheet here and is never sent ---------------- */
// review fix 2: only text that reads as a drawing, holds draw= or starts with DRAW- is caught; every other code (DRAWDAY, DRAW2027) goes on to the gift
// code path untouched (tools/promo.sh refuses a gift code that would be caught here). Fix 3: while the Sketchbook cannot open (the first-day tour) the box
// stays open with one line; a code that reads waits on the device (prefs.dwWait, h: 1) and its code sheet opens at the next calm yard
function dwPromoCatch(text, box) {
  if (!dwOn() || !S) return false;
  const raw = String(text == null ? '' : text), r = dwRead(raw);
  if (!(r.ok || /draw=/i.test(raw) || /^\s*DRAW-/i.test(raw))) return false;
  if (!dwCanOpen()) {
    if (r.ok) { prefs.dwWait = { c: r.code, t: Date.now(), h: 1 }; savePrefs(); }
    const m = box && box.isConnected ? $('#pmMsg', box) : null, line = r.ok ? tt('dw.held', 'Got it! This drawing opens for you as soon as the Sketchbook can.') : dwKindLine(r.why || 'bad');
    if (m) { m.textContent = line; m.dataset.kind = r.ok ? 'good' : ''; } else toast(line);
    const nt = box && box.isConnected ? $('.pm-note', box) : null; if (nt) nt.hidden = true; // phone review 6: "goes only to our server" is not true of a drawing code (it never leaves the device)
    return true;
  }
  if (!modal.hidden) closeModal();
  setTimeout(() => dwCode(raw), 60); return true;
}

/* ---------------- the dev panel (20_settings_dev.js) ---------------- */
function dwDevAdd() {
  if (typeof devPanel === 'undefined' || !devPanel || !S || $('#dvDwLetter', devPanel)) return;
  const x = $('#dvX', devPanel); if (!x) return;
  x.insertAdjacentHTML('beforebegin', '<button class="btn" id="dvDwLetter">Draw: Gerald\'s crayon letter now</button>');
  $('#dvDwLetter', devPanel).onclick = () => { if (!dwOn()) { prefs.dwTest = true; savePrefs(); } dwLetter(true); toast('Gerald\'s crayon letter is in the mailbox.', 'gold'); };
}

/* ---------------- test hook: window.__paw.dw ---------------- */
function dwExpose() {
  if (!window.__paw || window.__paw.dw) return;
  window.__paw.dw = {
    on: () => dwOn(), test: (v) => { prefs.dwTest = !!v; return dwOn(); }, S: () => S && S.dw, enc: (c, it) => dwEnc(c, it), dec: (c) => dwDec(c), norm: (t) => dwNorm(t), read: (t) => dwRead(t), show: (c) => dwShow(c), line: (w) => dwKindLine(w),
    open: (code, o) => dwCode(code || '', o), book: () => dwBook(), page: (i, o) => dwPage(i, o), draw: (i, o) => dwDraw(i, o), keep: (code, item, at) => dwKeep(code, item, at), wear: (id, i) => dwWear(id, i), fly: (i) => dwFly(i), share: (i, o) => dwShare(i, o),
    svg: (c, size, o) => dwSVG(c, size, o), clean: (s) => dwClean(s), fields: (s) => v236Fields(s), migrate: (s) => migrate(s), fresh: () => { const st = freshState('shiba', 'Test', 'male'); return JSON.parse(JSON.stringify(st.dw)); },
    letter: (f) => dwLetter(f), get letters() { return DRW.letters; }, tick: () => dwTick(), calm: () => !!S && dwCalm(), link: () => dwLinkRead(), wait: () => dwWaitGet(), give: () => dwGiveBlanks(), clear: (i) => dwClear(i), copy: (c) => dwCopy(c),
    ed: () => (DRW.ed ? { i: DRW.ed.i, cells: DRW.ed.cells, item: DRW.ed.item, tool: DRW.ed.tool, stamp: DRW.ed.stamp, crayon: DRW.ed.crayon, undo: DRW.ed.undo.length, guide: DRW.ed.guide, tryOn: DRW.ed.tryOn } : null),
    done: () => dwDone(), undo: () => dwUndo(), tool: (k) => dwTool(k), pick: (k) => dwPick(k), stampKey: (k) => { if (DRW.ed) { DRW.ed.tool = 'stamp'; DRW.ed.stamp = k; dwEdSync(); } },
    cellsOf: (id) => { const d = S && dogById(id); return d ? dwDogCells(d) : null; }, key: (id) => { const d = S && dogById(id); return d ? dwKey(d) : ''; }, flagCells: () => dwFlagCells(), tryHTML: (c, it) => dwTryHTML(c, it),
    shareText: (i) => dwShareTextOf(i), promo: (t, box) => dwPromoCatch(t, box), drafts: () => JSON.parse(JSON.stringify(dwDrafts())), canOpen: () => dwCanOpen(), optsDw: (d) => dogOpts(d, { outfit: d.outfit }).dw || null, frFlag: () => (typeof frDecorArt === 'function' ? frDecorArt('Doodle Flag') : ''), flagArt: (c) => dwFlagArt(c || null), flagSpot: () => dwFlagSpot(), ddDefs: () => (typeof DD !== 'undefined' ? DD.defs : null), prefs: () => prefs, flySaid: () => dwFlySaid(), flagSettle: () => dwFlagSettle(), frKeep: (l) => dwFrDecorKeep(l).map((d) => d.n), tour: (v) => { prefs.gdTest = !!v; }, mail: (id) => openMailbox(id), ready: (t) => { DRW.readyAt = t; },
    // V236.md 19: the Sketchbook sticker page (the book's page keys, the six ids, those given, the chip, an act's check, the faces, the backfill again)
    stk: () => ({ on: dwPageOn(), want: dwPageWant(), pages: typeof DD_PAGES !== 'undefined' ? DD_PAGES.slice() : [], ids: DW_STK.map((k) => 'dw_' + k), got: DW_STK.filter((k) => !!(S && S.dd && S.dd.st && S.dd.st['dw_' + k])).map((k) => 'dw_' + k), sp: S && S.dw ? S.dw.sp : null, chip: dwStChip() }),
    stick: () => dwStick().map((x) => x.id), stArt: (k) => dwStArt(k), stOpen: () => !!dwStOpen(), pagesNow: () => { dwPagesNow(); return typeof DD_PAGES !== 'undefined' ? DD_PAGES.slice() : []; },
    consts: { PAL: DW_HEX.slice(), ALPH: DW_ALPH, LENS: DW_LENS.slice(), BAND: DW_BAND, FLAG: DW_FLAG, LINK: DW_LINK, STAMPS: Object.assign({}, DW_STAMPS), UNDO: DW_UNDO }
  };
}
dwLinkRead();
on('game:ready', () => { DRW.calm = 0; DRW.readyAt = Date.now(); if (S) dwS(); setTimeout(dwExpose, 0); }); // (28_home.js settles the flag on game:ready and yard:enter, before its tidy)
on('yard:enter', () => { if (window.__paw && !window.__paw.dw) dwExpose(); });
setTimeout(dwExpose, 0);
