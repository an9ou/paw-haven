/* Doodle Doggo world art, module Q (v2.35 "Quiet time", V235.md 9, docs/design/quiet-time.md): the quiet-time clock ring, the dream bubble,
   six dream doodles and the Dream Jar. Loads after world N (game/build.js ART, tools/build.pl, tools/split.js REST_OPT: in the rest file, only
   when this file exists). No words anywhere (no text elements, no letters, no digits: the game writes the clock's digits and every word).
   Two looks, as in the game: the paper card, the ring and the jar are the world's pencil sketch (style G, the pencil kit copied from world N,
   ids prefixed pwq); the dreams, the bubble and the ring's filling arc are the dogs' crude crayon (dogs/pawart_dogs.js: a jittered polygon,
   a flat fill, a few light crayon strokes inside it, a thick dark outline on it). Every colour fill stays inside its own outline (the pencil
   kit's fillIn / pinIn; the crayon fill is the outline's own polygon under its line; marks and strokes are clipped by their shape).
   Through the world's own lookups (each draws only its own names and passes every other name on, so no older drawing changes):
   PawArt.prop('qtring', { p, night })   240x240: a paper card, a wobbly pencil ring (a track between two pencil circles, radii 96 and 78
                                          round (120, 120)) and a crayon arc in the track from 12 o'clock, clockwise, for p 0-1 (its own outline;
                                          the arc only grows: each point keeps its wobble as p rises, so a redraw never shimmers). A small star
                                          marks 12 o'clock. Since v2.35.3 only the end card and What's new show it (the running clock is
                                          the sign and the moon ring below).
   PawArt.prop('qtsign', { w, h, ry, night }) w x h (1 unit = 1 px, even sizes): the running clock's taped paper sign, a faint pencil rule
                                          at ry under the label (none without ry). The game's words go inside PawArt.QT.signPad [l, t, r, b].
   PawArt.prop('qtmoon', { p, night })   100x100: a pencil track round the moon button (radii 48 and 35.5, a paper middle) and the
                                          crayon band in it from 12 o'clock, clockwise, for p 0-1 (as the ring's arc), a crayon star on top.
                                          night: a softer, cooler paper and softer pencil (the card is not tinted by the game).
   PawArt.prop('qtbubble', { w })        200x180: a white crayon thought cloud, three trailing circles to the lower left (the smallest at
                                          about (7, 171), towards the dog). The clear box for the dream: PawArt.QT_BUBBLE_IN [x, y, w, h], the
                                          same for every bubble. w (any number) picks one of three wobbles, so two bubbles in a row differ.
   PawArt.prop('qtdream', { id })        120x100, crude crayon: squirrel (a squirrel that got away, with the acorn), bigbone (a bone as big as
                                          the house, a tiny house and tree beside it), sock (one striped sock, the other's dotted trail),
                                          moonball (the moon with a tennis ball's seams, bouncing), puddle (a puddle across the world with a
                                          paper boat), cloudpup (a lumpy grey-blue cloud shaped like a crayon dog side on: puff legs, a puff tail,
                                          puff ears, the game's mismatched googly eyes, a dot nose, a smirk). Unknown ids pass on.
   PawArt.prop('qtjar', { lit })          100x140 (floor y 133, centred x 50), a house decoration: a glass jar, a cork lid, twine and a blank
                                          tag, twelve crayon stars inside. lit: a soft glow round the jar, a warm light inside the glass and the
                                          stars bright, all in <g class="pa-wb-glow"> (the Moon Lamp's way: shown at night, kept by PawArt.tint).
   PawArt.item('Dream Jar')               the 64x64 item card.
   PawArt.QT = { dreams, bubbleIn, signPad, VB }, PawArt.QT_BUBBLE_IN. */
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
const INK='#5B3D32',GRAPH='#A8968A',PAPER='#FFFBF3',DOTC='#E3D2BA',PINK='#F28FA5',SHADOW='#EADDCB';
const C={pink:'#F7B2C4',pinkD:'#F28FA5',rose:'#F7A1B5',peach:'#FFD0A8',yel:'#FFE08A',gold:'#FFD56B',goldD:'#E9B44C',
  orange:'#F9B97A',mint:'#BDE7D2',teal:'#9ED8D2',blue:'#B9D4F3',sky:'#BFE6FA',lav:'#D3C6F1',lavD:'#B9A6E8',
  red:'#F08A86',redD:'#E46F6B',green:'#B8DE9A',leaf:'#9CCB86',leafD:'#7FB86A',tan:'#E8C597',brown:'#C99A72',
  cream:'#FFF2DA',wood:'#E2B07E',woodD:'#C58F5E',grey:'#D8D2CC',stone:'#E3DCD3',card:'#DDB57C',door:'#5E463D',white:'#FFFFFF',kib:'#D59A5E'};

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
function ribbon(c,w,k=1/6){
  const L=[],Rr=[],n=c.length;
  for(let i=0;i<n;i++){const a=c[Math.max(0,i-1)],b=c[Math.min(n-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const m=Math.hypot(tx,ty)||1;tx/=m;ty/=m;const h=w[i]/2;
    L.push([c[i][0]-ty*h,c[i][1]+tx*h]);Rr.push([c[i][0]+ty*h,c[i][1]-tx*h])}
  const dir=(a,b)=>{const m=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/m,(b[1]-a[1])/m]};
  const d1=dir(c[0],c[1]),d2=dir(c[n-2],c[n-1]);
  return [...L,[c[n-1][0]+d2[0]*w[n-1]*.35,c[n-1][1]+d2[1]*w[n-1]*.35],...Rr.reverse(),[c[0][0]-d1[0]*w[0]*.35,c[0][1]-d1[1]*w[0]*.35]];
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
const rot=(pts,a,cx,cy)=>{const c=Math.cos(a),s=Math.sin(a);return pts.map(p=>[cx+(p[0]-cx)*c-(p[1]-cy)*s,cy+(p[0]-cx)*s+(p[1]-cy)*c])};
const mv=(pts,dx,dy,sx=1,sy=sx)=>pts.map(p=>[p[0]*sx+dx,p[1]*sy+dy]);
function RR(x,y,w,h,r,n=2){const p=[],cs=[[x+w-r,y+r,-90],[x+w-r,y+h-r,0],[x+r,y+h-r,90],[x+r,y+r,180]];
  cs.forEach(([cx,cy,a0])=>{for(let k=0;k<=n;k++){const a=(a0+k*90/n)*Math.PI/180;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}});return p}
function heartP(cx,cy,s,n=26){const p=[];for(let i=0;i<n;i++){const t=i/n*Math.PI*2;p.push([cx+16*Math.pow(Math.sin(t),3)*s/32,cy-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*s/32-s*.06])}return p}
function starP(cx,cy,R,r,n=5,a0=-Math.PI/2){const p=[];for(let i=0;i<n*2;i++){const a=a0+i*Math.PI/n,q=i%2?r:R;p.push([cx+Math.cos(a)*q,cy+Math.sin(a)*q])}return p}
function boneP(cx,cy,len,th,a=0){
  const L=len/2-th*.42,kr=th*.44,k1=th*.4,t=th*.22,half=[];
  for(let i=0;i<=3;i++)half.push([-L*.5+i*L*.5/3*2-L*.0,-t]);
  const arc=(ox,oy,a0,a1,n)=>{for(let i=0;i<=n;i++){const q=(a0+(a1-a0)*i/n)*Math.PI/180;half.push([ox+Math.cos(q)*kr,oy+Math.sin(q)*kr])}};
  arc(L,-k1,165,415,8);half.push([L+kr*.2,0]);arc(L,k1,-55,195,8);
  for(let i=3;i>=0;i--)half.push([-L*.5+i*L*.5/3*2,t]);
  const right=half.filter(p=>p[0]>=-0.001),left=right.map(p=>[-p[0],-p[1]]);
  return rot([...right,...left].map(p=>[cx+p[0],cy+p[1]]),a,cx,cy);
}
function cloudP(cx,cy,rx,ry,b=8,amp=.16,n=64){const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,f=1+amp*(Math.abs(Math.sin(a*b/2))-.6);p.push([cx+Math.cos(a)*rx*f,cy+Math.sin(a)*ry*f])}return p}

/* ---------- the builder ---------- */
const CFG={
  icon:{W:3.3,amp:.32,step:2.8,drift:1.1,hatch:0,hg:2.6,hw:.9,ew:2.2},
  item:{W:2.3,amp:.3,step:2.5,drift:.9,hatch:1,hg:2.3,hw:.75,ew:1.4},
  col:{W:2.4,amp:.3,step:2.5,drift:.9,hatch:1,hg:2.3,hw:.75,ew:1.4},
  prop:{W:2.8,amp:.5,step:3.8,drift:1.5,hatch:1,hg:3,hw:1,ew:1.7},
  house:{W:2.5,amp:.6,step:4.6,drift:1.8,hatch:1,hg:3.2,hw:1,ew:1.6}
};
const IDT='@PWQ@';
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
  if(t.indexOf(IDT)<0)return t;const u='pwq'+(++UID).toString(36);return t.split(IDT).join(u)}
function sparkles(b,list){list.forEach(([t,x,y,s,c])=>b.ex(t,x,y,s,c))}

/* ---------- the crayon kit (the dogs' look) ---------- */
const CK='#2E2320';// the dogs' crayon outline
const poly=P=>'M'+P.map(q=>R1(q[0])+' '+R1(q[1])).join('L')+'Z';
// resample a closed outline every ~step and wobble each point by j (the dogs' hand-made polygons)
function jag(P,step,j,r){const out=[],n=P.length;for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],k=Math.max(1,Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/step));
  for(let t=0;t<k;t++)out.push([a[0]+(c[0]-a[0])*t/k+(r()-.5)*j,a[1]+(c[1]-a[1])*t/k+(r()-.5)*j])}return out}
// one crayon shape: the fill is the outline's own polygon, the dark line sits on it; marks, crayon strokes and o.inner are clipped by it.
// o.w line width (0: none), o.step, o.j wobble, o.marks [{pts | d, fill, op}], o.strokes 0 (none), o.dens, o.sw, o.lt / o.dk stroke colours, o.where
function cy(b,P,fill,o={}){
  const r=b.r,Q=o.raw?P:jag(P,o.step||6,o.j??1.1,r),d=poly(Q),bb=bbox(Q),w=bb[2]-bb[0],h=bb[3]-bb[1],cl=IDT+'c'+(b.nc=(b.nc||0)+1).toString(36);
  let s=`<path d="${d}" fill="${fill}"/>`,inner='';
  (o.marks||[]).forEach(m=>{inner+=`<path d="${m.d||poly(m.pts)}" fill="${m.fill}"${m.op?` opacity="${m.op}"`:''}/>`});
  if(o.inner)inner+=o.inner;
  if(o.strokes!==0&&w>8&&h>8){// the crayon's light strokes, and a few darker ones low on the shape
    const lt=o.lt||mix(fill,'#FFFFFF',.5),dk=o.dk||mix(fill,CK,.18),n=Math.max(2,Math.round(w*h/(o.dens||240))),sw=o.sw||2.4;let dl='',dd='';
    for(let i=0;i<n;i++){const x=bb[0]+r()*w,y=bb[1]+h*(.12+r()*.6),L=4+r()*Math.min(9,w*.3);dl+=`M${R1(x)} ${R1(y)}l${R1(L*.55)} ${R1(-L*.8)}`}
    for(let i=0;i<Math.ceil(n/2);i++){const x=bb[0]+r()*w,y=bb[1]+h*(.66+r()*.34),L=3+r()*6;dd+=`M${R1(x)} ${R1(y)}l${R1(L*.6)} ${R1(-L*.75)}`}
    inner+=`<path d="${dl}" stroke="${lt}" stroke-width="${sw}" stroke-linecap="round" fill="none" opacity=".85"/><path d="${dd}" stroke="${dk}" stroke-width="${R1(sw*.7)}" stroke-linecap="round" fill="none" opacity=".4"/>`}
  if(inner){b.D.push(`<clipPath id="${cl}"><path d="${d}"/></clipPath>`);s+=`<g clip-path="url(#${cl})">${inner}</g>`}
  if(o.w!==0)s+=`<path d="${d}" fill="none" stroke="${o.ink||CK}" stroke-width="${o.w||3}" stroke-linejoin="round" stroke-linecap="round"/>`;
  b.raw(s,o.where);return Q}
// an open crayon line
function cyl(b,P,o={}){const j=o.j??.8,Q=P.map(q=>[q[0]+(b.r()-.5)*j,q[1]+(b.r()-.5)*j]);
  b.raw(`<path d="M${Q.map(q=>R1(q[0])+' '+R1(q[1])).join('L')}" fill="none" stroke="${o.col||CK}" stroke-width="${o.w||3}" stroke-linecap="round" stroke-linejoin="round"${o.op?` opacity="${o.op}"`:''}/>`,o.where)}
// a crayon limb (the dogs' legs): a wide dark line, the colour in a narrower line on it
function limb(b,P,col,w){const Q=P.map(q=>[q[0]+(b.r()-.5)*.6,q[1]+(b.r()-.5)*.6]),d='M'+Q.map(q=>R1(q[0])+' '+R1(q[1])).join('L');
  b.raw(`<path d="${d}" fill="none" stroke="${CK}" stroke-width="${R1(w)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${R1(w-5.4)}" stroke-linecap="round" stroke-linejoin="round"/>`)}
const dotK=(b,x,y,rr,col)=>b.raw(`<circle cx="${R1(x)}" cy="${R1(y)}" r="${rr}" fill="${col||CK}"/>`);
const arcPts=(cx,cy,rx,ry,a0,a1,n)=>{const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}return p};

/* ---------- 1. the six dreams (120x100, crude crayon) ---------- */
const DREAM={},DVB='0 0 120 100';
const DNAME={squirrel:'a squirrel that got away',bigbone:'a bone as big as the house',sock:'one sock',moonball:'the moon, but it is a ball',puddle:'the biggest puddle in the world',cloudpup:'a cloud that looks like a dog'};
// a squirrel that got away: it bounds off to the right with the acorn, looking pleased; speed lines behind it
DREAM.squirrel=function(b){const F='#C98A55';
  [[5,66,24],[9,76,28],[4,86,22]].forEach(([x,y,l])=>cyl(b,[[x,y],[x+l*.5,y-.8],[x+l,y]],{w:2.4}));
  // the big bushy tail, up behind it in a curl (a thick fluffy ribbon, a darker crayon line down its middle)
  const tc=[[54,60],[38,56],[27,45],[25,30],[32,18],[44,14],[53,19],[53,29]],TP=ribbon(tc,[10,18,22,22,19,15,11,7],.2);
  const fl=[];for(let i=0;i<TP.length;i++){const a=TP[i],c=TP[(i+1)%TP.length],k=Math.max(1,Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/4));
    for(let t=0;t<k;t++){const q=[a[0]+(c[0]-a[0])*t/k,a[1]+(c[1]-a[1])*t/k],m=Math.hypot(c[0]-a[0],c[1]-a[1])||1,bump=(fl.length%3===1?2.2:0);fl.push([q[0]+(c[1]-a[1])/m*-bump,q[1]-(c[0]-a[0])/m*-bump])}}
  const mid=samp(cr(tc.slice(1,-1),false),3,true);
  cy(b,fl,'#E0A672',{w:3,step:9,j:.6,inner:`<path d="M${mid.map(q=>R1(q[0])+' '+R1(q[1])).join('L')}" fill="none" stroke="#A86F42" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`});
  limb(b,[[54,66],[44,74],[33,76]],F,8.4);limb(b,[[60,70],[52,80],[42,84]],F,8.4);// the back legs, kicked out behind
  cy(b,E(66,60,23,13,18,-.3),F,{w:3,marks:[{pts:E(70,67,12,4.6,12,-.3),fill:'#F3D9B5'}]});
  limb(b,[[80,62],[90,68],[99,66]],F,8);limb(b,[[76,66],[84,76],[94,78]],F,8);// the front legs, reaching
  cy(b,[[86,36],[85,22],[94,33]],F,{w:2.6,strokes:0,marks:[{pts:[[87,33],[87,27],[91,33]],fill:'#F2A9A0'}]});// the ear
  cy(b,[[78,42],[84,34],[94,33],[101,38],[107,45],[106,51],[99,55],[88,56],[80,50]],F,{w:3,marks:[{pts:E(100,52,7,3.4,10),fill:'#F3D9B5'}]});
  dotK(b,96,42,2.3);b.raw('<circle cx="95.3" cy="41.2" r=".8" fill="#FFFFFF"/>');dotK(b,106,47,1.7);
  cyl(b,[[98,51],[101,52.5],[104,51]],{w:1.8});
  // the acorn it got away with
  cy(b,E(109,58,4.4,5.2,12),'#D9A05B',{w:2,strokes:0});cy(b,[[104,55],[114,55],[113,51.5],[105,51.5]],'#8A5A3A',{w:2,strokes:0,step:4,j:.5});
};
// a bone as big as the house: a huge bone over a tiny house and a tiny tree, on a strip of grass
DREAM.bigbone=function(b){
  cyl(b,[[4,93],[30,91.5],[60,93.5],[90,91.5],[116,93]],{w:2.6,col:'#7FB86A'});
  cy(b,boneP(58,40,104,32,-.12),'#F6EAD0',{w:3.2,dens:200,dk:'#D9C29A',lt:'#FFFFFF'});
  // the tiny tree
  cyl(b,[[14,92],[14,80]],{w:3.4,col:'#9A6A44'});cy(b,cloudP(14,75,7,7,5,.25,20),'#9CCB86',{w:2.2,strokes:0});
  // the tiny house
  cy(b,[[89,92],[89,78],[106,78],[106,92]],'#FFE08A',{w:2.4,strokes:0,step:5,j:.6,marks:[{pts:[[95,93],[95,85],[100,85],[100,93]],fill:'#8A5A3A'}]});
  cy(b,[[85,80],[97.5,68],[110,80]],'#E46F6B',{w:2.4,strokes:0,step:5,j:.6});
};
// one sock: stripes, a toe and heel patch; the other one's dotted trail wanders off to the top right
DREAM.sock=function(b){const band=(y0,y1,col)=>({pts:[[26,y0],[70,y0],[70,y1],[26,y1]],fill:col});
  [[74,30],[84,24],[94,21],[103,19],[110,13],[113,6]].forEach(([x,y],i,a)=>{if(i)cyl(b,[[a[i-1][0]+(x-a[i-1][0])*.25,a[i-1][1]+(y-a[i-1][1])*.25],[a[i-1][0]+(x-a[i-1][0])*.75,a[i-1][1]+(y-a[i-1][1])*.75]],{w:2.4,j:.3})});
  cy(b,[[32,8],[62,6],[63,46],[70,56],[94,58],[107,66],[108,80],[98,90],[58,91],[42,86],[33,72],[31,44]],'#FFF4E4',{w:3.2,dens:300,lt:'#FFFFFF',
    marks:[band(2,17,'#F08A86'),band(26,32,'#7FC9C2'),band(40,46,'#F08A86'),{pts:E(101,78,13,15,14),fill:'#7FC9C2'},{pts:E(63,62,10,9,12),fill:'#7FC9C2'}],
    inner:b.st([36,42,48,54].map(x=>`M${x} 5L${x+.4} 15`).join(''),'#C9605C',1.4,.7)});
};
// the moon, but it is a ball: craters and a tennis ball's two seams, bouncing among crayon stars
DREAM.moonball=function(b){
  [[14,18,6],[104,14,6.5],[110,50,4.6],[12,58,4.4],[100,86,4]].forEach(([x,y,R],i)=>cy(b,starP(x,y,R,R*.45,5,-Math.PI/2+i*.3),'#FFE08A',{w:2,strokes:0,step:3.5,j:.5}));
  cyl(b,[[38,94],[50,96]],{w:2.4});cyl(b,[[66,96],[79,93.5]],{w:2.4});cyl(b,[[56,97.5],[60,97.5]],{w:2.4});
  const seam='M31 21Q53 48 31 75M85 21Q63 48 85 75';
  cy(b,E(58,48,35,34,30),'#FFE89A',{w:3.2,dens:300,lt:'#FFF6CF',dk:'#E0B44E',
    marks:[{pts:E(57,30,6.4,4.4,12),fill:'#F3C95E'},{pts:E(60,64,7.6,5,12),fill:'#F3C95E'},{pts:E(47,48,4,3,10),fill:'#F3C95E'},{pts:E(70,46,3.4,2.6,10),fill:'#F3C95E'}],
    inner:`<path d="${seam}" fill="none" stroke="#FFFFFF" stroke-width="4.6" stroke-linecap="round"/><path d="${seam}" fill="none" stroke="#D9B653" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="2 3" opacity=".8"/>`});
};
// the biggest puddle in the world: it runs off both sides, ripples, a paper boat, a splash, muddy paw prints walking in
DREAM.puddle=function(b){
  const P=[];for(let i=0;i<36;i++){const a=i/36*Math.PI*2;P.push([60+55*Math.cos(a)*(1+.04*Math.sin(5*a)),72+20*Math.sin(a)*(1+.1*Math.sin(3*a+1))])}
  const rip=[[58,76,12,3.6],[58,76,25,8]].map(([x,y,rx,ry])=>`M${x-rx} ${y}A${rx} ${ry} 0 1 0 ${x+rx} ${y}A${rx} ${ry} 0 1 0 ${x-rx} ${y}`).join('');
  cy(b,P,'#9FD4F2',{w:3.2,dens:320,lt:'#D7EEFB',dk:'#6FAED8',marks:[{pts:E(30,66,10,2.4,10),fill:'#FFFFFF',op:.7}],inner:`<path d="${rip}" fill="none" stroke="#6FAED8" stroke-width="1.8" opacity=".8"/>`});
  // the paper boat
  cy(b,[[80,66],[102,66],[97,74],[85,74]],'#FFFFFF',{w:2.2,strokes:0,step:4,j:.5});cy(b,[[91,65],[91,51],[99,64]],'#F08A86',{w:2,strokes:0,step:4,j:.5});
  // the splash: three drops over the middle
  [[46,48,-.5],[58,40,0],[70,49,.5]].forEach(([x,y,a])=>cy(b,rot([[x,y-7],[x+3.6,y],[x+3,y+3],[x,y+4.4],[x-3,y+3],[x-3.6,y]],a,x,y),'#9FD4F2',{w:2,strokes:0,step:3,j:.3}));
  // muddy paw prints walking in from the top left
  [[9,16,.5],[22,22,.6],[17,33,.5],[30,38,.6]].forEach(([x,y,a])=>{const T=p=>rot([p],a,x,y)[0];
    b.raw(`<ellipse cx="${x}" cy="${y}" rx="3.2" ry="2.6" fill="#A97A52"/>`);[[-3.4,-3.6],[0,-5],[3.4,-3.6]].forEach(([dx,dy])=>{const q=T([x+dx,y+dy]);b.raw(`<circle cx="${R1(q[0])}" cy="${R1(q[1])}" r="1.4" fill="#A97A52"/>`)})});
};
// a cloud that looks just like the dog: a lumpy grey-blue cloud in the shape of a crayon dog side on, the way every dog in the game is drawn
// (a puffy body, stubby puff legs, a puff tail, a lumpy head with two puff ears), the game's odd googly eyes, a dot nose and a wonky smirk
DREAM.cloudpup=function(b){const F='#AEBFD8',o={w:3,dens:220,lt:'#D9E3F1',dk:'#7E93B5'};
  [[12,90,20],[26,94,16],[98,86,18]].forEach(([x,y,l])=>cyl(b,[[x,y],[x+l*.5,y-1],[x+l,y]],{w:2.2}));// the wind it floats on (crayon lines, like the squirrel's speed lines)
  [[24,74],[40,77],[60,77],[74,74]].forEach(([x,y],i)=>cy(b,cloudP(x,y,6.4,7.4,4,.22,16),F,{w:2.6,strokes:0,j:.5,step:4}));// four stubby puff legs
  cy(b,cloudP(15,38,8.6,7.6,5,.28,24),F,{w:2.6,strokes:0,j:.5,step:3.5});// the puff tail, up behind it
  cy(b,cloudP(47,56,35,19,7,.3,70),F,{...o,step:4,marks:[{pts:E(50,68,24,5,14),fill:'#93A8C9',op:.7}]});// the body
  cy(b,cloudP(77,25,6.6,8.4,4,.25,16),'#9FB2D0',{w:2.6,strokes:0,j:.5,step:4});cy(b,cloudP(94,22,5.4,7,4,.25,16),'#9FB2D0',{w:2.6,strokes:0,j:.5,step:4});// two puff ears, not a pair
  cy(b,cloudP(87,42,23,17,6,.28,56),F,{...o,step:4,dens:200});// the lumpy head, nose to the right
  // the game's eyes: two white blobs, not the same size, the pupils looking two ways; a big dark nose; a wonky pencil smirk
  b.raw('<circle cx="80.5" cy="37" r="6" fill="#FFFFFF" stroke="#2E2320" stroke-width="2.2"/><circle cx="82.6" cy="38.6" r="2.7" fill="#2E2320"/>'
    +'<circle cx="94.6" cy="35.4" r="4.4" fill="#FFFFFF" stroke="#2E2320" stroke-width="2.2"/><circle cx="94" cy="33.6" r="2.1" fill="#2E2320"/>'
    +'<ellipse cx="106.5" cy="41.5" rx="4" ry="3.3" fill="#2E2320"/>');
  cyl(b,[[87,51],[94,52.5],[100,50.5],[103,47.5]],{w:2.2,j:.4});
};

/* ---------- 2. the dream bubble (200x180, crayon) ---------- */
const BUB_IN=[74,35,84,70];
function bubble(b,v){
  const ph=[0,.35,.7][v],P=[];for(let i=0;i<60;i++){const a=i/60*Math.PI*2,f=1+.15*(Math.abs(Math.sin(a*4.5+ph))-.6);P.push([116+Math.cos(a)*74*f,70+Math.sin(a)*58*f])}
  [[30,141,10.5],[15,158,7],[7,171,4.4]].forEach(([x,y,rr],i)=>cy(b,E(x,y,rr,rr*.92,12+i*-2),'#FFFFFF',{w:2.6,strokes:0,j:.5,step:4,marks:[{pts:E(x+rr*.25,y+rr*.35,rr*.7,rr*.4,10),fill:'#ECE6F8'}]}));
  // a soft lavender crayon shade along the lower right, inside the line: the cloud less a copy of itself moved up and left
  cy(b,P,'#FFFFFF',{w:3.2,strokes:0,j:.9,step:7,
    inner:`<path d="${poly(P.map(q=>[116+(q[0]-116)*1.06,70+(q[1]-70)*1.06]))}${poly(P.map(q=>[116+(q[0]-116)*.96-6,70+(q[1]-70)*.95-7]))}" fill="#ECE5F9" fill-rule="evenodd"/>`});
}

/* ---------- 3. the clock ring (240x240: the pencil card and ring, the crayon arc) ---------- */
// 3 Dec 2026 (art fix): the ring a little wider (radii 100 and 85.5). Since v2.35.3 the card is only the small finished ring on the end card and in What's new
const RCX=120,RCY=120,RO=100,RI=85.5,ARO=96.1,ARI=89.3;
// night: the indoor night tint of the day paper, so the card is not the brightest thing in a dark yard (the game's ink digits stay at 5.9:1 on it)
const RPAL={day:{paper:'#FFFBF3',base:'#FFFFFF',shadow:'#EADDCB',track:'#F2EEFA',ink:INK,tape:'#D3C6F1',arc:'#A68CEA',arcL:'#CDBDF7',star:'#FFD56B'},
  night:{paper:'#CEC9CD',base:'#D9D4DA',shadow:'#A9A2B0',track:'#C7C0D0',ink:'#4F465E',tape:'#ADA1CB',arc:'#8C79CC',arcL:'#B2A5DE',star:'#E6C676'}};
const RBASE={};
function ringBase(night){const k=night?'night':'day';if(RBASE[k])return RBASE[k];const pp=RPAL[k],b=mk('prop','qt:ring:'+k);
  b.raw(`<rect x="14" y="15" width="220" height="221" rx="24" fill="${pp.shadow}" opacity=".9"/>`,'under');
  b.sh(RR(9,9,220,220,24,3),pp.paper,{base:pp.base,hatch:0,hl:0,lw:1,ink:pp.ink});
  // two bits of tape hold the card up
  [[24,22,-.62],[216,22,.62]].forEach(([x,y,a])=>b.sh(rot(RR(x-18,y-6,36,12,1.5,1),a,x,y),pp.tape,{k:0,hatch:0,hl:0,lw:.55,op:.75,base:mix(pp.tape,'#FFFFFF',.5),ink:pp.ink}));
  // the ring: the track (the outer circle's fill), the clear middle (the inner circle's), each with its own pencil line
  b.sh(E(RCX,RCY,RO,RO,50),pp.track,{base:mix(pp.track,'#FFFFFF',.4),hatch:0,hl:0,lw:1.05,ink:pp.ink});
  b.sh(E(RCX,RCY,RI,RI,46),pp.paper,{base:pp.base,hatch:0,hl:0,lw:.95,ink:pp.ink});
  // 12 o'clock: a small star; 3, 6 and 9: pencil dots (all outside the ring, so never in the digits' box)
  b.sh(starP(RCX,12.6,5.2,2.4,5),pp.star,{k:.05,hatch:0,hl:0,lw:.6,ink:pp.ink});
  [[RCX+RO+4.5,RCY],[RCX,RCY+RO+4.5],[RCX-RO-4.5,RCY]].forEach(([x,y])=>b.dot(x,y,1.8,pp.ink,'top'));
  return RBASE[k]=b}
// the arc: from 12 o'clock clockwise to p, round at both ends; every outline point and crayon stroke is fixed to its own angle (a hash, not
// the random stream), so as p rises the arc only grows at its end. Shorter than the band is wide: a round crayon dot at 12 o'clock.
// From p .985: the whole band, an outer and an inner loop (even-odd), with no seam.
const hj=(i,s)=>{let h=Math.imul(i+1,0x9E3779B1)^Math.imul(s+7,0x85EBCA77);h^=h>>>15;h=Math.imul(h,0x2C1B3C6D);h^=h>>>12;return((h>>>0)/4294967296)-.5};
// G: the band's geometry and crayon (RING_G for the old ring card, MOON_G for the ring round the moon button)
function arcBand(p,pp,G){if(!(p>0))return '';p=Math.min(1,p);const X=G.cx,Y=G.cy,a0=-Math.PI/2,a1=a0+Math.PI*2*p,ro=G.ro,ri=G.ri,rm=(ro+ri)/2,hw=(ro-ri)/2,st=G.st/rm,full=p>=.985;
  const at=(a,R,i,s)=>{const w=hj(i,s)*G.jw,R2=R+w;return[X+Math.cos(a)*R2,Y+Math.sin(a)*R2]};
  // a round cap of the band at angle a, k from 1 to 7: dir 1 bulges forward (clockwise, outer to inner), -1 backward (inner to outer)
  const cap=(a,dir)=>{const ex=Math.cos(a),ey=Math.sin(a),tx=-ey,ty=ex,c=[X+ex*rm,Y+ey*rm],q=[];
    for(let k=1;k<8;k++){const t=k/8*Math.PI,u=Math.cos(t)*dir,v=Math.sin(t)*dir;q.push([c[0]+ex*u*hw+tx*v*hw,c[1]+ey*u*hw+ty*v*hw])}return q};
  let d,evo='';
  if((a1-a0)*rm<2*hw){// a dot of the band's half-width
    const c=[X,Y-rm],P=[];for(let i=0;i<12;i++){const a=i/12*Math.PI*2,R=hw+.3+hj(i,8)*G.dj;P.push([c[0]+Math.cos(a)*R,c[1]+Math.sin(a)*R])}d=poly(P)}
  else if(full){const A=[];for(let i=0;a0+i*st<a0+Math.PI*2-st*.25;i++)A.push(a0+i*st);
    d=poly(A.map((a,i)=>at(a,ro,i,1)))+poly(A.map((a,i)=>at(a,ri,i,2)).reverse());evo=' fill-rule="evenodd" clip-rule="evenodd"'}
  else{const n=Math.max(1,Math.floor((a1-a0)/st)),A=[];for(let i=0;i<=n;i++)A.push(a0+i*st);if(a1-A[A.length-1]>st*.25)A.push(a1);else A[A.length-1]=a1;
    d=poly(A.map((a,i)=>at(a,ro,i,1)).concat(cap(a1,1),A.map((a,i)=>at(a,ri,i,2)).reverse(),cap(a0,-1)))}
  let sk='';// the light crayon strokes, slanted across the band, one every G.sk degrees
  for(let i=0;i*G.sk*Math.PI/180<(a1-a0);i++){const a=a0+i*G.sk*Math.PI/180+.04,r0=ri+G.si+(hj(i,5)+.5)*G.sr,r1=ro-G.si-(hj(i,6)+.5)*G.sr;
    sk+=`M${R1(X+Math.cos(a)*r0)} ${R1(Y+Math.sin(a)*r0)}L${R1(X+Math.cos(a+.07)*r1)} ${R1(Y+Math.sin(a+.07)*r1)}`}
  return `<g class="${G.cls}"><defs><clipPath id="${IDT}${G.id}"><path d="${d}"${evo}/></clipPath></defs><path d="${d}" fill="${pp.arc}"${evo}/>`
    +(sk?`<g clip-path="url(#${IDT}${G.id})"><path d="${sk}" stroke="${pp.arcL}" stroke-width="${G.sw}" stroke-linecap="round" fill="none" opacity=".9"/></g>`:'')
    +`<path d="${d}" fill="none" stroke="${CK}" stroke-width="${G.ow}" stroke-linejoin="round" stroke-linecap="round"/></g>`}
const RING_G={cx:RCX,cy:RCY,ro:ARO,ri:ARI,st:4.2,jw:.9,dj:.5,sk:9,si:1.5,sr:2,sw:2.6,ow:2.3,id:'arc',cls:'qt-arc'};
const ringArc=(p,pp)=>arcBand(p,pp,RING_G);
// {mini: true} (the small NEWS icon): a little crayon crescent moon in the middle, so the ring does not read as an empty frame
let MINI='';
function miniMoon(){if(MINI)return MINI;const r=rng(hashS('qt:ring:mini')),P=[];
  for(let i=0;i<=14;i++){const a=(-60-i*240/14)*Math.PI/180;P.push([RCX+Math.cos(a)*30,RCY+Math.sin(a)*30])}// the outside, round the left
  const ix=RCX+42,iy=RCY,ir=Math.hypot(P[0][0]-ix,P[0][1]-iy),b0=Math.atan2(P[14][1]-iy,P[14][0]-ix),b1=Math.atan2(P[0][1]-iy,P[0][0]-ix)+Math.PI*2;
  for(let i=1;i<10;i++){const a=b0+(b1-b0)*i/10;P.push([ix+Math.cos(a)*ir,iy+Math.sin(a)*ir])}// the inside, back up
  const Q=P.map(q=>[q[0]+(r()-.5)*1.2,q[1]+(r()-.5)*1.2]),d=poly(Q);
  return MINI=`<g class="qt-mini"><path d="${d}" fill="#FFE07A"/><path d="${d}" fill="none" stroke="${CK}" stroke-width="4" stroke-linejoin="round"/></g>`}
function ring(o){const night=!!(o&&o.night),p=Math.max(0,Math.min(1,+(o&&o.p)||0)),pp=RPAL[night?'night':'day'];
  if(!RBASE['s'+night])RBASE['s'+night]=ringBase(night).svg('0 0 240 240',' data-qt="ring"'+(night?' data-night="1"':''),'Quiet time clock');
  const s=RBASE['s'+night].replace(/<\/svg>$/,(o&&o.mini?miniMoon():'')+ringArc(p,pp)+'</svg>').replace(' data-qt="ring"',` data-qt="ring" data-p="${R1(p*1000)/1000}"`);
  const u='pwq'+(++UID).toString(36);return s.split(IDT).join(u)}

/* ---------- 3b. the clock since v2.35.3 ("Ring Round Moon", owner, 10 Dec 2026): a taped paper sign and a crayon ring round the moon button ---------- */
// the sign: w x h at 1 unit = 1 css px, so its pencil line keeps one weight at any size; ry (optional): a faint pencil rule the label sits on.
// The paper is (4, 4)-(w-4, h-6), its shadow 4 right and 5 down; two bits of tape on the top corners. The game keeps its words inside PawArt.QT.signPad.
const SIGN_PAD=[14,16,14,13];// the tape reaches about 18 units down at the corners: the label starts under it
function signArt(w,h,ry,night){const pp=RPAL[night?'night':'day'],b=mk('prop','qt:sign:'+w+'x'+h+':'+ry+':'+(night?1:0));
  b.raw(`<rect x="8" y="9" width="${w-8}" height="${h-10}" rx="16" fill="${pp.shadow}" opacity=".9"/>`,'under');
  b.sh(RR(4,4,w-8,h-10,16,3),pp.paper,{base:pp.base,hatch:0,hl:0,lw:.95,ink:pp.ink});
  [[19,8,-.55],[w-19,8,.55]].forEach(([x,y,a])=>b.sh(rot(RR(x-14,y-5,28,10,1.5,1),a,x,y),pp.tape,{k:0,hatch:0,hl:0,lw:.5,op:.75,base:mix(pp.tape,'#FFFFFF',.5),ink:pp.ink}));
  if(ry>12&&ry<h-14)b.ln([[20,ry+.8],[w/2,ry-.6],[w-20,ry+.8]],{w:.8,col:mix(pp.ink,pp.paper,.45)});
  return b.svg(`0 0 ${w} ${h}`,` data-qt="sign"${night?' data-night="1"':''}`,'Quiet time sign')}
function sign(o){const n=(v,lo,hi)=>Math.max(lo,Math.min(hi,Math.round((+v||0)/2)*2)),w=n(o&&o.w,96,640),h=n(o&&o.h,56,320),ry=o&&o.ry?n(o.ry,0,h):0,night=!!(o&&o.night);
  return serve('qs:'+w+':'+h+':'+ry+':'+(night?1:0),()=>signArt(w,h,ry,night))}
// the ring round the moon button (100x100, the button on its paper middle): a pencil track between radii 48 and 35.5 and the crayon band in it
// from 12 o'clock, clockwise, for p 0-1, made as the old ring's (it only grows: each point keeps its wobble as p rises). A small star at 12 o'clock.
const MCX=50,MCY=50,MRO=48,MRI=35.5,MOON_G={cx:MCX,cy:MCY,ro:46.3,ri:37.2,st:4.2,jw:.7,dj:.4,sk:12,si:1.1,sr:1.2,sw:2.2,ow:2,id:'marc',cls:'qt-marc'};
const MBASE={};
function moonBase(night){const k=night?'night':'day';if(MBASE[k])return MBASE[k];const pp=RPAL[k],b=mk('prop','qt:moonring:'+k),O=E(MCX,MCY,MRO,MRO,44),I=E(MCX,MCY,MRI,MRI,40);
  // as the old ring card: the track (the outer circle's fill), a clear paper middle behind the button (the inner circle's), each with its own pencil line
  b.sh(O,pp.track,{base:mix(pp.track,'#FFFFFF',.4),hatch:0,hl:0,lw:.9,ink:pp.ink});
  b.sh(I,pp.paper,{base:pp.base,hatch:0,hl:0,lw:.8,ink:pp.ink});
  return MBASE[k]=b.svg('0 0 100 100',' data-qt="moonring"'+(night?' data-night="1"':''),'Quiet time ring')}
// the star goes on top of the band (12 o'clock is where the band starts and ends)
const MSTAR={};
function moonStar(night){const k=night?'night':'day';if(MSTAR[k])return MSTAR[k];const pp=RPAL[k],b=mk('prop','qt:moonstar:'+k);
  cy(b,starP(MCX,4.4,4.2,2,5),pp.star,{w:1.3,strokes:0,step:3,j:.3,ink:CK});
  return MSTAR[k]=b.L.join('')}
function moonRing(o){const night=!!(o&&o.night),p=Math.max(0,Math.min(1,+(o&&o.p)||0)),pp=RPAL[night?'night':'day'];
  const s=moonBase(night).replace(/<\/svg>$/,arcBand(p,pp,MOON_G)+moonStar(night)+'</svg>').replace(' data-qt="moonring"',` data-qt="moonring" data-p="${R1(p*1000)/1000}"`);
  const u='pwq'+(++UID).toString(36);return s.split(IDT).join(u)}

/* ---------- 4. the Dream Jar (100x140, pencil; the stars crayon) ---------- */
const JAR=[[22,52],[29,45],[71,45],[78,52],[82,70],[82,118],[78,128],[68,132],[32,132],[22,128],[18,118],[18,70]];
const STARS=[[30,119,6.6,'#FFE08A'],[44,121,6.8,'#F7B2C4'],[58,119,6.6,'#BDE7D2'],[71,120,6,'#B9D4F3'],[37,107,7,'#D3C6F1'],[52,106,7.2,'#FFE08A'],
  [66,107,6.6,'#FFD0A8'],[29,94,6.2,'#BDE7D2'],[44,93,6.6,'#F7B2C4'],[59,93,6.4,'#B9D4F3'],[71,95,5.8,'#FFE08A'],[51,79,6.4,'#D3C6F1']];
// lit: warm yellows with a light line, so they glow like the Moon Lamp's moon (3 Dec 2026 art fix)
const STAR_LIT={'#FFE08A':'#FFE07A','#F7B2C4':'#FFD56B','#BDE7D2':'#FFE07A','#B9D4F3':'#FFD56B','#D3C6F1':'#FFE07A','#FFD0A8':'#FFD56B'};
function jarArt(b,lit){const G=133;
  b.shadow(50,G,34,3.6);
  if(lit){if(!b._g){b._g=IDT+'g';b.D.push(`<radialGradient id="${b._g}"><stop offset="0" stop-color="#FFE38A" stop-opacity=".9"/><stop offset=".55" stop-color="#FFD56B" stop-opacity=".38"/><stop offset="1" stop-color="#FFD56B" stop-opacity="0"/></radialGradient>`)}
    b.raw(`<g class="pa-wb-glow"><circle cx="50" cy="90" r="50" fill="url(#${b._g})"/><ellipse cx="50" cy="${G}" rx="44" ry="5" fill="#FFE38A" opacity=".35"/></g>`,'under')}
  b.sh(JAR,'#EAF3F8',{noline:1,hatch:0,hl:0,base:'#F6FAFC',op:.95});// the glass, then the stars in it, then the glass's line on top
  // the glass's white highlights, under the stars (over them they left a ghost half-star)
  b.raw(`<path d="M24 62Q21.5 90 23 118" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round" opacity=".75"/><path d="M73 60Q76 70 75 80" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".6"/>`);
  const sr=rng(hashS('qt:jar:stars')),SP=STARS.map(([x,y,R,c])=>[starP(x,y,R,R*.48,5,-Math.PI/2+(sr()-.5)*.9),c]);
  SP.forEach(([P,c],i)=>{SP[i][0]=cy(b,P,c,{w:lit?1.2:1.5,strokes:0,step:3,j:.4})});
  if(lit){b.raw('<g class="pa-wb-glow">');b.raw('<ellipse cx="50" cy="100" rx="26" ry="27" fill="#FFE89A" opacity=".6"/><ellipse cx="50" cy="104" rx="16" ry="17" fill="#FFF6CF" opacity=".7"/>');
    SP.forEach(([P,c])=>b.raw(`<path d="${poly(P)}" fill="${STAR_LIT[c]}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`));b.raw('</g>')}
  b.sh(JAR,null,{});
  b.sh(RR(26,38,48,9,3.5,2),'#EAF3F8',{hatch:0,hl:0,lw:.9,base:'#F6FAFC'});// the glass lip
  // the cork, and the twine round the neck with a bow and a blank paper tag
  b.sh([[31,39],[30,22],[33,17],[67,17],[70,22],[69,39]],'#D9A86C',{k:.08,hatch:1,hl:0,lw:.95,base:'#F0CF9E',sh:'#B8864E',
    inner:b.st('M38 24l.4.3M48 30l.4.3M58 23l.4.3M63 33l.4.3M42 35l.4.3M54 27l.3.4','#A87A48',2,.8)});
  b.ln([[25,47.5],[50,49.5],[75,47.5]],{w:1.3,col:'#B08A5E',top:1});
  b.ln([[74,48],[79,44],[81,49],[75,49]],{w:1.1,col:'#B08A5E',top:1});b.ln([[75,49],[80,56],[83,62]],{w:1.1,col:'#B08A5E',top:1});
  b.sh(rot(RR(78,61,15,11,1.5,1),.35,85,66),'#FFF6DC',{k:0,hatch:0,hl:0,lw:.75,base:'#FFF9EC',top:1});
  if(lit){b.raw('<g class="pa-wb-glow">','top');b.ex('spark',88,22,4,'#FFF3C2');b.ex('spark',11,84,3.2,'#FFE59A');b.ex('spark',90,102,2.6,'#FFF3C2');b.raw('</g>','top')}
}

/* ---------- the module API ---------- */
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const dream=id=>serve('qd:'+id,()=>{const b=mk('prop','qt:dream:'+id);DREAM[id](b);return b.svg(DVB,` data-dream="${id}"`,'Dream: '+esc(DNAME[id]))});
const bubbleSvg=v=>serve('qb:'+v,()=>{const b=mk('prop','qt:bubble:'+v);bubble(b,v);return b.svg('0 0 200 180',' data-qt="bubble"','Dream bubble')});
const jarSvg=lit=>serve('qj:'+(lit?1:0),()=>{const b=mk('prop','qt:jar');jarArt(b,lit);return b.svg('0 0 100 140',` data-lit="${lit?1:0}"`,(lit?'Lit ':'')+'Dream Jar')});
function fitCard(b,svg,crop,mw){const [x,y,w,h]=crop,k=Math.min((mw||60)/w,54/h),W=w*k,H=h*k,t=svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
  b.raw(`<svg x="${R1(32-W/2)}" y="${R1(34-H/2)}" width="${R1(W)}" height="${R1(H)}" viewBox="${crop.join(' ')}" overflow="hidden">${t}</svg>`)}
const jarItem=()=>serve('qi:jar',()=>{const b=mk('item','qt:Dream Jar');fitCard(b,jarSvg(false),[8,10,86,128]);b.ex('spark',52,10,3.2,'#FFE07A');b.ex('spark',14,46,2.4);return b.svg('0 0 64 64','','Dream Jar')});
{const _p=PA.prop,_i=PA.item;
 PA.prop=function(name,o){
   if(name==='qtring')return ring(o);
   if(name==='qtsign')return sign(o);
   if(name==='qtmoon')return moonRing(o);
   if(name==='qtbubble'){const w=Math.abs(Math.floor(+(o&&o.w)||0))%3;return bubbleSvg(w)}
   if(name==='qtdream'&&o&&Object.prototype.hasOwnProperty.call(DREAM,o.id))return dream(o.id);
   if(name==='qtjar')return jarSvg(!!(o&&o.lit));
   return _p?_p.apply(this,arguments):''};
 PA.item=function(name){if(name==='Dream Jar')return jarItem();return _i?_i.apply(this,arguments):''}}
PA.QT_BUBBLE_IN=BUB_IN.slice();
PA.QT={dreams:Object.keys(DREAM),bubbleIn:BUB_IN.slice(),signPad:SIGN_PAD.slice(),VB:{qtring:'0 0 240 240',qtmoon:'0 0 100 100',qtbubble:'0 0 200 180',qtdream:DVB,qtjar:'0 0 100 140'}};
})();
