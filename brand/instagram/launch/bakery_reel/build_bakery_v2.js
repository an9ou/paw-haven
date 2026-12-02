// "1 Christmas cookie your dog should never eat" (v2 of the gingerbread Reel; owner, 2 Dec 2026: a stronger hook and a much simpler background;
// docs/marketing/BAKERY_REEL.md, section v2). English cut only, 1080 x 1920, 30 fps. The picture is the game footage of capture_bakery_v2.js
// (Baker Bea's Winter Stall alone on the Square's snow, the Gingerbread Kennel alone on the kennel beat, on the frozen page clock); this script
// lays v1's review card under Noodle (x 60..850, y 1146..1440), a gentle snowfall, and the new hook card: "1 Christmas cookie your dog should
// never eat" with a "?" from frame 1, the answer ("Gingerbread!", the red no-sign) on the word. The facts are v1's, checked against main below.
// Voice: Noodle, Kokoro af_bella 1.1x (vo_bakery_v2.json). Music: the game's own Winter Market Christmas tune (mods/pawaudio.js, place fmarket,
// fest winter, tune xmas) 11 dB under the voice; the game's coin chime on each price, its xp sparkle on Noodle's paws, a soft tick on the cards.
//
//   ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/build_bakery_v2.js <workdir> <vo dir>
//   ONLY=stills (TS=a,b,...), CHECK=1 (every frame's checks), FRAMES=a-b (re-render those frames, same sound), LOOSE=1 (stills: report, go on).
const path = require('path'), fs = require('fs');
const kit = require('../dec_kit.js');
const { plan, CAMS, ITEMS, DATE, REVEAL } = require('./capture_bakery_v2.js');
const ROOT = path.join(__dirname, '..', '..', '..', '..'), OUT = __dirname;
const ART_ROOT = process.env.ART_ROOT ? path.resolve(process.env.ART_ROOT) : ROOT;
const WORK = path.resolve(process.argv[2] || 'bakery_work'), VO = path.resolve(process.argv[3] || path.join(WORK, 'vo'));
const CAPS = path.resolve(process.env.CAPS || path.join(WORK, 'caps'));
const VOJSON = JSON.parse(fs.readFileSync(path.join(__dirname, 'vo_bakery_v2.json'), 'utf8'));
const VOD = JSON.parse(fs.readFileSync(path.join(VO, 'vo.json'), 'utf8')).dur, P = plan(VOD);

// ---- the facts, checked against main (the game's own words and numbers) ----
const need = (ok, what) => { if (!ok) throw new Error('the game changed: ' + what); };
const SRC = (f) => fs.readFileSync(path.join(ART_ROOT, 'game', 'src', f), 'utf8');
const EN = JSON.parse(fs.readFileSync(path.join(ART_ROOT, 'game', 'i18n', 'en.json'), 'utf8'));
const CORE = SRC('00_core.js'), FEST = SRC('26_festival.js'), CL = fs.readFileSync(path.join(ART_ROOT, 'CHANGELOG.md'), 'utf8');
const row = (n) => { const m = new RegExp("\\{ n: '" + n.replace(/'/g, "\\\\'") + "',[^\\n]*").exec(CORE); if (!m) throw new Error('no row for ' + n); return m[0].replace(/\\'/g, "'"); };
// the dates: Snow Days from 1 Dec (Baker Bea's Winter Stall stands while festOn('snow')), the Winter Lights 1 to 25 Dec
need(CORE.includes("return { snow: md >= '12-01' || md <= '02-29', lights: md >= '12-01' && md <= '12-25', newyear: md >= '12-26' || md <= '01-07' };"), 'festNow: snow from 12-01');
need(FEST.includes("const fsAnyOn = () => festOn('leaf') || festOn('halloween') || festOn('snow');") && /fsKind = \(\) => \(festOn\('halloween'\) \? 'halloween' : festOn\('leaf'\) \? 'leaf' : festOn\('newyear'\) \? 'newyear' : festOn\('snow'\) \? 'winter'/.test(FEST), 'the Winter Stall stands in the Snow Days');
need(FEST.includes("return FOOD.filter((f) => f.fest && !f.ed && !f.fm && on(f))"), 'the stall sells the FOOD rows of the festival that is on');
need(FEST.includes("winter {Baker Bea's Winter Stall}") && FEST.includes("phone: [196, 380, 110, 109]"), 'the stall\'s name and its phone spot beside the fountain');
need(/v2\.8 Winter & New Year \| Snow Days \(1 Dec to end of Feb, by the date in Japan\)/.test(CL) && /4 foods, each with a two-sentence lesson \(Warm Carob Cup, Snowflake Oat Cookies, Snow Day Stew, Pup Kinton\)/.test(CL), 'CHANGELOG v2.8 rows');
// the two treats: Baker Bea's (fest 'snow'), their prices, their lessons
const R = { carob: row('Warm Carob Cup'), cookies: row('Snowflake Oat Cookies'), kennel: row('Gingerbread Kennel') };
need(/fest: 'snow', price: 8,/.test(R.carob) && /snack: true/.test(R.carob), 'Warm Carob Cup: 8 coins, a snow-festival snack');
need(/fest: 'snow', price: 9,/.test(R.cookies) && /snack: true/.test(R.cookies), 'Snowflake Oat Cookies: 9 coins, a snow-festival snack');
const TIP = { carob: 'Carob is safe for dogs and only looks like cocoa. Real cocoa and chocolate are poison to them, so the mugs never get mixed up.',
  cookies: 'Rolled oats, egg and pumpkin, baked plain. Festive cookies often hide macadamia nuts, which make dogs wobbly and ill, so these have none.' };
need(R.carob.includes("tip: '" + TIP.carob + "'") && EN['data.food.warm_carob_cup.tip'] === TIP.carob && EN['data.food.warm_carob_cup.n'] === 'Warm Carob Cup', 'the Warm Carob Cup lesson');
need(R.cookies.includes("tip: '" + TIP.cookies + "'") && EN['data.food.snowflake_oat_cookies.tip'] === TIP.cookies && EN['data.food.snowflake_oat_cookies.n'] === 'Snowflake Oat Cookies', 'the Snowflake Oat Cookies lesson');
// the gingerbread answer: the game has no gingerbread food (only the kennel and a costume, "A look, not a snack"); its lessons on baking spices,
// nutmeg and xylitol are the ones the "why" card stands on
const FOOD = /const FOOD = \[[\s\S]*?\n\];/.exec(CORE)[0];
need(!/ginger/i.test(FOOD), 'a gingerbread food is in FOOD now: the answer must be checked again');
need(row('Sweet Potato Bones').includes('Nutmeg and other baking spices stay in the kitchen, they make dogs ill.'), 'the baking-spice lesson (Sweet Potato Bones)');
need(row('Baked Pumpkin Wedges').includes('Plain baked pumpkin, no spice and no sugar. Nutmeg is not for dogs.'), 'the nutmeg lesson (Baked Pumpkin Wedges)');
need(row('Candy Corn Carrots').includes('Real sweets can hold xylitol, which is poison for dogs.'), 'the xylitol lesson (Candy Corn Carrots)');
need(/'Gingerbread Kennel', price: 900, bond: 3/.test(R.kennel) && R.kennel.includes('A look, not a snack: it is wood all the way through.') && EN['data.houses.gingerbread_kennel.n'] === 'Gingerbread Kennel', 'the Gingerbread Kennel row');
// the capture: the game on 2 Dec 2026, the phone layout, the Square, the stall up with the two treats on sale
const FACTS = JSON.parse(fs.readFileSync(path.join(CAPS, 'facts.json'), 'utf8'));
need(FACTS.date === DATE && FACTS.jst === DATE && FACTS.layout === 'phone', 'the capture is not the phone game on ' + DATE);
need(['Warm Carob Cup', 'Snowflake Oat Cookies', 'Snow Day Stew'].every((n) => FACTS.stallItems.includes(n)) && !FACTS.stallItems.includes('Pup Kinton'), 'the stall on 2 Dec: ' + FACTS.stallItems);
need(FACTS.place.square.labels.includes("Baker Bea's Winter Stall") && FACTS.place.square.labels.includes('Ugly Sweater Contest banner') && /Town Square, day, snow, winter/.test(FACTS.place.square.scene), 'the Square on 2 Dec: ' + JSON.stringify(FACTS.place.square.labels));
need(FACTS.props.C1.stall && Object.keys(FACTS.props.C1).length === 1, 'C1: the stall alone, not ' + Object.keys(FACTS.props.C1));
need(FACTS.props.C2['fg:C2:kennel'] && Object.keys(FACTS.props.C2).length === 1, 'C2: the kennel alone, not ' + Object.keys(FACTS.props.C2));
// the simple background: what the capture took out of the picture
const DRESS = JSON.parse(fs.readFileSync(path.join(CAPS, 'dress.json'), 'utf8'));
need(['fountain', 'lampL', 'lampR', 'bench', 'planter', 'tub', 'wnBannerG', 'townV2'].every((k) => DRESS.gone.includes(k)) && DRESS.hid > 600 && DRESS.kinds.ground === 3, 'the simple background: ' + JSON.stringify(DRESS));
need(FACTS.tapes.square === 2, 'the Square\'s washi-tape corners');

// ---- the words ----
const PRICE = { carob: 8, cookies: 9, kennel: 900 };
const NAME = { carob: ['Warm Carob Cup'], cookies: ['Snowflake Oat Cookies'], kennel: ['Gingerbread Kennel'] };
// each card line is a part of the game's own line (TIP above, the kennel's note), shortened, still true
const LESSON = { carob: ['Carob only looks like cocoa.', 'Chocolate is poison to dogs.'], cookies: ['No macadamia nuts:', 'they make dogs ill.'],
  kennel: ['A look, not a snack.', 'Wood all the way through.'] };
const WHY = ['Nutmeg and other baking spices,', 'plus sugar or xylitol in some', 'recipes, can make dogs ill.'];
const HOOK = { head: ['1 Christmas cookie', 'your dog should', 'never eat'], q: 'Which one?', a: 'Gingerbread!', guess: 'Guess!', no: 'No gingerbread' };
const ASK = { head: 'Cup or cookies?', sub: 'Tell me below!' };
const allText = [NAME, LESSON, WHY, HOOK, ASK, Object.values(PRICE).map((p) => p + ' coins'), '?'].map((x) => JSON.stringify(x)).join(' ');
// the item drawings (PawArt.item of main, saved by the capture), 64 x 64
const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
const defs = ITEMS.map((it) => { const s = fs.readFileSync(path.join(CAPS, 'items', it.k + '.svg'), 'utf8'); if (!/viewBox="0 0 64 64"/.test(s) || />\?<\/text>/.test(s)) throw new Error('no item drawing for ' + it.n);
  return `<symbol id="it_${it.k}" viewBox="0 0 64 64">${inner(s)}</symbol>`; }).join('');
// the card's box (frame px): Noodle's drawn box ends at y 1112 in every pose (+3 px of sway), the card starts 30 px under him
const CARD = [60, 1146, 850, 1440];

const pageJs = `
const CARD=${JSON.stringify(CARD)}, NAME=${JSON.stringify(NAME)}, LESSON=${JSON.stringify(LESSON)}, PRICE=${JSON.stringify(PRICE)}, WHY=${JSON.stringify(WHY)}, HOOK=${JSON.stringify(HOOK)}, ASK=${JSON.stringify(ASK)}, REVEAL=${REVEAL};
// no text touching text (owner, 30 Nov 2026; gta_reel/build_gta.js inkApartCheck): in every text box, the ink boxes of any two lines 12 px apart
function inkApartCheck(root,gap){ const bad=[], n=(e,a)=>parseFloat(e.getAttribute(a)||0);
  root.querySelectorAll('g[data-box]').forEach((g)=>{ const ts=[...g.querySelectorAll(':scope>text')].map((e)=>{ const k=inkOf(e.textContent,n(e,'font-size'),e.getAttribute('font-family')), x=n(e,'x'), y=n(e,'y'); return {s:e.textContent,l:x-k.L,r:x+k.R,t:y-k.A,b:y+k.D}; });
    for(let i=0;i<ts.length;i++) for(let j=i+1;j<ts.length;j++){ const a=ts[i], c=ts[j], g2=Math.max(c.l-a.r, a.l-c.r, c.t-a.b, a.t-c.b); if(g2<gap) bad.push('"'+a.s+'" and "'+c.s+'" '+g2.toFixed(1)+' px'); } });
  return bad; }
window.extraCheck=function(root){ const tt=inkApartCheck(root,12); return tt.length?'text on text: '+tt.join('; '):''; };
// a gentle snowfall (ours, under the cards): 40 small flakes, each on its own slow path; a flake fades out as it nears Noodle, the stall
// (or the kennel) and the card, so nothing is drawn over them
const STALL=[222,282,692,742];
function snow(t, op, N){ let m=''; const away=(x,y,q)=>{ const dx=Math.max(q[0]-x,0,x-q[2]), dy=Math.max(q[1]-y,0,y-q[3]); return sm((Math.hypot(dx,dy)-8)/34); }; for(let j=0;j<40;j++){ const a=Math.sin(j*12.9898)*43758.5453, b=Math.sin(j*78.233)*12543.137, u=a-Math.floor(a), v=b-Math.floor(b);
    const r=2.5+3.5*((u*7)%1), sp=46+50*v, y=((v*1990+u*400+sp*t)%1990)-35, x=((u*1140)-30)+16*Math.sin(t*0.7+j*1.7);
    const o=Math.min(away(x,y,N.box),away(x,y,STALL),away(x,y,CARD)); if(o<=0.02) continue;
    m+='<circle cx="'+f2(x)+'" cy="'+f2(y)+'" r="'+f2(r)+'" fill="#FFFFFF" stroke="#BCCBDA" stroke-width="1.5" opacity="'+f2(o)+'"/>'; }
  return '<g opacity="'+f2(0.85*op)+'">'+m+'</g>'; }
// a crayon paw (drawn, no emoji): a pad and four toes
function paw(cx, cy, r, fill){ const e=(dx,dy,rx,ry)=>'<ellipse cx="'+f2(cx+dx*r)+'" cy="'+f2(cy+dy*r)+'" rx="'+f2(rx*r)+'" ry="'+f2(ry*r)+'" fill="'+fill+'" stroke="'+PEN+'" stroke-width="3"/>';
  return e(0,0.28,0.5,0.4)+e(-0.52,-0.22,0.2,0.25)+e(-0.18,-0.5,0.2,0.25)+e(0.18,-0.5,0.2,0.25)+e(0.52,-0.22,0.2,0.25); }
// the left box of a card: a cream square with the drawing(s), a line under it
function artBox(inner, label){ const x=82, y=CARD[1]+22, w=214, h=212;
  let m='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="24" fill="#FFF3CF" stroke="'+PEN+'" stroke-width="4"/>'+inner;
  if(label) m+=tbox(x, y+h+6, w, CARD[3]-(y+h+6)-14, [{s:label,size:fitS(label,40,w-10),fill:'#8A5A3C'}]);
  return m; }
function card(op, u, body){ const [x0,y0,x1,y1]=CARD, cx=(x0+x1)/2, cy=(y0+y1)/2, s=0.95+0.05*sm(u/0.22);
  return '<g opacity="'+f2(op)+'" transform="translate('+f2(cx)+' '+f2(cy)+') scale('+f2(s)+') translate('+f2(-cx)+' '+f2(-cy)+')"><rect data-apart="card" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" rx="34" fill="'+CREAM+'" stroke="'+PEN+'" stroke-width="7"/>'+body+'</g>'; }
// the right side: x 318..830
const RX=318, RW=512;
function noSign(){ const y0=CARD[1], cx=82+107, cy=y0+22+106, r=84;
  return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#FFFDF7" stroke="'+RED+'" stroke-width="16"/><path d="M'+f2(cx-r*0.68)+' '+f2(cy+r*0.68)+'L'+f2(cx+r*0.68)+' '+f2(cy-r*0.68)+'" stroke="'+RED+'" stroke-width="16" stroke-linecap="round"/>'; }
function review(k, lt){ const y0=CARD[1];
  let m=artBox('<use href="#it_'+k+'" x="'+(82+23)+'" y="'+(y0+22+21)+'" width="168" height="168"/>', PRICE[k]+' coins');
  const nm=NAME[k].join(' '), nz=fitS(nm,58,RW-16);
  m+=tbox(RX, y0+16, RW, 70, [{s:nm,size:nz,fill:RED}]);
  const L=LESSON[k], lz=Math.min.apply(null,L.map((s)=>fitS(s,50,RW-16))), lh=k==='kennel'?CARD[3]-y0-110:CARD[3]-y0-180;
  m+=tbox(RX, y0+92, RW, lh, L.map((s)=>({s,size:lz,pitch:lz*1.22})));
  // Noodle's five paws, one after another from 0.9 s (the kennel: none, it is not a snack)
  if(k!=='kennel'){ const py=CARD[3]-46; for(let j=0;j<5;j++){ const u=lt-0.9-j*0.16, px=RX+RW/2+(j-2)*76; m+=u<0?paw(px,py,26,'#F2EAD8'):popG(paw(px,py,26,'#F6C945'),px,py,u,1); } }
  return m; }
window.overlay=function(t, b, lt, i, fade, N){
  const cop=fade*(i===0?1:sm((lt+0.06)/0.14)), u=i===0?1:lt+0.06, y0=CARD[1], sn=snow(t, fade, N);
  if(b.k==='hook'){ // the question from the first frame (a "?" in the box); the answer on the word "gingerbread": the red no-sign, "Gingerbread!"
    const rv=lt-REVEAL, hz=Math.min.apply(null,HOOK.head.map((s)=>fitS(s,56,RW-16))), sy=y0+198, sh=CARD[3]-sy-14, scx=RX+RW/2, scy=sy+sh/2;
    const art=rv<0?artBox(tbox(82, y0+22, 214, 212, [{s:'?',size:190,fill:RED}]), HOOK.guess):artBox(popG(noSign(),82+107,y0+22+106,rv,1), HOOK.no);
    const head=tbox(RX, y0+14, RW, 180, HOOK.head.map((s)=>({s,size:hz,pitch:60})));
    const ans=rv<0?tbox(RX, sy, RW, sh, [{s:HOOK.q,size:fitS(HOOK.q,56,RW-16),fill:'#8A5A3C'}]):popG(tbox(RX, sy, RW, sh, [{s:HOOK.a,size:fitS(HOOK.a,70,RW-16),fill:RED}]),scx,scy,rv,1);
    return sn+card(fade,1,art+head+ans); }
  if(b.k==='why'){ // the red crayon no-sign stays, and the lesson
    const L=WHY.map((s)=>({s,size:fitS(WHY[0],46,RW-16),pitch:54}));
    return sn+card(cop,u,artBox(noSign(),HOOK.no)+tbox(RX, y0+20, RW, CARD[3]-y0-40, L)); }
  if(b.k==='ask'){ return sn+linesCard(CARD, cop, [{s:ASK.head,size:fitS(ASK.head,92,560),pitch:96},{s:ASK.sub,size:fitS(ASK.sub,60,560),fill:RED}], true); }
  return sn+card(cop,u,review({one:'carob',two:'cookies',kennel:'kennel'}[b.k],lt)); };
`;

kit.build({ name: 'bakery_v2', WORK, VO, CAPS, ROOT, ART_ROOT, VOJSON, P, CAMS,
  KEEP: {},
  blockAt: () => [CARD], floorY: 560, defs, pageJs, allText,   // his feet on the open snow at the drawing's front
  music: { place: 'fmarket', fest: 'winter', tune: 'xmas', time: 'day', weather: 'snow' },
  stingers: (P) => [{ at: P.B.one, name: 'coin', amount: 8 }, { at: P.B.two, name: 'coin', amount: 9 }, { at: P.B.kennel, name: 'coin', amount: 900 },
    { at: P.B.one + 0.9, name: 'xp' }, { at: P.B.two + 0.9, name: 'xp' }],
  ticks: (P) => [P.B.hook + REVEAL, P.B.why + 0.06, P.B.ask + 0.06],
  events: (P) => [[Math.round((P.B.one + 0.9) * 30), 'paws'], [Math.round((P.B.two + 0.9) * 30), 'paws'], [Math.round((P.B.hook + REVEAL) * 30), 'the answer: no-sign pop, Gingerbread!']],
  mp4: path.join(OUT, 'doodle-doggo-gingerbread-v2.mp4') });
