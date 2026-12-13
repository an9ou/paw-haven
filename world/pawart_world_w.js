/* Doodle Doggo world art, module W (v2.36 "Draw your own", V236.md 9, docs/design/draw-your-own.md): the Doodle Flag and the two item cards.
   Loads after world Q (game/build.js ART, tools/build.pl, tools/split.js REST_OPT: in the rest file, only when this file exists). No words anywhere.
   The world's pencil sketch (the pencil kit copied from world Q, ids prefixed pww); the page on the flag is the player's own crayon drawing.
   Every colour fill stays inside its own outline (the pencil kit's fillIn / pinIn; the page's cells are marks clipped to the flag's outline).
   Through the world's own lookups (each draws only its own names and passes every other name on, so no older drawing changes):
   PawArt.prop('dwflag', { c })   110x170, ground y 164: a garden flag hanging by three tie loops from a crossbar on a wooden stick with a gold knob
                                  (the Paw-Print Pennant's stick and grass mound). c: a page, 64 digits 0-7 (the game's crayons, DW_PAL's order, row
                                  by row from the top left): the whole page shows big on the cloth, laid on its gentle ripple, with a light waxy pass
                                  and a dashed hem. No c (or not 64 digits 0-7): the plain cream flag with a dashed pencil hem. Yard decorations stand
                                  still, so the wave is drawn, not animated; the yard's time tint (night, dusk) is laid on by the game (PawArt.tint).
                                  Cache key p:dwflag:<c>.
   PawArt.item('Doodle Bandana')  the 64x64 card: the Red Bandana's card in cream with a pencil hem (the plain item).
   PawArt.item('Doodle Flag')     the 64x64 card: the plain flag.
   PawArt.DW_ART.stk(k)          the 64x64 faces of the six "Sketchbook" stickers (V236.md 19), k in first, band, flag, share, pal, full; any other k: ''.
   PawArt.DW_ART = { flagVB, ground, items, stk, stickers }. The Doodle Bandana on the dog is in dogs/pawart_dogs.js (NECK2, dog option dw). */
window.PawArt = window.PawArt || {};
(function(){
'use strict';
// 25 Oct 2026: a closed outline P pulled in by dd (each point along its corner's inward normal; small shapes are pulled in less, so they never turn inside out)
// keep q inside the closed outline P: a point outside moves to the nearest point of P (the middle of its pencil line)
function pinIn(q,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c}if(c)return q;
  let best=q,bd=1e18;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ex=b[0]-a[0],ey=b[1]-a[1],L2=ex*ex+ey*ey||1,t=Math.max(0,Math.min(1,((q[0]-a[0])*ex+(q[1]-a[1])*ey)/L2)),x=a[0]+ex*t,y=a[1]+ey*t,d=(x-q[0])**2+(y-q[1])**2;if(d<bd){bd=d;best=[x,y]}}return best}
function fillIn(P,dd,G){const n=P.length;if(n<3)return P;let a=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;P.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
  G=G&&G.length>2?G:P;G.forEach((p,i)=>{const q=G[(i+1)%G.length];a+=p[0]*q[1]-q[0]*p[1]});const sg=a>0?1:-1;dd=Math.min(dd,Math.min(x1-x0,y1-y0)/4);// which way is in: from the drawn points G (a smooth curve can loop past a thin shape's ends)
  return P.map((p,i)=>{const A=P[(i+n-1)%n],C=P[(i+1)%n],l1=Math.hypot(p[0]-A[0],p[1]-A[1])||1,l2=Math.hypot(C[0]-p[0],C[1]-p[1])||1;
    const nx=-((p[1]-A[1])/l1+(C[1]-p[1])/l2)*sg,ny=((p[0]-A[0])/l1+(C[0]-p[0])/l2)*sg,m=Math.hypot(nx,ny)||1;return[p[0]+nx/m*dd,p[1]+ny/m*dd]})}
const PA=window.PawArt;
const INK='#5B3D32',GRAPH='#A8968A',SHADOW='#EADDCB';
const C={wood:'#E2B07E',woodD:'#C58F5E'};

/* ---------- tiny helpers (copied/adapted from the G reference) ---------- */
const R1=n=>Math.round(n*10)/10;
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hashS=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const rgb2hex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const A=hex2rgb(a),B=hex2rgb(b);return rgb2hex(A.map((v,i)=>v+(B[i]-v)*t))};
function cr(pts,closed=true,k=1/6){
  const n=pts.length,get=i=>closed?pts[((i%n)+n)%n]:pts[Math.max(0,Math.min(n-1,i))];
  const segs=[],cnt=closed?n:n-1;
  for(let i=0;i<cnt;i++){const p0=get(i-1),p1=get(i),p2=get(i+1),p3=get(i+2);
    segs.push([p1,[p1[0]+(p2[0]-p0[0])*k,p1[1]+(p2[1]-p0[1])*k],[p2[0]-(p3[0]-p1[0])*k,p2[1]-(p3[1]-p1[1])*k],p2])}
  let d=`M${R1(pts[0][0])} ${R1(pts[0][1])}`;
  segs.forEach(s=>{d+=`C${R1(s[1][0])} ${R1(s[1][1])} ${R1(s[2][0])} ${R1(s[2][1])} ${R1(s[3][0])} ${R1(s[3][1])}`});
  return {d:d+(closed?'Z':''),segs,pts};
}
const E=(cx,cy,rx,ry,n=16,rot=0)=>{const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=Math.cos(a)*rx,y=Math.sin(a)*ry;p.push([cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)])}return p};
const bbox=pts=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;pts.forEach(p=>{x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])});return[x0,y0,x1,y1]};
const bez=(s,t)=>{const u=1-t;return[u*u*u*s[0][0]+3*u*u*t*s[1][0]+3*u*t*t*s[2][0]+t*t*t*s[3][0],u*u*u*s[0][1]+3*u*u*t*s[1][1]+3*u*t*t*s[2][1]+t*t*t*s[3][1]]};
function samp(c,step,open){
  const P=[];
  c.segs.forEach(sg=>{const ch=Math.hypot(sg[1][0]-sg[0][0],sg[1][1]-sg[0][1])+Math.hypot(sg[2][0]-sg[1][0],sg[2][1]-sg[1][1])+Math.hypot(sg[3][0]-sg[2][0],sg[3][1]-sg[2][1]);
    const n=Math.max(2,Math.round(ch/step));for(let j=0;j<n;j++)P.push(bez(sg,j/n))});
  if(open&&c.segs.length){const l=c.segs[c.segs.length-1][3];P.push([l[0],l[1]])}
  return P;
}
// closed smooth path through midpoints (4 numbers per point; cheaper than Catmull-Rom)
function qd(P){const n=P.length;let a=P[n-1],b=P[0],d=`M${R1((a[0]+b[0])/2)} ${R1((a[1]+b[1])/2)}`;
  for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n];d+=`Q${R1(p[0])} ${R1(p[1])} ${R1((p[0]+q[0])/2)} ${R1((p[1]+q[1])/2)}`}return d+'Z'}
// one pencil pass as a filled ribbon (from g2Pen): wobble, tapered ends, heavier underside,
// closed loops drawn as two overlapping strokes that sometimes leave a hairline gap.
function pen(P,closed,r,o={}){
  const n=P.length,w0=o.w||2.2,wk=o.wk??.75,amp=o.amp??.75;
  let sg=1;if(closed){let a=0;for(let i=0;i<n;i++){const q=P[(i+1)%n];a+=P[i][0]*q[1]-q[0]*P[i][1]}sg=a>0?1:-1}
  const runs=[];
  if(closed&&!o.one){const s0=Math.floor(r()*n),sp=Math.floor(n*(.4+r()*.25)),gp=r()<.28?1+Math.round(r()):-1-Math.round(r()*2);runs.push([s0,s0+sp],[s0+sp+gp,s0+n+Math.round(r()*2)])}
  else runs.push([0,closed?n:n-1]);
  let d='';
  runs.forEach(([a,b])=>{
    const pts=[];for(let i=a;i<=b;i++)pts.push(closed?P[((i%n)+n)%n]:P[Math.max(0,Math.min(n-1,i))]);
    const m=pts.length;if(m<2)return;
    let vx=(r()-.5)*amp,vy=(r()-.5)*amp,wn=0;const L=[],Rt=[];
    for(let i=0;i<m;i++){
      vx=vx*.86+(r()-.5)*amp*.45;vy=vy*.86+(r()-.5)*amp*.45;wn=wn*.82+(r()-.5)*.28;
      const p0=pts[Math.max(0,i-1)],p1=pts[Math.min(m-1,i+1)];let tx=p1[0]-p0[0],ty=p1[1]-p0[1];const tl=Math.hypot(tx,ty)||1;tx/=tl;ty/=tl;
      const nx=ty*sg,ny=-tx*sg,t=i/(m-1),e=Math.min(t,1-t)/(o.tap??.16),tp=e>=1?1:.2+.8*Math.sin(e*Math.PI/2);
      const w=Math.max(.3,w0*(1+(closed?wk*Math.max(0,ny):0)+wn)*tp)/2,x=pts[i][0]+vx,y=pts[i][1]+vy;
      L.push([x+nx*w,y+ny*w]);Rt.push([x-nx*w,y-ny*w]);
    }
    d+=qd(L.concat(Rt.reverse()));
  });
  return d;
}

/* ---------- shape generators ---------- */
function cloudP(cx,cy,rx,ry,b=8,amp=.16,n=64){const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,f=1+amp*(Math.abs(Math.sin(a*b/2))-.6);p.push([cx+Math.cos(a)*rx*f,cy+Math.sin(a)*ry*f])}return p}

/* ---------- the builder ---------- */
const CFG={
  icon:{W:3.3,amp:.32,step:2.8,drift:1.1,hatch:0,hg:2.6,hw:.9,ew:2.2},
  item:{W:2.3,amp:.3,step:2.5,drift:.9,hatch:1,hg:2.3,hw:.75,ew:1.4},
  col:{W:2.4,amp:.3,step:2.5,drift:.9,hatch:1,hg:2.3,hw:.75,ew:1.4},
  prop:{W:2.8,amp:.5,step:3.8,drift:1.5,hatch:1,hg:3,hw:1,ew:1.7},
  house:{W:2.5,amp:.6,step:4.6,drift:1.8,hatch:1,hg:3.2,hw:1,ew:1.6}
};
const IDT='@PWW@';
function mk(kind,name){
  const cfg=CFG[kind],r=rng(hashS(kind+':'+name)),D=[],L=[],T=[],U=[];let nid=0;
  const id=()=>IDT+'x'+(nid++).toString(36);
  const b={r,cfg,D,L,T,U};
  const jt=s=>(r()-.5)*s;
  b.sh=(pts,fill,o={})=>{
    const c=o.c||cr(pts,true,o.k??1/6),P=samp(c,o.step||cfg.step),bb=bbox(P),w=bb[2]-bb[0],h=bb[3]-bb[1];
    let s='';
    if(fill&&!o.nofill){
      const base=o.base||mix(fill,'#FFFFFF',.55);
      if(!o.nobase)s+=`<path d="${c.d}" fill="${base}"${o.op?` opacity="${o.op}"`:''}/>`;
      // the coloured-pencil wash. 25 Oct 2026 (owner: every colour fill stays inside its outline): no longer nudged off the line (the nudge and the
      // warp are still drawn from the stream, so nothing else moves): under a pencil line it is pulled in to the line's inner edge, else it sits on the shape
      const dr=cfg.drift*(o.dr??1);r();r();r();const In=o.noline?P:fillIn(P,cfg.W*(o.lw||1)*.5,c.pts);
      for(let k=0;k<P.length;k+=2){jt(1);jt(1)}const wp=o.noline?null:In.map(q=>pinIn(q,P));// every point, as straight steps (a smoothed corner would cut across a notch); where a smooth corner loops, the point is put back inside
      s+=`<path d="${wp&&wp.length>2?'M'+wp.map(q=>R1(q[0])+' '+R1(q[1])).join('L')+'Z':c.d}" fill="${fill}"${o.op?` opacity="${o.op}"`:''}/>`;
      let inner='';
      (o.marks||[]).forEach(m=>{const mc=m.c||cr(m.pts,true,m.k??1/6);inner+=`<path d="${mc.d}" fill="${m.fill}"${m.op?` opacity="${m.op}"`:''}/>`});
      if(o.inner)inner+=o.inner;
      if(cfg.hatch&&o.hatch!==0&&w>11&&h>11){
        const off=Math.max(2,Math.min(13,Math.min(w,h)*.24))*(o.hs||1),mk=id(),g=cfg.hg;let hd='';
        for(let x=bb[0]-h*.6;x<bb[2]+4;x+=g){hd+=`M${R1(x+jt(1))} ${R1(bb[3]+3)}L${R1(x+h*.6+jt(1))} ${R1(bb[1]-3)}`}
        D.push(`<mask id="${mk}" maskUnits="userSpaceOnUse" x="${R1(bb[0]-20)}" y="${R1(bb[1]-20)}" width="${R1(w+40)}" height="${R1(h+40)}"><rect x="${R1(bb[0]-20)}" y="${R1(bb[1]-20)}" width="${R1(w+40)}" height="${R1(h+40)}" fill="#fff"/><path d="${c.d}" fill="#000" transform="translate(${R1(-off*.75)} ${R1(-off)})"/></mask>`);
        inner+=`<path d="${hd}" mask="url(#${mk})" fill="none" stroke="${o.sh||mix(fill,INK,.32)}" stroke-width="${cfg.hw}" stroke-opacity="${o.ho||.45}" stroke-linecap="round"/>`;
      }
      if(o.hl!==0&&w>15&&h>13&&(o.hl||kind!=='house')){
        inner+=`<ellipse cx="${R1(bb[0]+w*.32)}" cy="${R1(bb[1]+h*.28)}" rx="${R1(w*.17)}" ry="${R1(h*.1)}" transform="rotate(-32 ${R1(bb[0]+w*.32)} ${R1(bb[1]+h*.28)})" fill="#fff" opacity="${o.hlo||.42}"/>`;
      }
      if(inner){const cl=id();D.push(`<clipPath id="${cl}"><path d="${c.d}"/></clipPath>`);s+=`<g clip-path="url(#${cl})">${inner}</g>`}
    }
    if(o.post)s+=o.post;
    if(!o.noline)s+=`<path d="${pen(P,true,r,{w:cfg.W*(o.lw||1),amp:cfg.amp*(o.amp||1),wk:o.wk})}" fill="${o.ink||INK}"${o.lo?` opacity="${o.lo}"`:''}/>`;
    (o.det||[]).forEach(dp=>{s+=b.lnS(dp,{w:o.dw,col:o.dcol})});
    (o.top?T:o.under?U:L).push(s);
    return b;
  };
  b.lnS=(pts,o={})=>{const P=samp(cr(pts,false,o.k??1/6),o.step||cfg.step,true);
    return `<path d="${pen(P,false,r,{w:o.w||cfg.W*.6,amp:cfg.amp*(o.amp||1),tap:o.tap??.3})}" fill="${o.col||INK}"${o.op?` opacity="${o.op}"`:''}/>`};
  b.ln=(pts,o={})=>{(o.top?T:o.under?U:L).push(b.lnS(pts,o));return b};
  b.loop=(pts,o={})=>{const P=samp(cr(pts,true,o.k??1/6),o.step||cfg.step);(o.top?T:o.under?U:L).push(`<path d="${pen(P,true,r,{w:o.w||cfg.W*.55,amp:cfg.amp*(o.amp||1),wk:0,one:o.one})}" fill="${o.col||INK}"${o.op?` opacity="${o.op}"`:''}/>`);return b};
  b.raw=(s,where)=>{(where==='top'?T:where==='under'?U:L).push(s);return b};
  // jittered hand strokes (cheap texture lines)
  b.jl=(x0,y0,x1,y1,j=.8)=>`M${R1(x0+jt(j))} ${R1(y0+jt(j))}Q${R1((x0+x1)/2+jt(j*1.6))} ${R1((y0+y1)/2+jt(j*1.6))} ${R1(x1+jt(j))} ${R1(y1+jt(j))}`;
  b.st=(d,col,w,op)=>`<path d="${d}" fill="none" stroke="${col||INK}" stroke-width="${w||1}" stroke-linecap="round" stroke-linejoin="round"${op?` stroke-opacity="${op}"`:''}/>`;
  b.dot=(x,y,rr,col,where)=>b.raw(`<circle cx="${R1(x+jt(.3))}" cy="${R1(y+jt(.3))}" r="${rr}" fill="${col||INK}"/>`,where);
  b.shadow=(cx,cy,rx,ry)=>b.raw(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${SHADOW}" opacity=".85"/>`,'under');
  b.guide=(pts,closed)=>{const P=samp(cr(pts,!!closed,1/6),cfg.step*1.5,!closed);U.push(`<path d="${pen(P,!!closed,r,{w:cfg.W*.38,amp:cfg.amp*1.4,wk:0,one:1})}" fill="${GRAPH}" opacity=".5"/>`);return b};
  // doodle extras (top layer)
  b.ex=(t,x,y,s,col)=>{
    const ew=cfg.ew,st=`stroke="${INK}" stroke-width="${ew}" stroke-linecap="round" stroke-linejoin="round"`,a=R1(jt(10));
    const g=inner=>T.push(`<g transform="rotate(${a} ${x} ${y})">${inner}</g>`);
    if(t==='spark'){const k=s*.16;g(`<path d="M${x} ${R1(y-s)}Q${R1(x+k)} ${R1(y-k)} ${R1(x+s*.9)} ${y}Q${R1(x+k)} ${R1(y+k)} ${x} ${R1(y+s)}Q${R1(x-k)} ${R1(y+k)} ${R1(x-s*.9)} ${y}Q${R1(x-k)} ${R1(y-k)} ${x} ${R1(y-s)}Z" fill="${col||'#FFE59A'}" ${st}/>`)}
    else if(t==='heart')g(`<path d="M${x} ${R1(y+s*.9)}C${R1(x-s*1.5)} ${R1(y-s*.05)} ${R1(x-s*.75)} ${R1(y-s*1.25)} ${x} ${R1(y-s*.38)}C${R1(x+s*.75)} ${R1(y-s*1.25)} ${R1(x+s*1.5)} ${R1(y-s*.05)} ${x} ${R1(y+s*.9)}Z" fill="${col||'#F9B2C2'}" ${st}/>`);
    else if(t==='note')g(`<ellipse cx="${x}" cy="${y}" rx="${R1(s*.36)}" ry="${R1(s*.27)}" transform="rotate(-22 ${x} ${y})" fill="${INK}"/><path d="M${R1(x+s*.32)} ${R1(y-s*.08)}L${R1(x+s*.34)} ${R1(y-s*1.25)}Q${R1(x+s*.62)} ${R1(y-s*1.05)} ${R1(x+s*.8)} ${R1(y-s*.7)}" fill="none" ${st}/>`);
    else if(t==='dots')g(`<circle cx="${x}" cy="${y}" r="${R1(s*.16)}" fill="${INK}"/><circle cx="${R1(x+s)}" cy="${R1(y-s*.6)}" r="${R1(s*.11)}" fill="${INK}"/><circle cx="${R1(x+s*.4)}" cy="${R1(y+s*.8)}" r="${R1(s*.1)}" fill="${INK}"/>`);
    else if(t==='plus')g(`<path d="M${x} ${R1(y-s)}V${R1(y+s)}M${R1(x-s)} ${y}H${R1(x+s)}" fill="none" ${st} stroke-width="${R1(ew*.8)}"/>`);
    else if(t==='glint')T.push(`<path d="${b.jl(x,y,x+s*.5,y-s*.7,.3)}M${R1(x+s*.85)} ${R1(y-s*1.05)}l.1 -.1" fill="none" stroke="#fff" stroke-width="${R1(ew*1.1)}" stroke-linecap="round"/>`);
    return b;
  };
  b.svg=(vb,extra,label,grain)=>{
    let L2=L.join('');
    if(grain){const g=id();D.push(`<filter id="${g}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="5" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 .99  0 0 0 0 .96  1.7 0 0 0 -.98" result="s"/><feComposite in="s" in2="SourceGraphic" operator="atop"/></filter>`);L2=`<g filter="url(#${g})">${L2}</g>`}
    return `<svg xmlns="http://www.w3.org/2000/svg" class="pa-wb pa-wb-${kind}" viewBox="${vb}" role="img" aria-label="${label}"${extra||''}>${D.length?`<defs>${D.join('')}</defs>`:''}${U.join('')}${L2}${T.join('')}</svg>`;
  };
  return b;
}

/* ---------- cache: build once, hand out with fresh ids ---------- */
let UID=0;const CACHE={};
function serve(key,build){let t=CACHE[key];if(t===undefined)t=CACHE[key]=build();
  if(t.indexOf(IDT)<0)return t;const u='pww'+(++UID).toString(36);return t.split(IDT).join(u)}

/* ---------- the Doodle Flag (110x170, ground y 164) ---------- */
// the game's eight crayons, in the page's order (V236.md 4.1: append only)
const DWP=['#FFF6E4','#F47C9C','#E8322B','#FFD84A','#3FA45A','#4FA8E6','#A98BE3','#5B3D32'],DW_RE=/^[0-7]{64}$/,G=164;
// the cloth's frame: u across (0 the stick's end, 1 the free end), v down (0 the crossbar, 1 the hem). It hangs from three ties, sags a little between
// them, and the free lower part ripples gently (the same wave for every page, so a new drawing never moves the flag)
const FX0=28,FY0=30,FW=73,FH=77;
function F(u,v){const sag=1.3*Math.abs(Math.sin(u*Math.PI*2.5)),rip=2.4*Math.sin(u*Math.PI*2+.7)*v*v,sway=1.6*Math.sin(v*Math.PI*.9)*u;
  return[FX0+FW*u+sway,FY0+FH*v+sag*(1-v)+rip]}
function flagOutline(){const P=[],n=16;
  for(let i=0;i<n;i++)P.push(F(i/n,0));for(let i=0;i<n;i++)P.push(F(1,i/n));for(let i=n;i>0;i--)P.push(F(i/n,1));for(let i=n;i>0;i--)P.push(F(0,i/n));return P}
// one waxy crayon pass over each cell: three short light strokes on a fixed seed (the page picture's look, dwSVG in the game)
const WAX=(()=>{const r=rng(4236),W=[];for(let i=0;i<64;i++){const x=i%8,y=Math.floor(i/8);let d='';for(let k=0;k<2;k++){const a=(x+.16+r()*.26)/8,c=(y+.3+k*.38+(r()-.5)*.08)/8,p=F(a,c+.06),q=F(a+.34/8,c-.06);
  d+=`M${R1(p[0])} ${R1(p[1])}L${R1(q[0])} ${R1(q[1])}`}W.push(d)}return W})();
function flag(b,c){
  b.shadow(44,G,34,3.6);
  // the stick, a gold knob on top (the Paw-Print Pennant's stick)
  b.sh([[16.6,G-4],[16,18],[22,18],[21.4,G-4]],C.wood,{k:0,hatch:0,hl:0,lw:.9,base:'#F3DDB4',det:[[[18.6,40],[18.8,130]]],dw:.55,dcol:C.woodD});
  // the crossbar, a little gold cap at its free end
  b.sh([[17,21.4],[60,20.6],[103,21],[103.4,26.2],[60,26],[17,26.8]],C.wood,{k:0,hatch:0,hl:0,lw:.85,base:'#F3DDB4',det:[[[26,23.8],[96,23.4]]],dw:.45,dcol:C.woodD});
  b.sh(E(104.6,23.6,3.6,4,10),'#F2C14E',{k:0,hatch:0,hl:0,lw:.75,base:'#FFE9A8'});
  b.sh(E(19,13.6,5.4,5.2,12),'#F2C14E',{k:0,hatch:0,hl:0,lw:.8,base:'#FFE9A8'});b.dot(17.4,11.8,1.2,'#FFF6CC','top');
  // the cloth: cream; a page's cells as marks inside its outline (one shape per run of one colour in a row, laid on the rippled frame), a light waxy pass,
  // the dashed hem; then the pencil line over them all
  const O=flagOutline(),e=.05,pc=(u,v)=>{const q=F(u,v);return R1(q[0])+' '+R1(q[1])};let inner='';
  if(c){const D=['','','','','','','',''];
    for(let y=0;y<8;y++)for(let x=0;x<8;){const k=+c[y*8+x];let x1=x;while(x1<7&&+c[y*8+x1+1]===k)x1++;
      if(k){const u0=x/8-(x?e/8:.06),u1=(x1+1)/8+(x1<7?e/8:.06),v0=y/8-(y?e/8:.06),v1=(y+1)/8+(y<7?e/8:.06),n=Math.max(1,x1-x+1),p=[];
        for(let i=0;i<=n;i++)p.push(pc(u0+(u1-u0)*i/n,v0));p.push(pc(u1,(v0+v1)/2));for(let i=n;i>=0;i--)p.push(pc(u0+(u1-u0)*i/n,v1));p.push(pc(u0,(v0+v1)/2));
        D[k]+='M'+p.join('L')+'Z'}
      x=x1+1}
    D.forEach((d,k)=>{if(d)inner+=`<path d="${d}" fill="${DWP[k]}"/>`});
    inner+=`<path d="${WAX.join('')}" stroke="#fff" stroke-opacity=".3" stroke-width="1.6" stroke-linecap="round" fill="none"/>`}
  const hem=v=>{let d='';for(let i=0;i<=12;i++){const q=F(.03+i*.94/12,v);d+=(i?'L':'M')+R1(q[0])+' '+R1(q[1])}return d};
  inner+=`<path d="${hem(.045)}${hem(.955)}" fill="none" stroke="${c?'#FFFBF2':'#B39C80'}" stroke-opacity="${c?.75:.9}" stroke-width="1" stroke-dasharray="2.6 2.4" stroke-linecap="round"/>`;
  b.sh(O,DWP[0],{k:.04,sh:c?INK:'#CDBB9C',ho:c?.16:.4,hl:0,lw:1,base:'#FFFBF2',inner});
  // three tie loops round the crossbar
  [.1,.5,.9].forEach(u=>{const p=F(u,0),x=R1(p[0]),d=`M${x-2.4} 31.6Q${x-3.8} 23.4 ${x} 18.6Q${x+3.8} 23.4 ${x+2.4} 31.6`;b.raw(b.st(d,'#FFFBF2',2.2)+b.st(d,INK,.75,.6),'top')});
  // a little grass mound holding the stick
  b.sh(cloudP(19,G-3.5,18,6.2,6,.16,30),'#8FC06A',{k:.2,hatch:0,hl:0,lw:.85,base:'#CDE8B4'});
  b.ln([[8,G-6],[6,G-13]],{w:1,col:'#5E9446'});b.ln([[12,G-7],[13,G-15]],{w:1,col:'#5E9446'});b.ln([[28,G-7],[30,G-14]],{w:1,col:'#5E9446'});
}

/* ---------- the module API ---------- */
const flagSvg=c=>serve('p:dwflag:'+(c||''),()=>{const b=mk('prop','dwflag');flag(b,c);return b.svg('0 0 110 170',c?' data-dw="1"':'','Doodle Flag')});
function fitCard(b,svg,crop,mw){const [x,y,w,h]=crop,k=Math.min((mw||60)/w,54/h),W=w*k,H=h*k,t=svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
  b.raw(`<svg x="${R1(32-W/2)}" y="${R1(34-H/2)}" width="${R1(W)}" height="${R1(H)}" viewBox="${crop.join(' ')}" overflow="hidden">${t}</svg>`)}
// a crayon lying on the card (art review, 13 Dec 2026: the blank cards say "draw on me"): its butt at (x, y), pointing along a (degrees), len long;
// a wax body, a paper wrapper with two pencil rings, a pointed tip of the same wax
function crayonOn(b,x,y,a,len,col){const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180),P=(u,v)=>[R1(x+u*c-v*s),R1(y+u*s+v*c)];
  b.sh([P(0,-2.9),P(len,-2.9),P(len,2.9),P(0,2.9)],col,{k:0,hatch:0,hl:0,lw:.7,base:mix(col,'#FFFFFF',.2),marks:[{pts:[P(len*.2,-3.4),P(len*.72,-3.4),P(len*.72,3.4),P(len*.2,3.4)],fill:'#FFFBF2',k:0,op:.7}],top:1});
  b.sh([P(len-.4,-2.9),P(len+6.2,-.3),P(len+6.2,.3),P(len-.4,2.9)],col,{k:0,hatch:0,hl:0,lw:.7,base:col,top:1});
  b.ln([P(len*.2,-2.9),P(len*.2,2.9)],{w:.6,top:1,op:.7});b.ln([P(len*.72,-2.9),P(len*.72,2.9)],{w:.6,top:1,op:.7})}
const ITEM={
  // the Red Bandana's card in cream: the two tie ends, the triangle, a slightly darker hem band and a dashed pencil hem; still blank, with a few faint
  // crayon tries on the cloth and a red crayon lying across its corner, waiting
  'Doodle Bandana'(b){const CR='#FFF6E4',CD='#EADBC2',PC='#B39C80';
    b.sh([[3,12],[8,16],[3,19]],CD,{k:0,hatch:0,hl:0,lw:.7});b.sh([[61,12],[56,16],[61,19]],CD,{k:0,hatch:0,hl:0,lw:.7});
    b.sh([[6,15],[58,15],[32,57]],CR,{k:.05,sh:'#CDBB9C',ho:.5,base:'#FFFBF2',marks:[{pts:[[0,10],[64,10],[64,21],[0,21]],fill:CD,k:0,op:.6}],
      inner:`<path d="M9 19.5H55" stroke="${PC}" stroke-width="1.1" stroke-dasharray="2.4 2"/><path d="M20 27l3-3 3 3 3-3 3 3" fill="none" stroke="${DWP[1]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/><path d="M33 35q3-2.4 6-.2" fill="none" stroke="${DWP[5]}" stroke-width="2.2" stroke-linecap="round" opacity=".75"/><circle cx="27" cy="36.5" r="1.8" fill="${DWP[3]}" opacity=".9"/>`});
    crayonOn(b,58.5,57.5,-148,17,DWP[2]);b.ex('spark',55,40,3)},
  // the plain flag itself, a blue crayon lying in the grass by its stick
  'Doodle Flag'(b){fitCard(b,flagSvg(null),[4,6,106,124]);crayonOn(b,58,58,-160,16,DWP[5]);b.ex('spark',56,10,3,'#FFE07A')}
};
const itemSvg=n=>serve('i:'+n,()=>{const b=mk('item','dw:'+n);ITEM[n](b);return b.svg('0 0 64 64','',n)});

/* ---------- the six "Sketchbook" sticker faces (V236.md 19), item 64x64; the sticker book draws the round frame ----------
   first a page with a crayon heart in squares and a red crayon; band a yellow bandana with pink checks and a heart; flag the Doodle Flag flying a red
   heart on blue; share a taped picture card with a heart under a sun; pal an envelope with a drawing peeking out, sealed with a heart; full a spiral
   sketchbook with a gold star and the edges of its pages. Every fill through b.sh (inside its own pencil line), the squares and checks as marks
   clipped to their shape. */
const DW_STK=['first','band','flag','share','pal','full'];
const heartP=(cx,cy,s,n=26)=>{const p=[];for(let i=0;i<n;i++){const t=i/n*Math.PI*2,x=16*Math.pow(Math.sin(t),3),y=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));p.push([cx+x*s/32,cy+y*s/32])}return p};
const starP=(cx,cy,R,r)=>{const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r:R;p.push([cx+Math.cos(a)*q,cy+Math.sin(a)*q])}return p};
const sq=(x,y,s)=>[[x,y],[x+s,y],[x+s,y+s],[x,y+s]];
// squares of a little drawing laid on the grid at (x0, y0), cell s: rows of digits, 0 left out
const cellMarks=(rows,x0,y0,s,op)=>{const M=[];rows.forEach((r,y)=>[...r].forEach((d,x)=>{if(d!=='0')M.push({pts:sq(x0+x*s-.2,y0+y*s-.2,s+.4),fill:DWP[+d],k:0,op})}));return M};
const DW_FLAG_HEART=['55555555','52255225','52222225','52222225','55222255','55522555','55555555','55555555'].join('');
const STK={
  first(b){b.shadow(32,56,22,3);
    b.sh([[9,10],[50,7],[53,49],[11,52]],'#FFFBF2',{k:0,hl:0,hatch:0,lw:.95,base:'#FFFBF2',marks:cellMarks(['01010','11111','01110','00100'],17,15,6.2).concat([{pts:[[9,10],[50,7],[50.4,13],[9.3,16]],fill:'#F3E6CF',k:0,op:.7}])});
    b.ln([[14,46],[24,45.4]],{w:.7,col:GRAPH,op:.8});b.ln([[28,45.2],[44,44.4]],{w:.7,col:GRAPH,op:.8});
    crayonOn(b,58,58,-128,17,DWP[2]);b.ex('spark',54,9,3.6,'#FFE59A');b.ex('spark',8,58,2.6,'#F9C7D6')},
  band(b){const Y=DWP[3];
    b.sh([[3,13],[9,17],[3,21]],'#F2C14E',{k:0,hatch:0,hl:0,lw:.7});b.sh([[61,13],[55,17],[61,21]],'#F2C14E',{k:0,hatch:0,hl:0,lw:.7});
    const ck=[];for(let y=0;y<5;y++)for(let x=0;x<9;x++)if((x+y)%2)ck.push({pts:sq(5+x*6,15+y*6,6),fill:DWP[1],k:0,op:.85});
    b.sh([[6,16],[58,16],[32,58]],Y,{k:.05,hl:0,ho:.35,base:'#FFE9A8',marks:ck});
    b.sh(heartP(32,27.5,13),DWP[2],{k:.1,hatch:0,hl:0,lw:.8,base:'#F7A3A0'});
    b.ex('spark',53,48,3.4,'#FFE59A');b.ex('spark',10,44,2.6,'#FFE59A')},
  flag(b){fitCard(b,flagSvg(DW_FLAG_HEART),[2,4,108,128],62);b.ex('spark',57,12,3.6,'#FFE07A');b.ex('heart',7,14,2.8)},
  share(b){b.shadow(31,58,22,3);const a=.07,R=pts=>pts.map(([x,y])=>{const dx=x-32,dy=y-33;return[R1(32+dx*Math.cos(a)-dy*Math.sin(a)),R1(33+dx*Math.sin(a)+dy*Math.cos(a))]});
    b.sh(R([[11,8],[53,8],[53,57],[11,57]]),'#FFFBF2',{k:0,hl:0,hatch:0,lw:.95,base:'#FFFBF2',marks:[{pts:R([[15.5,12.5],[48.5,12.5],[48.5,44],[15.5,44]]),fill:'#CBE0F4',k:0},{pts:R([[15.5,37],[48.5,35],[48.5,44],[15.5,44]]),fill:'#BFE3B1',k:.2}]});
    b.sh(R(E(42,20,4.2,4.2,12)),'#FFD84A',{k:.1,hatch:0,hl:0,lw:.65,base:'#FFF0B8'});
    b.sh(R(heartP(27,28,15)),DWP[1],{k:.1,hatch:0,hl:0,lw:.75,base:'#F9C9D4'});
    b.sh([[24,3.5],[40,4.5],[39.4,11],[23.6,10]],'#FFE9A8',{k:0,hatch:0,hl:0,lw:.55,op:.85,base:'#FFF4CC'});
    b.ln(R([[18,50],[34,49.6]]),{w:.8,col:GRAPH});b.ex('spark',58,40,3.2,'#FFE59A')},
  pal(b){b.shadow(32,58,24,3);
    b.sh([[15,8],[47,5],[49,38],[17,40]],'#FFFBF2',{k:0,hl:0,hatch:0,lw:.85,base:'#FFFBF2',marks:cellMarks(['3434','4343','3434','4343'],20,9.5,6.4)});
    b.sh([[7,27],[57,27],[57,57],[7,57]],'#F6E4C8',{k:0,hl:0,lw:1,base:'#FFF4E2',det:[[[8.5,55.4],[27,41]],[[55.5,55.4],[37,41]]],dw:1.1});
    b.sh([[8,28],[56,28],[32,45]],'#FCEFD9',{k:.04,hatch:0,hl:0,lw:.85});
    b.sh(heartP(32,42.5,13),DWP[1],{k:.1,hatch:0,hl:0,lw:.75,base:'#F9C9D4'});
    b.ex('spark',57,13,3.4,'#FFE59A');b.ex('heart',7,15,2.6)},
  full(b){b.shadow(33,58,23,3);
    b.sh([[14,13],[56,14],[56,57],[14,57]],'#FFFBF2',{k:0,hatch:0,hl:0,lw:.75,base:'#FFFBF2',marks:[{pts:[[50,14],[56,14],[56,57],[50,57]],fill:'#EADBC2',k:0,op:.7}]});
    b.ln([[52,17],[52.4,55]],{w:.55,col:GRAPH});b.ln([[54,17],[54.2,55]],{w:.55,col:GRAPH});
    b.sh([[9,10],[51,10],[51,54],[9,54]],DWP[6],{k:0,hl:0,ho:.35,base:'#D9CCF3',marks:[{pts:[[15,20],[45,20],[45,47],[15,47]],fill:'#FFF6E4',k:0}]});
    b.sh(starP(30,33.5,11.5,5),'#F6CF57',{k:.04,hatch:0,hl:0,lw:.85,base:'#FFF1B8'});
    [14,22,30,38,46].forEach(x=>b.loop(E(x,10,2.4,4,10),{w:1.1,top:1}));
    b.ex('spark',55,61,2.6,'#FFE59A');b.ex('spark',7,59,2.4,'#F9C7D6')}
};
const stkSvg=k=>serve('dw:stk:'+k,()=>{const b=mk('item','dw:stk:'+k);STK[k](b);return b.svg('0 0 64 64','',k+' sticker')});
{const _p=PA.prop,_i=PA.item;
 PA.prop=function(name,o){if(name==='dwflag'){const c=o&&typeof o.c==='string'&&DW_RE.test(o.c)?o.c:null;return flagSvg(c)}return _p?_p.apply(this,arguments):''};
 PA.item=function(name){if(Object.prototype.hasOwnProperty.call(ITEM,name))return itemSvg(name);return _i?_i.apply(this,arguments):''}}
PA.DW_ART={flagVB:'0 0 110 170',ground:G,items:Object.keys(ITEM),stk:k=>DW_STK.includes(k)?stkSvg(k):'',stickers:DW_STK.slice()};
})();
