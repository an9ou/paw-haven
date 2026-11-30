// "POV: your dog's first snow day. Don't miss stage 4." (Thu 3 Dec 2026; script, shots, hook scores and facts: docs/marketing/SNOW_REEL.md).
// English cut only, 1080 x 1920, 30 fps. The picture is the game footage of capture_snow.js (Mt. Fuji Lookout in snow on 2 Dec 2026, on the frozen
// page clock). This script lays one card on the open snow between the place and Noodle (x 60..850, y 695..920): the hook, then six stages, each with a red crayon stage
// badge and its words (stage 4 and stage 6 are the dachshund's own snow lines in the game, stage 5 the Puffer Jacket's own warm-wear words and
// drawing), then the ask with an arrow down, then our standard end card for 2.5 s. Every name and line is checked against main below.
// Voice: Noodle, Kokoro af_bella 1.1x (vo_snow.json). Music: the game's own music for the Lookout in snow (mods/pawaudio.js, the context the game's
// audioPlace sends there) 11 dB under the voice.
//
//   ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/snow_reel/build_snow.js <workdir> <vo dir>
//   ONLY=stills (TS=a,b,...), CHECK=1, FRAMES=a-b, LOOSE=1 (as the other December Reels: ../dec_kit.js).
const path = require('path'), fs = require('fs');
const kit = require('../dec_kit.js');
const { plan, CAMS, DATE, JACKET } = require('./capture_snow.js');
const ROOT = path.join(__dirname, '..', '..', '..', '..'), OUT = __dirname;
const ART_ROOT = process.env.ART_ROOT ? path.resolve(process.env.ART_ROOT) : ROOT;
const WORK = path.resolve(process.argv[2] || 'snow_work'), VO = path.resolve(process.argv[3] || path.join(WORK, 'vo'));
const CAPS = path.resolve(process.env.CAPS || path.join(WORK, 'caps'));
const VOJSON = JSON.parse(fs.readFileSync(path.join(__dirname, 'vo_snow.json'), 'utf8'));
const VOD = JSON.parse(fs.readFileSync(path.join(VO, 'vo.json'), 'utf8')).dur, P = plan(VOD);

// ---- the facts, checked against main ----
const need = (ok, what) => { if (!ok) throw new Error('the game changed: ' + what); };
const SRC = (f) => fs.readFileSync(path.join(ART_ROOT, 'game', 'src', f), 'utf8');
const EN = JSON.parse(fs.readFileSync(path.join(ART_ROOT, 'game', 'i18n', 'en.json'), 'utf8'));
const CORE = SRC('00_core.js'), YARD = SRC('03_yard.js'), EX = SRC('41_expressions.js'), MKT = SRC('49_market.js');
const CL = fs.readFileSync(path.join(ART_ROOT, 'CHANGELOG.md'), 'utf8');
need(CORE.includes("return { snow: md >= '12-01' || md <= '02-29', lights: md >= '12-01' && md <= '12-25', newyear: md >= '12-26' || md <= '01-07' };"), 'festNow: Snow Days from 12-01');
need(/v2\.8 Winter & New Year \| Snow Days \(1 Dec to end of Feb, by the date in Japan\)/.test(CL), 'CHANGELOG v2.8 Snow Days');
// the snow pose: outdoors in snow with no warm wear the game draws the dog 'cold' (shivering); warm wear stops it
need(YARD.includes("if ((outdoorsNow() || S.dog.key === 'chihuahua') && weatherNow() === 'snow' && !isWarm()) return 'cold';"), 'the cold pose rule');
need(YARD.includes("fx.classList.toggle('tk-shiver', pose === 'cold')"), 'the cold pose shivers');
// the dachshund's own snow lines (stage 4: no warm wear; stage 6: warm, when you tap him in the snow)
const SNOWL = 'My belly is touching the snow. All of it. Help.', WARML = 'Snow tunnels! I am a submarine now!';
need(EN['data.wx_lines.dachs.snow'] === SNOWL && EN['data.wx_lines.dachs.warm'] === WARML && YARD.includes("snow: '" + SNOWL + "'") && YARD.includes("warm: '" + WARML + "'"), 'the dachshund\'s snow lines');
need(YARD.includes("if (isWarm()) { setTemp('happy', 1900);") && YARD.includes("say(wxLine('warm'), h.x, h.y); }") && YARD.includes("else { renderDog('cold'); say(wxLine('snow'), h.x, h.y); }"), 'which line when (03_yard.js, a tap in the snow)');
// the faces
need(/const EX_LIST = \['sleepy', 'surprised', 'curious', 'hearts', 'proud', 'guilty', 'sneeze', 'blep', 'zoomies'/.test(EX) && EX.includes("sneeze: 'Achoo'"), 'the faces (EX_LIST, sneeze is "Achoo")');
// the Puffer Jacket: warm wear, its own words, on the Winter Market's clothes list
const row = (n) => { const m = new RegExp("\\{ n: '" + n + "',[^\\n]*").exec(CORE); if (!m) throw new Error('no row for ' + n); return m[0].replace(/\\'/g, "'"); };
const JR = row(JACKET);
need(/slot: 'body', fest: 'winter', fm: true, price: 75, bond: 1, perk: 'Warm: no shivering in the snow\./.test(JR) && EN['data.clothes.puffer_jacket.n'] === JACKET, 'the Puffer Jacket row');
need(/const WARM_WEAR = \[[^\]]*'Puffer Jacket'/.test(CORE), 'the Puffer Jacket is warm wear (WARM_WEAR)');
need(/clothes: \[[^\]]*'Puffer Jacket'/.test(MKT), 'the Puffer Jacket is on the Winter Market\'s clothes list');
// the capture: the game on 2 Dec 2026, Mt. Fuji Lookout in snow, Noodle cold before the jacket and warm after it
const FACTS = JSON.parse(fs.readFileSync(path.join(CAPS, 'facts.json'), 'utf8'));
need(FACTS.date === DATE && FACTS.jst === DATE && FACTS.layout === 'desktop', 'the capture is not the game on ' + DATE);
need(/^Mt\. Fuji Lookout, day, snow, winter$/.test(FACTS.place.fujihill.scene) && FACTS.place.fujihill.name === 'Mt. Fuji Lookout' && FACTS.place.fujihill.labels.includes('Noodle the Dachshund, cold'), 'the Lookout in snow: ' + JSON.stringify(FACTS.place.fujihill));
need(FACTS.warmBefore === false && FACTS.end && FACTS.end.warm === true && FACTS.end.body === JACKET, 'warm only with the jacket: ' + JSON.stringify([FACTS.warmBefore, FACTS.end]));
need(FACTS.tapes.fujihill === 2, 'the Lookout\'s washi-tape corners');

// ---- the words ----
const HOOK = { lines: ["POV: your dog's", 'first snow day'], sub: "Don't miss stage 4!" };
const STAGE = { s1: { n: 1, L: ['The sniff test'] }, s2: { n: 2, L: ['Achoo!'] }, s3: { n: 3, L: ['Zoomies!'] },
  s4: { n: 4, L: ['"My belly is touching the', 'snow. All of it. Help."'], q: 1 }, s5: { n: 5, L: ['Puffer Jacket', 'Warm: no shivering', 'in the snow.'], item: 1 },
  s6: { n: 6, L: ['"Snow tunnels! I am', 'a submarine now!"'], q: 1 } };
need(STAGE.s4.L.join(' ') === '"' + SNOWL + '"' && STAGE.s6.L.join(' ') === '"' + WARML + '"' && JR.includes("perk: '" + STAGE.s5.L.slice(1).join(' ')), 'the cards quote the game');
const ASK = ['Did your dog love or', 'hate their first snow?'];
const allText = JSON.stringify([HOOK, STAGE, ASK]);
const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
const js = fs.readFileSync(path.join(CAPS, 'items', 'jacket.svg'), 'utf8'); if (!/viewBox="0 0 64 64"/.test(js) || />\?<\/text>/.test(js)) throw new Error('no jacket drawing');
const defs = `<symbol id="it_jacket" viewBox="0 0 64 64">${inner(js)}</symbol>`;
const CARD = [60, 695, 850, 920];

const pageJs = `
const CARD=${JSON.stringify(CARD)}, HOOK=${JSON.stringify(HOOK)}, STAGE=${JSON.stringify(STAGE)}, ASK=${JSON.stringify(ASK)};
// a red crayon stage badge: a red disc, a cream ring, the number
function badge(cx, cy, n){ return '<g data-box><circle cx="'+cx+'" cy="'+cy+'" r="66" fill="'+RED+'" stroke="'+PEN+'" stroke-width="6"/><circle cx="'+cx+'" cy="'+cy+'" r="52" fill="none" stroke="#FFF3E6" stroke-width="3" stroke-dasharray="7 6"/>'+centred([{s:String(n),size:88,fill:'#FFFDF7'}],cx,cy,F).svg+'</g>'; }
function shell(op, u, body){ const [x0,y0,x1,y1]=CARD, cx=(x0+x1)/2, cy=(y0+y1)/2, s=0.95+0.05*sm(u/0.22);
  return '<g opacity="'+f2(op)+'" transform="translate('+f2(cx)+' '+f2(cy)+') scale('+f2(s)+') translate('+f2(-cx)+' '+f2(-cy)+')"><rect data-apart="card" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" rx="34" fill="'+CREAM+'" stroke="'+PEN+'" stroke-width="7"/>'+body+'</g>'; }
window.overlay=function(t, b, lt, i, fade, N){
  const cop=fade*(i===0?1:sm((lt+0.06)/0.14)), u=i===0?1:lt+0.06, [x0,y0,x1,y1]=CARD;
  if(b.k==='hook'){ const L=HOOK.lines.map((s)=>({s,size:fitS(HOOK.lines[0],66,700),pitch:68})).concat([{s:HOOK.sub,size:fitS(HOOK.sub,54,700),fill:RED,pitch:58}]);
    return shell(fade,1,tbox(x0+20,y0+12,x1-x0-40,y1-y0-24,L)); }
  if(b.k==='ask') return linesCard(CARD, cop, ASK.map((s)=>({s,size:fitS(ASK[1],64,600),pitch:70})), true);
  const st=STAGE[b.k], bx=x0+100, by=(y0+y1)/2;
  let m=popG(badge(bx,by,st.n),bx,by,lt+0.06,1);
  const tx=x0+190, tw=(st.item?x1-150:x1-24)-tx;
  let L;
  if(st.item){ const z=Math.min(fitS(st.L[1],48,tw),fitS(st.L[2],48,tw)); L=[{s:st.L[0],size:fitS(st.L[0],62,tw),fill:RED,pitch:64},{s:st.L[1],size:z,pitch:z*1.1},{s:st.L[2],size:z}]; }
  else if(st.L.length>1){ const z=Math.min.apply(null,st.L.map((s)=>fitS(s,52,tw))); L=st.L.map((s)=>({s,size:z,pitch:z*1.12})); }
  else L=[{s:st.L[0],size:fitS(st.L[0],84,tw),fill:RED}];
  m+=tbox(tx,y0+16,tw,y1-y0-32,L);
  if(st.item) m+='<rect x="'+(x1-142)+'" y="'+(by-62)+'" width="124" height="124" rx="22" fill="#FFF3CF" stroke="'+PEN+'" stroke-width="4"/><use href="#it_jacket" x="'+(x1-134)+'" y="'+(by-54)+'" width="108" height="108"/>';
  return shell(cop,u,m); };
`;

kit.build({ name: 'snow', WORK, VO, CAPS, ROOT, ART_ROOT, VOJSON, P, CAMS,
  KEEP: {}, blockAt: () => [CARD], floorY: 600, defs, pageJs, allText,
  music: { place: 'fujihill', time: 'day', weather: 'snow' },
  stingers: (P) => [{ at: P.B.s5 + 0.05, name: 'sparkle' }],
  ticks: (P) => ['s1', 's2', 's3', 's4', 's6', 'ask'].map((k) => P.B[k] + 0.06),
  events: (P) => [[Math.round(P.B.s5 * 30), 'the jacket on']],
  mp4: path.join(OUT, 'doodle-doggo-first-snow.mp4') });
