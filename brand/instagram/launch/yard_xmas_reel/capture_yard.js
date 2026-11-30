// "Your dog's yard vs Noodle's Christmas yard. Don't lie: 1 to 10?" (Fri 4 Dec 2026; docs/marketing/YARD_XMAS_REEL.md): the game footage.
// Noodle's Home Yard on Wed 2 Dec 2026 (Japan date) in SNOW weather (the Snow Days: Pip's two snowdrifts and the snow heap; the Winter Lights
// on the fence), by day, desktop layout, the whole yard. From a fresh worktree of origin/main with the test harness, through ../dec_kit.js.
// The things are BOUGHT the way the Winter Market's buy does it (49_market.js fmBuy: a decoration goes out at the game's own free spot,
// S.decor[n] = { got, out: true, at: hoFreeSpot(n) }; a home goes in S.inv.houses and "Move in" sets S.house), one after another in the Reel's
// order; then each is moved the way a player arranges the yard (the game's own move, __paw.ho.move -> hoClamp), so all sit inside the Reel's
// safe zone, clear of each other. Noodle wears the Very Ugly Sweater (warm wear from Baker Bea's Winter Stall), so in the snow he is warm, not shivering.
// The take: frame 1 is the finished yard (the hook); at the kennel beat the yard goes back to how it started (the Cardboard Box, nothing out)
// and each thing pops in on its beat (a little bounce from its foot, frame-stepped on the frozen clock).
//   VO_LINES=brand/instagram/launch/yard_xmas_reel/vo_yard.json python3 brand/instagram/launch/friends_reel/vo_friends.py <kokoro dir> <vo dir> af_bella 1.1
//   NODE_PATH=$(npm root -g) node brand/instagram/launch/yard_xmas_reel/capture_yard.js <main> <caps dir> <vo dir>        ONLY=layout: stills
const path = require('path');
const kit = require('../dec_kit.js');
const DATE = '2026-12-02', Q = 2.4, FEET = 1158;
// (30 Nov review "the yard must fill the frame": the yard drawn big, a camera on each thing as it pops in, a wider shot at the start and the end)
// Every camera keeps the snow heap's foot (world y 594) at frame y 854, so Noodle (feet y 1158, his top 887 or lower) is 30 px under it; the card
// is under Noodle (y 1204..1440). W: the whole yard; one camera per thing, the thing in the middle (S 2.0; the fairy lights hang on the fence, so
// their camera is S 1.5 to keep them under y 270).
const cam = (S, x0) => ({ place: 'yard', S, x0, OY: +(854 - 594 * S).toFixed(1), nx: 440, face: 'left' });
const CAMS = { W: cam(1.0, 2), K: cam(2.0, 460), FIR: cam(2.0, 258), LAN: cam(2.0, 353), PRE: cam(2.0, 152), SNO: cam(2.0, 125), LIG: cam(1.5, 280), SLE: cam(2.0, 294) };
const CAM_OF = { hook: 'W', kennel: 'K', fir: 'FIR', lantern: 'LAN', presents: 'PRE', snowman: 'SNO', lights: 'LIG', sled: 'SLE', show: 'W', ask: 'W' };
const SWAY = { r: 2, period: 6 };   // 2 px: Noodle's top sits 33 px under the snow heap's foot
const SKY = '#D4DEE8', SNOW = '#F0F5EF';   // the yard's sky at the drawing's top and its snow at its foot, as the game draws them (measured)
const SWEATER = 'Very Ugly Sweater', KENNEL = 'Gingerbread Kennel', BOX = 'Cardboard Box';
// the Reel's order (the buy order), each thing's beat; move: where the player moves it after (world x, y of its top left)
const DECOR = [
  { k: 'fir', n: 'Felt Fir Tree', move: [440, 300] }, { k: 'lantern', n: 'Star Lantern', move: [550, 400] }, { k: 'presents', n: 'Present Pile', move: [330, 440] },
  { k: 'snowman', n: 'Yard Snowman', move: [310, 300] }, { k: 'lights', n: 'Candy-Cane Fairy Lights', move: [640, 215] }, { k: 'sled', n: 'Red Wooden Sled', move: [455, 462] },
];
const PATCHES = [{ at: [470, 1600], k: 1.2 }, { at: [1000, 1500], k: 1.0 }];
// the yard's own things near the camera, in frame px (the middle of their foot, their width): a bush right of Noodle, bushes and the planter under the card
const FG = [{ prop: 'bushL', at: [930, 1168], w: 260 }, { prop: 'bushF', at: [200, 1690], w: 380 }, { prop: 'planter', at: [620, 1680], w: 300 }, { prop: 'bushL', at: [960, 1700], w: 300 },
  { prop: 'bushF', at: [110, 1915], w: 460 }, { prop: 'bushL', at: [560, 1910], w: 330 }, { prop: 'bushF', at: [930, 1918], w: 420 }];
const KEYS = ['hook', 'kennel', 'fir', 'lantern', 'presents', 'snowman', 'lights', 'sled', 'show', 'ask'];
const KENNEL_POP = 1.25;   // into the kennel beat: "It started as a box. Then:" ... the kennel pops in
function plan(VOD) {
  return kit.makePlan({ VOD, keys: KEYS, camOf: CAM_OF, extra: { ask: 0.6 }, CAMS, sway: SWAY,
    cuesOf: (B) => [
      // Noodle's poses stay low (the yard's snowdrifts are 28 px over his head): happy, sit, idle with hearts, blep or wink
      { t: 0, cam: 'W', pose: 'happy', face: 'left', expr: null },
      { t: B.kennel - 0.06, cam: 'K', before: true, pose: 'sit', face: 'left', expr: null },
      { t: B.kennel + KENNEL_POP, pop: 'kennel', pose: 'happy', face: 'left', expr: 'wink' },
      ...DECOR.flatMap((d, i) => [{ t: B[d.k] - 0.06, cam: CAM_OF[d.k] }, { t: B[d.k] + 0.04, pop: d.k, pose: i % 2 ? 'sit' : 'happy', face: 'left', expr: i % 2 ? 'blep' : 'hearts' }]),
      { t: B.show - 0.06, cam: 'W', pose: 'happy', face: 'right', expr: 'hearts' },
      { t: B.ask - 0.06, pose: 'idle', face: 'right', expr: 'wink' },
    ] });
}
module.exports = { plan, CAMS, CAM_OF, Q, FEET, DATE, KEYS, DECOR, KENNEL, BOX, SWEATER, KENNEL_POP };

if (require.main === module) {
  const DEV = path.resolve(process.argv[2] || '.'), OUT = path.resolve(process.argv[3] || 'yard_caps'), VO = process.env.ONLY === 'layout' ? null : path.resolve(process.argv[4] || path.join(OUT, '..', 'vo'));
  const fs = require('fs');
  let boxHtml = null;
  kit.capture({ name: 'yard_capture', DEV, OUT, VO, date: DATE, weather: 'snow', time: 'day', phone: false, CAMS, Q, FEET, plan, order: ['yard'],
    propSel: { house: '#houseG', snowman: '#snowmanG', decor: '#decorG [data-decor]', mailbox: '#mailboxG', drift: '[aria-label^="Snowdrift"]', heap: '[aria-label^="Snow heap"]' },
    layoutT: () => 99,
    layoutPoses: [['sit', null], ['sit', 'blep'], ['happy', 'hearts'], ['idle', 'wink']],
    setup: async (t, ev) => {
      await t.home('yard'); await t.p.waitForTimeout(800);
      // the sweater on (bought at Baker Bea's stall: S.inv.clothes), the kennel bought (S.inv.houses), the house still the Cardboard Box
      const f = await ev(([SWEATER, KENNEL]) => { const S = window.__paw.S; S.inv.clothes = S.inv.clothes || []; if (!S.inv.clothes.includes(SWEATER)) S.inv.clothes.push(SWEATER); S.outfit.body = SWEATER;
        S.inv.houses = S.inv.houses || []; if (!S.inv.houses.includes(KENNEL)) S.inv.houses.push(KENNEL); window.__paw.saveNow(); return { houseBefore: S.house, warm: window.__paw.fest.warm(), decorBefore: Object.keys(S.decor || {}).filter((n) => S.decor[n].out) }; }, [SWEATER, KENNEL]);
      // the decorations bought one after another, as fmBuy does: each at the game's own free spot then, then the player's moves
      f.spots = await ev((D) => { const P = window.__paw, S = P.S, out = {}; S.decor = S.decor || {};
        for (const d of D) { const at = P.ho.freeSpot(d.n); S.decor[d.n] = { got: '2026-12-02', out: true, at }; out[d.n] = { free: at.slice() }; }
        for (const d of D) if (d.move) out[d.n].moved = P.ho.move(d.n, d.move[0], d.move[1]);
        for (const d of D) out[d.n].at = S.decor[d.n].at.slice();
        P.saveNow(); return out; }, DECOR);
      for (const d of DECOR) fs.writeFileSync(path.join(OUT, 'items', d.k + '.svg'), await ev((n) => window.PawArt.item(n) || '', d.n));
      fs.writeFileSync(path.join(OUT, 'items', 'kennel.svg'), await ev((n) => window.PawArt.item(n), KENNEL));
      fs.writeFileSync(path.join(OUT, 'items', 'box.svg'), await ev((n) => window.PawArt.house(n), BOX));   // the box has no item drawing: the yard's own house drawing
      return f;
    },
    // before the dress: the Cardboard Box as the yard draws it (the "before"), then the kennel moved in (S.house, the shop's "Move in") and the yard again
    beforeDress: async (t, ev) => {
      if (!boxHtml) { boxHtml = await ev(() => { const h = document.querySelector('#houseG'); return { html: h.innerHTML, label: h.getAttribute('aria-label') }; });
        await ev((K) => { window.__paw.S.house = K; window.__paw.saveNow(); }, KENNEL); await t.home('yard'); await t.p.waitForTimeout(1200); }
    },
    endFacts: () => ({ popBoxes: window.__popBoxes, rewrap: window.__rewrap || 0, houses: document.querySelectorAll('#houseG').length, house: window.__paw.S.house, warm: window.__paw.fest.warm(), out: Object.keys(window.__paw.S.decor).filter((n) => window.__paw.S.decor[n].out), body: window.__paw.S.outfit.body }),
    // the cues' own keys: before (the yard as it started), pop (a thing comes in); frameJs draws each thing hidden, popping or there
    cueJs: () => { window.__popAt = window.__popAt || {}; window.__cue = (c) => { if (c.before) { window.__popAt = { kennel: 1e9 }; window.__pops.forEach((p) => { window.__popAt[p.k] = 1e9; }); } if (c.pop) window.__popAt[c.pop] = c.t; }; },
    frameJs: (t) => { // the yard draws #houseG again when Noodle's pose changes (the dog and the house sort together): keep the new one in its wrapper
      const hg = document.querySelector('#houseG'), kw = window.__pops[0].el; if (hg && hg.parentNode !== kw) { document.querySelectorAll('#houseG').forEach((e) => { if (e !== hg) e.remove(); }); kw.appendChild(hg); window.__rewrap = (window.__rewrap || 0) + 1; }
      for (const p of window.__pops) { const a = window.__popAt[p.k], u = a == null ? 99 : t - a, e = p.el;
        if (u < 0) { e.style.display = 'none'; continue; } e.style.display = '';
        const k = u >= 0.6 ? 1 : Math.max(0.01, 1 - Math.exp(-u * 9) * Math.cos(u * 17));
        if (k === 1) e.removeAttribute('transform'); else e.setAttribute('transform', 'translate(' + p.cx + ' ' + p.by + ') scale(' + k.toFixed(4) + ') translate(' + (-p.cx) + ' ' + (-p.by) + ')'); }
      const box = document.querySelector('[data-ext="boxBefore"]'); const ka = window.__popAt.kennel; if (box) box.style.display = (ka == null || t >= ka) ? 'none' : ''; },
    places: { yard: { dress: async (ev, cams) => {
      await ev(([cams, SKY, SNOW, PATCHES, BOXHTML, DECOR, FG]) => {
        const K = window.__K, s = K.s(), sc = s.querySelector('#sceneG > svg'), kids = [...sc.children], scg = document.getElementById('sceneG');
        const speck = kids.filter((e) => e.tagName === 'rect' && /^url\(#pw[a-z0-9]+\)$/.test(e.getAttribute('fill') || '') && e.getAttribute('height') === '600').pop();
        if (!speck) throw new Error('the yard\'s drawing changed');
        // the sky above the drawing (its crayon texture too), the snow below it with its speckle
        K.rect(-3000, -3000, 7000, 3000.4, SKY, scg, 'sky');
        kids.filter((e) => e.tagName === 'rect' && /^url\(#pw[a-z0-9]+\)$/.test(e.getAttribute('fill') || '') && +e.getAttribute('height') < 600).forEach((e) => { const r = e.cloneNode(true); r.setAttribute('y', '-3000'); r.setAttribute('height', '3000.4'); r.setAttribute('x', '-3000'); r.setAttribute('width', '7000'); r.setAttribute('data-ext', 'skytex'); scg.parentNode.insertBefore(r, scg); });
        K.rect(-3000, 599.6, 7000, 4000, SNOW, scg.nextSibling, 'snow');
        // past the drawing's right edge (the camera shows x 2..1082): the yard's own drawing runs on where it has things there (its bare tree), its sky and
        // its snowy lawn go on behind
        sc.setAttribute('overflow', 'visible'); K.rect(999.6, -3000, 400, 3285, SKY, scg, 'skyR');
        kids.filter((e) => e.tagName === 'rect' && +e.getAttribute('width') >= 990 && +e.getAttribute('y') === 0 && +e.getAttribute('height') < 600).forEach((e) => { const r = e.cloneNode(true); r.setAttribute('x', '999.6'); r.setAttribute('width', '400'); r.setAttribute('data-ext', 'skyRtex'); scg.parentNode.insertBefore(r, scg); });
        K.rect(999.6, 284.6, 400, 400, SNOW, scg, 'lawnR');
        for (const c of cams) FG.forEach((f, i) => { const src = document.querySelector('#pack > .gr-prop[data-prop="' + f.prop + '"]'); if (!src) throw new Error('no ' + f.prop); K.fgClone(src, c, f.at, f.w / (K.bb(src).width * c.S), f.prop + i); });
        const sp = speck.cloneNode(true); sp.setAttribute('y', '599.6'); sp.setAttribute('height', '4000'); sp.setAttribute('x', '-3000'); sp.setAttribute('width', '7000'); sp.setAttribute('data-ext', 'speck');
        scg.parentNode.insertBefore(sp, scg.nextSibling.nextSibling);
        // the yard's own snow patches copied onto the snow in front
        const pats = kids.filter((e) => e.tagName === 'path' && /^#F[0-9A-F]{5}$/i.test(e.getAttribute('fill') || '') && K.bb(e).y > 380 && K.bb(e).width > 40 && K.bb(e).width < 320 && K.bb(e).height < 40);
        if (pats.length < 2) throw new Error('the yard\'s snow patches changed: ' + pats.length);
        for (const c of cams) PATCHES.forEach((pa, i) => { const src = pats[i % pats.length], g = document.createElementNS(K.NS, 'g'); g.appendChild(src.cloneNode(true));
          const tmp = K.g('', 'patch', c.k, document.getElementById('pack')); tmp.appendChild(g); const b = K.bb(g), [x, y] = K.wpt(c, pa.at[0], pa.at[1]);
          g.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + pa.k + ') translate(' + (-b.x - b.width / 2) + ' ' + (-b.y - b.height) + ')'); });
        // the Cardboard Box as the yard drew it, right before the kennel (shown until the kennel pops in)
        const hg = document.querySelector('#houseG'); const bx = document.createElementNS(K.NS, 'g'); bx.setAttribute('data-ext', 'boxBefore'); bx.setAttribute('pointer-events', 'none'); bx.innerHTML = BOXHTML.html; bx.style.display = 'none'; hg.parentNode.insertBefore(bx, hg);
        // the drawing's own things up in the sky (the clouds, the sun, the chimney smoke, the roof, the washing line), for the card's clearance
        K.extra = {}; kids.forEach((e, i) => { if (/^(defs|rect)$/.test(e.tagName)) return; const b = K.bb(e); if (!b.width || b.y > 200 || b.width > 600) return; const q = K.ink(e); if (q) K.extra['sky' + i] = q; });
        // the things that pop: the kennel (#houseG) and each decoration ([data-decor]), scaled from the middle of their foot
        window.__pops = [{ k: 'kennel', el: hg }].concat(DECOR.map((d) => ({ k: d.k, el: document.querySelector('#decorG [data-decor="' + d.n + '"]') })));
        for (const p of window.__pops) { if (!p.el) throw new Error('not drawn: ' + p.k); const b = K.ink(p.el); p.cx = (b[0] + b[2]) / 2; p.by = b[3]; p.box = b;
          const w = document.createElementNS(K.NS, 'g'); w.setAttribute('data-pop', p.k); p.el.parentNode.insertBefore(w, p.el); w.appendChild(p.el); p.el = w; }
        window.__popBoxes = Object.fromEntries(window.__pops.map((p) => [p.k, p.box]));
      }, [cams, SKY, SNOW, PATCHES, boxHtml, DECOR, FG]);
    } } },
  });
}
