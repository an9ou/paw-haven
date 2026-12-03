// "Stop! Gingerbread can make your dog ill. Not these 2 treats." The gingerbread Reel, version 2b (2 Dec 2026; docs/marketing/BAKERY_REEL.md "v2b").
// Owner, 2 Dec 2026: remake the gingerbread Reel "with good hook, the background can be more simple, now too much decoration on the background",
// then "Speed it up". English cut only, 1080 x 1920, 30 fps, about 25 s with the end card. One script: the voice, the game footage and the build.
//
// THE PICTURE: the game's own Town Square on Wed 2 Dec 2026 (Japan date: Snow Days from 12-01, Baker Bea's Winter Stall up), by day, in SNOW
// weather, phone layout, from a fresh worktree of origin/main, on the frozen page clock (dec_kit.js capture). Everything of the Square that is not
// sky or snowy ground is hidden in the rendered scene SVG: the shop fronts, signs, clock tower, bunting, lamps, fountain and its fairy lights,
// benches, planters, tubs, the paving lines and the ring, the banner, the painter's easel, Noodle's bowl. Left: the Square's own sky, its snowy
// ground (the drawing's base and snow layer, its paper grain, the horizon line); the game's falling-snow specks are hidden and a few of the game's
// crayon snowflakes (wnFlake) fall instead, drawn by the build (3 Dec 2026 review). Baker Bea's Winter Stall stands ALONE on that snow, drawn
// 1.26x its size, as big as the frame allows (its top at the safe zone's top, its foot 31 px over Noodle, the card under him).
//   C1  the stall (612 px wide, 514 tall), Noodle (580 px) on the open snow in front of it, the card under him: hook, why, one, two, ask.
//   C2  the same view, the stall hidden and the game's own Gingerbread Kennel (PawArt.house, 593 px) alone on the clean snow: the kennel beat.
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
// REDNOTE=1 (or PAW_LANG=zh-Hans for the capture; owner, 3 Dec 2026: "Good", then the RedNote version): every word in Simplified Chinese (the game's
// own zh-Hans words, checked in the build), the capture with the game in zh-Hans, Noodle in Mandarin (../friends_reel/vo_friends_zh.py, zf_073 1.0x,
// vo_bakery_v2b_zh.json), subtitles of at most 14 characters, LXGW WenKai, no safe zone (a 50 px margin), the stall and kennel bigger, the cards
// back to a comfortable size, the RedNote end card; doodle-doggo-gingerbread-v2b-rednote.mp4. The build stops on any word of RN_BAN.
const RN = !!process.env.REDNOTE || process.env.PAW_LANG === 'zh-Hans';
// COVER=1 (with ONLY=layout capture, then the cover mode): the covers' own framing: the stall smaller under the headline card, Noodle under it
const COVER = !!process.env.COVER;
const DATE = '2026-12-02', Q = RN || COVER ? 2.6 : 2.45, FEET = COVER ? 1273 : RN ? 1170 : 1173, SPEED = RN ? 1.0 : 1.3, KEEP_PAUSE = RN ? 0.18 : 0.15;
// S px a world unit, x0 the frame's left edge (world x), OY the world's y 0 in the frame (the horizon, world y 345, at frame y 640), nx Noodle's middle
const NX = COVER ? 520 : RN ? 530 : 450;
const CAMS = { C1: { place: 'square', S: 4.0, x0: 126, OY: -740, nx: NX, face: 'right' }, C2: { place: 'square', S: 4.0, x0: 126, OY: -740, nx: NX, face: 'right' } };
const SWAY = { r: 3, period: 6 };
// frame px of the stall's and the kennel's drawn box (3 Dec 2026, owner: "the background store and house can be larger"): its top at y 210 (the
// stall's own painted sign is game art, so it may rise above 270, up to 170; our cards and words stay in 270..1440), its foot 31 px over Noodle's
// tallest pose, its middle at the safe zone's middle: the stall is drawn about 1.6x its size in the Square; the kennel's own drawing
// (PawArt.house) is fitted to the same box.
// RedNote: the full frame with a 50 px margin: the stall 900 px wide (y 90..846), Noodle 615 px under it, the card 294 px, the subtitles
const ART = COVER ? { top: 548, foot: 958, x: 540 } : RN ? { top: 90, foot: 846, x: 540 } : { top: 210, foot: 865, x: 455 };
const ITEMS = [{ k: 'carob', n: 'Warm Carob Cup' }, { k: 'cookies', n: 'Snowflake Oat Cookies' }, { k: 'kennel', n: 'Gingerbread Kennel' }];
const KEYS = ['hook', 'why', 'one', 'two', 'kennel', 'ask'];
const LINES = RN ? JSON.parse(fs.readFileSync(path.join(__dirname, 'vo_bakery_v2b_zh.json'), 'utf8')) : {
  hook: 'Stop! Gingerbread can make your dog ill. Not these two treats!',
  why: 'Nutmeg and other baking spices, plus sugar or xylitol in some recipes, can make dogs ill.',
  one: 'One: Warm Carob Cup. Carob only looks like cocoa. Chocolate is poison to dogs!',
  two: 'Two: Snowflake Oat Cookies. No macadamia nuts, they make dogs ill!',
  kennel: 'And the Gingerbread Kennel? A look, not a snack.',
  ask: 'Cup or cookies? Tell me below!',
};
// RedNote: the game's faces that draw an English word ("oops", "yum!", "hmph") are swapped for faces with no words that also stay low enough
// under the bigger stall (31 px): standing surprised, the happy pose (its floating hearts), standing surprised
const FACE = RN ? { why: ['idle', 'surprised'], one: ['happy', null], kennel: ['idle', 'surprised'] } : { why: ['sit', 'guilty'], one: ['sit', 'yum'], kennel: ['sit', 'pout'] };
function plan(VOD) {
  return kit.makePlan({ VOD, keys: KEYS, camOf: { hook: 'C1', why: 'C1', one: 'C1', two: 'C1', kennel: 'C2', ask: 'C1' }, CAMS, sway: SWAY,
    cuesOf: (B) => [
      { t: 0, cam: 'C1', pose: 'happy', face: 'right', expr: null },
      { t: B.why - 0.06, pose: 'sit', face: 'right', expr: null },
      { t: B.why + 1.0, pose: FACE.why[0], face: 'right', expr: FACE.why[1] },
      { t: B.one - 0.06, pose: 'sit', face: 'right', expr: null },
      { t: B.one + 1.6, pose: FACE.one[0], face: 'right', expr: FACE.one[1] },
      { t: B.two - 0.06, pose: 'idle', face: 'right', expr: null },
      { t: B.two + 1.0, pose: 'idle', face: 'right', expr: 'hearts' },
      { t: B.kennel - 0.06, cam: 'C2', pose: 'happy', face: 'right', expr: null },
      { t: B.kennel + 1.1, pose: FACE.kennel[0], face: 'right', expr: FACE.kennel[1] },
      { t: B.ask - 0.06, cam: 'C1', pose: 'idle', face: 'right', expr: 'wink' },
    ] });
}

// ---------------- vo: the six lines (Kokoro af_bella 1.3x), then each pause inside a line cut to 0.15 s ----------------
if (MODE === 'vo') {
  const KOK = path.resolve(process.argv[3]), VO = path.resolve(process.argv[4]), RAW = path.join(VO, 'raw');
  fs.mkdirSync(RAW, { recursive: true }); fs.writeFileSync(path.join(VO, 'lines.json'), JSON.stringify(LINES, null, 1));
  if (RN) cp.execFileSync('python3', [path.join(__dirname, '..', 'friends_reel', 'vo_friends_zh.py'), KOK, RAW, 'zf_073', String(SPEED)], { stdio: 'inherit', env: Object.assign({}, process.env, { VO_LINES: path.join(__dirname, 'vo_bakery_v2b_zh.json') }) });
  else cp.execFileSync('python3', [path.join(__dirname, '..', 'friends_reel', 'vo_friends.py'), KOK, RAW, 'af_bella', String(SPEED)], { stdio: 'inherit', env: Object.assign({}, process.env, { VO_LINES: path.join(VO, 'lines.json') }) });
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
    // the game's falling snow overlay (.wxfx.snow: dense specks) is hidden (3 Dec 2026, owner: "the snow falling can be snowflakes and less
    // frequent"); the build draws a few crayon snowflakes instead, each placed by the frame's time
    css: '#view .wxfx{display:none!important}',
    propSel: { stall: '#fsStallG' },
    layoutPoses: process.env.POSES ? JSON.parse(process.env.POSES) : [['idle', null], ['happy', null], ['sit', null], FACE.why, FACE.one, ['idle', 'hearts'], FACE.kennel, ['idle', 'wink']],
    setup: async (t, ev) => {
      const f = {};
      // RedNote: the game switched to Simplified Chinese and reloaded with the save (as tier_reel/capture_tier.js), so every word it draws (the
      // stall's painted words too) is the game's own zh-Hans
      if (RN) {
        await ev((l) => { window.__paw.S.lang = l; window.__paw.saveNow(); const K = 'pawhaven_prefs_v1'; let pr = {}; try { pr = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { pr = {}; } pr.lang = l; localStorage.setItem(K, JSON.stringify(pr)); }, 'zh-Hans');
        await t.reloadKeepingSave(); await t.p.waitForSelector('#tContinue'); await t.p.click('#tContinue'); await t.untilMode('yard'); await t.calm(); await t.lu();
        await ev(() => { const S = window.__paw.S; S.newsSeen = '9.99'; S.wbPend = null; S.awayGiftISO = ''; S.backISO = ''; window.__paw.saveNow(); }); await t.p.waitForTimeout(900);
        await ev(() => { for (let i = 0; i < 5; i++) { const m = document.getElementById('modal'); if (!m || m.hidden) break; const x = m.querySelector('.panel .x'); if (x) x.click(); else break; } });
        f.lang = await ev(() => document.documentElement.lang); if (f.lang !== 'zh-Hans') throw new Error('the game is in ' + f.lang);
        f.jst = await ev(() => window.__paw.rh.jst()); if (f.jst !== DATE) throw new Error('the game date is ' + f.jst);
        f.layout = await ev(() => document.documentElement.dataset.layout); if (f.layout !== 'phone') throw new Error('the layout is ' + f.layout);
        // the cards' crayon face (LXGW WenKai) for the stall's painted words too
        const { RN_FONT_CSS } = require('../../../kids/endcard.js');
        await ev((href) => new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = ok; l.onerror = () => no(new Error('no ' + href)); document.head.appendChild(l); }), RN_FONT_CSS);
        await ev(() => document.fonts.load('700 20px "LXGW WenKai"', '冬日摊位面包师贝亚暖暖的零食'));
        if (!(await ev(() => document.fonts.check('700 20px "LXGW WenKai"', '冬日摊位面包师贝亚暖暖的零食')))) throw new Error('LXGW WenKai did not load in the game page');
      }
      f.stallItems = await ev(() => window.__paw.fest.items());
      for (const it of ITEMS) fs.writeFileSync(path.join(OUT, 'items', it.k + '.svg'), await ev((n) => window.PawArt.item(n), it.n));
      f.kennelSvg = await ev(() => window.PawArt.house('Gingerbread Kennel'));
      f.wx = await ev(() => [...document.querySelectorAll('#view .wxfx')].map((e) => e.className));
      return f;
    },
    endFacts: () => ({ painted: window.__painted, hidden: window.__hid.length, hiddenNamed: window.__hid.filter((n) => !/^(path|g|rect|circle|ellipse)$/.test(n)), wx: [...document.querySelectorAll('#view .wxfx')].map((e) => e.className) }),
    places: { square: { dress: async (ev, cams) => {
      const kennel = await ev(() => window.PawArt.house('Gingerbread Kennel'));
      // the stall's floating name chip reads fest.winter_stall in the game's language. RedNote: the stall's own painted words are drawn in English
      // in every language (world/pawart_world_b.js), so on the RedNote cut they are written in the game's own zh-Hans words (STALL_ZH), in the
      // game's zh hand font (--font-hand, game/css/50_i18n.css); any other Latin word on it stops the capture
      const ZHJ = JSON.parse(fs.readFileSync(path.join(DEV, 'game', 'i18n', 'zh-Hans.json'), 'utf8'));
      const chipName = RN ? ZHJ['fest.winter_stall'] : 'Winter Stall';
      const STALL_ZH = RN ? { 'Winter Stall': ZHJ['fest.winter_stall'], "Baker Bea's": ZHJ['fest.baker_bea'].replace(/：$/, ''), Warm: ZHJ['fest.winter_blurb'].slice(0, 3), treats: ZHJ['fest.winter_blurb'].slice(3, 5) } : null;
      const r = await ev(([cams, ART, kennel, chipName, STALL_ZH]) => {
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
        // Baker Bea's Winter Stall: alone, its drawn box filling ART (top, foot, middle), shown on C1 only
        const st = document.getElementById('fsStallG'), c = cams[0];
        st.setAttribute('data-cam', 'C1');
        // its floating name chip (the phone layout's "Winter Stall" label over it) is the game's UI, not the stall: hidden (the stall's own sign stays)
        const chips = [...st.children].filter((e) => !e.hasAttribute('aria-label') && K.bb(e).height < 25 && [...e.querySelectorAll('text')].some((q) => q.textContent.trim() === chipName));
        if (chips.length !== 1) throw new Error('the stall chip: ' + chips.length); const chip = chips[0]; chip.style.display = 'none'; hid.push('stall chip');
        // scaled about the middle of its foot so its drawn box fills ART (k is about 1.25)
        const painted = [];
        if (STALL_ZH) for (const q of st.querySelectorAll('text')) { if (q.closest('[style*="display: none"]')) continue; const w = q.textContent.trim();
          if (STALL_ZH[w]) { const w0 = q.getBBox().width, z0 = parseFloat(q.getAttribute('font-size') || getComputedStyle(q).fontSize);
            q.textContent = STALL_ZH[w]; q.style.fontFamily = "'LXGW WenKai'"; q.style.fontWeight = '700';
            const z = z0 * Math.min(0.82, w0 / q.getBBox().width); q.setAttribute('font-size', z.toFixed(2)); q.style.fontSize = z.toFixed(2) + 'px'; painted.push(w + ' > ' + STALL_ZH[w]); } else if (/[A-Za-z]/.test(w) && w !== 'C') throw new Error('an English word on the stall: ' + w); }   // C: the carob mugs' drawn letter, not a word
        window.__painted = painted;
        const b0 = K.ink(st), [wx, wy] = K.wpt(c, ART.x, ART.foot), k = (ART.foot - ART.top) / c.S / (b0[3] - b0[1]);
        st.setAttribute('transform', 'translate(' + wx.toFixed(2) + ' ' + wy.toFixed(2) + ') scale(' + k.toFixed(4) + ') translate(' + (-(b0[0] + b0[2]) / 2).toFixed(2) + ' ' + (-b0[3]).toFixed(2) + ')' + (st.getAttribute('transform') ? ' ' + st.getAttribute('transform') : ''));
        // the Gingerbread Kennel (PawArt.house, the game's own drawing) alone on the snow, on C2 only, fitted to the same box: its drawn box
        // measured, then its <svg> scaled and moved so that box's foot sits on ART.foot at ART.x and its top on ART.top
        const c2 = cams.find((q) => q.k === 'C2'), kg = K.fgSvg(kennel, c2, [0, 0], [480, 400], 'kennel'), ks = kg.querySelector('svg'), i0 = K.ink(kg);
        const X = +ks.getAttribute('x'), Y = +ks.getAttribute('y'), f = (ART.foot - ART.top) / c2.S / (i0[3] - i0[1]), [kx, ky] = K.wpt(c2, ART.x, ART.foot);
        ks.setAttribute('x', (kx - ((i0[0] + i0[2]) / 2 - X) * f).toFixed(3)); ks.setAttribute('y', (ky - (i0[3] - Y) * f).toFixed(3));
        ks.setAttribute('width', (+ks.getAttribute('width') * f).toFixed(3)); ks.setAttribute('height', (+ks.getAttribute('height') * f).toFixed(3));
        window.__hid = hid;
        return { hid: hid.length, gcol, stall0: b0, k, stall: K.ink(st), kennel: K.ink(kg), painted };
      }, [cams, ART, kennel, chipName, STALL_ZH]);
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
  need(FACTS.place.square.labels.includes(RN ? '面包师贝亚的冬日摊位' : "Baker Bea's Winter Stall") && /Town Square, day, snow, winter/.test(FACTS.place.square.scene), 'the Square on 2 Dec: ' + FACTS.place.square.scene);
  // the simple background: in C1 only the stall, in C2 only the kennel (no fountain, bench, planter, lamp, banner or easel left in the frame)
  need(Object.keys(FACTS.props.C1).join() === 'stall' && Object.keys(FACTS.props.C2).join() === 'fg:C2:kennel', 'the props left in the frame: ' + JSON.stringify(FACTS.props));
  need(FACTS.end.wx.join() === 'wxfx snow', 'the game\'s falling snow: ' + FACTS.end.wx);

  // ---- the words ----
  const PRICE = { carob: 8, cookies: 9, kennel: 900 };
  const NAME = { carob: ['Warm Carob Cup'], cookies: ['Snowflake Oat Cookies'], kennel: ['Gingerbread Kennel'] };
  // (3 Dec 2026: the slimmer card holds two lines a lesson; the same words as before, only re-broken)
  const LESSON = { carob: ['Carob only looks like cocoa.', 'Real chocolate is poison to dogs.'], cookies: ['Oats, egg and pumpkin, baked plain.', 'No macadamia nuts: they make dogs ill.'],
    kennel: ['A look, not a snack.', 'Wood all the way through.'] };
  const WHY = ['Nutmeg and other baking spices,', 'plus sugar or xylitol in some', 'recipes, can make dogs ill.'];
  const HOOK = { stop: 'Stop!', head: ['Gingerbread can make your dog ill.'], sub: 'Not these 2 treats!', label: 'Winter Stall' };
  const ASK = { head: 'Cup or cookies?', sub: 'Tell me below!' };
  const allText = [NAME, LESSON, WHY, HOOK, ASK, Object.values(PRICE).map((p) => p + ' coins'), 'No gingerbread'].map((x) => JSON.stringify(x)).join(' ');
  const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
  const defs = ITEMS.map((it) => { const s = fs.readFileSync(path.join(CAPS, 'items', it.k + '.svg'), 'utf8'); if (!/viewBox="0 0 64 64"/.test(s) || />\?<\/text>/.test(s)) throw new Error('no item drawing for ' + it.n);
    return `<symbol id="it_${it.k}" viewBox="0 0 64 64">${inner(s)}</symbol>`; }).join('');
  // the card (3 Dec 2026: slimmer, 216 px, so the stall can be bigger): Noodle's drawn box ends at y 1192, the card starts 32 px under him
  // RedNote: the card back to a comfortable 294 px (x 90..990), the subtitles under it in their own room
  const CARD = RN ? [90, 1223, 990, 1517] : [60, 1224, 850, 1440], SUBY = 1600, SUBROOM = [70, 1556, 1010, 1644], AVOID = RN ? [SUBROOM] : [];
  // text never touches text: gta_reel/build_gta.js inkApartCheck, widened from the lines of one text box to every two lines on the overlay
  // (a card's name and its lesson are two boxes): their drawn ink at least 12 px apart (card coordinates)
  const INK_JS = `
function inkApartCheck(root,gap){ const bad=[], n=(e,a)=>parseFloat(e.getAttribute(a)||0);
  const ts=[...root.querySelectorAll('#ov g[data-box]>text')].map((e)=>{ const k=inkOf(e.textContent,n(e,'font-size'),e.getAttribute('font-family')), x=n(e,'x'), y=n(e,'y'); return {s:e.textContent,l:x-k.L,r:x+k.R,t:y-k.A,b:y+k.D}; });
  for(let i=0;i<ts.length;i++) for(let j=i+1;j<ts.length;j++){ const a=ts[i], c=ts[j], g2=Math.max(c.l-a.r, a.l-c.r, c.t-a.b, a.t-c.b); if(g2<gap) bad.push('"'+a.s+'" and "'+c.s+'" '+g2.toFixed(1)+' px'); }
  return bad; }`;
  // ---- the snowflakes (3 Dec 2026, owner: "the snow falling can be snowflakes and less frequent") ----
  // The game's own crayon snowflake: wnFlake in dogs/pawart_dogs.js (the Snowflake Snood, the Very Ugly Sweater, the Snowflake Wings), three
  // crossing strokes with little V tips (wonky: uneven arms, one tip missing), drawn here in SVG as the game draws crayon on art: a white stroke over
  // its ink. 18 flakes, 32 to 64 px across, falling 34 to 58 px a second with a slow side sway and turn, each placed by the frame's time (no loop
  // seam: a flake leaves the frame before it comes back at the top). A flake fades out as it nears Noodle, the stall or the kennel, the card (and
  // its text): fully gone 10 px from their boxes, full again 50 px away, so a flake never crosses them.
  const rnd = ((a) => () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; })(20261203);
  // (RedNote: the stall and kennel fill more of the frame, so more flakes fall for about as many on screen as the English cut: FLN)
  const FLN = RN ? 46 : 18;
  const FL = Array.from({ length: FLN }, (_, i) => ({ x: 40 + ((i * 7) % FLN + 0.5) / FLN * 1000 + (rnd() - 0.5) * 40, y: rnd() * 2040, v: 34 + rnd() * 24, z: 16 + rnd() * 16,
    A: 18 + rnd() * 20, P: 4.5 + rnd() * 3, ph: rnd() * 6.283, a: rnd() * 60, w: (rnd() < 0.5 ? -1 : 1) * (8 + rnd() * 12), wonky: i % 4 === 1 ? 1 : 0 }));
  const flakeAt = (q, t) => ({ x: q.x + q.A * Math.sin(2 * Math.PI * t / q.P + q.ph), y: ((q.y + q.v * t) % 2040) - 60, a: q.a + q.w * t });
  const rectGap = (x, y, r) => Math.max(r[0] - x, x - r[2], r[1] - y, y - r[3], 0) === 0 ? -Math.min(x - r[0], r[2] - x, y - r[1], r[3] - y) : Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
  const FRM = FACTS.frames, PB = FRM.map((f) => Object.values(FACTS.props[f.cam]).map((q) => [(q[0] - f.x0) * f.S, (q[1] - f.y0) * f.S, (q[2] - f.x0) * f.S, (q[3] - f.y0) * f.S].map((v) => Math.round(v * 10) / 10)));
  const flakeOp = (fx, z, boxes) => { let o = 1; for (const r of boxes) { const d = rectGap(fx.x, fx.y, r) - z * 1.1; o = Math.min(o, Math.max(0, Math.min(1, (d - 10) / 40))); } return o * o * (3 - 2 * o); };
  // how many flakes show on each frame of the Reel (for the doc): in the frame and at least half there
  const shown = [], NR = Math.round(P.LOOP * 30);
  for (let n = 0; n < NR; n++) { const f = FRM[Math.min(n, FRM.length - 1)], t = n / 30 + 1e-4, bx = PB[Math.min(n, PB.length - 1)].concat([f.box, CARD], AVOID);
    shown.push(FL.filter((q) => { const p = flakeAt(q, t); return p.y > -q.z && p.y < 1920 + q.z && p.x > -q.z && p.x < 1080 + q.z && flakeOp(p, q.z, bx) >= 0.5; }).length); }
  console.log('snowflakes on screen: min', Math.min(...shown), 'max', Math.max(...shown), 'mean', (shown.reduce((a, b) => a + b, 0) / shown.length).toFixed(1));
  const SNOW_JS = `
const FL=${JSON.stringify(FL)}, PB=${JSON.stringify(PB)}, AVOID=${JSON.stringify(AVOID)};
const flakeAt=${flakeAt.toString()}, rectGap=${rectGap.toString()}, flakeOp=${flakeOp.toString()};
// wnFlake (dogs/pawart_dogs.js) in SVG: three strokes through the middle, a V near each tip; wonky arms uneven and one tip left off
function flakeD(cx,cy,z,an,wonky){ const A=wonky?[12,74,128]:[0,60,120], K=wonky?[[1,.7],[1.25,.85],[.8,1.1]]:[[1,1],[1,1],[1,1]], R=Math.PI/180; let d='';
  A.forEach((a,i)=>{ const u=[Math.cos((a+an)*R),Math.sin((a+an)*R)], e0=[cx-u[0]*z*K[i][0],cy-u[1]*z*K[i][0]], e1=[cx+u[0]*z*K[i][1],cy+u[1]*z*K[i][1]];
    d+='M'+f2(e0[0])+' '+f2(e0[1])+'L'+f2(e1[0])+' '+f2(e1[1]);
    [[e1,1],[e0,-1]].forEach(([e,sg],j)=>{ if(wonky&&i===1&&j) return; const m=[e[0]-u[0]*sg*z*.32,e[1]-u[1]*sg*z*.32], v=[-u[1]*z*.24,u[0]*z*.24];
      d+='M'+f2(m[0]+v[0])+' '+f2(m[1]+v[1])+'L'+f2(e[0]-u[0]*sg*z*.08)+' '+f2(e[1]-u[1]*sg*z*.08)+'L'+f2(m[0]-v[0])+' '+f2(m[1]-v[1]); }); });
  return d; }
function snowflakes(t, N, fade){ const n=Math.min(N.n,PB.length-1), boxes=PB[n].concat([N.box, CARD], AVOID); let s='';
  for(const q of FL){ const p=flakeAt(q,t); if(p.y<-q.z-10||p.y>1930+q.z) continue; const o=flakeOp(p,q.z,boxes)*fade; if(o<=0.01) continue;
    const d=flakeD(p.x,p.y,q.z,p.a,q.wonky), w=Math.max(2.6,q.z*.17);
    s+='<g opacity="'+o.toFixed(3)+'"><path d="'+d+'" fill="none" stroke="'+PEN+'" stroke-opacity=".55" stroke-width="'+f2(w+3)+'" stroke-linecap="round" stroke-linejoin="round"/><path d="'+d+'" fill="none" stroke="#FFFFFF" stroke-width="'+f2(w)+'" stroke-linecap="round" stroke-linejoin="round"/></g>'; }
  return s; }`;
  const pageJs = INK_JS + SNOW_JS + `
const CARD=${JSON.stringify(CARD)}, NAME=${JSON.stringify(NAME)}, LESSON=${JSON.stringify(LESSON)}, PRICE=${JSON.stringify(PRICE)}, WHY=${JSON.stringify(WHY)}, HOOK=${JSON.stringify(HOOK)}, ASK=${JSON.stringify(ASK)};
function paw(cx, cy, r, fill){ const e=(dx,dy,rx,ry)=>'<ellipse cx="'+f2(cx+dx*r)+'" cy="'+f2(cy+dy*r)+'" rx="'+f2(rx*r)+'" ry="'+f2(ry*r)+'" fill="'+fill+'" stroke="'+PEN+'" stroke-width="3"/>';
  return e(0,0.28,0.5,0.4)+e(-0.52,-0.22,0.2,0.25)+e(-0.18,-0.5,0.2,0.25)+e(0.18,-0.5,0.2,0.25)+e(0.52,-0.22,0.2,0.25); }
// the left box of a card: a cream box with the drawing(s), a line under it (x 80..250)
const AX=80, AW=170, AH=144;
function artBox(inner, label){ const x=AX, y=CARD[1]+12, w=AW, h=AH;
  let m='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="22" fill="#FFF3CF" stroke="'+PEN+'" stroke-width="4"/>'+inner;
  if(label) m+=tbox(x, y+h+4, w, CARD[3]-(y+h+4)-10, [{s:label,size:fitS(label,34,w-8),fill:'#8A5A3C'}]);
  return m; }
function card(op, u, body){ const [x0,y0,x1,y1]=CARD, cx=(x0+x1)/2, cy=(y0+y1)/2, s=0.95+0.05*sm(u/0.22);
  return '<g opacity="'+f2(op)+'" transform="translate('+f2(cx)+' '+f2(cy)+') scale('+f2(s)+') translate('+f2(-cx)+' '+f2(-cy)+')"><rect data-apart="card" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" rx="30" fill="'+CREAM+'" stroke="'+PEN+'" stroke-width="7"/>'+body+'</g>'; }
// the right side: x 266..832; every two lines 12 px of clear paper apart (inkApartCheck): pitch = the size x 0.92 + 18
const RX=266, RW=566, PT=(z)=>z*0.92+18;
function review(k, lt){ const y0=CARD[1], y1=CARD[3];
  let m=artBox('<use href="#it_'+k+'" x="'+(AX+(AW-126)/2)+'" y="'+(y0+12+9)+'" width="126" height="126"/>', PRICE[k]+' coins');
  const nm=NAME[k].join(' ');
  m+=tbox(RX, y0+8, RW, 56, [{s:nm,size:Math.min(fitS(nm,48,RW-16),46),fill:RED}]);
  const L=LESSON[k], lz=Math.min.apply(null,L.map((s)=>fitS(s,36,RW-16))), ly=y0+66, lh=k==='kennel'?y1-ly-16:y1-ly-52;
  m+=tbox(RX, ly, RW, lh, L.map((s)=>({s,size:lz,pitch:PT(lz)})));
  // Noodle's five paws small along the card's foot
  if(k!=='kennel'){ const py=y1-26; for(let j=0;j<5;j++){ const u=lt-0.75-j*0.13, px=RX+RW/2+(j-2)*54; m+=u<0?paw(px,py,16,'#F2EAD8'):popG(paw(px,py,16,'#F6C945'),px,py,u,1); } }
  return m; }
window.overlay=function(t, b, lt, i, fade, N){
  const cop=fade*(i===0?1:sm((lt+0.06)/0.14)), u=i===0?1:lt+0.06;
  let m;
  if(b.k==='hook'){ // both treats on the card from the first frame (the payoff in frame 1); "Stop!" big and red
    const y0=CARD[1], ins='<use href="#it_carob" x="'+(AX+4)+'" y="'+(y0+12+2)+'" width="90" height="90"/><use href="#it_cookies" x="'+(AX+AW-94)+'" y="'+(y0+12+AH-92)+'" width="90" height="90"/>';
    const hz=fitS(HOOK.head[0],40,RW-16), sz=fitS(HOOK.sub,42,RW-16);
    const L=[{s:HOOK.stop,size:52,fill:RED,pitch:PT(52)}].concat(HOOK.head.map((s)=>({s,size:hz,pitch:PT(hz)}))).concat([{s:HOOK.sub,size:sz,fill:RED,pitch:PT(sz)}]);
    m=card(fade,1,artBox(ins,HOOK.label)+tbox(RX, y0+10, RW, CARD[3]-y0-20, L)); }
  else if(b.k==='why'){
    const y0=CARD[1], cx=AX+AW/2, cy=y0+12+AH/2, r=56;
    const sign='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#FFFDF7" stroke="'+RED+'" stroke-width="12"/><path d="M'+f2(cx-r*0.68)+' '+f2(cy+r*0.68)+'L'+f2(cx+r*0.68)+' '+f2(cy-r*0.68)+'" stroke="'+RED+'" stroke-width="12" stroke-linecap="round"/>';
    const wz=Math.min.apply(null,WHY.map((s)=>fitS(s,38,RW-16))), L=WHY.map((s)=>({s,size:wz,pitch:PT(wz)}));
    m=card(cop,u,artBox(popG(sign,cx,cy,lt-0.05,1),'No gingerbread')+tbox(RX, y0+10, RW, CARD[3]-y0-20, L)); }
  else if(b.k==='ask'){ m=linesCard(CARD, cop, [{s:ASK.head,size:fitS(ASK.head,76,560),pitch:84},{s:ASK.sub,size:fitS(ASK.sub,50,560),fill:RED}], true); }
  else m=card(cop,u,review({one:'carob',two:'cookies',kennel:'kennel'}[b.k],lt));
  return snowflakes(t, N, fade)+m; };
`;
  // kit.build defines window.frame after pageJs: wrap it once it exists, so every frame also checks that text never touches text
  const wrap = "\nsetTimeout(()=>{ const _f=window.frame; window.frame=function(t,N){ const e=_f(t,N); if(e) return e; const bad=inkApartCheck(document.getElementById('st'),12); return bad.length?'text touches text: '+bad.join('; '):''; }; },0);\n";
  const SOUND = { music: { place: 'fmarket', fest: 'winter', tune: 'xmas', time: 'day', weather: 'snow' },
    stingers: (P) => [{ at: P.B.one, name: 'coin', amount: 8 }, { at: P.B.two, name: 'coin', amount: 9 }, { at: P.B.kennel, name: 'coin', amount: 900 },
      { at: P.B.one + 0.75, name: 'xp' }, { at: P.B.two + 0.75, name: 'xp' }],
    ticks: (P) => [P.B.why + 0.06, P.B.ask + 0.06],
    events: (P) => [[Math.round((P.B.one + 0.75) * 30), 'paws'], [Math.round((P.B.two + 0.75) * 30), 'paws'], [Math.round(P.B.why * 30), 'no-sign pop']] };
  if (!RN) kit.build({ name: 'bakery_v2b', WORK, VO, CAPS, ROOT, ART_ROOT, VOJSON: LINES, P, CAMS, KEEP: {},
    blockAt: () => [CARD], floorY: 440, defs, pageJs: pageJs + wrap, allText,
    music: { place: 'fmarket', fest: 'winter', tune: 'xmas', time: 'day', weather: 'snow' },
    stingers: (P) => [{ at: P.B.one, name: 'coin', amount: 8 }, { at: P.B.two, name: 'coin', amount: 9 }, { at: P.B.kennel, name: 'coin', amount: 900 },
      { at: P.B.one + 0.75, name: 'xp' }, { at: P.B.two + 0.75, name: 'xp' }],
    ticks: (P) => [P.B.why + 0.06, P.B.ask + 0.06],
    events: (P) => [[Math.round((P.B.one + 0.75) * 30), 'paws'], [Math.round((P.B.two + 0.75) * 30), 'paws'], [Math.round(P.B.why * 30), 'no-sign pop']],
    mp4: path.join(OUT, 'doodle-doggo-gingerbread-v2b.mp4') });
  else buildRN({ WORK, VO, CAPS, ROOT, ART_ROOT, P, FACTS, ART_DEFS: defs, SNOW_JS, INK_JS, CARD, SUBY, SUBROOM, need, SOUND, mp4: path.join(OUT, 'doodle-doggo-gingerbread-v2b-rednote.mp4') });
}
// ---------------- cover: the Reel's designed covers (owner, 3 Dec 2026: both covers) ----------------
//   COVER=1 [REDNOTE=1] NODE_PATH=$(npm root -g) ONLY=layout POSES='[["happy",null]]' node build_v2b.js capture <main> <caps> > <caps>/layout.log
//   [REDNOTE=1] ART_ROOT=<main> CAPS=<caps> NODE_PATH=$(npm root -g) node build_v2b.js cover
// English: gingerbread-cover.jpg (1080 x 1920, every key thing inside y 250..1670, the profile grid's middle). RedNote: brand/rednote/
// rednote-28-gingerbread.jpg, the same design in Simplified Chinese (LXGW WenKai), the 3:4 middle (y 240..1680) of the 1080 x 1920 page.
// The picture: the Square simplified as in the Reel (the stall alone on snow; on RedNote with its painted words in the game's zh), Noodle happy.
if (MODE === 'cover') {
  const { chromium } = require('playwright');
  const { CENTRE_JS, SAFE_JS } = require('../centre_text.js');
  const { RN_FONT_CSS } = require('../../../kids/endcard.js');
  const ROOT = path.join(__dirname, '..', '..', '..', '..'), ART_ROOT = process.env.ART_ROOT ? path.resolve(process.env.ART_ROOT) : ROOT;
  const CAPS = path.resolve(process.env.CAPS), need = (ok, what) => { if (!ok) throw new Error('cover: ' + what); };
  if (!COVER) throw new Error('run the cover with COVER=1 (its framing)');
  const { W, H, PEN, PAPER, CREAM, RED } = kit;
  // Noodle's drawn box and the stall's, from the layout capture
  const lg = fs.readFileSync(path.join(CAPS, 'layout.log'), 'utf8'), mm = /layout C1 happy null (\[[^\]]+\])/.exec(lg); need(mm, 'no layout line for Noodle');
  const NBOX = JSON.parse(mm[1]), c1 = CAMS.C1, sp = JSON.parse(fs.readFileSync(path.join(CAPS, 'layout_props.json'), 'utf8')).C1.stall;
  need(sp && Object.keys(JSON.parse(fs.readFileSync(path.join(CAPS, 'layout_props.json'), 'utf8')).C1).join() === 'stall', 'only the stall in the picture');
  const SBOX = [(sp[0] - c1.x0) * c1.S, (sp[1] + c1.OY / c1.S) * c1.S, (sp[2] - c1.x0) * c1.S, (sp[3] + c1.OY / c1.S) * c1.S].map((v) => Math.round(v * 10) / 10);
  // the words: English, or the game's zh-Hans (checked) for RedNote
  const ZH = JSON.parse(fs.readFileSync(path.join(ART_ROOT, 'game', 'i18n', 'zh-Hans.json'), 'utf8')), EN = JSON.parse(fs.readFileSync(path.join(ART_ROOT, 'game', 'i18n', 'en.json'), 'utf8'));
  need(EN['data.food.warm_carob_cup.n'] === 'Warm Carob Cup' && EN['data.food.snowflake_oat_cookies.n'] === 'Snowflake Oat Cookies', 'the English names');
  need(ZH['data.food.warm_carob_cup.n'] === '暖暖角豆饮' && ZH['data.food.snowflake_oat_cookies.n'] === '雪花燕麦饼干' && ZH['data.food.sweet_potato_bones.tip'].includes('会让狗狗不舒服'), 'the zh names');
  const WD = RN ? { stop: '停！', head: '姜饼别给狗狗吃', small: '可能会让狗狗不舒服', give: '给它这2样吧', names: [ZH['data.food.warm_carob_cup.n'], ZH['data.food.snowflake_oat_cookies.n']] }
    : { stop: 'STOP!', head: 'No gingerbread for dogs', small: 'It can make them ill.', give: 'Give these 2 instead!', names: ['Warm Carob Cup', 'Snowflake Oat Cookies'] };
  const allW = Object.values(WD).flat().join(' ');
  if (/—|\bbreed(s|ing)?\b|\bsell|itch/i.test(allW)) throw new Error('a word the house rules ban');
  const RN_BAN = /https?:|www\.|\.app|\.com|@|instagram|youtube|tiktok|itch|微信|朋友圈|QQ|微博|抖音|小红书|WhatsApp|链接|网址|官网|二维码|扫码|下载|私信我|加我|主页链接|戳|发帖|发到|发布到|快拍|帖子|tag/i;
  if (RN) { const words = allW + lg; const m2 = RN_BAN.exec(words); if (m2) throw new Error('a RedNote word on the ban list: ' + m2[0]);
    need(/painted/.test(lg) && lg.includes('Winter Stall > 冬日摊位') && lg.includes("Baker Bea's > 面包师贝亚"), 'the stall\'s painted words in zh'); }
  const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
  const defs = ['carob', 'cookies'].map((k) => `<symbol id="it_${k}" viewBox="0 0 64 64">${inner(fs.readFileSync(path.join(CAPS, 'items', k + '.svg'), 'utf8'))}</symbol>`).join('');
  // the layout: the headline card, the stall, Noodle, the "give these" pill, the two treat tiles; the snowflakes in the open sky and snow
  const HEAD = [70, 250, 1010, 518], PILLY = 1360, TILES = [[70, 1426, 520, 1670], [560, 1426, 1010, 1670]];
  const page = `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Caveat:wght@700&display=swap" rel="stylesheet"><link href="${RN_FONT_CSS}" rel="stylesheet">
<style>html,body{margin:0;background:#fff}svg{display:block}</style>
<svg id="st" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><image id="bg" x="0" y="0" width="${W}" height="${H}" href="file://${path.join(CAPS, 'layout_C1.png')}"/><g id="ov"></g></svg>
<script>
${CENTRE_JS}
${SAFE_JS}
const F=${JSON.stringify(RN ? "'LXGW WenKai'" : 'Caveat')}, PEN='${PEN}', CREAM='${CREAM}', RED='${RED}', WD=${JSON.stringify(WD)}, HEAD=${JSON.stringify(HEAD)}, TILES=${JSON.stringify(TILES)}, PILLY=${PILLY};
const NBOX=${JSON.stringify(NBOX)}, SBOX=${JSON.stringify(SBOX)};
const f2=(x)=>(+x).toFixed(2);
function fitS(s,max,w){ let z=max; while(z>20){ const k=inkOf(s,z,F); if(k.L+k.R<=w) return z; z-=2; } return z; }
function tbox(x,y,w,h,L){ return '<g data-box><rect x="'+f2(x)+'" y="'+f2(y)+'" width="'+f2(w)+'" height="'+f2(h)+'" fill="none"/>'+centred(L,x+w/2,y+h/2,F).svg+'</g>'; }
function inkApartCheck(root,gap){ const bad=[], n=(e,a)=>parseFloat(e.getAttribute(a)||0);
  const ts=[...root.querySelectorAll('#ov g[data-box]>text')].map((e)=>{ const k=inkOf(e.textContent,n(e,'font-size'),e.getAttribute('font-family')), x=n(e,'x'), y=n(e,'y'); return {s:e.textContent,l:x-k.L,r:x+k.R,t:y-k.A,b:y+k.D}; });
  for(let i=0;i<ts.length;i++) for(let j=i+1;j<ts.length;j++){ const a=ts[i], c=ts[j], g2=Math.max(c.l-a.r, a.l-c.r, c.t-a.b, a.t-c.b); if(g2<gap) bad.push('"'+a.s+'" and "'+c.s+'" '+g2.toFixed(1)+' px'); }
  return bad; }
// the game's crayon snowflake (wnFlake, dogs/pawart_dogs.js), white over its ink
function flake(cx,cy,z,an,wonky){ const A=wonky?[12,74,128]:[0,60,120], K=wonky?[[1,.7],[1.25,.85],[.8,1.1]]:[[1,1],[1,1],[1,1]], R=Math.PI/180; let d='';
  A.forEach((a,i)=>{ const u=[Math.cos((a+an)*R),Math.sin((a+an)*R)], e0=[cx-u[0]*z*K[i][0],cy-u[1]*z*K[i][0]], e1=[cx+u[0]*z*K[i][1],cy+u[1]*z*K[i][1]];
    d+='M'+f2(e0[0])+' '+f2(e0[1])+'L'+f2(e1[0])+' '+f2(e1[1]);
    [[e1,1],[e0,-1]].forEach(([e,sg],j)=>{ if(wonky&&i===1&&j) return; const m=[e[0]-u[0]*sg*z*.32,e[1]-u[1]*sg*z*.32], v=[-u[1]*z*.24,u[0]*z*.24];
      d+='M'+f2(m[0]+v[0])+' '+f2(m[1]+v[1])+'L'+f2(e[0]-u[0]*sg*z*.08)+' '+f2(e[1]-u[1]*sg*z*.08)+'L'+f2(m[0]-v[0])+' '+f2(m[1]-v[1]); }); });
  const w=Math.max(2.6,z*.17); return '<g data-flake><path d="'+d+'" fill="none" stroke="'+PEN+'" stroke-opacity=".55" stroke-width="'+f2(w+3)+'" stroke-linecap="round" stroke-linejoin="round"/><path d="'+d+'" fill="none" stroke="#FFFFFF" stroke-width="'+f2(w)+'" stroke-linecap="round" stroke-linejoin="round"/></g>'; }
function draw(){ let m='';
  // a few snowflakes, each 28 px or more from every card, the stall and Noodle (placed, not faded)
  const FLK=[[150,150,26,10,0],[880,120,22,40,1],[540,96,18,20,0],[960,640,24,5,0],[110,700,20,33,1],[980,880,18,15,0],[90,1010,26,25,0],[985,1150,22,50,1],[150,1295,18,0,0],[930,1300,20,30,0]];
  for(const q of FLK) m+=flake(q[0],q[1],q[2],q[3],q[4]);
  // the headline card: a red crayon no-sign, STOP!, the line, the careful small line
  const [x0,y0,x1,y1]=HEAD, cx=x0+130, cy=(y0+y1)/2, r=82;
  m+='<g><rect data-apart="head" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" rx="36" fill="'+CREAM+'" stroke="'+PEN+'" stroke-width="7"/>';
  m+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#FFFDF7" stroke="'+RED+'" stroke-width="17"/><path d="M'+f2(cx-r*0.68)+' '+f2(cy+r*0.68)+'L'+f2(cx+r*0.68)+' '+f2(cy-r*0.68)+'" stroke="'+RED+'" stroke-width="17" stroke-linecap="round"/>';
  const tx=x0+250, tw=x1-tx-24, hz=fitS(WD.head,F.includes('Wen')?60:62,tw), sz=fitS(WD.small,F.includes('Wen')?36:40,tw), stz=F.includes('Wen')?70:76;
  m+=tbox(tx, y0+18, tw, y1-y0-36, [{s:WD.stop,size:stz,fill:RED,pitch:stz*0.92+22},{s:WD.head,size:hz,pitch:hz*0.92+20},{s:WD.small,size:sz,fill:'#8A7468'}])+'</g>';
  // the stall and Noodle as boxes for the gap check
  m+='<rect data-apart="stall" x="'+SBOX[0]+'" y="'+SBOX[1]+'" width="'+f2(SBOX[2]-SBOX[0])+'" height="'+f2(SBOX[3]-SBOX[1])+'" fill="none"/>';
  m+='<rect data-apart="Noodle" x="'+NBOX[0]+'" y="'+NBOX[1]+'" width="'+f2(NBOX[2]-NBOX[0])+'" height="'+f2(NBOX[3]-NBOX[1])+'" fill="none"/>';
  // give these instead
  m+=pill(WD.give, 540, PILLY, F.includes('Wen')?46:54, F, { fill:'#FFE3A1', padX:34, color:PEN }).replace('<g data-box','<g data-box data-apart="give"');
  // the two treats, each in its own white bubble: the game's drawing and its name
  ['carob','cookies'].forEach((k,i)=>{ const [a,b,c,d]=TILES[i], w=c-a;
    m+='<g><rect data-apart="tile'+i+'" x="'+a+'" y="'+b+'" width="'+w+'" height="'+(d-b)+'" rx="34" fill="#FFFFFF" stroke="'+PEN+'" stroke-width="7"/>';
    m+='<use href="#it_'+k+'" x="'+(a+w/2-72)+'" y="'+(b+10)+'" width="144" height="144"/>';
    m+=tbox(a+16, b+158, w-32, d-b-170, [{s:WD.names[i],size:fitS(WD.names[i],F.includes('Wen')?44:50,w-48),fill:RED}])+'</g>'; });
  document.getElementById('ov').innerHTML=m;
  // the checks: text centred, text 12 px apart, every card / tile / pill / the stall / Noodle 28 px apart, key things inside y 250..1670,
  // every snowflake 28 px from them
  const st=document.getElementById('st'), out=[];
  // every line's ink inside its own box (a centred block can still spill out of a box too small for it)
  st.querySelectorAll('#ov g[data-box]').forEach((g)=>{ const r=g.querySelector(':scope>rect'); if(!r) return; const n=(e,a)=>parseFloat(e.getAttribute(a)||0), bx=[n(r,'x'),n(r,'y'),n(r,'x')+n(r,'width'),n(r,'y')+n(r,'height')];
    g.querySelectorAll(':scope>text').forEach((e)=>{ const k=inkOf(e.textContent,n(e,'font-size'),e.getAttribute('font-family')), x=n(e,'x'), y=n(e,'y'); if(x-k.L<bx[0]-1||x+k.R>bx[2]+1||y-k.A<bx[1]-1||y+k.D>bx[3]+1) out.push('"'+e.textContent+'" spills out of its box'); }); });
  out.push(...centreCheck(st).map((x)=>'not centred: '+x), ...inkApartCheck(st,12).map((x)=>'text on text: '+x), ...apartCheck(st,28).map((x)=>'too close: '+x));
  for(const e of st.querySelectorAll('#ov [data-apart]')){ const k=e.getAttribute('data-apart'); if(k==='stall') continue; const r=e.getBoundingClientRect(); if(r.top<246||r.bottom>1674||r.left<56||r.right>1024) out.push('outside the key area: '+k+' '+[r.left,r.top,r.right,r.bottom].map(Math.round)); }
  const boxes=[...st.querySelectorAll('#ov [data-apart]')].map((e)=>e.getBoundingClientRect());
  for(const f of st.querySelectorAll('[data-flake]')){ const r=f.getBoundingClientRect(); for(const b of boxes){ const g=Math.max(b.left-r.right,r.left-b.right,b.top-r.bottom,r.top-b.bottom); if(g<28) out.push('a snowflake '+Math.round(g)+' px from a box at '+[r.left,r.top].map(Math.round)); } }
  return out; }
</script>`;
  (async () => {
    const exe = ['/opt/pw-browsers/chromium', '/opt/pw-browsers/chromium-1243/chrome-linux/chrome'].find((f) => fs.existsSync(f));
    const b = await chromium.launch({ executablePath: exe, args: ['--allow-file-access-from-files'] });
    const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.error('page error:', e.message));
    const pf = path.join(CAPS, 'cover_page.html'); fs.writeFileSync(pf, page); await p.goto('file://' + pf); await p.waitForLoadState('networkidle');
    const fam = RN ? '700 40px "LXGW WenKai"' : '700 40px Caveat';
    await p.evaluate(([f, t]) => document.fonts.load(f, t), [fam, allW]);
    if (!(await p.evaluate(([f, t]) => document.fonts.check(f, t), [fam, allW]))) throw new Error('the font did not load');
    await p.evaluate(() => document.fonts.ready); await p.evaluate(() => new Promise((r) => { const i = document.getElementById('bg'); const im = new Image(); im.onload = r; im.src = i.getAttribute('href'); }));
    const bad = await p.evaluate(() => draw()); if (bad.length) throw new Error('cover checks: ' + bad.join(' | '));
    console.log('cover checks pass; Noodle', JSON.stringify(NBOX), 'stall', JSON.stringify(SBOX));
    const file = RN ? path.join(ROOT, 'brand', 'rednote', 'rednote-28-gingerbread.jpg') : path.join(__dirname, 'gingerbread-cover.jpg');
    await p.screenshot({ path: file, type: 'jpeg', quality: 92, ...(RN ? { clip: { x: 0, y: 240, width: W, height: 1440 } } : {}) });
    fs.unlinkSync(pf); await b.close(); console.log('wrote', file);
  })().catch((e) => { console.error(e); process.exit(1); });
}

// ---------------- the RedNote cut's build (REDNOTE=1) ----------------
// dec_kit.js build() made for RedNote (the kit's own build stays as it is): LXGW WenKai, no safe zone (a 50 px margin), the game's zh-Hans words,
// Noodle's Mandarin lines with subtitles (at most 14 characters), the RedNote end card centred on (540, 960), the RedNote ban list on every word.
function buildRN(c) {
  const { chromium } = require('playwright');
  const { CENTRE_JS, SAFE_JS } = require('../centre_text.js');   // centred, pill, centreCheck, apartCheck (safeCheck is not used: no safe zone)
  const { ENDCARD_JS, RN_FONT_CSS } = require('../../../kids/endcard.js');
  const { checkFrames } = require('../frozen_clock.js');
  const { FPS, W, H, PEN, PAPER, CREAM, RED } = kit;
  const { WORK, VO, CAPS, P, FACTS, need, SOUND, CARD, SUBY, SUBROOM } = c, { beats: BEATS, LOOP, T, NF, NCAP } = P;
  for (const d of ['f', 'stills']) fs.mkdirSync(path.join(WORK, d), { recursive: true });
  // ---- the game's zh-Hans words (game/i18n/zh-Hans.json); the build stops if one changed ----
  const ZH = JSON.parse(fs.readFileSync(path.join(c.ART_ROOT, 'game', 'i18n', 'zh-Hans.json'), 'utf8'));
  const mustZ = (k, v) => need(ZH[k] === v, 'the zh-Hans text ' + k + ' is ' + JSON.stringify(ZH[k]) + ', not ' + JSON.stringify(v));
  mustZ('data.food.warm_carob_cup.n', '暖暖角豆饮'); mustZ('data.food.snowflake_oat_cookies.n', '雪花燕麦饼干'); mustZ('data.houses.gingerbread_kennel.n', '姜饼狗屋');
  mustZ('shell.coins_title', '金币'); mustZ('fest.winter_stall', '冬日摊位'); mustZ('fest.baker_bea', '面包师贝亚：'); mustZ('fest.winter_blurb', '暖暖的零食、冬天的衣服和装饰。');
  need(ZH['fest.label_bea_stall'].includes('winter {面包师贝亚的冬日摊位}'), 'the zh stall name');
  const COIN = ZH['shell.coins_title'];
  const NAME = { carob: ZH['data.food.warm_carob_cup.n'], cookies: ZH['data.food.snowflake_oat_cookies.n'], kennel: ZH['data.houses.gingerbread_kennel.n'] };
  const PRICE = { carob: '8' + COIN, cookies: '9' + COIN, kennel: '900' + COIN };
  // each card line is made of the game's own zh lesson: every clause (between the marks ，。：！？) is a piece of that lesson
  const SRCZ = { carob: ZH['data.food.warm_carob_cup.tip'], cookies: ZH['data.food.snowflake_oat_cookies.tip'], kennel: ZH['data.houses.gingerbread_kennel.note'] };
  const LESSON = { carob: ['角豆对狗狗是安全的，', '只是看起来像可可。', '巧克力里有狗狗受不了的可可碱。'], cookies: ['节日饼干里常常藏着夏威夷果，', '会让狗狗没力气、发抖，', '所以这里一颗都没有。'],
    kennel: ['只是好看，不能吃：', '里里外外都是木头。'] };
  for (const k of Object.keys(LESSON)) for (const l of LESSON[k]) for (const cl of l.split(/[，。：！？]/).filter(Boolean)) need(SRCZ[k].includes(cl), 'the zh line "' + l + '" is not the game\'s (' + k + ')');
  // the why card: the game's zh lessons (Sweet Potato Bones: 肉豆蔻和其他烘焙香料会让狗狗不舒服; Baked Pumpkin Wedges: 不放糖; Candy Corn Carrots: 木糖醇)
  const WHY = ['肉豆蔻和其他烘焙香料，', '还有有些配方里的糖或木糖醇，', '都会让狗狗不舒服。'];
  need(ZH['data.food.sweet_potato_bones.tip'].includes('肉豆蔻和其他烘焙香料会让狗狗不舒服') && ZH['data.food.baked_pumpkin_wedges.tip'].includes('不放糖') && ZH['data.food.candy_corn_carrots.tip'].includes('木糖醇'), 'the zh spice, sugar and xylitol lessons');
  const HOOK = { stop: '停！', head: '姜饼可能让狗狗生病。', sub: '给它这2样吧！', label: ZH['fest.winter_stall'] };
  const ASK = { head: '杯子还是饼干？', sub: '评论区告诉我' };   // the 👇: the card's red crayon arrow down
  // the capture: the game in zh-Hans, the stall's painted words in the game's zh words
  need(FACTS.lang === 'zh-Hans' && JSON.stringify(FACTS.end.painted) === JSON.stringify(["Baker Bea's > 面包师贝亚", 'Winter Stall > 冬日摊位', 'Warm > 暖暖的', 'treats > 零食']), 'the capture\'s language or the stall\'s words: ' + FACTS.lang + ' ' + JSON.stringify(FACTS.end.painted));
  // ---- the subtitles: each line of the voice in parts of at most 14 characters (marks not counted), each as long as its share of the line ----
  const VOJ = JSON.parse(fs.readFileSync(path.join(VO, 'vo.json'), 'utf8')), VOD = VOJ.dur;
  for (const k of Object.keys(LINES)) if (VOJ.text[k] !== LINES[k]) throw new Error('the vo dir is not made from vo_bakery_v2b_zh.json: ' + k);
  const SUBS_ZH = { hook: ['停！', '姜饼可能让狗狗生病。', '给它这两样吧！'], why: ['肉豆蔻和其他烘焙香料，', '还有有些配方里的糖或木糖醇，', '都会让狗狗不舒服。'],
    one: ['暖暖角豆饮！', '角豆只是看起来像可可，', '巧克力里有狗狗受不了的可可碱！'], two: ['雪花燕麦饼干！', '夏威夷果会让狗狗没力气、发抖，', '这里一颗都没有！'],
    kennel: ['那姜饼狗屋呢？', '只是好看，不能吃！'], ask: ['杯子还是饼干？', '评论区告诉我！'] };
  const bare = (x) => x.replace(/[，。！？：、\s]/g, ''), SUBS = [];
  for (const v of BEATS) { const parts = SUBS_ZH[v.k]; if (parts.join('') !== LINES[v.k]) throw new Error('the subtitles differ from the voice: ' + v.k);
    const wt = parts.map((x) => [...bare(x)].length + 1), sum = wt.reduce((a, b) => a + b, 0); let t0 = v.at;
    parts.forEach((x, i) => { const d = VOD[v.k] * wt[i] / sum, s2 = x.replace(/[，。、：]$/, '');
      if ([...bare(s2)].length > 14) throw new Error('a subtitle over 14 characters: ' + s2);
      SUBS.push({ a: t0, b: t0 + d + (i === parts.length - 1 ? 0.35 : 0), s: s2 }); t0 += d; }); }
  const allText = [Object.values(NAME), Object.values(PRICE), Object.values(LESSON), WHY, Object.values(HOOK), Object.values(ASK), SUBS.map((x) => x.s), '不吃姜饼', '治愈系蜡笔狗狗游戏', '搜 Doodle Doggo App'].flat(3).join(' ');
  // ---- RedNote anti-ban (README RedNote rule, REDNOTE.md): in our words, the voice, every word the captured game shows ----
  const RN_BAN = /https?:|www\.|\.app|\.com|@|instagram|youtube|tiktok|itch|微信|朋友圈|QQ|微博|抖音|小红书|WhatsApp|链接|网址|官网|二维码|扫码|下载|私信我|加我|主页链接|戳|发帖|发到|发布到|快拍|帖子|tag/i, RN_BAN2 = /INS|\bins\b/;
  { const all = allText + JSON.stringify(LINES) + JSON.stringify(FACTS.words) + JSON.stringify(FACTS.place) + JSON.stringify(FACTS.end.painted);
    for (const re of [RN_BAN, RN_BAN2]) { const m = re.exec(all); if (m) throw new Error('a RedNote word on the ban list: ' + m[0]); } }
  if (/—|\bbreed(s|ing)?\b|\bsell/i.test(allText)) throw new Error('a word the house rules ban');
  // ---- the capture ----
  const FR = FACTS.frames;
  need(/frozen page clock/.test(FACTS.clock) && FACTS.n === NCAP && FR.length === NCAP && FR.every((f, i) => f.n === i), 'the capture is not this timeline (' + FACTS.n + ' frames, want ' + NCAP + ')');
  for (const k of Object.keys(VOD)) need(FACTS.vo[k] === VOD[k], 'the capture is timed to another voice take: ' + k);
  need(JSON.stringify(FACTS.CAM) === JSON.stringify(CAMS), 'the capture was made with other cameras');
  for (const [pl, a, z, nd] of FACTS.draws) need(nd === 1, 'the game drew ' + pl + ' again during its take (frames ' + a + '..' + z + ')');
  if (T < 20 || T > 34) throw new Error('the Reel is ' + T.toFixed(2) + ' s');
  const MX = [50, 1030, 50, 1870];
  const gapPx = (a, b) => Math.max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3]);
  const fbox = (f, q) => [(q[0] - f.x0) * f.S, (q[1] - f.y0) * f.S, (q[2] - f.x0) * f.S, (q[3] - f.y0) * f.S];
  function sceneCheck(n) { const f = FR[Math.min(n, NCAP - 1)], tt = n / FPS + 1e-4, [l, t, r, b] = f.box;
    if (f.cam !== P.camAt(tt).name) return 'the frame is not from the camera of its beat';
    if (l < MX[0] || r > MX[1] || t < MX[2] || b > MX[3]) return 'Noodle outside the 50 px margin: ' + f.box;
    if (f.feet[1] < 440) return 'Noodle is not on the open snow: ' + f.feet;
    for (const [k, q] of Object.entries(FACTS.props[f.cam])) { const pb = fbox(f, q);
      const g = gapPx(f.box, pb); if (g < 28) return 'Noodle too close to ' + k + ' (' + Math.round(g) + ' px) ' + f.pose + ' ' + f.expr;
      for (const bl of [CARD, SUBROOM]) { const g2 = gapPx(bl, pb); if (g2 < 28) return 'a card or the subtitles too close to ' + k + ' (' + Math.round(g2) + ' px)'; } }
    return ''; }
  const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
  const LOGO_INNER = inner(fs.readFileSync(path.join(c.ROOT, 'brand', 'doodle-doggo-logo.svg'), 'utf8')).replace(/<rect width="900" height="280" fill="#FFF8EC"\/>/, '');
  const pageJs = `
const $=(i)=>document.getElementById(i);
const f2=(x)=>(+x).toFixed(2), cl=(x)=>Math.max(0,Math.min(1,x)), sm=(x)=>{x=cl(x);return x*x*(3-2*x);};
const F="'LXGW WenKai'", PEN='${PEN}', CREAM='${CREAM}', RED='${RED}', PAPER='${PAPER}';
function fitS(s,max,w){ let z=max; while(z>20){ const k=inkOf(s,z,F); if(k.L+k.R<=w) return z; z-=2; } return z; }
function tbox(x, y, w, h, L){ return '<g data-box><rect x="'+f2(x)+'" y="'+f2(y)+'" width="'+f2(w)+'" height="'+f2(h)+'" fill="none"/>'+centred(L, x+w/2, y+h/2, F).svg+'</g>'; }
function popK(u){ return u<0?0:u>=0.6?1:1-Math.exp(-u*9)*Math.cos(u*17); }
function popG(inner, cx, cy, u, op){ if(u<0) return ''; const k=popK(u); return '<g opacity="'+f2((op==null?1:op)*sm(u/0.08+0.3))+'"><g transform="translate('+f2(cx)+' '+f2(cy)+') scale('+k.toFixed(4)+') translate('+f2(-cx)+' '+f2(-cy)+')">'+inner+'</g></g>'; }
const CARD=${JSON.stringify(CARD)}, NAME=${JSON.stringify(NAME)}, PRICE=${JSON.stringify(PRICE)}, LESSON=${JSON.stringify(LESSON)}, WHY=${JSON.stringify(WHY)}, HOOK=${JSON.stringify(HOOK)}, ASK=${JSON.stringify(ASK)};
const BEATS=${JSON.stringify(BEATS)}, LOOP=${LOOP}, LOGO_INNER=${JSON.stringify(LOGO_INNER)}, MX=${JSON.stringify(MX)}, SUBS=${JSON.stringify(SUBS)}, SUBY=${SUBY};
${c.INK_JS}
${c.SNOW_JS}
function paw(cx, cy, r, fill){ const e=(dx,dy,rx,ry)=>'<ellipse cx="'+f2(cx+dx*r)+'" cy="'+f2(cy+dy*r)+'" rx="'+f2(rx*r)+'" ry="'+f2(ry*r)+'" fill="'+fill+'" stroke="'+PEN+'" stroke-width="3"/>';
  return e(0,0.28,0.5,0.4)+e(-0.52,-0.22,0.2,0.25)+e(-0.18,-0.5,0.2,0.25)+e(0.18,-0.5,0.2,0.25)+e(0.52,-0.22,0.2,0.25); }
// the card: x 90..990, y 1223..1517; the left box (x 112..332) with the drawing(s) and a line under it, the words on the right (x 352..968)
const AX=112, AW=220, AH=206, RX=352, RW=616, PT=(z)=>z*0.92+20;
function artBox(inner, label){ const x=AX, y=CARD[1]+20, w=AW, h=AH;
  let m='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="24" fill="#FFF3CF" stroke="'+PEN+'" stroke-width="4"/>'+inner;
  if(label) m+=tbox(x, y+h+6, w, CARD[3]-(y+h+6)-12, [{s:label,size:fitS(label,36,w-12),fill:'#8A5A3C'}]);
  return m; }
function card(op, u, body){ const [x0,y0,x1,y1]=CARD, cx=(x0+x1)/2, cy=(y0+y1)/2, s=0.95+0.05*sm(u/0.22);
  return '<g opacity="'+f2(op)+'" transform="translate('+f2(cx)+' '+f2(cy)+') scale('+f2(s)+') translate('+f2(-cx)+' '+f2(-cy)+')"><rect data-apart="card" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" rx="34" fill="'+CREAM+'" stroke="'+PEN+'" stroke-width="7"/>'+body+'</g>'; }
function review(k, lt){ const y0=CARD[1], y1=CARD[3];
  let m=artBox('<use href="#it_'+k+'" x="'+(AX+(AW-164)/2)+'" y="'+(y0+20+21)+'" width="164" height="164"/>', PRICE[k]);
  m+=tbox(RX, y0+14, RW, 66, [{s:NAME[k],size:fitS(NAME[k],56,RW-16),fill:RED}]);
  const L=LESSON[k], lz=Math.min.apply(null,L.map((s)=>fitS(s,38,RW-16))), ly=y0+88, lh=k==='kennel'?y1-ly-22:y1-ly-58;
  m+=tbox(RX, ly, RW, lh, L.map((s)=>({s,size:lz,pitch:PT(lz)})));
  if(k!=='kennel'){ const py=y1-32; for(let j=0;j<5;j++){ const u=lt-0.75-j*0.13, px=RX+RW/2+(j-2)*66; m+=u<0?paw(px,py,20,'#F2EAD8'):popG(paw(px,py,20,'#F6C945'),px,py,u,1); } }
  return m; }
function linesCard(box, op, L, arrow){ const [x0,y0,x1,y1]=box, w=x1-x0;
  let m='<rect data-apart="card" x="'+x0+'" y="'+y0+'" width="'+w+'" height="'+(y1-y0)+'" rx="34" fill="'+CREAM+'" stroke="'+PEN+'" stroke-width="7"/>';
  const tw=arrow?w-150:w; m+=tbox(x0+30, y0+18, tw-60, y1-y0-36, L);
  if(arrow){ const ax=x1-90, ay0=y0+60, ay1=y1-60; m+='<path d="M'+ax+' '+ay0+'C'+(ax+14)+' '+(ay0+50)+' '+(ax-12)+' '+(ay1-60)+' '+ax+' '+ay1+'M'+(ax-30)+' '+(ay1-34)+'L'+ax+' '+ay1+'L'+(ax+28)+' '+(ay1-36)+'" fill="none" stroke="'+RED+'" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'; }
  return '<g opacity="'+f2(op)+'">'+m+'</g>'; }
function overlay(t, b, lt, i, fade, N){
  const cop=fade*(i===0?1:sm((lt+0.06)/0.14)), u=i===0?1:lt+0.06; let m;
  if(b.k==='hook'){ const y0=CARD[1], ins='<use href="#it_carob" x="'+(AX+6)+'" y="'+(y0+20+6)+'" width="118" height="118"/><use href="#it_cookies" x="'+(AX+AW-124)+'" y="'+(y0+20+AH-122)+'" width="118" height="118"/>';
    const hz=fitS(HOOK.head,50,RW-16), sz=fitS(HOOK.sub,54,RW-16);
    m=card(fade,1,artBox(ins,HOOK.label)+tbox(RX, y0+14, RW, CARD[3]-y0-28, [{s:HOOK.stop,size:72,fill:RED,pitch:PT(72)},{s:HOOK.head,size:hz,pitch:PT(hz)},{s:HOOK.sub,size:sz,fill:RED,pitch:PT(sz)}])); }
  else if(b.k==='why'){ const y0=CARD[1], cx=AX+AW/2, cy=y0+20+AH/2, r=80;
    const sign='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#FFFDF7" stroke="'+RED+'" stroke-width="15"/><path d="M'+f2(cx-r*0.68)+' '+f2(cy+r*0.68)+'L'+f2(cx+r*0.68)+' '+f2(cy-r*0.68)+'" stroke="'+RED+'" stroke-width="15" stroke-linecap="round"/>';
    const wz=Math.min.apply(null,WHY.map((s)=>fitS(s,44,RW-16)));
    m=card(cop,u,artBox(popG(sign,cx,cy,lt-0.05,1),'不吃姜饼')+tbox(RX, y0+14, RW, CARD[3]-y0-28, WHY.map((s)=>({s,size:wz,pitch:PT(wz)})))); }
  else if(b.k==='ask'){ m=linesCard(CARD, cop, [{s:ASK.head,size:fitS(ASK.head,86,620),pitch:PT(86)+10},{s:ASK.sub,size:fitS(ASK.sub,58,620),fill:RED}], true); }
  else m=card(cop,u,review({one:'carob',two:'cookies',kennel:'kennel'}[b.k],lt));
  return snowflakes(t, N, fade)+m; }
window.frame=function(t, N){
  const end=t>=LOOP, fade=end?1-sm((t-LOOP)/0.22):1;
  let i=0; for(let j=0;j<BEATS.length;j++) if(t>=BEATS[j].at-0.06) i=j;
  const b=BEATS[i], lt=t-b.at; let ov='';
  if(fade>0){ ov=overlay(t, b, lt, i, fade, N);
    ov+='<rect data-apart="Noodle" x="'+N.box[0]+'" y="'+N.box[1]+'" width="'+f2(N.box[2]-N.box[0])+'" height="'+f2(N.box[3]-N.box[1])+'" fill="none"/>';
    // Noodle's words as subtitles, a cream pill under the card
    const su=SUBS.find((x)=>t>=x.a&&t<x.b); if(su){ const o=Math.min(sm((t-su.a)/0.08),sm((su.b-t)/0.08)); ov+=pill(su.s, 540, SUBY, fitS(su.s,56,900), F, { fill:CREAM, padX:30, op:(fade*o).toFixed(3) }).replace('<g data-box','<g data-box data-apart="sub"'); } }
  let ec=''; if(end) ec='<g opacity="'+f2(sm((t-LOOP-0.12)/0.3))+'"><rect width="${W}" height="${H}" fill="${PAPER}"/>'+endCardRN('tall',LOGO_INNER,{play:'搜 Doodle Doggo App'})+'</g>';
  $('ov').innerHTML=ov; $('ec').innerHTML=ec;
  // the RedNote end card centred on (540, 960)
  if(end){ const g=$('ec').querySelector('.endcard'), bb=g.getBBox(); g.setAttribute('transform','translate('+f2(540-(bb.x+bb.width/2))+' '+f2(960-(bb.y+bb.height/2))+')'); }
  const bad=centreCheck($('st')); if(bad.length) return 'not centred: '+bad.join('; ');
  const near=apartCheck($('st'),28); if(near.length) return 'too close: '+near.join('; ');
  const tt=inkApartCheck($('st'),12); if(tt.length) return 'text touches text: '+tt.join('; ');
  for(const e of $('ov').querySelectorAll('[data-apart],g[data-box]')){ const r=e.getBoundingClientRect(); if(!r.width) continue; let o=1; for(let p=e;p&&p.id!=='ov';p=p.parentNode) if(p.getAttribute('opacity')!=null) o*=+p.getAttribute('opacity'); if(o<=0.05) continue;
    if(r.right>MX[1]+4||r.left<MX[0]-4||r.top<MX[2]-4||r.bottom>MX[3]+4) return 'outside the 50 px margin: '+(e.getAttribute('data-apart')||'box')+' '+[r.left,r.top,r.right,r.bottom].map(Math.round); }
  if(end){ const r=$('ec').querySelector('.endcard').getBoundingClientRect(); if(r.left<50||r.right>1030||r.top<50||r.bottom>1870||Math.abs((r.left+r.right)/2-540)>2||Math.abs((r.top+r.bottom)/2-960)>2) return 'the RedNote end card is not centred in the frame: '+[r.left,r.top,r.right,r.bottom].map(Math.round); }
  if(!document.fonts.check('700 40px "LXGW WenKai"', '停姜饼')) return 'LXGW WenKai is not loaded';
  return ''; };
window.bg=async function(src){ const im=$('bg'); if(im.getAttribute('href')===src) return; const pre=new Image(); pre.src=src; await pre.decode(); im.setAttribute('href',src); await new Promise((r)=>requestAnimationFrame(()=>requestAnimationFrame(r))); };
`;
  const html = `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Andika:wght@700&family=Caveat:wght@700&display=swap" rel="stylesheet"><link href="${RN_FONT_CSS}" rel="stylesheet">
<style>html,body{margin:0;background:#fff}svg{display:block}</style>
<svg id="st" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${c.ART_DEFS}</defs>
<image id="bg" x="0" y="0" width="${W}" height="${H}"/><g id="ov"></g><g id="ec"></g></svg>
<script>
${CENTRE_JS}
${SAFE_JS}
${ENDCARD_JS}
${pageJs}
</script>`;
  return (async () => {
    const exe = ['/opt/pw-browsers/chromium', '/opt/pw-browsers/chromium-1243/chrome-linux/chrome'].find((f) => fs.existsSync(f));
    const b = await chromium.launch({ executablePath: exe, args: ['--allow-file-access-from-files'] });
    const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.error('page error:', e.message));
    const pageFile = path.join(WORK, `page_${process.pid}.html`); fs.writeFileSync(pageFile, html);
    await p.goto('file://' + pageFile); await p.waitForLoadState('networkidle');
    const zh = allText + ' 0123456789';
    await p.evaluate((txt) => Promise.all([document.fonts.load('700 40px "LXGW WenKai"', txt), document.fonts.load('700 40px Caveat', 'Doodle Doggo'), document.fonts.load('700 40px Andika', 'Doodle Doggo App')]), zh);
    if (!(await p.evaluate((txt) => document.fonts.check('700 40px "LXGW WenKai"', txt), zh))) throw new Error('LXGW WenKai did not load');
    await p.evaluate(() => document.fonts.ready); fs.unlinkSync(pageFile);
    console.log('T =', T.toFixed(2), 's (', LOOP.toFixed(2), 's before the end card ),', NF, 'frames; beats at', BEATS.map((v) => v.k + ' ' + v.at.toFixed(2) + ' (' + v.hold.toFixed(2) + ') ' + v.cam).join(', '));
    console.log('subtitles', SUBS.map((x) => x.s).join(' | '));
    const seq = (n) => 'file://' + path.join(CAPS, 'seq', 'f' + String(Math.min(n, NCAP - 1)).padStart(5, '0') + '.png');
    const one = async (fi, shot, file) => { const t = fi / FPS + 1e-4, N = FR[Math.min(fi, NCAP - 1)];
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
    const t0 = Date.now(), FD = path.join(WORK, 'f');
    let fr = [...Array(NF).keys()];
    if (process.env.FRAMES) { const [a, z] = process.env.FRAMES.split('-').map(Number); fr = fr.filter((f) => f >= a && f <= z); }
    for (const fi of fr) { await one(fi, true, path.join(FD, `f${String(fi).padStart(5, '0')}.png`)); if (fi % 100 === 0) console.log('frame', fi, '/', NF, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
    await b.close();
    console.log('all', NF, 'frames pass the checks');
    // ---- sound: as dec_kit.js build(): the game's music 11 dB under Noodle, its stingers, soft ticks; -16 LUFS ----
    const mixWav = path.join(WORK, 'mix.wav');
    if (!process.env.FRAMES || !fs.existsSync(mixWav)) {
      const st = SOUND.stingers(P).map((s) => Object.assign({}, s, { at: Math.max(0.02, s.at) }));
      const ab = await chromium.launch({ executablePath: exe, args: ['--autoplay-policy=no-user-gesture-required'] });
      const ap = await ab.newPage(); await ap.goto('about:blank'); await ap.addScriptTag({ path: path.join(c.ART_ROOT, 'mods', 'pawaudio.js') });
      const r = await ap.evaluate(async ([s, st, ctx]) => { const o = await window.PawAudio._render({ seconds: s, wav: true, vols: { master: 0.9, music: 0.8, ambience: 0 }, segments: [{ at: 0, ctx }], stingers: st }); return { wav: o.wav }; }, [T + 0.5, st, SOUND.music]);
      fs.writeFileSync(path.join(WORK, 'music.wav'), Buffer.from(r.wav, 'base64')); await ab.close();
      const ff = (args) => cp.execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args]);
      ff(['-f', 'lavfi', '-i', "aevalsrc='0.35*sin(2*PI*(900+500*t)*t)*exp(-t*45)':s=44100:d=0.12", path.join(WORK, 'tick.wav')]);
      const EV = SOUND.ticks(P).concat([LOOP + 0.15]), fx = path.join(WORK, 'fx.wav');
      ff([...EV.flatMap(() => ['-i', path.join(WORK, 'tick.wav')]), '-filter_complex', EV.map((a, i) => { const d = Math.round(a * 1000); return `[${i}:a]aformat=channel_layouts=mono,adelay=${d}|${d}[e${i}]`; }).join(';') + ';'
        + EV.map((_, i) => `[e${i}]`).join('') + `amix=inputs=${EV.length}:normalize=0,apad=whole_dur=${T.toFixed(2)},atrim=0:${T.toFixed(2)}[a]`, '-map', '[a]', '-ar', '44100', '-ac', '1', fx]);
      const voWav = path.join(WORK, 'voice.wav');
      ff([...BEATS.flatMap((v) => ['-i', path.join(VO, v.k + '.wav')]), '-filter_complex', BEATS.map((v, i) => { const d = Math.round(v.at * 1000); return `[${i}:a]aresample=44100,aformat=channel_layouts=mono,adelay=${d}|${d}[v${i}]`; }).join(';') + ';'
        + BEATS.map((_, i) => `[v${i}]`).join('') + `amix=inputs=${BEATS.length}:normalize=0,apad=whole_dur=${T.toFixed(2)},atrim=0:${T.toFixed(2)}[a]`, '-map', '[a]', '-ac', '1', voWav]);
      const lufs = (f, pre = '') => { const r = cp.spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', pre + 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; return +JSON.parse(r.slice(r.lastIndexOf('{'))).input_i; };
      const vI = lufs(voWav), mI = lufs(path.join(WORK, 'music.wav'), `atrim=0:${T.toFixed(2)},`), vG = -16 - vI, mG = -16 - 11 - mI;
      console.log('voice', vI.toFixed(1), 'LUFS, music', mI.toFixed(1), 'LUFS: gains', vG.toFixed(1), mG.toFixed(1), 'dB (music 11 dB under the voice)');
      const pre = path.join(WORK, 'premix.wav');
      ff(['-i', voWav, '-i', path.join(WORK, 'music.wav'), '-i', fx, '-filter_complex',
        `[0:a]aresample=44100,volume=${vG.toFixed(2)}dB,aformat=channel_layouts=stereo[v];[1:a]atrim=0:${T.toFixed(2)},afade=t=in:d=0.05,volume=${mG.toFixed(2)}dB,afade=t=out:st=${LOOP.toFixed(2)}:d=${(T - LOOP).toFixed(2)}[m];[2:a]volume=-12dB,aformat=channel_layouts=stereo[k];[m][k][v]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.5:level=false[a]`,
        '-map', '[a]', '-ar', '44100', pre]);
      const r2 = cp.spawnSync('ffmpeg', ['-hide_banner', '-i', pre, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, ln = JSON.parse(r2.slice(r2.lastIndexOf('{')));
      ff(['-i', pre, '-af', `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${ln.input_i}:measured_TP=${ln.input_tp}:measured_LRA=${ln.input_lra}:measured_thresh=${ln.input_thresh}:offset=${ln.target_offset}:linear=true,aresample=44100`, mixWav]);
    }
    cp.execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(FD, 'f%05d.png'), '-i', mixWav, '-map', '0:v', '-map', '1:a',
      '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', process.env.CRF || '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '192k',
      '-movflags', '+faststart', '-t', T.toFixed(3), c.mp4], { stdio: 'inherit' });
    const d = +cp.execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', c.mp4]).toString();
    console.log('wrote', c.mp4, d.toFixed(2) + ' s', (fs.statSync(c.mp4).size / 1e6).toFixed(1) + ' MB');
    // ---- checkFrames on every run between two beat cuts ----
    const fN = (t) => Math.round(t * FPS + 1e-4), events = SOUND.events(P);
    BEATS.slice(1).forEach((b2) => events.push([fN(b2.at - 0.06), 'cut, card']));
    for (const q of P.cues) events.push([fN(q.t), 'cue ' + Object.keys(q).filter((k) => k !== 't').map((k) => k + ' ' + q[k]).join(' ')]);
    for (const u of SUBS) events.push([fN(u.a) - 3, 'subtitle ' + u.s]);
    let bad = 0;
    for (let i = 0; i < BEATS.length; i++) { const a = fN(BEATS[i].at - 0.06) + 3, z = (i + 1 < BEATS.length ? fN(BEATS[i + 1].at - 0.06) : fN(LOOP)) - 2;
      const k = checkFrames(c.mp4, a, z); bad += k.doubled.length;
      const lab = k.jumps.map((j) => { const e = events.filter(([f]) => j >= f && j <= f + 12).map(([, s]) => s); return j + (e.length ? ' (' + e.join(', ') + ')' : ' (?)'); });
      console.log('checkFrames', BEATS[i].k, a + '..' + z, 'median', k.median, 'smallest', Math.min(...k.diffs.map((x) => x[1])), 'doubled', JSON.stringify(k.doubled), 'jumps', JSON.stringify(lab)); }
    console.log('runs:', bad ? bad + ' doubled frames to look at' : 'no doubled frames');
  })().catch((e) => { console.error(e); process.exit(1); });
}
module.exports = { plan, CAMS, LINES, KEYS };
