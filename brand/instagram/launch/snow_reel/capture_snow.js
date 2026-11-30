// "POV: your dog's first snow day. Don't miss stage 4." (Thu 3 Dec 2026; docs/marketing/SNOW_REEL.md): the game footage. (First tried in Maple
// Woods: its gate and treeline stand where Noodle's tall poses go, so no framing kept him 28 px clear of them; the Lookout's front is open.)
// One real place of the game on Wed 2 Dec 2026 (Japan date, Snow Days on from 12-01, the Winter Lights 12-01..12-25): Mt. Fuji Lookout
// ('fujihill') in SNOW weather, by day, desktop layout: the torii, the bench and the bare tree hung with the Winter Lights, stone lanterns,
// falling snow (Mt. Fuji itself is hidden in snow, as the game draws it). From a fresh worktree of origin/main with the test harness, through the
// shared kit ../dec_kit.js (frozen page clock, Noodle's hooks, the props' boxes). Two cameras, the same height:
//   C1  the bench and the sign, the lit tree at the right (hook, stages 1 to 3);
//   C2  the torii and its lanterns (stages 4 to 6 and the ask).
// Layout: the place up top, the card on the open snow of its front (y 695..920), Noodle big on the snow in front (feet y 1398);
// below the drawing the snow goes on (its colour, its speckle, its snow patches copied, two of its stone lanterns near the camera).
// Noodle's stages use the game's own faces and poses (curious + sniff, sneeze, zoomies, the 'cold' pose the game draws for a dog in snow without
// warm wear, the proud face) and the game's own Puffer Jacket (S.outfit.body, as the wardrobe's equip sets it; WARM_WEAR).
//
//   VO_LINES=brand/instagram/launch/snow_reel/vo_snow.json python3 brand/instagram/launch/friends_reel/vo_friends.py <kokoro dir> <vo dir> af_bella 1.1
//   NODE_PATH=$(npm root -g) node brand/instagram/launch/snow_reel/capture_snow.js <main> <caps dir> <vo dir>        ONLY=layout: stills
const path = require('path');
const kit = require('../dec_kit.js');
const DATE = '2026-12-02', Q = 2.4, FEET = 1398;
// S px a world unit, x0 the frame's left edge, OY the world's y 0 in the frame; Noodle stands on the snow in front of the drawing, the card between
const CAMS = {
  // (30 Nov review "no big blank areas": the Lookout drawn bigger, S 3.0, its things near the camera around and below Noodle)
  C1: { place: 'fujihill', S: 3.0, x0: 480, OY: -680, nx: 430, face: 'left' },    // the bench and the sign with the Winter Lights, the lit tree at the right
  C2: { place: 'fujihill', S: 3.0, x0: 124, OY: -680, nx: 430, face: 'right' },   // the torii with the Winter Lights, its stone lanterns and stepping stones
};
const SWAY = { r: 3, period: 6 };
const SNOW = '#F0F5EF';   // the Lookout's snow at the drawing's foot, as the game draws it (measured on the layout still)
const JACKET = 'Puffer Jacket';
const PATCHES = [{ at: [470, 1600], k: 0.8 }, { at: [980, 1700], k: 0.7 }, { at: [60, 1450], k: 0.7 }];
// the Lookout's own things near the camera (frame px of the middle of their foot, x their size in the place): a stone lantern right of Noodle,
// and along the bottom a lantern, the little hokora shrine and the momiji
const FG = [{ prop: 'toroR', at: [935, 1410], k: 1.25 }, { prop: 'toroL', at: [95, 1905], k: 1.5 }, { prop: 'hokora', at: [520, 1900], k: 1.6 }, { prop: 'momiji', at: [900, 1905], k: 1.2 }];
const KEYS = ['hook', 's1', 's2', 's3', 's4', 's5', 's6', 'ask'];
function plan(VOD) {
  return kit.makePlan({ VOD, keys: KEYS, camOf: { hook: 'C1', s1: 'C1', s2: 'C1', s3: 'C1', s4: 'C2', s5: 'C2', s6: 'C2', ask: 'C2' }, extra: { ask: 0.6 }, CAMS, sway: SWAY,
    cuesOf: (B) => [
      { t: 0, cam: 'C1', pose: 'idle', face: 'left', expr: 'surprised', wear: null },
      { t: B.s1 - 0.06, pose: 'sniff', face: 'left', expr: null },
      { t: B.s1 + 0.5, pose: 'sniff', face: 'left', expr: 'curious' },
      { t: B.s2 - 0.06, pose: 'idle', face: 'left', expr: 'sneeze' },
      { t: B.s3 - 0.06, pose: 'happy', face: 'left', expr: 'zoomies' },
      { t: B.s4 - 0.06, cam: 'C2', pose: 'cold', face: 'right', expr: null },
      { t: B.s5 - 0.06, pose: 'idle', face: 'right', expr: null, wear: JACKET },
      { t: B.s5 + 1.3, pose: 'idle', face: 'right', expr: 'proud' },
      { t: B.s6 - 0.06, pose: 'happy', face: 'right', expr: 'zoomies' },
      { t: B.ask - 0.06, pose: 'idle', face: 'right', expr: 'curious' },
    ] });
}
module.exports = { plan, CAMS, Q, FEET, DATE, KEYS, JACKET };

if (require.main === module) {
  const DEV = path.resolve(process.argv[2] || '.'), OUT = path.resolve(process.argv[3] || 'snow_caps'), VO = process.env.ONLY === 'layout' ? null : path.resolve(process.argv[4] || path.join(OUT, '..', 'vo'));
  const fs = require('fs');
  kit.capture({ name: 'snow_capture', DEV, OUT, VO, date: DATE, weather: 'snow', time: 'day', phone: false, CAMS, Q, FEET, plan, order: ['fujihill'],
    // after the take: the jacket is on and the game counts Noodle as warm (isWarm: WARM_WEAR), so its snow pose is no longer 'cold'
    endFacts: () => ({ body: window.__paw.S.outfit.body, warm: window.__paw.fest.warm(), pose: window.__paw.poseNow ? window.__paw.poseNow() : '' }),
    layoutPoses: [['idle', null], ['sniff', 'curious'], ['idle', 'sneeze'], ['happy', 'zoomies'], ['cold', null], ['idle', 'proud'], ['idle', 'curious']],
    layoutSet: (k) => (k === 'C2' ? { wear: JACKET } : { wear: null }),
    setup: async (t, ev) => {
      const f = {};
      // the jacket bought (what the Winter Market's buy does for clothes: S.inv.clothes), worn later on its beat
      await ev((n) => { const S = window.__paw.S; S.inv.clothes = S.inv.clothes || []; if (!S.inv.clothes.includes(n)) S.inv.clothes.push(n); S.outfit.body = null; window.__paw.saveNow(); }, JACKET);
      f.warmBefore = await ev(() => window.__paw.fest.warm());
      f.poseBefore = await ev(() => window.__paw.poseNow ? window.__paw.poseNow() : '');
      fs.writeFileSync(path.join(OUT, 'items', 'jacket.svg'), await ev((n) => window.PawArt.item(n), JACKET));
      return f;
    },
    // Noodle's own cue key: wear (the jacket on: S.outfit.body, then the dog drawn again in its pose, as equip() does)
    cueJs: () => { window.__cue = (c) => { if (!('wear' in c)) return; const P = window.__paw; P.S.outfit.body = c.wear; window.__wearOn = c.wear; window.__warm = P.fest.warm(); if (c.pose) { P.idle.pin('sit'); P.idle.pin(c.pose); } }; },
    places: { fujihill: { dress: (ev, cams) => ev(([cams, SNOW, PATCHES, FG]) => {
      const K = window.__K, s = K.s(), sc = s.querySelector('#sceneG > svg'), kids = [...sc.children], scg = document.getElementById('sceneG');
      const speck = kids.filter((e) => e.tagName === 'rect' && /^url\(#pw[a-z]\d+\)$/.test(e.getAttribute('fill') || '') && e.getAttribute('height') === '600').pop();
      if (!speck) throw new Error('the Lookout\'s drawing changed');
      // the snow goes on below the drawing, with its speckle
      K.rect(-3000, 599.6, 7000, 4000, SNOW, scg.nextSibling, 'snow');
      const sp = speck.cloneNode(true); sp.setAttribute('y', '599.6'); sp.setAttribute('height', '4000'); sp.setAttribute('x', '-3000'); sp.setAttribute('width', '7000'); sp.setAttribute('data-ext', 'speck');
      scg.parentNode.insertBefore(sp, scg.nextSibling.nextSibling);
      // the Lookout's snow patches (white, wide and flat, on the ground), copied onto the snow in front
      const pats = kids.filter((e) => e.tagName === 'path' && /^#F[0-9A-F]{5}$/i.test(e.getAttribute('fill') || '') && K.bb(e).y > 420 && K.bb(e).width > 60 && K.bb(e).width < 320 && K.bb(e).height < 40);
      if (pats.length < 2) throw new Error('the Lookout\'s snow patches changed: ' + pats.length);
      for (const c of cams) PATCHES.forEach((pa, i) => { const src = pats[i % pats.length], prev = src.previousElementSibling, g = document.createElementNS(K.NS, 'g');
        if (prev && prev.tagName === 'path' && K.bb(prev).width > 50 && Math.abs(K.bb(prev).x - K.bb(src).x) < 12) g.appendChild(prev.cloneNode(true)); g.appendChild(src.cloneNode(true));
        const tmp = K.g('', 'patch', c.k, document.getElementById('pack')); tmp.appendChild(g); const b = K.bb(g), [x, y] = K.wpt(c, pa.at[0], pa.at[1]);
        g.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + pa.k + ') translate(' + (-b.x - b.width / 2) + ' ' + (-b.y - b.height) + ')'); });
      // the Lookout's own stone lanterns, near the camera at the bottom corners of the frame (under the safe zone)
      for (const c of cams) FG.forEach((f, i) => { const src = document.querySelector('#pack > .gr-prop[data-prop="' + f.prop + '"]'); if (!src) throw new Error('no ' + f.prop); K.fgClone(src, c, f.at, f.k, f.prop + i); });
    }, [cams, SNOW, PATCHES, FG]) } },
  });
}
