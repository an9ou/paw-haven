/* Doodle Doggo world art, module N (v2.34 "Nice City", V234.md 4 and 7, docs/design/nice-city.md): Rosa's stalls on the Nice City Boardwalk,
   a neon beach city at sunset and at night in our own crayon. Loads after the shop art (game/build.js ART, tools/build.pl, tools/split.js REST_OPT:
   in the rest file, only when this file exists). No words anywhere in this art (no text elements, no letters, not even neon ones): the game writes
   the place name on the wooden name board and the stall names on the small boards. No logo, no poster layout, no cars, brands or anything bad.
   Style G "Doodle sketch" like world B and the shop art: coloured-pencil washes inside two-stroke tapered pencil outlines, light hatching.
   The pencil kit (mk, serve, the shape generators, paw) is copied from the shop art (world/pawart_shop.js, which copied world B), ids prefixed pwn.
   Every colour fill stays inside its own outline (the kit's fillIn / pinIn; sky bands, stripes and lens bands are each their own shape or a mark
   clipped by its shape). The neon tubes are an ink line with the glass colour inside it; lit, they sit in <g class="pa-wb-glow"> with a soft halo,
   so PawArt.tint keeps them bright after dark (the Winter Market's way). The colours match the wearables (dogs/pawart_dogs.js, the NC palette).
   Through the world's own lookups (each wrapper draws only its own names and passes every other name on, so no older drawing changes):
   PawArt.prop('ncscene', { phase, lit })   the place, 1000x600 (the market's frame): three stalls with striped awnings (decor, clothes, toys), the
                                            blank name board over the middle one (PawArt.NC_SIGN), a homes stand and a treats cart in front, blank
                                            stall boards (PawArt.NC_BOARDS), the boardwalk, sand, sea and a far pastel skyline with no signs.
                                            phase dawn | day | dusk | night: dawn and day plain, dusk the striped sunset sky with the sun half in
                                            the sea, night a navy sky with stars and a moon. lit (dusk, night): the neon shapes (a palm, a flamingo,
                                            a half sun, a paw), the stall bulbs and the far windows glow and stay bright under the game's tint.
   PawArt.prop('ncmapstall', { lit, locked })   the map building, 260x230 (ground y 170, centred x 130, like the market tent); locked: the
                                            map's hatched veil over it (the game draws the padlock and the chip)
   PawArt.prop(id, o)   the six yard decorations (the game's HM_DECOR viewBoxes): ncpalmsign 120x146 (wall, its own wire and nail, {lit}),
                        ncflamingos 140x180, ncfeltpalm 120x220, ncdeckchair 180x150, ncboombox 140x100, nccocobowl 120x80 (plain water)
   PawArt.prop('bowl', { food })   the dog bowl with 'Frozen Mango Pops' or 'Banana Palm Biscuits' (the game's own bowl, the food in it);
                                   both pushed onto PawArt.WORLD_B.bowlFoods
   PawArt.house('Sunset Bungalow')   240x200, ground y 190, the door opening centred at x 120; at night the panes and the neon palm over the
                                      door glow (.pa-wb-glow, shown by #houseG.night)
   PawArt.bed('Surfboard Bed' | 'Flamingo Float Bed')   260x160, floor y 152, sleep area about (130, 95), the front lip in <g class="pa-bed-front">
   PawArt.item(name)   the 19 item cards (64): 5 clothes, 6 decorations, 3 toys, the bungalow, 2 beds, 2 treats
   PawArt.NICE_CITY = { decor, clothes, homes, toys, treats }   the names, in the stall's order (61_nicecity.js NC_ITEMS)
   PawArt.NC_STALLS [[stall, x, y, w, h]], NC_BOARDS { stall: [centre x, top y, w] }, NC_SIGN [x, y], NC_MAP { spot, via, clear }
   The treats are plain dog-safe food by the look too: paw-shaped frozen bites of mango and plain yoghurt (no sticks), palm-shaped oat and banana
   biscuits. The palm is felt, the lei is paper, the coconut bowl holds plain water (no straw, no umbrella, no glass). */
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
const FONT="'Caveat',cursive";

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
function flowerP(cx,cy,R,petals=5,a0=0){const p=[],n=petals*8;for(let i=0;i<n;i++){const a=a0+i/n*Math.PI*2,f=.55+.45*Math.abs(Math.cos(a*petals/2-a0*petals/2));p.push([cx+Math.cos(a)*R*f,cy+Math.sin(a)*R*f])}return p}
function gearP(cx,cy,Ro,Ri,teeth){const p=[];for(let i=0;i<teeth;i++){const a=i/teeth*Math.PI*2,w=Math.PI/teeth;
  [[-w*.95,Ri],[-w*.5,Ro],[w*.15,Ro],[w*.55,Ri]].forEach(([da,r])=>p.push([cx+Math.cos(a+da)*r,cy+Math.sin(a+da)*r]))}return p}
function zP(x,y,s,a=0){return rot([[0,0],[1,0],[1,.24],[.4,.76],[1,.76],[1,1],[0,1],[0,.76],[.6,.24],[0,.24]].map(p=>[x+p[0]*s,y+p[1]*s]),a,x+s/2,y+s/2)}
const arch=(x0,x1,yb,yt)=>{const cx=(x0+x1)/2,w=(x1-x0)/2,s=yt+w;return [[x0,yb],[x0,s],[x0+w*.12,yt+w*.5],[x0+w*.42,yt+w*.1],[cx,yt],[x1-w*.42,yt+w*.1],[x1-w*.12,yt+w*.5],[x1,s],[x1,yb]]};
const leafP=(x,y,len,wid,a)=>rot([[x,y],[x+len*.3,y-wid*.5],[x+len*.7,y-wid*.42],[x+len,y],[x+len*.7,y+wid*.42],[x+len*.3,y+wid*.5]],a,x,y);

/* ---------- the builder ---------- */
const CFG={
  icon:{W:3.3,amp:.32,step:2.8,drift:1.1,hatch:0,hg:2.6,hw:.9,ew:2.2},
  item:{W:2.3,amp:.3,step:2.5,drift:.9,hatch:1,hg:2.3,hw:.75,ew:1.4},
  col:{W:2.4,amp:.3,step:2.5,drift:.9,hatch:1,hg:2.3,hw:.75,ew:1.4},
  prop:{W:2.8,amp:.5,step:3.8,drift:1.5,hatch:1,hg:3,hw:1,ew:1.7},
  house:{W:2.5,amp:.6,step:4.6,drift:1.8,hatch:1,hg:3.2,hw:1,ew:1.6}
};
const IDT='@PWN@';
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
  if(t.indexOf(IDT)<0)return t;const u='pwn'+(++UID).toString(36);return t.split(IDT).join(u)}
function paw(b,x,y,s,fill,o={}){ // paw print, s = pad radius-ish
  b.sh(rot([[x-s*1.05,y+s*.55],[x-s*.8,y-s*.2],[x,y-s*.55],[x+s*.8,y-s*.2],[x+s*1.05,y+s*.55],[x,y+s*.85]],o.a||0,x,y),fill,{hatch:0,hl:0,lw:o.lw,noline:o.noline});
  [[-1.2,-1.05],[-.42,-1.6],[.42,-1.6],[1.2,-1.05]].forEach(([dx,dy])=>{const p=rot([[x+dx*s,y+dy*s]],o.a||0,x,y)[0];
    b.sh(E(p[0],p[1],s*.36,s*.44,10,(o.a||0)+dx*.25),fill,{hatch:0,hl:0,lw:o.lw?o.lw*.8:.8,noline:o.noline})});
}
function sparkles(b,list){list.forEach(([t,x,y,s,c])=>b.ex(t,x,y,s,c))}
function ground(b,w){b.shadow(120,191,w,7);b.guide([[16,190.5],[120,189.6],[226,190.6]],false)}
function shingles(b,A,B,rows,gap,spacing){ // scallop rows parallel to the A->B edge, stepping inward by gap
  const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;let nx=-uy,ny=ux;if(ny<0){nx=-nx;ny=-ny}
  let d='';for(let r=1;r<=rows;r++){const o=r*gap;for(let s=(r%2)*spacing/2;s<L-2;s+=spacing){
    const x0=A[0]+ux*s+nx*o,y0=A[1]+uy*s+ny*o,x1=x0+ux*spacing,y1=y0+uy*spacing,mx=(x0+x1)/2+nx*spacing*.42,my=(y0+y1)/2+ny*spacing*.42;
    d+=`M${R1(x0)} ${R1(y0)}Q${R1(mx+(b.r()-.5))} ${R1(my+(b.r()-.5))} ${R1(x1)} ${R1(y1)}`}}
  return d;
}
function tinyFlower(b,x,y,s,col){b.sh(flowerP(x,y,s,5,b.r()),col,{hatch:0,hl:0,lw:.5,dr:.3});b.dot(x,y,s*.3,'#FFC94D')}
function tuft(b,x,y,s){b.ln([[x-s,y],[x-s*1.3,y-s*1.3]],{w:1.1,col:'#7FA65E'});b.ln([[x,y],[x,y-s*1.8]],{w:1.1,col:'#7FA65E'});b.ln([[x+s,y],[x+s*1.4,y-s*1.2]],{w:1.1,col:'#7FA65E'})}

/* ===================== Nice City ===================== */
CFG.bed={W:2.6,amp:.6,step:4.2,drift:1.6,hatch:1,hg:3.2,hw:1,ew:1.6};
CFG.scene={W:2.5,amp:.6,step:4.6,drift:1.8,hatch:1,hg:3.4,hw:1,ew:1.7};
const FRONT0=b=>b.raw('<g class="pa-bed-front">'),FRONT1=b=>b.raw('</g>');
// the wearables' colours (dogs/pawart_dogs.js NC), and a few softer world tones beside them
const NC={pink:'#FF5FA2',pinkD:'#D63F80',pinkL:'#FFB3D1',teal:'#2EC4B6',tealD:'#16857C',tealL:'#9BE7DE',purple:'#8A5CC8',purpleD:'#5B3A92',purpleL:'#C9B3EA',
  orange:'#FF9A3C',orangeD:'#D9701E',yellow:'#FFD84A',coral:'#FF6B5A',fl:'#FF8DB5',flD:'#DD5F92',flL:'#FFC4DA',straw:'#F4D27A',strawD:'#C9A04E',
  leaf:'#3FA45A',leafD:'#22703A',trunk:'#9A6A44',beak:'#FFF1D6',tip:'#2E2832',
  sand:'#F7E4B5',sandD:'#E6CB92',wood:'#EBCDA4',woodD:'#C99A6A',plank:'#F0D7AE',wire:'#7E7480',palm:'#6FB86A',palmD:'#4E9450',bark:'#C9A07A',barkD:'#9E7452'};
const NEON={pink:['#FF5FA2','#FFE0EE'],teal:['#2EC4B6','#DDFFFA'],orange:['#FF9A3C','#FFF0D8'],yellow:['#FFD84A','#FFF8D8'],purple:['#A77BE0','#F1E6FF']};
const LITK='#FFE59A',LITC='#FFF7D6';// the warm bulb colours (the tint keeps them when lit)
const pathOf=(P,closed,k)=>cr(P,!!closed,k??1/6).d;
// a light tube along the polyline P: an ink line with the glass inside it. Unlit: pale glass with a white glint. Lit: the colour bright, a core of
// light and a soft halo, all in a glow group (the tint leaves it alone). o.w tube width, o.closed, o.where 'top' | 'under'
function tube(b,P,key,lit,o={}){const [col,core]=NEON[key]||NEON.pink,w=o.w||4,d=pathOf(P,o.closed,o.k),cap='stroke-linecap="round" stroke-linejoin="round" fill="none"',wh=o.where||'top';
  if(lit){b.raw(`<g class="pa-wb-glow"><path d="${d}" stroke="${col}" stroke-width="${R1(w*4.2)}" stroke-opacity=".16" ${cap}/><path d="${d}" stroke="${col}" stroke-width="${R1(w*2.3)}" stroke-opacity=".3" ${cap}/>`
    +`<path d="${d}" stroke="${INK}" stroke-width="${R1(w+2.2)}" stroke-opacity=".55" ${cap}/><path d="${d}" stroke="${col}" stroke-width="${R1(w)}" ${cap}/><path d="${d}" stroke="${core}" stroke-width="${R1(w*.38)}" ${cap}/></g>`,wh)}
  else b.raw(`<path d="${d}" stroke="${INK}" stroke-width="${R1(w+2.2)}" stroke-opacity=".8" ${cap}/><path d="${d}" stroke="${mix(col,'#FFFFFF',.6)}" stroke-width="${R1(w)}" ${cap}/><path d="${d}" stroke="#FFFFFF" stroke-width="${R1(w*.3)}" stroke-opacity=".75" ${cap}/>`,wh)}
// a round bulb on a short cap: pale glass by day, warm and glowing when lit (in a glow group)
function bulb(b,x,y,r,lit,where){const wh=where||'top';
  if(lit)b.raw(`<g class="pa-wb-glow"><circle cx="${R1(x)}" cy="${R1(y)}" r="${R1(r*3.2)}" fill="${LITK}" opacity=".22"/><circle cx="${R1(x)}" cy="${R1(y)}" r="${R1(r*1.8)}" fill="${LITC}" opacity=".35"/><circle cx="${R1(x)}" cy="${R1(y)}" r="${R1(r)}" fill="${LITK}" stroke="${INK}" stroke-width="1.1"/><circle cx="${R1(x-r*.3)}" cy="${R1(y-r*.3)}" r="${R1(r*.4)}" fill="${LITC}"/></g>`,wh);
  else b.raw(`<circle cx="${R1(x)}" cy="${R1(y)}" r="${R1(r)}" fill="#FFF6E2" stroke="${INK}" stroke-width="1.1"/><circle cx="${R1(x-r*.3)}" cy="${R1(y-r*.3)}" r="${R1(r*.35)}" fill="#FFFFFF"/>`,wh)}
// a string of bulbs along the points P (a sagging wire, the bulbs hanging under it)
function bulbString(b,P,n,lit,r){b.ln(P,{w:1.2,top:1});const c=cr(P,false),S=samp(c,3,true);for(let i=0;i<n;i++){const q=S[Math.round((i+.5)/n*(S.length-1))];bulb(b,q[0],q[1]+r*1.1,r,lit)}}
// a frond: a drooping, notched leaf from p0 at angle a (radians), length L, width w; the notches make it read as a palm frond
function frond(p0,a,L,w,droop){const n=9,top=[],bot=[];for(let i=0;i<=n;i++){const t=i/n,x=p0[0]+Math.cos(a)*L*t,y=p0[1]+Math.sin(a)*L*t+droop*t*t,
    ww=w*Math.sin(Math.PI*Math.min(1,t*1.15))*(i%2?1:.62),nx=-Math.sin(a),ny=Math.cos(a);top.push([x+nx*ww*.5,y+ny*ww*.5]);bot.push([x-nx*ww*.5,y-ny*ww*.5])}
  return top.concat(bot.reverse().slice(1,-1))}
// a crayon palm: a curved ringed trunk (one outline) and drooping fronds (each its own outline); s scales it
function palmTree(b,x,yb,h,lean,s,o={}){const top=[x+lean,yb-h],M=[x+lean*.15,yb-h*.55],tc=[[x,yb],[x+lean*.05,yb-h*.3],M,[x+lean*.55,yb-h*.82],top];
  const tw=tc.map((p,i)=>(11-i*1.4)*s);const T=ribbon(tc,tw);let rings='';const S=samp(cr(tc,false),9*s,true);
  for(let i=1;i<S.length-1;i++){const a=S[i-1],c=S[i+1],dx=c[0]-a[0],dy=c[1]-a[1],m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m,ww=(11-i/S.length*5.6)*s*.5;
    rings+=b.jl(S[i][0]-nx*ww,S[i][1]-ny*ww+1.5*s,S[i][0]+nx*ww,S[i][1]+ny*ww+1.5*s,.3)}
  b.sh(T,o.bark||NC.bark,{k:.1,hl:0,sh:NC.barkD,ho:.3,lw:o.lw||.9,base:'#E9CDA8',inner:b.st(rings,NC.barkD,1.1*s,.8)});
  [[-2.75,1],[-2.25,.95],[-1.75,1.05],[-1.2,1],[-.6,.95],[-.15,.85],[-3.15,.8]].forEach(([a,k],i)=>b.sh(frond(top,a+(o.tilt||0),56*s*k,16*s,22*s*(Math.abs(Math.cos(a))+.3)),i%2?(o.leaf2||NC.palmD):(o.leaf||NC.palm),{k:.12,hl:0,hatch:0,lw:o.lw||.8,base:'#B8E0A6'}));
  if(o.nuts!==false)[[-5,8],[4,10],[-1,13]].forEach(([dx,dy])=>b.sh(E(top[0]+dx*s,top[1]+dy*s,4.6*s,4.4*s,10),'#9A6A44',{k:.1,hatch:0,hl:0,lw:.7,base:'#C99A72'}));
  return top}
// a lawn flamingo (or a toy one): body, S neck, head, a pale beak with a dark tip, a folded wing; dir 1 faces right; pose 'up' | 'peck'
function flamingo(b,x,y,s,dir,o={}){const X=(px)=>x+px*s*dir,Y=(py)=>y+py*s,P=(pts)=>pts.map(([a,c])=>[X(a),Y(c)]),col=o.col||NC.fl,dk=o.dk||NC.flD,lt=o.lt||NC.flL,peck=o.pose==='peck';
  const neck=peck?[[12,-10],[26,-20],[34,-8],[34,8]]:[[12,-10],[22,-30],[10,-50],[16,-66]],hd=peck?[34,12]:[22,-70];
  b.sh(P([[-24,-2],[-16,-13],[0,-16],[13,-12],[21,-4],[19,7],[6,13],[-10,12],[-22,5],[-36,-10],[-30,-3]]),col,{k:.18,sh:dk,ho:.35,base:lt,lw:o.lw});
  b.sh(P([[-20,-3],[-8,-9],[8,-7],[10,2],[-4,7],[-18,4]]),lt,{k:.25,hatch:0,hl:0,lw:(o.lw||1)*.7,base:'#FFFFFF',inner:b.st(b.jl(X(-14),Y(0),X(-2),Y(-4),.3)+b.jl(X(-12),Y(4),X(2),Y(1),.3),dk,1,.7)});
  b.sh(ribbon(P(neck),[6.4*s,5.4*s,5*s,5.4*s]),col,{k:1/6,hatch:0,hl:0,lw:(o.lw||1)*.85,base:lt});
  b.sh(E(X(hd[0]),Y(hd[1]),6.6*s,6*s,14),col,{hatch:0,hl:0,lw:(o.lw||1)*.85,base:lt});
  const bk=peck?[[3,1],[7,6],[7,13],[3,14],[0,7]]:[[4,-4],[13,-1],[15,7],[11,9],[6,1]],tp=peck?[[7,9],[7,13],[3,14],[3,10]]:[[13,2],[15,7],[11,9],[10,4]];
  b.sh(P(bk.map(([a,c])=>[hd[0]+a,hd[1]+c])),NC.beak,{k:.1,hatch:0,hl:0,lw:(o.lw||1)*.7,base:'#FFFFFF'});
  b.sh(P(tp.map(([a,c])=>[hd[0]+a,hd[1]+c])),NC.tip,{k:.1,hatch:0,hl:0,lw:(o.lw||1)*.6,base:'#5A4E5E'});
  b.dot(X(hd[0]+(peck?2:1)),Y(hd[1]-(peck?0:2)),Math.max(.9,1.3*s),INK,'top');
  if(o.legs!==false){const lg=o.legCol||NC.wire;b.ln(P([[2,12],[2,o.leg||40]]),{w:Math.max(1.1,1.6*s),col:lg});b.ln(P([[-6,11],[-13,19],[-17,17]]),{w:Math.max(1.1,1.6*s),col:lg})}
  if(o.glint!==false)b.ex('glint',X(-6),Y(-9),3.4*s)}
// a sea wave stroke and a sand stipple
function sandDots(b,x0,y0,x1,y1,n,col,seed){const r=rng(seed);let d='';for(let i=0;i<n;i++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);d+=`M${R1(x)} ${R1(y)}l.6 .2`}return b.st(d,col||NC.sandD,1.8,.8)}
// the market's lighter nested drawing (world E fmLite, copied): coordinates on a grid q, short relative steps, the wobble kept
function lite(svg,q){const rd=v=>Math.round(v/q)*q,f=v=>{const r=Math.round(v/q)*q;return String(Math.abs(r)<1e-9?0:+r.toFixed(2))};
  const nums=a=>a.map(f).reduce((o,v,i)=>o+(i&&v[0]!=='-'?' ':'')+v,'');
  return svg.replace(/ d="([^"]+)"/g,(m,d)=>{if(/[^MLZQC\d\s.-]/.test(d))return m;
    const t=d.match(/[MLZQC]|-?\d*\.?\d+/g),merge=t.filter(c=>c==='Q').length>=10;let out='',cmd='',oc='',x=0,y=0,sx=0,sy=0,pend=null;
    const put=(c,v)=>{const n=nums(v);out+=(c!==oc||out.endsWith('z')?c:(n[0]==='-'?'':' '))+n;oc=c};
    const Q=(c1,c2,p1,p2)=>{const X=rd(p1),Y=rd(p2),cx=rd(c1),cy=rd(c2);put('q',[cx-x,cy-y,X-x,Y-y]);x=X;y=Y};
    const flush=()=>{if(pend){Q(...pend);pend=null}};
    for(let i=0;i<t.length;){const c=t[i];if(/[MLZQC]/.test(c)){cmd=c;i++;if(c==='Z'){flush();out+='z';oc='z';x=sx;y=sy}continue}
      if(cmd==='Q'){const n=t.slice(i,i+4).map(Number);i+=4;if(!merge){Q(...n);continue}
        if(pend){Q(pend[2],pend[3],n[2],n[3]);pend=null}else pend=n;continue}
      if(cmd==='C'){flush();const n=t.slice(i,i+6).map(Number);i+=6;const X=rd(n[4]),Y=rd(n[5]);put('c',[rd(n[0])-x,rd(n[1])-y,rd(n[2])-x,rd(n[3])-y,X-x,Y-y]);x=X;y=Y;continue}
      flush();const n=t.slice(i,i+2).map(Number);i+=2;const X=rd(n[0]),Y=rd(n[1]);
      if(cmd==='M'){out+='M'+nums([X,Y]);oc='M';x=sx=X;y=sy=Y;cmd='L';continue}
      if(X===x&&Y===y)continue;put('l',[X-x,Y-y]);x=X;y=Y}
    flush();return ' d="'+out+'"'}).replace(/ (x|y|cx|cy|r|rx|ry|width|height)="(-?\d+\.\d+)"/g,(m,a,v)=>' '+a+'="'+f(+v)+'"')}

// a fitted nested drawing (another of this file's drawings, or an older one), at x, y, w, h; made lighter (lite) for the scene
function nest(b,svg,x,y,w,h,where){if(!svg)return;const m=/viewBox="([^"]+)"/.exec(svg);if(!m)return;const inner=lite(svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,''),1);
  b.raw(`<svg x="${R1(x)}" y="${R1(y)}" width="${R1(w)}" height="${R1(h)}" viewBox="${m[1]}" overflow="visible">${inner}</svg>`,where)}
// a little blank board on two strings (the game writes the stall name on it), as the market's
function board(b,x,y,w,o={}){if(!o.noStr){b.ln([[x-w*.32,y-14],[x-w*.26,y]],{w:1.2});b.ln([[x+w*.32,y-14],[x+w*.26,y]],{w:1.2})}
  b.sh([[x-w/2,y],[x+w/2,y],[x+w/2-3,y+28],[x-w/2+3,y+28]],'#FFF6DC',{k:0,hatch:0,hl:0,lw:.9,base:'#FFF9EC'})}

const PROP={},VB={},HOUSE={},BED={},ITEM={},BOWL={};

/* ---------- 1. the six yard decorations ---------- */
// Neon Palm Sign (wall, 120x146): a palm in pink and teal light tubes on a navy board, hung from a nail on a wire; lit after dark. No letters.
PROP.ncpalmsign=function(b,o){const lit=!!(o&&o.lit);
  b.ln([[22,32],[60,9],[98,32]],{w:1.3,col:'#8A8290'});b.sh(E(60,8,3.6,3.6,10),'#B9B1BE',{k:.1,hatch:0,hl:0,lw:.7,base:'#E6E1EA'});
  b.sh(RR(10,28,100,108,14,3),'#2E3463',{k:.15,hatch:0,hl:0,lw:1.05,base:'#454C82',marks:[{pts:RR(16,34,88,96,10,3),fill:'#262B55',op:.6,k:.15}]});
  // lit: the pink glow sits on the board, inside its line (art review 6: it used to spill past the board onto the wall)
  if(lit)b.raw(`<g class="pa-wb-glow"><ellipse cx="60" cy="82" rx="41" ry="45" fill="#FF8DC0" opacity=".16"/></g>`);
  [[16,34],[104,34],[16,130],[104,130]].forEach(([x,y])=>b.dot(x,y,1.6,'#B9B1BE'));
  // the sea: two teal waves; the palm: a pink trunk, teal fronds, one yellow coconut (art review 7: two pink ones side by side read as eyes)
  tube(b,[[24,118],[34,112],[44,118],[54,112],[64,118],[74,112],[84,118],[94,112]],'teal',lit,{w:3.4});
  tube(b,[[50,108],[52,92],[56,76],[64,60]],'pink',lit,{w:4.2});
  [[[64,60],[50,52],[34,58],[28,68]],[[64,60],[54,44],[40,40]],[[64,60],[70,44],[84,40]],[[64,60],[80,52],[94,60],[98,70]],[[64,60],[74,62],[82,74]]].forEach(P=>tube(b,P,'teal',lit,{w:3.6}));
  tube(b,E(59,68,2.8,2.8,8),'yellow',lit,{w:2.6,closed:1});
};
VB.ncpalmsign='0 0 120 146';
// Plastic Flamingo Pair (140x180): two pink lawn flamingos on wire legs, each on one leg; one looks up, one pecks. Ground y 174
PROP.ncflamingos=function(b){const G=174;b.shadow(42,G,24,4);b.shadow(104,G-2,22,4);
  [[38,G-1],[106,G-3]].forEach(([x,y])=>{tuft(b,x-6,y+1,4);tuft(b,x+10,y,3.4)});
  flamingo(b,40,G-48,.92,1,{leg:51});flamingo(b,104,G-38,.92,-1,{leg:38});
};
VB.ncflamingos='0 0 140 180';
// Felt Palm Tree (120x220): a soft felt palm (stitched fronds, a felt trunk, felt coconuts) in a pink-and-white striped pot. Ground y 214
PROP.ncfeltpalm=function(b){const G=214;b.shadow(60,G,34,4.5);
  const top=[64,62],tc=[[58,170],[56,130],[58,96],top];const tw=[15,13.5,12,11];let st='';
  const S=samp(cr(tc,false),9,true);for(let i=1;i<S.length-1;i++)st+=b.jl(S[i][0]-6.5,S[i][1]+2,S[i][0]+6.5,S[i][1]-1,.3);
  b.sh(ribbon(tc,tw),'#D9A877',{k:.12,hl:0,sh:'#A97E5A',ho:.3,base:'#F1D5B2',inner:b.st(st,'#A97E5A',1.2,.75)+`<path d="M58 168 L56 130 L58 96 L63 64" fill="none" stroke="#FFF2DA" stroke-width="1.2" stroke-dasharray="3 3" opacity=".9"/>`});
  [[-2.7,1,'#7FC47A'],[-2.2,.95,'#5FAE62'],[-1.65,1.05,'#7FC47A'],[-1.1,1,'#5FAE62'],[-.5,.95,'#7FC47A'],[-.05,.85,'#5FAE62'],[-3.1,.8,'#5FAE62']].forEach(([a,k,c])=>{
    const L=46*k,P=[];for(let i=0;i<=8;i++){const t=i/8,x=top[0]+Math.cos(a)*L*t,y=top[1]+Math.sin(a)*L*t+20*(Math.abs(Math.cos(a))+.25)*t*t,ww=11*Math.sin(Math.PI*Math.min(1,t*1.12)),nx=-Math.sin(a),ny=Math.cos(a);P.push([x,y,nx*ww*.5,ny*ww*.5])}
    const out=P.map(q=>[q[0]+q[2],q[1]+q[3]]).concat(P.slice().reverse().map(q=>[q[0]-q[2],q[1]-q[3]]));
    b.sh(out,c,{k:.3,hl:0,hatch:0,lw:.85,base:'#CDEBC0',inner:`<path d="${pathOf(P.slice(1,7).map(q=>[q[0],q[1]]),false)}" fill="none" stroke="#E8F7DE" stroke-width="1.2" stroke-dasharray="2.6 2.4"/>`})});
  [[56,72],[68,73],[62,80]].forEach(([x,y])=>b.sh(E(x,y,5.4,5.2,12),'#A9774F',{k:.1,hatch:0,hl:0,lw:.75,base:'#D3A57E',inner:`<path d="M${x-3} ${y}h6" stroke="#E8C7A6" stroke-width="1" stroke-dasharray="1.6 1.6"/>`}));
  // the pot: pink and white stripes (marks inside its outline), a rim
  const pot=[[30,170],[90,170],[84,210],[36,210]],str=[];for(let k=0;k<4;k++){const x=34+k*16;str.push({pts:[[x,166],[x+8,166],[x+7,214],[x-1,214]],fill:NC.fl,k:0})}
  b.sh(pot,'#FFFFFF',{k:.08,hl:0,sh:'#E7C9D2',ho:.3,base:'#FFFFFF',marks:str});
  b.sh(RR(26,162,68,12,4),NC.teal,{k:.05,hatch:0,hl:0,lw:.9,base:NC.tealL});
};
VB.ncfeltpalm='0 0 120 220';
// Sunset Deckchair (180x150): a wooden deckchair with a sling in sunset stripes, under a small pink-and-teal parasol. Ground y 144
PROP.ncdeckchair=function(b){const G=144;b.shadow(92,G,70,5);
  // the parasol behind on the right: a pole, a scalloped canopy of six panels (each its own outline), a little finial
  b.sh([[143,G-2],[143,36],[148,36],[148,G-2]],'#F3E3CC',{k:0,hatch:0,hl:0,lw:.8,base:'#FFFFFF'});
  const cx=146,cy=34,R=32,n=6;for(let i=0;i<n;i++){const a0=Math.PI+i*Math.PI/n,a1=Math.PI+(i+1)*Math.PI/n;
    b.sh([[cx,cy-16],[cx+Math.cos(a0)*R,cy+Math.sin(a0)*R*.45+12],[cx+Math.cos((a0+a1)/2)*R*.96,cy+Math.sin((a0+a1)/2)*R*.45+17],[cx+Math.cos(a1)*R,cy+Math.sin(a1)*R*.45+12]],i%2?'#FFFFFF':(i%4?NC.teal:NC.fl),{k:.08,hatch:0,hl:0,lw:.8,base:i%2?'#FFFFFF':undefined})}
  b.sh(E(cx,cy-17,3,3,8),NC.yellow,{k:.1,hatch:0,hl:0,lw:.6});
  // the chair, seen from the front, leaning back: back legs, the sling in four sunset stripes (marks inside it, a seam between), the bars, front legs
  b.ln([[48,42],[40,G]],{w:3.4,col:NC.woodD});b.ln([[124,42],[132,G]],{w:3.4,col:NC.woodD});
  const sl=[[50,46],[86,44],[122,46],[118,80],[116,110],[86,116],[56,110],[54,80]],xs=[50,68,86,104,124],bands=[NC.yellow,NC.orange,NC.pink,NC.purple].map((c,i)=>({pts:[[xs[i]-2,30],[xs[i+1]+2,30],[xs[i+1]+2,130],[xs[i]-2,130]],fill:c,k:0}));
  b.sh(sl,'#FFFFFF',{k:.25,hl:0,sh:'#9A6A88',ho:.25,base:'#FFFFFF',marks:bands,inner:b.st([68,86,104].map(x=>b.jl(x,44,x+(x-86)*.04,116,.3)).join(''),INK,1,.5)});
  b.ln([[44,42],[128,42]],{w:4,col:NC.woodD});b.ln([[50,112],[122,112]],{w:3.6,col:NC.woodD});
  b.ln([[52,112],[60,G]],{w:3.4,col:NC.woodD});b.ln([[120,112],[112,G]],{w:3.4,col:NC.woodD});
  tuft(b,40,G,4)};
VB.ncdeckchair='0 0 180 150';
// Little Boombox (140x100): a chunky teal stereo, two big round speakers, a cassette window, three buttons, a carry handle. Plays nothing. Ground y 94
PROP.ncboombox=function(b){const G=94;b.shadow(70,G,58,4);
  b.ln([[30,30],[30,14],[110,14],[110,30]],{w:4.6,col:'#8A8290',k:.2});b.ln([[30,30],[30,14],[110,14],[110,30]],{w:2,col:'#E6E1EA',k:.2,top:1});
  [[48,24,10],[62,24,8],[92,24,9]].forEach(([x,y,w],i)=>b.sh(RR(x-w/2,y,w,7,2),[NC.pink,NC.yellow,NC.orange][i],{k:0,hatch:0,hl:0,lw:.7}));
  b.sh(RR(8,30,124,60,12,3),NC.teal,{k:.1,hl:0,sh:NC.tealD,ho:.35,base:NC.tealL,marks:[{pts:RR(8,30,124,12,6,2),fill:'#5FD8CB',op:.8,k:.1}]});
  [[36,64],[104,64]].forEach(([x,y])=>{b.sh(E(x,y,22,22,22),'#3B3550',{k:.05,hatch:0,hl:0,lw:.9,base:'#5A5270',marks:[{pts:E(x,y,13,13,18),fill:'#2A2540',k:0}]});
    b.sh(E(x,y,22,22,22),NC.pink,{nofill:1,lw:.6});b.sh(E(x,y,4.6,4.6,10),NC.pinkL,{k:.05,hatch:0,hl:0,lw:.6,base:'#FFFFFF'});b.raw(b.st(`M${x-13} ${y-9}q4 -6 10 -7`,'#FFFFFF',1.6,.55),'top')});
  b.sh(RR(60,48,20,30,3),'#FFF2DA',{k:0,hatch:0,hl:0,lw:.8,base:'#FFF9EC',marks:[{pts:RR(62,58,16,10,2),fill:'#7E6E86',k:0}]});
  [[66,63],[74,63]].forEach(([x,y])=>b.sh(E(x,y,2.6,2.6,8),'#FFFFFF',{k:0,hatch:0,hl:0,lw:.5,top:1}));
};
VB.ncboombox='0 0 140 100';
// Coconut Water Bowl (120x80): a low bowl painted like half a coconut (brown fibre outside, a white rim), full of plain fresh water. Ground y 74
PROP.nccocobowl=function(b){const G=74,cx=60,cy=40,rx=48,ry=13;b.shadow(60,G,52,4.5);
  const lip=[];for(let i=0;i<=14;i++){const a=i/14*Math.PI;lip.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}
  const shell=[...lip,[cx-rx*.92,cy+20],[cx-rx*.7,cy+30],[cx,cy+34],[cx+rx*.7,cy+30],[cx+rx*.92,cy+20]];let fib='';const r=rng(77);
  for(let i=0;i<26;i++){const x=cx-rx*.85+r()*rx*1.7,y=cy+ry*.6+r()*22;fib+=b.jl(x,y,x+3+r()*5,y+1.5+r()*3,.4)}
  b.sh(E(cx,cy,rx,ry,26),'#FFFDF6',{k:.1,hatch:0,hl:0,lw:.9,base:'#FFFFFF'});
  b.sh(E(cx,cy+1,rx-6,ry-3.4,24),'#9ED2F0',{k:.1,hatch:0,hl:0,lw:.7,base:'#CDEAF9',marks:[{pts:E(cx-14,cy-1,12,2.6,10),fill:'#FFFFFF',op:.75}],inner:b.st(b.jl(cx+4,cy+3,cx+22,cy+2,.3),'#6FB4DE',1.2,.6)});
  b.sh(shell,'#8E5E3C',{k:.12,hl:0,sh:'#5E3A22',ho:.4,base:'#B98258',inner:b.st(fib,'#5E3A22',1.1,.7)+b.st(lip.map(p=>[p[0],p[1]+3]).reduce((d,p,i)=>d+(i?'L':'M')+R1(p[0])+' '+R1(p[1]),''),'#FFFDF6',3,1)});
  paw(b,cx+24,cy+20,2.6,'#E9CDA8',{noline:1});b.ex('glint',cx-20,cy-2,4)};
VB.nccocobowl='0 0 120 80';

/* ---------- 2. the Sunset Bungalow (240x200): pink and teal on little stilts, a neon palm over the door; ground y 190, door centred at x 120 ---------- */
HOUSE['Sunset Bungalow']=function(b){
  b.shadow(120,191,104,7);b.guide([[16,190.5],[120,189.6],[226,190.6]],false);
  // the stilts under the porch
  [[38],[76],[164],[202]].forEach(([x])=>b.sh([[x-4,190],[x-4,150],[x+4,150],[x+4,190]],NC.wood,{k:0,hatch:0,hl:0,lw:.85,base:'#F7E6CC'}));
  // the walls: pink boards, teal corner trim
  let bd='';for(let y=84;y<146;y+=10)bd+=b.jl(32,y,208,y,.5);
  b.sh([[30,148],[30,74],[210,74],[210,148]],'#F7A8C2',{k:.03,hl:0,sh:'#D9789A',ho:.3,base:'#FDDCE7',inner:b.st(bd,'#D9789A',1.1,.55)});
  [[30,36],[204,210]].forEach(([a,c])=>b.sh([[a,148],[a,74],[c,74],[c,148]],NC.teal,{k:0,hatch:0,hl:0,lw:.8,base:NC.tealL}));
  b.raw(`<g class="pa-wb-glow"><circle cx="58" cy="114" r="24" fill="#FFF3C2" opacity=".5"/><circle cx="182" cy="114" r="24" fill="#FFF3C2" opacity=".5"/><circle cx="120" cy="56" r="30" fill="#FF8DC0" opacity=".22"/></g>`);
  // the porch deck across the front
  b.sh([[16,142],[224,142],[224,156],[16,156]],NC.wood,{k:0,hl:0,sh:NC.woodD,ho:.3,base:'#F7E6CC',inner:b.st(b.jl(18,149,222,149,.4),NC.woodD,1,.6)});
  // the roof: a low teal hip roof, a pink scalloped trim along the eaves
  b.sh([[8,78],[40,28],[200,28],[232,78]],'#4FC2B6',{k:.04,hl:0,sh:NC.tealD,ho:.35,base:'#B5E8E1',inner:b.st([0,1,2].map(k=>b.jl(22+k*8,70-k*14,218-k*8,70-k*14,.5)).join(''),'#E8FBF8',1.6,.85)});
  const sc=[];for(let i=0;i<=12;i++){const x=10+i*220/12;sc.push([x,i%2?88:80])}b.sh([[8,76],[232,76]].concat(sc.reverse()),NC.fl,{k:.25,hatch:0,hl:0,lw:.85,base:NC.flL});
  // two windows with teal shutters; at night the panes glow (the yard shows .pa-wb-glow on #houseG.night only)
  const win=(x,y,f,o)=>b.sh(RR(x-13,y-14,26,28,3),f,Object.assign({k:0,hatch:0,hl:0,lw:.85,inner:b.st(`M${x} ${y-14}V${y+14}M${x-13} ${y}H${x+13}`,INK,1.4,.8)},o));
  [[58,114],[182,114]].forEach(([x,y])=>{win(x,y,'#CFE9F5',{base:'#EAF6FB'});
    [[x-21,x-13],[x+13,x+21]].forEach(([a,c])=>b.sh([[a,y-14],[c,y-14],[c,y+14],[a,y+14]],NC.teal,{k:0,hatch:0,hl:0,lw:.75,base:NC.tealL,inner:b.st(`M${a+2} ${y-7}H${c-2}M${a+2} ${y}H${c-2}M${a+2} ${y+7}H${c-2}`,NC.tealD,1,.7)}))});
  b.raw('<g class="pa-wb-glow">');[[58,114],[182,114]].forEach(([x,y])=>win(x,y,'#FFC94A',{base:'#FFE27A',marks:[{pts:E(x-5,y-6,5,4,10),fill:'#FFF3C2',op:.9}]}));b.raw('</g>');
  // the door: a big arched opening (the dog's), a pink frame; sand in the doorway
  b.sh(arch(90,150,144,94),NC.fl,{k:.1,hatch:0,hl:0,lw:.95,base:NC.flL});b.sh(arch(97,143,144,101),'#5E463D',{k:.1,hatch:0,hl:0,lw:.8,base:'#6E544A'});
  b.sh(cloudP(122,145,22,4,5,.25,24),NC.sand,{k:.2,hatch:0,hl:0,lw:.6,base:'#FFF4D6'});
  // a little ramp from the porch down to the sand, with cleats
  b.sh([[98,155],[142,155],[152,190],[88,190]],NC.wood,{k:0,hl:0,sh:NC.woodD,ho:.3,lw:.85,base:'#F7E6CC',inner:b.st([162,170,178,186].map(y=>b.jl(98-(y-155)*.28,y,142+(y-155)*.28,y,.3)).join(''),NC.woodD,2.2,.8)});
  // the neon palm over the door, on a small navy plaque on the roof: pale tubes by day; the glow group lights them at night
  b.sh(RR(96,36,48,38,8,3),'#2E3463',{k:.12,hatch:0,hl:0,lw:.85,base:'#454C82'});
  const NP=[[[116,70],[117,60],[121,50]],[[121,50],[111,46],[102,50]],[[121,50],[116,42],[108,40]],[[121,50],[127,42],[136,41]],[[121,50],[131,48],[138,54]]];
  NP.forEach((P,i)=>tube(b,P,i?'teal':'pink',false,{w:2.6}));NP.forEach((P,i)=>tube(b,P,i?'teal':'pink',true,{w:2.6}));
  // a starfish on the sand
  b.sh(starP(214,184,7,3.2,5,-1.4),NC.coral,{k:.2,hatch:0,hl:0,lw:.7,base:'#FFC2B8'});
  b.ex('spark',226,22,4,'#FFE07A')};

/* ---------- 3. the beds (260x160, floor y 152, sleep area about (130, 95), the front lip in .pa-bed-front) ---------- */
// Surfboard Bed: a soft teal cushion on a cream surfboard with a sunset stripe down its length
BED['Surfboard Bed']=function(b){b.shadow(130,151,118,4);
  // the board's top: a round tail on the left, a pointed nose on the right, a sunset stripe down its length (marks inside its outline)
  const brd=[[12,112],[20,98],[50,90],[130,88],[200,92],[236,102],[252,112],[238,121],[200,128],[130,132],[50,130],[20,125]];
  const st=[[NC.pink,104],[NC.orange,109],[NC.yellow,114]].map(([c,y])=>({pts:[[0,y-1],[262,y-3],[262,y+2],[0,y+4]],fill:c,k:0}));
  b.sh(brd,'#FFF6E8',{k:.25,hl:0,sh:'#D9C4A8',ho:.3,base:'#FFFFFF',marks:st,inner:b.st(b.jl(20,111,248,110,.3),INK,.9,.35)});
  // the cushion: a fat teal pillow with a pale piping and a button tuft, on the middle of the board
  b.sh(cloudP(118,98,78,19,6,.08,40),NC.tealL,{k:.2,sh:NC.teal,ho:.4,base:'#E2FAF6',hlo:.5});
  b.sh(E(118,98,4.4,3,10),NC.teal,{k:.1,hatch:0,hl:0,lw:.6});b.raw(b.st(b.jl(94,98,108,97,.4)+b.jl(128,97,142,98,.4),NC.tealD,1.2,.6));
  FRONT0(b);
  // the front edge of the board (its thickness), a teal rail line
  const lip=[[14,120],[50,128],[130,130],[200,126],[240,118],[244,124],[204,136],[130,142],[50,140],[18,130]];
  b.sh(lip,'#FFF6E8',{k:.25,hatch:0,hl:0,lw:.9,base:'#FFFFFF',marks:[{pts:[[10,127],[130,136],[250,122],[250,127],[130,140],[10,132]],fill:NC.teal,k:.2}]});
  FRONT1(b);b.ex('spark',248,70,4,'#FFE07A')};
// Flamingo Float Bed: a pink flamingo pool float ring with a cushion in it instead of air; the neck and head rise at the back on the left
BED['Flamingo Float Bed']=function(b){b.shadow(130,151,116,4);
  // the neck and head behind the ring (back left), the tail at the back right
  b.sh([[206,78],[226,52],[234,70],[228,86]],NC.fl,{k:.25,hatch:0,hl:0,lw:.9,base:NC.flL});
  b.sh(ribbon([[52,86],[42,58],[56,34],[46,16]],[17,15,13,13]),NC.fl,{k:1/6,hatch:0,hl:0,lw:.95,base:NC.flL});
  b.sh(E(44,14,11,10,14),NC.fl,{hatch:0,hl:0,lw:.9,base:NC.flL});
  b.sh([[50,8],[66,12],[68,24],[62,26],[54,16]],NC.beak,{k:.1,hatch:0,hl:0,lw:.8,base:'#FFFFFF'});b.sh([[64,16],[68,24],[62,26],[61,20]],NC.tip,{k:.1,hatch:0,hl:0,lw:.6});
  b.dot(44,10,2,INK);b.raw(b.st('M37 15q3 3 6 1',INK,1.2,.8));
  // the ring (back half) and the cushion in the hole
  b.sh(E(130,104,116,42,30),NC.fl,{k:.15,sh:NC.flD,ho:.35,base:NC.flL});
  b.sh(E(130,100,72,22,26),'#FFF2DA',{k:.15,sh:'#E0C9A6',ho:.35,base:'#FFF9EC',inner:b.st(b.jl(100,100,116,99,.4)+b.jl(144,99,160,100,.4),'#D9BE96',1.2,.6)});
  FRONT0(b);
  const fr=[];for(let i=0;i<=16;i++){const a=i/16*Math.PI;fr.push([130+Math.cos(a)*116,104+Math.sin(a)*42])}
  for(let i=16;i>=0;i--){const a=i/16*Math.PI;fr.push([130+Math.cos(a)*74,108+Math.sin(a)*22])}
  b.sh(fr,NC.fl,{k:.12,sh:NC.flD,ho:.3,base:NC.flL,marks:[{pts:E(84,132,16,4,10,-.2),fill:'#FFFFFF',op:.55}],inner:b.st(b.jl(186,136,204,128,.4),NC.flD,1.2,.6)});
  FRONT1(b);b.ex('heart',236,30,4,'#F7B2C4')};

/* ---------- 4. the item cards (64) ---------- */
// the clothes, laid flat, in the wearables' colours
ITEM['Flamingo Suit']=function(b){// a fluffy pink suit laid flat: four short legs, a lumpy hem, a folded wing, the hood with a little flamingo head on its crown
  b.sh([[18,20],[8,30],[4,44],[10,48],[14,40],[16,54],[20,61],[26,58],[32,61],[38,58],[44,61],[48,54],[50,40],[54,48],[60,44],[56,30],[46,20]],NC.fl,{k:.22,sh:NC.flD,ho:.35,base:NC.flL});
  b.sh([[24,36],[38,34],[44,44],[36,52],[26,48]],NC.flL,{k:.35,hatch:0,hl:0,lw:.7,base:'#FFFFFF',inner:b.st(b.jl(28,41,36,46,.3)+b.jl(30,37,40,42,.3),NC.flD,1,.7)});
  b.sh(E(30,21,12,10,18),NC.fl,{k:.15,hatch:0,hl:0,lw:.85,base:NC.flL,marks:[{pts:E(30,23,7.4,5.6,14),fill:'#F6D0B6',k:.2}]});
  b.sh(ribbon([[35,13],[41,8],[38,3],[42,1]],[3.6,3.2,3,3]),NC.fl,{k:1/6,hatch:0,hl:0,lw:.7,base:NC.flL});
  b.sh(E(44,5,4.2,3.8,10),NC.fl,{hatch:0,hl:0,lw:.7});b.sh([[47,3],[53,5],[52,10],[49,8]],NC.beak,{k:.1,hatch:0,hl:0,lw:.55});b.sh([[51,6],[53,5],[52,10],[50.5,9]],NC.tip,{k:0,hatch:0,hl:0,lw:.4});
  b.dot(44,4,1,INK,'top');b.ex('spark',58,16,3,'#FFE07A')};
ITEM['Palm Tree Hat']=function(b){// a straw sun hat with a pink band, a little felt palm and two felt coconuts on top
  b.sh(E(32,48,28,9,22),NC.straw,{k:.1,hatch:0,hl:0,lw:.9,base:'#FBEBC0',inner:b.st([-20,-12,12,20].map(d=>b.jl(32+d,43,32+d*1.1,53,.3)).join(''),NC.strawD,1,.6)});
  b.sh([[16,48],[18,34],[24,28],[40,28],[46,34],[48,48]],NC.straw,{k:.2,hl:0,sh:NC.strawD,ho:.35,base:'#FBEBC0',marks:[{pts:[[14,40],[50,40],[50,46],[14,46]],fill:NC.pink,k:0}]});
  b.ln([[32,28],[31,20],[33,12]],{w:2.6,col:NC.trunk});
  [[-2.7,12],[-2.1,12],[-1.1,12],[-.4,12]].forEach(([a,L],i)=>b.sh(frond([33,12],a,L,6,5),i%2?NC.leafD:NC.leaf,{k:.15,hatch:0,hl:0,lw:.6,base:'#A9DDA0'}));
  [[30,15],[36,15]].forEach(([x,y])=>b.sh(E(x,y,2.4,2.4,8),NC.trunk,{k:0,hatch:0,hl:0,lw:.5}));b.ex('spark',56,14,3.2,'#FFE07A')};
ITEM['Neon Sweatband']=function(b){// a terry band seen as a ring: the pink half and the teal half, each its own outline, little terry ticks
  const ring=(y0,y1,a0,a1)=>{const P=[];for(let i=0;i<=12;i++){const a=a0+(a1-a0)*i/12;P.push([32+Math.cos(a)*24,y0+Math.sin(a)*12])}for(let i=12;i>=0;i--){const a=a0+(a1-a0)*i/12;P.push([32+Math.cos(a)*24,y1+Math.sin(a)*12])}return P};
  [[Math.PI,2*Math.PI,.25],[0,Math.PI,0]].forEach(([a0,a1,dk])=>{b.sh(ring(24,30,a0,a1),mix(NC.pink,INK,dk),{k:.12,hatch:0,hl:0,lw:.8,base:mix(NC.pinkL,INK,dk)});b.sh(ring(30,36,a0,a1),mix(NC.teal,INK,dk),{k:.12,hatch:0,hl:0,lw:.8,base:mix(NC.tealL,INK,dk)})});
  b.raw(b.st([-14,-5,5,14].map(d=>`M${32+d} ${R1(26.5+Math.sqrt(1-(d/24)**2)*12)}l1.2 2.4`).join(''),'#FFE0EE',1.1,.9)+b.st([-14,-5,5,14].map(d=>`M${32+d} ${R1(32.5+Math.sqrt(1-(d/24)**2)*12)}l1.2 2.4`).join(''),'#E9FFFC',1.1,.9),'top');b.ex('spark',56,12,3.2,'#FFE07A')};
ITEM['Beach Towel Poncho']=function(b){// a hooded beach towel in sunset stripes (each band a mark inside its outline), a little fringe
  const P=[[22,10],[42,10],[48,20],[56,28],[58,52],[6,52],[8,28],[16,20]],cols=[NC.yellow,NC.orange,NC.pink,NC.purple],m=cols.map((c,i)=>({pts:[[0,20+i*8.5],[64,20+i*8.5],[64,29+i*8.5],[0,29+i*8.5]],fill:c,k:0}));
  b.sh(P,NC.yellow,{k:.15,hl:0,hatch:0,base:'#FFF2B8',marks:m,inner:b.st([1,2,3].map(i=>b.jl(4,29+(i-1)*8.5,60,29+(i-1)*8.5,.3)).join(''),INK,1,.5)});
  b.sh(E(32,14,10,7,14),NC.pink,{k:.15,hatch:0,hl:0,lw:.8,base:NC.pinkL,marks:[{pts:E(32,16,6,4,10),fill:'#F6D0B6',k:.2}]});
  b.raw(b.st([10,16,22,28,34,40,46,52].map(x=>`M${x} 53v5`).join(''),NC.purpleD,1.4,.9));b.ex('spark',58,8,3.2,'#FFE07A')};
ITEM['Sunset Bandana']=function(b){// the Tokyo bandanas' triangle: orange at the top, a coral band, a pink tip (each its own shape), a half sun on the band
  b.raw(b.st('M6 14Q2 8 6 4M58 14Q62 8 58 4',NC.orangeD,2.6));
  b.sh([[6,14],[58,14],[32,58]],NC.orange,{k:.05,hatch:0,hl:0,lw:.9,base:'#FFD5AE'});
  b.sh([[17.5,32],[46.5,32],[39.8,42.5],[24.2,42.5]],NC.coral,{k:0,hatch:0,hl:0,lw:.7,base:'#FFC2B8'});
  b.sh([[24.2,42.5],[39.8,42.5],[32,56]],NC.pink,{k:0,hatch:0,hl:0,lw:.7,base:NC.pinkL});
  {const S=[];for(let i=0;i<=10;i++){const t=Math.PI*i/10;S.push([32+Math.cos(t)*10,31.6-Math.sin(t)*9])}b.sh(S,NC.yellow,{k:.12,hatch:0,hl:0,lw:.75,base:'#FFF2B8'})}// a big half sun setting on the coral band (art review 2)
  b.ex('spark',58,40,3.2,'#FFE07A')};
// the toys
ITEM['Squeaky Flamingo']=function(b){b.shadow(32,58,20,2.6);// a pink rubber flamingo with a bendy neck, sitting on its flat base
  b.sh([[12,40],[16,30],[30,27],[44,32],[50,42],[46,52],[30,56],[16,54],[8,46],[4,34]],NC.fl,{k:.25,sh:NC.flD,ho:.35,base:NC.flL});
  b.sh([[18,38],[30,34],[38,40],[30,48],[20,46]],NC.flL,{k:.3,hatch:0,hl:0,lw:.6,base:'#FFFFFF'});
  b.sh(ribbon([[42,32],[50,20],[42,12],[46,6]],[6,5.4,5,5]),NC.fl,{k:1/6,hatch:0,hl:0,lw:.75,base:NC.flL});
  b.sh(E(48,7,5,4.6,12),NC.fl,{hatch:0,hl:0,lw:.75,base:NC.flL});b.sh([[52,4],[59,7],[59,13],[55,13],[53,9]],NC.beak,{k:.1,hatch:0,hl:0,lw:.6});b.sh([[57,9],[59,13],[55,13],[55.5,10]],NC.tip,{k:0,hatch:0,hl:0,lw:.45});
  b.dot(48,5.6,1.1,INK,'top');b.raw(b.st('M8 18q-3 -4 0 -8M3 20q-4 -6 0 -12',NC.flD,1.3,.8));b.ex('glint',22,36,4)};
ITEM['Pineapple Plush']=function(b){b.shadow(32,59,18,2.6);// a round soft plush pineapple: quilted stitches, felt leaves, a little stitched face; nothing spiky
  [[-1.9,16,'#5FAE62'],[-1.57,19,'#7FC47A'],[-1.25,16,'#5FAE62'],[-2.2,12,'#7FC47A'],[-.95,12,'#7FC47A']].forEach(([a,L,c])=>{const x0=32,y0=22,P=[[x0-4,y0],[x0+Math.cos(a)*L*.5-Math.sin(a)*4,y0+Math.sin(a)*L*.5+Math.cos(a)*4],[x0+Math.cos(a)*L,y0+Math.sin(a)*L],[x0+Math.cos(a)*L*.5+Math.sin(a)*4,y0+Math.sin(a)*L*.5-Math.cos(a)*4],[x0+4,y0]];
    b.sh(P,c,{k:.3,hatch:0,hl:0,lw:.65,base:'#CDEBC0'})});
  let q='';for(let k=-3;k<=3;k++){q+=`M${14+k*9} 22L${44+k*9} 60M${50+k*9} 22L${20+k*9} 60`}
  b.sh(E(32,40,17,19,22),NC.yellow,{k:.1,hl:0,hatch:0,base:'#FFF0A8',inner:`<path d="${q}" fill="none" stroke="#D9A72E" stroke-width="1.1" stroke-dasharray="2.4 2" opacity=".85"/>`});
  b.dot(27,40,1.6,INK,'top');b.dot(37,40,1.6,INK,'top');b.raw(b.st('M29 45q3 2.4 6 0',INK,1.2),'top');b.dot(23,45,1.6,'#F7A1B5','top');b.dot(41,45,1.6,'#F7A1B5','top');
  b.ex('heart',55,14,3.4,'#F7B2C4')};
ITEM['Sunset Beach Ball']=function(b){// a light beach ball: curved sunset bands round a white cap (each band a mark inside the ball's outline, a seam between)
  const cx=32,cy=33,R=22,band=(t0,t1)=>{const P=[];for(let i=0;i<=16;i++){const a=Math.PI*(i/16);P.push([cx+Math.cos(a)*R*1.3,cy-R+t0*2*R+Math.sin(a)*6])}for(let i=16;i>=0;i--){const a=Math.PI*(i/16);P.push([cx+Math.cos(a)*R*1.3,cy-R+t1*2*R+Math.sin(a)*6])}return P};
  const cols=[NC.yellow,NC.orange,NC.pink,NC.purple],m=cols.map((c,i)=>({pts:band(.1+i*.22,.32+i*.22),fill:c,k:.1}));
  let sm='';[.32,.54,.76].forEach(t=>{for(let i=0;i<=16;i++){const a=Math.PI*(i/16),x=cx+Math.cos(a)*R*1.3,y=cy-R+t*2*R+Math.sin(a)*6;sm+=(i?'L':'M')+R1(x)+' '+R1(y)}});
  b.sh(E(cx,cy,R,R,26),'#FFFFFF',{k:.1,hl:0,hatch:0,base:'#FFFFFF',marks:m.concat([{pts:E(cx,cy-R+3,9,4,12),fill:'#FFFFFF',k:.1}]),inner:b.st(sm,INK,1,.45)});
  b.ex('glint',22,22,6);b.ex('spark',57,10,3.4,'#FFE07A')};
// the treats: paw-shaped frozen bites of mango and plain yoghurt (no sticks), palm-shaped oat and banana biscuits
function mangoPaw(b,x,y,s,a,o={}){const P=rot([[x-s*1.05,y+s*.55],[x-s*.8,y-s*.2],[x,y-s*.55],[x+s*.8,y-s*.2],[x+s*1.05,y+s*.55],[x,y+s*.85]],a||0,x,y);
  b.sh(P,'#FFB347',{k:.3,hatch:0,hl:0,lw:o.lw||.75,base:'#FFE0A6',marks:[{pts:rot(E(x,y+s*.05,s*.55,s*.32,10),a||0,x,y),fill:'#FFF6E2',op:.95}],top:o.top});
  [[-1.2,-1.05],[-.42,-1.6],[.42,-1.6],[1.2,-1.05]].forEach(([dx,dy])=>{const p=rot([[x+dx*s,y+dy*s]],a||0,x,y)[0];b.sh(E(p[0],p[1],s*.36,s*.42,10,(a||0)+dx*.25),'#FFB347',{k:.1,hatch:0,hl:0,lw:(o.lw||.75)*.85,base:'#FFE0A6',top:o.top})})}
function palmBiscuit(b,x,y,s,a,o={}){const P=rot([[x-s*.3,y+s*1.6],[x-s*.22,y+s*.2],[x-s*.8,y+s*.15],[x-s*1.55,y+s*.6],[x-s*1.4,y-s*.15],[x-s*.7,y-s*.5],[x-s*1.25,y-s*1.0],[x-s*.45,y-s*1.15],[x,y-s*.7],[x+s*.45,y-s*1.15],[x+s*1.25,y-s*1.0],[x+s*.7,y-s*.5],[x+s*1.4,y-s*.15],[x+s*1.55,y+s*.6],[x+s*.8,y+s*.15],[x+s*.22,y+s*.2],[x+s*.3,y+s*1.6]],a||0,x,y);
  b.sh(P,'#E2B26E',{k:.32,hatch:0,hl:0,lw:o.lw||.75,base:'#F6D9A6',top:o.top,inner:b.st(`M${R1(x-s*.5)} ${R1(y+s*.6)}l.4 .2M${R1(x+s*.2)} ${R1(y+s*.9)}l.4 .2M${R1(x-s*.6)} ${R1(y-s*.3)}l.4 .2M${R1(x+s*.6)} ${R1(y-s*.4)}l.4 .2`,'#B07A48',1.4,.8)})}
ITEM['Frozen Mango Pops']=function(b){b.sh(E(32,50,27,8,20),'#E7F4FA',{k:.1,hatch:0,hl:0,lw:.8,base:'#FFFFFF'});
  mangoPaw(b,18,44,8.4,-.2);mangoPaw(b,46,44,8.4,.25);mangoPaw(b,32,25,9,0);
  [[8,16],[56,14]].forEach(([x,y])=>b.ex('spark',x,y,3.4,'#DDF3FF'))};
ITEM['Banana Palm Biscuits']=function(b){b.sh(E(32,50,27,8,20),'#FFF2DA',{k:.1,hatch:0,hl:0,lw:.8,base:'#FFFFFF'});palmBiscuit(b,17,40,9,-.25);palmBiscuit(b,47,40,9,.25);palmBiscuit(b,32,25,10,0);b.ex('heart',56,10,3,'#F7B2C4')};
// the decorations, the beds and the house: their own drawings fitted into the 64 box (crop [x, y, w, h] of the art)
function fitCard(b,svg,crop,mw){const [x,y,w,h]=crop,k=Math.min((mw||60)/w,54/h),W=w*k,H=h*k,t=svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
  b.raw(`<svg x="${R1(32-W/2)}" y="${R1(34-H/2)}" width="${R1(W)}" height="${R1(H)}" viewBox="${crop.join(' ')}" overflow="hidden">${t}</svg>`)}
const CROP={'Neon Palm Sign':['ncpalmsign',[4,2,112,138]],'Plastic Flamingo Pair':['ncflamingos',[4,4,132,174]],'Felt Palm Tree':['ncfeltpalm',[6,10,108,208]],
  'Sunset Deckchair':['ncdeckchair',[14,10,166,138]],'Little Boombox':['ncboombox',[4,6,132,92]],'Coconut Water Bowl':['nccocobowl',[4,18,112,60]],
  'Sunset Bungalow':['house',[4,16,232,180]],'Surfboard Bed':['bed',[4,70,254,82]],'Flamingo Float Bed':['bed',[8,0,244,152]]};

/* ---------- 5. the treat bowls: the game's own bowl (the older lookup), the food in it, the bowl's front wall again on top ---------- */
const BOWL_NC=['Frozen Mango Pops','Banana Palm Biscuits'];
BOWL['Frozen Mango Pops']=function(b){[[36,52,9,-.3],[84,53,9,.35],[60,40,9.4,.05],[60,58,9.4,.1]].forEach(([x,y,s,a])=>mangoPaw(b,x,y,s,a));
  b.ex('spark',26,30,3.6,'#DDF3FF');b.ex('spark',96,34,3,'#DDF3FF')};
BOWL['Banana Palm Biscuits']=function(b){[[38,50,10,-.4],[82,50,10,.4],[60,40,11,0],[60,58,10,.1]].forEach(([x,y,s,a])=>palmBiscuit(b,x,y,s,a))};

/* ---------- 6. the map building (260x230; ground y 170, centred x 130, as the market tent's frame) ---------- */
function mapStall(b,o){const lit=!!o.lit,locked=!!o.locked,G=170;
  b.sh(cloudP(130,G+2,118,14,7,.1,40),NC.sand,{k:.2,hatch:0,hl:0,lw:.7,base:'#FFF4D6',inner:sandDots(b,20,G-8,240,G+12,26,NC.sandD,11)});
  palmTree(b,222,G-2,128,-16,.82,{lw:.85});
  // the boardwalk deck on its posts
  [[40],[96],[164],[220]].forEach(([x])=>b.sh([[x-4,G+4],[x-4,G-14],[x+4,G-14],[x+4,G+4]],NC.woodD,{k:0,hatch:0,hl:0,lw:.8,base:NC.wood}));
  b.sh([[18,G-26],[242,G-26],[244,G-10],[16,G-10]],NC.plank,{k:0,hl:0,sh:NC.woodD,ho:.3,base:'#FBEBD2',inner:b.st([60,104,148,192].map(x=>b.jl(x,G-25,x+1,G-11,.3)).join(''),NC.woodD,1.1,.7)});
  // the stall: posts, a counter, a pink-and-white striped awning with a teal roof band, the neon palm standing on top
  [[52],[178]].forEach(([x])=>b.sh([[x-5,G-26],[x-5,G-104],[x+5,G-104],[x+5,G-26]],'#FFF6EA',{k:0,hatch:0,hl:0,lw:.85,base:'#FFFFFF'}));
  b.sh([[44,G-62],[186,G-62],[182,G-26],[48,G-26]],NC.wood,{k:0,sh:NC.woodD,hl:0,ho:.3,base:'#F7E6CC',marks:[{pts:[[40,G-62],[190,G-62],[190,G-52],[40,G-52]],fill:NC.teal,k:0}]});
  [[64,G-78,NC.yellow],[88,G-74,NC.fl],[112,G-78,NC.orange],[140,G-76,NC.teal],[164,G-78,NC.purpleL]].forEach(([x,y,c],i)=>i%2?b.sh(E(x,y+8,9,8,12),c,{k:.1,hatch:0,hl:0,lw:.75}):b.sh(RR(x-9,y,18,16,3),c,{k:0,hatch:0,hl:0,lw:.75}));
  const n=6,x0=36,w=158,sw=w/n,top=G-106;for(let k=0;k<n;k++){const a=x0+k*sw;b.sh([[a,top],[a+sw,top],[a+sw,top+20],[a+sw/2,top+28],[a,top+20]],k%2?'#FFFFFF':NC.fl,{k:.05,hatch:k%2?0:1,hl:0,sh:NC.flD,lw:.85,base:k%2?'#FFFFFF':undefined})}
  b.sh([[30,top-12],[200,top-12],[200,top+2],[30,top+2]],NC.teal,{k:0,hatch:0,hl:0,lw:.9,base:NC.tealL});
  bulbString(b,[[40,top+22],[115,top+30],[190,top+22]],6,lit,3.2);
  // the neon palm on the roof: a little navy frame, the tubes
  b.sh(RR(84,top-58,62,46,8,3),'#2E3463',{k:.12,hatch:0,hl:0,lw:.9,base:'#454C82'});
  tube(b,[[110,top-18],[112,top-30],[118,top-40]],'pink',lit,{w:3.2});
  [[[118,top-40],[106,top-44],[96,top-40]],[[118,top-40],[114,top-52],[106,top-54]],[[118,top-40],[126,top-52],[134,top-52]],[[118,top-40],[130,top-42],[138,top-34]]].forEach(P=>tube(b,P,'teal',lit,{w:2.8}));
  // a lawn flamingo on the sand in front
  flamingo(b,26,G-22,.62,1,{leg:26,glint:false});
  if(lit)b.raw(`<g class="pa-wb-glow"><ellipse cx="116" cy="${G-60}" rx="96" ry="70" fill="#FF8DC0" opacity=".1"/></g>`,'under');
  // locked: the veil covers the whole stall, its neon sign, the palm top and the flamingo too (art review 10, phone N5)
  if(locked){const q=RR(2,2,256,204,20,3);b.raw(`<g opacity=".62"><path d="${qd(q)}" fill="#EFE9E0"/></g>`,'top');
    let hd='';for(let x=-80;x<300;x+=7)hd+=`M${x} 210L${x+80} 60`;const cl=IDT+'lk';b.D.push(`<clipPath id="${cl}"><path d="${qd(q)}"/></clipPath>`);b.raw(`<path d="${hd}" clip-path="url(#${cl})" stroke="${GRAPH}" stroke-width="1.4" stroke-opacity=".55" fill="none"/>`,'top')}}

/* ---------- 7. the place: the Nice City Boardwalk (1000x600, the market's frame) ---------- */
const HZ=290,BWY=404;
const NC_STALLS=[['decor',40,216,250,244],['clothes',375,216,250,244],['toys',710,216,250,244],['homes',292,418,90,152],['treats',626,418,84,152]];
const NC_BOARDS={decor:[165,386,96],clothes:[500,386,96],toys:[835,386,96],homes:[335,428,70],treats:[667,428,70]};
const NC_SIGN=[455,213];
// The game shows the scene from about y 146 down (the HUD lies over the top), so the sky that counts is the strip over the roofs (146-178) and the
// two gaps between the stalls: the horizon is low (HZ), the sun, the moon and the far city sit in the right-hand gap and the gaps' edges
const SKY={dawn:[['#CFCBEF',0],['#F4CADA',176],['#FCDDC6',226],['#FFF0CF',266]],day:[['#B9DDF3',0],['#CDE8F7',196],['#E1F2FA',252]],
  dusk:[['#7A5AAE',0],['#B865A6',150],['#EC7A92',198],['#FF9C6E',238],['#FFC475',270]],night:[['#27305F',0],['#313C72',196],['#3E4C86',252]]};
const SX=668;// the sun's (and the moon's) x: the gap between the clothes and the toys stalls
function skyNC(b,ph){const B=SKY[ph]||SKY.day,n=B.length,edge=(y,i)=>{const P=[];for(let x=-10;x<=1010;x+=40)P.push([x,y+Math.sin(x*.011+i*1.7)*4.5]);return P};
  for(let i=0;i<n;i++){const top=i?edge(B[i][1],i):[[-10,-10],[1010,-10]],bot=i===n-1?[[1010,HZ+10],[-10,HZ+10]]:edge(B[i+1][1],i+1).reverse();
    b.sh(top.concat(bot),B[i][0],{k:.2,hatch:0,hl:0,lw:.45,base:B[i][0],lo:.55,under:1})}}
function cloudNC(b,x,y,s,col){b.sh(cloudP(x,y,46*s,15*s,7,.2,40),col||'#FFFFFF',{k:.2,hatch:0,hl:0,lw:.6,base:'#FFFFFF',under:1})}
// the far city: a low row of pastel blocks on the far shore, little windows (warm and kept bright when lit), no signs or letters; open where the sun sets
function skyline(b,lit){const r=rng(2034),cols=['#F9C9D6','#FBD9B8','#CDEDE3','#DCCFF2','#FCEBB2','#CFE3F4','#F7B9C8'];let glow='';
  [[-6,622],[714,1006]].forEach(([a,c])=>{let x=a;while(x<c-14){const w=Math.min(c-x,24+Math.floor(r()*34)),h=20+Math.floor(r()*44),col=cols[Math.floor(r()*cols.length)],step=r()<.35;
    const P=step?[[x,HZ+2],[x,HZ-h*.7],[x+w*.2,HZ-h*.7],[x+w*.2,HZ-h],[x+w*.8,HZ-h],[x+w*.8,HZ-h*.7],[x+w,HZ-h*.7],[x+w,HZ+2]]:[[x,HZ+2],[x,HZ-h],[x+w,HZ-h],[x+w,HZ+2]];
    const win=[];for(let yy=HZ-h+(step?h*.3:0)+6;yy<HZ-5;yy+=9)for(let xx=x+5;xx<x+w-6;xx+=8){if(r()<.62){win.push({pts:[[xx,yy],[xx+3.4,yy],[xx+3.4,yy+4],[xx,yy+4]],fill:'#9FB4CF',op:.75,k:0});if(r()<.7)glow+=`<rect x="${R1(xx)}" y="${R1(yy)}" width="3.4" height="4" fill="${LITK}"/>`}}
    b.sh(P,col,{k:0,hatch:0,hl:0,lw:.5,lo:.75,base:col,marks:win,under:1});x+=w+(r()<.3?4:0)}});
  if(lit&&glow)b.raw(`<g class="pa-wb-glow">${glow}</g>`,'under')}
// the stars and the moon (night), kept bright: where the game shows the sky
function stars(b){const r=rng(88);let s='';for(let i=0;i<30;i++){const x=10+r()*980,y=148+r()*(HZ-170),k=1.4+r()*2;if(Math.abs(x-SX)<34&&y<236)continue;
  s+=`<path d="M${R1(x)} ${R1(y-k*1.6)}Q${R1(x+k*.3)} ${R1(y-k*.3)} ${R1(x+k*1.6)} ${R1(y)}Q${R1(x+k*.3)} ${R1(y+k*.3)} ${R1(x)} ${R1(y+k*1.6)}Q${R1(x-k*.3)} ${R1(y+k*.3)} ${R1(x-k*1.6)} ${R1(y)}Q${R1(x-k*.3)} ${R1(y-k*.3)} ${R1(x)} ${R1(y-k*1.6)}Z" fill="#FFF4C2"/>`}
  b.raw(`<g class="pa-wb-glow">${s}<circle cx="${SX}" cy="212" r="30" fill="#FFF3C2" opacity=".18"/><path d="M${SX} 192a20 20 0 1 0 12 36a16 16 0 1 1 -12 -36Z" fill="#FFF4C2" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/></g>`,'under')}
const SHORE=HZ+44;
function seaNC(b,ph){const col={dawn:'#9ED8DC',day:'#7FD3D0',dusk:'#8FB9D6',night:'#5E93B4'}[ph]||'#7FD3D0';
  const shore=[];for(let x=1010;x>=-10;x-=40)shore.push([x,SHORE+2+Math.sin(x*.02)*4]);
  let wv='';const r=rng(31);for(let i=0;i<34;i++){const x=r()*1000,y=HZ+7+r()*(SHORE-HZ-12);wv+=b.jl(x,y,x+14+r()*12,y-1,.4)}
  b.sh([[-10,HZ],[1010,HZ]].concat(shore),col,{k:.15,hatch:0,hl:0,lw:.55,base:mix(col,'#FFFFFF',.35),inner:b.st(wv,'#FFFFFF',1.6,.7),under:1});
  if(ph==='dusk'||ph==='night'){const c=ph==='dusk'?'#FFC475':'#FFF4C2';b.raw(`<g class="pa-wb-glow">${[0,1,2,3].map(i=>`<path d="M${SX-30+i*5} ${HZ+8+i*9}h${60-i*10}" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${R1((ph==='dusk'?.85:.5)-i*.12)}"/>`).join('')}</g>`,'under')}}
// the sun in the right-hand gap: day high, dawn just up over the sea, dusk half in the sea (the sky's light: kept bright)
function sunNC(b,ph){if(ph==='night')return;
  if(ph==='day'){b.sh(E(SX,206,18,18,20),'#FFE59A',{k:.1,hatch:0,hl:0,lw:.8,base:'#FFF4C2',under:1});let rays='';for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.3;rays+=b.jl(SX+Math.cos(a)*23,206+Math.sin(a)*23,SX+Math.cos(a)*30,206+Math.sin(a)*30,.4)}b.raw(b.st(rays,'#F3C95E',1.6,.85),'under');return}
  const dusk=ph==='dusk',R=dusk?32:22,cy=dusk?HZ:HZ-16,P=[];
  for(let i=0;i<=20;i++){const a=Math.PI+i/20*Math.PI;P.push([SX+Math.cos(a)*R,cy+Math.sin(a)*R])}if(!dusk){for(let i=1;i<20;i++){const a=i/20*Math.PI;P.push([SX+Math.cos(a)*R,Math.min(HZ+1,cy+Math.sin(a)*R)])}}
  b.raw(`<g class="pa-wb-glow"><circle cx="${SX}" cy="${cy}" r="${R*1.9}" fill="${dusk?'#FFC475':'#FFF0CF'}" opacity=".35"/><path d="${qd(P)}" fill="${dusk?'#FFB347':'#FFE29A'}"/><path d="${qd(P)}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-opacity=".7"/></g>`,'under')}
// sand behind the boardwalk: a wet strip by the sea, a foam line, stipple, a starfish in the left gap
function sandNC(b){const shore=[];for(let x=-10;x<=1010;x+=40)shore.push([x,SHORE+Math.sin(x*.02)*4]);
  b.sh(shore.concat([[1010,BWY+8],[-10,BWY+8]]),NC.sand,{k:.15,hatch:0,hl:0,lw:.6,base:'#FFF4D6',inner:sandDots(b,0,SHORE+14,1000,BWY,120,NC.sandD,5),under:1});
  const wet=[];for(let x=-10;x<=1010;x+=40)wet.push([x,SHORE+12+Math.sin(x*.02+.6)*3]);b.sh(shore.concat(wet.reverse()),'#EBD3A0',{k:.15,hatch:0,hl:0,lw:.5,base:'#F3E1BA',under:1});
  const fm=[];for(let x=-10;x<=1010;x+=20)fm.push([x,SHORE+3+Math.sin(x*.02)*4+(x%40?2:0)]);b.ln(fm,{w:2.2,col:'#FFFFFF',under:1});
  b.sh(starP(306,392,8,3.6,5,-1.2),NC.coral,{k:.2,hatch:0,hl:0,lw:.7,base:'#FFC2B8',under:1})}
// the boardwalk: wide pale planks across, joints staggered, a kerb board at the back
function boardwalk(b){b.sh([[-10,BWY],[1010,BWY],[1010,610],[-10,610]],NC.plank,{k:0,hatch:0,hl:0,lw:.7,base:'#FBEBD2',under:1,
    inner:b.st([428,456,488,524,564].map((y,i)=>b.jl(-10,y,1010,y+(i%2?1:-1),.5)).join('')+[[BWY,428],[428,456],[456,488],[488,524],[524,564],[564,600]].map(([y0,y1],j)=>{let d='';for(let x=(j%2)*70+30;x<1000;x+=140+j*6)d+=b.jl(x,y0+2,x+1,y1-2,.3);return d}).join(''),NC.woodD,1.2,.6)});
  b.sh([[-10,BWY-6],[1010,BWY-6],[1010,BWY+6],[-10,BWY+6]],NC.wood,{k:0,hatch:0,hl:0,lw:.6,base:'#F7E6CC',under:1})}
// a low rope rail at the back of the boardwalk, in the gaps between the stalls
function rail(b,x0,x1){const ps=[];for(let x=x0;x<=x1;x+=Math.max(30,(x1-x0)/2))ps.push(x);ps.forEach(x=>b.sh([[x-3,BWY+2],[x-3,BWY-40],[x+3,BWY-40],[x+3,BWY+2]],NC.wood,{k:0,hatch:0,hl:0,lw:.7,base:'#F7E6CC'}));
  for(let i=0;i<ps.length-1;i++)b.ln([[ps[i],BWY-36],[(ps[i]+ps[i+1])/2,BWY-28],[ps[i+1],BWY-36]],{w:1.8,col:'#C9A07A'})}
// a stall (the market's frame: x0, w; the decor roof sits low, clear of the place chip): posts, a striped scalloped awning, a roof band, a counter
const LOW0=34;
function stallNC(b,x0,w,i,a,lit){const y0=262,top=y0-70+(i===0?LOW0:0);
  [[x0+14],[x0+w-14]].forEach(([x])=>b.sh([[x-6,y0+150],[x-6,top+40],[x+6,top+40],[x+6,y0+150]],'#FFF6EA',{k:0,hl:0,hatch:0,lw:.9,base:'#FFFFFF'}));
  const n=6,sw=w/n,dk=a===NC.teal?NC.tealD:NC.flD;for(let k=0;k<n;k++){const ax=x0+k*sw;b.sh([[ax,top],[ax+sw,top],[ax+sw,top+44],[ax+sw/2,top+58],[ax,top+44]],k%2?'#FFFFFF':a,{k:.05,hatch:k%2?0:1,hl:0,sh:dk,lw:.9,base:k%2?'#FFFFFF':undefined})}
  b.sh([[x0-8,top-14],[x0+w+8,top-14],[x0+w+8,top+4],[x0-8,top+4]],a===NC.teal?NC.fl:NC.teal,{k:0,hatch:0,hl:0,base:a===NC.teal?NC.flL:NC.tealL});
  b.sh([[x0,y0+90],[x0+w,y0+90],[x0+w-6,y0+160],[x0+6,y0+160]],NC.wood,{k:0,sh:NC.woodD,hl:0,base:'#F7E6CC',marks:[{pts:[[x0,y0+90],[x0+w,y0+90],[x0+w,y0+106],[x0,y0+106]],fill:a===NC.teal?NC.fl:NC.teal,k:0}]});
  return {top,y0,cy:y0+90}}
// the dressing: the real drawings, small, on the counters, under the awnings and beside the stalls
function dressNC(b,lit){
  // decor: the neon palm sign and the boombox on the counter, the coconut bowl at its end, the felt palm beside the stall, a bulb string
  let S=stallNC(b,40,250,0,NC.fl,lit);
  nest(b,propSvg('ncpalmsign',{lit}),58,S.cy-86,71,86);nest(b,propSvg('ncboombox'),134,S.cy-52,73,52);nest(b,propSvg('nccocobowl'),208,S.cy-40,60,40);
  bulbString(b,[[44,S.top+48],[165,S.top+66],[286,S.top+48]],8,lit,3.6);
  nest(b,propSvg('ncfeltpalm'),-22,291,78,143,'top');
  board(b,165,386,96);
  // clothes: a rail under the awning with three costumes on hangers, the hat and the sweatband on the counter
  S=stallNC(b,375,250,1,NC.teal,lit);
  b.ln([[389,S.top+74],[611,S.top+74]],{w:2.4,col:'#A97E5A'});
  ['Flamingo Suit','Beach Towel Poncho','Sunset Bandana'].forEach((nm,k)=>{const x=452+k*48;hanger(b,x,S.top+68);nest(b,item(nm),x-24,S.top+82,48,48)});
  nest(b,item('Palm Tree Hat'),384,S.cy-42,44,44);nest(b,item('Neon Sweatband'),576,S.cy-36,38,38);
  bulbString(b,[[379,S.top+48],[500,S.top+66],[621,S.top+48]],8,lit,3.6);
  board(b,500,386,96);
  // toys: sunset bunting under the awning, two baskets with the three toys, the neon flamingo on the roof
  S=stallNC(b,710,250,2,NC.fl,lit);
  const bn=[[728,S.top+60],[835,S.top+80],[942,S.top+60]];b.ln(bn,{w:1.4});const bc=samp(cr(bn,false),3,true),pc=[NC.yellow,NC.orange,NC.pink,NC.purple,NC.teal];
  for(let k=1;k<10;k++){const q=bc[Math.round(k/10*(bc.length-1))];b.sh([[q[0]-9,q[1]],[q[0]+9,q[1]],[q[0],q[1]+18]],pc[k%5],{k:0,hatch:0,hl:0,lw:.7})}
  basket(b,732,S.cy-26,92,26);basket(b,846,S.cy-26,92,26);
  [['Squeaky Flamingo',730,-46],['Sunset Beach Ball',778,-42],['Pineapple Plush',846,-46],['Sunset Beach Ball',892,-38]].forEach(([nm,x,dy])=>nest(b,item(nm),x,S.cy+dy,46,46));
  bulbString(b,[[714,S.top+48],[835,S.top+66],[956,S.top+48]],8,lit,3.6);
  board(b,835,386,96);
  // the homes stand: two poles, the Surfboard Bed on a low table, a neon half sun on top of its board
  [[302],[368]].forEach(([x])=>b.sh([[x-3,522],[x-3,424],[x+3,424],[x+3,522]],NC.woodD,{k:0,hatch:0,hl:0,lw:.75,base:NC.wood}));
  b.sh([[296,520],[374,520],[372,560],[298,560]],NC.wood,{k:0,sh:NC.woodD,hl:0,lw:.9,base:'#F7E6CC',marks:[{pts:[[290,520],[380,520],[380,528],[290,528]],fill:NC.teal,k:0}]});
  nest(b,bedSvg('Surfboard Bed'),290,470,92,57);
  board(b,335,428,70,{noStr:1});
  tube(b,(()=>{const P=[];for(let i=0;i<=10;i++){const a=Math.PI+i/10*Math.PI;P.push([335+Math.cos(a)*16,424+Math.sin(a)*14])}return P})(),'orange',lit,{w:3});
  [[312,416,306,410],[335,404,335,396],[358,416,364,410]].forEach(([x0,y0,x1,y1])=>tube(b,[[x0,y0],[x1,y1]],'yellow',lit,{w:2.4}));
  // the treats cart: a parasol, a little cart on two wheels with the mango pops, a neon paw on its side
  b.sh([[703,512],[701,372],[706,372],[708,512]],'#FFF6EA',{k:0,hatch:0,hl:0,lw:.75,base:'#FFFFFF'});
  const pcx=668,pcy=384,PR=58;for(let k=0;k<6;k++){const a0=Math.PI+k*Math.PI/6,a1=Math.PI+(k+1)*Math.PI/6;
    b.sh([[pcx+36,pcy-22],[pcx+36+Math.cos(a0)*PR,pcy+Math.sin(a0)*PR*.36+12],[pcx+36+Math.cos((a0+a1)/2)*PR*.95,pcy+Math.sin((a0+a1)/2)*PR*.36+18],[pcx+36+Math.cos(a1)*PR,pcy+Math.sin(a1)*PR*.36+12]],k%2?'#FFFFFF':NC.orange,{k:.08,hatch:0,hl:0,lw:.8,base:k%2?'#FFFFFF':undefined})}
  b.sh([[632,512],[702,512],[700,556],[634,556]],NC.tealL,{k:0,sh:NC.teal,hl:0,lw:.9,base:'#E2FAF6',marks:[{pts:[[628,512],[706,512],[706,520],[628,520]],fill:NC.fl,k:0}]});
  [[644,560],[690,560]].forEach(([x,y])=>{b.sh(E(x,y,8,8,14),'#A97E5A',{hatch:0,hl:0,lw:.8,base:'#D3A57E'});b.dot(x,y,2,INK)});
  nest(b,item('Frozen Mango Pops'),642,466,50,50);
  neonPaw(b,667,538,lit);
  board(b,667,428,70);
  // a deckchair and a beach ball on the boardwalk front corners, flamingos on the sand in the left gap
  nest(b,propSvg('ncdeckchair'),-8,BWY+54,118,98,'top')}
function hanger(b,x,y){b.ln([[x,y],[x,y+6],[x+3,y+8],[x+1,y+11]],{w:1.2});b.ln([[x-14,y+22],[x,y+11],[x+14,y+22]],{w:1.4})}
function basket(b,x,y,w,h){b.sh([[x,y],[x+w,y],[x+w-6,y+h],[x+6,y+h]],'#E2B07E',{k:.05,sh:'#C58F5E',hl:0,lw:.9,inner:b.st([0,1,2,3].map(k=>b.jl(x+4,y+6+k*h/4,x+w-4,y+6+k*h/4,.4)).join('')+[1,2,3,4,5].map(k=>b.jl(x+k*w/6,y+2,x+k*w/6+1,y+h-2,.3)).join(''),'#B07A48',1,.7)})}
// the neon shapes on the stalls: a navy frame on two legs, the tubes on it
function neonFrame(b,x,yb,w,h){b.ln([[x-w*.3,yb],[x-w*.3,yb-10]],{w:2.4});b.ln([[x+w*.3,yb],[x+w*.3,yb-10]],{w:2.4});b.sh(RR(x-w/2,yb-10-h,w,h,10,3),'#2E3463',{k:.12,hatch:0,hl:0,lw:.95,base:'#454C82'})}
function neonPost(b,x,yb){b.sh([[x-4,BWY-4],[x-4,yb-12],[x+4,yb-12],[x+4,BWY-4]],NC.woodD,{k:0,hatch:0,hl:0,lw:.8,base:NC.wood})}
function neonPalm(b,x,yb,lit){neonFrame(b,x,yb,82,62);const y=yb-10,X=(d)=>x+d;tube(b,[[X(-6),y-6],[X(-4),y-22],[X(2),y-38]],'pink',lit,{w:3.6});
  [[[X(2),y-38],[X(-12),y-44],[X(-26),y-38]],[[X(2),y-38],[X(-4),y-52],[X(-16),y-56]],[[X(2),y-38],[X(10),y-52],[X(24),y-54]],[[X(2),y-38],[X(18),y-42],[X(30),y-32]]].forEach(P=>tube(b,P,'teal',lit,{w:3.2}));
  tube(b,[[X(-30),y-10],[X(-20),y-14],[X(-10),y-10]],'teal',lit,{w:2.6});tube(b,[[X(12),y-10],[X(22),y-14],[X(32),y-10]],'teal',lit,{w:2.6})}
function neonFlamingo(b,x,yb,lit){neonFrame(b,x,yb,74,70);const y=yb-10,X=(d)=>x+d;
  tube(b,[[X(-20),y-30],[X(-10),y-38],[X(6),y-36],[X(12),y-28],[X(2),y-20],[X(-12),y-20],[X(-24),y-26],[X(-20),y-30]],'pink',lit,{w:3.2,k:.2});
  tube(b,[[X(8),y-34],[X(16),y-48],[X(8),y-58],[X(14),y-64],[X(22),y-60],[X(26),y-52]],'pink',lit,{w:3});
  tube(b,[[X(-4),y-20],[X(-4),y-8]],'teal',lit,{w:2.6});tube(b,[[X(-28),y-6],[X(-18),y-10],[X(-8),y-6],[X(2),y-10],[X(12),y-6],[X(22),y-10]],'teal',lit,{w:2.4})}
function neonPaw(b,x,y,lit){tube(b,[[x-9,y+5],[x-7,y-1],[x,y-4],[x+7,y-1],[x+9,y+5],[x,y+7]],'pink',lit,{w:2.4,closed:1,k:.25});[[-10,-8],[-4,-12],[4,-12],[10,-8]].forEach(([dx,dy])=>tube(b,E(x+dx,y+dy,1.6,2,8),'pink',lit,{w:2.2,closed:1}))}
function sceneNC(b,o){const ph=['dawn','day','dusk','night'].includes(o.phase)?o.phase:'day',lit=!!o.lit;
  b.raw('<rect x="0" y="0" width="1000" height="600" fill="#FFFBF3"/>','under');
  skyNC(b,ph);
  if(ph==='night')stars(b);
  if(ph==='day'){cloudNC(b,200,158,.9);cloudNC(b,560,150,.7);cloudNC(b,880,160,.8);cloudNC(b,336,214,.5)}
  if(ph==='dawn'){cloudNC(b,190,160,.9,'#FCE3EC');cloudNC(b,860,156,.8,'#FCE3EC');cloudNC(b,336,220,.5,'#FCE3EC')}
  if(ph==='dusk'){cloudNC(b,210,160,.9,'#F6A9C0');cloudNC(b,850,166,.8,'#FFB89A')}
  sunNC(b,ph);skyline(b,lit);seaNC(b,ph);sandNC(b);boardwalk(b);
  // the tall palms behind the stalls (in the gaps and at the edges)
  [[298,404,262,-12,1],[706,404,258,14,1],[14,404,244,10,.95],[986,404,248,-12,.95]].forEach(([x,yb,h,l,s])=>palmTree(b,x,yb,h,l,s));
  neonPost(b,336,326);neonFlamingo(b,336,326,lit);// under the name board
  nest(b,propSvg('ncflamingos'),296,BWY-88,64,82);
  rail(b,292,372);rail(b,628,708);rail(b,962,1004);
  dressNC(b,lit);
  // the name board (the game writes the place's name on it: NC_SIGN): light wood, grain, four nails; nailed to the palm on its left, resting on the
  // clothes stall's roof (left of the middle, so on a phone the whole name shows left of the look-right button; tall enough for two CJK lines).
  // Lit (dusk, night): two little lamps on its top edge light it, and the board sits in a glow group, so the night tint keeps the name readable
  const X=NC_SIGN[0],T=NC_SIGN[1]-25,Bt=NC_SIGN[1]+25;if(lit)b.raw('<g class="pa-wb-glow">');
  b.sh([[X-148,T],[X+148,T],[X+142,Bt],[X-142,Bt]],lit?'#F1D6AA':'#F6DFB8',{k:0,hatch:0,hl:0,lw:1.1,base:lit?'#F7E4C4':'#FBEBD2',inner:b.st(b.jl(X-134,T+9,X+20,T+8,.3)+b.jl(X+60,Bt-8,X+134,Bt-7,.3),'#D9B98C',1,.5)});
  [[X-140,T+6],[X+140,T+6],[X-136,Bt-6],[X+136,Bt-6]].forEach(([x,y])=>b.dot(x,y,1.7,'#A8968A'));if(lit)b.raw('</g>');
  [X-96,X+96].forEach(x=>{b.ln([[x,T-1],[x+1,T-7]],{w:1.4,top:1});bulb(b,x+1,T-10,3.6,lit)})}

/* ---------- the module API ---------- */
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),lab=s=>esc(s);
const PID={ncpalmsign:'Neon Palm Sign',ncflamingos:'Plastic Flamingo Pair',ncfeltpalm:'Felt Palm Tree',ncdeckchair:'Sunset Deckchair',ncboombox:'Little Boombox',nccocobowl:'Coconut Water Bowl'},LIT={ncpalmsign:1};
function propSvg(id,o){const lt=!!(LIT[id]&&o&&o.lit);return serve('np:'+id+(lt?':lit':''),()=>{const b=mk('prop','nc:'+id);PROP[id](b,{lit:lt});return b.svg(VB[id],LIT[id]?` data-lit="${lt?1:0}"`:'',(lt?'Lit ':'')+lab(PID[id]))})}
const house=name=>serve('nh:'+name,()=>{const b=mk('house','nc:'+name);HOUSE[name](b);return b.svg('0 0 240 200','',lab(name),true)});
const bedSvg=name=>serve('nb:'+name,()=>{const b=mk('bed','nc:'+name);BED[name](b);return b.svg('0 0 260 160',` data-bed="${esc(name)}"`,lab(name))});
// the Surfboard Bed card: turned -18 deg, fitted 58 wide so the turned board keeps its nose inside the card (art review 4)
const item=name=>serve('ni:'+name,()=>{const b=mk('item','nc:'+name);if(name==='Surfboard Bed'){b.raw('<g transform="rotate(-18 32 34)">');fitCard(b,bedSvg(name),CROP[name][1],58);b.raw('</g>');b.ex('spark',56,12,3.2,'#FFE07A')}else if(ITEM[name])ITEM[name](b);else{const [k,crop]=CROP[name];fitCard(b,k==='house'?house(name):k==='bed'?bedSvg(name):propSvg(k),crop)}return b.svg('0 0 64 64','',lab(name))});
const scene=o=>{const ph=['dawn','day','dusk','night'].includes(o&&o.phase)?o.phase:'day',lit=!!(o&&o.lit);return serve('ns:'+ph+(lit?':lit':''),()=>{const b=mk('scene','nc:scene');sceneNC(b,{phase:ph,lit});return lite(b.svg('0 0 1000 600',` data-phase="${ph}" data-lit="${lit?1:0}"`,'Nice City Boardwalk'),.5)})};
const mapArt=o=>{const lit=!!(o&&o.lit),locked=!!(o&&o.locked);return serve('nm:'+(lit?1:0)+(locked?1:0),()=>{const b=mk('prop','nc:map');mapStall(b,{lit,locked});return b.svg('0 0 260 230',locked?' data-locked="1"':'',(locked?'Locked: ':'')+'Nice City Boardwalk')})};
// the bowl: the older lookup's empty bowl, the food, then the bowl again clipped to its front wall (the game's own composition, 03_yard.js)
const BOWL_FRONT='M14 62 A46 12.5 0 0 0 106 62 L108 122 L12 122 Z';
// the world's own lookups learn this art (each falls through to the older modules for any other name)
{const _p=PA.prop,_b=PA.bed,_h=PA.house,_i=PA.item;
 const bowl=food=>serve('nw:'+food,()=>{const e=_p?_p.call(PA,'bowl',{}):'',m=/viewBox="([^"]+)"/.exec(e||'');if(!m)return '';const inner=e.replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
   const b=mk('prop','nc:bowl:'+food),cl=IDT+'bf';b.raw(`<svg x="0" y="0" width="120" height="120" viewBox="${m[1]}" overflow="visible">${inner.split('id="').join('id="'+IDT+'e').split('url(#').join('url(#'+IDT+'e').split('href="#').join('href="#'+IDT+'e')}</svg>`,'under');
   BOWL[food](b);b.D.push(`<clipPath id="${cl}"><path d="${BOWL_FRONT}"/></clipPath>`);
   b.raw(`<g clip-path="url(#${cl})"><svg x="0" y="0" width="120" height="120" viewBox="${m[1]}" overflow="visible">${inner.split('id="').join('id="'+IDT+'f').split('url(#').join('url(#'+IDT+'f').split('href="#').join('href="#'+IDT+'f')}</svg></g>`,'top');
   return b.svg('0 0 120 120','',lab(food)+' in the bowl')});
 PA.prop=function(name,o){if(PROP[name])return propSvg(name,o);if(name==='ncscene')return scene(o);if(name==='ncmapstall')return mapArt(o);
   if(name==='bowl'&&o&&BOWL_NC.includes(o.food)){const s=bowl(o.food);if(s)return s}return _p?_p.apply(this,arguments):''};
 PA.bed=function(name){if(BED[name])return bedSvg(name);return _b?_b.apply(this,arguments):''};
 PA.house=function(name){if(HOUSE[name])return house(name);return _h?_h.apply(this,arguments):''};
 PA.item=function(name){if(ITEM[name]||CROP[name])return item(name);return _i?_i.apply(this,arguments):''}}
if(PA.WORLD_B&&Array.isArray(PA.WORLD_B.bowlFoods))BOWL_NC.forEach(n=>{if(!PA.WORLD_B.bowlFoods.includes(n))PA.WORLD_B.bowlFoods.push(n)});
PA.NICE_CITY={decor:['Neon Palm Sign','Sunset Deckchair','Felt Palm Tree','Little Boombox','Plastic Flamingo Pair','Coconut Water Bowl'],
  clothes:['Flamingo Suit','Palm Tree Hat','Neon Sweatband','Beach Towel Poncho','Sunset Bandana'],homes:['Sunset Bungalow','Surfboard Bed','Flamingo Float Bed'],
  toys:['Squeaky Flamingo','Pineapple Plush','Sunset Beach Ball'],treats:['Frozen Mango Pops','Banana Palm Biscuits'],props:Object.assign({},PID),VB:Object.assign({},VB)};
PA.NC_STALLS=NC_STALLS.map(s=>s.slice());PA.NC_BOARDS=JSON.parse(JSON.stringify(NC_BOARDS));PA.NC_SIGN=NC_SIGN.slice();
PA.NC_MAP={spot:[2040,1130],via:'pier',clear:[2040,1120,150,130]};
})();
