// "Draw your own" (v2.36 design, not built): the owner's mock pictures.
//   NODE_PATH=$(npm root -g) node docs/design/draw-your-own/make_mocks.js
// writes, beside this file:
//   draw_screen.png   the drawing screen on a phone (360 x 640, at 2x)
//   share_picture.png the share picture (1080 x 1350): a dog in its own yard wearing a drawn bandana, the drawn flag, the drawing and its code
//   code_sheet.png    what a player sees after typing a friend's code (360 x 640, at 2x)
// A mock only: nothing in the game changes. The dog, the yard, the dog house and the pennant style come from the game's own art files
// (window.PawArt); the two new drawings (the Doodle Bandana on the dog and the Doodle Flag) are added in memory only, the way V236.md 9 asks
// the art part to draw them, so the pictures show what the game would draw. The code is made by the real code format of V236.md 4.
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const b64 = (f) => fs.readFileSync(path.join(ROOT, f)).toString('base64');

/* ---------------- the crayons (V236.md 4: index order is for ever) ---------------- */
const PAL = [
  ['Cream', '#FFF6E4'], ['Pink', '#F47C9C'], ['Red', '#E8322B'], ['Yellow', '#FFD84A'],
  ['Green', '#3FA45A'], ['Blue', '#4FA8E6'], ['Purple', '#A98BE3'], ['Ink', '#5B3D32']
];
const HEX = PAL.map((p) => p[1]);

/* ---------------- the example drawing: a red heart on blue, left and right the same (2 crayons, mirrored: the shortest kind of code) ---------------- */
const ROWS = [
  '55555555',
  '52255225',
  '52222225',
  '52222225',
  '55222255',
  '55522555',
  '55555555',
  '55555555'
];
const CELLS = ROWS.join('');

/* ---------------- the code (V236.md 4) ---------------- */
const ALPH = '023456789ABCDEFGHJKMNPQRSTUVWXYZ';
function fnv(bits) { // FNV-1a 32 over the payload packed into bytes (MSB first, last byte padded with 0)
  let h = 0x811c9dc5; for (let i = 0; i < bits.length; i += 8) { const byte = parseInt((bits.slice(i, i + 8) + '0000000').slice(0, 8), 2); h ^= byte; h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0;
}
function encode(cells, item) {
  const c = [...cells].map(Number), mir = [0, 1, 2, 3, 4, 5, 6, 7].every((y) => [0, 1, 2, 3].every((x) => c[y * 8 + x] === c[y * 8 + 7 - x]));
  const used = [...new Set(c)].sort((a, b) => a - b);
  const mode = used.length === 1 ? 3 : used.length <= 2 ? 0 : used.length <= 4 ? 1 : 2;
  let pal = mode === 2 ? [0, 1, 2, 3, 4, 5, 6, 7] : used.slice();
  const want = mode === 3 ? 1 : mode === 0 ? 2 : mode === 1 ? 4 : 8;
  for (let k = 0; pal.length < want; k++) if (!pal.includes(k)) pal.push(k);
  pal.sort((a, b) => a - b);
  const bitsPer = [1, 2, 3, 0][mode], B = (v, n) => v.toString(2).padStart(n, '0');
  let s = B(0, 2) + B(item, 2) + (mir ? '1' : '0') + B(mode, 2);
  if (mode !== 2) pal.forEach((p) => { s += B(p, 3); });
  if (bitsPer) for (let y = 0; y < 8; y++) for (let x = 0; x < (mir ? 4 : 8); x++) s += B(pal.indexOf(c[y * 8 + x]), bitsPer);
  s += B(fnv(s) & 1023, 10);
  while (s.length % 5) s += '0';
  let out = ''; for (let i = 0; i < s.length; i += 5) out += ALPH[parseInt(s.slice(i, i + 5), 2)];
  return { code: out, bits: s.length, mir, mode };
}
const group = (t) => 'DRAW-' + t.match(/.{1,4}/g).join('-');
const ENC = encode(CELLS, 0);
const CODE = group(ENC.code);

// the code lengths of every kind of drawing, for the design doc (printed, not drawn)
function lengths() {
  const out = [];
  const make = (n, mir) => { let s = ''; for (let i = 0; i < 64; i++) s += String(n <= 1 ? 0 : (i * 7 + (i >> 3) * 3) % n); if (n === 2) s = s.replace(/[^0]/g, '1'); return s; };
  [[1, 'one colour'], [2, '2 colours'], [4, '3-4 colours'], [8, '5-8 colours']].forEach(([n, lab]) => {
    const full = make(n), half = [...Array(8)].map((_, y) => { const r = full.slice(y * 8, y * 8 + 4); return r + [...r].reverse().join(''); }).join('');
    out.push(`${lab}: mirrored ${encode(half, 0).code.length}, not mirrored ${encode(full, 0).code.length}`);
  });
  return out;
}

/* ---------------- the art, in memory only ---------------- */
// the Doodle Bandana on the dog: the Tokyo bandanas' triangle and knot (tkBand), the 8 x 8 drawing laid flat over the triangle's box (top row
// along the top edge, the tip at the bottom middle) and cut to the triangle, a plain polygon cut, no clipPath (the dog art rule)
const DOG_ADD = `
NECK2['Doodle Bandana']=function(h,s,L,HT){
  const D=(typeof window!=='undefined'&&window.__DW)||null,cells=D&&D.cells,pal=D&&D.pal;
  const cnt={};if(cells)for(const ch of cells)cnt[ch]=(cnt[ch]||0)+1;
  const bg=cells?Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]:null,cloth=cells?pal[+bg]:'#FFF6E4';
  tkBand(h,s,L,HT,cloth,(Q,z)=>{
    const tri=[Q(0,0),Q(1,0),Q(.5,1)],cx=(tri[0][0]+tri[1][0]+tri[2][0])/3,cy=(tri[0][1]+tri[1][1]+tri[2][1])/3,ins=tri.map(p=>[p[0]+(cx-p[0])*.06,p[1]+(cy-p[1])*.06]);
    const mid=Q(.5,0),tip=Q(.5,1),dn=[tip[0]-mid[0],tip[1]-mid[1]],F=(x,y)=>{const a=Q(x,0);return[a[0]+dn[0]*y,a[1]+dn[1]*y]};
    const cut=(poly)=>{let out=poly;for(let i=0;i<3;i++){const A=ins[i],B=ins[(i+1)%3],side=p=>(B[0]-A[0])*(p[1]-A[1])-(B[1]-A[1])*(p[0]-A[0]),sg=side(ins[(i+2)%3])>0?1:-1,inn=p=>side(p)*sg>=0,inp=out;out=[];
      for(let j=0;j<inp.length;j++){const P=inp[j],R=inp[(j+1)%inp.length],a=inn(P),b=inn(R);if(a)out.push(P);if(a!==b){const sp=side(P),sr=side(R),t=sp/(sp-sr);out.push([P[0]+(R[0]-P[0])*t,P[1]+(R[1]-P[1])*t])}}if(!out.length)break}return out};
    if(!cells){h.line([Q(.08,.12),Q(.92,.12)],Math.max(.9,z*.16),'#C9B79E',.2);return}
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){const ch=cells[y*8+x];if(ch===bg)continue;
      const poly=cut([F(x/8,y/8),F((x+1)/8,y/8),F((x+1)/8,(y+1)/8),F(x/8,(y+1)/8)]);if(poly.length>2)h.shape(poly,pal[+ch],{noline:1,ox:0,oy:0,sc:1,famp:.15,step:4})}
  })};
OUT.neck.push('Doodle Bandana');
`;
// the Doodle Flag in the yard: a garden flag hanging from a little crossbar on a stick, the whole 8 x 8 drawing on it (world art: marks clipped
// to the flag's own outline), a dashed hem, the stick in a grass mound; 110 x 170, ground y 164
const WORLD_ADD = `
PROPS.dwflag=function(b){const G=164;b.shadow(30,G,26,3.6);
  const D=(typeof window!=='undefined'&&window.__DW)||null;
  b.sh([[19.4,G-4],[18.8,18],[24.8,18],[24.2,G-4]],C.wood,{k:0,hatch:0,hl:0,lw:.9,base:'#F3DDB4',det:[[[21.4,40],[21.6,140]]],dw:.55,dcol:C.woodD});
  b.sh([[16,19],[100,17],[100,23],[16,25]],C.wood,{k:0,hatch:0,hl:0,lw:.8,base:'#F3DDB4'});
  b.sh(E(21.8,13,5.4,5.2,12),'#F2C14E',{k:0,hatch:0,hl:0,lw:.8,base:'#FFE9A8'});b.sh(E(101,20,3.4,3.4,10),'#F2C14E',{k:0,hatch:0,hl:0,lw:.7,base:'#FFE9A8'});
  const Q=[[30,25],[95,23],[97,112],[28,115]];
  const marks=[];if(D&&D.cells){for(let y=0;y<8;y++)for(let x=0;x<8;x++){const ch=D.cells[y*8+x];
    marks.push({pts:[quadPt(Q,x/8,y/8),quadPt(Q,(x+1)/8,y/8),quadPt(Q,(x+1)/8,(y+1)/8),quadPt(Q,x/8,(y+1)/8)].map((p,i)=>[p[0]+(i===1||i===2?.35:-.35),p[1]+(i>1?.35:-.35)]),fill:D.pal[+ch],k:0})}}
  b.sh([[30,25],[62,24],[95,23],[96,68],[97,112],[62,114],[28,115],[29,70]],D&&D.cells?D.pal[+D.cells[0]]:'#FFF6E4',{k:.08,hatch:0,hl:0,lw:1,marks,inner:b.st('M33 29L92 27.5M93 107.6L32 110.2','#FFFBF2',1,.75).replace('stroke-linecap','stroke-dasharray="2.6 2.4" stroke-linecap')});
  [36,58,80].forEach(x=>b.raw(b.st('M'+x+' 19Q'+(x+2)+' 26 '+(x+1)+' 28','#FFFBF2',2)+b.st('M'+x+' 19Q'+(x+2)+' 26 '+(x+1)+' 28',INK,.7,.55),'top'));
  b.sh(cloudP(22,G-3.5,19,6.4,6,.16,30),'#8FC06A',{k:.2,hatch:0,hl:0,lw:.85,base:'#CDE8B4'});
  b.ln([[10,G-6],[8,G-13]],{w:1,col:'#5E9446'});b.ln([[14,G-7],[15,G-15]],{w:1,col:'#5E9446'});b.ln([[31,G-7],[33,G-14]],{w:1,col:'#5E9446'});
  b.ex('spark',104,40,4,'#FFE07A')};
`;
function artScripts() {
  let dogs = rd('dogs/pawart_dogs.js');
  const anchor = "OUT.neck.push('Friendship Bandana');";
  if (!dogs.includes(anchor)) throw new Error('dog art anchor moved');
  dogs = dogs.replace(anchor, anchor + DOG_ADD);
  let wb = rd('world/pawart_world_b.js');
  const a2 = "Object.assign(PROP_VB,{prpennant:'0 0 100 160'});", a3 = "const PRM_LBL={prpennant:'Paw-Print Pennant'};";
  if (!wb.includes(a2) || !wb.includes(a3)) throw new Error('world B anchor moved');
  wb = wb.replace(a2, WORLD_ADD + "Object.assign(PROP_VB,{prpennant:'0 0 100 160',dwflag:'0 0 110 170'});").replace(a3, "const PRM_LBL={prpennant:'Paw-Print Pennant',dwflag:'Doodle Flag'};");
  const rest = ['world/pawart_world_a.js', 'world/pawart_world_c.js', 'world/pawart_world_d.js', 'world/pawart_world_e.js', 'world/pawart_world_f.js', 'world/pawart_world_g.js', 'world/pawart_shop.js', 'world/pawart_world_n.js', 'world/pawart_world_q.js'].map(rd);
  return [dogs, rest[0], wb].concat(rest.slice(1));
}

/* ---------------- the page chrome (the game's paper, pencil and fonts) ---------------- */
const FONTS = `@font-face{font-family:Caveat;src:url(data:font/woff2;base64,${b64('site/fonts/caveat.woff2')}) format('woff2');font-weight:400 700}
@font-face{font-family:'Patrick Hand';src:url(data:font/woff2;base64,${b64('site/fonts/patrick-hand.woff2')}) format('woff2')}
@font-face{font-family:'DD Code';src:url(data:font/woff2;base64,${b64('site/fonts/dd-code.woff2')}) format('woff2');font-weight:400 800}`;
const BASE = `${FONTS}
:root{--paper:#FFFBF3;--ink:#5B3D32;--graph:#A8968A;--muted:#8A7468;--w-yellow:#FFE3A1;--w-mint:#C8E9CF;--w-blue:#CBE0F4;--w-pink:#F9D0D9;--desk:#E6D7BF}
*{box-sizing:border-box}html,body{margin:0}body{background:var(--desk);color:var(--ink);font-family:'Patrick Hand',sans-serif}
.hand{font-family:Caveat,cursive;font-weight:700}
.btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:6px 16px 8px;font:19px/1 'Patrick Hand',sans-serif;color:var(--ink);background:var(--wash,var(--paper));
 border:2.4px solid var(--ink);border-radius:255px 18px 225px 16px/16px 225px 18px 255px;box-shadow:2px 3px 0 rgba(91,61,50,.28)}
.btn.yes{--wash:var(--w-yellow)}.btn.go{--wash:var(--w-mint)}.btn.blue{--wash:var(--w-blue)}
.chip{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:4px 14px 6px;font:19px/1 'Patrick Hand',sans-serif;color:var(--ink);background:var(--paper);
 border:2px solid var(--ink);border-radius:20px 14px 18px 12px/14px 18px 12px 20px}
.chip[aria-pressed=true]{background:var(--w-yellow);box-shadow:inset 0 -4px 0 rgba(242,193,78,.55)}
.sheet{position:absolute;inset:0;background:var(--paper);background-image:radial-gradient(#E9DCC8 1px,transparent 1.2px);background-size:18px 18px}
`;
// a crayon cell: a wobbly square in the colour, a few waxy strokes on it; seeded so every run draws the same picture
function seeded(n) { let a = n >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function crayonGrid(cells, size, seed, o = {}) {
  const r = seeded(seed), c = size / 8, J = (k) => (r() - 0.5) * k; let s = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const col = HEX[+cells[y * 8 + x]], x0 = x * c, y0 = y * c, p = [[x0 + J(1.6), y0 + J(1.6)], [x0 + c + J(1.6), y0 + J(1.6)], [x0 + c + J(1.6), y0 + c + J(1.6)], [x0 + J(1.6), y0 + c + J(1.6)]];
    s += `<path d="M${p.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')}Z" fill="${col}"/>`;
    let st = ''; for (let k = 0; k < 4; k++) { const a = x0 + c * (0.15 + r() * 0.2), b = y0 + c * (0.2 + k * 0.2 + J(0.06)); st += `M${a.toFixed(1)} ${(b + c * 0.12).toFixed(1)}L${(a + c * 0.6).toFixed(1)} ${(b - c * 0.1).toFixed(1)}`; }
    s += `<path d="${st}" stroke="#fff" stroke-opacity=".28" stroke-width="${(c * 0.07).toFixed(1)}" stroke-linecap="round" fill="none"/>`;
  }
  if (o.grid !== false) { let g = ''; for (let i = 1; i < 8; i++) g += `M${(i * c).toFixed(1)} 1V${size - 1}M1 ${(i * c).toFixed(1)}H${size - 1}`; s += `<path d="${g}" stroke="#5B3D32" stroke-opacity="${o.gridOp || 0.22}" stroke-width="1" fill="none"/>`; }
  return s;
}
const wobRect = (x, y, w, h, seed, j = 2.2) => { const r = seeded(seed), J = () => (r() - 0.5) * j; return `M${x + J()} ${y + J()}L${x + w / 2 + J()} ${y + J()}L${x + w + J()} ${y + J()}L${x + w + J()} ${y + h / 2 + J()}L${x + w + J()} ${y + h + J()}L${x + w / 2 + J()} ${y + h + J()}L${x + J()} ${y + h + J()}L${x + J()} ${y + h / 2 + J()}Z`; };
// a crayon stick for the palette: a pointed tip, a paper wrapper with two lines
function crayon(col, on, seed) {
  const r = seeded(seed), J = () => (r() - 0.5) * 1.2;
  return `<svg viewBox="0 0 34 64" width="34" height="64" aria-hidden="true">
   <path d="M9 ${20 + J()}L17 ${4 + J()}L25 ${20 + J()}Z" fill="${col}" stroke="#5B3D32" stroke-width="1.8" stroke-linejoin="round"/>
   <path d="M7 ${20 + J()}L27 ${20 + J()}L27 ${60 + J()}L7 ${60 + J()}Z" fill="${col}" stroke="#5B3D32" stroke-width="2" stroke-linejoin="round"/>
   <path d="M7 30H27M7 50H27" stroke="#5B3D32" stroke-width="1.4" opacity=".7"/>
   <path d="M9 33H25V47H9Z" fill="#FFFBF3" opacity=".55"/>
   ${on ? '<path d="M11 41l4 4 8-9" stroke="#5B3D32" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
  </svg>`;
}
const ICONS = {
  crayon: '<path d="M6 30L28 8l6 6-22 22H6z" fill="#F47C9C" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 12l6 6" stroke="#5B3D32" stroke-width="2"/><path d="M6 30l6 6" stroke="#5B3D32" stroke-width="2"/>',
  fill: '<path d="M8 18l12-12 12 12-12 12z" fill="#CBE0F4" stroke="#5B3D32" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 18c2 4 4 7 4 9a4 4 0 0 1-8 0c0-2 2-5 4-9z" fill="#4FA8E6" stroke="#5B3D32" stroke-width="1.8"/>',
  mirror: '<path d="M20 4V36" stroke="#5B3D32" stroke-width="2" stroke-dasharray="3 3"/><path d="M16 10L5 30h11z" fill="#F47C9C" stroke="#5B3D32" stroke-width="2" stroke-linejoin="round"/><path d="M24 10l11 20H24z" fill="#F9D0D9" stroke="#5B3D32" stroke-width="2" stroke-linejoin="round"/>',
  stamp: '<ellipse cx="20" cy="25" rx="8" ry="7" fill="#E8322B" stroke="#5B3D32" stroke-width="2"/><ellipse cx="9" cy="16" rx="3.4" ry="4.2" fill="#E8322B" stroke="#5B3D32" stroke-width="1.8"/><ellipse cx="16" cy="10" rx="3.4" ry="4.2" fill="#E8322B" stroke="#5B3D32" stroke-width="1.8"/><ellipse cx="24" cy="10" rx="3.4" ry="4.2" fill="#E8322B" stroke="#5B3D32" stroke-width="1.8"/><ellipse cx="31" cy="16" rx="3.4" ry="4.2" fill="#E8322B" stroke="#5B3D32" stroke-width="1.8"/>',
  undo: '<path d="M12 14h13a9 9 0 0 1 0 18H14" fill="none" stroke="#5B3D32" stroke-width="2.8" stroke-linecap="round"/><path d="M15 7l-7 7 7 7" fill="none" stroke="#5B3D32" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'
};
const icon = (k) => `<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true">${ICONS[k]}</svg>`;

/* ---------------- picture 1: the drawing screen, 360 x 640 ---------------- */
function drawScreen() {
  const CAN = 320, triGuide = `<path d="M2 2L${CAN - 2} 2L${CAN / 2} ${CAN - 2}Z" fill="none" stroke="#5B3D32" stroke-width="2.2" stroke-dasharray="7 6" stroke-linejoin="round"/>`;
  // outside the bandana's triangle: a soft paper veil (still drawable: it shows on the flag)
  const veil = `<path d="M0 0L${CAN / 2} ${CAN}L0 ${CAN}Z M${CAN} 0L${CAN} ${CAN}L${CAN / 2} ${CAN}Z" fill="#FFFBF3" fill-opacity=".55"/>`;
  return `<!doctype html><meta charset="utf-8"><style>${BASE}
  body{width:360px;height:640px;overflow:hidden;position:relative}
  .hd{position:absolute;left:12px;right:8px;top:6px;height:46px;display:flex;align-items:center;justify-content:space-between}
  .hd h1{margin:0;font:700 29px/1 Caveat,cursive}.hd small{font:17px 'Patrick Hand';color:var(--muted);margin-left:6px}
  .x{width:44px;height:44px;border:0;background:none;font:700 30px/1 Caveat,cursive;color:var(--ink)}
  .tabs{position:absolute;left:20px;top:56px;display:flex;gap:10px}
  .tabs .chip{width:120px}
  .tabs .hint{align-self:center;font-size:15px;color:var(--muted);width:60px;line-height:1.05}
  .can{position:absolute;left:20px;top:108px;width:320px;height:320px}
  .can svg{display:block;filter:drop-shadow(2px 3px 0 rgba(91,61,50,.22))}
  .pal{position:absolute;left:20px;top:434px;width:320px;display:flex;justify-content:space-between}
  .pal span{display:block;width:38px;height:58px;display:flex;align-items:flex-end;justify-content:center}
  .pal span.on{transform:translateY(-7px)}
  .tools{position:absolute;left:14px;right:14px;top:500px;display:flex;justify-content:space-between}
  .tool{width:62px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:14px/1 'Patrick Hand';border:2px solid transparent;border-radius:14px 10px 12px 9px}
  .tool.on{border-color:var(--ink);background:var(--w-yellow)}
  .foot{position:absolute;left:16px;right:16px;top:574px;display:flex;gap:12px}
  .foot .btn{flex:1}
  .note{position:absolute;left:0;right:0;top:557px;text-align:center;font-size:14px;color:var(--muted)}
  </style><div class="sheet"></div>
  <div class="hd"><h1>Sketchbook<small>page 1 of 8</small></h1><button class="x" aria-label="Close">×</button></div>
  <div class="tabs"><span class="chip" aria-pressed="true">${'Bandana'}</span><span class="chip" aria-pressed="false">Flag</span></div>
  <div class="can"><svg viewBox="0 0 320 320" width="320" height="320"><path d="${wobRect(1, 1, 318, 318, 3, 2)}" fill="#fff"/>${crayonGrid(CELLS, 320, 11)}${veil}${triGuide}<path d="M160 6V314" stroke="#F47C9C" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round"/><path d="${wobRect(1, 1, 318, 318, 5, 2)}" fill="none" stroke="#5B3D32" stroke-width="2.4"/></svg></div>
  <div class="pal">${PAL.map(([n, c], i) => `<span class="${i === 2 ? 'on' : ''}" title="${n}">${crayon(c, i === 2, 20 + i)}</span>`).join('')}</div>
  <div class="tools"><span class="tool on">${icon('crayon')}Crayon</span><span class="tool">${icon('fill')}Fill</span><span class="tool on">${icon('mirror')}Mirror</span><span class="tool">${icon('stamp')}Stamp</span><span class="tool">${icon('undo')}Undo</span></div>
  <div class="note">Mirror is on: one side draws both.</div>
  <div class="foot"><span class="btn yes">Try on Biscuit</span><span class="btn go">Done</span></div>`;
}

/* ---------------- picture 2: the share picture, 1080 x 1350 ---------------- */
function nest(svg, x, y, w, h) { return svg.replace(/^<svg\b/, `<svg x="${x}" y="${y}" width="${w}" height="${h}"`); }
function sharePicture(art) {
  const W = 1080, win = [46, 46, 988, 1036];
  // the yard window: scene units (1000 x 600) at the window's height, cropped round the dog as Share my dog does; x 200-772 of the yard is grass
  const sc = win[3] / 600, vw = win[2] / sc, vx = 196;
  const yard = `<svg x="${win[0]}" y="${win[1]}" width="${win[2]}" height="${win[3]}" viewBox="${vx} 0 ${vw.toFixed(1)} 600" preserveAspectRatio="xMidYMid slice">
     ${nest(art.scene, 0, 0, 1000, 600)}
     ${nest(art.flag, 198, 262, 132, 204)}
     ${nest(art.dog, 192, 212, 420, 420)}
    </svg>`;
  const card = [682, 716, 352, 420], g = 272, gx = card[0] + (card[2] - g) / 2, gy = card[1] + 34;
  const swatch = `<g transform="rotate(3.5 ${card[0] + card[2] / 2} ${card[1] + card[3] / 2})">
     <path d="${wobRect(card[0], card[1], card[2], card[3], 9, 4)}" fill="#FFFBF3" stroke="#5B3D32" stroke-width="3.4"/>
     <g transform="translate(${gx} ${gy}) scale(${g / 320})"><path d="${wobRect(-4, -4, 328, 328, 4, 2.4)}" fill="#fff"/>${crayonGrid(CELLS, 320, 11, { gridOp: 0.12 })}<path d="${wobRect(-2, -2, 324, 324, 6, 2.4)}" fill="none" stroke="#5B3D32" stroke-width="3"/></g>
     <text x="${card[0] + card[2] / 2}" y="${gy + g + 52}" text-anchor="middle" font-family="DD Code" font-weight="700" font-size="29" fill="#5B3D32">${CODE}</text>
     <text x="${card[0] + card[2] / 2}" y="${gy + g + 90}" text-anchor="middle" font-family="Patrick Hand" font-size="24" fill="#8A7468">Type this code in Doodle Doggo</text>
     <path d="M${card[0] + card[2] / 2 - 66} ${card[1] - 20}l132 -6 4 44 -132 6z" fill="#F9D0D9" fill-opacity=".85"/>
    </g>`;
  return `<!doctype html><meta charset="utf-8"><style>${BASE}body{width:${W}px;height:1350px;background:#FFFBF3}.ld{position:absolute;opacity:0;font-family:'DD Code'}</style>
  <span class="ld">DRAW</span>
  <svg viewBox="0 0 1080 1350" width="1080" height="1350">
   <rect width="1080" height="1350" fill="#FFFBF3"/>
   <clipPath id="w"><path d="${wobRect(win[0], win[1], win[2], win[3], 2, 5)}"/></clipPath>
   <g clip-path="url(#w)">${yard}</g>
   <path d="${wobRect(win[0], win[1], win[2], win[3], 2, 5)}" fill="none" stroke="#5B3D32" stroke-width="5"/>
   <path d="M70 26l150 8-3 44-150-8z" fill="#FFE3A1" fill-opacity=".85"/><path d="M500 30l130-6 3 44-130 6z" fill="#CBE0F4" fill-opacity=".85"/>
   ${swatch}
   <text x="60" y="1196" font-family="Caveat" font-weight="700" font-size="64" fill="#5B3D32">I drew this for my Shiba Inu!</text>
   <text x="62" y="1252" font-family="'Patrick Hand'" font-size="32" fill="#8A7468">A Doodle Bandana and a Doodle Flag, in crayon</text>
   <g transform="translate(62 1284)"><path d="${wobRect(0, 0, 452, 46, 8, 2)}" fill="#FFE3A1" stroke="#5B3D32" stroke-width="2.4"/><text x="226" y="32" text-anchor="middle" font-family="'Patrick Hand'" font-size="27" fill="#5B3D32">Doodle Doggo · doodledoggo.app</text></g>
  </svg>`;
}

/* ---------------- picture 3: after typing a friend's code, 360 x 640 ---------------- */
function codeSheet(art) {
  return `<!doctype html><meta charset="utf-8"><style>${BASE}
  body{width:360px;height:640px;overflow:hidden;position:relative}
  .hd{position:absolute;left:16px;right:8px;top:6px;height:46px;display:flex;align-items:center;justify-content:space-between}
  .hd h1{margin:0;font:700 29px/1 Caveat,cursive}.x{width:44px;height:44px;border:0;background:none;font:700 30px/1 Caveat,cursive;color:var(--ink)}
  .field{position:absolute;left:16px;right:16px;top:58px;height:52px;border:2.4px solid var(--ink);border-radius:14px 10px 16px 9px;background:#fff;display:flex;align-items:center;justify-content:center;
   font:700 21px/1 'DD Code';letter-spacing:.5px}
  .ok{position:absolute;left:0;right:0;top:118px;text-align:center;font-size:18px;color:#3F7F4A}
  .stage{position:absolute;left:16px;right:16px;top:148px;height:300px;border:2.4px solid var(--ink);border-radius:16px 12px 18px 10px;overflow:hidden;background:#CFE8B8}
  .stage svg{display:block}
  .sw{position:absolute;left:26px;top:162px;width:92px;height:92px;transform:rotate(-4deg);background:#FFFBF3;border:2px solid var(--ink);padding:6px;box-shadow:2px 3px 0 rgba(91,61,50,.25)}
  .lead{position:absolute;left:20px;right:20px;top:458px;text-align:center;font-size:19px;line-height:1.25}
  .foot{position:absolute;left:16px;right:16px;top:524px;display:flex;flex-direction:column;gap:10px}
  .row{display:flex;gap:10px}.row .btn{flex:1}
  </style><div class="sheet"></div>
  <div class="hd"><h1>A friend's drawing</h1><button class="x" aria-label="Close">×</button></div>
  <div class="field">${CODE}</div>
  <div class="ok">✓ This code opens a drawing.</div>
  <div class="stage"><svg viewBox="150 250 330 300" width="324" height="296" preserveAspectRatio="xMidYMid slice">${nest(art.scene, 0, 0, 1000, 600)}${nest(art.dog2, 170, 286, 300, 272)}</svg></div>
  <div class="sw"><svg viewBox="0 0 320 320" width="78" height="78">${crayonGrid(CELLS, 320, 11, { gridOp: 0.1 })}</svg></div>
  <div class="lead">Biscuit tries it on. Keep it in your sketchbook to wear it, fly it, or draw on it.</div>
  <div class="foot"><div class="row"><span class="btn go">Keep it</span><span class="btn">Try on the flag</span></div><span class="btn">Not now</span></div>`;
}

(async () => {
  const scripts = artScripts();
  const b = await chromium.launch();
  // the art runs in a page of its own; it hands back plain SVG strings
  const ap = await b.newPage();
  await ap.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  await ap.evaluate((p) => { window.__DW = p; }, { cells: CELLS, pal: HEX });
  for (const s of scripts) await ap.addScriptTag({ content: s });
  const art = await ap.evaluate(() => {
    const PA = window.PawArt;
    return {
      scene: PA.scene('yard', { time: 'day', weather: 'sunny', season: 'summer' }),
      house: PA.house('Classic Wooden Doghouse'),
      flag: PA.prop('dwflag'),
      dog: PA.dog('shiba', { anim: false, pose: 'happy', outfit: { neck: 'Doodle Bandana' }, seed: 7 }),
      dog2: PA.dog('corgi', { anim: false, pose: 'happy', outfit: { neck: 'Doodle Bandana' }, seed: 3 }),
      css: (document.querySelector('style') || {}).textContent || ''
    };
  });
  const dogCss = (rd('dogs/pawart_dogs.js').match(/const css=`([\s\S]*?)`;/) || [, ''])[1];
  // DW_CHECK=<folder>: a close-up sheet of the bandana on several breeds and poses (for checking the fills stay inside the lines)
  if (process.env.DW_CHECK) {
    const sheet = await ap.evaluate(() => {
      const PA = window.PawArt, keys = ['shiba', 'corgi', 'pug', 'golden', 'husky', 'dachshund'], poses = ['idle', 'sit', 'happy', 'walk'];
      return keys.map((k) => poses.map((p) => `<div>${PA.dog(k, { anim: false, pose: p, outfit: { neck: 'Doodle Bandana' }, seed: 7 })}<i>${k} ${p}</i></div>`).join('')).join('');
    });
    const pg = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
    await pg.setContent(`<style>${dogCss}body{margin:0;display:grid;grid-template-columns:repeat(4,1fr);background:#CFE8B8}div{position:relative}svg{width:100%;height:auto;display:block}i{position:absolute;left:6px;top:4px;font:12px sans-serif}</style>${sheet}`);
    await pg.screenshot({ path: path.join(process.env.DW_CHECK, 'dw_check.png'), fullPage: true }); await pg.close(); console.log('wrote the check sheet');
  }
  const shot = async (html, file, w, h, scale) => {
    const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await pg.setContent(html.replace('</style>', dogCss + '</style>')); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(150);
    await pg.screenshot({ path: path.join(__dirname, file) }); await pg.close(); console.log('wrote', file);
  };
  await shot(drawScreen(), 'draw_screen.png', 360, 640, 2);
  await shot(sharePicture(art), 'share_picture.png', 1080, 1350, 1);
  await shot(codeSheet(art), 'code_sheet.png', 360, 640, 2);
  await b.close();
  console.log('code of the example drawing:', CODE, `(${ENC.code.length} characters, ${ENC.bits} bits, mirror ${ENC.mir}, mode ${ENC.mode})`);
  lengths().forEach((l) => console.log('  ' + l));
})();
