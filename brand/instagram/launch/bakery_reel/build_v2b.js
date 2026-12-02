// "Stop! Gingerbread can make your dog ill. Not these 2 treats." The gingerbread Reel, version 2b (2 Dec 2026; docs/marketing/BAKERY_REEL.md "v2b").
// Owner, 2 Dec 2026: remake the gingerbread Reel "with good hook, the background can be more simple, now too much decoration on the background",
// then "Speed it up". English cut only, 1080 x 1920, 30 fps, about 25 s with the end card. One script: the voice, the game footage and the build.
//
// THE PICTURE: the game's own Town Square on Wed 2 Dec 2026 (Japan date: Snow Days from 12-01, Baker Bea's Winter Stall up), by day, in SNOW
// weather, phone layout, from a fresh worktree of origin/main, on the frozen page clock (dec_kit.js capture). Everything of the Square that is not
// sky or snowy ground is hidden in the rendered scene SVG: the shop fronts, signs, clock tower, bunting, lamps, fountain and its fairy lights,
// benches, planters, tubs, the paving lines and the ring, the banner, the painter's easel, Noodle's bowl. Left: the Square's own sky, its snowy
// ground (the drawing's base and snow layer, its paper grain, the horizon line) and the game's own falling snow (the .wxfx.snow overlay, raised
// over the drawing, its layers placed by the frame's time). Baker Bea's Winter Stall stands ALONE on that snow (moved back towards the horizon, so the sky shows above it).
//   C1  the stall, big (488 px), Noodle big on the open snow in front of it, the card under him: hook, why, one, two, ask.
//   C2  the same view, the stall hidden and the game's own Gingerbread Kennel (PawArt.house) alone on the clean snow: the kennel beat.
// THE CARDS: one review card under Noodle (x 60..850, y 1146..1440) as in the first cut; then our standard end card (brand/kids/endcard.js).
// THE SOUND: Noodle, Kokoro af_bella at 1.3x ("Speed it up"; the first cut's lines unchanged but the hook), pauses inside a line tightened to
// 0.15 s; the game's Winter Market music (mods/pawaudio.js place fmarket, fest winter, the Christmas tune) 11 dB under him; the game's stingers.
//
//   git worktree add --detach <main> origin/main && cd <main> && node game/build.js && node game/harness.js merged
//   node build_v2b.js vo <kokoro dir> <vo dir>                                       (the six lines, then the pauses tightened)
//   NODE_PATH=$(npm root -g) node build_v2b.js capture <main> <caps dir> <vo dir>    (ONLY=layout: one still per pose)
//   ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node build_v2b.js build <workdir> <vo dir>
//      ONLY=stills (TS=a,b,...), CHECK=1 (every frame's checks), FRAMES=a-b (re-render those frames, same sound), LOOSE=1
const path = require('path'), fs = require('fs'), cp = require('child_process');
const kit = require('../dec_kit.js');
const MODE = process.argv[2];
const DATE = '2026-12-02', Q = 2.6, FEET = 1093, SPEED = 1.3, KEEP_PAUSE = 0.15;
// S px a world unit, x0 the frame's left edge (world x), OY the world's y 0 in the frame (the horizon, world y 345, at frame y 640), nx Noodle's middle
const CAMS = { C1: { place: 'square', S: 4.0, x0: 126, OY: -740, nx: 450, face: 'right' }, C2: { place: 'square', S: 4.0, x0: 126, OY: -740, nx: 450, face: 'right' } };
const SWAY = { r: 3, period: 6 };
const STALL_FOOT = 760, STALL_X = 500;   // frame px: the stall's foot and middle (it stands 30 world units in front of the horizon)
const KENNEL = { at: [240, 334], px: [520, 433] };   // frame px: the kennel's 240 x 200 drawing (ground y 190; its drawn foot and shadow end at y 762)
const ITEMS = [{ k: 'carob', n: 'Warm Carob Cup' }, { k: 'cookies', n: 'Snowflake Oat Cookies' }, { k: 'kennel', n: 'Gingerbread Kennel' }];
const KEYS = ['hook', 'why', 'one', 'two', 'kennel', 'ask'];
const LINES = {
  hook: 'Stop! Gingerbread can make your dog ill. Not these two treats!',
  why: 'Nutmeg and other baking spices, plus sugar or xylitol in some recipes, can make dogs ill.',
  one: 'One: Warm Carob Cup. Carob only looks like cocoa. Chocolate is poison to dogs!',
  two: 'Two: Snowflake Oat Cookies. No macadamia nuts, they make dogs ill!',
  kennel: 'And the Gingerbread Kennel? A look, not a snack.',
  ask: 'Cup or cookies? Tell me below!',
};
function plan(VOD) {
  return kit.makePlan({ VOD, keys: KEYS, camOf: { hook: 'C1', why: 'C1', one: 'C1', two: 'C1', kennel: 'C2', ask: 'C1' }, CAMS, sway: SWAY,
    cuesOf: (B) => [
      { t: 0, cam: 'C1', pose: 'happy', face: 'right', expr: null },
      { t: B.why - 0.06, pose: 'sit', face: 'right', expr: null },
      { t: B.why + 1.0, pose: 'sit', face: 'right', expr: 'guilty' },
      { t: B.one - 0.06, pose: 'sit', face: 'right', expr: null },
      { t: B.one + 1.6, pose: 'sit', face: 'right', expr: 'yum' },
      { t: B.two - 0.06, pose: 'idle', face: 'right', expr: null },
      { t: B.two + 1.0, pose: 'idle', face: 'right', expr: 'hearts' },
      { t: B.kennel - 0.06, cam: 'C2', pose: 'happy', face: 'right', expr: null },
      { t: B.kennel + 1.1, pose: 'sit', face: 'right', expr: 'pout' },
      { t: B.ask - 0.06, cam: 'C1', pose: 'idle', face: 'right', expr: 'wink' },
    ] });
}

// ---------------- vo: the six lines (Kokoro af_bella 1.3x), then each pause inside a line cut to 0.15 s ----------------
if (MODE === 'vo') {
  const KOK = path.resolve(process.argv[3]), VO = path.resolve(process.argv[4]), RAW = path.join(VO, 'raw');
  fs.mkdirSync(RAW, { recursive: true }); fs.writeFileSync(path.join(VO, 'lines.json'), JSON.stringify(LINES, null, 1));
  cp.execFileSync('python3', [path.join(__dirname, '..', 'friends_reel', 'vo_friends.py'), KOK, RAW, 'af_bella', String(SPEED)], { stdio: 'inherit', env: Object.assign({}, process.env, { VO_LINES: path.join(VO, 'lines.json') }) });
  const py = `import soundfile as sf, numpy as np, sys, json
KEEP=float(sys.argv[3]); TH=0.01; dur={}
for k in sys.argv[4:]:
    a,sr=sf.read(sys.argv[1]+'/'+k+'.wav'); w=int(0.01*sr); loud=np.array([(np.abs(a[i:i+w])>TH).any() for i in range(0,len(a),w)]); out=[]; i=0; n=len(loud)
    while i<n:
        j=i
        while j<n and loud[j]==loud[i]: j+=1
        seg=a[i*w:j*w]
        if not loud[i] and i>0 and j<n and (j-i)*w>KEEP*sr: m=int(KEEP*sr); h=m//2; seg=np.concatenate([seg[:h],seg[len(seg)-(m-h):]])
        out.append(seg); i=j
    b=np.concatenate(out); sf.write(sys.argv[2]+'/'+k+'.wav',b,sr); dur[k]=round(len(b)/sr,2)
print(json.dumps(dur))`;
  const dur = JSON.parse(cp.execFileSync('python3', ['-c', py, RAW, VO, String(KEEP_PAUSE), ...KEYS], { encoding: 'utf8' }));
  fs.writeFileSync(path.join(VO, 'vo.json'), JSON.stringify({ dur, text: LINES, speed: SPEED, pause: KEEP_PAUSE }, null, 1));
  console.log('vo', JSON.stringify(dur), 'total', Object.values(dur).reduce((a, b) => a + b, 0).toFixed(2));
}

// ---------------- capture: the Square, simplified to sky, snow and the stall ----------------
if (MODE === 'capture') {
  const DEV = path.resolve(process.argv[3]), OUT = path.resolve(process.argv[4]), VO = process.env.ONLY === 'layout' ? null : path.resolve(process.argv[5]);
  kit.capture({ name: 'bakery_v2b_capture', DEV, OUT, VO, date: DATE, weather: 'snow', time: 'day', phone: true, CAMS, Q, FEET, plan, order: ['square'],
    // the game's falling snow (the .wxfx.snow overlay, under the pinned drawing) raised over it, the same 540 x 960 box. It draws two snows: its
    // own background (.snow: big flakes on a 60 px tile, small ones on 37 px, a 3 s loop) and its ::before (70 px tile, 5 s); the ::after
    // (the densest, 43 px) is left out, calmer. Every layer is placed by the take's own time (frameJs), not by the CSS loops: each loop ends off
    // its tile (20 px on 60, 24 on 70, -12 on 37), so the snow jumped once a loop (frame 90 of the first take). Same fall speeds as the game,
    // the sideways drift made one whole tile a loop, so every frame meets the next.
    css: '#view .wxfx{position:fixed!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;width:540px!important;height:960px!important;z-index:2147483001!important}#view .wxfx::after{display:none!important}'
      + '#view .wxfx.snow{animation:none!important;background-position:var(--s1x,0px) var(--s1y,0px),var(--s2x,0px) var(--s2y,0px)!important}'
      + '#view .wxfx.snow::before{animation:none!important;background-position:var(--s3x,0px) var(--s3y,0px)!important}',
    frameJs: (t) => { const e = document.querySelector('#view .wxfx.snow'); if (!e) throw new Error('no falling snow');
      const m = (v, k) => (((v % k) + k) % k).toFixed(3) + 'px', set = (n, v) => e.style.setProperty(n, v);
      set('--s1x', m(t * 60 / 9, 60)); set('--s1y', m(t * 20, 60));          // .snow big flakes: 60 px down in 3 s (the game's), 60 px sideways in 9 s
      set('--s2x', m(-t * 4, 37)); set('--s2y', m(t * 37 / 3, 37));          // .snow small flakes: 37 px down in 3 s, -37 px in 9.25 s
      set('--s3x', m(t * 70 / 15, 70)); set('--s3y', m(t * 14, 70)); },      // ::before: 70 px down in 5 s, 70 px sideways in 15 s
    propSel: { stall: '#fsStallG' },
    layoutPoses: [['idle', null], ['happy', null], ['sit', 'guilty'], ['sit', 'yum'], ['idle', 'hearts'], ['sit', 'pout'], ['idle', 'wink']],
    setup: async (t, ev) => {
      const f = {};
      f.stallItems = await ev(() => window.__paw.fest.items());
      for (const it of ITEMS) fs.writeFileSync(path.join(OUT, 'items', it.k + '.svg'), await ev((n) => window.PawArt.item(n), it.n));
      f.kennelSvg = await ev(() => window.PawArt.house('Gingerbread Kennel'));
      f.wx = await ev(() => [...document.querySelectorAll('#view .wxfx')].map((e) => e.className));
      return f;
    },
    endFacts: () => ({ hidden: window.__hid.length, hiddenNamed: window.__hid.filter((n) => !/^(path|g|rect|circle|ellipse)$/.test(n)), wx: [...document.querySelectorAll('#view .wxfx')].map((e) => e.className) }),
    places: { square: { dress: async (ev, cams) => {
      const kennel = await ev(() => window.PawArt.house('Gingerbread Kennel'));
      const r = await ev(([cams, STALL_FOOT, STALL_X, KENNEL, kennel]) => {
        const K = window.__K, s = K.s(), sc = s.querySelector('#sceneG > svg'), kids = [...sc.children], scg = document.getElementById('sceneG');
        const fill = (e) => e.getAttribute('fill') || '', box = (e) => K.bb(e);
        // keep: the defs, the paper and its grain, the sky (the three sky layers above the horizon), the snowy ground (the base and the snow layer
        // over the whole floor from the horizon at y 345) and the horizon line. Everything else of the drawing is hidden.
        const isSky = (e) => e.tagName === 'rect' && /^url\(#pw[a-z]\d+\)$/.test(fill(e)) && Math.abs(box(e).height - 340) < 1 && box(e).width >= 999;
        const isPaper = (e) => e.tagName === 'rect' && (/^#FAF8F4$/i.test(fill(e)) || /^url\(#pw[a-z]\d+\)$/.test(fill(e))) && box(e).height >= 599 && box(e).width >= 999;
        const isGround = (e) => e.tagName === 'path' && /^#[0-9A-F]{6}$/i.test(fill(e)) && Math.abs(box(e).y - 345) < 2 && box(e).width >= 1000 && box(e).width < 1010 && box(e).height > 250;
        const isHorizon = (e) => e.tagName === 'path' && Math.abs(box(e).y - 345) < 2 && box(e).width > 990 && box(e).height < 6;
        const keep = kids.filter((e) => e.tagName === 'defs' || isSky(e) || isPaper(e) || isGround(e) || isHorizon(e));
        const sky = kids.filter(isSky), ground = kids.filter(isGround), paper = kids.filter(isPaper), hz = kids.filter(isHorizon);
        if (sky.length !== 3 || ground.length !== 2 || paper.length !== 3 || hz.length !== 1) throw new Error('the Square\'s drawing changed: sky ' + sky.length + ' ground ' + ground.length + ' paper ' + paper.length + ' horizon ' + hz.length);
        const hid = [];
        for (const e of kids) if (!keep.includes(e)) { e.style.display = 'none'; hid.push(e.getAttribute('aria-label') || e.tagName); }
        // the Square's things outside the drawing: its lamps, bench, fountain, planter, tub, Noodle's bowl; the banner, the easel, the snowman spot
        for (const e of document.querySelectorAll('#pack > .gr-prop')) { e.style.display = 'none'; hid.push(e.getAttribute('data-prop')); }
        for (const id of ['wnBannerG', 'townV2', 'snowmanG', 'messG']) { const e = document.getElementById(id); if (e) { e.style.display = 'none'; hid.push(id); } }
        // the ground goes on below the drawing (its colour as drawn there, its grain)
        const gcol = fill(ground[ground.length - 1]);
        K.rect(-3000, 599.6, 7000, 4000, '#F1F0EF', scg.nextSibling, 'floor');   // the snow's colour at the drawing's foot (measured on the layout still)
        const grain = paper.filter((e) => /^url/.test(fill(e))).pop(), sp = grain.cloneNode(true);
        sp.setAttribute('y', '599.6'); sp.setAttribute('height', '4000'); sp.setAttribute('x', '-3000'); sp.setAttribute('width', '7000'); sp.setAttribute('data-ext', 'grain');
        scg.parentNode.insertBefore(sp, scg.nextSibling.nextSibling);
        // Baker Bea's Winter Stall: alone, moved back towards the horizon (its foot STALL_FOOT, its middle STALL_X), shown on C1 only
        const st = document.getElementById('fsStallG'), c = cams[0];
        st.setAttribute('data-cam', 'C1');
        // its floating name chip (the phone layout's "Winter Stall" label over it) is the game's UI, not the stall: hidden (the stall's own sign stays)
        const chips = [...st.children].filter((e) => !e.hasAttribute('aria-label') && K.bb(e).height < 25 && [...e.querySelectorAll('text')].some((q) => q.textContent.trim() === 'Winter Stall'));
        if (chips.length !== 1) throw new Error('the stall chip: ' + chips.length); const chip = chips[0]; chip.style.display = 'none'; hid.push('stall chip');
        const b0 = K.ink(st), [wx, wy] = K.wpt(c, STALL_X, STALL_FOOT);
        st.setAttribute('transform', 'translate(' + (wx - (b0[0] + b0[2]) / 2).toFixed(2) + ' ' + (wy - b0[3]).toFixed(2) + ')' + (st.getAttribute('transform') ? ' ' + st.getAttribute('transform') : ''));
        // the Gingerbread Kennel (PawArt.house, the game's own drawing) alone on the snow, on C2 only
        const c2 = cams.find((q) => q.k === 'C2'); K.fgSvg(kennel, c2, KENNEL.at, KENNEL.px, 'kennel');
        window.__hid = hid;
        return { hid: hid.length, gcol, stall0: b0, stall: K.ink(st) };
      }, [cams, STALL_FOOT, STALL_X, KENNEL, kennel]);
      console.log('dress', JSON.stringify(r));
    } } },
  });
}

// ---------------- build: the cards, the checks, the sound, the encode ----------------
if (MODE === 'build') {
  const ROOT = path.join(__dirname, '..', '..', '..', '..'), OUT = __dirname;
  const ART_ROOT = process.env.ART_ROOT ? path.resolve(process.env.ART_ROOT) : ROOT;
  const WORK = path.resolve(process.argv[3] || 'v2b_work'), VO = path.resolve(process.argv[4] || path.join(WORK, 'vo'));
  const CAPS = path.resolve(process.env.CAPS || path.join(WORK, 'caps'));
  const VOD = JSON.parse(fs.readFileSync(path.join(VO, 'vo.json'), 'utf8')).dur, P = plan(VOD);
  // ---- the facts, checked against main (the game's own words and numbers), as the first cut's build_bakery.js ----
  const need = (ok, what) => { if (!ok) throw new Error('the game changed: ' + what); };
  const SRC = (f) => fs.readFileSync(path.join(ART_ROOT, 'game', 'src', f), 'utf8');
  const EN = JSON.parse(fs.readFileSync(path.join(ART_ROOT, 'game', 'i18n', 'en.json'), 'utf8'));
  const CORE = SRC('00_core.js'), FEST = SRC('26_festival.js');
  const row = (n) => { const m = new RegExp("\\{ n: '" + n.replace(/'/g, "\\\\'") + "',[^\\n]*").exec(CORE); if (!m) throw new Error('no row for ' + n); return m[0].replace(/\\'/g, "'"); };
  need(CORE.includes("return { snow: md >= '12-01' || md <= '02-29', lights: md >= '12-01' && md <= '12-25', newyear: md >= '12-26' || md <= '01-07' };"), 'festNow: snow from 12-01');
  need(FEST.includes("const fsAnyOn = () => festOn('leaf') || festOn('halloween') || festOn('snow');"), 'the Winter Stall stands in the Snow Days');
  need(FEST.includes("winter {Baker Bea's Winter Stall}"), 'the stall\'s name');
  const R = { carob: row('Warm Carob Cup'), cookies: row('Snowflake Oat Cookies'), kennel: row('Gingerbread Kennel') };
  need(/fest: 'snow', price: 8,/.test(R.carob) && /snack: true/.test(R.carob), 'Warm Carob Cup: 8 coins, a snow-festival snack');
  need(/fest: 'snow', price: 9,/.test(R.cookies) && /snack: true/.test(R.cookies), 'Snowflake Oat Cookies: 9 coins, a snow-festival snack');
  const TIP = { carob: 'Carob is safe for dogs and only looks like cocoa. Real cocoa and chocolate are poison to them, so the mugs never get mixed up.',
    cookies: 'Rolled oats, egg and pumpkin, baked plain. Festive cookies often hide macadamia nuts, which make dogs wobbly and ill, so these have none.' };
  need(R.carob.includes("tip: '" + TIP.carob + "'") && EN['data.food.warm_carob_cup.tip'] === TIP.carob && EN['data.food.warm_carob_cup.n'] === 'Warm Carob Cup', 'the Warm Carob Cup lesson');
  need(R.cookies.includes("tip: '" + TIP.cookies + "'") && EN['data.food.snowflake_oat_cookies.tip'] === TIP.cookies && EN['data.food.snowflake_oat_cookies.n'] === 'Snowflake Oat Cookies', 'the Snowflake Oat Cookies lesson');
  const FOOD = /const FOOD = \[[\s\S]*?\n\];/.exec(CORE)[0];
  need(!/ginger/i.test(FOOD), 'a gingerbread food is in FOOD now: the answer must be checked again');
  need(row('Sweet Potato Bones').includes('Nutmeg and other baking spices stay in the kitchen, they make dogs ill.'), 'the baking-spice lesson (Sweet Potato Bones)');
  need(row('Baked Pumpkin Wedges').includes('Plain baked pumpkin, no spice and no sugar. Nutmeg is not for dogs.'), 'the nutmeg lesson (Baked Pumpkin Wedges)');
  need(row('Candy Corn Carrots').includes('Real sweets can hold xylitol, which is poison for dogs.'), 'the xylitol lesson (Candy Corn Carrots)');
  need(/'Gingerbread Kennel', price: 900, bond: 3/.test(R.kennel) && R.kennel.includes('A look, not a snack: it is wood all the way through.') && EN['data.houses.gingerbread_kennel.n'] === 'Gingerbread Kennel', 'the Gingerbread Kennel row');
  const FACTS = JSON.parse(fs.readFileSync(path.join(CAPS, 'facts.json'), 'utf8'));
  need(FACTS.date === DATE && FACTS.jst === DATE && FACTS.layout === 'phone', 'the capture is not the phone game on ' + DATE);
  need(['Warm Carob Cup', 'Snowflake Oat Cookies', 'Snow Day Stew'].every((n) => FACTS.stallItems.includes(n)) && !FACTS.stallItems.includes('Pup Kinton'), 'the stall on 2 Dec: ' + FACTS.stallItems);
  need(FACTS.place.square.labels.includes("Baker Bea's Winter Stall") && /Town Square, day, snow, winter/.test(FACTS.place.square.scene), 'the Square on 2 Dec: ' + FACTS.place.square.scene);
  // the simple background: in C1 only the stall, in C2 only the kennel (no fountain, bench, planter, lamp, banner or easel left in the frame)
  need(Object.keys(FACTS.props.C1).join() === 'stall' && Object.keys(FACTS.props.C2).join() === 'fg:C2:kennel', 'the props left in the frame: ' + JSON.stringify(FACTS.props));
  need(FACTS.end.wx.join() === 'wxfx snow', 'the game\'s falling snow: ' + FACTS.end.wx);

  // ---- the words ----
  const PRICE = { carob: 8, cookies: 9, kennel: 900 };
  const NAME = { carob: ['Warm Carob Cup'], cookies: ['Snowflake Oat Cookies'], kennel: ['Gingerbread Kennel'] };
  const LESSON = { carob: ['Carob only looks like cocoa.', 'Real chocolate is poison', 'to dogs.'], cookies: ['Oats, egg and pumpkin, baked plain.', 'No macadamia nuts:', 'they make dogs ill.'],
    kennel: ['A look, not a snack.', 'Wood all the way through.'] };
  const WHY = ['Nutmeg and other baking spices,', 'plus sugar or xylitol in some', 'recipes, can make dogs ill.'];
  const HOOK = { stop: 'Stop!', head: ['Gingerbread can make', 'your dog ill.'], sub: 'Not these 2 treats!', label: 'Winter Stall' };
  const ASK = { head: 'Cup or cookies?', sub: 'Tell me below!' };
  const allText = [NAME, LESSON, WHY, HOOK, ASK, Object.values(PRICE).map((p) => p + ' coins'), 'No gingerbread'].map((x) => JSON.stringify(x)).join(' ');
  const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
  const defs = ITEMS.map((it) => { const s = fs.readFileSync(path.join(CAPS, 'items', it.k + '.svg'), 'utf8'); if (!/viewBox="0 0 64 64"/.test(s) || />\?<\/text>/.test(s)) throw new Error('no item drawing for ' + it.n);
    return `<symbol id="it_${it.k}" viewBox="0 0 64 64">${inner(s)}</symbol>`; }).join('');
  const CARD = [60, 1146, 850, 1440];
  // text never touches text: gta_reel/build_gta.js inkApartCheck, widened from the lines of one text box to every two lines on the overlay
  // (a card's name and its lesson are two boxes): their drawn ink at least 12 px apart (card coordinates)
  const INK_JS = `
function inkApartCheck(root,gap){ const bad=[], n=(e,a)=>parseFloat(e.getAttribute(a)||0);
  const ts=[...root.querySelectorAll('#ov g[data-box]>text')].map((e)=>{ const k=inkOf(e.textContent,n(e,'font-size'),e.getAttribute('font-family')), x=n(e,'x'), y=n(e,'y'); return {s:e.textContent,l:x-k.L,r:x+k.R,t:y-k.A,b:y+k.D}; });
  for(let i=0;i<ts.length;i++) for(let j=i+1;j<ts.length;j++){ const a=ts[i], c=ts[j], g2=Math.max(c.l-a.r, a.l-c.r, c.t-a.b, a.t-c.b); if(g2<gap) bad.push('"'+a.s+'" and "'+c.s+'" '+g2.toFixed(1)+' px'); }
  return bad; }`;
  const pageJs = INK_JS + `
const CARD=${JSON.stringify(CARD)}, NAME=${JSON.stringify(NAME)}, LESSON=${JSON.stringify(LESSON)}, PRICE=${JSON.stringify(PRICE)}, WHY=${JSON.stringify(WHY)}, HOOK=${JSON.stringify(HOOK)}, ASK=${JSON.stringify(ASK)};
function paw(cx, cy, r, fill){ const e=(dx,dy,rx,ry)=>'<ellipse cx="'+f2(cx+dx*r)+'" cy="'+f2(cy+dy*r)+'" rx="'+f2(rx*r)+'" ry="'+f2(ry*r)+'" fill="'+fill+'" stroke="'+PEN+'" stroke-width="3"/>';
  return e(0,0.28,0.5,0.4)+e(-0.52,-0.22,0.2,0.25)+e(-0.18,-0.5,0.2,0.25)+e(0.18,-0.5,0.2,0.25)+e(0.52,-0.22,0.2,0.25); }
function artBox(inner, label){ const x=82, y=CARD[1]+22, w=214, h=212;
  let m='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="24" fill="#FFF3CF" stroke="'+PEN+'" stroke-width="4"/>'+inner;
  if(label) m+=tbox(x, y+h+6, w, CARD[3]-(y+h+6)-14, [{s:label,size:fitS(label,40,w-10),fill:'#8A5A3C'}]);
  return m; }
function card(op, u, body){ const [x0,y0,x1,y1]=CARD, cx=(x0+x1)/2, cy=(y0+y1)/2, s=0.95+0.05*sm(u/0.22);
  return '<g opacity="'+f2(op)+'" transform="translate('+f2(cx)+' '+f2(cy)+') scale('+f2(s)+') translate('+f2(-cx)+' '+f2(-cy)+')"><rect data-apart="card" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" rx="34" fill="'+CREAM+'" stroke="'+PEN+'" stroke-width="7"/>'+body+'</g>'; }
const RX=318, RW=512;
function review(k, lt){ const y0=CARD[1];
  let m=artBox('<use href="#it_'+k+'" x="'+(82+23)+'" y="'+(y0+22+21)+'" width="168" height="168"/>', PRICE[k]+' coins');
  const nm=NAME[k].join(' '), nz=fitS(nm,58,RW-16);
  m+=tbox(RX, y0+10, RW, 64, [{s:nm,size:Math.min(nz,52),fill:RED}]);
  // the lines 12 px of clear paper apart (inkApartCheck): pitch = the ink height + 16; Noodle's five paws small along the card's foot
  const L=LESSON[k], lz=Math.min.apply(null,L.map((s)=>fitS(s,40,RW-16))), ly=y0+86, lh=k==='kennel'?CARD[3]-ly-30:CARD[3]-ly-58;
  m+=tbox(RX, ly, RW, lh, L.map((s)=>({s,size:lz,pitch:lz*0.92+16})));
  if(k!=='kennel'){ const py=CARD[3]-32; for(let j=0;j<5;j++){ const u=lt-0.75-j*0.13, px=RX+RW/2+(j-2)*64; m+=u<0?paw(px,py,19,'#F2EAD8'):popG(paw(px,py,19,'#F6C945'),px,py,u,1); } }
  return m; }
window.overlay=function(t, b, lt, i, fade, N){
  const cop=fade*(i===0?1:sm((lt+0.06)/0.14)), u=i===0?1:lt+0.06;
  let m;
  if(b.k==='hook'){ // both treats on the card from the first frame (the payoff in frame 1); "Stop!" big and red
    const y0=CARD[1], ins='<use href="#it_carob" x="'+(82+6)+'" y="'+(y0+22+8)+'" width="118" height="118"/><use href="#it_cookies" x="'+(82+92)+'" y="'+(y0+22+88)+'" width="118" height="118"/>';
    const hz=Math.min(fitS(HOOK.head[0],50,RW-16),fitS(HOOK.head[1],50,RW-16));
    const L=[{s:HOOK.stop,size:64,fill:RED,pitch:66}].concat(HOOK.head.map((s)=>({s,size:hz,pitch:62}))).concat([{s:HOOK.sub,size:fitS(HOOK.sub,48,RW-16),fill:RED,pitch:62}]);
    m=card(fade,1,artBox(ins,HOOK.label)+tbox(RX, y0+16, RW, CARD[3]-y0-32, L)); }
  else if(b.k==='why'){
    const y0=CARD[1], cx=82+107, cy=y0+22+106, r=84;
    const sign='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#FFFDF7" stroke="'+RED+'" stroke-width="16"/><path d="M'+f2(cx-r*0.68)+' '+f2(cy+r*0.68)+'L'+f2(cx+r*0.68)+' '+f2(cy-r*0.68)+'" stroke="'+RED+'" stroke-width="16" stroke-linecap="round"/>';
    const L=WHY.map((s)=>({s,size:fitS(WHY[0],44,RW-16),pitch:62}));
    m=card(cop,u,artBox(popG(sign,cx,cy,lt-0.05,1),'No gingerbread')+tbox(RX, y0+20, RW, CARD[3]-y0-40, L)); }
  else if(b.k==='ask'){ m=linesCard(CARD, cop, [{s:ASK.head,size:fitS(ASK.head,92,560),pitch:96},{s:ASK.sub,size:fitS(ASK.sub,60,560),fill:RED}], true); }
  else m=card(cop,u,review({one:'carob',two:'cookies',kennel:'kennel'}[b.k],lt));
  return m; };
`;
  // kit.build defines window.frame after pageJs: wrap it once it exists, so every frame also checks that text never touches text
  const wrap = "\nsetTimeout(()=>{ const _f=window.frame; window.frame=function(t,N){ const e=_f(t,N); if(e) return e; const bad=inkApartCheck(document.getElementById('st'),12); return bad.length?'text touches text: '+bad.join('; '):''; }; },0);\n";
  kit.build({ name: 'bakery_v2b', WORK, VO, CAPS, ROOT, ART_ROOT, VOJSON: LINES, P, CAMS, KEEP: {},
    blockAt: () => [CARD], floorY: 440, defs, pageJs: pageJs + wrap, allText,
    music: { place: 'fmarket', fest: 'winter', tune: 'xmas', time: 'day', weather: 'snow' },
    stingers: (P) => [{ at: P.B.one, name: 'coin', amount: 8 }, { at: P.B.two, name: 'coin', amount: 9 }, { at: P.B.kennel, name: 'coin', amount: 900 },
      { at: P.B.one + 0.75, name: 'xp' }, { at: P.B.two + 0.75, name: 'xp' }],
    ticks: (P) => [P.B.why + 0.06, P.B.ask + 0.06],
    events: (P) => [[Math.round((P.B.one + 0.75) * 30), 'paws'], [Math.round((P.B.two + 0.75) * 30), 'paws'], [Math.round(P.B.why * 30), 'no-sign pop']],
    mp4: path.join(OUT, 'doodle-doggo-gingerbread-v2b.mp4') });
}
module.exports = { plan, CAMS, LINES, KEYS };
