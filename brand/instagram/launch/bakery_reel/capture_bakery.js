// "Don't give your dog gingerbread. Give them these 2 instead." (Wed 2 Dec 2026; docs/marketing/BAKERY_REEL.md): the game footage.
// One real place of the game on Wed 2 Dec 2026 (Japan date): the Town Square in the Snow Days (festOn('snow') from 12-01: Baker Bea's Winter
// Stall stands in the Square; the Winter Lights 12-01..12-25: the fairy lights on the fountain and the Ugly Sweater Contest banner), cloudy, by
// day, in the game's PHONE layout (as most viewers play it: the stall stands beside the fountain, 26_festival.js FS_STALL.phone, with its
// "Winter Stall" chip). From a fresh worktree of origin/main (game/test_merged.html: node game/build.js && node game/harness.js merged) with
// the test harness (game/test_lib.js); the shared kit ../dec_kit.js (the frozen page clock, Noodle's hooks, the props' boxes).
//   C1  the Square, close on Baker Bea's Winter Stall (right) and the fountain (left), Noodle on the open paving in front: every beat.
// Below the drawing the Square's own floor goes on (its paving colour, its speckle, its snow patches copied); the washi-tape corners are left out.
//
//   git worktree add --detach <main> origin/main && cd <main> && node game/build.js && node game/harness.js merged
//   VO_LINES=brand/instagram/launch/bakery_reel/vo_bakery.json python3 brand/instagram/launch/friends_reel/vo_friends.py <kokoro dir> <vo dir> af_bella 1.1
//   NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/capture_bakery.js <main> <caps dir> <vo dir>
// Writes <caps>/seq/f00000.png ... (1080 x 1920), <caps>/facts.json and <caps>/items/*.svg (PawArt.item). ONLY=layout: one still per pose.
const path = require('path');
const kit = require('../dec_kit.js');
const DATE = '2026-12-02', Q = 2.4, FEET = 1095;
// S px a world unit, x0 the frame's left edge (world x), OY the world's y 0 in the frame, nx Noodle's middle (frame x), his facing
// (30 Nov review: the Square drawn bigger, S 3.6, so the stall reads big and the scene fills the frame; Noodle's poses stay low: his top is 32 px
// under the fountain's basin)
const CAMS = { C1: { place: 'square', S: 3.6, x0: 87, OY: -1012, nx: 360, face: 'right' } };
const SWAY = { r: 3, period: 6 };
const FLOOR = '#E7E5E3';   // the paving's colour as the game draws it (measured on the layout still, the open paving at the drawing's foot)
const ITEMS = [
  { k: 'carob', n: 'Warm Carob Cup', cat: 'food' },
  { k: 'cookies', n: 'Snowflake Oat Cookies', cat: 'food' },
  { k: 'kennel', n: 'Gingerbread Kennel', cat: 'houses' },
];
// the Square's snow patches (white + its blue shadow), copied onto the paving in front: frame px of the middle of their foot, size x
const PATCHES = [{ at: [560, 1560], k: 0.9 }, { at: [980, 1500], k: 0.8 }, { at: [470, 1905], k: 1.0 }];
// the Square's own bench and planter, near the camera under the card (frame px of the middle of their foot, x their size in the Square)
const FG = [{ prop: 'bench', at: [230, 1905], k: 1.3 }, { prop: 'planter', at: [860, 1880], k: 1.5 }];
const KEYS = ['hook', 'why', 'one', 'two', 'kennel', 'ask'];
function plan(VOD) {
  return kit.makePlan({ VOD, keys: KEYS, camOf: Object.fromEntries(KEYS.map((k) => [k, 'C1'])), extra: { ask: 0.6 }, CAMS, sway: SWAY,
    cuesOf: (B) => [
      { t: 0, cam: 'C1', pose: 'happy', face: 'right', expr: null },
      { t: B.why - 0.06, pose: 'sit', face: 'right', expr: null },
      { t: B.why + 1.2, pose: 'sit', face: 'right', expr: 'guilty' },
      { t: B.one - 0.06, pose: 'sit', face: 'right', expr: null },
      { t: B.one + 1.9, pose: 'sit', face: 'right', expr: 'yum' },
      { t: B.two - 0.06, pose: 'idle', face: 'right', expr: null },
      { t: B.two + 1.2, pose: 'idle', face: 'right', expr: 'hearts' },
      { t: B.kennel - 0.06, pose: 'happy', face: 'right', expr: null },
      { t: B.kennel + 1.3, pose: 'sit', face: 'right', expr: 'pout' },
      { t: B.ask - 0.06, pose: 'idle', face: 'right', expr: 'wink' },
    ] });
}
module.exports = { plan, CAMS, Q, FEET, DATE, ITEMS, KEYS, FLOOR };

if (require.main === module) {
  const DEV = path.resolve(process.argv[2] || '.'), OUT = path.resolve(process.argv[3] || 'bakery_caps'), VO = process.env.ONLY === 'layout' ? null : path.resolve(process.argv[4] || path.join(OUT, '..', 'vo'));
  const fs = require('fs');
  kit.capture({ name: 'bakery_capture', DEV, OUT, VO, date: DATE, weather: 'cloudy', time: 'day', phone: true, CAMS, Q, FEET, plan, order: ['square'],
    // the town painter's easel and the banner and the stall: Noodle and the cards keep clear of them too
    propSel: { stall: '#fsStallG', banner: '#wnBannerG', easel: '#townV2' },
    layoutPoses: [['idle', null], ['happy', null], ['sit', 'guilty'], ['sit', 'yum'], ['idle', 'hearts'], ['sit', 'pout'], ['idle', 'wink'], ['happy', 'hearts']],
    setup: async (t, ev) => {
      const f = {};
      f.stallItems = await ev(() => window.__paw.fest.items());   // what Baker Bea's stall has on this date (26_festival.js fsStallItems)
      for (const it of ITEMS) fs.writeFileSync(path.join(OUT, 'items', it.k + '.svg'), await ev((n) => window.PawArt.item(n), it.n));
      return f;
    },
    places: { square: { dress: (ev, cams) => ev(([cams, FLOOR, PATCHES, FG]) => {
      const K = window.__K, s = K.s(), sc = s.querySelector('#sceneG > svg'), kids = [...sc.children], scg = document.getElementById('sceneG');
      // the Square's paving (the base and its snowy overlay, each the whole floor from the horizon at y 345) and its speckle
      const floor = kids.filter((e) => e.tagName === 'path' && /^#(E1DED9|F5F7F8)$/.test(e.getAttribute('fill') || '') && Math.abs(K.bb(e).y - 345) < 2 && K.bb(e).width > 990 && K.bb(e).height > 250);
      const speck = kids.filter((e) => e.tagName === 'rect' && /^url\(#pw[a-z]\d+\)$/.test(e.getAttribute('fill') || '') && e.getAttribute('height') === '600').pop();
      if (floor.length !== 2 || !speck) throw new Error('the Square\'s floor changed: ' + floor.length + ' ' + !!speck);
      // the paving goes on below the drawing (the drawing is a 1000 x 600 svg: below it the page is empty)
      K.rect(-3000, 599.6, 7000, 4000, FLOOR, scg.nextSibling, 'floor');
      const sp = speck.cloneNode(true); sp.setAttribute('y', '599.6'); sp.setAttribute('height', '4000'); sp.setAttribute('x', '-3000'); sp.setAttribute('width', '7000'); sp.setAttribute('data-ext', 'speck');
      scg.parentNode.insertBefore(sp, scg.nextSibling.nextSibling);   // after the floor rect (its pattern is the drawing's own, by id)
      // the snow patches: a white patch with its blue shadow just before it (the drawing's pairs), copied onto the paving in front
      const pairs = []; kids.forEach((e, i) => { if (e.tagName === 'path' && e.getAttribute('fill') === '#BAC5CF' && kids[i - 1] && kids[i - 1].getAttribute('fill') === '#F5F7F8' && K.bb(e).width > 80) pairs.push([kids[i - 1], e]); });
      if (pairs.length < 3) throw new Error('the Square\'s snow patches changed: ' + pairs.length);
      for (const c of cams) PATCHES.forEach((pa, i) => { const [w, sh] = pairs[i % pairs.length], g = document.createElementNS(K.NS, 'g'); g.appendChild(sh.cloneNode(true)); g.appendChild(w.cloneNode(true));
        const tmp = K.g('', 'patch', c.k, document.getElementById('pack')); tmp.appendChild(g); const b = K.bb(g), [x, y] = K.wpt(c, pa.at[0], pa.at[1]), k = pa.k;
        g.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + k + ') translate(' + (-b.x - b.width / 2) + ' ' + (-b.y - b.height) + ')'); });
      for (const c of cams) FG.forEach((f) => { const src = document.querySelector('#pack > .gr-prop[data-prop="' + f.prop + '"]'); if (!src) throw new Error('no ' + f.prop); K.fgClone(src, c, f.at, f.k, f.prop); });
    }, [cams, FLOOR, PATCHES, FG]) } },
  });
}
