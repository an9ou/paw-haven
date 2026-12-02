// The shared kit of the three December 2026 Reels (owner, 30 Nov 2026: Wed 2 Dec "Don't give your dog gingerbread" bakery_reel/, Thu 3 Dec
// "POV: your dog's first snow day" snow_reel/, Fri 4 Dec "Rate Noodle's Christmas yard" yard_xmas_reel/; docs/marketing/BAKERY_REEL.md,
// SNOW_REEL.md, YARD_XMAS_REEL.md). It is tier_reel/capture_tier.js and build_tier.js made general: each Reel gives its places, cameras, beats,
// Noodle's cues and its cards, the kit does the rest.
//
// CAPTURE (game footage, from a fresh worktree of origin/main with the test harness, game/test_lib.js):
//   the game on the Reel's date (Japan date) with the winter flags by the date (prefs.wnTest, fest auto: Snow Days from 1 Dec, the Winter Lights
//   1 to 25 Dec), the Japan scenery on (prefs.jpTest, as players see it), the faces (prefs.exTest); svg.world is pinned to a 540 x 960 box and
//   shot at 2x (1080 x 1920); each camera is a close view of it (S px a world unit, x0 the frame's left edge in world x, OY the world's y 0 in
//   the frame). Noodle is the game's own leader dog (the dachshund) at a foreground size (rm.to's k = Q / (S x his size)), driven through the
//   game's own hooks: idle.pin (pose), rm.to / rm.set (place, facing), ex.show (the faces, PawArt expr). The game's own timers are stopped for a
//   take and the take runs on the FROZEN PAGE CLOCK (frozen_clock.js): freezeClock, stepClock(t0 + n x 1000/30) before every screenshot,
//   releaseClock. Frame n's time is n/30 + 0.0001 (the frame-index nudge). The camera drifts on a small circle (every frame moves).
// BUILD: lays the Reel's cards over the frames, runs every frame's checks (centreCheck, safeCheck, apartCheck at 28 px; Noodle, the cards and
//   every [data-apart] inside the safe zone x 60..850, y 270..1440; Noodle's drawn box and the cards 28 px clear of every prop of the place in
//   the frame), mixes Noodle's voice (Kokoro af_bella 1.1x), the game's own music (mods/pawaudio.js) 11 dB under him and the game's stingers,
//   encodes h264 + AAC, then checkFrames on every run between beat cuts. Ends on the standard end card (brand/kids/endcard.js) for 2.5 s.
const path = require('path'), fs = require('fs'), cp = require('child_process');
const FPS = 30, W = 1080, H = 1920, PEN = '#5B3D32', PAPER = '#FFF8EC', CREAM = '#FFFDF7', RED = '#D2473C';
const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// ---------------- the timeline (one plan both scripts use) ----------------
// keys: the beats in order; camOf: beat -> camera; extra: beat -> seconds added to its hold; sway: the camera's drift; cuesOf(B): Noodle's cues
function makePlan({ VOD, keys, camOf, extra = {}, CAMS, sway = { r: 3, period: 6 }, cuesOf, PAUSE = 0.15, endSecs = 2.5 }) {
  const beats = [], B = {}; let at = 0.1;
  for (const k of keys) { const hold = VOD[k] + 0.4 + (extra[k] || 0); beats.push({ k, at, hold, cam: camOf[k] }); B[k] = at; at += hold + PAUSE; }
  const LOOP = at - PAUSE + 0.2, T = LOOP + endSecs, NF = Math.round(T * FPS), NCAP = Math.min(NF, Math.ceil((LOOP + 0.5) * FPS));
  // the beat of a moment: the next beat takes over 0.06 s before its start (its card's first frame), the camera cuts on the same frame
  const beatAt = (t) => { let i = 0; for (let j = 0; j < beats.length; j++) if (t >= beats[j].at - 0.06) i = j; return beats[i]; };
  const camAt = (t) => { const b = beatAt(t), c = CAMS[b.cam], a = 2 * Math.PI * t / sway.period;
    return { name: b.cam, place: c.place, S: c.S, x0: c.x0 + sway.r * Math.cos(a) / c.S, y0: -c.OY / c.S + sway.r * Math.sin(a) / c.S, OY: c.OY }; };
  return { FPS, W, H, beats, B, LOOP, T, NF, NCAP, cues: cuesOf(B), camAt, beatAt, PAUSE, CAMS };
}

// ---------------- capture ----------------
const VIEW = '#view svg.world{position:fixed!important;left:0!important;top:0!important;width:540px!important;height:960px!important;max-width:none!important;max-height:none!important;'
  + 'z-index:2147483000!important;transform:none!important;translate:none!important;margin:0!important}[class$="-hl"],#bowlG,#messG,#zzz,#ballLayer{display:none!important}#toasts,#devBtn{display:none!important}'
  + '#view,#view *{overflow:visible!important}';
// page helpers (one function, run once a place): window.__K
const KIT_PAGE = () => {
  const NS = 'http://www.w3.org/2000/svg', s = () => document.querySelector('#view svg.world');
  const bb = (e) => { try { return e.getBBox(); } catch (x) { return { x: 0, y: 0, width: 0, height: 0 }; } };
  const K = window.__K = {
    NS, bb, s,
    rect(x, y, w, h, fill, before, tag) { const r = document.createElementNS(NS, 'rect'); r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', w); r.setAttribute('height', h); r.setAttribute('fill', fill); r.setAttribute('data-ext', tag || '1'); before.parentNode.insertBefore(r, before); return r; },
    g(html, tag, cam, before) { const e = document.createElementNS(NS, 'g'); e.setAttribute('data-ext', tag); if (cam) e.setAttribute('data-cam', cam); e.innerHTML = html; const at = before || document.getElementById('pack'); at.parentNode.insertBefore(e, at); return e; },
    wpt: (c, px, py) => [c.x0 + px / c.S, (py - c.OY) / c.S],
    // stop every game timer (none start again during the take: a face would end on the real clock, the idle tick would redraw the scene)
    stopTimers() { window.__kST = window.__kST || window.setTimeout; window.__kSI = window.__kSI || window.setInterval;
      const top = window.__kST(() => {}, 0); for (let i = 1; i <= top + 50; i++) { clearTimeout(i); clearInterval(i); } window.setTimeout = () => 0; window.setInterval = () => 0; },
    restoreTimers() { if (window.__kST) { window.setTimeout = window.__kST; window.setInterval = window.__kSI; } },
    // the sketch's washi-tape corners (O.tape: a <g transform="translate(..) rotate(..)"> 22 units high) are the page's, not the place's
    dropTapes() { const sc = s().querySelector('#sceneG > svg'); const tp = [...sc.children].filter((e) => e.tagName === 'g' && /^translate\([-\d. ]+\) rotate\(-?[\d.]+\)$/.test(e.getAttribute('transform') || '') && Math.abs(bb(e).height - 22) < 1.5); tp.forEach((e) => e.remove()); K.tapes = tp.length; return tp.length; },
    // the drawn box (world units) of what an element visibly draws
    ink(root) { const sv = s(), inv = sv.getScreenCTM().inverse(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const toW = (r) => { const a = new DOMPoint(r.left, r.top).matrixTransform(inv), z = new DOMPoint(r.right, r.bottom).matrixTransform(inv); return [a.x, a.y, z.x, z.y]; };
      const SH = 'path,ellipse,circle,rect,polygon,polyline,line,text,image,use'; for (const e of (root.matches(SH) ? [root] : []).concat([...root.querySelectorAll(SH)])) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const fill = e.getAttribute('fill') || cs.fill, stroke = e.getAttribute('stroke') || cs.stroke;
        const noFill = /^(none|transparent)$/.test(fill) || /rgba\(0, 0, 0, 0\)/.test(fill) || +cs.fillOpacity <= 0.05, noStroke = !stroke || /^none$/.test(stroke) || +cs.strokeOpacity <= 0.05 || +cs.strokeWidth === 0;
        if (noFill && noStroke) continue;
        // a stroke-only hatch inside a clip-path: its box is the unclipped one (wider than it draws); the shape it is clipped to is measured on its own
        if (noFill && (e.closest('[clip-path]') || cs.clipPath !== 'none')) continue;
        let o = 1, hid = false; for (let q = e; q && q !== sv; q = q.parentNode) { if (q.nodeType !== 1) break; o *= +getComputedStyle(q).opacity; if (q.getAttribute('opacity') != null && !q.style.opacity) o *= 1; if (q.style && (q.style.visibility === 'hidden' || q.style.display === 'none')) hid = true; } if (o < 0.05 || hid) continue;
        const r = e.getBoundingClientRect(); if (!r.width && !r.height) continue; const w = toW(r), sw = (parseFloat(e.getAttribute('stroke-width')) || 0) / 2;
        x0 = Math.min(x0, w[0] - sw); y0 = Math.min(y0, w[1] - sw); x1 = Math.max(x1, w[2] + sw); y1 = Math.max(y1, w[3] + sw); }
      return x0 < 1e8 ? [x0, y0, x1, y1].map((v) => Math.round(v * 10) / 10) : null; },
    // the props' drawn boxes: the floor props (#pack > .gr-prop), our foreground things ([data-fg]) and the Reel's own selectors (name: selector)
    props(extra, split) { const o = {};
      // a prop made of things spread over the floor (split: e.g. the woods' mushrooms) is measured thing by thing, not as one wide box
      document.querySelectorAll('#pack > .gr-prop').forEach((e, i) => { const k = e.getAttribute('data-prop') || ('prop' + i);
        if ((split || []).includes(k)) { let r = e; while (r.children.length === 1 || (r.children.length === 2 && r.firstElementChild.tagName === 'defs')) r = r.lastElementChild; let n = 0; [...r.children].forEach((c, j) => { const b = K.ink(c); if (b) { o[k + ':' + j] = b; n++; } }); o['__split_' + k] = [n, r.tagName, r.children.length]; if (n) return; }
        const b = K.ink(e); if (b) o[k] = b; });
      document.querySelectorAll('[data-fg]').forEach((e) => { if (e.style.display === 'none') return; const b = K.ink(e); if (b) o['fg:' + e.getAttribute('data-fg')] = b; });
      Object.assign(o, K.extra || {});   // the Reel's own boxes of the drawing's things (dress sets K.extra)
      for (const [k, sel] of Object.entries(extra || {})) document.querySelectorAll(sel).forEach((e, i) => { const b = K.ink(e); if (b) o[k + (i ? ':' + i : '')] = b; });
      return o; },
    // copy a foreground thing: an SVG string at (frame px of its top left at a camera's rest, px size), or a clone of an element of the scene
    fgSvg(svg, c, at, px, tag) { const [x, y] = K.wpt(c, at[0], at[1]), w = px[0] / c.S, h = px[1] / c.S;
      const e = K.g(svg.replace(/^<svg/, '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid meet"'), 'fg', c.k); e.setAttribute('data-fg', c.k + ':' + tag); return e; },
    fgClone(src, c, at, k, tag, before) { const b = bb(src), e = K.g('', 'fg', c.k, before), [x, y] = K.wpt(c, at[0], at[1]);
      e.appendChild(src.cloneNode(true)); if (tag) e.setAttribute('data-fg', c.k + ':' + tag);
      e.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + k + ') translate(' + (-b.x - b.width / 2) + ' ' + (-b.y - b.height) + ')'); return e; },
    show(cam) { document.querySelectorAll('[data-cam]').forEach((e) => { e.style.display = e.getAttribute('data-cam') === cam ? '' : 'none'; }); },
  };
};
// Noodle's control (window.__N): set({ cam, pose, face, expr }) and frame(viewBox) -> his drawn box (frame px), feet, pose, face
const NOODLE_PAGE = ([id, cams, Q, FEET]) => {
  const sz = window.__paw.rm.size(id).k;
  window.__N = { id, sz, cams, cam: null,
    set(o) { const P = window.__paw; if (o.cam) { const c = this.cams[o.cam]; this.cam = o.cam; window.__K.show(o.cam); P.rm.to(this.id, c.x0 + c.nx / c.S, ((c.feet || FEET) - c.OY) / c.S, { direct: true, secs: 0, k: (c.Q || Q) / (c.S * this.sz) }); }
      if (o.pose) P.idle.pin(o.pose); if (o.face) P.rm.set(this.id, { face: o.face }); if ('expr' in o) { if (o.expr) P.ex.show(this.id, o.expr, 1e8); else P.ex.clear(this.id); } },
    frame(vb) { const P = window.__paw, s = document.querySelector('#view svg.world'); s.setAttribute('viewBox', vb);
      const e = document.querySelector('#dogArt'), r = e.getBoundingClientRect(), pos = P.rm.pos(this.id), inf = P.rm.info(this.id), a = document.querySelector('#dogArt [class*="pa-pose-"]'), c = P.ex.cur(this.id);
      return { box: [r.left * 2, r.top * 2, r.right * 2, r.bottom * 2].map((v) => Math.round(v * 10) / 10), feet: [Math.round(pos.x * 10) / 10, Math.round(pos.y * 10) / 10], face: pos.face, walk: !!inf.walk,
        pose: a ? (/pa-pose-([a-z]+)/.exec(a.getAttribute('class')) || [])[1] : '', expr: c ? c.name : '', cam: this.cam, draws: document.querySelectorAll('#sceneG > svg').length + ':' + s.querySelectorAll('[data-ext]').length }; } };
};
const vbOf = (c) => `${c.x0.toFixed(4)} ${c.y0.toFixed(4)} ${(W / c.S).toFixed(4)} ${(H / c.S).toFixed(4)}`;

// cfg: { DEV, OUT, VO (null for ONLY=layout), date, weather, time, phone, prefs, patch, setup(t, ev), places: { key: { dress(ev, cams) } }, order: [place..],
//   CAMS, Q, FEET, plan(VOD), cueJs: page fn for the Reel's own cue keys, frameJs: page fn (t) run before each frame, propSel: { name: selector }, layoutPoses }
function capture(cfg) {
  const { run } = require(path.join(cfg.DEV, 'game', 'test_lib'));
  const { freezeClock, stepClock, releaseClock } = require('./frozen_clock.js');
  const OUT = cfg.OUT; for (const d of ['seq', 'items']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const LAYOUT = process.env.ONLY === 'layout';
  const VOJ = LAYOUT ? { dur: {} } : JSON.parse(fs.readFileSync(path.join(cfg.VO, 'vo.json'), 'utf8')), P = LAYOUT ? null : cfg.plan(VOJ.dur);
  run(cfg.name, async (t) => {
    const { ev } = t, p = () => t.p, facts = { date: cfg.date, Q: cfg.Q, FEET: cfg.FEET, CAM: cfg.CAMS, frames: [], props: {}, words: {}, place: {} };
    const closeAll = () => ev(() => { for (let i = 0; i < 5; i++) { const m = document.getElementById('modal'); if (!m || m.hidden) break; const x = m.querySelector('.panel .x'); if (x) x.click(); else break; } });
    const settle = async () => { await ev(() => { const S = window.__paw.S; S.newsSeen = '9.99'; S.wbPend = null; S.awayGiftISO = ''; S.backISO = ''; window.__paw.saveNow(); }); await p().waitForTimeout(900); await closeAll(); };
    await t.newGame({ map215: true, ground: true, prefs: Object.assign({ wnTest: true, jpTest: true, exTest: true }, cfg.prefs || {}), time: cfg.time || 'day', weather: cfg.weather, head: '~Dachshund', sex: 'boy' }, Object.assign({ coins: 5000, dog: { name: 'Noodle' } }, cfg.patch || {}));
    const cdp = await t.ctx.newCDPSession(p());
    // phone: the game's phone layout (as most of the Reel's viewers play it); else the desktop layout
    await cdp.send('Emulation.setDeviceMetricsOverride', cfg.phone ? { width: 540, height: 960, deviceScaleFactor: 2, mobile: false } : { width: 1280, height: 980, deviceScaleFactor: 2, mobile: false });
    await p().waitForTimeout(600); await t.calm(); await t.lu(); await settle();
    facts.layout = await ev(() => document.documentElement.dataset.layout);
    facts.layout = facts.layout || 'desktop'; if ((facts.layout === 'phone') !== !!cfg.phone) throw new Error('the layout is ' + facts.layout);
    facts.lang = await ev(() => document.documentElement.lang);
    facts.jst = await ev(() => window.__paw.rh.jst());
    if (facts.jst !== cfg.date) throw new Error('the game date is ' + facts.jst + ', not ' + cfg.date);
    if (cfg.setup) Object.assign(facts, (await cfg.setup(t, ev, OUT)) || {});
    const id = await ev(() => window.__paw.S.dog.id);
    await p().addStyleTag({ content: VIEW + (cfg.css || '') });
    const shot = async (file) => { const s = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 540, height: 960, scale: 1 } }); fs.writeFileSync(file, Buffer.from(s.data, 'base64')); };
    const enter = async (place) => {
      await ev(() => window.__K && window.__K.restoreTimers());
      await t.home(place); await p().waitForTimeout(1500); await closeAll();
      if (cfg.beforeDress) await cfg.beforeDress(t, ev, place);
      const info = await ev(() => ({ place: window.__paw.S.place, name: window.__paw.placeName(window.__paw.S.place), vb: document.querySelector('#view svg.world').getAttribute('viewBox'),
        scene: (document.querySelector('#sceneG > svg') || { getAttribute: () => '' }).getAttribute('aria-label'),
        labels: [...document.querySelectorAll('#view svg.world [aria-label]')].map((e) => e.getAttribute('aria-label')) }));
      console.log('place', JSON.stringify(info).slice(0, 600));
      if (info.place !== place) throw new Error('not at ' + place + ': ' + JSON.stringify(info));
      facts.place[place] = info;
      facts.words[place] = await ev(() => { const s = document.querySelector('#view svg.world'); return [...new Set([...s.querySelectorAll('text')].map((e) => e.textContent.trim()).concat([...s.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label'))).filter(Boolean))]; });
      const cams = Object.entries(cfg.CAMS).filter(([, c]) => c.place === place).map(([k, c]) => Object.assign({ k }, c));
      await ev(KIT_PAGE);
      await ev(() => { window.__K.stopTimers(); const s = window.__K.s(); s.setAttribute('preserveAspectRatio', 'xMinYMin meet'); });
      facts.tapes = Object.assign(facts.tapes || {}, { [place]: await ev(() => window.__K.dropTapes()) });
      await cfg.places[place].dress(ev, cams);
      await ev(NOODLE_PAGE, [id, Object.fromEntries(cams.map((c) => [c.k, c])), cfg.Q, cfg.FEET]);
      if (cfg.cueJs) await ev(cfg.cueJs);
      for (const c of cams) { await ev((k) => window.__K.show(k), c.k); facts.props[c.k] = await ev(([sel, sp]) => window.__K.props(sel, sp), [cfg.propSel || {}, cfg.split || []]); }
      console.log('props', JSON.stringify(facts.props).slice(0, 1200));
      return cams;
    };
    if (LAYOUT) {   // one still per camera and pose, to place things
      for (const place of cfg.order) { const cams = await enter(place);
        for (const c of cams) for (const [pose, expr] of cfg.layoutPoses || [['idle', null]]) {
          await ev((o) => { window.__N.set(o); if (window.__cue) window.__cue(o); }, Object.assign({ cam: c.k, pose, face: c.face, expr }, cfg.layoutSet ? cfg.layoutSet(c.k) : {})); await p().waitForTimeout(250);
          if (cfg.frameJs) await ev(cfg.frameJs, cfg.layoutT ? cfg.layoutT(c.k) : 99);
          const m = await ev((vb) => window.__N.frame(vb), vbOf({ x0: c.x0, y0: -c.OY / c.S, S: c.S }));
          console.log('layout', c.k, pose, expr, JSON.stringify(m.box), 'w', Math.round(m.box[2] - m.box[0]), 'h', Math.round(m.box[3] - m.box[1]), 'feet', m.feet);
          if (pose === (cfg.layoutPoses || [['idle']])[0][0] && !expr) await shot(path.join(OUT, 'layout_' + c.k + '.png')); } }
      fs.writeFileSync(path.join(OUT, 'layout_props.json'), JSON.stringify(facts.props)); return; }
    // ---- the takes, one a place ----
    const cues = P.cues.slice().sort((a, b) => a.t - b.t);
    const from = +(process.env.FROM || 0), to = +(process.env.TO || P.NCAP - 1), t00 = Date.now();
    let n = 0, ci = 0;
    for (const place of cfg.order) {
      await enter(place);
      const camsHere = Object.keys(cfg.CAMS).filter((k) => cfg.CAMS[k].place === place);
      while (ci < cues.length && cues[ci].t <= n / FPS + 1e-4) ci++;
      const st = {}; for (const c of cues.slice(0, ci).reverse()) for (const k of Object.keys(c)) if (k !== 't' && !(k in st)) st[k] = c[k];
      if (!camsHere.includes(st.cam)) st.cam = camsHere[0];
      await ev((c) => { window.__N.set(c); if (window.__cue) window.__cue(c); }, st); await p().waitForTimeout(400);
      const tf = await freezeClock(p()), n0 = n;
      for (; n <= to; n++) {
        const tt = n / FPS + 1e-4, cam = P.camAt(tt);
        if (!camsHere.includes(cam.name)) break;
        while (ci < cues.length && cues[ci].t <= tt) { await ev((c) => { window.__N.set(c); if (window.__cue) window.__cue(c); }, cues[ci]); ci++; }
        if (cfg.frameJs) await ev(cfg.frameJs, tt);
        await stepClock(p(), tf + ((n - n0) * 1000) / FPS);
        const m = await ev((vb) => window.__N.frame(vb), vbOf(cam));
        m.x0 = cam.x0; m.y0 = cam.y0; m.S = cam.S; m.n = n; facts.frames.push(m);
        if (m.cam !== cam.name) throw new Error('Noodle is set for ' + m.cam + ' on a frame of ' + cam.name + ' (frame ' + n + ')');
        if (n >= from) await shot(path.join(OUT, 'seq', 'f' + String(n).padStart(5, '0') + '.png'));
        if (n % 100 === 0) console.log('frame', n, '/', to, JSON.stringify(m), ((Date.now() - t00) / 1000).toFixed(0) + ' s');
      }
      await releaseClock(p());
      facts.draws = (facts.draws || []).concat([[place, n0, n - 1, new Set(facts.frames.slice(n0).map((f) => f.draws)).size]]);
    }
    if (cfg.endFacts) facts.end = await ev(cfg.endFacts);
    facts.clock = 'frozen page clock, ' + (1000 / FPS).toFixed(4) + ' ms a frame'; facts.n = to + 1; facts.vo = VOJ.dur;
    if (!process.env.FROM) fs.writeFileSync(path.join(OUT, 'facts.json'), JSON.stringify(facts));
    console.log('wrote', to + 1 - from, 'frames', JSON.stringify(facts.draws));
  }, { date: cfg.date, timeout: 3000000, season: null, fest: null, weather: cfg.weather });
}

// ---------------- build ----------------
// the page: the frame behind, the Reel's overlay (window.overlay(t, beat, lt, i, N) -> svg string), the end card; every frame's checks
const PAGE_HELPERS = `
const $=(i)=>document.getElementById(i);
const f2=(x)=>(+x).toFixed(2), cl=(x)=>Math.max(0,Math.min(1,x)), sm=(x)=>{x=cl(x);return x*x*(3-2*x);};
const back=(x)=>{ x=cl(x); const c=1.9; return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2); };
const F='Caveat', PEN='${PEN}', CREAM='${CREAM}', RED='${RED}', PAPER='${PAPER}';
function fitS(s,max,w){ let z=max; while(z>20){ const k=inkOf(s,z,F); if(k.L+k.R<=w) return z; z-=2; } return z; }
// text centred in its own (unseen) box
function tbox(x, y, w, h, L){ return '<g data-box><rect x="'+f2(x)+'" y="'+f2(y)+'" width="'+f2(w)+'" height="'+f2(h)+'" fill="none"/>'+centred(L, x+w/2, y+h/2, F).svg+'</g>'; }
// a pop-in scale about (cx, cy): u seconds since it began (a little bounce, settled by 0.5 s)
function popK(u){ return u<0?0:u>=0.6?1:1-Math.exp(-u*9)*Math.cos(u*17); }
function popG(inner, cx, cy, u, op){ if(u<0) return ''; const k=popK(u); return '<g opacity="'+f2((op==null?1:op)*sm(u/0.08+0.3))+'"><g transform="translate('+f2(cx)+' '+f2(cy)+') scale('+k.toFixed(4)+') translate('+f2(-cx)+' '+f2(-cy)+')">'+inner+'</g></g>'; }
// a cream card with lines; arrow: a red crayon arrow down (to the comments) at its right
function linesCard(box, op, L, arrow, tag){ const [x0,y0,x1,y1]=box, w=x1-x0;
  let m='<rect data-apart="'+(tag||'card')+'" x="'+x0+'" y="'+y0+'" width="'+w+'" height="'+(y1-y0)+'" rx="34" fill="'+CREAM+'" stroke="'+PEN+'" stroke-width="7"/>';
  const tw=arrow?w-130:w; m+=tbox(x0+20, y0+18, tw-40, y1-y0-36, L);
  if(arrow){ const ax=x1-78, ay0=y0+Math.min(60,(y1-y0)*0.22), ay1=y1-Math.min(60,(y1-y0)*0.22); m+='<path d="M'+ax+' '+ay0+'C'+(ax+14)+' '+(ay0+50)+' '+(ax-12)+' '+(ay1-60)+' '+ax+' '+ay1+'M'+(ax-30)+' '+(ay1-34)+'L'+ax+' '+ay1+'L'+(ax+28)+' '+(ay1-36)+'" fill="none" stroke="'+RED+'" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>'; }
  return '<g opacity="'+f2(op)+'">'+m+'</g>'; }
`;
// cfg: { name, WORK, VO, CAPS, ROOT, ART_ROOT, VOJSON (the Reel's lines), P (plan), CAMS, MX, KEEP: { place: { name: world box } }, propsOf(cam, FACTS),
//   blockAt(t, beatKey, n) -> [frame rects the props keep clear of], pageJs (defines window.overlay), defs, allText, music: ctx, stingers(P) -> [{at, name}],
//   ticks(P) -> [times], mp4, floorY (Noodle's feet world y minimum), events(P) -> [[frame, label]], playLine }
function build(cfg) {
  const { chromium } = require('playwright');
  const { CENTRE_JS, SAFE_JS } = require('./centre_text.js');
  const { ENDCARD_JS, handles } = require('../../kids/endcard.js');
  const { checkFrames } = require('./frozen_clock.js');
  const WORK = cfg.WORK, VO = cfg.VO, CAPS = cfg.CAPS, P = cfg.P, { beats: BEATS, B, LOOP, T, NF, NCAP } = P;
  for (const d of ['f', 'stills']) fs.mkdirSync(path.join(WORK, d), { recursive: true });
  const VOJ = JSON.parse(fs.readFileSync(path.join(VO, 'vo.json'), 'utf8')), VOD = VOJ.dur;
  for (const k of Object.keys(cfg.VOJSON)) if (VOJ.text[k] !== cfg.VOJSON[k]) throw new Error('the vo dir is not made from this Reel\'s lines: ' + k);
  const need = (ok, what) => { if (!ok) throw new Error('the capture: ' + what); };
  const FACTS = JSON.parse(fs.readFileSync(path.join(CAPS, 'facts.json'), 'utf8')), FR = FACTS.frames;
  need(/frozen page clock/.test(FACTS.clock) && FACTS.n === NCAP && FR.length === NCAP && FR.every((f, i) => f.n === i), 'not this timeline (' + FACTS.n + ' frames, want ' + NCAP + '): capture again');
  for (const k of Object.keys(VOD)) need(FACTS.vo[k] === VOD[k], 'timed to another voice take: ' + k);
  need(JSON.stringify(FACTS.CAM) === JSON.stringify(cfg.CAMS), 'made with other cameras');
  need(FACTS.lang === 'en', 'the game is in ' + FACTS.lang);
  for (const [pl, a, z, nd] of FACTS.draws) need(nd === 1 || (cfg.redrawOk && cfg.redrawOk(pl, nd)), 'the game drew ' + pl + ' again during its take (frames ' + a + '..' + z + ', ' + nd + ' draws)');
  if (T < 20 || T > 30) throw new Error('the Reel is ' + T.toFixed(2) + ' s, not 20..30');
  // house words (docs/marketing/README.md): no em dash, no "breed" as a verb, no "sell" for dogs, no itch.io; doodledoggo.app the only website
  const words = cfg.allText + ' ' + JSON.stringify(cfg.VOJSON);
  if (/—|\bbreed(s|ing)?\b|\bsell|itch\.?io|\bitch\b|nintendo|pok[eé]mon|animal crossing/i.test(words)) throw new Error('a word the house rules ban: ' + words);
  if (/https?:|www\.|\.com\b/i.test(words)) throw new Error('a link that is not doodledoggo.app');
  const MX = cfg.MX || [60, 850, 270, 1440];
  const gapPx = (a, b) => Math.max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3]);
  const fbox = (f, q) => [(q[0] - f.x0) * f.S, (q[1] - f.y0) * f.S, (q[2] - f.x0) * f.S, (q[3] - f.y0) * f.S];
  const inFrame = (b) => b[2] > 0 && b[0] < W && b[3] > 0 && b[1] < H;
  const propsOf = (cam, n) => Object.assign({}, (cfg.KEEP || {})[cfg.CAMS[cam].place] || {}, FACTS.props[cam] || {}, cfg.propsAt ? cfg.propsAt(cam, n, FACTS) : {});
  function sceneCheck(n) { const f = FR[Math.min(n, NCAP - 1)], [l, t, r, b] = f.box, tt = n / FPS + 1e-4, props = propsOf(f.cam, n), bk = P.beatAt(tt).k;
    if (f.cam !== P.camAt(tt).name) return 'the frame is not from the camera of its beat';
    if (l < MX[0] || r > MX[1] || t < MX[2] || b > MX[3]) return 'Noodle outside x ' + MX[0] + '..' + MX[1] + ', y ' + MX[2] + '..' + MX[3] + ': ' + f.box + ' ' + f.pose + ' ' + f.expr;
    if (cfg.floorY != null && f.feet[1] < cfg.floorY) return 'Noodle is not on the floor in front: ' + f.feet;
    const blocks = cfg.blockAt(tt, bk, n);
    for (const [k, q] of Object.entries(props)) { const pb = fbox(f, q); if (!inFrame(pb)) continue;
      const g = gapPx(f.box, pb); if (g < 28) return 'Noodle too close to ' + k + ' (' + Math.round(g) + ' px) ' + f.pose + ' ' + f.expr;
      for (const bl of blocks) { const g2 = gapPx(bl, pb); if (g2 < 28) return 'a card too close to ' + k + ' (' + Math.round(g2) + ' px) ' + JSON.stringify(bl); } }
    return ''; }
  const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
  const LOGO_INNER = inner(fs.readFileSync(path.join(cfg.ROOT, 'brand', 'doodle-doggo-logo.svg'), 'utf8')).replace(/<rect width="900" height="280" fill="#FFF8EC"\/>/, '');
  const PLAY = cfg.playLine || 'Play free!';
  const html = `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Andika:wght@700&family=Caveat:wght@700&display=swap" rel="stylesheet">
<style>html,body{margin:0;background:#fff}svg{display:block}</style>
<svg id="st" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${cfg.defs || ''}</defs>
<image id="bg" x="0" y="0" width="${W}" height="${H}"/><g id="ov"></g><g id="ec"></g></svg>
<script>
${CENTRE_JS}
${SAFE_JS}
${ENDCARD_JS}
${PAGE_HELPERS}
const BEATS=${JSON.stringify(BEATS)}, LOOP=${LOOP}, LOGO_INNER=${JSON.stringify(LOGO_INNER)}, HANDLES=${JSON.stringify(handles())}, PLAY=${JSON.stringify(PLAY)}, MX=${JSON.stringify(MX)};
${cfg.pageJs}
window.frame=function(t, N){
  const end=t>=LOOP, fade=end?1-sm((t-LOOP)/0.22):1;
  let i=0; for(let j=0;j<BEATS.length;j++) if(t>=BEATS[j].at-0.06) i=j;
  const b=BEATS[i], lt=t-b.at;
  let ov='';
  if(fade>0){ ov=window.overlay(t, b, lt, i, fade, N);
    ov+='<rect data-apart="Noodle" x="'+N.box[0]+'" y="'+N.box[1]+'" width="'+f2(N.box[2]-N.box[0])+'" height="'+f2(N.box[3]-N.box[1])+'" fill="none"/>'; }
  // the end card (brand/kids/endcard.js) 70 px lower, with "Play free!" over the logo (as the tier and winter list Reels)
  let ec=''; if(end){ ec='<g opacity="'+f2(sm((t-LOOP-0.12)/0.3))+'"><rect width="${W}" height="${H}" fill="${PAPER}"/><g transform="translate(0 70)">'+endCard('tall',HANDLES,LOGO_INNER)+'</g>'
    +centred([{s:PLAY,size:76,fill:RED}],475,412,F).svg+'</g>'; }
  $('ov').innerHTML=ov; $('ec').innerHTML=ec;
  const bad=centreCheck($('st')); if(bad.length) return 'not centred: '+bad.join('; ');
  const outS=safeCheck($('st')); if(outS.length) return 'outside SAFE: '+outS.join('; ');
  const near=apartCheck($('st'),28); if(near.length) return 'too close: '+near.join('; ');
  if(window.extraCheck){ const x=window.extraCheck($('st')); if(x) return x; }   // a Reel's own check (optional; the gingerbread v2: no text touching text)
  for(const e of $('ov').querySelectorAll('[data-apart],[data-key]')){ const r=e.getBoundingClientRect(); if(!r.width) continue; let o=1; for(let p=e;p&&p.id!=='ov';p=p.parentNode) if(p.getAttribute('opacity')!=null) o*=+p.getAttribute('opacity'); if(o<=0.05) continue;
    if(r.right>MX[1]+4||r.left<MX[0]-4||r.top<MX[2]-4||r.bottom>MX[3]+4) return 'outside x '+MX[0]+'..'+MX[1]+', y '+MX[2]+'..'+MX[3]+': '+(e.getAttribute('data-apart')||e.getAttribute('data-key'))+' '+[r.left,r.top,r.right,r.bottom].map(Math.round); }
  if(end){ const lg=$('ec').querySelector('.endcard svg').getBoundingClientRect(), tx=[...$('ec').querySelectorAll(':scope>g>text')].find((e)=>e.textContent===PLAY);
    const r=tx.getBoundingClientRect(); if(lg.top-r.bottom<20) return 'end card: "'+PLAY+'" too close to the logo ('+Math.round(lg.top-r.bottom)+' px)'; }
  return ''; };
window.bg=async function(src){ const im=$('bg'); if(im.getAttribute('href')===src) return; const pre=new Image(); pre.src=src; await pre.decode(); im.setAttribute('href',src); await new Promise((r)=>requestAnimationFrame(()=>requestAnimationFrame(r))); };
</script>`;
  return (async () => {
    const exe = ['/opt/pw-browsers/chromium', '/opt/pw-browsers/chromium-1243/chrome-linux/chrome'].find((f) => fs.existsSync(f));
    const b = await chromium.launch({ executablePath: exe, args: ['--allow-file-access-from-files'] });
    const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.error('page error:', e.message));
    const pageFile = path.join(WORK, `page_${process.pid}.html`); fs.writeFileSync(pageFile, html);
    await p.goto('file://' + pageFile); await p.waitForLoadState('networkidle');
    const ht = Object.values(handles()).join('') + 'doodledoggo.app', latin = (cfg.allText + ' ' + PLAY + ' 0123456789').replace(/[^\x20-\x7e]/g, '');
    await p.evaluate(([txt, ht]) => Promise.all([document.fonts.load('700 40px Caveat', txt + ht), document.fonts.load('700 40px Andika', ht)]), [latin, ht]);
    if (!(await p.evaluate(([txt, ht]) => document.fonts.check('700 40px Caveat', txt) && document.fonts.check('700 40px Andika', ht), [latin, ht]))) throw new Error('Caveat or Andika did not load');
    await p.evaluate(() => document.fonts.ready); fs.unlinkSync(pageFile);
    console.log('T =', T.toFixed(2), 's (', LOOP.toFixed(2), 's before the end card ),', NF, 'frames,', NCAP, 'of the take; beats at', BEATS.map((v) => v.k + ' ' + v.at.toFixed(2) + ' (' + v.hold.toFixed(2) + ') ' + v.cam).join(', '));
    const seq = (n) => 'file://' + path.join(CAPS, 'seq', 'f' + String(Math.min(n, NCAP - 1)).padStart(5, '0') + '.png');
    const one = async (fi, shot, file) => { const t = fi / FPS + 1e-4, N = FR[Math.min(fi, NCAP - 1)];   // +1e-4: the frame-index nudge
      let err = t < LOOP + 0.22 ? sceneCheck(fi) : '';
      if (shot) await p.evaluate((s) => window.bg(s), seq(fi));
      err = err || (await p.evaluate(([t, N]) => window.frame(t, N), [t, { box: N.box, n: fi }]));
      if (err) { if (process.env.LOOSE) console.log('CHECK', t.toFixed(2), err.slice(0, 300)); else throw new Error(err + ' at ' + t.toFixed(2) + ' (frame ' + fi + ')'); }
      if (shot) await p.screenshot({ path: file }); };
    if (process.env.ONLY === 'stills') {
      const ts = process.env.TS ? process.env.TS.split(',').map(Number) : [0, ...BEATS.flatMap((x) => [x.at + 0.3, x.at + x.hold * 0.8]), LOOP + 1.2];
      for (const [j, t] of ts.entries()) await one(Math.round(t * FPS), true, path.join(WORK, 'stills', `s${String(j).padStart(2, '0')}_${t.toFixed(2)}.png`));
      console.log(ts.length, 'stills'); await b.close(); return; }
    if (process.env.CHECK) { for (let fi = 0; fi < NF; fi++) await one(fi, false); console.log('all', NF, 'frames pass the checks'); await b.close(); return; }
    const t0 = Date.now();
    let fr = [...Array(NF).keys()];
    if (process.env.FRAMES) { const [a, z] = process.env.FRAMES.split('-').map(Number); fr = fr.filter((f) => f >= a && f <= z); }
    const FD = path.join(WORK, 'f');
    for (const fi of fr) { await one(fi, true, path.join(FD, `f${String(fi).padStart(5, '0')}.png`)); if (fi % 100 === 0) console.log('frame', fi, '/', NF, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
    await b.close();
    for (let fi = NF; fs.existsSync(path.join(FD, `f${String(fi).padStart(5, '0')}.png`)); fi++) fs.unlinkSync(path.join(FD, `f${String(fi).padStart(5, '0')}.png`));
    // ---- sound: the game's music, its stingers, Noodle on top (kept from the last full render when FRAMES is set) ----
    const mixWav = path.join(WORK, 'mix.wav');
    // AUDIO_FROM=<an earlier cut of this Reel>: its sound is used as it is (copied, not mixed again), for a picture-only re-render
    const audioFrom = process.env.AUDIO_FROM ? path.join(WORK, 'audio_from.mp4') : null;
    if (audioFrom) fs.copyFileSync(path.resolve(process.env.AUDIO_FROM), audioFrom);
    if (!audioFrom && (!process.env.FRAMES || !fs.existsSync(mixWav))) {
      const st = cfg.stingers(P).map((s) => Object.assign({}, s, { at: Math.max(0.02, s.at) }));
      const ab = await chromium.launch({ executablePath: exe, args: ['--autoplay-policy=no-user-gesture-required'] });
      const ap = await ab.newPage(); await ap.goto('about:blank'); await ap.addScriptTag({ path: path.join(cfg.ART_ROOT, 'mods', 'pawaudio.js') });
      const r = await ap.evaluate(async ([s, st, ctx]) => { const o = await window.PawAudio._render({ seconds: s, wav: true, vols: { master: 0.9, music: 0.8, ambience: 0 },
        segments: [{ at: 0, ctx }], stingers: st }); return { wav: o.wav }; }, [T + 0.5, st, cfg.music]);
      fs.writeFileSync(path.join(WORK, 'music.wav'), Buffer.from(r.wav, 'base64')); await ab.close(); console.log('music:', JSON.stringify(cfg.music), 'stingers', JSON.stringify(st));
      const ff = (args) => cp.execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args]);
      ff(['-f', 'lavfi', '-i', "aevalsrc='0.35*sin(2*PI*(900+500*t)*t)*exp(-t*45)':s=44100:d=0.12", path.join(WORK, 'tick.wav')]);
      const EV = cfg.ticks(P).map((a) => ['tick', a]).concat([['tick', LOOP + 0.15]]);
      const fx = path.join(WORK, 'fx.wav');
      ff([...EV.flatMap(([n]) => ['-i', path.join(WORK, n + '.wav')]), '-filter_complex', EV.map(([, a], i) => { const d = Math.round(a * 1000); return `[${i}:a]aformat=channel_layouts=mono,adelay=${d}|${d}[e${i}]`; }).join(';') + ';'
        + EV.map((_, i) => `[e${i}]`).join('') + `amix=inputs=${EV.length}:normalize=0,apad=whole_dur=${T.toFixed(2)},atrim=0:${T.toFixed(2)}[a]`, '-map', '[a]', '-ar', '44100', '-ac', '1', fx]);
      const voWav = path.join(WORK, 'voice.wav'), VOAT = (cfg.voAt ? cfg.voAt(P) : BEATS.map((v) => ({ k: v.k, at: v.at })));
      ff([...VOAT.flatMap((v) => ['-i', path.join(VO, v.k + '.wav')]), '-filter_complex', VOAT.map((v, i) => { const d = Math.round(v.at * 1000); return `[${i}:a]aresample=44100,aformat=channel_layouts=mono,adelay=${d}|${d}[v${i}]`; }).join(';') + ';'
        + VOAT.map((_, i) => `[v${i}]`).join('') + `amix=inputs=${VOAT.length}:normalize=0,apad=whole_dur=${T.toFixed(2)},atrim=0:${T.toFixed(2)}[a]`, '-map', '[a]', '-ac', '1', voWav]);
      const lufs = (f, pre = '') => { const r = cp.spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', pre + 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; return +JSON.parse(r.slice(r.lastIndexOf('{'))).input_i; };
      const vI = lufs(voWav), mI = lufs(path.join(WORK, 'music.wav'), `atrim=0:${T.toFixed(2)},`);
      const vG = -16 - vI, mG = -16 - 11 - mI; console.log('voice', vI.toFixed(1), 'LUFS, music', mI.toFixed(1), 'LUFS: gains', vG.toFixed(1), mG.toFixed(1), 'dB (music 11 dB under the voice)');
      const pre = path.join(WORK, 'premix.wav');
      ff(['-i', voWav, '-i', path.join(WORK, 'music.wav'), '-i', fx, '-filter_complex',
        `[0:a]aresample=44100,volume=${vG.toFixed(2)}dB,aformat=channel_layouts=stereo[v];[1:a]atrim=0:${T.toFixed(2)},afade=t=in:d=0.05,volume=${mG.toFixed(2)}dB,afade=t=out:st=${LOOP.toFixed(2)}:d=${(T - LOOP).toFixed(2)}[m];[2:a]volume=-12dB,aformat=channel_layouts=stereo[k];[m][k][v]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.5:level=false[a]`,
        '-map', '[a]', '-ar', '44100', pre]);
      const r2 = cp.spawnSync('ffmpeg', ['-hide_banner', '-i', pre, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, ln = JSON.parse(r2.slice(r2.lastIndexOf('{')));
      ff(['-i', pre, '-af', `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${ln.input_i}:measured_TP=${ln.input_tp}:measured_LRA=${ln.input_lra}:measured_thresh=${ln.input_thresh}:offset=${ln.target_offset}:linear=true,aresample=44100`, mixWav]);
    }
    const mp4 = cfg.mp4;
    cp.execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(FD, 'f%05d.png'), '-i', audioFrom || mixWav, '-map', '0:v', '-map', '1:a',
      '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', process.env.CRF || '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), ...(audioFrom ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', '192k']),
      '-movflags', '+faststart', '-t', T.toFixed(3), mp4], { stdio: 'inherit' });
    const d = +cp.execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString();
    console.log('wrote', mp4, d.toFixed(2) + ' s', (fs.statSync(mp4).size / 1e6).toFixed(1) + ' MB');
    // ---- frame by frame (frozen_clock.js checkFrames): every run between two beat cuts, from 3 frames after its first frame to 2 before the next ----
    const fN = (t) => Math.round(t * FPS + 1e-4), events = cfg.events ? cfg.events(P) : [];
    BEATS.slice(1).forEach((b) => events.push([fN(b.at - 0.06), 'cut, card']));
    for (const c of P.cues) events.push([fN(c.t), 'cue ' + Object.keys(c).filter((k) => k !== 't').map((k) => k + ' ' + (typeof c[k] === 'object' ? JSON.stringify(c[k]) : c[k])).join(' ')]);
    let bad = 0; const report = [];
    for (let i = 0; i < BEATS.length; i++) { const a = fN(BEATS[i].at - 0.06) + 3, z = (i + 1 < BEATS.length ? fN(BEATS[i + 1].at - 0.06) : fN(LOOP)) - 2;
      const c = checkFrames(mp4, a, z); bad += c.doubled.length;
      const lab = c.jumps.map((j) => { const e = events.filter(([f]) => j >= f && j <= f + 12).map(([, s]) => s); return j + (e.length ? ' (' + e.join(', ') + ')' : ' (pose step)'); });
      const lo = Math.min(...c.diffs.map((x) => x[1]));
      report.push([BEATS[i].k, a + '..' + z, c.median, lo, c.doubled, lab]);
      console.log('checkFrames', BEATS[i].k, BEATS[i].cam, a + '..' + z, 'median', c.median, 'smallest', lo, 'doubled', JSON.stringify(c.doubled), 'jumps', JSON.stringify(lab)); }
    fs.writeFileSync(path.join(WORK, 'checkframes.json'), JSON.stringify(report));
    console.log('runs:', bad ? bad + ' doubled frames to look at' : 'no doubled frames');
  })().catch((e) => { console.error(e); process.exit(1); });
}
// a 10-still contact sheet of a finished MP4 (python3 + opencv), for looking at 1x
function contactSheet(mp4, out, n = 10) {
  const py = `import cv2,numpy as np,sys
c=cv2.VideoCapture(sys.argv[1]);N=int(c.get(cv2.CAP_PROP_FRAME_COUNT));n=int(sys.argv[3]);ims=[]
for i in range(n):
  f=int((N-1)*(i+0.5)/n);c.set(cv2.CAP_PROP_POS_FRAMES,f);ok,im=c.read();im=cv2.resize(im,(324,576));cv2.putText(im,'%.2fs'%(f/30),(8,24),0,0.7,(0,0,255),2);ims.append(im)
rows=[np.hstack(ims[i:i+5]) for i in range(0,n,5)];cv2.imwrite(sys.argv[2],np.vstack(rows),[cv2.IMWRITE_JPEG_QUALITY,85])`;
  cp.execFileSync('python3', ['-c', py, mp4, out, String(n)]);
}
module.exports = { FPS, W, H, PEN, PAPER, CREAM, RED, sm, makePlan, capture, build, vbOf, contactSheet };
