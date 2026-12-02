// "1 Christmas cookie your dog should never eat" (v2 of the gingerbread Reel, owner 2 Dec 2026: "good hook, the background can be more simple,
// now too much decoration on the background"; docs/marketing/BAKERY_REEL.md, section v2): the game footage.
// The same real place and date as v1 (the Town Square on Wed 2 Dec 2026, Japan date, the game's phone layout, Baker Bea's Winter Stall up), in
// SNOW weather, with everything but the stall taken out of the picture in the captured page: the shop fronts, the signs, the sun and clouds, the
// notice board, the run gate, the fairy lights, the pigeons, the pegs (the drawing's children, hidden), the fountain, the lamps, the bench, the
// planter and the tub (#pack > .gr-prop), the Ugly Sweater banner (#wnBannerG) and the town painter's easel (#townV2). What stays is the game's
// own sky, horizon and snowy ground with its speckle, a few of its snow patches, and the stall. Two cameras, the same view:
//   C1  Baker Bea's Winter Stall alone on the snow, Noodle big in front (hook, why, one, two, ask);
//   C2  the same snow with the game's own Gingerbread Kennel (PawArt.house) where the stall stood (the kennel beat).
//
//   VO_LINES=brand/instagram/launch/bakery_reel/vo_bakery_v2.json python3 brand/instagram/launch/friends_reel/vo_friends.py <kokoro dir> <vo dir> af_bella 1.1
//   NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/capture_bakery_v2.js <main> <caps dir> <vo dir>        ONLY=layout: stills
const path = require('path');
const kit = require('../dec_kit.js');
const DATE = '2026-12-02', Q = +(process.env.Q || 2.6), FEET = 1092;
// S px a world unit, x0 the frame's left edge (world x), OY the world's y 0 in the frame, nx Noodle's middle (frame x): the stall's middle and
// Noodle's are the safe zone's middle (x 455)
const VIEW = { place: 'square', S: 3.6, x0: 124.6, OY: -1012, nx: 445, face: 'right' };
const CAMS = { C1: Object.assign({}, VIEW), C2: Object.assign({}, VIEW) };
const SWAY = { r: 3, period: 6 };
const FLOOR = process.env.FLOOR || '#F1F0EF';   // the snowy ground's colour as the game draws it (measured on the layout still, at the drawing's foot)
const ITEMS = [
  { k: 'carob', n: 'Warm Carob Cup', cat: 'food' },
  { k: 'cookies', n: 'Snowflake Oat Cookies', cat: 'food' },
  { k: 'kennel', n: 'Gingerbread Kennel', cat: 'houses' },
];
// the Square's own snow patches (white + its blue shadow), a few, on the open snow: frame px of the middle of their foot, size x
// (p: which of the drawing's pairs; none comes within 28 px of the stall, the kennel, Noodle or the card)
const PATCHES = [{ p: 2, at: [100, 470], k: 0.5 }, { p: 1, at: [930, 600], k: 0.52 }, { p: 3, at: [960, 1000], k: 0.7 }, { p: 0, at: [330, 1640], k: 0.8 }, { p: 1, at: [850, 1570], k: 0.6 }, { p: 0, at: [600, 1860], k: 1.0 }];
// the Gingerbread Kennel on the snow (C2): the frame box of its drawing (240 x 200)
const KENNEL = { at: [203, 318], px: [504, 420] };
const KEYS = ['hook', 'why', 'one', 'two', 'kennel', 'ask'];
const REVEAL = 2.4;   // "gingerbread!" starts 2.46 s into the hook line
function plan(VOD) {
  return kit.makePlan({ VOD, keys: KEYS, camOf: { hook: 'C1', why: 'C1', one: 'C1', two: 'C1', kennel: 'C2', ask: 'C1' }, extra: { ask: 0.3 }, CAMS, sway: SWAY,
    cuesOf: (B) => [
      { t: 0, cam: 'C1', pose: 'happy', face: 'right', expr: null },
      { t: B.hook + REVEAL, pose: 'happy', face: 'right', expr: 'surprised' },
      { t: B.why - 0.06, pose: 'sit', face: 'right', expr: null },
      { t: B.why + 1.2, pose: 'sit', face: 'right', expr: 'guilty' },
      { t: B.one - 0.06, pose: 'sit', face: 'right', expr: null },
      { t: B.one + 1.6, pose: 'sit', face: 'right', expr: 'yum' },
      { t: B.two - 0.06, pose: 'idle', face: 'right', expr: null },
      { t: B.two + 1.0, pose: 'idle', face: 'right', expr: 'hearts' },
      { t: B.kennel - 0.06, cam: 'C2', pose: 'happy', face: 'right', expr: null },
      { t: B.kennel + 1.3, pose: 'sit', face: 'right', expr: 'pout' },
      { t: B.ask - 0.06, cam: 'C1', pose: 'idle', face: 'right', expr: 'wink' },
    ] });
}
module.exports = { plan, CAMS, Q, FEET, DATE, ITEMS, KEYS, FLOOR, REVEAL, KENNEL };

if (require.main === module) {
  const DEV = path.resolve(process.argv[2] || '.'), OUT = path.resolve(process.argv[3] || 'bakery_caps'), VO = process.env.ONLY === 'layout' ? null : path.resolve(process.argv[4] || path.join(OUT, '..', 'vo'));
  const fs = require('fs');
  kit.capture({ name: 'bakery_v2_capture', DEV, OUT, VO, date: DATE, weather: 'snow', time: 'day', phone: true, CAMS, Q, FEET, plan, order: ['square'],
    propSel: { stall: '#fsStallG' },
    layoutPoses: [['idle', null], ['idle', 'curious'], ['happy', 'surprised'], ['happy', null], ['sit', null], ['sit', 'guilty'], ['sit', 'yum'], ['idle', 'hearts'], ['sit', 'pout'], ['idle', 'wink']],
    setup: async (t, ev) => {
      const f = {};
      f.stallItems = await ev(() => window.__paw.fest.items());   // what Baker Bea's stall has on this date (26_festival.js fsStallItems)
      for (const it of ITEMS) fs.writeFileSync(path.join(OUT, 'items', it.k + '.svg'), await ev((n) => window.PawArt.item(n), it.n));
      return f;
    },
    places: { square: { dress: async (ev, cams) => { const r = await ev(([cams, FLOOR, PATCHES, KENNEL]) => {
      const K = window.__K, s = K.s(), sc = s.querySelector('#sceneG > svg'), kids = [...sc.children], scg = document.getElementById('sceneG');
      const fill = (e) => e.getAttribute('fill') || '';
      // what stays of the drawing: the paper and the sky (whole-width rects from the top), the ground from the horizon at y 345 (its base, the
      // horizon's pencil line, its snow; not the paving stones and their lines), the speckle (the last whole-drawing rect)
      const keep = new Set(), kinds = { sky: 0, ground: 0 };
      kids.forEach((e) => { const b = K.bb(e);
        if (e.tagName === 'defs') keep.add(e);
        else if (e.tagName === 'rect' && b.x === 0 && b.y === 0 && b.width >= 999 && b.height >= 339) { keep.add(e); kinds.sky++; }
        else if (e.tagName === 'path' && fill(e) !== 'none' && fill(e) && Math.abs(b.y - 345) < 3 && b.width > 999 && (b.height < 5 || b.height > 250)) { keep.add(e); kinds.ground++; } });
      const speck = kids.filter((e) => e.tagName === 'rect' && /^url\(#pw[a-z]\d+\)$/.test(fill(e)) && e.getAttribute('height') === '600').pop();
      if (kinds.sky < 4 || kinds.ground !== 3 || !speck) throw new Error('the Square\'s sky or ground changed: ' + JSON.stringify(kinds) + ' ' + !!speck);
      // the snow patches: a white patch with its blue shadow after it (the drawing's pairs); the copies below are placed on the open snow
      const pairs = []; kids.forEach((e, i) => { if (e.tagName === 'path' && fill(e) === '#BFC9D4' && kids[i - 1] && fill(kids[i - 1]) === '#FAFBFD' && K.bb(e).width > 80) pairs.push([kids[i - 1], e]); });
      if (pairs.length < 4) throw new Error('the Square\'s snow patches changed: ' + pairs.length);
      let hid = 0; kids.forEach((e) => { if (!keep.has(e)) { e.style.display = 'none'; hid++; } });
      // the Square's floor things, the banner, the easel: out of the picture
      const gone = []; document.querySelectorAll('#pack > .gr-prop, #wnBannerG, #townV2, #snowmanG').forEach((e) => { e.style.display = 'none'; gone.push(e.getAttribute('data-prop') || e.id); });
      // the snow goes on below the drawing (the drawing is a 1000 x 600 svg: below it the page is empty)
      K.rect(-3000, 599.6, 7000, 4000, FLOOR, scg.nextSibling, 'floor');
      const sp = speck.cloneNode(true); sp.setAttribute('y', '599.6'); sp.setAttribute('height', '4000'); sp.setAttribute('x', '-3000'); sp.setAttribute('width', '7000'); sp.setAttribute('data-ext', 'speck');
      scg.parentNode.insertBefore(sp, scg.nextSibling.nextSibling);
      const stall = document.getElementById('fsStallG'); if (!stall) throw new Error('no stall');
      PATCHES.forEach((pa, i) => { const c = cams[0], [w, sh] = pairs[pa.p], g = document.createElementNS(K.NS, 'g'); g.appendChild(w.cloneNode(true)); g.appendChild(sh.cloneNode(true));
        [...g.children].forEach((e) => { e.style.display = ''; });
        const tmp = K.g('', 'patch', null, stall); tmp.appendChild(g); const b = K.bb(g), [x, y] = K.wpt(c, pa.at[0], pa.at[1]), k = pa.k;
        g.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + k + ') translate(' + (-b.x - b.width / 2) + ' ' + (-b.y - b.height) + ')'); });
      // C1: the stall; C2: the Gingerbread Kennel (the game's own drawing of the home, PawArt.house) where the stall stood
      stall.setAttribute('data-cam', 'C1');
      const c2 = cams.find((c) => c.k === 'C2'), hs = window.PawArt.house('Gingerbread Kennel');
      if (!/^<svg/.test(hs) || !/viewBox="0 0 240 200"/.test(hs)) throw new Error('the Gingerbread Kennel drawing changed: ' + hs.slice(0, 120));
      K.fgSvg(hs, c2, KENNEL.at, KENNEL.px, 'kennel');
      return { hid, kinds, gone, pairs: pairs.length };
    }, [cams, FLOOR, PATCHES, KENNEL]); console.log('dress', JSON.stringify(r)); fs.writeFileSync(path.join(OUT, 'dress.json'), JSON.stringify(r)); } } },
  });
}
