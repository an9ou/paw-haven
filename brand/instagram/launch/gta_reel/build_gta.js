// The 30 Nov 2026 "Grand Theft Sock" Reel: the owner's GTA 6 joke (script, shot table, hook scores, fact and IP notes: docs/marketing/GTA_REEL.md).
// English cut only, text only (no voice). The owner played GTA 6 for a few days and didn't post; meanwhile Noodle "started his own crime spree":
// GRAND THEFT SOCK. He sneaks along the fence under the yard's washing line, gets up on his hind legs and takes the real red sock off the line
// (slow motion), zooms off with it while a parody WANTED meter of crayon stars fills up, makes his guilty face (the game's own "oops"), and gets
// "MISSION COMPLETE: one (1) sock, +1 Bond". Then "Doodle Doggo: the only crime is cuteness.", the one ask and our standard end card for 2.5 s.
// A wholesome parody: our own words, our own fonts (Caveat, Andika), our own crayon cards; no logo, lettering, art, wording or sound of the game it
// jokes about (GTA_REEL.md, IP notes).
// Everything is from origin/main and the captures (capture_gta.js): the yard at the game's own DUSK (the "neon sunset": lavender to orange sky,
// the pink dusk tint), the washing line, the RED SOCK (the game's own drawing, taken off the line into Noodle's mouth; the peg stays), Noodle's
// poses and faces (PawArt.EXPR_LIST, PawArt.exprOk: curious "?", zoomies, guilty "oops", heart eyes). The game has no sock stealing and no
// missions: the WANTED meter, the mission pill and MISSION COMPLETE are a joke overlay on real game scenes.
// Every moving drawing is the game's own animation read off the FROZEN page clock (capture: 30 frames a loop at exactly 1000/30 ms); a run plays
// loop frame (n - its first frame) mod 30, the slow motion at 0.3 of that rate (every frame still moves: the hop, the sock's swing, the sway).
// Every frame: centreCheck(), safeCheck(), apartCheck() (../centre_text.js), words and key art inside x 60..850, y 270..1440, Noodle on the floor
// and 28 px clear of the scene's props (GROUND), the washing (HANG) and the line (LINE), measured on his real drawn outline (a raster of each
// drawing, row by row), except his mouth on the red sock in the grab: that contact is the joke. Every card 28 px clear of all of them.
// 1080 x 1920, 30 fps. Sound: the game's own music (mods/pawaudio.js: the yard at dusk, then the ball-play tune from the title on), the game's own
// sound effects (00_core.js SFX recipes), no voice. Also a silent copy (doodle-doggo-gta-joke-silent.mp4) for a trending sound added in the app.
//
//   git worktree add --detach <main> origin/main && cd <main> && node game/build.js && node game/harness.js merged
//   NODE_PATH=$(npm root -g) node brand/instagram/launch/gta_reel/capture_gta.js <main> <caps dir>
//   ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/gta_reel/build_gta.js <workdir>
//   ONLY=stills (TS=a,b,...), CHECK=1 (every frame's checks, no screenshots), FRAMES=a-b (re-render only frames a..b, then encode again with the
//   same sound), LOOSE=1 (stills only: print a failed check and go on), KEEP=1 (keep the frames after the encode).
const path = require('path'), fs = require('fs'), cp = require('child_process');
const { chromium } = require('playwright');
const { CENTRE_JS, SAFE_JS } = require('../centre_text.js');
const { ENDCARD_JS, handles, RN_FONT_CSS } = require('../../../kids/endcard.js');
const { checkFrames } = require('../frozen_clock.js');
const ROOT = path.join(__dirname, '..', '..', '..', '..'), OUT = __dirname;
const ART_ROOT = process.env.ART_ROOT ? path.resolve(process.env.ART_ROOT) : ROOT;
const WORK = path.resolve(process.argv[2] || 'gta_work');
const CAPS = path.resolve(process.env.CAPS || path.join(WORK, 'caps'));
fs.mkdirSync(path.join(WORK, 'f'), { recursive: true }); fs.mkdirSync(path.join(WORK, 'stills'), { recursive: true });
const FPS = 30, W = 1080, H = 1920, PEN = '#5B3D32', PAPER = '#FFF8EC', CREAM = '#FFFDF7', RED = '#D2473C';
// the parody's neon colours (our own palette, picked off the game's dusk: plum night, sunset pink and orange, a teal for contrast)
const PLUM = '#2E2146', PINK = '#FF6FAE', ORANGE = '#FFC46B', TEAL = '#5FE0CF';
// REDNOTE=1 (the owner, 30 Nov 2026): the RedNote cut. Every word in Simplified Chinese (vo_gta.json cards_zh) in LXGW WenKai, the game's zh-Hans word for
// Bond (亲密度, checked below); the full frame with a 50 px margin (no Instagram safe zone): everything in front, and each scene window with it, 85 px right
// (centred on x 540); the RedNote end card (the logo, 治愈系蜡笔狗狗游戏 and only "搜 Doodle Doggo App") centred at (540, 960); the same sound (mix.wav).
// ONLY=cover: the cover, its own design (English gta-cover.jpg 1080 x 1920; with REDNOTE=1 brand/rednote/rednote-27-gta-sock.jpg, its y 240..1680).
const RN = !!process.env.REDNOTE, RNX = RN ? 85 : 0, COVER = process.env.ONLY === 'cover';
const WJ = JSON.parse(fs.readFileSync(path.join(__dirname, 'vo_gta.json'), 'utf8')), WORDS = RN ? WJ.cards_zh : WJ.cards;

// ---- the facts, checked against main and the capture ----
const F = JSON.parse(fs.readFileSync(path.join(CAPS, 'facts.json'), 'utf8'));
const chk = (ok, what) => { if (!ok) throw new Error('capture fact: ' + what); };
chk(F.date === '2026-11-30', 'the page date is 30 Nov 2026');
chk(F.dog.name === 'Noodle' && F.dog.key === 'dachs', 'Noodle the Dachshund');
// no black or white dog as a subject: bb (chocolate), no white spotting (S/S), no merle (m/m), E/E
chk(F.dog.genes.B.join('') === 'bb' && F.dog.genes.S.join('') === 'SS' && F.dog.genes.M.join('') === 'mm', 'Noodle\'s coat is chocolate red (not black, not white)');
chk(F.scene.place === 'yard' && F.scene.mode === 'yard' && F.scene.vb === '0 0 1000 600', 'Noodle\'s own yard');
const SOCKP = F.sock.filter((x) => !x.peg);
chk(SOCKP.length === 3 && SOCKP.every((x) => x.m.join(',') === '1,0,0,1,0,0') && SOCKP.some((x) => x.fill === '#EAA0A1'), 'the red sock on the washing line (3 drawn pieces at dusk, in scene units)');
chk(F.sock.some((x) => x.peg), 'the red sock\'s peg (it stays on the line)');
for (const k of ['idle+curious', 'crouch+curious', 'dance+zoomies', 'walk+zoomies', 'sit+guilty', 'sit+hearts']) chk(F.exprOk[k] === true, 'the game\'s ' + k + ' face');
chk(['curious', 'zoomies', 'guilty', 'hearts'].every((x) => F.EXPR_LIST.includes(x)), 'PawArt.EXPR_LIST');
chk(F.en.bond === '+{n} Bond.' && F.en.guilty === 'Guilty' && F.en.zoomies === 'Zoomies', 'the game\'s words (+1 Bond, Guilty, Zoomies)');
const WORLD = fs.readFileSync(path.join(ART_ROOT, 'world', 'pawart_world_a.js'), 'utf8');
chk(WORLD.includes("const cl=t=>[250+338*t,216+Math.sin(Math.PI*t)*28]") && WORLD.includes('shirt(.18,C.blue);sock(.35,C.red);sock(.44,C.yellow);'), 'the yard\'s washing line (world/pawart_world_a.js)');
const DRAW = JSON.parse(fs.readFileSync(path.join(CAPS, 'draw.json'), 'utf8'));
for (const [k, d] of Object.entries(DRAW)) {
  if (d.vis.length !== 30 || d.step !== '1000/30 ms, frozen clock') throw new Error('the drawing ' + k + ' is not a 30-frame loop off the frozen clock');
  d.idx = d.vis.map((v) => { if (v.filter((x) => x === 1).length !== 1 || v.filter((x) => x === 0).length !== v.length - 1) throw new Error('the frame animation of ' + k + ' is not a step: ' + JSON.stringify(v)); return v.indexOf(1); });
}
const LOGO_INNER = fs.readFileSync(path.join(ROOT, 'brand', 'doodle-doggo-logo.svg'), 'utf8').trim().replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '').replace(/<rect width="900" height="280" fill="#FFF8EC"\/>/, '');
const SOCK_SVG = SOCKP.map((x) => x.html).join('');

// ---- the scenes (scene units: the yard's viewBox 0 0 1000 600) ----
// W: the yard at the game's own scale (3.556x, the visitor and sleepover window), Noodle on the open grass in front, the washing line above.
// G: closer (4.5x) along the fence, the washing line across the frame: one wide picture (x 290..585) the camera moves over.
// C: the close-up (6.1x) on Noodle's guilty face, reached by a quick zoom from G.
const SW = H / 540, SG = 4.5, SC = 4.5 * 1.35, GY0 = 35, GF = 350;   // G: Noodle's feet on the grass at scene y 350, just in front of the fence foot
// R: the grab, closer still (5.5x): the camera punches in, and at this size Noodle fits between the blue shirt and the yellow sock
const SR = 5.5, RY0 = 93, BITE = [372, 278], RX0 = BITE[0] - (450 + RNX) / SR;   // his mouth takes the red sock at the middle of its foot (its lower edge), 450 px across
// W: the frame at x0 268 (the picture is drawn from x 262, a little wider than the frame)
const SCN = RN ? { W: { x0: 240, y0: 60, s: SW, w: 1181 }, G: { x0: 280, y0: GY0, s: SG, w: 1373 } } : { W: { x0: 262, y0: 60, s: SW, w: 1102 }, G: { x0: 290, y0: GY0, s: SG, w: 1328 } };
// GROUND: the scene's own props, read off a unit grid of the dusk yard (scene units, x0 y0 x1 y1); the leaves and flowers are the grass's pattern.
const GROUND = { mailbox: [176, 252, 246, 347], bushL: [222, 386, 280, 413], stoneA: [226, 410, 277, 430], stoneC: [184, 388, 230, 406], bushR: [538, 336, 586, 360], dig: [468, 420, 570, 453], veg: [10, 437, 214, 585] };
// HANG: the washing and the pole; LINE: the clothesline itself (world/pawart_world_a.js: cl(t) = [250 + 338t, 216 + 28 sin(pi t)]), as short boxes
const HANG = { pole: [572, 145, 605, 341], shirtBlue: [285, 226, 335, 275], sockRed: [361, 236, 384, 280], sockYellow: [392, 238, 415, 282], towel: [433, 241, 486, 280], shirtPink: [509, 224, 559, 275] };
const LINE = {}; for (let i = 0; i < 16; i++) { const a = [250 + 338 * i / 16, 216 + 28 * Math.sin(Math.PI * i / 16)], b = [250 + 338 * (i + 1) / 16, 216 + 28 * Math.sin(Math.PI * (i + 1) / 16)];
  LINE['line' + i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]) - 1.5, Math.max(a[0], b[0]), Math.max(a[1], b[1]) + 1.5]; }
// the sock: where Noodle's mouth takes it (its toe, scene units), and its size in his mouth (the grab shot's 4.5 px a scene unit, in art units)
// the close-up: the face (scene units: x, and y for a sitting Noodle on the fence foot) and where it ends on screen
// K: the cover's camera (4.5x, the fence foot under the washing line, the sky above; the sock is in Noodle's mouth, so the line shows its peg)
const KX0 = 300;
const ZF = [480, GF - (186 - 118) * 2.52 / 4.5], ZTO = [566 + RNX, 1000];
const TOE = BITE, NZ0 = 2.52, SOCK_K = SR / NZ0;

// ---- the beats (seconds); text only, each card up long enough to read at a glance (owner, 13 Nov 2026: fast) ----
const BEATS = []; let at = 0;
const beat = (k, d, o) => { const b = Object.assign({ k, at, d }, o || {}); BEATS.push(b); at += d; return b; };
beat('hook', 2.8, { cam: 'W' }); beat('meanwhile', 2.0, { cam: 'W' }); beat('title', 1.3, { cam: 'G' }); beat('sneak', 2.0, { cam: 'G' });
beat('grab', 2.3, { cam: 'R' }); beat('getaway', 1.4, { cam: 'G' }); beat('guilty', 1.5, { cam: 'C' }); beat('payoff', 2.5, { cam: 'W' });
beat('closing', 2.1, { cam: 'W' }); beat('ask', 2.2, { cam: 'W' });
const LOOP = at, T = LOOP + 2.5, NF = Math.round(T * FPS), B = Object.fromEntries(BEATS.map((b) => [b.k, b]));
// the grab: the slow motion starts 0.25 s in, at 0.3 of the speed; the mouth reaches the sock at CONTACT (dog time), the sock is free after it
const SLOW = { from: 0.25, rate: 0.2 }, HOP = { up: 0.1, top: 0.06, down: 0.15 }; // dog-time seconds after the slow motion starts: rise, at the top, back down
const STARS = [B.grab.at + SLOW.from + (HOP.up + 0.05) / SLOW.rate, B.getaway.at + 0.15, B.getaway.at + 0.55, B.getaway.at + 0.95, B.guilty.at + 0.2];
if (T < 15 || T > 25) throw new Error('the Reel is ' + T.toFixed(2) + ' s, not 15..25');

// every word we show: no em dash, no "breed" (a verb here), no "sell", no itch.io; and none of the parodied game's own wording or names
const allText = JSON.stringify(WORDS) + ' 0123456789 ★';
if (/—|\bbreed(s|ing)?\b|\bsell|itch|%/i.test(allText)) throw new Error('a word the house rules ban');
if (/rockstar|grand theft auto|\bwasted\b|mission passed|respect|\bvice\b|pricedown|busted|侠盗猎车|任务成功|尊重|被捕|你死了/i.test(allText)) throw new Error('a word that copies the parodied game (IP notes)');
// RedNote anti-ban (README RedNote rule, REDNOTE.md): no link, domain, handle, QR, platform or app name, off-platform or posting word
const RN_BAN = /https?:|www\.|\.app|\.com|@|instagram|youtube|tiktok|itch|微信|朋友圈|QQ|微博|抖音|小红书|WhatsApp|链接|网址|官网|二维码|扫码|下载|私信我|加我|主页链接|戳|发帖|发到|发布到|快拍|帖子|tag/i, RN_BAN2 = /INS|\bins\b/;
if (RN) { for (const re of [RN_BAN, RN_BAN2]) { const m = re.exec(allText); if (m) throw new Error('a RedNote word on the ban list: ' + m[0]); }
  const ZH = JSON.parse(cp.execFileSync('git', ['-C', ART_ROOT, 'show', 'HEAD:game/i18n/zh-Hans.json'], { maxBuffer: 1 << 26 }).toString());
  if (ZH['garden.plus_bond'] !== '+{n}亲密度。' || WORDS.bond !== '+1亲密度') throw new Error('the game\'s zh word for Bond changed: ' + ZH['garden.plus_bond']); }

const html = `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Andika:wght@700&family=Caveat:wght@700&display=swap" rel="stylesheet">${RN ? `<link href="${RN_FONT_CSS}" rel="stylesheet">` : ''}
<style>html,body{margin:0;background:#fff}svg{display:block}[class$="-hl"]{display:none}</style>
<svg id="st" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs id="defs">
<symbol id="sock" overflow="visible">${SOCK_SVG}</symbol>
<path id="star" d="M0 -1L0.24 -0.33L0.95 -0.31L0.39 0.13L0.59 0.81L0 0.41L-0.59 0.81L-0.39 0.13L-0.95 -0.31L-0.24 -0.33Z"/>
</defs>
<g id="scn"><image id="bg_W" width="${SCN.W.w}" height="${H}" href="__BG_W__"/><image id="bg_G" width="${SCN.G.w}" height="${H}" href="__BG_G__"/><image id="bg_C" width="${W}" height="${H}" href="__BG_C__"/><image id="bg_R" width="${W}" height="${H}" href="__BG_R__"/>${COVER ? `<image id="bg_K" width="${W}" height="${H}" href="__BG_K__" visibility="hidden"/>` : ''}</g>
<g id="scnov"></g><g id="art"></g><g id="ov"></g><g id="ec"></g></svg>
<script>
${CENTRE_JS}
${SAFE_JS}
${ENDCARD_JS}
const NSV='http://www.w3.org/2000/svg', $=(i)=>document.getElementById(i), RN=${RN}, RNX=${RNX}, F=RN?"'LXGW WenKai'":'Caveat', AF=RN?F:'Andika';
let CX=455+RNX, BOUNDS=RN?[50,40,1030,1880]:[56,266,854,1444];   // the words' and key art's frame: Instagram's safe zone, or RedNote's full frame with a 50 px margin
const BEATS=${JSON.stringify(BEATS)}, B=${JSON.stringify(B)}, LOOP=${LOOP}, LOGO_INNER=${JSON.stringify(LOGO_INNER)}, HANDLES=${JSON.stringify(handles())}, WD=${JSON.stringify(WORDS)};
const SCN=${JSON.stringify(SCN)}, GROUND=${JSON.stringify(GROUND)}, HANG=${JSON.stringify(HANG)}, LINE=${JSON.stringify(LINE)}, SW=${SW}, SG=${SG}, SC=${SC}, GY0=${GY0};
const TILT=${process.env.TILT||14}, TOE=${JSON.stringify(TOE)}, SOCK_K=${SOCK_K}, SLOW=${JSON.stringify(SLOW)}, HOP=${JSON.stringify(HOP)}, STARS=${JSON.stringify(STARS)};
const IDX=${JSON.stringify(Object.fromEntries(Object.entries(DRAW).map(([k, d]) => [k, d.idx])))};
const C_=${JSON.stringify({ PEN, PAPER, CREAM, RED, PLUM, PINK, ORANGE, TEAL })};
const f2=(x)=>(+x).toFixed(2), cl=(x)=>Math.max(0,Math.min(1,x)), sm=(x)=>{x=cl(x);return x*x*(3-2*x);}, lerp=(a,b,u)=>a+(b-a)*u;
const back=(x)=>{ x=cl(x); const c=1.7; return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2); };
// the camera of the moment: scene units to px = (u - X0) * S
let X0=268, Y0=60, S_=SW, CAM='W';
const px=(u)=>(u-X0)*S_, py=(u)=>(u-Y0)*S_;
const box=(b)=>({l:px(b[0]), t:py(b[1]), r:px(b[2]), b:py(b[3])});
const inFrame=(k)=>{ const c={l:Math.max(0,k.l),t:Math.max(0,k.t),r:Math.min(${W},k.r),b:Math.min(${H},k.b)}; return c.r>c.l&&c.b>c.t?c:null; };
const gap=(r,k)=>Math.max(k.l-r.right, r.left-k.r, k.t-r.bottom, r.top-k.b);
// ---- the game's drawings: each captured SVG split into its ground shadow and its three keyframes (a symbol each), measured once ----
const DR={}, SIL={}, ANCH={};
async function initDrawings(DRAW){ const defs=$('defs'), P=new DOMParser();
  for(const [k,d] of Object.entries(DRAW)){ const doc=P.parseFromString(d.svg,'image/svg+xml'), root=doc.documentElement, outer=root.firstElementChild;
    const frames=[...outer.children].filter((e)=>/\\bpa-d-f\\d\\b/.test(e.getAttribute('class')||'')), shadow=[...outer.children].filter((e)=>!frames.includes(e));
    if(frames.length!==3) throw new Error(k+' has '+frames.length+' keyframes');
    const tr=outer.getAttribute('transform'), wrap=(s)=>tr?'<g transform="'+tr+'">'+s+'</g>':s, ser=(e)=>new XMLSerializer().serializeToString(e);
    const mk=(id,s)=>{ const sy=document.createElementNS(NSV,'symbol'); sy.setAttribute('id',id); sy.setAttribute('overflow','visible'); sy.innerHTML=s; defs.appendChild(sy); };
    mk('sh_'+k, wrap(shadow.map(ser).join('')));
    frames.forEach((e,i)=>{ const c=e.cloneNode(true); c.removeAttribute('style'); c.setAttribute('class',(c.getAttribute('class')||'').replace(/\\bpa-d-f\\d\\b/,'')); mk('fr_'+k+'_'+i, wrap(ser(c))); });
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(let i=0;i<3;i++){ const u=document.createElementNS(NSV,'use'); u.setAttribute('href','#fr_'+k+'_'+i); $('art').appendChild(u); const b=u.getBBox(); u.remove(); x0=Math.min(x0,b.x); y0=Math.min(y0,b.y); x1=Math.max(x1,b.x+b.width); y1=Math.max(y1,b.y+b.height); }
    DR[k]={x0,y0,x1,y1};
    // the drawn outline of each keyframe (without its ground shadow: that is checked as its own box), row by row: a raster at 3 px an art unit, rows of 1 art unit, [left, right]
    SIL[k]=[]; const K=3;
    for(let i=0;i<3;i++){ const d2=P.parseFromString(d.svg,'image/svg+xml'), r2=d2.documentElement;
      r2.querySelectorAll('[class]').forEach((e)=>{ const m=/\\bpa-d-f(\\d)\\b/.exec(e.getAttribute('class')); if(m) e.setAttribute('style',+m[1]===i?'opacity:1':'display:none'); });
      [...r2.firstElementChild.children].filter((e)=>!/\\bpa-d-f\\d\\b/.test(e.getAttribute('class')||'')).forEach((e)=>e.setAttribute('style','display:none'));
      r2.setAttribute('width',240*K); r2.setAttribute('height',200*K); r2.setAttribute('xmlns',NSV);
      const im=new Image(); await new Promise((ok,no)=>{ im.onload=ok; im.onerror=()=>no(new Error('raster '+k)); im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(r2)); });
      const c=document.createElement('canvas'); c.width=240*K; c.height=200*K; const g=c.getContext('2d'); g.drawImage(im,0,0); const a=g.getImageData(0,0,c.width,c.height).data, rows=[];
      for(let y=0;y<200;y++){ let l=1e9,r=-1e9; for(let yy=y*K;yy<(y+1)*K;yy++) for(let x=0;x<c.width;x++) if(a[(yy*c.width+x)*4+3]>24){ if(x<l) l=x; break; }
        for(let yy=y*K;yy<(y+1)*K;yy++) for(let x=c.width-1;x>=0;x--) if(a[(yy*c.width+x)*4+3]>24){ if(x>r) r=x; break; }
        rows.push(l<=r?[l/K,(r+1)/K]:null); }
      SIL[k].push({rows, alpha:a, w:c.width}); } }
  return Object.fromEntries(Object.entries(DR).map(([k,b])=>[k,[b.x0,b.y0,b.x1,b.y1].map(Math.round).join(',')])); }
// the mouth (art units) of every keyframe of the drawings that carry the sock: read by eye on keyframe 0 (a unit grid), then followed into
// keyframes 1 and 2 by matching the head's raster (the head moves a few units between keyframes)
const MOUTH0={ noodle_dance_zoomies_right:[165,89], noodle_walk_zoomies_right:[220,131], noodle_sit_guilty_right:[205,118], noodle_sit_hearts_right:[205,118], noodle_happy_right:[222,129], noodle_idle_curious_right:[224,138] };
function initAnchors(){ const K=3, out={};
  for(const [k,a0] of Object.entries(MOUTH0)){ const S0=SIL[k][0], w=S0.w, bx=[Math.round((a0[0]-30)*K),Math.round((a0[1]-26)*K),Math.round((a0[0]+12)*K),Math.round((a0[1]+12)*K)];
    const A=(s,x,y)=>(x<0||y<0||x>=w||y>=200*K)?0:s.alpha[(y*w+x)*4+3];
    ANCH[k]=[a0.slice()]; out[k]=[a0.join(',')];
    for(let i=1;i<3;i++){ const S1=SIL[k][i]; let best=[1e18,0,0];
      const cost=(dx,dy)=>{ let c=0; for(let y=bx[1];y<bx[3];y+=1) for(let x=bx[0];x<bx[2];x+=1) c+=Math.abs(A(S0,x,y)-A(S1,x+dx,y+dy)); return c; };
      for(let dy=-14*K;dy<=14*K;dy+=K) for(let dx=-14*K;dx<=14*K;dx+=K){ const c=cost(dx,dy); if(c<best[0]) best=[c,dx,dy]; }
      const c0=best.slice(); for(let dy=c0[2]-K;dy<=c0[2]+K;dy++) for(let dx=c0[1]-K;dx<=c0[1]+K;dx++){ const c=cost(dx,dy); if(c<best[0]) best=[c,dx,dy]; }
      ANCH[k].push([a0[0]+best[1]/K, a0[1]+best[2]/K]); out[k].push(ANCH[k][i].map((v)=>v.toFixed(2)).join(',')); } }
  return out; }
const kf=(k,t,s)=>IDX[k][((Math.floor((t-s)*30+1e-3)%30)+30)%30];
// a dog: drawing k, keyframe i, its art point (ax, ay) placed on (X, Y) px at scale z; lift: px up (a hop; the shadow stays on the ground);
// it breathes and sways a little all the time (nt: its own clock), so no two frames are alike. sock: the red sock in its mouth { th: degrees }
function dogG(k, i, ax, ay, X, Y, z, o){ o=o||{}; const d=DR[k], tx=X-ax*z, ty=Y-ay*z, feet=ty+186*z, cx=tx+(d.x0+d.x1)/2*z, NT=o.nt||0, lift=o.lift||0;
  const br=1+0.02*Math.sin(NT*5.2), sw=1.4*Math.sin(NT*2.6+Math.PI/8);
  const lean='translate('+f2(cx)+' '+f2(feet)+') rotate('+f2(sw)+') scale('+f2(2-br)+' '+br.toFixed(4)+') translate('+f2(-cx)+' '+f2(-feet)+')';
  let sock=''; if(o.sock){ const A=ANCH[k]?ANCH[k][i]:null; if(!A) throw new Error('no mouth for '+k);
    sock='<g data-sock="1" transform="translate('+f2(A[0])+' '+f2(A[1])+') rotate('+f2(o.sock.th)+') scale('+(SOCK_K*(o.sock.k||1)).toFixed(4)+' '+((o.sock.flip?-1:1)*SOCK_K*(o.sock.k||1)).toFixed(4)+') translate('+(-TOE[0])+' '+(-TOE[1])+')"><use href="#sock"/></g>'; }
  const tilt=o.tilt?'<g transform="rotate('+f2(o.tilt)+' '+f2(X)+' '+f2(Y)+')">':'<g>';   // the grab: he stretches up, the drawing (not its ground shadow) turned about his mouth
  return '<g data-apart="Noodle" data-dog="'+k+'" data-kf="'+i+'" data-feet="'+f2(feet)+'" opacity="'+f2(o.op==null?1:o.op)+'"><g transform="translate(0 '+f2(-lift)+')"><g transform="'+lean+'"><g class="dz" transform="translate('+f2(tx)+' '+f2(ty+lift)+') scale('+z.toFixed(4)+')"><use href="#sh_'+k+'"/></g>'+tilt+'<g class="dz" transform="translate('+f2(tx)+' '+f2(ty)+') scale('+z.toFixed(4)+')"><use href="#fr_'+k+'_'+i+'"/>'+sock+'</g></g></g></g></g>'; }
// placing by the feet: the drawing's box centred on cx, its feet (art y 186) on y = feet
const atFeet=(k,cx,feet,z)=>{ const d=DR[k]; return [(d.x0+d.x1)/2, 186, cx, feet, z]; };
function fitS(s,max,w,fam){ let z=max; while(z>20){ const k=inkOf(s,z,fam||F); if(k.L+k.R<=w) return z; z-=2; } return z; }
// a cream crayon card (the owner's own voice: the hook, the closing line, the ask), its text block centred in it
function card(o, top, op){ const W0=o.w||790, x0=CX-W0/2, L=[];
  (o.lines||[]).forEach((l)=>L.push({s:l.s, size:fitS(l.s,l.size||66,W0-90), fill:l.fill||C_.PEN, pitch:l.pitch||(l.size||66)*1.08, op:l.op}));
  for(let i=0;i<L.length-1;i++){ const p=inkOf(L[i].s,L[i].size,F), q=inkOf(L[i+1].s,L[i+1].size,F); L[i].pitch=Math.max(L[i].pitch, p.D+q.A+16); }   // no text on text: 16 px of ink gap at least
  // RedNote: the card fits the drawn ink (Chinese glyphs stand taller than Latin ones), 40 px of paper above and below
  const inkH=()=>{ const a=inkOf(L[0].s,L[0].size,F), z=inkOf(L[L.length-1].s,L[L.length-1].size,F); return L.slice(0,-1).reduce((s2,l)=>s2+l.pitch,0)+a.A+z.D; };
  const hh=o.h||(RN?inkH()+64:(L.reduce((a,l,i)=>a+(i<L.length-1?l.pitch:l.size*0.75),0)+70));
  // a line with its own opacity (the hook's punchline fades in): every line is always laid out, so the block stays centred
  let tx=centred(L, CX, top+hh/2, F).svg; L.forEach((l,i)=>{ if(l.op==null) return; let n=-1; tx=tx.replace(/<text /g,(m)=>(++n===i?'<text opacity="'+f2(l.op)+'" ':m)); });
  return { h: hh, svg: '<g data-box data-apart="'+(o.tag||'card')+'" opacity="'+f2(op)+'"><rect x="'+x0+'" y="'+top+'" width="'+W0+'" height="'+f2(hh)+'" rx="38" fill="'+C_.CREAM+'" stroke="'+C_.PEN+'" stroke-width="7"/>'+tx+'</g>' }; }
// a neon parody card: plum night, a pink crayon border and a teal inner line, sunset-coloured words with a dark outline (our own look, our own fonts)
function neon(o, top, op, tf){ const W0=o.w||790, x0=CX-W0/2, L=[];
  (o.lines||[]).forEach((l)=>L.push({s:l.s, size:fitS(l.s,l.size||80,W0-100,l.fam||F), fill:l.fill||C_.ORANGE, pitch:l.pitch||(l.size||80)*1.02, fam:l.fam||F}));
  // no text on text (owner): each line's pitch at least its ink's descent + the next line's ink ascent + 18 px
  for(let i=0;i<L.length-1;i++){ const a=inkOf(L[i].s,L[i].size,L[0].fam), b=inkOf(L[i+1].s,L[i+1].size,L[0].fam); L[i].pitch=Math.max(L[i].pitch, a.D+b.A+18); }
  const inkH=()=>{ const a=inkOf(L[0].s,L[0].size,L[0].fam), z=inkOf(L[L.length-1].s,L[L.length-1].size,L[0].fam); return L.slice(0,-1).reduce((s2,l)=>s2+l.pitch,0)+a.A+z.D; };
  const hh=o.h||(RN?inkH()+80:(L.reduce((a,l,i)=>a+(i<L.length-1?l.pitch:l.size*0.75),0)+72));
  // one family per box (centred() measures with one face): the lines share the first line's family
  const t=centred(L, CX, top+hh/2, L[0].fam).svg.replace(/<text /g,'<text stroke="'+C_.PLUM+'" stroke-width="10" stroke-linejoin="round" paint-order="stroke" ');
  return { h: hh, svg: '<g data-box data-apart="'+(o.tag||'neon')+'" opacity="'+f2(op)+'"'+(tf?' transform="'+tf+'"':'')+'><rect x="'+x0+'" y="'+top+'" width="'+W0+'" height="'+f2(hh)+'" rx="34" fill="'+C_.PLUM+'" stroke="'+C_.PINK+'" stroke-width="9"/>'
    +'<rect x="'+(x0+14)+'" y="'+(top+14)+'" width="'+(W0-28)+'" height="'+f2(hh-28)+'" rx="24" fill="none" stroke="'+C_.TEAL+'" stroke-width="3.5" stroke-dasharray="18 9" opacity=".9"/>'+t+'</g>' }; }
// the WANTED meter: our crayon stars in a plum strip; lit stars pop in sunset yellow, the full meter blinks pink and teal
function wanted(n, t, top, op){ const W0=640, h=104, x0=CX-W0/2, lab=WD.wanted, ls=RN?54:46, k=inkOf(lab,ls,AF), lw=k.L+k.R, gapX=22, sr=34, sx0=x0+36+lw+gapX+sr, step=(x0+W0-36-sr-sx0)/4;
  let s=''; const full=n>=5, blink=full?(Math.floor(t*6)%2):0;
  for(let j=0;j<5;j++){ const on=j<n, pt=STARS[j], pp=on?1+0.45*Math.sin(Math.PI*cl((t-pt)/0.25)):1, x=sx0+j*step, y=top+h/2;
    s+='<g transform="translate('+f2(x)+' '+f2(y+2)+') rotate('+(j%2?4:-5)+') scale('+f2(sr*pp)+')"><use href="#star" fill="'+(on?(blink?C_.TEAL:'#FFD95A'):'none')+'" stroke="'+(on?C_.PEN:C_.CREAM)+'" stroke-width="'+f2((on?7:5)/(sr*pp))+'" stroke-linejoin="round" opacity="'+(on?1:0.55)+'"/></g>'; }
  const L=centred([{s:lab,size:ls,fill:full&&blink?C_.PINK:C_.ORANGE}], x0+36+lw/2, top+h/2, AF).svg;
  return '<g data-apart="wanted" opacity="'+f2(op)+'"><rect x="'+x0+'" y="'+top+'" width="'+W0+'" height="'+h+'" rx="26" fill="'+C_.PLUM+'" stroke="'+(full&&blink?C_.TEAL:C_.PINK)+'" stroke-width="7"/>'
    +'<g data-box><rect x="'+(x0+18)+'" y="'+(top+16)+'" width="'+f2(lw+36)+'" height="'+(h-32)+'" rx="16" fill="none" stroke="none"/>'+L+'</g>'+s+'</g>'; }
// a pill (the mission line; "+1 Bond" in the game's yellow button look)
function pillB(s, cx, cy, size, fam, fill, ink, stroke, op, k, tag){ const kk=inkOf(s,size,fam), w=kk.L+kk.R+64, h=Math.round(size*1.7), sc=k||1;
  return '<g data-box data-apart="'+tag+'" opacity="'+f2(op)+'" transform="translate('+f2(cx)+' '+f2(cy)+') scale('+f2(sc)+') translate('+f2(-cx)+' '+f2(-cy)+')"><rect x="'+f2(cx-w/2)+'" y="'+f2(cy-h/2)+'" width="'+f2(w)+'" height="'+h+'" rx="'+(h/2)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="6"/>'+centred([{s,size,fill:ink}],cx,cy,fam).svg+'</g>'; }
function heart(x,y,s,op){ return '<path data-fx="1" opacity="'+f2(op)+'" transform="translate('+f2(x)+' '+f2(y)+') scale('+f2(s)+')" d="M0 6C-6-4-18 0-14 10C-11 17-2 21 0 25C2 21 11 17 14 10C18 0 6-4 0 6Z" fill="#F48FB1" stroke="'+C_.PEN+'" stroke-width="2.6" stroke-linejoin="round"/>'; }
// the sock on its line (scene units), drawn over the sock-less yard until Noodle takes it
const sockOnLine=()=>'<g transform="scale('+f2(S_)+') translate('+f2(-X0)+' '+f2(-Y0)+')"><use href="#sock"/></g>';
// ---- the layout (px) ----
const NZ=${NZ0}, CARD_TOP=276, WFEET=1412, GFEET=(${GF}-GY0)*SG;   // W: Noodle on the open grass (feet y 1412); G: by the fence foot (scene y 350)
let NCX=0; function layout(){ const nb=DR.noodle_idle_curious_right; NCX=92+RNX+(nb.x1-nb.x0)*NZ/2; return {NCX:Math.round(NCX), GFEET}; }
// the close-up: from the getaway's last framing (G at x0 340) to 1.6x on Noodle's face in 0.24 s; the face goes from where it is to (690, 1000)
const ZOOM={d:0.24, k:SC/SG, face:[${ZF[0]}, ${ZF[1]}], to:[${ZTO[0]},${ZTO[1]}]};
function camAt(t){ let bi=0; for(let j=0;j<BEATS.length;j++) if(t>=BEATS[j].at-1e-6) bi=j; const b=BEATS[bi], lt=t-b.at;
  if(b.cam==='W') return {cam:'W', X0:268-RNX/SW, Y0:SCN.W.y0, S:SW};
  if(b.k==='title'||b.k==='sneak') return {cam:'G', X0:345-RNX/SG, Y0:GY0, S:SG};
  // the grab: a slow push-in (1 to 1.04x) about his feet, so the slow motion moves on every frame, the apex of the hop included
  if(b.k==='grab'){ const S=${SR}*(1+0.04*cl(lt/b.d)); return {cam:'R', X0:${BITE[0]}-(450+RNX)/S, Y0:${GF}-(${GF}-${RY0})*${SR}/S, S}; }
  if(b.k==='getaway'){ const u=lt/b.d; return {cam:'G', X0:lerp(300,340,u*(2-u))-RNX/SG, Y0:GY0, S:SG}; }   // he bolts: the camera starts at full speed
  // guilty: the zoom (scene point P stays under a screen point that moves from Q0 to ZOOM.to)
  const P=ZOOM.face, Q0=[(P[0]-340+RNX/SG)*SG,(P[1]-GY0)*SG], u=sm(lt/ZOOM.d), S=SG*lerp(1,ZOOM.k,u), Q=[lerp(Q0[0],ZOOM.to[0],u), lerp(Q0[1],ZOOM.to[1],u)];
  return {cam:u>=1?'C':'G', X0:P[0]-Q[0]/S, Y0:P[1]-Q[1]/S, S}; }
function frame(t){
  let a='', ov='', so='';
  const end=t>=LOOP, fade=end?1-sm((t-LOOP)/0.22):1;
  let bi=0; for(let j=0;j<BEATS.length;j++) if(t>=BEATS[j].at-1e-6) bi=j;
  const b=BEATS[bi], lt=t-b.at, cam=camAt(t); X0=cam.X0; Y0=cam.Y0; S_=cam.S; CAM=cam.cam;
  // the backgrounds: W as is; G the wide picture moved under the camera (scaled during the zoom); C the close-up's own picture
  $('bg_W').setAttribute('visibility', CAM==='W'?'visible':'hidden'); $('bg_G').setAttribute('visibility', CAM==='G'?'visible':'hidden'); $('bg_C').setAttribute('visibility', CAM==='C'?'visible':'hidden'); $('bg_R').setAttribute('visibility', CAM==='R'?'visible':'hidden');
  if(CAM==='W') $('bg_W').setAttribute('transform','translate('+f2((SCN.W.x0-X0)*S_)+' 0)');
  if(CAM==='R') $('bg_R').setAttribute('transform','translate('+f2((${RX0}-X0)*S_)+' '+f2((${RY0}-Y0)*S_)+') scale('+(S_/${SR}).toFixed(5)+')');
  if(CAM==='G'){ const k=S_/SG; $('bg_G').setAttribute('transform','translate('+f2((SCN.G.x0-X0)*S_)+' '+f2((GY0-Y0)*S_)+') scale('+k.toFixed(5)+')'); }
  const cop=fade*(bi===0?1:sm((lt+0.034)/0.1));   // each card fades in over 0.1 s (the first frame of the Reel shows the hook whole)
  const N=(k,i,anch,o)=>dogG(k,i,anch[0],anch[1],anch[2],anch[3],anch[4],o);
  const sway=(s)=>({nt:t+(s||0)});
  let wantN=-1, sockOn=true;   // wantN: the WANTED meter (stars lit), -1 none; sockOn: the red sock still hangs on the line
  if(fade>0){
    if(b.k==='hook'||b.k==='meanwhile'){
      const k=b.k==='hook'?'noodle_idle_curious_right':'noodle_crouch_curious_right', d=DR[k];
      a+=N(k,kf(k,t,b.at),b.k==='hook'?atFeet(k,NCX+8,WFEET,NZ):[d.x0,186,78+RNX,WFEET,NZ],sway());   // low and long: the crouch from x 66, clear of the dig patch
      // the hook: the apology from frame 0, the punchline fades in at 1.0 s
      if(b.k==='hook') ov+=card({lines:[{s:WD.hook[0],size:56},{s:WD.hook[1],size:56,pitch:82},{s:WD.hook[2],size:74,fill:C_.RED,op:sm((lt-1.0)/0.12)}], w:660}, CARD_TOP, 1).svg;   // 660 wide: clear of the line where it leaves the cottage
      else ov+=card({lines:[{s:WD.meanwhile[0],size:68},{s:WD.meanwhile[1],size:68}]}, CARD_TOP, cop).svg;
    } else if(b.k==='title'||b.k==='sneak'){
      // along the fence, Noodle low and sneaky (crouch, the game's curious face), creeping left under the washing to the red sock
      const k='noodle_crouch_curious_left', d=DR[k], w=(d.x1-d.x0)*NZ, u=b.k==='title'?0:sm(lt/b.d), right=lerp(822,716,u)+RNX;
      a+=N(k,kf(k,t,B.title.at),[d.x1,186,right,GFEET,NZ],sway());
      if(b.k==='title'){ const p=back(lt/0.16), s=lerp(1.12,1,p), o={lines:WD.title.length>1?[{s:WD.title[0],size:112,fill:C_.ORANGE},{s:WD.title[1],size:190,fill:C_.PINK,pitch:146}]:[{s:WD.title[0],size:170,fill:C_.PINK}], tag:'title', w:700}, c=neon(o, 312, 1);
        ov+=neon(o, 312, fade*cl(lt/0.067+0.5), 'translate('+CX+' '+f2(312+c.h/2)+') scale('+f2(s)+') translate('+(-CX)+' '+f2(-312-c.h/2)+')').svg; }
      else { wantN=0; ov+=pillB(WD.mission, CX, 470, 52, F, C_.PLUM, C_.CREAM, C_.TEAL, cop, 1, 'mission'); }
    } else if(b.k==='grab'){
      // up on his hind legs (dance, the zoomies face: mouth wide open) under the red sock; slow motion from 0.25 s: a hop, the mouth on the sock's
      // toe at the top, the sock comes off its peg and swings down in his mouth as he lands
      const k='noodle_dance_zoomies_right', dt=lt<SLOW.from?lt:SLOW.from+(lt-SLOW.from)*SLOW.rate, tt=b.at+dt, i=kf(k,tt,b.at+SLOW.from), A=ANCH[k][i];   // the loop is at its frame 0 as he leaves the ground: keyframe 0 all through the hop
      const hopU=dt-SLOW.from, up=hopU<0?0:hopU<HOP.up?sm(hopU/HOP.up):hopU<HOP.up+HOP.top?1:1-sm((hopU-HOP.up-HOP.top)/HOP.down);
      // the mouth's place on the ground (feet on the fence foot) and at the top of the hop (on the toe): the hop's height follows the keyframe's mouth
      const mx=px(TOE[0]+3*sm((hopU-HOP.up-HOP.top-HOP.down)/0.08)), z=NZ*S_/${SR}, groundY=(${GF}-Y0)*S_-(186-A[1])*z, liftMax=groundY-py(TOE[1]), lift=liftMax*up;
      const free=hopU>=HOP.up+0.05; sockOn=!free;
      // the sock stays up in his mouth, held high like a trophy, wobbling (it hangs down from the next shot on)
      const sw=free?4*Math.sin((hopU-HOP.up)*9)*sm((hopU-HOP.up)/0.05):0;
      a+=N(k,i,[A[0],A[1],mx,groundY,z],Object.assign({nt:tt,lift,tilt:-TILT*up},free?{sock:{th:sw+TILT*up}}:{}));
      wantN=t>=STARS[0]?1:0;
      ov+=pillB(WD.mission, CX, 470, 52, F, C_.PLUM, C_.CREAM, C_.TEAL, fade*(1-sm((lt-1.2)/0.2)), 1, 'mission');
    } else if(b.k==='getaway'){
      // the getaway: the zoomies, the sock in his mouth swinging back, along the fence foot while the camera runs with him
      sockOn=false; const k='noodle_walk_zoomies_right', u=lt/b.d, mxs=lerp(440,515,u*(2-u)), i=kf(k,t*1.4,b.at*1.4), A=ANCH[k][i];
      a+=N(k,i,[A[0],A[1],px(mxs),GFEET-(186-A[1])*NZ,NZ],{nt:t*1.3,sock:{th:-108+9*Math.sin(t*14)}});
      wantN=STARS.filter((s)=>t>=s).length;
    } else if(b.k==='guilty'){
      // a quick zoom on his face: sitting, the game's guilty face ("oops"), the sock held out of his mouth, seen from its other side (its toe up, clear of the "oops")
      sockOn=false; const k='noodle_sit_guilty_right', i=kf(k,t,b.at), A=ANCH[k][0], z=NZ*S_/SG, P=[px(ZOOM.face[0]),py(ZOOM.face[1])];
      a+=N(k,i,[A[0],A[1],P[0],P[1],z],{nt:t,sock:{th:-108+4*Math.sin(t*3),flip:1}});
      wantN=STARS.filter((s)=>t>=s).length;
    } else {
      // home again on the open grass: the line keeps its peg, the sock is in Noodle's mouth
      sockOn=false; const k=b.k==='payoff'?'noodle_sit_hearts_right':b.k==='closing'?'noodle_happy_right':'noodle_idle_curious_right', i=kf(k,t,b.at), A=ANCH[k][i];
      const p=atFeet(k,NCX+(b.k==='closing'?-18:b.k==='ask'?10:0),WFEET,NZ), dxA=(A[0]-p[0])*NZ, dyA=(A[1]-p[1])*NZ;
      a+=N(k,i,[A[0],A[1],p[2]+dxA,p[3]+dyA,NZ],{nt:t,sock:{th:(b.k==='ask'?-112:-150)+6*Math.sin(t*2.4)}});
      if(b.k==='payoff'){ const p2=back(lt/0.18), s=lerp(1.08,1,p2), o={lines:[{s:WD.payoff[0],size:74,fill:C_.ORANGE,fam:AF},{s:WD.payoff[1],size:74,fill:C_.CREAM,fam:AF,pitch:92}], tag:'done', w:720}, c=neon(o, CARD_TOP+10, 1);
        ov+=neon(o, CARD_TOP+10, cop, 'translate('+CX+' '+f2(CARD_TOP+10+c.h/2)+') scale('+f2(s)+') translate('+(-CX)+' '+f2(-CARD_TOP-10-c.h/2)+')').svg;
        const q=lt-0.6; if(q>=0) ov+=pillB(WD.bond, CX, 925, 60, AF, '#FFE7A3', C_.PEN, C_.PEN, fade*sm(q/0.12), back(q/0.2), 'bond');
        if(lt>=0.4) for(let j=0;j<3;j++){ const q2=cl((lt-0.4-j*0.3)/1.3); if(q2<=0||q2>=1) continue; a+=heart(500+RNX+j*60, 1080-150*q2, 1.7, sm(q2*4)*(1-sm((q2-0.7)/0.3))); } }
      else if(b.k==='closing') ov+=card({lines:[{s:WD.closing[0],size:84,fill:C_.RED},{s:WD.closing[1],size:66,pitch:84}]}, CARD_TOP, cop).svg;
      else ov+=card({lines:RN?WD.ask.map((x)=>({s:x,size:58})):[{s:WD.ask[0],size:84},{s:WD.ask[1],size:84,pitch:92}], w:RN?660:790}, CARD_TOP, cop).svg;
    }
    if(wantN>=0) ov+=wanted(wantN, t, CARD_TOP, fade*(b.k==='sneak'?sm((lt+0.034)/0.12):1));
    if(sockOn&&CAM!=='C') so=sockOnLine();
  }
  let ec=''; if(end){ ec='<g opacity="'+f2(sm((t-LOOP-0.12)/0.3))+'"><rect width="${W}" height="${H}" fill="${PAPER}"/>'+(RN?endCardRN('tall',LOGO_INNER,{play:'搜 Doodle Doggo App'}):endCard('tall',HANDLES,LOGO_INNER))+'</g>'; }
  $('scnov').innerHTML=so; $('art').innerHTML=a; $('ov').innerHTML=ov; $('ec').innerHTML=ec;
  if(RN&&end){ const g=$('ec').querySelector('.endcard'), bb=g.getBBox(); g.setAttribute('transform','translate('+f2(540-(bb.x+bb.width/2))+' '+f2(960-(bb.y+bb.height/2))+')');
    const r=g.getBoundingClientRect(); if(r.left<50||r.right>1030||r.top<40||r.bottom>1880||Math.abs((r.left+r.right)/2-540)>2||Math.abs((r.top+r.bottom)/2-960)>2) return 'the RedNote end card is not centred at (540, 960)'; }
  return check(t, b, fade); }
// ---- the checks ----
// no text touching text (owner, 30 Nov 2026): in every box, the ink boxes of any two lines (canvas measureText, the same measure as centreCheck)
// keep at least gap px apart
function inkApartCheck(root,gap){ const bad=[], n=(e,a)=>parseFloat(e.getAttribute(a)||0);
  root.querySelectorAll('g[data-box]').forEach((g)=>{ const ts=[...g.querySelectorAll(':scope>text')].map((e)=>{ const k=inkOf(e.textContent,n(e,'font-size'),e.getAttribute('font-family')), x=n(e,'x'), y=n(e,'y'); return {s:e.textContent,l:x-k.L,r:x+k.R,t:y-k.A,b:y+k.D}; });
    for(let i=0;i<ts.length;i++) for(let j=i+1;j<ts.length;j++){ const a=ts[i], c=ts[j], g2=Math.max(c.l-a.r, a.l-c.r, c.t-a.b, a.t-c.b); if(g2<gap) bad.push('"'+a.s+'" and "'+c.s+'" '+g2.toFixed(1)+' px'); } });
  return bad; }
function check(t, b, fade){
  const bad=centreCheck($('st')); if(bad.length) return 'not centred: '+bad.join('; ');
  const tt=inkApartCheck($('st'),12); if(tt.length) return 'text on text: '+tt.join('; ');
  if(!RN&&CAM!=='K'){ const outS=safeCheck($('st')); if(outS.length) return 'outside SAFE: '+outS.join('; '); }
  const near=apartCheck($('st'),28); if(near.length) return 'too close: '+near.join('; ')+' | '+[...$('st').querySelectorAll('[data-apart]')].map((e)=>{ const r=e.getBoundingClientRect(); return e.getAttribute('data-apart')+' '+[r.left,r.top,r.right,r.bottom].map(Math.round); }).join('; ');
  if(fade<=0) return '';
  const G=Object.assign({},GROUND), Hh=Object.assign({},HANG,LINE);
  const props=(skip)=>Object.entries(Object.assign({},G,Hh)).filter(([n])=>!skip||!skip(n)).map(([n,bx])=>[n,inFrame(box(bx))]).filter((x)=>x[1]);
  for(const e of $('st').querySelectorAll('#ov [data-apart]')){ if(+(e.getAttribute('opacity')||1)<=0.05) continue; const r=e.getBoundingClientRect(), n=e.getAttribute('data-apart'); if(!r.width) continue;
    for(const [nm,k] of props()){ const g=gap(r,k); if(g<28) return n+' too close to the scene\\'s '+nm+' ('+Math.round(g)+' px)'; }
    if(r.left<BOUNDS[0]||r.top<BOUNDS[1]||r.right>BOUNDS[2]||r.bottom>BOUNDS[3]) return 'outside '+BOUNDS+': '+n+' '+[r.left,r.top,r.right,r.bottom].map(Math.round); }
  const dog=$('st').querySelector('#art [data-dog]'); if(dog){ const k=dog.getAttribute('data-dog'), i=+dog.getAttribute('data-kf'), feet=+dog.getAttribute('data-feet');
    if(feet/S_+Y0<340) return 'Noodle stands above the floor ('+f2(feet/S_+Y0)+')';
    // his drawn outline, row by row, through the frame's own transform; 28 px from every prop, the washing and the line (in the grab: not the red
    // sock, which his mouth takes; once it is off the line it is no longer a prop at all)
    const grab=b.k==='grab', hangs=t<STARS[0];
    const P=props((n)=>(n==='sockRed'&&(grab||!hangs))), M=dog.querySelectorAll('.dz')[1].getCTM(), rows=SIL[k][i].rows;
    const tp=(x,y)=>({x:M.a*x+M.c*y+M.e, y:M.b*x+M.d*y+M.f});
    let L=1e9,R=-1e9,Tp=1e9,Bt=-1e9;
    for(let y=0;y<200;y++){ const r=rows[y]; if(!r) continue; const p=[tp(r[0],y),tp(r[1],y),tp(r[0],y+1),tp(r[1],y+1)], rr={left:Math.min(...p.map((q)=>q.x))-1,right:Math.max(...p.map((q)=>q.x))+1,top:Math.min(...p.map((q)=>q.y))-1,bottom:Math.max(...p.map((q)=>q.y))+1};
      L=Math.min(L,rr.left); R=Math.max(R,rr.right); Tp=Math.min(Tp,rr.top); Bt=Math.max(Bt,rr.bottom);
      for(const [nm,kb] of P){ const g=gap(rr,kb); if(g<28) return 'Noodle ('+k+' kf'+i+', row '+y+') too close to the scene\\'s '+nm+' ('+Math.round(g)+' px) row '+[rr.left,rr.top,rr.right,rr.bottom].map(Math.round)+' prop '+[kb.l,kb.t,kb.r,kb.b].map(Math.round); } }
    { const r=dog.querySelectorAll('.dz')[0].getBoundingClientRect(); L=Math.min(L,r.left); R=Math.max(R,r.right); Tp=Math.min(Tp,r.top); Bt=Math.max(Bt,r.bottom);   // the ground shadow
      for(const [nm,kb] of P){ const g=gap({left:r.left,right:r.right,top:r.top,bottom:r.bottom},kb); if(g<28) return 'Noodle\\'s shadow too close to the scene\\'s '+nm+' ('+Math.round(g)+' px)'; } }
    const sk=dog.querySelector('[data-sock]'); if(sk){ const SM=sk.getCTM(), sx=368.3, sy=240.9, pts=[[sx-6,sy-4],[sx+6,sy-4],[sx+6,sy+26],[sx+16,sy+30],[sx+15,sy+39],[sx-7,sy+37]].map(([x,y])=>({x:SM.a*x+SM.c*y+SM.e, y:SM.b*x+SM.d*y+SM.f}));
      const r={left:Math.min(...pts.map((q)=>q.x))-2, right:Math.max(...pts.map((q)=>q.x))+2, top:Math.min(...pts.map((q)=>q.y))-2, bottom:Math.max(...pts.map((q)=>q.y))+2};   // the sock's outline (world/pawart_world_a.js sock(), its points with a unit's margin), its line as 2 px L=Math.min(L,r.left); R=Math.max(R,r.right); Tp=Math.min(Tp,r.top); Bt=Math.max(Bt,r.bottom);
      const off=!grab||t>=B.grab.at+SLOW.from+(HOP.up+HOP.top+HOP.down)/SLOW.rate;   // the sock leaves its peg at the top of the hop and comes straight down off the line with his mouth: once he has landed it keeps 28 px from the line too
      for(const [nm,kb] of props((n)=>n==='sockRed'||(!off&&/^line/.test(n)))){ const g=gap(r,kb); if(g<28) return 'the sock in Noodle\\'s mouth too close to the scene\\'s '+nm+' ('+Math.round(g)+' px)'; } }
    if(L<BOUNDS[0]||Tp<BOUNDS[1]||R>BOUNDS[2]||Bt>BOUNDS[3]) return 'Noodle outside '+BOUNDS+': '+[L,Tp,R,Bt].map(Math.round).join(',');
    for(const e of $('st').querySelectorAll('#ov [data-apart]')){ if(+(e.getAttribute('opacity')||1)<=0.3) continue; const r=e.getBoundingClientRect(); if(!r.width) continue;
      if(gap(r,{l:L,t:Tp,r:R,b:Bt})<28) return 'Noodle too close to '+e.getAttribute('data-apart'); } }
  return ''; }
window.frame=frame;
// ---- the cover: its own design. The neon title card big, a small true line under it, the full WANTED meter, Noodle big with the game's guilty face
// ("oops") and the red sock in his mouth on the grass at the fence foot, the dusk sky, the logo on its own card; everything inside x 40..1040, y 250..1670 ----
window.cover=function(){ CX=540; BOUNDS=[40,250,1040,1670]; X0=${KX0}; Y0=0; S_=SG; CAM='K';
  for(const id of ['bg_W','bg_G','bg_C','bg_R']) $(id).setAttribute('visibility','hidden'); $('bg_K').setAttribute('visibility','visible');
  let o='', a='', top=258;
  const tl=WD.title.length>1?[{s:WD.title[0],size:140,fill:C_.ORANGE},{s:WD.title[1],size:230,fill:C_.PINK}]:[{s:WD.title[0],size:210,fill:C_.PINK}];
  const c=neon({lines:tl, tag:'title', w:900}, top, 1); o+=c.svg; top+=c.h+38;
  const sub=WD.cover, ps=RN?52:50, pk=inkOf(sub,ps,AF), ph=Math.round(ps*1.7); o+=pillB(sub, CX, top+ph/2, ps, AF, C_.CREAM, C_.PEN, C_.PEN, 1, 1, 'sub'); top+=ph+38;
  o+=wanted(5, 0, top, 1);
  // Noodle: sitting, guilty ("oops"), the sock held out of his mouth (seen from its other side, toe up, clear of the "oops"), on the grass
  const k='noodle_sit_guilty_right', z=3.0, p=atFeet(k,322,1630,z), A=ANCH[k][0];
  a+=dogG(k,0,A[0],A[1],p[2]+(A[0]-p[0])*z,p[3]+(A[1]-p[1])*z,z,{nt:0.6,sock:{th:-108,flip:1,k:0.75}});   // on the cover the sock is a little smaller (room for the logo)
  const lw=270, lh=lw*280/900; o+='<g data-apart="logo"><rect x="'+(1030-lw-28)+'" y="'+f2(1660-lh-24)+'" width="'+(lw+28)+'" height="'+f2(lh+24)+'" rx="24" fill="'+C_.CREAM+'" stroke="'+C_.PEN+'" stroke-width="6"/><svg x="'+(1030-lw-14)+'" y="'+f2(1660-lh-12)+'" width="'+lw+'" height="'+f2(lh)+'" viewBox="0 0 900 280">'+LOGO_INNER+'</svg></g>';
  $('scnov').innerHTML=''; $('ec').innerHTML=''; $('art').innerHTML=a; $('ov').innerHTML=o;
  return check(99,{k:'cover',at:99},1); };
window.init=async function(DRAW){ const m=await initDrawings(DRAW); const an=initAnchors(); const l=layout(); return {boxes:m, anchors:an, l}; };
</script>`;

(async () => {
  const exe = ['/opt/pw-browsers/chromium', '/opt/pw-browsers/chromium-1243/chrome-linux/chrome'].find((f) => fs.existsSync(f));
  const b = await chromium.launch({ executablePath: exe, args: ['--allow-file-access-from-files', '--disable-dev-shm-usage'] });
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  // the scenes: the yard at dusk WITHOUT the red sock (the Reel draws the game's own sock over it while it hangs, then in Noodle's mouth); W and C
  // a frame each, G one wide picture (x 290..585) the camera moves over
  let page = html; const yard = fs.readFileSync(path.join(CAPS, 'yard_dusk.svg'), 'utf8').replace(/<path[^>]*data-sock="red"[^>]*>(<\/path>)?/g, '');
  if (/data-sock/.test(yard) || !/class="world/.test(yard)) throw new Error('the yard grab: the sock is not off it');
  const winC = { x0: ZF[0] - ZTO[0] / SC, y0: ZF[1] - ZTO[1] / SC, w: W / SC, h: H / SC };
  const wins = COVER ? { K: [KX0, 0, W / SG, H / SG, W] } : { W: [SCN.W.x0, SCN.W.y0, SCN.W.w / SW, H / SW, SCN.W.w], G: [SCN.G.x0, GY0, SCN.G.w / SG, H / SG, SCN.G.w], C: [winC.x0, winC.y0, winC.w, winC.h, W], R: [RX0, RY0, W / SR, H / SR, W] };
  for (const [k, v] of Object.entries(wins)) {
    const f = path.join(WORK, 'bg_' + k + '.jpg');
    if (!fs.existsSync(f) || process.env.BG) {
      const svg = yard.replace(/^<svg[^>]*>/, (m) => m.replace(/viewBox="[^"]*"/, `viewBox="${v[0]} ${v[1]} ${v[2]} ${v[3]}"`).replace(/ (width|height|style|preserveAspectRatio)="[^"]*"/g, '').replace('<svg', `<svg width="${v[4]}" height="${H}"`));
      await p.setViewportSize({ width: v[4], height: H });
      await p.setContent(`<html><body style="margin:0"><style>[class$="-hl"]{display:none}</style>${svg}</body></html>`); await p.waitForTimeout(300);
      await p.screenshot({ path: f, type: 'jpeg', quality: 94 });
    }
    page = page.replace(`__BG_${k}__`, 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64'));
  }
  await p.setViewportSize({ width: W, height: H });
  const pageFile = path.join(WORK, `page_${process.pid}.html`); fs.writeFileSync(pageFile, page);
  await p.goto('file://' + pageFile); await p.waitForLoadState('networkidle');
  const ht = Object.values(handles()).join('') + 'doodledoggo.app', latin = allText.replace(/[^\x20-\x7e]/g, '') + ht;
  await p.evaluate((txt) => Promise.all([document.fonts.load('700 40px Caveat', txt), document.fonts.load('700 40px Andika', txt)]), latin);
  if (!(await p.evaluate((txt) => document.fonts.check('700 40px Caveat', txt) && document.fonts.check('700 40px Andika', txt), latin))) throw new Error('Caveat or Andika did not load');
  if (RN) { const zt = allText + '治愈系蜡笔狗狗游戏搜 Doodle Doggo App'; await p.evaluate((txt) => document.fonts.load('700 40px "LXGW WenKai"', txt), zt);
    if (!(await p.evaluate((txt) => document.fonts.check('700 40px "LXGW WenKai"', txt.replace(/[\u{1F300}-\u{1FAFF}★×]/gu, '')), zt))) throw new Error('LXGW WenKai did not load'); }
  await p.evaluate(() => document.fonts.ready); fs.unlinkSync(pageFile);
  const lay = await p.evaluate((D) => window.init(D), DRAW);
  console.log('layout', JSON.stringify(lay.l), '| mouths', JSON.stringify(lay.anchors));
  console.log('T =', T.toFixed(2), 's (', LOOP.toFixed(2), 's before the end card ),', NF, 'frames; beats', BEATS.map((v) => v.k + ' ' + v.at.toFixed(2)).join(', '), '| stars', STARS.map((s) => s.toFixed(2)).join(' '));
  const render = async (t, file) => { const err = await p.evaluate((t) => window.frame(t), t); if (err) { if (process.env.LOOSE) console.log('CHECK', t.toFixed(3), err.slice(0, 500)); else throw new Error(err + ' at ' + t.toFixed(3)); }
    if (file) for (let k = 0; ; k++) { try { await p.screenshot({ path: file, type: file.endsWith('.jpg') ? 'jpeg' : 'png', ...(file.endsWith('.jpg') ? { quality: 95 } : {}) }); break; } catch (e) { if (k >= 4) throw e; console.log('screenshot retry', k + 1, t.toFixed(3)); await p.waitForTimeout(500); } } };
  if (COVER) { const err = await p.evaluate(() => window.cover()); if (err) { if (process.env.LOOSE) console.log('COVER CHECK', err.slice(0, 500)); else throw new Error('cover: ' + err); }
    const file = RN ? path.join(ROOT, 'brand', 'rednote', 'rednote-27-gta-sock.jpg') : path.join(OUT, 'gta-cover.jpg');
    await p.screenshot({ path: file, type: 'jpeg', quality: 92, ...(RN ? { clip: { x: 0, y: 240, width: W, height: 1440 } } : {}) }); console.log('wrote', file); await b.close(); return; }
  // Noodle's size, standing: 550..700 px wide (owner)
  { await render(1.0); const w = await p.evaluate(() => document.querySelector('[data-dog] use[href^="#fr_"]').getBoundingClientRect().width); console.log('Noodle standing', Math.round(w), 'px wide'); if (w < 550 || w > 700) throw new Error('Noodle is ' + Math.round(w) + ' px wide standing'); }
  if (process.env.ONLY === 'stills') {
    const ts = process.env.TS ? process.env.TS.split(',').map(Number) : [0, 1.5, 3.5, B.title.at + 0.5, B.sneak.at + 1.0, B.grab.at + 0.1, B.grab.at + 1.2, STARS[0] + 0.1, B.grab.at + 2.2, B.getaway.at + 0.7, B.guilty.at + 0.1, B.guilty.at + 1.0, B.payoff.at + 1.2, B.closing.at + 1, B.ask.at + 1, LOOP + 1.5];
    for (const [j, t] of ts.entries()) await render(t, path.join(WORK, 'stills', `s${String(j).padStart(2, '0')}_${t.toFixed(2)}.png`));
    console.log(ts.length, 'stills'); await b.close(); return; }
  if (process.env.CHECK) { for (let fi = 0; fi < NF; fi++) await render(fi / FPS + 1e-4); console.log('all', NF, 'frames pass the checks'); await b.close(); return; }
  const t0 = Date.now();
  let fr = [...Array(NF).keys()];
  if (process.env.FRAMES) { const [a, z] = process.env.FRAMES.split('-').map(Number); fr = fr.filter((f) => f >= a && f <= z); }
  // +1e-4: the 0.0001 frame-index nudge (fi/FPS can land a hair under a beat start); every frame's checks run in render(). Frames as JPEG 95 (disk)
  for (const fi of fr) { await render(fi / FPS + 1e-4, path.join(WORK, 'f', `f${String(fi).padStart(5, '0')}.jpg`)); if (fi % 100 === 0) console.log('frame', fi, '/', NF, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
  await b.close();
  if (process.env.NOENC) { console.log('frames rendered, no encode (NOENC)'); return; }

  // ---- sound: the game's own music (pawaudio.js _render): the yard at dusk under the hook, then the ball-play tune (place 'fetch') from the title's
  // slam, ducked under the slow motion; the game's own sound effects (00_core.js SFX recipes); no voice ----
  const mixWav = path.join(WORK, 'mix.wav'), ff = (args) => cp.execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args]);
  if (!process.env.FRAMES || !fs.existsSync(mixWav)) {
    const ab = await chromium.launch({ executablePath: exe, args: ['--autoplay-policy=no-user-gesture-required'] });
    const ap = await ab.newPage(); await ap.goto('about:blank'); await ap.addScriptTag({ path: path.join(ART_ROOT, 'mods', 'pawaudio.js') });
    const ren = async (secs, ctx) => Buffer.from(await ap.evaluate(async ([s, c]) => (await window.PawAudio._render({ seconds: s, wav: true, vols: { master: 0.9, music: 0.8, ambience: 0 }, segments: [{ at: 0, ctx: c }] })).wav, [secs, ctx]), 'base64');
    fs.writeFileSync(path.join(WORK, 'musicA.wav'), await ren(B.title.at + 0.6, { place: 'yard', time: 'dusk', weather: 'sunny' }));
    fs.writeFileSync(path.join(WORK, 'musicB.wav'), await ren(T - B.title.at + 0.6, { place: 'fetch', time: 'dusk', weather: 'sunny' }));
    // the SFX, as the game makes them (00_core.js: tone(type, f0, f1, dur, vol, delay, {bend, vib, vibD, filter, ff, q, a}) and noise(...))
    const g = B.grab.at + SLOW.from;
    const EV = [['pop', 1.0], ['crouch', B.meanwhile.at], ['thud', B.title.at], ['whoosh', B.title.at], ['sniff', B.sneak.at + 0.5], ['sniff', B.sneak.at + 1.3], ['longjumpSlow', g],
      ['treasure', STARS[0]], ['whoosh', B.getaway.at], ['pop', STARS[1]], ['pop', STARS[2]], ['pop', STARS[3]], ['pop', STARS[4]], ['trombone', B.guilty.at + 0.3],
      ['fanfare', B.payoff.at], ['ding', B.payoff.at + 0.6], ['pop', B.closing.at], ['pop', B.ask.at]];
    const fxb = await ap.evaluate(async ([T, EV]) => { const sr = 44100, ctx = new OfflineAudioContext(1, Math.ceil(T * sr), sr), master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
      const nb = ctx.createBuffer(1, sr, sr), nd = nb.getChannelData(0); let seed = 7; for (let i = 0; i < nd.length; i++) { seed = (seed * 16807) % 2147483647; nd[i] = seed / 1073741823.5 - 1; }
      function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
      function tone(at, type, f0, f1, dur, vol, delay, o) { o = o || {}; const t = at + (delay || 0), osc = ctx.createOscillator(), g = ctx.createGain(); osc.type = type; osc.frequency.setValueAtTime(f0, t);
        if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur * (o.bend || 1)); let node = osc;
        if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibD || 12; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + .05); }
        if (o.filter) { const f = ctx.createBiquadFilter(); f.type = o.filter; f.frequency.value = o.ff || 1200; f.Q.value = o.q || 1; node.connect(f); node = f; }
        node.connect(g); g.connect(master); env(g, t, o.a || 0.01, vol == null ? 0.6 : vol, dur); osc.start(t); osc.stop(t + dur + 0.05); }
      function noise(at, dur, vol, delay, type, f0, f1, q) { const t = at + (delay || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb;
        f.type = type || 'bandpass'; f.frequency.setValueAtTime(f0 || 1500, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
        s.connect(f); f.connect(g); g.connect(master); env(g, t, 0.005, vol == null ? 0.5 : vol, dur); s.start(t, 0.1); s.stop(t + dur + 0.05); }
      const X = {
        pop: (a) => tone(a, 'sine', 600, 1300, 0.08, 0.5), crouch: (a) => tone(a, 'triangle', 420, 240, 0.12, 0.3), thud: (a) => tone(a, 'sine', 150, 55, 0.18, 0.55),
        whoosh: (a) => noise(a, 0.35, 0.35, 0, 'bandpass', 400, 2400, 1.5), sniff: (a) => { noise(a, 0.07, 0.3, 0, 'highpass', 2500); noise(a, 0.07, 0.3, 0.12, 'highpass', 2500); noise(a, 0.09, 0.3, 0.24, 'highpass', 2500); },
        // the game's longjump, played at the slow motion's speed (the same recipe, 1/0.3 as long and lower)
        longjumpSlow: (a) => { tone(a, 'sine', 320 * 0.55, 900 * 0.55, 0.3 / 0.3, 0.4, 0, { bend: 0.6 }); noise(a, 0.2 / 0.3, 0.15, 0, 'bandpass', 900 * 0.55, 2200 * 0.55); },
        treasure: (a) => { [784, 988, 1175, 1568].forEach((f, i) => tone(a, 'triangle', f, f, 0.16, 0.3, i * 0.09)); noise(a, 0.3, 0.12, 0.3, 'highpass', 6000); },
        trombone: (a) => { tone(a, 'sawtooth', 300, 285, 0.25, 0.25, 0, { filter: 'lowpass', ff: 900 }); tone(a, 'sawtooth', 280, 265, 0.25, 0.25, 0.27, { filter: 'lowpass', ff: 900 }); tone(a, 'sawtooth', 262, 200, 0.6, 0.25, 0.54, { vib: 5, vibD: 8, filter: 'lowpass', ff: 900 }); },
        fanfare: (a) => { [523, 659, 784].forEach((f, i) => tone(a, 'square', f, f, 0.11, 0.25, i * 0.12, { filter: 'lowpass', ff: 3000 })); tone(a, 'triangle', 1047, 1047, 0.5, 0.35, 0.36, { vib: 7, vibD: 10 }); tone(a, 'square', 784, 784, 0.45, 0.15, 0.36, { filter: 'lowpass', ff: 3000 }); },
        ding: (a) => { tone(a, 'triangle', 1568, 1568, 0.5, 0.35); tone(a, 'sine', 2349, 2349, 0.4, 0.15, 0.02); } };
      for (const [n, t] of EV) X[n](t);
      const buf = await ctx.startRendering(), d = buf.getChannelData(0), out = new Int16Array(d.length); for (let i = 0; i < d.length; i++) out[i] = Math.max(-1, Math.min(1, d[i])) * 32767;
      const u8 = new Uint8Array(out.buffer); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }, [T, EV]);
    await ab.close();
    const fxRaw = path.join(WORK, 'fx.s16'), fx = path.join(WORK, 'fx.wav'); fs.writeFileSync(fxRaw, Buffer.from(fxb, 'base64'));
    ff(['-f', 's16le', '-ar', '44100', '-ac', '1', '-i', fxRaw, fx]);
    const lufs = (f, pre = '') => { const r = cp.spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', pre + 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; return +JSON.parse(r.slice(r.lastIndexOf('{'))).input_i; };
    const aI = lufs(path.join(WORK, 'musicA.wav')), bI = lufs(path.join(WORK, 'musicB.wav')), aG = -18 - aI, bG = -16 - bI;
    console.log('music A (yard, dusk)', aI.toFixed(1), 'LUFS, B (ball play)', bI.toFixed(1), 'LUFS: gains', aG.toFixed(1), bG.toFixed(1), 'dB');
    const ta = B.title.at, s0 = B.grab.at + SLOW.from - 0.1, s1 = B.getaway.at;
    // B ducks to -8 dB over the slow motion (a smooth curve), back for the getaway; A fades out under the title's slam, B starts on it
    const duck = `volume='1-0.6*(min(1,max(0,(t-${(s0 - ta).toFixed(3)})/0.25))-min(1,max(0,(t-${(s1 - ta - 0.15).toFixed(3)})/0.2)))':eval=frame`;
    const pre = path.join(WORK, 'premix.wav'), d = (x) => Math.round(x * 1000);
    ff(['-i', path.join(WORK, 'musicA.wav'), '-i', path.join(WORK, 'musicB.wav'), '-i', fx, '-filter_complex',
      `[0:a]atrim=0:${(ta + 0.05).toFixed(3)},volume=${aG.toFixed(2)}dB,afade=t=out:st=${(ta - 0.12).toFixed(3)}:d=0.15,aformat=channel_layouts=stereo[a];`
      + `[1:a]atrim=0:${(T - ta).toFixed(3)},volume=${bG.toFixed(2)}dB,${duck},afade=t=out:st=${(LOOP - ta).toFixed(3)}:d=${(T - LOOP).toFixed(3)},adelay=${d(ta)}|${d(ta)},aformat=channel_layouts=stereo[b];`
      + `[2:a]volume=-4dB,aformat=channel_layouts=stereo[k];[a][b][k]amix=inputs=3:duration=longest:normalize=0,apad=whole_dur=${T.toFixed(3)},atrim=0:${T.toFixed(3)},alimiter=limit=0.5:level=false[o]`,
      '-map', '[o]', '-ar', '44100', pre]);
    const r = cp.spawnSync('ffmpeg', ['-hide_banner', '-i', pre, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, ln = JSON.parse(r.slice(r.lastIndexOf('{')));
    ff(['-i', pre, '-af', `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${ln.input_i}:measured_TP=${ln.input_tp}:measured_LRA=${ln.input_lra}:measured_thresh=${ln.input_thresh}:offset=${ln.target_offset}:linear=true,aresample=44100`, mixWav]);
  }
  const mp4 = path.join(OUT, RN ? 'doodle-doggo-gta-joke-rednote.mp4' : 'doodle-doggo-gta-joke.mp4'), mp4s = RN ? null : path.join(OUT, 'doodle-doggo-gta-joke-silent.mp4');
  const venc = ['-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', process.env.CRF || '20', '-pix_fmt', 'yuv420p', '-r', String(FPS)];
  cp.execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(WORK, 'f', 'f%05d.jpg'), '-i', mixWav, '-map', '0:v', '-map', '1:a', ...venc, '-c:a', 'aac', '-b:a', '192k',
    '-movflags', '+faststart', '-t', T.toFixed(3), mp4], { stdio: 'inherit' });
  // the silent copy: the same picture, no sound track (the owner adds a trending sound in the app)
  if (mp4s) cp.execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', mp4, '-map', '0:v', '-c:v', 'copy', '-an', '-movflags', '+faststart', mp4s], { stdio: 'inherit' });
  for (const f of [mp4, mp4s].filter(Boolean)) { const d = +cp.execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString(); console.log('wrote', f, d.toFixed(2) + ' s', (fs.statSync(f).size / 1e6).toFixed(1) + ' MB'); }
  // ---- checkFrames on every run (../frozen_clock.js): no doubled frames (the slow motion included); jumps only at the cuts ----
  const cutT = BEATS.slice(1).map((x) => x.at).concat([LOOP]);
  const cuts = new Set(cutT.flatMap((t) => { const f = Math.ceil(t * FPS); return [f, f + 1, f + 2, f + 3]; }));   // the cut and its card's 0.1 s fade-in
  const popT = [1.0, STARS[0], B.guilty.at, B.guilty.at + ZOOM_END(), B.payoff.at + 0.6].concat(STARS.slice(1));   // in-beat pops: the hook's punchline, the stars, the quick zoom (0.24 s), "+1 Bond"
  const popF = new Set(popT.flatMap((t) => { const f = Math.ceil(t * FPS); return Array.from({ length: 9 }, (_, i) => f + i - 1); }));
  const runs = [0].concat(cutT).map((t, j, A) => [Math.max(0, Math.ceil(t * FPS) - 1), Math.min(NF - 1, Math.ceil((A[j + 1] || T) * FPS) + 1)]);
  const rep = { runs: [] };
  for (const [a, z] of runs) { const c = checkFrames(mp4, a, z); rep.runs.push({ a, z, median: c.median, doubled: c.doubled, jumps: c.jumps, jumpsOffCut: c.jumps.filter((f) => !cuts.has(f) && !popF.has(f)), bigOffCut: c.diffs.filter((x) => x[1] > 2.5 && !cuts.has(x[0]) && !popF.has(x[0])) }); }
  fs.writeFileSync(path.join(WORK, 'checkframes.json'), JSON.stringify(rep, null, 1));
  for (const x of rep.runs) console.log('checkFrames', x.a + '-' + x.z, 'median', x.median, 'doubled', JSON.stringify(x.doubled), 'jumps', JSON.stringify(x.jumps), 'off a cut', JSON.stringify(x.jumpsOffCut), 'over 2.5 off a cut or pop', JSON.stringify(x.bigOffCut));
  if (!process.env.KEEP && !process.env.FRAMES) { for (const f of fs.readdirSync(path.join(WORK, 'f'))) fs.unlinkSync(path.join(WORK, 'f', f)); console.log('frames removed (KEEP=1 keeps them)'); }
})().catch((e) => { console.error(e); process.exit(1); });
function ZOOM_END() { return 0.24; }
