// "Don't give your dog gingerbread. Give them these 2 instead." (Wed 2 Dec 2026; script, shots, hook scores and facts: docs/marketing/BAKERY_REEL.md).
// English cut only, 1080 x 1920, 30 fps. The picture is the game footage of capture_bakery.js (the Town Square on 2 Dec 2026 with Baker Bea's
// Winter Stall, on the frozen page clock); this script lays one REVIEW CARD under Noodle (x 60..850, y 1130..1440): on the left the game's own
// drawing of the thing (PawArt.item) and its price, on the right its name, the game's own safety lesson (FOOD tip, shortened, still true) and
// Noodle's five crayon paws. The hook card shows both treats from frame 1; the "why" card a red crayon no-sign; the ask a card with an arrow down;
// then our standard end card for 2.5 s. Every name, price, line and date is checked against main below; the build stops if one changed.
// Voice: Noodle, Kokoro af_bella 1.1x (vo_bakery.json). Music: the game's own Town Square music (mods/pawaudio.js, place square, cloudy, day)
// 11 dB under the voice; the game's coin chime on each price, its xp sparkle on Noodle's paws, a soft tick on each card.
//
//   ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/build_bakery.js <workdir> <vo dir>
//   ONLY=stills (TS=a,b,...), CHECK=1 (every frame's checks), FRAMES=a-b (re-render those frames, same sound), LOOSE=1 (stills: report, go on).
const path = require('path'), fs = require('fs');
const kit = require('../dec_kit.js');
const { plan, CAMS, ITEMS, DATE } = require('./capture_bakery.js');
const ROOT = path.join(__dirname, '..', '..', '..', '..'), OUT = __dirname;
const ART_ROOT = process.env.ART_ROOT ? path.resolve(process.env.ART_ROOT) : ROOT;
const WORK = path.resolve(process.argv[2] || 'bakery_work'), VO = path.resolve(process.argv[3] || path.join(WORK, 'vo'));
const CAPS = path.resolve(process.env.CAPS || path.join(WORK, 'caps'));
const VOJSON = JSON.parse(fs.readFileSync(path.join(__dirname, 'vo_bakery.json'), 'utf8'));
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
need(FACTS.place.square.labels.includes("Baker Bea's Winter Stall") && FACTS.place.square.labels.includes('Ugly Sweater Contest banner') && /Town Square, day, cloudy, winter/.test(FACTS.place.square.scene), 'the Square on 2 Dec: ' + JSON.stringify(FACTS.place.square.labels));
need(FACTS.props.C1.stall && FACTS.props.C1.fountain, 'the capture has no stall or fountain box');
need(FACTS.tapes.square === 2, 'the Square\'s washi-tape corners');

// ---- the words ----
const PRICE = { carob: 8, cookies: 9, kennel: 900 };
const NAME = { carob: ['Warm Carob Cup'], cookies: ['Snowflake Oat Cookies'], kennel: ['Gingerbread Kennel'] };
// each card line is a part of the game's own line (TIP above, the kennel's note), shortened, still true
const LESSON = { carob: ['Carob only looks like cocoa.', 'Real chocolate is poison', 'to dogs.'], cookies: ['Oats, egg and pumpkin, baked plain.', 'No macadamia nuts:', 'they make dogs ill.'],
  kennel: ['A look, not a snack.', 'Wood all the way through.'] };
const WHY = ['Nutmeg and other baking spices,', 'plus sugar or xylitol in some', 'recipes, can make dogs ill.'];
const HOOK = { head: ["Don't give your dog", 'gingerbread.'], sub: 'Give them these 2 instead!', label: 'Winter Stall' };
const ASK = { head: 'Cup or cookies?', sub: 'Tell me below!' };
const allText = [NAME, LESSON, WHY, HOOK, ASK, Object.values(PRICE).map((p) => p + ' coins'), 'No'].map((x) => JSON.stringify(x)).join(' ');
// the item drawings (PawArt.item of main, saved by the capture), 64 x 64
const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
const defs = ITEMS.map((it) => { const s = fs.readFileSync(path.join(CAPS, 'items', it.k + '.svg'), 'utf8'); if (!/viewBox="0 0 64 64"/.test(s) || />\?<\/text>/.test(s)) throw new Error('no item drawing for ' + it.n);
  return `<symbol id="it_${it.k}" viewBox="0 0 64 64">${inner(s)}</symbol>`; }).join('');
// the card's box (frame px): Noodle's drawn box ends at y 1114 in every pose, the card starts 32 px under him
const CARD = [60, 1146, 850, 1440];

const pageJs = `
const CARD=${JSON.stringify(CARD)}, NAME=${JSON.stringify(NAME)}, LESSON=${JSON.stringify(LESSON)}, PRICE=${JSON.stringify(PRICE)}, WHY=${JSON.stringify(WHY)}, HOOK=${JSON.stringify(HOOK)}, ASK=${JSON.stringify(ASK)};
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
function review(k, lt){ const y0=CARD[1];
  let m=artBox('<use href="#it_'+k+'" x="'+(82+23)+'" y="'+(y0+22+21)+'" width="168" height="168"/>', PRICE[k]+' coins');
  const nm=NAME[k].join(' '), nz=fitS(nm,58,RW-16);
  m+=tbox(RX, y0+16, RW, 70, [{s:nm,size:nz,fill:RED}]);
  const L=LESSON[k], lz=Math.min.apply(null,L.map((s)=>fitS(s,46,RW-16))), lh=k==='kennel'?CARD[3]-y0-110:CARD[3]-y0-180;
  m+=tbox(RX, y0+92, RW, lh, L.map((s)=>({s,size:lz,pitch:lz*1.1})));
  // Noodle's five paws, one after another from 0.9 s (the kennel: none, it is not a snack)
  if(k!=='kennel'){ const py=CARD[3]-46; for(let j=0;j<5;j++){ const u=lt-0.9-j*0.16, px=RX+RW/2+(j-2)*76; m+=u<0?paw(px,py,26,'#F2EAD8'):popG(paw(px,py,26,'#F6C945'),px,py,u,1); } }
  return m; }
window.overlay=function(t, b, lt, i, fade, N){
  const cop=fade*(i===0?1:sm((lt+0.06)/0.14)), u=i===0?1:lt+0.06;
  if(b.k==='hook'){ // both treats on the card from the first frame (the payoff in frame 1)
    const y0=CARD[1], ins='<use href="#it_carob" x="'+(82+6)+'" y="'+(y0+22+8)+'" width="118" height="118"/><use href="#it_cookies" x="'+(82+92)+'" y="'+(y0+22+88)+'" width="118" height="118"/>';
    const L=HOOK.head.map((s)=>({s,size:fitS(HOOK.head[0],56,RW-16),pitch:60})).concat([{s:HOOK.sub,size:fitS(HOOK.sub,46,RW-16),fill:RED,pitch:50}]);
    return card(fade,1,artBox(ins,HOOK.label)+tbox(RX, y0+20, RW, CARD[3]-y0-40, L)); }
  if(b.k==='why'){ // a red crayon no-sign, and the lesson
    const y0=CARD[1], cx=82+107, cy=y0+22+106, r=84;
    const sign='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#FFFDF7" stroke="'+RED+'" stroke-width="16"/><path d="M'+f2(cx-r*0.68)+' '+f2(cy+r*0.68)+'L'+f2(cx+r*0.68)+' '+f2(cy-r*0.68)+'" stroke="'+RED+'" stroke-width="16" stroke-linecap="round"/>';
    const L=WHY.map((s)=>({s,size:fitS(WHY[0],46,RW-16),pitch:54}));
    return card(cop,u,artBox(popG(sign,cx,cy,lt-0.05,1),'No gingerbread')+tbox(RX, y0+20, RW, CARD[3]-y0-40, L)); }
  if(b.k==='ask'){ return linesCard(CARD, cop, [{s:ASK.head,size:fitS(ASK.head,92,560),pitch:96},{s:ASK.sub,size:fitS(ASK.sub,60,560),fill:RED}], true); }
  return card(cop,u,review({one:'carob',two:'cookies',kennel:'kennel'}[b.k],lt)); };
`;

kit.build({ name: 'bakery', WORK, VO, CAPS, ROOT, ART_ROOT, VOJSON, P, CAMS,
  // the Square's things: the capture's boxes (the floor props, the stall, the banner, the easel, our snow patches)
  KEEP: {},
  blockAt: () => [CARD], floorY: 560, defs, pageJs, allText: allText + ' No gingerbread',   // his feet on the open paving at the drawing's front
  music: { place: 'square', time: 'day', weather: 'cloudy' },
  stingers: (P) => [{ at: P.B.one, name: 'coin', amount: 8 }, { at: P.B.two, name: 'coin', amount: 9 }, { at: P.B.kennel, name: 'coin', amount: 900 },
    { at: P.B.one + 0.9, name: 'xp' }, { at: P.B.two + 0.9, name: 'xp' }],
  ticks: (P) => [P.B.why + 0.06, P.B.ask + 0.06],
  events: (P) => [[Math.round((P.B.one + 0.9) * 30), 'paws'], [Math.round((P.B.two + 0.9) * 30), 'paws'], [Math.round((P.B.why) * 30), 'no-sign pop']],
  mp4: path.join(OUT, 'doodle-doggo-gingerbread.mp4') });
