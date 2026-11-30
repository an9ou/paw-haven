// "Your dog's yard vs Noodle's Christmas yard. Don't lie: 1 to 10?" (Fri 4 Dec 2026; script, shots, hook scores and facts:
// docs/marketing/YARD_XMAS_REEL.md). English cut only, 1080 x 1920, 30 fps. The picture is the game footage of capture_yard.js (Noodle's Home Yard
// in snow on 2 Dec 2026, the finished yard in frame 1, then from the Cardboard Box each thing popping in on its beat, on the frozen page clock).
// This script lays one card under Noodle (x 60..850, y 1210..1440; second version, the yard drawn big with a camera on each thing as it pops in): the game's drawing of the thing (PawArt.item), its name, its price
// and where it is sold, and a row of seven crayon stars that fill as the yard fills; then "Be honest: 1 to 10?" with an arrow down, then our
// standard end card for 2.5 s. Every name, price and line is checked against main below. Voice: Noodle, Kokoro af_bella 1.1x (vo_yard.json).
// Music: the Winter Market's Christmas tune (mods/pawaudio.js 'wxmas', v2.33.2) 11 dB under the voice; the game's xp sparkle on every pop.
//
//   ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/yard_xmas_reel/build_yard.js <workdir> <vo dir>
//   ONLY=stills (TS=a,b,...), CHECK=1, FRAMES=a-b, LOOSE=1 (../dec_kit.js).
const path = require('path'), fs = require('fs');
const kit = require('../dec_kit.js');
const { plan, CAMS, CAM_OF, DATE, DECOR, KENNEL, BOX, SWEATER, KENNEL_POP } = require('./capture_yard.js');
const ROOT = path.join(__dirname, '..', '..', '..', '..'), OUT = __dirname;
const ART_ROOT = process.env.ART_ROOT ? path.resolve(process.env.ART_ROOT) : ROOT;
const WORK = path.resolve(process.argv[2] || 'yard_work'), VO = path.resolve(process.argv[3] || path.join(WORK, 'vo'));
const CAPS = path.resolve(process.env.CAPS || path.join(WORK, 'caps'));
const VOJSON = JSON.parse(fs.readFileSync(path.join(__dirname, 'vo_yard.json'), 'utf8'));
const VOD = JSON.parse(fs.readFileSync(path.join(VO, 'vo.json'), 'utf8')).dur, P = plan(VOD);

// ---- the facts, checked against main ----
const need = (ok, what) => { if (!ok) throw new Error('the game changed: ' + what); };
const SRC = (f) => fs.readFileSync(path.join(ART_ROOT, 'game', 'src', f), 'utf8');
const EN = JSON.parse(fs.readFileSync(path.join(ART_ROOT, 'game', 'i18n', 'en.json'), 'utf8'));
const CORE = SRC('00_core.js'), YARD = SRC('03_yard.js'), MKT = SRC('49_market.js'), AUDIO = fs.readFileSync(path.join(ART_ROOT, 'mods', 'pawaudio.js'), 'utf8');
const CL = fs.readFileSync(path.join(ART_ROOT, 'CHANGELOG.md'), 'utf8');
need(CORE.includes("return { snow: md >= '12-01' || md <= '02-29', lights: md >= '12-01' && md <= '12-25', newyear: md >= '12-26' || md <= '01-07' };"), 'festNow: Snow Days from 12-01');
need(/id: 'winter', theme: 'winter', name: 'Winter Market', win: \(y\) => \(y === 2026 \? \['11-23', '12-31'\] : \['12-01', '12-31'\]\)/.test(MKT), 'the Winter Market is open on 2 Dec 2026');
const WIN = /id: 'winter'[\s\S]*?\} \},\n/.exec(MKT)[0];
// the decorations: HM_DECOR rows (price, Winter Market / Bea's stall), on the Winter Market's decor list; the kennel on its homes list
const drow = (n) => { const m = new RegExp("'" + n + "': \\{ prop: '[a-z]+'[^\\n]*").exec(YARD); if (!m) throw new Error('no HM_DECOR row for ' + n); return m[0].replace(/\\'/g, "'"); };
const PRICE = { fir: 140, lantern: 110, presents: 90, snowman: 120, lights: 100, sled: 110 };
for (const d of DECOR) { const r = drow(d.n);
  need(new RegExp('price: ' + PRICE[d.k] + ',').test(r) && /room: 'yard'/.test(r), d.n + ' costs ' + PRICE[d.k] + ': ' + r.slice(0, 140));
  need(new RegExp("decor: \\[[^\\]]*'" + d.n + "'").test(WIN), d.n + ' is on the Winter Market\'s decor list'); }
need(drow('Felt Fir Tree').includes("Felt, because real fir needles can upset a dog's tummy."), 'the Felt Fir Tree\'s story (the fir line)');
need(drow('Present Pile').includes('They are empty, but every dog checks, every single day.'), 'the Present Pile\'s story ("Empty. I checked.")');
need(/homes: \['Gingerbread Kennel'/.test(WIN) && /\{ n: 'Gingerbread Kennel', price: 900, bond: 3/.test(CORE), 'the Gingerbread Kennel: 900 coins, the Winter Market\'s homes');
need(EN['data.houses.gingerbread_kennel.n'] === KENNEL && EN['data.houses.cardboard_box.n'] === BOX, 'the homes\' names');
need(/\{ n: 'Cardboard Box', price: 0/.test(CORE), 'the Cardboard Box is the home every dog starts with');
// how a bought decoration goes out (fmBuy): at the game's free spot
need(MKT.includes("else if (it.kind === 'decor') { hmDecorFields(); const at = typeof hoFreeSpot === 'function' ? hoFreeSpot(it.n) : null; S.decor[it.n] = Object.assign({ got: localISO(), out: true }, at ? { at } : {}); }"), 'how the market puts a decoration out');
// the sweater: warm wear from Baker Bea's stall (Snow Days)
need(/\{ n: 'Very Ugly Sweater', slot: 'body', fest: 'snow', price: 65, bond: 1, v28: true, perk: 'Warm: no shivering in the snow\./.test(CORE) && /const WARM_WEAR = \[[^\]]*'Very Ugly Sweater'/.test(CORE), 'the Very Ugly Sweater is warm wear');
// the Christmas tune
need(/wxmas: V\(\{ bpm: 88/.test(AUDIO) && /MK_BASE = \{ old: 'wmarket', xmas: 'wxmas' \}/.test(AUDIO) && /v2\.33\.2 Sleigh bells/.test(CL), 'the Winter Market\'s Christmas tune (wxmas, v2.33.2)');
// the capture
const FACTS = JSON.parse(fs.readFileSync(path.join(CAPS, 'facts.json'), 'utf8'));
need(FACTS.date === DATE && FACTS.jst === DATE && FACTS.layout === 'desktop', 'the capture is not the game on ' + DATE);
need(/^Your yard, day, snow, winter$/.test(FACTS.place.yard.scene) && FACTS.place.yard.labels.includes('Dog house: ' + KENNEL) && FACTS.place.yard.labels.some((l) => /^Snowdrift/.test(l)), 'the yard in snow with the kennel: ' + JSON.stringify(FACTS.place.yard.labels));
need(FACTS.houseBefore === BOX && FACTS.decorBefore.length === 0 && FACTS.warm === true, 'the yard before: the Cardboard Box, nothing out, Noodle warm in the sweater');
need(FACTS.end.house === KENNEL && DECOR.every((d) => FACTS.end.out.includes(d.n)) && FACTS.end.body === SWEATER && FACTS.end.warm === true, 'the yard after: ' + JSON.stringify(FACTS.end));
need(FACTS.tapes.yard === 2, 'the yard\'s washi-tape corners');
// every thing that pops is inside the safe zone (x 60..850, y 270..1440): all of them in the wide shot, each in its own camera (the sway's 2 px allowed)
{ const PB = FACTS.end.popBoxes; need(PB && Object.keys(PB).length === 7, 'the capture has no pop boxes');
  const inSafe = (c, q) => { const b = [(q[0] - c.x0) * c.S, q[1] * c.S + c.OY, (q[2] - c.x0) * c.S, q[3] * c.S + c.OY]; return b[0] >= 58 && b[2] <= 852 && b[1] >= 268 && b[3] <= 1442 ? '' : b.map(Math.round).join(','); };
  for (const [k, q] of Object.entries(PB)) { const w = inSafe(CAMS.W, q), o = inSafe(CAMS[CAM_OF[k]], q); need(!w && !o, k + ' is outside the safe zone: wide ' + w + ' own ' + o); } }

// ---- the words ----
const ITEMS = [{ k: 'kennel', n: KENNEL, price: 900 }].concat(DECOR.map((d) => ({ k: d.k, n: d.n, price: PRICE[d.k] })));
const TOTAL = ITEMS.reduce((a, i) => a + i.price, 0);
need(TOTAL === 1570, 'the total is ' + TOTAL);
const HOOK = ["Your dog's yard vs", "Noodle's Christmas yard."], HOOKSUB = "Don't lie: 1 to 10?";
const BEFORE = ['It started as', 'a Cardboard Box'];
const SHOW = ["Noodle's Christmas yard", '7 things, ' + TOTAL.toLocaleString('en') + ' coins'];
const ASK = ['Be honest:', '1 to 10?'];
const allText = JSON.stringify([HOOK, HOOKSUB, BEFORE, SHOW, ASK, ITEMS.map((i) => [i.n, i.price + ' coins · Winter Market'])]);
const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
const defs = ITEMS.concat([{ k: 'box' }]).map((it) => { const s = fs.readFileSync(path.join(CAPS, 'items', it.k + '.svg'), 'utf8'), vb = /viewBox="([^"]+)"/.exec(s);
  if (!vb || />\?<\/text>/.test(s)) throw new Error('no drawing for ' + it.k); return `<symbol id="it_${it.k}" viewBox="${vb[1]}">${inner(s)}</symbol>`; }).join('');
const CARD = [60, 1210, 850, 1440];   // under Noodle (30 Nov review: the yard drawn big above him; its clouds and fence leave no sky band for it)
const POPS = Object.fromEntries([['kennel', P.B.kennel + KENNEL_POP]].concat(DECOR.map((d) => [d.k, P.B[d.k] + 0.04])));

const pageJs = `
const CARD=${JSON.stringify(CARD)}, ITEMS=${JSON.stringify(ITEMS)}, HOOK=${JSON.stringify(HOOK)}, HOOKSUB=${JSON.stringify(HOOKSUB)}, BEFORE=${JSON.stringify(BEFORE)}, SHOW=${JSON.stringify(SHOW)}, ASK=${JSON.stringify(ASK)}, POPS=${JSON.stringify(POPS)};
// a crayon star (drawn, no emoji)
function star(cx, cy, r, fill){ let d=''; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, q=i%2?r*0.45:r; d+=(i?'L':'M')+f2(cx+q*Math.cos(a))+' '+f2(cy+q*Math.sin(a)); }
  return '<path d="'+d+'Z" fill="'+fill+'" stroke="'+PEN+'" stroke-width="3.5" stroke-linejoin="round"/>'; }
function shell(op, u, body){ const [x0,y0,x1,y1]=CARD, cx=(x0+x1)/2, cy=(y0+y1)/2, s=0.95+0.05*sm(u/0.22);
  return '<g opacity="'+f2(op)+'" transform="translate('+f2(cx)+' '+f2(cy)+') scale('+f2(s)+') translate('+f2(-cx)+' '+f2(-cy)+')"><rect data-apart="card" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" rx="34" fill="'+CREAM+'" stroke="'+PEN+'" stroke-width="7"/>'+body+'</g>'; }
const AX=82, AY=CARD[1]+20, AW=178, TX=AX+AW+18, TW=CARD[2]-22-TX;
function artBox(id, u){ const inner='<use href="#it_'+id+'" x="'+(AX+12)+'" y="'+(AY+12)+'" width="'+(AW-24)+'" height="'+(AW-24)+'"/>';
  return '<rect x="'+AX+'" y="'+AY+'" width="'+AW+'" height="'+AW+'" rx="22" fill="#FFF3CF" stroke="'+PEN+'" stroke-width="4"/>'+(u==null?inner:popG(inner,AX+AW/2,AY+AW/2,u,1)); }
// the yard's stars: one for each thing in the yard at time t
function stars(t, cx){ let m=''; const y=CARD[3]-36; ITEMS.forEach((it,j)=>{ const x=(cx==null?TX+TW/2:cx)+(j-3)*58, u=t-POPS[it.k]; m+=u<0?star(x,y,22,'#F2EAD8'):popG(star(x,y,22,'#F6C945'),x,y,u,1); }); return m; }
window.overlay=function(t, b, lt, i, fade, N){
  const cop=fade*(i===0?1:sm((lt+0.06)/0.14)), u=i===0?1:lt+0.06, [x0,y0,x1,y1]=CARD;
  if(b.k==='hook'){ const z=fitS(HOOK[1],60,700); return shell(fade,1,tbox(x0+20,y0+14,x1-x0-40,y1-y0-28,[{s:HOOK[0],size:z,pitch:z*1.05},{s:HOOK[1],size:z,pitch:z*1.15},{s:HOOKSUB,size:fitS(HOOKSUB,62,700),fill:RED}])); }
  if(b.k==='ask') return linesCard(CARD, cop, [{s:ASK[0],size:70,pitch:84},{s:ASK[1],size:92,fill:RED}], true);
  if(b.k==='show') return shell(cop,u,'<g>'+tbox(x0+20,y0+16,x1-x0-40,y1-y0-80,[{s:SHOW[0],size:fitS(SHOW[0],62,700),fill:RED,pitch:66},{s:SHOW[1],size:fitS(SHOW[1],46,700)}])+'</g>'+stars(t,(x0+x1)/2));
  let m='', it=ITEMS.find((x)=>x.k===b.k);
  if(b.k==='kennel'&&t<POPS.kennel){ m+=artBox('box',null)+tbox(TX,y0+18,TW,y1-y0-90,[{s:BEFORE[0],size:fitS(BEFORE[1],50,TW),pitch:56},{s:BEFORE[1],size:fitS(BEFORE[1],50,TW),fill:RED}]); }
  else { const pu=b.k==='kennel'?t-POPS.kennel:lt+0.06;
    m+=artBox(it.k,pu)+tbox(TX,y0+18,TW,y1-y0-90,[{s:it.n,size:fitS(it.n,58,TW),fill:RED,pitch:62},{s:it.price+' coins · Winter Market',size:fitS(it.price+' coins · Winter Market',40,TW)}]); }
  m+=stars(t);
  return shell(cop,u,m); };
`;
kit.build({ name: 'yard', WORK, VO, CAPS, ROOT, ART_ROOT, VOJSON, P, CAMS,
  KEEP: {}, blockAt: () => [CARD], floorY: 600, defs, pageJs, allText,
  music: { place: 'fmarket', fest: 'winter', tune: 'xmas', time: 'day', weather: 'snow' },
  stingers: (P) => Object.values(POPS).map((at) => ({ at: at + 0.02, name: 'xp' })).concat([{ at: P.B.show, name: 'sparkle' }]),
  ticks: (P) => [P.B.kennel + 0.06, P.B.ask + 0.06],
  events: (P) => Object.entries(POPS).map(([k, at]) => [Math.round(at * 30), 'pop ' + k]),
  mp4: path.join(OUT, 'doodle-doggo-christmas-yard.mp4') });
