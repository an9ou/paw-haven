// "Don't wake the dog. Study for 25 minutes instead." The v2.35 "Quiet time" Reel (owner, 9 Dec 2026: "Render 1. With high score hook and
// content"; plan by the Marketing planner, docs/marketing/QUIET_REEL.md). English cut only, 1080 x 1920, 30 fps. This file is the game footage
// and the one timeline both scripts use (build_quiet.js requires it); dec_kit.js does the camera, Noodle and the frozen page clock.
//
// THE PICTURE: the game's own Cozy House living room (qt.where_in "Inside", where a quiet time happens) on Wed 9 Dec 2026 (Japan date), at DUSK
// (the game's dusk tint: warm, evening light), phone layout, from a fresh worktree of origin/main. A real quiet time runs in it: started with the
// game's own hook (window.__paw.qt.start(25, 'house')), so the dog sleeps as the game puts it to sleep (S.sleeping, the sleep pose, the Zzz) and the
// game's own running screen (#qtLayer) draws the ring clock (PawArt.prop('qtring'), world/pawart_world_q.js) and the digits; the dream bubbles are
// the game's own qtBubble (the game's bubble art and dream art, its rise animation); the end is the game's own qtEnd (the dog wakes, Energy 100,
// the Bond gift, no coins). The run's clock is the game's test offset (__paw.qt.now): every frame sets the run time from the Reel's timeline, so
// the digits and the ring are what the game draws for that minute. Only the running screen's place and size change (CSS): the ring card 640 px
// across in the middle of the safe zone; its label, its buttons and the phone hint are hidden. The busy parts of the room are hidden in the
// rendered scene SVG (the bookshelf, the window and its frames, the picture frames, the kitchen corner, the sofa, the plant, the ball, the slipper
// and the small doodles, the bowl, the bed); left: the striped wallpaper, the string of lights along the top, the floor lamp and its glow, the
// skirting, the plank floor (carried on below the drawing with its own planks) and the pink rug.
//   all on the FROZEN PAGE CLOCK (frozen_clock.js via dec_kit.capture): freezeClock, stepClock(t0 + n x 1000/30), releaseClock; frame n's
//   time is n/30 + 0.0001 (the frame-index nudge). During the run the game pauses the dogs' crayon line boil (65_quiet.css: .pa-dog animations
//   paused); the frozen clock would step them, so they are held where the game holds them. The camera drifts on a small circle (every frame moves).
//
//   git worktree add --detach <main> origin/main && cd <main> && node game/build.js && node game/harness.js merged
//   node build_quiet.js vo <kokoro dir> <vo dir>
//   NODE_PATH=$(npm root -g) node capture_quiet.js <main> <caps dir> <vo dir>     (ONLY=layout: one still per camera and pose)
const path = require('path'), fs = require('fs');
const kit = require('../dec_kit.js');
const FPS = 30;
const DATE = '2026-12-09', TIME = 'dusk', WEATHER = 'cloudy';
const LINES = JSON.parse(fs.readFileSync(path.join(__dirname, 'vo_quiet.json'), 'utf8'));
const KEYS = ['hook', 'pick', 'clock', 'dreams', 'stop', 'jar', 'ask'];
// S px a world unit, x0 the frame's left edge (world x), OY the world's y 0 in the frame (the wall meets the floor at world y 345), nx Noodle's middle
// (frame px). C1: the room, the string of lights in the top 270 px, the floor from y 1050. D: a closer view of the sleeping dog for the dreams.
// zz: the game's Zzz (frame px [x, y, size]) beside Noodle's head (the game draws it over the dog's nap spot; here Noodle is placed by the camera)
const Q = 2.6, FEET = 1205;
const CAMS = {
  C1: { place: 'house', S: 3.1, x0: 285, OY: -4, nx: 475, face: 'right', zz: [800, 945, 106] },
  D: { place: 'house', S: 3.4, x0: 250, OY: -113, nx: 480, face: 'left', zz: [150, 846, 100] },
};
const CAMOF = { hook: 'C1', pick: 'C1', clock: 'C1', dreams: 'D', stop: 'C1', jar: 'C1', ask: 'C1' };
// the running screen (css px of the 540 x 960 page = frame px / 2): the ring card 640 px across, its middle on x 475, top at y 300
const CARD = { x: 155, y: 272, w: 640 };
// the dream bubble in the close view (frame px): PawArt.prop('qtbubble') is 200 x 180, drawn 520 px wide, its trailing circles towards the head
const BUB = { x: 296, y: 380, w: 556 };
const DREAMS = ['moonball', 'sock', 'chicken'];   // the three dreams (qt.dr_moonball, qt.dr_sock, qt.dr_chicken), in this order
const BUB_AT = [0.0, 1.2, 2.4];                   // seconds into the dreams beat each bubble shows (the game shows one at a time)
const RUN_LEN = 25;                               // the run: 25 minutes (qt.start_n "Start 25 min")
// the clock beat: the run time moves on 250x (evenly: 8.33 s of run time a frame) until the screen dims, then at 1x
const RATE = 250, CLOCK_FROM = 6000;

function plan(VOD) {
  return kit.makePlan({ VOD, keys: KEYS, camOf: CAMOF, CAMS, sway: { r: 3, period: 6 },
    cuesOf: (B) => [
      { t: 0, cam: 'C1', pose: 'sleep', face: 'right', expr: null },
      { t: B.dreams - 0.06, cam: 'D', pose: 'sleep', face: 'left', expr: null },
      { t: B.stop - 0.06, cam: 'C1', pose: 'yawn', face: 'right', expr: null, wake: 1 },
      { t: B.stop + 0.9, pose: 'bow', face: 'right', expr: null },
      { t: B.stop + 1.8, pose: 'happy', face: 'right', expr: 'hearts' },
      { t: B.jar - 0.06, pose: 'happy', face: 'right', expr: null },
      { t: B.ask - 0.06, pose: 'sit', face: 'left', expr: 'curious' },
    ] });
}
// where the clock beat dims: the pause between its two sentences in the voice (vo.json "split", seconds into the line), else 58 % of it
const dimAt = (VOJ) => (VOJ.split && VOJ.split.clock) || VOJ.dur.clock * 0.58;
// the quiet-time screen of every frame: mode (clock: the ring card on; none: the card hidden; dream: the close view, a bubble), the run time
// (ms since the start), the dream marks handled (r.mk) and the dream book to pick from (so the game's own pick gives the Reel's dream), the dim
// veil (0..1), end (the game's qtEnd once, at the stop beat)
function states(P, VOJ) {
  const out = [], D0 = dimAt(VOJ);
  for (let n = 0; n < P.NCAP; n++) {
    const t = n / FPS + 1e-4, b = P.beatAt(t), lt = t - b.at; let s;
    if (b.k === 'hook') s = { mode: 'clock', el: Math.max(0, lt) * 1000, mk: 5 };
    else if (b.k === 'pick') s = { mode: 'none', el: 3500, mk: 5 };
    else if (b.k === 'clock') { const l = Math.max(0, lt), d = Math.min(l, D0), el = CLOCK_FROM + d * 1000 * RATE + Math.max(0, l - D0) * 1000;
      s = { mode: 'clock', el, mk: 5, dim: l < D0 ? 0 : Math.min(1, (l - D0) / 0.3) }; }
    else if (b.k === 'dreams') { let i = 0; for (let j = 0; j < BUB_AT.length; j++) if (lt >= BUB_AT[j] - 1e-6) i = j;
      s = { mode: 'dream', el: ([4, 12, 20][i] * 60 + 1) * 1000 + Math.max(0, lt - BUB_AT[i]) * 1000, mk: i, book: [DREAMS[i]], bub: DREAMS[i] }; }
    else s = { mode: 'gone', end: 1 };
    out.push(s);
  }
  return out;
}
module.exports = { FPS, DATE, TIME, WEATHER, LINES, KEYS, Q, FEET, CAMS, CAMOF, CARD, BUB, DREAMS, BUB_AT, RUN_LEN, RATE, CLOCK_FROM, plan, states, dimAt };

// ---------------- the capture ----------------
if (require.main === module) {
  const DEV = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]), LAYOUT = process.env.ONLY === 'layout';
  const VO = LAYOUT ? null : path.resolve(process.argv[4]);
  const VOJ = LAYOUT ? null : JSON.parse(fs.readFileSync(path.join(VO, 'vo.json'), 'utf8'));
  const P = LAYOUT ? null : plan(VOJ.dur), ST = LAYOUT ? null : states(P, VOJ);
  const c2 = (v) => (v / 2).toFixed(2) + 'px';
  // the running screen moved and sized for the Reel (the page is 540 x 960 css px, shot at 2x): above the pinned scene (dec_kit's VIEW puts
  // svg.world at z 2147483000), its top line, buttons and phone hint hidden; the ring card in CARD; the bubble in BUB in the close view
  const bubH = BUB.w * 180 / 200;
  const CSS = `#qtLayer{position:fixed!important;left:0!important;top:0!important;width:540px!important;height:960px!important;padding:0!important;z-index:2147483600!important;display:block!important}
#qtLayer .qt-top,#qtLayer .qt-btns,#qtLayer .qt-hint{display:none!important}
#qtLayer .qt-card{position:absolute!important;left:${c2(CARD.x)}!important;top:${c2(CARD.y)}!important;width:${c2(CARD.w)}!important;height:${c2(CARD.w)}!important;margin:0!important}
#qtLayer[data-reel="none"] .qt-card,#qtLayer[data-reel="dream"] .qt-card{visibility:hidden!important}
#qtLayer:not([data-reel="dream"]) .qt-bubs{visibility:hidden!important}
#qtLayer .qt-bub{left:${c2(BUB.x)}!important;top:${c2(BUB.y)}!important;width:${c2(BUB.w)}!important;height:${c2(bubH)}!important}
#view svg.world #zzz{display:inline!important}`;
  kit.capture({ name: 'quiet_capture', DEV, OUT, VO, date: DATE, weather: WEATHER, time: TIME, phone: true, CAMS, Q, FEET, plan, order: ['house'],
    prefs: { qtTest: true }, css: CSS,
    layoutPoses: process.env.POSES ? JSON.parse(process.env.POSES) : [['sleep', null], ['yawn', null], ['bow', null], ['happy', 'hearts'], ['happy', null], ['sit', 'curious']],
    layoutT: (k) => (k === 'D' ? 12.2 : 1.0),
    // the quiet time starts here (the game's own hook), before dec_kit stops the game's timers: the sheet's choice, 25 minutes, Inside
    beforeDress: async (t, ev) => {
      if (process.env.AWAKE) return;   // ONLY=layout AWAKE=1: the awake poses' sizes (no run)
      // the music the game asks for while the run is on (audioPlace -> PawAudio.setContext): the build renders the same context
      await ev(() => { const A = window.PawAudio; window.__ctx = []; if (A && A.setContext) { const f = A.setContext.bind(A); A.setContext = (c) => { window.__ctx.push(JSON.parse(JSON.stringify(c))); return f(c); }; } });
      const r = await ev((n) => { const q = window.__paw.qt; q.test(true); return { on: q.on, ok: q.start(n, 'house') }; }, RUN_LEN);
      if (!r.on || !r.ok) throw new Error('the quiet time did not start: ' + JSON.stringify(r));
      if (!(await t.until(() => window.__paw.qt.held(), null, 10000))) throw new Error('no quiet-time hold');
      await t.p.waitForTimeout(1800);   // qtTuck: the dog lies down (renderDog('sleep') after its 1 s walk)
      // the state table of every frame (layout: two sample frames)
      const tab = ST || [{ mode: 'clock', el: 2000, mk: 5 }, { mode: 'dream', el: (4 * 60 + 1) * 1000, mk: 0, book: ['moonball'], bub: 'moonball' }];
      await ev((tab) => { window.__QS = tab; }, tab);
      return undefined;
    },
    // the facts the build checks against the game: the run as the game holds it, the words it draws
    setup: async (t, ev, out) => {
      // the game's own drawings the build's cards use: the Dream Jar lit (as the game draws it after dark), a dream bubble, the Dream book's
      // pencil question mark is read from 62_quiet.js by the build
      fs.writeFileSync(path.join(out, 'items', 'jar.svg'), await ev(() => window.PawArt.prop('qtjar', { lit: true })));
      fs.writeFileSync(path.join(out, 'items', 'bubble.svg'), await ev(() => window.PawArt.prop('qtbubble', { w: 2 })));
      return ev(() => { const q = window.__paw.qt; return { qtLens: q.LENS, qtAt: q.AT, qtDreams: q.DREAMS, bondDay: q.BOND_DAY, coins0: window.__paw.S.coins, bond0: window.__paw.S.bond.pts,
        dreamNames: Object.fromEntries(q.DREAMS.map((id) => [id, q.name(id)])), qtIn: window.PawArt.QT_BUBBLE_IN, ringIn: window.PawArt.QT.ringIn }; }); },
    places: { house: { dress: async (ev, cams) => {
      const r = await ev(([cams]) => {
        const K = window.__K, s = K.s(), sc = s.querySelector('#sceneG > svg'), kids = [...sc.children], scg = document.getElementById('sceneG');
        const fill = (e) => e.getAttribute('fill') || '', B = (e) => { const b = K.bb(e); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
        const near = (e, b, tol) => { const q = B(e); return q.every((v, i) => Math.abs(v - b[i]) <= (tol || 2)); };
        // keep: the defs, the paper and its grain, the wall, its stripes and flower dots, the floor (fill and plank lines), the skirting, the
        // string of lights (its line, its 42 bulbs, its glow), the rug, the washi tape (dropped by dec_kit), the grain on top
        const keep = new Set(), hid = [];
        const isWallStripe = (e) => e.tagName === 'rect' && /^#F1D7C1$/i.test(fill(e)) && Math.abs(K.bb(e).width - 24) < 1 && Math.abs(K.bb(e).height - 338) < 2;
        const isDot = (e) => e.tagName === 'g' && /^#EDBCC2$/i.test(fill(e)) && Math.abs(K.bb(e).width - 11) < 1.5;
        const isBulb = (e) => e.tagName === 'g' && /^rotate\(/.test(e.getAttribute('transform') || '') && Math.abs(K.bb(e).width - 7) < 1.5 && Math.abs(K.bb(e).height - 11) < 1.5 && K.bb(e).y < 40;
        const parts = { paper: (e) => e.tagName === 'rect' && near(e, [0, 0, 1000, 600], 1) && !/pwa102/.test(fill(e)) && !/^url/.test(fill(e)) || (e.tagName === 'rect' && /^url\(#pwa\d+\)$/.test(fill(e)) && near(e, [0, 0, 1000, 600], 1)),
          wall: (e) => e.tagName === 'rect' && near(e, [0, 0, 1000, 346], 1), stripe: isWallStripe, dot: isDot,
          floor: (e) => e.tagName === 'path' && near(e, [-1, 343, 1002, 258], 2) && fill(e) !== 'none', planks: (e) => e.tagName === 'path' && fill(e) === 'none' && near(e, [0, 345, 1000, 275], 2),
          skirt: (e) => e.tagName === 'path' && (near(e, [1, 331, 999, 14], 2) || near(e, [-1, 329, 1002, 20], 2)),
          string: (e) => e.tagName === 'path' && near(e, [0, 18, 1000, 13], 2), bulb: isBulb, glow: (e) => (e.getAttribute('class') || '').includes('pa-wn-glow'),
          rug: (e) => (e.tagName === 'path' || e.tagName === 'ellipse') && K.bb(e).y >= 470 && K.bb(e).y <= 510 && K.bb(e).x >= 255 && K.bb(e).x <= 345 && K.bb(e).width >= 190 };
        const count = {};
        for (const e of kids) { if (e.tagName === 'defs') { keep.add(e); continue; } for (const [k, f] of Object.entries(parts)) if (f(e)) { keep.add(e); count[k] = (count[k] || 0) + 1; break; } }
        const want = { stripe: 18, dot: 45, bulb: 42, floor: 1, planks: 1, skirt: 2, string: 1, glow: 1, rug: 4, wall: 1 };
        for (const [k, n] of Object.entries(want)) if (count[k] !== n) throw new Error('the living room drawing changed: ' + k + ' ' + count[k] + ' (want ' + n + ') ' + JSON.stringify(count));
        for (const e of kids) if (!keep.has(e)) { e.style.display = 'none'; hid.push((e.getAttribute('aria-label') || e.tagName) + ' ' + B(e).join(',')); }
        // the room's things outside the drawing: the sofa, the plant, the bowl (the floor lamp stays: the room's evening light); the bed and the
        // room's decor (hoRoomG, hoFrontG)
        for (const e of document.querySelectorAll('#pack > .gr-prop')) { const k = e.getAttribute('data-prop'); if (k === 'lamp') continue; e.style.display = 'none'; hid.push(k); }
        for (const id of ['hoRoomG', 'hoFrontG', 'messG', 'snowmanG']) { const e = document.getElementById(id); if (e) { e.style.display = 'none'; hid.push(id); } }
        // the floor carried on below the drawing (world y 600 on): the floor's own fill and planks again, one floor's depth lower, twice
        const fl = kids.find(parts.floor), pl = kids.find(parts.planks), grain = kids.filter((e) => e.tagName === 'rect' && /^url\(#pwa\d+\)$/.test(fill(e)) && near(e, [0, 0, 1000, 600], 1));
        const at = scg.nextSibling;   // inserted in order, each before the same node: the fill, its planks, the next fill lower, ...
        for (let i = 1; i <= 2; i++) for (const src of [fl, pl]) { const c = src.cloneNode(true); c.setAttribute('transform', 'translate(0 ' + (255 * i) + ')'); c.setAttribute('data-ext', 'floor'); c.style.display = ''; scg.parentNode.insertBefore(c, at); }
        const gr = grain[grain.length - 1].cloneNode(true); gr.setAttribute('y', '600'); gr.setAttribute('height', '600'); gr.setAttribute('data-ext', 'grain'); gr.style.display = ''; scg.parentNode.insertBefore(gr, at);
        window.__hid = hid;
        return { hid: hid.length, count, names: hid.filter((n) => !/^(path|g|rect|circle|ellipse)\b/.test(n)) };
      }, [cams]);
      console.log('dress', JSON.stringify(r));
    } } },
    // the Reel's cues: wake (the game's own qtEnd at the stop beat, the run moved to its 25th minute first)
    cueJs: () => {
      const N = window.__N, f0 = N.frame, set0 = N.set;
      // the drawn box (frame px: 2 x the 540 x 960 page) of what an element visibly draws: every shape with a fill or a stroke (half the stroke
      // outside it, in screen px), opacity over 0.05 up the tree, letters by their glyph ink (canvas metrics, through the text's own transform)
      const CV = document.createElement('canvas').getContext('2d');
      window.__inkPx = (root) => { if (!root) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        const SH = 'path,ellipse,circle,rect,polygon,polyline,line,text,image,use';
        for (const e of (root.matches(SH) ? [root] : []).concat([...root.querySelectorAll(SH)])) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          if (e.closest('defs,clipPath,mask,symbol,pattern')) continue;
          const fill = cs.fill, stroke = cs.stroke, noFill = /^none$/.test(fill) || /rgba\(0, 0, 0, 0\)/.test(fill) || +cs.fillOpacity <= 0.05, noStroke = !stroke || /^none$/.test(stroke) || +cs.strokeOpacity <= 0.05 || parseFloat(cs.strokeWidth) === 0;
          if (noFill && noStroke && e.tagName !== 'image' && e.tagName !== 'use') continue;
          let o = 1, hid = false; for (let q = e; q && q.nodeType === 1; q = q.parentNode) { const qs = getComputedStyle(q); o *= +qs.opacity; if (qs.display === 'none') hid = true; } if (o < 0.05 || hid) continue;
          let r;
          if (e.tagName === 'text') { CV.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const mt = CV.measureText(e.textContent), x = parseFloat(e.getAttribute('x') || 0), y = parseFloat(e.getAttribute('y') || 0);
            const an = cs.textAnchor, w = mt.actualBoundingBoxLeft + mt.actualBoundingBoxRight, dx = an === 'middle' ? -mt.width / 2 : an === 'end' ? -mt.width : 0, M = e.getScreenCTM();
            const pts = [[x + dx - mt.actualBoundingBoxLeft, y - mt.actualBoundingBoxAscent], [x + dx + mt.actualBoundingBoxRight, y - mt.actualBoundingBoxAscent], [x + dx - mt.actualBoundingBoxLeft, y + mt.actualBoundingBoxDescent], [x + dx + mt.actualBoundingBoxRight, y + mt.actualBoundingBoxDescent]].map(([a, b]) => new DOMPoint(a, b).matrixTransform(M));
            r = { left: Math.min(...pts.map((p) => p.x)), right: Math.max(...pts.map((p) => p.x)), top: Math.min(...pts.map((p) => p.y)), bottom: Math.max(...pts.map((p) => p.y)) }; void w; }
          else r = e.getBoundingClientRect();
          if (!r.right && !r.bottom) continue; if (r.right - r.left === 0 && r.bottom - r.top === 0) continue;
          let sw = 0; if (!noStroke) { const M = e.getScreenCTM(); sw = parseFloat(cs.strokeWidth) / 2 * (M ? Math.hypot(M.a, M.b) : 1); }
          x0 = Math.min(x0, r.left - sw); y0 = Math.min(y0, r.top - sw); x1 = Math.max(x1, r.right + sw); y1 = Math.max(y1, r.bottom + sw); }
        return x0 < 1e8 ? [x0, y0, x1, y1].map((q) => Math.round(q * 20) / 10) : null; };
      // the frame record: dec_kit's (Noodle's box, pose, face) plus the running screen's parts (frame px) and the Zzz
      N.frame = function (vb) {
        const st = document.getElementById('stage');
        // during the run the game holds the dogs' crayon line boil (65_quiet.css); the frozen clock stepped every animation: put these back
        if (st.classList.contains('qt-on')) for (const a of document.getAnimations()) { const e = a.effect && a.effect.target; if (e && e.closest && e.closest('.pa-dog')) a.currentTime = 0; }
        const m = f0.call(this, vb);
        // Noodle's drawn box: the ink he shows on this frame (dec_kit's is the box of all three line-boil frames, the hidden ones too, and of the
        // sleep pose's "z" letters as font boxes); a letter's ink is its glyph's (canvas measureText), not its font box
        m.boxEl = m.box; m.box = window.__inkPx(document.querySelector('#dogArt'));
        const L = document.getElementById('qtLayer'), R = (e) => { if (!e) return null; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return null; const r = e.getBoundingClientRect(); return r.width ? [r.left * 2, r.top * 2, r.right * 2, r.bottom * 2].map((v) => Math.round(v * 10) / 10) : null; };
        const sv = (sel) => { const e = L && L.querySelector(sel); return e && e.querySelector('svg') ? R(e.querySelector('svg')) : R(e); };
        m.qt = L ? { mode: L.dataset.reel || '', card: R(L.querySelector('.qt-card')), ring: getComputedStyle(L.querySelector('.qt-card')).visibility === 'hidden' || L.classList.contains('dim') ? null : window.__inkPx(L.querySelector('.qt-ring svg')), dig: L.querySelector('.qt-dig').textContent, digBox: (() => { const d = L.querySelector('.qt-dig'), rg = document.createRange(); rg.selectNodeContents(d); const r = rg.getBoundingClientRect(); return getComputedStyle(L.querySelector('.qt-card')).visibility === 'hidden' ? null : [r.left * 2, r.top * 2, r.right * 2, r.bottom * 2].map(Math.round); })(),
          bub: (() => { const b = L.querySelector('.qt-bub'); return b && getComputedStyle(L.querySelector('.qt-bubs')).visibility !== 'hidden' ? { id: b.dataset.dream, box: R(b), ink: window.__inkPx(b), dream: window.__inkPx(b.querySelector('.qt-bubin')), op: +getComputedStyle(b).opacity, tf: getComputedStyle(b).transform } : null; })(),
          dim: L.classList.contains('dim'), veil: (() => { const v = L.querySelector('.qt-veil'); return v && !v.hidden ? +(v.style.opacity || 1) : 0; })(), fit: L.querySelector('.qt-dig').style.fontSize, held: window.__paw.qt.held() } : null;
        const z = document.querySelector('#zzz svg'); m.zzz = z && z.getBoundingClientRect().width ? window.__inkPx(z) : null;
        m.run = window.__paw.S.qt.run ? { len: window.__paw.S.qt.run.len, dr: window.__paw.S.qt.run.dr.slice() } : null; m.sleeping = !!window.__paw.S.sleeping;
        return m; };
      // the Zzz over Noodle's head (the game draws it over the dog's nap spot; Noodle is placed by the camera): its box set from the head
      window.__zzzAt = () => { const z = document.querySelector('#zzz svg'), c = N.cam && N.cams[N.cam]; if (!z || !c || !c.zz) return;
        const [x, y, s] = c.zz, w = window.__K.wpt(c, x, y);   // frame px at the camera's rest -> world
        z.setAttribute('x', w[0].toFixed(2)); z.setAttribute('y', w[1].toFixed(2)); z.setAttribute('width', (s / c.S).toFixed(2)); z.setAttribute('height', (s / c.S).toFixed(2));
        z.style.width = ''; z.style.height = ''; };
      N.set = function (o) { const P = window.__paw;
        if (o && o.wake && P.S.qt.run) { // the stop beat: the run's clock at its end; the game's own tick ends it (qtStep: no time left, qtEnd 'done')
          const r = P.S.qt.run; r.mk = 5; P.qt.now(r.id + r.len * 60000 + 10 - Date.now()); window.__qtEnd = P.qt.last(); window.__qtLeftRun = !!P.S.qt.run; P.rm.calm(N.id, 1e9); }
        set0.call(this, o); if (P.S.sleeping) window.__zzzAt(); };
    },
    // every frame, before the clock steps: the quiet-time screen of this frame
    frameJs: (tt) => {
      const tab = window.__QS; if (!tab) return;
      const st = tab.length > 2 ? tab[Math.min(tab.length - 1, Math.round(tt * 30))] : tab[tt > 10 ? 1 : 0], P = window.__paw, q = P.qt, S = P.S, L = document.getElementById('qtLayer');
      if (st.end || !S.qt.run || !L) return;
      const r = S.qt.run;
      // a new dream: the book to pick from and the marks handled set once, on its first frame (then the game's own tick keeps r.mk)
      if (st.bub !== window.__bubNow) { window.__bubNow = st.bub; if (st.book) { S.qt.dr = st.book.slice(); S.qt.nd = 2; S.qt.ndDay = P.rh.jst(); } r.mk = st.mk; }
      else if (!st.bub) r.mk = st.mk;
      q.now(r.id + st.el - Date.now());
      L.dataset.reel = st.mode;
      const want = (st.dim || 0) > 0; if (want !== L.classList.contains('dim')) q.dim(want);
      const v = L.querySelector('.qt-veil'); if (v) v.style.opacity = want ? String(Math.round(st.dim * 1000) / 1000) : '';
      window.__zzzAt();
    },
    endFacts: () => ({ ctx: window.__ctx, bond1: window.__paw.S.bond.pts, leftRun: window.__qtLeftRun, hidden: window.__hid.length, hiddenNamed: window.__hid.filter((n) => !/^(path|g|rect|circle|ellipse)\b/.test(n)), end: window.__qtEnd || null, coins: window.__paw.S.coins,
      qt: Object.assign({}, window.__paw.S.qt, { run: window.__paw.S.qt.run }), sleeping: window.__paw.S.sleeping }),
  });
}
