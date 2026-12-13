/* Doodle Doggo dog art module, style H "Ugly hand-drawn".
   PawArt.dog(key, {pose, outfit, anim, facing}) -> SVG string (viewBox 0 0 240 200, feet on y=186)
   PawArt.dogHead(key) -> SVG string (viewBox 0 0 100 100)
   PawArt.DOGS -> [{key, name, breed, personality, joke}]
   Each dog is a tiny rig (body, head, ears, legs, tail, face) in local coordinates.
   A pose moves the rig; every part is then drawn with seeded mouse-in-paint jitter,
   three times, and the three redraws flip at 3 fps. No filters. */
window.PawArt = window.PawArt || {};
(function(){
'use strict';
const PA=window.PawArt;
const INK='#2E2320',PEN='#5B3D32',GY=186,W='#FFFFFF';
const mix=(a,b,t)=>{const A=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)),B=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
let _n=0;const uid=()=>'pad'+(++_n);
const R1=n=>Math.round(n*10)/10;
function rng(seed){let a=seed>>>0;const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.st=v=>v===undefined?a:(a=v);return f}// st: read or set the stream (v2.18.1: a costume hands the dog back its stream)
const hashS=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const D2R=Math.PI/180;
const rot=(p,a)=>{const c=Math.cos(a*D2R),s=Math.sin(a*D2R);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const T=(t)=>p=>{const q=rot([p[0]*(t.sx||1),p[1]*(t.sy||1)],t.a||0);return[t.x+q[0],t.y+q[1]]};
const rotAbout=(pts,a,c)=>pts.map(p=>{const q=rot([p[0]-c[0],p[1]-c[1]],a);return[c[0]+q[0],c[1]+q[1]]});
function dense(pts,closed,step){
  const out=[],n=pts.length,m=closed?n:n-1;
  for(let i=0;i<m;i++){const a=pts[i],b=pts[(i+1)%n],k=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step));
    for(let j=0;j<k;j++)out.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k])}
  if(!closed)out.push(pts[n-1]);
  return out;
}
const circ=(cx,cy,rx,ry,n=14,lop=0)=>{const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([cx+Math.cos(a)*rx*(1+lop*Math.sin(a*2)),cy+Math.sin(a)*ry*(1+lop*Math.cos(a))*(Math.sin(a)>0?.94:1)])}return p};
const scallop=(cx,cy,rx,ry,nb,amp)=>{const p=[];for(let j=0;j<nb;j++)for(let t=0;t<1;t+=.25){const a=(j+t)/nb*Math.PI*2,k=1+amp*Math.sin(Math.PI*t)+Math.sin(j*2.3)*.03;p.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k])}return p};
// rain (preview, art/rain-wet): wet fur. The fluff lies flatter and gathers into nb pointed locks; a lock hangs down under its own weight
// (long under the belly and chin, nearly flat on the back). a0 turns the ring of locks so a point never sits where an ear or leg joins.
const wetPts=(cx,cy,rx,ry,nb,amp,a0=0)=>{const p=[],E=(a,k)=>[cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k],hw=Math.PI/nb*.4;
  for(let j=0;j<nb;j++){const b=(j+a0)/nb*Math.PI*2,a1=(j+a0+1)/nb*Math.PI*2,g=Math.max(0,Math.sin(b)+.3)/1.3,v=1+Math.sin(j*2.3)*.22;
    if(g>.15){const t=E(b,1+amp*g*v);p.push(E(b-hw,.95),[t[0],t[1]+amp*ry*g*v*.6],E(b+hw,.95))}else p.push(E(b,.95));
    for(let q=1;q<3;q++)p.push(E(b+(a1-b)*q/3,.96))}// the smooth flat wet fur between two locks
  return p};
// a round tuft of fur (a pom, a topknot, a mane): dry = scallops, wet = a few hanging locks
const furR=(wet,cx,cy,rx,ry,nb,amp)=>wet?wetPts(cx,cy,rx*.95,ry*.92,Math.max(5,nb-3),Math.max(.26,amp*1.5),.2):scallop(cx,cy,rx,ry,nb,amp);
const spiral=(cx,cy,r0,r1,turns,n,a0)=>{const p=[];for(let i=0;i<=n;i++){const t=i/n,a=a0+t*turns*Math.PI*2,rr=r1+(r0-r1)*t;p.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr])}return p};
// v2.5 helpers: corner rounding (closed polygon) and a convex hull (canvas points)
const chaikin=(p,it)=>{for(let k=0;k<it;k++){const o=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])});p=o}return p};
function hull(P){const p=P.filter(q=>!isNaN(q[0])).slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  p.forEach(q=>{while(lo.length>1&&x(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)});
  for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>1&&x(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
  return lo.slice(0,-1).concat(up.slice(0,-1))}

/* ---------- the crude drawing kit: every point it draws is tracked for fitting ---------- */
function kit(r){
  let jm=1;const J=a=>(r()-.5)*2*a*jm,acc=[],bb=[1e9,1e9,-1e9,-1e9],texts=[],LW=3.7;
  const tr=(x,y)=>{if(x<bb[0])bb[0]=x;if(y<bb[1])bb[1]=y;if(x>bb[2])bb[2]=x;if(y>bb[3])bb[3]=y};
  const pl=(P,amp,out)=>{let d='';for(let i=0;i<P.length;i++){const x=P[i][0]+J(amp),y=Math.min(P[i][1]+J(amp),h.cy||1e9);tr(x,y);if(out)out.push([x,y]);d+=(i?'L':'M')+R1(x)+' '+R1(y)}return d};
  // 25 Oct 2026 (owner: every colour fill stays inside its outline). pd: a closed polygon's path data
  const pd=Q=>Q.map((q,i)=>(i?'L':'M')+R1(q[0])+' '+R1(q[1])).join('');
  let lastQ=null,lastW=LW,part=null;
  // the outline Q pulled in by half its line width (each point along its corner's inward normal), so a kept-in mark stops at the inside of the ink
  const inset=(Q,dd)=>{const n=Q.length;let a=0;Q.forEach((p,i)=>{const q=Q[(i+1)%n];a+=p[0]*q[1]-q[0]*p[1]});const sg=a>0?1:-1;
    return Q.map((p,i)=>{const A=Q[(i+n-1)%n],C=Q[(i+1)%n],e1=[p[0]-A[0],p[1]-A[1]],e2=[C[0]-p[0],C[1]-p[1]],l1=Math.hypot(e1[0],e1[1])||1,l2=Math.hypot(e2[0],e2[1])||1;
      let nx=-(e1[1]/l1+e2[1]/l2)*sg,ny=(e1[0]/l1+e2[0]/l2)*sg;const m=Math.hypot(nx,ny)||1;return[p[0]+nx/m*dd,p[1]+ny/m*dd]})};
  // keep a point inside the open part: a point outside moves to the nearest point of the part's (inset) outline. No clipPath: an SVG id would clash when the
  // game shows the same dog twice and one copy is hidden. A mark is first made dense (3 px), so the moved points follow the outline closely.
  const pin=(p,Q)=>{let c=false;for(let i=0,j=Q.length-1;i<Q.length;j=i++){const a=Q[i],b=Q[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}if(c)return p;
    let best=p,bd=1e18;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],ex=b[0]-a[0],ey=b[1]-a[1],L2=ex*ex+ey*ey||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*ex+(p[1]-a[1])*ey)/L2)),x=a[0]+ex*t,y=a[1]+ey*t,d=(x-p[0])**2+(y-p[1])**2;if(d<bd){bd=d;best=[x,y]}}return best};
  const st=(d,w,c,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
  const h={J,r,acc,bb,texts,LW,tr,setJ(v){jm=v},getJ(){return jm},
    // a jaggy outline that may not close, over a crayon fill laid on the outline's own wobbly points: the fill never pokes past the line
    // (25 Oct 2026, owner: every colour fill stays inside its outline; it used to drift off by ox, oy, sc). A fill with no line keeps its own wobble, undrifted.
    // While a part is open (h.part(), after the body or head outline), a fill with no line of its own (a coat mark, a patch) is kept inside that outline;
    // o.own marks a fill that hangs past the part on purpose (long hair, the schnauzer skirt) and has its own ink line.
    shape(pts,fill,o={}){
      if(!pts.length||isNaN(pts[0][0]))return;
      const P=dense(pts,true,o.step||11),n=P.length;let cx=0,cy=0;P.forEach(q=>{cx+=q[0]/n;cy+=q[1]/n});
      const ox=o.ox??2.4+J(1),oy=o.oy??-1.6+J(1),sc=o.sc??.97,fa=o.famp??1.1,fo=o.fop?` fill-opacity="${o.fop}"`:'';
      // the old drifted fill is still measured for the fit (not drawn), so every dog keeps its size and place; its wobble is the fill's own wobble
      const jw=fill?P.map(q=>{const j=[J(fa),J(fa)];tr(cx+(q[0]-cx)*sc+ox+j[0],Math.min(cy+(q[1]-cy)*sc+oy+j[1],h.cy||1e9));return j}):null;
      if(o.noline){if(fill){const Q=P.map((q,i)=>[q[0]+jw[i][0],Math.min(q[1]+jw[i][1],h.cy||1e9)]);acc.push(`<path d="${pd(part&&!o.own?dense(Q,true,3).map(q=>pin(q,part)):Q)}Z" fill="${fill}"${fo}/>`)}return}
      const s0=Math.floor(r()*n),cnt=n+(o.closed?1:(r()<.55?0:-1)),L=[],Q=[];for(let i=0;i<=cnt;i++)L.push(P[(s0+i)%n]);let d=pl(L,o.amp??1.2,Q);
      if(fill)acc.push(`<path d="${pd(Q.slice(0,n))}Z" fill="${fill}"${fo}/>`);
      // 24 Nov 2026 (owner's rule, found at print size: the Shiba's ear and cheek, the tricolour Corgi's chest): the crayon outline used to stop one step short of its
      // start, so the fill's last edge showed with no line on it. A filled shape's line now always ends back where it began: one more stroke from its last point to
      // its first, the same wobbly points, no new jitter (the random stream and every other point stay as they were). Written with commas (never used elsewhere),
      // so dogs/check_identical.js can leave exactly this stroke out and prove nothing else moved. A shape with no fill keeps its crayon gap.
      if(fill&&!o.closed){const a=Q[Q.length-1],b=Q[0];d+=`M${R1(a[0])},${R1(a[1])}L${R1(b[0])},${R1(b[1])}`}
      acc.push(st(d,o.w||LW,INK));lastQ=Q.slice(0,n);lastW=o.w||LW
    },
    // part(true): keep the marks that follow inside the outline just drawn; part(false): stop
    part(on){part=on&&lastQ?inset(lastQ,lastW*.5):null},
    tube(pts,w,fill,o={}){const P=dense(pts,false,8),d=pl(P,.9);acc.push(st(d,w+(o.ow??LW*1.45),INK));if(fill){pl(P,.8);acc.push(st(d,w,fill))}},// the fill runs down the middle of its own ink (it used to be nudged off it)
    line(pts,w,col,amp=1){if(!pts.length||isNaN(pts[0][0]))return;acc.push(st(pl(dense(pts,false,7),amp),w,col||INK))},
    dot(x,y,rx,ry,fill){if(isNaN(x))return;x+=J(.5);y+=J(.5);tr(x-rx,y-(ry??rx));tr(x+rx,y+(ry??rx));acc.push(`<ellipse cx="${R1(x)}" cy="${R1(y)}" rx="${R1(rx)}" ry="${R1(ry??rx)}" fill="${fill||INK}"/>`)},
    heart(x,y,s,fill){const p=[];for(let i=0;i<16;i++){const t=i/16*Math.PI*2;p.push([x+s*.062*16*Math.pow(Math.sin(t),3),y-s*.062*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))])}h.shape(p,fill||'#FF4F7B',{w:3.4,step:30,ox:1.5,oy:-1,amp:.8})},
    // waxy crayon streaks inside an ellipse (local rx,ry) mapped by M: a few seeded diagonal strokes, darker + lighter
    // (25 Oct 2026: both ends of every streak stay inside 80% of the ellipse, so a streak never crosses the outline: one that would is turned round, else cut short;
    // while a part is open, both ends are also kept inside its outline)
    crayon(rx,ry,M,col,n){if(isNaN(M([0,0])[0]))return;let d1='',d2='';for(let i=0;i<n;i++){const a=r()*Math.PI*2,rr=Math.sqrt(r())*.74,x=Math.cos(a)*rx*rr,y=Math.sin(a)*ry*rr,l=7+r()*10,ux=l*.55,uy=-l*.8,E=.64,
      ins=(t)=>((x+ux*t)/rx)**2+((y+uy*t)/ry)**2<=E,A=(ux/rx)**2+(uy/ry)**2,Bq=2*(x*ux/rx/rx+y*uy/ry/ry),Cq=(x/rx)**2+(y/ry)**2-E,
      t=ins(1)?1:ins(-1)?-1:(-Bq+Math.sqrt(Math.max(0,Bq*Bq-4*A*Cq)))/(2*A),p0=M([x,y]),q0=M([x+ux*t,y+uy*t]),p=part?pin(p0,part):p0,q=part?pin(q0,part):q0;(i%3?d1+=`M${R1(p[0])} ${R1(p[1])}L${R1(q[0])} ${R1(q[1])}`:d2+=`M${R1(p[0])} ${R1(p[1])}L${R1(q[0])} ${R1(q[1])}`)}
      acc.push(`<path d="${d1}" stroke="${mix(col,PEN,col===W?.12:.22)}" stroke-width="2.2" stroke-linecap="round" opacity=".42"/><path d="${d2}" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".32"/>`)},
    text(s,x,y,size,col,rt=0){texts.push({s,x:x+J(1.5),y:y+J(1.2),size,col,rt:rt+J(3)});tr(x-2,y-size);tr(x+size*.7*s.length,y+4)}
  };
  return h;
}

/* ---------- breed rigs (facing right; body-local and head-local coordinates in px) ---------- */
/* Tan points ("tan-points" branch, owner, 8 Nov 2026): the tricolour Border Collie and the Pembroke black-headed tricolour. s.tan is set by coated()
   only from coat.tan (mods/genes.js TAN_ART: genes that carry at_ on a dark coat), so every older collie and corgi takes none of these branches.
   The tan goes down first and the white over it, so it shows as a crayon band between the black and the white, as on the real dogs. */
function tanBrows(h,Hd,s,r){const hx=s.head.rx,hy=s.head.ry,f=s.face,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1];
  [e0,e1].forEach((e,i)=>h.dot(...Hd([hx*(e[0]+.04),hy*(e[1]-.4)]),r*(i?.9:1),r*.72,s.tan))}// a tan dot over each eye
function tanCollie(h,B,Hd,s){const b=s.body,hx=s.head.rx,hy=s.head.ry,T=s.tan,o={noline:1,ox:0,oy:0};
  h.shape([[b.rx*.4,-b.ry*.72],[b.rx*.6,-b.ry*.5],[b.rx*.54,b.ry*.06],[b.rx*.3,b.ry*.5],[b.rx*.1,b.ry*.98],[b.rx*.26,b.ry*.98],[b.rx*.4,b.ry*.6],[b.rx*.7,b.ry*.1],[b.rx*.6,-b.ry*.8]].map(B),T,o);// a tan edge behind the white chest, down to the forelegs
  h.shape(circ(-b.rx*.84,b.ry*.12,b.rx*.12,b.ry*.3,7).map(B),T,o);// under the tail
  h.shape(circ(hx*.4,hy*.3,hx*.36,hy*.17,9).map(Hd),T,o);h.shape(circ(-hx*.36,hy*.3,hx*.24,hy*.16,8).map(Hd),T,o)}// the cheeks and the sides of the muzzle (the white muzzle and chin go over the lower half)
function tanCorgi(h,B,Hd,s){const b=s.body,hx=s.head.rx,hy=s.head.ry,T=s.tan,o={noline:1,ox:0,oy:0};
  h.shape([[-b.rx*.96,b.ry*.12],[-b.rx*.3,b.ry*.3],[b.rx*.3,b.ry*.36],[b.rx*.76,-b.ry*.16],[b.rx*1.04,-b.ry*.3],[b.rx*1.04,b.ry*.3],[b.rx*.3,b.ry*.8],[-b.rx*.8,b.ry*.8]].map(B),T,o);// a tan band round the black saddle, over the chest and the sides
  h.shape(circ(-b.rx*.66,b.ry*.18,b.rx*.2,b.ry*.42,8).map(B),T,o);// the thigh
  h.shape(circ(-hx*.42,hy*.24,hx*.34,hy*.26,9).map(Hd),T,o);h.shape(circ(hx*.72,hy*.08,hx*.3,hy*.2,8).map(Hd),T,o)}// tan cheeks round the white face
const SP={
 shiba:{name:'Mochi',breed:'Shiba Inu',personality:'Proud, independent, dramatic',joke:'heh.',
  col:'#F7892E',hcol:'#F7892E',light:'#FFE7B3',body:{x:112,y:142,rx:42,ry:22,lop:.05},head:{x:164,y:106,rx:32,ry:28},
  legs:{h:-27,f:24,w:8.5},ears:'prick',tail:'spiral',eyes:[8,6.2],face:{eyes:'smug',mouth:'smirk'},
  marks:(h,B,Hd,s)=>{h.shape([[-s.body.rx*.55,s.body.ry*.5],[s.body.rx*.3,s.body.ry*.55],[s.body.rx*.95,s.body.ry*.05],[s.body.rx*.75,s.body.ry*.8],[-s.body.rx*.45,s.body.ry*.9]].map(B),s.light,{noline:1});
   const hx=s.head.rx,hy=s.head.ry;h.shape([[-hx*.8,hy*.25],[hx*.05,hy*.12],[hx*.95,hy*.05],[hx*.9,hy*.7],[hx*.2,hy*.95],[-hx*.6,hy*.78]].map(Hd),s.light,{noline:1})}},
 corgi:{name:'Biscuit',breed:'Corgi',personality:'Cheerful, greedy for food',joke:'is that... a snack?',
  col:'#F8A23C',hcol:'#F8A23C',light:W,body:{x:110,y:153,rx:50,ry:21,lop:.04},head:{x:166,y:126,rx:31,ry:27},
  legs:{h:-34,f:30,w:10,col:W},ears:'giant',tail:'nub',eyes:[6.4,5.2],face:{eyes:'open',mouth:'grin',brow:'eager',drool:1,pupil:.74},
  marks:(h,B,Hd,s)=>{const b=s.body;if(s.tan)tanCorgi(h,B,Hd,s);h.shape([[-b.rx*.8,b.ry*.45],[b.rx*.2,b.ry*.62],[b.rx*1.0,b.ry*.1],[b.rx*.85,b.ry*.95],[-b.rx*.6,b.ry*1.0]].map(B),s.light,{noline:1});
   const hx=s.head.rx,hy=s.head.ry;h.shape([[hx*.1,-hy*.95],[hx*.3,-hy*.95],[hx*.42,hy*.05],[hx*.95,hy*.25],[hx*.85,hy*.85],[-hx*.5,hy*.9],[-hx*.75,hy*.4],[-hx*.05,hy*.15]].map(Hd),s.light,{noline:1});if(s.tan)tanBrows(h,Hd,s,3)}},
 golden:{name:'Sunny',breed:'Golden Retriever',personality:'Friendly, loves fetch',joke:'BALL? BALL! BALL!!',
  col:'#F2B84A',hcol:'#F2B84A',ear:'#D98A22',fluff:1,body:{x:108,y:130,rx:52,ry:38},head:{x:160,y:96,rx:34,ry:30},
  legs:{h:-27,f:22,w:9},ears:'flop2',tail:'wiggle',eyes:[5.4,7.6],face:{eyes:'open',mouth:'tongue',e0:[-.18,-.08],e1:[.36,-.16],nose:[.12,.22],look:[[-.35,.2],[.3,-.15]],tside:1},marks:null},
 dachs:{name:'Noodle',breed:'Dachshund',personality:'Curious, loves digging',joke:'still loading... (I am long)',
  col:'#A65A34',hcol:'#A65A34',light:'#F5B26B',ear:'#6E3315',body:{x:110,y:154,rx:78,ry:17,lop:.02,long:1},head:{x:191,y:128,rx:24,ry:22},
  legs:{h:-56,f:50,w:8,sock:'#F5B26B'},ears:'dflop',earSwing:62,tail:'thin',eyes:[6.3,4.6],face:{eyes:'open',mouth:'smile',e0:[-.15,-.2],e1:[.4,-.3],nose:[1.48,.14],snout:1,brow:'curious',tilt:-8},
  marks:(h,B,Hd,s)=>{const b=s.body;h.shape([[b.rx*.55,b.ry*.35],[b.rx*1.0,b.ry*.05],[b.rx*.9,b.ry*.95],[b.rx*.5,b.ry*.9]].map(B),s.light,{noline:1});
   const hx=s.head.rx,hy=s.head.ry;[[-.18,-.62],[.36,-.72]].forEach(e=>h.dot(...Hd([hx*e[0],hy*e[1]]),3.2,2.2,s.light))}},
 husky:{name:'Frost',breed:'Husky',personality:'Energetic, chatty (howls)',joke:'AWOOOOOO!!',
  col:'#78A2E2',hcol:'#78A2E2',light:W,body:{x:108,y:144,rx:44,ry:23,lop:.04},head:{x:162,y:104,rx:36,ry:32},
  legs:{h:-28,f:25,w:9,sock:W},ears:'tall',tail:'fluffy',eyes:[12,9.5],iris:'#1EA8FF',face:{eyes:'open',mouth:'o',e0:[-.3,-.06],e1:[.36,-.1],nose:[.06,.4],brow:'angry'},
  marks:(h,B,Hd,s)=>{const b=s.body;h.shape([[-b.rx*.7,b.ry*.5],[b.rx*.3,b.ry*.55],[b.rx*.95,b.ry*.1],[b.rx*.8,b.ry*.9],[-b.rx*.5,b.ry*.95]].map(B),s.light,{noline:1});
   const hx=s.head.rx,hy=s.head.ry;h.shape([[-hx*.92,hy*.0],[-hx*.55,-hy*.42],[-hx*.08,-hy*.12],[hx*.08,-hy*.55],[hx*.25,-hy*.12],[hx*.7,-hy*.45],[hx*.95,hy*.05],[hx*.8,hy*.75],[hx*.05,hy*.98],[-hx*.75,hy*.72]].map(Hd),s.light,{noline:1,ox:0,oy:1})}},
 mutt:{name:'Pepper',breed:'Shelter Mutt',personality:'Loyal, gentle',joke:'I have zero matching spots.',
  col:W,hcol:W,dark:'#1D1A22',body:{x:110,y:144,rx:44,ry:23,lop:.04},head:{x:162,y:106,rx:33,ry:29},
  legs:{h:-28,f:25,w:9,cols:{NH:'#1D1A22'}},ears:'mixed',tail:'line',eyes:[7.6,6.2],face:{eyes:'open',mouth:'tongue',brow:'soft',sweet:1},
  marks:(h,B,Hd,s)=>{const b=s.body,K=s.dark;h.shape(circ(-b.rx*.28,-b.ry*.15,b.rx*.3,b.ry*.55,10).map(B),K,{noline:1,ox:0,oy:0});h.shape(circ(b.rx*.42,b.ry*.05,b.rx*.25,b.ry*.6,10).map(B),K,{noline:1,ox:0,oy:0});h.shape(circ(-b.rx*.8,b.ry*.45,b.rx*.12,b.ry*.3,8).map(B),K,{noline:1,ox:0,oy:0});
   const hx=s.head.rx,hy=s.head.ry;h.shape(circ(hx*.42,-hy*.18,hx*.42,hy*.46,11).map(Hd),K,{noline:1,ox:0,oy:0});h.shape(circ(-hx*.55,hy*.5,hx*.16,hy*.15,8).map(Hd),K,{noline:1,ox:0,oy:0})}}
};
SP.chihuahua={name:'Peanut',breed:'Chihuahua',personality:'Tiny, fearless, dramatic guard dog',joke:'I am the security system.',
  col:'#F0C48C',hcol:'#F0C48C',light:'#FFF1DC',body:{x:118,y:152,rx:29,ry:15,lop:.05},head:{x:158,y:120,rx:29,ry:26},
  legs:{h:-19,f:17,w:5.2},ears:'bat',tail:'sickle',tsc:.8,eyes:[9.6,8.6],shiver:1,face:{eyes:'open',mouth:'smile',e0:[-.2,0],e1:[.42,-.02],nose:[.72,.36],pupil:.62,brow:'angry'},
  marks:(h,B,Hd,s)=>{const b=s.body;h.shape([[b.rx*.2,b.ry*.4],[b.rx*1.0,b.ry*.05],[b.rx*.9,b.ry*.9],[b.rx*.1,b.ry*.95]].map(B),s.light,{noline:1});const hx=s.head.rx,hy=s.head.ry;h.shape(circ(hx*.5,hy*.5,hx*.42,hy*.32,9).map(Hd),s.light,{noline:1})}};
SP.pug={name:'Dumpling',breed:'Pug',personality:'Snorty, cuddly, lazy, food-loving',joke:'snort.',
  col:'#E8C08C',hcol:'#E8C08C',light:'#F6DDB6',dark:'#2B2430',ear:'#2B2430',body:{x:112,y:150,rx:40,ry:25,lop:.02},head:{x:162,y:114,rx:32,ry:28},
  legs:{h:-25,f:23,w:9.5},ears:'rose2',tail:'curl',eyes:[9.4,9.8],face:{eyes:'open',mouth:'tongue',e0:[-.26,-.08],e1:[.46,-.1],nose:[.14,.3],pupil:.6,brow:'soft'},
  marks:(h,B,Hd,s)=>{const hx=s.head.rx,hy=s.head.ry,K=s.dark;h.shape(circ(hx*.1,hy*.42,hx*.62,hy*.45,12).map(Hd),K,{noline:1,ox:0,oy:0});
   [[-.35,-.5],[-.1,-.62],[.18,-.5]].forEach(q=>h.line([[hx*(q[0]-.12),hy*q[1]],[hx*q[0],hy*(q[1]-.08)],[hx*(q[0]+.12),hy*q[1]]].map(Hd),2.2,PEN,.5));h.line([[hx*-.25,hy*.12],[hx*.1,hy*.02],[hx*.45,hy*.12]].map(Hd),2.4,PEN,.5)}};
SP.greyhound={name:'Rocket',breed:'Greyhound',personality:'Gentle couch potato who sprints in bursts',joke:'45 mph. Then a 20-hour nap.',
  col:'#8E9AB0',hcol:'#8E9AB0',light:W,ear:'#6E7A90',body:{x:108,y:104,rx:46,ry:17,deep:1},head:{x:172,y:76,rx:22,ry:15},neck:1,
  legs:{h:-34,f:31,w:5.8},ears:'roseG',tail:'whip',eyes:[5.6,4.6],face:{eyes:'open',mouth:'smile',e0:[-.05,-.25],e1:[.5,-.3],nose:[2.05,.12],snout:2,snoutL:2.1,brow:'soft'},
  marks:(h,B,Hd,s)=>{const b=s.body;h.shape([[b.rx*.45,b.ry*.1],[b.rx*1.0,-b.ry*.1],[b.rx*.85,b.ry*1.15],[b.rx*.4,b.ry*1.2]].map(B),s.light,{noline:1})}};
SP.beagle={name:'Bagel',breed:'Beagle',personality:'Nose-led, food-obsessed, bays loudly',joke:'Smelled that from three streets away.',
  col:'#CF8C4C',hcol:'#CF8C4C',light:W,dark:'#2B2430',ear:'#A8642E',body:{x:112,y:142,rx:44,ry:22,lop:.04},head:{x:164,y:106,rx:30,ry:27},
  legs:{h:-28,f:25,w:9,col:W},ears:'flopL',tail:'flag',eyes:[7.4,6.4],face:{eyes:'open',mouth:'smile',e0:[-.12,-.06],e1:[.44,-.1],look:[[.3,.1],[.3,.1]],brow:'soft'},
  marks:(h,B,Hd,s)=>{const b=s.body,K=s.dark;h.shape([[-b.rx*.85,-b.ry*.55],[-b.rx*.3,-b.ry*1.0],[b.rx*.45,-b.ry*.95],[b.rx*.55,-b.ry*.1],[-b.rx*.2,b.ry*.15],[-b.rx*.8,b.ry*.05]].map(B),K,{noline:1,ox:0,oy:-1});
   h.shape([[b.rx*.5,b.ry*.1],[b.rx*1.0,-b.ry*.1],[b.rx*.9,b.ry*1.0],[b.rx*.3,b.ry*1.0]].map(B),s.light,{noline:1});
   const hx=s.head.rx,hy=s.head.ry;h.shape([[hx*.05,-hy*.95],[hx*.25,-hy*.95],[hx*.38,hy*.1],[hx*.95,hy*.3],[hx*.85,hy*.9],[-hx*.4,hy*.9],[-hx*.55,hy*.45],[0,hy*.15]].map(Hd),s.light,{noline:1})}};
/* v2.5 Autumn & New Pups: four more crude ones. Their extras (curlEar, topknot, earS, earRound, legs.pom, tail 'pom',
   ears 'semi', mouths 'sammy'/'grump', face.browCol) are new spec fields, so the ten older dogs never take these branches */
const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);return v[0]*.3+v[1]*.59+v[2]*.11};
const curlCol=c=>lum(c)<.32?mix(c,W,.32):mix(c,PEN,.38);
SP.poodle={name:'Pretzel',breed:'Miniature Poodle',personality:'Thinks it is the smartest one in the room. It is.',joke:'Haircut optional. Dignity not.',
  col:'#F2C48F',hcol:'#F2C48F',light:'#FBE2C0',fluff:1,hfluff:1,body:{x:110,y:136,rx:41,ry:26},head:{x:157,y:98,rx:26,ry:25},
  legs:{h:-26,f:23,w:6.2,pom:1},ears:'flopL',curlEar:1,topknot:1,tail:'pom',eyes:[5.8,5.2],
  face:{eyes:'smug',mouth:'smile',e0:[-.1,-.16],e1:[.34,-.2],nose:[1.6,.12],snout:2,snoutL:1.6,tilt:-10},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,c=curlCol(s.col),c2=curlCol(s.hcol);
   [[-.6,-.32],[.1,-.5],[.6,-.1],[-.3,.3],[.3,.42],[-.8,.05]].forEach((q,i)=>h.line(spiral(b.rx*q[0],b.ry*q[1],.8,5,1.1,8,i*1.3).map(B),2.6,c,.7));
   [[-.52,-.42],[-.08,-.66],[-.62,.12],[-.28,.42]].forEach((q,i)=>h.line(spiral(hx*q[0],hy*q[1],.5,3.8,1.25,8,i*1.7).map(Hd),2,c2,.3))}};
SP.collie={name:'Scout',breed:'Border Collie',personality:'Has counted the sheep. There are no sheep. Has counted you.',joke:'Will herd the puppies, the ducks and the furniture.',
  col:'#2A2628',hcol:'#2A2628',light:W,body:{x:110,y:144,rx:44,ry:23,lop:.04},head:{x:164,y:106,rx:30,ry:26},neck:1,neckCol:W,// 25 Oct 2026: the white chest between body and head is a white neck tube with its own line (the white bib used to spill off the body and head to join them)
  legs:{h:-28,f:25,w:8.6,sock:W},ears:'semi',tail:'fluffy',eyes:[7,6.6],
  face:{eyes:'open',mouth:'smile',e0:[-.14,-.16],e1:[.38,-.2],nose:[1.42,.1],snout:1,snoutL:1.4,brow:'curious',browCol:'#CFC6C0',look:[[-.3,.18],[-.3,.18]]},
  marks:(h,B,Hd,s)=>{const b=s.body,K=s.light;if(s.tan)tanCollie(h,B,Hd,s);h.shape([[b.rx*.5,-b.ry*.95],[b.rx*.82,-b.ry*.78],[b.rx*1.03,b.ry*.05],[b.rx*.88,b.ry*.95],[b.rx*.2,b.ry*1.0],[b.rx*.35,b.ry*.55],[b.rx*.62,b.ry*.1]].map(B),K,{noline:1});
   const hx=s.head.rx,hy=s.head.ry;h.shape([[hx*.06,-hy*.98],[hx*.24,-hy*.98],[hx*.46,hy*.02],[hx*.04,-hy*.02]].map(Hd),K,{noline:1});
   h.shape([[hx*.0,hy*.42],[hx*.9,hy*.28],[hx*.82,hy*.92],[-hx*.38,hy*.96]].map(Hd),K,{noline:1});h.shape(circ(-hx*.5,hy*.62,hx*.42,hy*.36,9).map(Hd),K,{noline:1,ox:0,oy:0});if(s.tan)tanBrows(h,Hd,s,3)}};
SP.samoyed={name:'Cloud',breed:'Samoyed',personality:'Smiles so the snow does not stick. Also just smiles.',joke:'Sheds a second dog every spring.',
  col:'#FBF6EC',hcol:'#FBF6EC',light:W,dark:'#E8DECB',fluff:1,hfluff:1,body:{x:106,y:128,rx:55,ry:39},head:{x:162,y:93,rx:35,ry:31},
  legs:{h:-28,f:24,w:9.6},ears:'prick',earS:.8,earRound:2,tail:'spiral',tsc:.64,spS:.7,eyes:[6.4,6],
  face:{eyes:'open',mouth:'sammy',e0:[-.16,-.1],e1:[.36,-.14],nose:[.64,.24]},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=mix(s.dark,PEN,.3);h.crayon(b.rx,b.ry,B,mix(s.dark,PEN,.35),8);
   [[-.55,-.4],[-.1,-.62],[.4,-.38],[-.72,.32],[.1,.45],[.68,.38]].forEach(q=>{const x=q[0]*b.rx,y=q[1]*b.ry;h.line([[x-6,y-2],[x-3,y+3],[x,y-2],[x+3,y+3],[x+6,y-1]].map(B),2.2,K,.4)});
   h.line([[-hx*.78,hy*.12],[-hx*.66,hy*.48],[-hx*.4,hy*.72],[-hx*.08,hy*.84]].map(Hd),2.2,K,.4)}};
SP.frenchie={name:'Brioche',breed:'French Bulldog',personality:'Snores, snorts, sits on your foot. All three at once.',joke:'Breathes like a tiny engine. Shade and water, please.',
  col:'#D9B48A',hcol:'#D9B48A',light:'#F0DCC0',dark:'#3A2E2E',body:{x:112,y:150,rx:40,ry:25,lop:.02},head:{x:160,y:116,rx:31,ry:28},
  legs:{h:-24,f:23,w:10.6},ears:'bat',earS:.72,earW:1.3,earRound:3,tail:'nub',eyes:[8.6,9],
  face:{eyes:'open',mouth:'grump',e0:[-.26,-.1],e1:[.44,-.12],nose:[.2,.3],pupil:.62,brow:'soft',drool:1},
  marks:(h,B,Hd,s)=>{const b=s.body;h.shape([[b.rx*.48,-b.ry*.05],[b.rx*.82,-b.ry*.2],[b.rx*1.0,b.ry*.3],[b.rx*.86,b.ry*.95],[b.rx*.5,b.ry*.85],[b.rx*.38,b.ry*.4]].map(B),s.light,{noline:1});
   const hx=s.head.rx,hy=s.head.ry;h.shape(circ(hx*.2,hy*.42,hx*.5,hy*.36,11).map(Hd),mix(s.dark,s.hcol,.3),{noline:1,ox:0,oy:0});
   h.line([[hx*-.02,-hy*.42],[hx*.1,-hy*.52],[hx*.22,-hy*.42]].map(Hd),2.2,PEN,.5);h.line([[hx*-.1,hy*.1],[hx*.2,hy*.02],[hx*.5,hy*.1]].map(Hd),2.2,PEN,.5)}};
/* v2.11 Tokyo Trip: three more crude ones (V211.md 5.2). Their extras (ruff, ruffK, tail 'plume', s.dark saddle strokes)
   are new spec fields, so the fourteen older dogs never take these branches */
SP.akita={name:'Kuma',breed:'Akita',personality:'Calm, loyal, quietly proud. Waits by the gate.',joke:'I will wait for you. I am very good at waiting.',
  col:'#D46E36',hcol:'#D46E36',light:'#FFF4E2',dark:'#A44E1E',body:{x:106,y:133,rx:55,ry:31,lop:.04},head:{x:168,y:95,rx:41,ry:32},
  legs:{h:-31,f:29,w:11.6,sock:'#FFF4E2'},ears:'prick',earS:.64,earTilt:14,earRound:1,tail:'spiral',tsc:1.08,eyes:[5,4.6],
  face:{eyes:'open',mouth:'smile',e0:[-.12,-.14],e1:[.38,-.18],nose:[.72,.26],pupil:.74,tilt:-5},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry;
   h.shape([[-b.rx*.62,b.ry*.48],[b.rx*.3,b.ry*.5],[b.rx*.98,-b.ry*.05],[b.rx*.82,b.ry*.88],[-b.rx*.5,b.ry*.95]].map(B),s.light,{noline:1});
   const ses=lum(s.col)-lum(s.dark)>.3;// sesame: black-tipped hairs, so more and longer saddle strokes when the dark is really dark
   (ses?[-.72,-.58,-.44,-.3,-.16,-.02,.12,.26,.4]:[-.6,-.42,-.2,0,.2]).forEach((x,i)=>h.line([[b.rx*x,-b.ry*(.9+(i%2)*.05)],[b.rx*(x+.05),-b.ry*(ses?.4+(i%3)*.08:.68)]].map(B),ses?2.6:2.2,mix(s.dark,s.col,.2),.4));
   h.shape([[-hx*.86,hy*.22],[-hx*.24,hy*.06],[hx*.28,-hy*.02],[hx*.98,hy*.02],[hx*.94,hy*.74],[hx*.2,hy*.98],[-hx*.66,hy*.8]].map(Hd),s.light,{noline:1});
   [[-.14,-.52],[.38,-.58]].forEach(e=>h.dot(...Hd([hx*e[0],hy*e[1]]),3.6,2.4,s.light));
   (lum(s.col)-lum(s.dark)>.3?[[-.3,-.84,-.22,-.66],[.06,-.9,.12,-.7],[-.56,-.66,-.46,-.5],[.3,-.84,.34,-.68]]:[[-.3,-.84,-.22,-.66],[.06,-.9,.12,-.7]]).forEach(q=>h.line([[hx*q[0],hy*q[1]],[hx*q[2],hy*q[3]]].map(Hd),2.4,s.dark,.4))}};
SP.spitz={name:'Daifuku',breed:'Japanese Spitz',personality:'A white fluffball, cheerful, a bit of a show-off.',joke:'Yes, I am this white on purpose. Look at me.',
  col:'#FCF8F0',hcol:'#FCF8F0',light:W,dark:'#E6DCCB',fluff:1,hfluff:1,body:{x:110,y:137,rx:44,ry:31},head:{x:160,y:99,rx:30,ry:27},
  legs:{h:-26,f:22,w:8},ears:'prick',earS:.84,tail:'plume',plumeUp:1,ruff:1.04,eyes:[6.6,6.2],
  face:{eyes:'open',mouth:'tongue',e0:[-.14,-.1],e1:[.38,-.14],nose:[.8,.22],pupil:.76},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,K=mix(s.dark,PEN,.3);h.crayon(b.rx,b.ry,B,mix(s.dark,PEN,.35),7);
   [[-.6,-.36],[-.05,-.6],[.5,-.3],[-.66,.36],[.2,.46]].forEach(q=>{const x=q[0]*b.rx,y=q[1]*b.ry;h.line([[x-5,y-2],[x-2,y+3],[x+1,y-2],[x+4,y+3]].map(B),2.2,K,.4)});
   h.line([[hx*.06,-s.head.ry*.62],[hx*.16,-s.head.ry*.5],[hx*.26,-s.head.ry*.62]].map(Hd),2,K,.3)}};
SP.pom={name:'Mikan',breed:'Pomeranian',personality:'A tiny fluffy loudspeaker. Spins when happy.',joke:'Yip! That was my indoor voice.',
  col:'#F59A3C',hcol:'#F59A3C',light:'#FFD9A6',dark:'#C9701E',fluff:1,hfluff:1,body:{x:116,y:150,rx:32,ry:24},head:{x:155,y:115,rx:26,ry:24},
  legs:{h:-18,f:16,w:5.4},ears:'prick',earS:.62,tail:'plume',tsc:.8,ruff:1.16,ruffK:'light',eyes:[6.8,6.4],
  face:{eyes:'open',mouth:'smile',e0:[-.18,-.14],e1:[.36,-.18],nose:[.84,.3],pupil:.72},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=curlCol(s.col);h.crayon(b.rx,b.ry,B,s.dark,6);
   [[-.55,-.4],[.05,-.62],[-.7,.3]].forEach(q=>{const x=q[0]*b.rx,y=q[1]*b.ry;h.line([[x-4,y-2],[x-1,y+3],[x+2,y-2],[x+5,y+2]].map(B),2,K,.4)});
   h.shape(circ(hx*.6,hy*.4,hx*.38,hy*.3,9).map(Hd),s.light,{noline:1,ox:0,oy:0});h.line([[-hx*.42,-hy*.62],[-hx*.3,-hy*.46],[-hx*.18,-hy*.62]].map(Hd),2,K,.3)}};
/* v2.11 four more (the owner's addition, V211.md 5.2 and 6). Their extras (body.sq, sqHead, ears 'curtain', topknot 2, legs.hair,
   tails 'ring' / 'brush' / 'low', face.snout 3 (the dark mask), snoutD, jowl, s.brindle, s.harl) are new spec fields, so no older dog takes these branches */
const maskCol=s=>mix(s.dark||INK,s.hcol,.46);
SP.afghan={name:'Saffron',breed:'Afghan Hound',personality:'Elegant and aloof. Not one hair out of place.',joke:'I do not fetch. I glide.',
  col:'#C9783E',hcol:'#C9783E',light:'#E6A86E',dark:'#3A2E2E',body:{x:104,y:116,rx:44,ry:20,lop:.04},head:{x:164,y:80,rx:25,ry:21},neck:1,
  legs:{h:-30,f:27,w:6.4,sock:'#E6A86E',hair:1},ears:'curtain',topknot:2,tail:'ring',eyes:[6.2,5.6],
  face:{eyes:'smug',mouth:'smile',e0:[.1,-.26],e1:[.55,-.3],nose:[1.86,.14],snout:2,snoutL:1.84,tilt:-12},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=curlCol(s.col);hangHair(h,B,s,b.ry*1.15);
   [[-.7,-.62],[-.25,-.8],[.2,-.72]].forEach(q=>h.line([[b.rx*q[0],b.ry*q[1]],[b.rx*(q[0]-.06),b.ry*(q[1]+.4)],[b.rx*(q[0]+.02),b.ry*(q[1]+.85)]].map(B),2.2,K,.4));
   h.line([[-hx*.55,-hy*.7],[-hx*.2,-hy*.95],[hx*.15,-hy*.88]].map(Hd),2,K,.3)}};
SP.dane={name:'Waffle',breed:'Great Dane',personality:'A gentle giant who follows you from room to room.',joke:'I am a lap dog. Your lap is just too small.',
  col:'#D9A562',hcol:'#D9A562',light:'#E6BA7E',dark:'#2B2430',ear:'#2B2430',body:{x:106,y:110,rx:47,ry:24,sq:1},head:{x:166,y:70,rx:25,ry:22},neck:1,sqHead:1,
  legs:{h:-31,f:30,w:8.6},ears:'flop2',earS:.9,tail:'whip',eyes:[5.4,5],
  face:{eyes:'open',mouth:'smile',e0:[-.1,-.28],e1:[.42,-.32],nose:[1.56,.12],snout:3,snoutL:1.55,snoutD:.78,brow:'soft'},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,M=maskCol(s);brindle(h,B,Hd,s);
   h.shape([[b.rx*.55,-b.ry*.15],[b.rx*1.0,-b.ry*.45],[b.rx*1.04,b.ry*.6],[b.rx*.62,b.ry*.95],[b.rx*.42,b.ry*.4]].map(B),s.light,{noline:1});
   h.shape([[-hx*.75,hy*.62],[hx*.2,hy*.66],[hx*.62,hy*.92],[-hx*.5,hy*1.0]].map(Hd),s.light,{noline:1,ox:0,oy:0});
   [[-.1,-.28],[.42,-.32]].forEach(e=>h.shape(circ(hx*e[0],hy*e[1],hx*.26,hy*.26,8).map(Hd),M,{noline:1,ox:0,oy:0}))}};
SP.mastiff={name:'Crumpet',breed:'English Mastiff',personality:'Huge, slow and sweet. Naps in the biggest patch of shade.',joke:'A little drool is how I say I love you.',
  col:'#D8AE72',hcol:'#D8AE72',light:'#E9C994',dark:'#2B2430',ear:'#2B2430',body:{x:108,y:134,rx:56,ry:33,sq:1},head:{x:166,y:98,rx:37,ry:32},sqHead:1,
  legs:{h:-34,f:32,w:13.4},ears:'flop2',earS:.72,tail:'low',eyes:[5,4.6],
  face:{eyes:'open',mouth:'smile',e0:[-.16,-.24],e1:[.36,-.28],nose:[1.18,.16],snout:3,snoutL:1.22,snoutD:.7,jowl:1,brow:'soft',pupil:.66},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,M=maskCol(s);brindle(h,B,Hd,s);
   h.shape([[b.rx*.5,b.ry*.1],[b.rx*.98,-b.ry*.2],[b.rx*.92,b.ry*.95],[b.rx*.42,b.ry*.9]].map(B),s.light,{noline:1});
   h.shape([[-hx*.4,-hy*.42],[hx*.12,-hy*.58],[hx*.7,-hy*.5],[hx*.82,hy*.2],[hx*.1,hy*.42],[-hx*.42,hy*.1]].map(Hd),M,{noline:1,ox:0,oy:0});
   [[-.42,-.72],[-.1,-.84],[.24,-.76]].forEach(q=>h.line([[hx*(q[0]-.12),hy*q[1]],[hx*q[0],hy*(q[1]-.07)],[hx*(q[0]+.12),hy*q[1]]].map(Hd),2.2,PEN,.5));
   h.line([[-hx*.62,hy*.3],[-hx*.5,hy*.55],[-hx*.28,hy*.66]].map(Hd),2.2,PEN,.4)}};
SP.gsd={name:'Strudel',breed:'German Shepherd',personality:'Clever and alert. Loves a job, any job.',joke:'Ears up. On duty. Was that a squirrel?',
  col:'#C98A4A',hcol:'#C98A4A',light:'#E2B278',dark:'#2B2430',ear:'#2B2430',body:{x:108,y:137,rx:50,ry:26,lop:.04},head:{x:166,y:98,rx:29,ry:25},neck:1,// v2.11.1: the neck tube in every pose (the head floated over the shoulders)
  legs:{h:-30,f:28,w:9.6},ears:'prick',earS:1.18,tail:'brush',tsc:.92,eyes:[5.8,5.4],
  face:{eyes:'open',mouth:'smile',e0:[-.14,-.2],e1:[.38,-.24],nose:[1.5,.14],snout:3,snoutL:1.5,brow:'curious'},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=s.dark;
   h.shape([[-b.rx*.92,-b.ry*.3],[-b.rx*.75,-b.ry*.95],[-b.rx*.05,-b.ry*1.08],[b.rx*.58,-b.ry*.92],[b.rx*.62,-b.ry*.25],[b.rx*.1,b.ry*.2],[-b.rx*.55,b.ry*.12]].map(B),K,{noline:1,ox:0,oy:-1});
   [-.5,-.1,.3].forEach(x=>h.line([[b.rx*x,b.ry*.12],[b.rx*(x+.04),b.ry*.34]].map(B),2.2,mix(K,s.col,.3),.4));
   h.shape([[-hx*.18,-hy*.98],[hx*.32,-hy*.98],[hx*.62,-hy*.12],[hx*.3,hy*.1],[-hx*.05,-hy*.45]].map(Hd),maskCol(s),{noline:1,ox:0,oy:0})}};
function brindle(h,B,Hd,s){if(!s.brindle)return;const b=s.body,hx=s.head.rx,hy=s.head.ry,c=mix(s.dark||INK,s.col,.28);// brindle look: wavy dark crayon stripes (coat.brindle)
  [-.82,-.6,-.38,-.16,.06,.28,.5].forEach((x,i)=>h.line([[b.rx*x,-b.ry*.92],[b.rx*(x+.07),-b.ry*.35],[b.rx*(x+.01),b.ry*.2],[b.rx*(x+.08),b.ry*(.7+(i%2)*.15)]].map(B),2.4,c,.6));
  [[-.6,-.5],[-.3,-.7],[-.7,.1]].forEach(q=>h.line([[hx*q[0],hy*q[1]],[hx*(q[0]+.08),hy*(q[1]+.3)],[hx*q[0],hy*(q[1]+.55)]].map(Hd),2.2,c,.4))}
function hangHair(h,B,s,len){// long silky hair hanging straight down from whichever side of the body is lowest, whatever the pose
  const b=s.body,c=B([0,0]);if(isNaN(c[0]))return;const top=[];
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2,p=B([Math.cos(a)*b.rx*.9,Math.sin(a)*b.ry*.72]);if(p[1]>c[1]+b.ry*.12)top.push(p)}
  if(top.length<3)return;top.sort((p,q)=>p[0]-q[0]);
  const bot=top.map((p,i)=>s.wet?[p[0]+(i%3===1?.8:-.4),Math.min(GY-3,p[1]+len*(i%3===1?1.14:i%3===0?.42:.6))]:[p[0]+(i%2?1.6:-1.2),Math.min(GY-3,p[1]+len*(i%2?1:.8))]),K=curlCol(s.col);// wet: the hair sticks together in a few pointed strands
  h.shape(top.concat(bot.slice().reverse()),s.col,{noline:1,ox:0,oy:0,sc:1,own:1});
  h.line([top[0]].concat(bot,[top[top.length-1]]),h.LW*.9,INK,1);
  bot.forEach((p,i)=>{if(i%3===1&&i<bot.length-1){const t=top[i];h.line([[t[0],t[1]+3],[t[0]+(p[0]-t[0])*.5+1.5,t[1]+(p[1]-t[1])*.5],[p[0],p[1]-3]],2,K,.4)}})}
/* v2.12 Fourteen New Friends (V212.md): fourteen more crude ones, appended. Each ART lane (A to D) drew only its own block below.
   Their extras are new spec fields, so no older dog takes those branches */
/* v2.12 ART A: dobie, corso, pitbull, minpin */
/* Natural ears and tails (no cropping, no docking). Their extras (ears 'drop' in EARS_A, face.grinA, the tan points in tanA) are new
   spec fields or new values, so no older dog takes these branches */
const EARS_A={drop(pr,E){// a natural drop ear: it leaves the skull at the top corner, folds over at the crease and hangs flat by the cheek, the tip down
  E.push({pts:pr([[-.4,-.94],[-1.0,-.88],[-1.24,-.36],[-1.16,.32],[-.98,.42],[-.8,-.26]]),pivot:pr([[-.66,-.88]])[0],side:-1,flop:1,fold:[0,1]});
  E.push({pts:pr([[.04,-1.0],[.56,-1.02],[.8,-.72],[.74,-.4],[.58,-.42],[.3,-.74]]),pivot:pr([[.3,-.98]])[0],side:1,flop:1,fold:[0,1]})},
 rose(pr,E){// v2.12 pitbull: a half-up rose ear, the top folded over and out
  E.push({pts:pr([[-.86,-.42],[-.8,-1.0],[-1.12,-.9],[-.4,-1.18],[-.24,-.86]]),pivot:pr([[-.56,-.74]])[0],side:-1,fold:[1,3]});
  E.push({pts:pr([[.08,-.88],[.34,-1.18],[1.1,-.9],[.78,-1.0],[.8,-.4]]),pivot:pr([[.44,-.74]])[0],side:1,fold:[1,3]})}};
function tanA(h,B,Hd,s,o){// black-and-tan points (dobie, minpin): eyebrow dots, cheeks, chest, under the tail; the muzzle is the light snout, the socks are legs.sock
  const b=s.body,hx=s.head.rx,hy=s.head.ry,f=s.face,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],K=s.light;
  h.shape([[b.rx*.62,-b.ry*.1],[b.rx*.92,-b.ry*.2],[b.rx*1.02,b.ry*.35],[b.rx*.86,b.ry*.92],[b.rx*.66,b.ry*.62]].map(B),K,{noline:1,ox:0,oy:0});
  h.shape(circ(-b.rx*.86,-b.ry*.02,b.rx*.1,b.ry*.26,7).map(B),K,{noline:1,ox:0,oy:0});
  [e0,e1].forEach((e,i)=>h.dot(...Hd([hx*(e[0]+.04),hy*(e[1]-.36)]),o.dot*(i?.9:1),o.dot*.7,K));
  h.shape(circ(hx*.44,hy*.5,hx*.3,hy*.24,9).map(Hd),K,{noline:1,ox:0,oy:0})}
function grinA(h,M){// v2.12 pitbull: the big wide happy grin, mouth open, tongue out, the corners curled up into the cheeks
  h.shape([[-25,3],[6,2],[2,15],[-7,20],[-18,17]].map(M),'#7A1F2E',{w:3.4,ox:0,oy:0,sc:1});
  h.shape([[-16,13],[-3,12],[-4,22],[-9,25],[-15,21]].map(M),'#FF6F9A',{w:2.4,ox:0,oy:0,sc:1,amp:.4});// the tongue that hangs out of the mouth gets its own line (25 Oct 2026)h.line([[-9.5,14],[-9.5,21]].map(M),2,'#C9406A');
  h.line([[-29,-3],[-25,3]].map(M),2.6,INK,.4);h.line([[9,-3],[6,2]].map(M),2.4,INK,.3)}
function ringA(h,s,L,HT,w){// v2.12 art fix: a pale crayon crease under each open eye on a dark head, so the face reads even at chip size (corso, stdpoodle)
  const f=L.face,m=f.eyes;if(/^(happy|closed|x)$/.test(m))return;const hx=s.head.rx,hy=s.head.ry,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],c=mix(s.hcol,W,.55);
  [[e0,s.eyes[0]],[e1,s.eyes[1]]].forEach(([e,r])=>{const [x,y]=HT([hx*e[0],hy*e[1]]),R=r+2.6,A=[];for(let i=0;i<=6;i++){const t=(10+i*26.7)*D2R;A.push([x+Math.cos(t)*R,y+Math.sin(t)*R*1.05])}h.line(A,w||2.4,c,.35)})}
function corsoFace(h,s,L,HT){// v2.12 art fix: on a black or dark coat the corso gets the pale eye rings and a pale lip line, so its face shows
  if(lum(s.hcol)>=.32)return;ringA(h,s,L,HT,1.9);
  if(!/^(smile|tongue)$/.test(L.face.mouth))return;const N=noseLocal(s),sf=s.head.rx/33,M=p=>HT([N[0]+p[0]*sf,N[1]+p[1]*sf]);
  h.line([[-16,7.5],[-9,13.5],[0,11.5],[4,6.5]].map(M),1.8,mix(s.hcol,W,.42),.3)}
SP.dobie={name:'Espresso',breed:'Doberman',personality:'A big softie in a sleek coat. Keeps watch, then wants a cuddle.',joke:'I am on guard. Please guard me with a blanket.',
  col:'#2B2628',hcol:'#2B2628',light:'#C8743A',dark:'#1D1A22',body:{x:108,y:126,rx:47,ry:22,lop:.04},head:{x:166,y:85,rx:29,ry:25},neck:1,
  legs:{h:-31,f:29,w:8.4,sock:'#C8743A'},ears:'drop',earS:.9,earRound:1,tail:'thin',tsc:1.1,eyes:[5.6,5.2],
  face:{eyes:'open',mouth:'smile',e0:[-.12,-.22],e1:[.4,-.26],nose:[1.62,.12],snout:1,snoutL:1.62,brow:'soft',browCol:'#D9A27A'},
  marks:(h,B,Hd,s)=>tanA(h,B,Hd,s,{dot:3.4})};
SP.corso={name:'Cannoli',breed:'Cane Corso',personality:'A calm, gentle guardian. Keeps an eye on the whole family.',joke:'I am very serious. Except when you scratch my ears.',
  col:'#363133',hcol:'#363133',light:'#57504F',dark:'#1D1A22',body:{x:106,y:132,rx:54,ry:29,sq:1},head:{x:168,y:94,rx:36,ry:31},sqHead:1,
  legs:{h:-33,f:31,w:12.2},ears:'drop',earS:.74,earRound:1,tail:'low',tsc:1.08,eyes:[5,4.6],faceFn:corsoFace,
  face:{eyes:'open',mouth:'smile',e0:[-.16,-.24],e1:[.36,-.28],nose:[1.24,.14],snout:3,snoutL:1.26,snoutD:.66,jowl:1,brow:'soft',browCol:'#CFC6C0',pupil:.66},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,M=maskCol(s);brindle(h,B,Hd,s);
   h.shape([[b.rx*.56,b.ry*.05],[b.rx*.98,-b.ry*.15],[b.rx*.94,b.ry*.8],[b.rx*.6,b.ry*.7]].map(B),s.light,{noline:1});
   h.shape([[-hx*.36,-hy*.4],[hx*.1,-hy*.56],[hx*.64,-hy*.5],[hx*.78,hy*.16],[hx*.12,hy*.36],[-hx*.38,hy*.08]].map(Hd),M,{noline:1,ox:0,oy:0});
   [[-.3,-.78],[.02,-.86]].forEach(q=>h.line([[hx*(q[0]-.12),hy*q[1]],[hx*q[0],hy*(q[1]-.07)],[hx*(q[0]+.12),hy*q[1]]].map(Hd),2.2,lum(s.hcol)<.32?mix(s.hcol,W,.3):PEN,.5))}};
SP.pitbull={name:'Peaches',breed:'Pit Bull',personality:'A wiggly, people-loving goofball. Every stranger is a new best friend.',joke:'My whole back half wags. I cannot stop it.',
  col:'#7E8898',hcol:'#7E8898',light:'#F2EEE6',dark:'#4E5664',body:{x:110,y:142,rx:45,ry:25,lop:.04},head:{x:164,y:103,rx:36,ry:29},neck:1,
  legs:{h:-29,f:27,w:11},ears:'rose',earRound:1,tail:'whip',tsc:.72,eyes:[6.6,6.2],
  face:{eyes:'open',mouth:'grin',grinA:1,e0:[-.22,-.16],e1:[.34,-.2],nose:[1.1,.18],snout:2,snoutL:1.12,snoutD:.66,pupil:.66,brow:'soft'},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=curlCol(s.col);brindle(h,B,Hd,s);
   h.shape([[b.rx*.5,-b.ry*.05],[b.rx*.86,-b.ry*.3],[b.rx*1.02,b.ry*.3],[b.rx*.84,b.ry*.95],[b.rx*.45,b.ry*.85]].map(B),s.light,{noline:1});
   h.line([[b.rx*.3,-b.ry*.6],[b.rx*.44,-b.ry*.15],[b.rx*.34,b.ry*.3]].map(B),2.4,K,.4);h.line([[-b.rx*.46,-b.ry*.62],[-b.rx*.6,-b.ry*.12],[-b.rx*.48,b.ry*.32]].map(B),2.4,K,.4);
   h.shape([[hx*.1,-hy*.96],[hx*.24,-hy*.96],[hx*.32,-hy*.1],[hx*.06,-hy*.1]].map(Hd),s.light,{noline:1});
   h.line([[-hx*.12,-hy*.66],[hx*.02,-hy*.74],[hx*.16,-hy*.66]].map(Hd),2,K,.4)}};
SP.minpin={name:'Jellybean',breed:'Miniature Pinscher',personality:'A tiny, fearless bundle of energy. Prances everywhere.',joke:'I am not small. Everything else is big.',
  col:'#B5522C',hcol:'#B5522C',light:'#DC8A56',dark:'#7A3418',body:{x:117,y:146,rx:32,ry:15,lop:.04},head:{x:157,y:116,rx:24,ry:20},neck:1,
  legs:{h:-20,f:19,w:5.6,sock:'#DC8A56'},ears:'drop',earS:.92,earRound:1,tail:'thin',tsc:.82,eyes:[6.6,6.2],
  face:{eyes:'open',mouth:'smile',e0:[-.16,-.2],e1:[.42,-.24],nose:[1.44,.12],snout:1,snoutL:1.44,pupil:.66,brow:'eager',browCol:'#D9A27A'},
  marks:(h,B,Hd,s)=>tanA(h,B,Hd,s,{dot:2.8})};
/* end v2.12 ART A */
/* v2.12 ART B: lab, malamute, chow, stdpoodle */
/* Their extras (tailFn: the lab's otter tail and the chow's curl; ruffFn: the chow's lion mane; faceFn: the chow's deep-set eyes and blue-black
   tongue) are new spec fields, so no older dog takes those branches. The malamute uses the v2.11 plume, plumeUp and light ruff; the standard
   poodle the v2.5 curls, curly ears, topknot and pom tail on a tall, leggy frame with the v2.11 neck */
function taperB(C,w0,w1,lump){// a tapered tail outline along the centre line C (tail-local px): w0 at the root, w1 at the tip, lump = a fluffy edge
  const n=C.length,lt=[],rt=[];C.forEach((p,i)=>{const t=i/(n-1),a=C[Math.max(0,i-1)],b=C[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,w=(w0+(w1-w0)*t)*(lump===2?(i%3===1?1.34:.78):lump?(i%2?1.16:.92):1);// lump 2: wet, a few pointed locks
   lt.push([p[0]-dy/m*w,p[1]+dx/m*w]);rt.push([p[0]+dy/m*w,p[1]-dx/m*w])});return lt.concat(rt.reverse())}
function otterTail(h,s,L,map,col){// lab: the otter tail, thick and round at the root, tapering to a blunt point, carried level
  const C=dense([[0,0],[-12,-5],[-24,-7],[-35,-6],[-43,-2]],false,4);
  h.shape(map(taperB(C,9.6,2.6)),col,{step:30,amp:.7,w:3.6});h.line(map([[-8,-1],[-19,-4],[-29,-4]]),2,curlCol(col),.3)}
function chowTail(h,s,L,map,col){// chow: a short fat curl lying on the back, a lumpy fluffy edge, two fur strokes
  const C=dense([[0,0],[-5,-16],[0,-30],[13,-37],[26,-34],[30,-24],[23,-18],[16,-22]],false,3.5);
  h.shape(map(s.wet?taperB(C,7.4,3.2,2):taperB(C,9.5,4.2,1)),col,{step:30,amp:.8,w:3.6});
  const K=curlCol(col);h.line(map([[-3,-8],[-3,-20],[5,-31]]),2.2,K,.4);h.line(map([[13,-31],[22,-29],[25,-23]]),2,K,.3)}
function chowRuff(h,s,L,HT){// chow: the lion mane, a big scalloped ring of fur round the whole head and under the chin, fur ticks on the rim
  const hx=s.head.rx,hy=s.head.ry,col=s.hcol,cl=q=>[q[0],Math.min(q[1],GY-1)],cx=-hx*.16,cy=hy*.24,rx=hx*1.4,ry=hy*1.36;
  h.shape((s.wet?wetPts(cx,cy,rx*1.06,ry*1.04,9,.26,.2):scallop(cx,cy,rx,ry,12,.16)).map(HT).map(cl),col,{step:30,amp:.8,w:3.6});h.crayon(rx*.9,ry*.9,q=>HT([cx+q[0],cy+q[1]]),col,5);
  const K=curlCol(col);[200,232,128,150,96].forEach(a=>{const t=a*D2R,x=cx+Math.cos(t)*rx*.86,y=cy+Math.sin(t)*ry*.86,u=[Math.cos(t),Math.sin(t)];
   h.line([[x-u[1]*3-u[0]*4,y+u[0]*3-u[1]*4],[x,y],[x+u[1]*3-u[0]*4,y-u[0]*3-u[1]*4]].map(HT).map(cl),2,K,.3)})}
const CHOW_TG='#4A4E8A',CHOW_TK='#26254A',CHOW_TGD='#7076C4',CHOW_TKD='#3A3C7C';// v2.12 art fix: the D pair is the same blue-black tongue a step lighter, for a black muzzle
function chowFace(h,s,L,HT,a0){// chow: the blue-black tongue (every coat, every mouth), then heavy fur lids over small deep-set eyes
  const bk=lum(s.hcol)<.32,dk=lum(s.hcol)<.52,TG=bk?CHOW_TGD:CHOW_TG,TK=bk?CHOW_TKD:CHOW_TK;// dark: black and blue coats
  for(let i=a0;i<h.acc.length;i++)if(h.acc[i].indexOf('#FF6F9A')>=0||h.acc[i].indexOf('#C9406A')>=0)h.acc[i]=h.acc[i].split('#FF6F9A').join(TG).split('#C9406A').join(TK);
  const f=L.face,m=f.eyes;if(/^(happy|closed|x)$/.test(m))return;
  const hx=s.head.rx,hy=s.head.ry,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],er=s.eyes,K=curlCol(s.hcol),lo=(m==='hope'?.5:m==='down'||m==='sad'?.05:.2)+(dk?.42:0);// a dark coat: the lids sit higher, so more eye shows
  [[e0,er[0]],[e1,er[1]]].forEach(([e,r])=>{const [x,y]=HT([hx*e[0],hy*e[1]]),ly=y-r*lo;
   h.acc.push(`<path d="M${R1(x-r-1.8)} ${R1(ly)}L${R1(x-r-1.8)} ${R1(y-r-3.2)}L${R1(x+r+1.8)} ${R1(y-r-3.2)}L${R1(x+r+1.8)} ${R1(ly)}Z" fill="${s.hcol}"/>`);
   h.line([[x-r-2.4,ly+.6],[x,ly-1],[x+r+2.4,ly+.6]],dk?2.6:3.2,bk?'#EDE6DE':dk?mix(s.hcol,W,.62):INK);h.line([[x-r*1.5,y-r*1.25],[x,y-r*1.9],[x+r*1.5,y-r*1.3]],2.2,K,.4);
   if(dk)h.line([[x-r-1.6,y+r*.7],[x,y+r+1.8],[x+r+1.6,y+r*.7]],1.8,mix(s.hcol,W,bk?.5:.6),.3)})}// and a pale under-eye crease
function spFace(h,s,L,HT,a0){// v2.12 art fix, stdpoodle on a dark coat (the Black starter): the smug half-lids hid the eyes, so the face is drawn again
  if(lum(s.hcol)>=.32)return;const f=L.face;// with open eyes and a raised light brow, then the pale eye rings: it reads in every pose and as a chip
  if(f.eyes==='smug'){h.acc.length=a0;drawFace(h,s,Object.assign({},L,{face:Object.assign({},f,{eyes:'open',brow:'curious'})}),HT)}
  ringA(h,s,L,HT)}
SP.lab={name:'Butter',breed:'Labrador Retriever',personality:'Friendly, food-loving and always ready for a swim.',joke:'Is it dinner? It feels like dinner.',
  col:'#F0CC84',hcol:'#F0CC84',light:'#F9E6B6',dark:'#D9A458',ear:'#D9A458',body:{x:108,y:140,rx:50,ry:27,lop:.03},head:{x:163,y:102,rx:31,ry:28},neck:1,
  legs:{h:-31,f:28,w:10.6},ears:'flop2',earS:.9,tail:'otter',tailFn:otterTail,eyes:[6,5.6],
  face:{eyes:'open',mouth:'tongue',e0:[-.14,-.18],e1:[.36,-.22],nose:[1.42,.12],snout:1,snoutL:1.42,brow:'soft',browCol:'#CFC6C0',look:[[.25,.1],[.25,.1]]},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=curlCol(s.col);
   h.shape([[b.rx*.52,-b.ry*.1],[b.rx*.88,-b.ry*.36],[b.rx*.93,b.ry*.5],[b.rx*.6,b.ry*.84],[b.rx*.4,b.ry*.42]].map(B),mix(s.light,s.col,.35),{noline:1,ox:0,oy:0});
   [[-.62,-.55],[-.2,-.7],[.22,-.62]].forEach(q=>h.line([[b.rx*q[0],b.ry*q[1]],[b.rx*(q[0]+.07),b.ry*(q[1]+.18)]].map(B),2,K,.3));
   h.line([[hx*.02,-hy*.62],[hx*.14,-hy*.52],[hx*.26,-hy*.62]].map(Hd),2,K,.3)}};
SP.malamute={name:'Maple',breed:'Alaskan Malamute',personality:'A big fluffy sled dog who talks back. Loves snow and digging.',joke:'Woo-woo. That means I disagree.',
  col:'#9C9AA4',hcol:'#9C9AA4',light:W,dark:'#5E5A68',body:{x:104,y:134,rx:56,ry:31,lop:.04},head:{x:164,y:96,rx:36,ry:31},
  legs:{h:-33,f:30,w:12.6,sock:W},ears:'prick',earS:.6,earRound:2,tail:'plume',plumeUp:1,tsc:1.14,ruff:1.12,ruffK:'light',eyes:[5.6,5.2],
  face:{eyes:'open',mouth:'tongue',e0:[-.16,-.14],e1:[.38,-.18],nose:[1.3,.12],snout:1,snoutL:1.3,brow:'soft',pupil:.74},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=s.dark;
   h.shape([[-b.rx*.92,-b.ry*.25],[-b.rx*.62,-b.ry*.98],[b.rx*.1,-b.ry*1.04],[b.rx*.66,-b.ry*.82],[b.rx*.5,-b.ry*.3],[-b.rx*.2,-b.ry*.4],[-b.rx*.7,-b.ry*.1]].map(B),mix(K,s.col,.45),{noline:1,ox:0,oy:-1});
   h.shape([[-b.rx*.75,b.ry*.42],[b.rx*.2,b.ry*.5],[b.rx*.82,b.ry*.05],[b.rx*1.02,b.ry*.3],[b.rx*.85,b.ry*.95],[-b.rx*.55,b.ry*.98]].map(B),s.light,{noline:1});
   [-.7,-.42,-.14,.14,.4].forEach((x,i)=>h.line([[b.rx*x,-b.ry*(.95-(i%2)*.04)],[b.rx*(x+.05),-b.ry*.62]].map(B),2.2,mix(K,s.col,.2),.4));
   h.shape([[-hx*.82,-hy*.42],[-hx*.42,-hy*.88],[hx*.12,-hy*1.0],[hx*.66,-hy*.78],[hx*.82,-hy*.36],[hx*.2,-hy*.5],[-hx*.4,-hy*.38]].map(Hd),mix(K,s.hcol,.4),{noline:1,ox:0,oy:0});
   h.shape([[-hx*.94,hy*.12],[-hx*.52,hy*.06],[-hx*.32,hy*.2],[hx*.0,hy*.06],[hx*.04,-hy*.32],[hx*.08,-hy*.9],[hx*.2,-hy*.9],[hx*.24,-hy*.32],[hx*.3,hy*.02],[hx*.6,hy*.06],[hx*.94,hy*.0],[hx*.96,hy*.5],[hx*.75,hy*.86],[hx*.1,hy*.98],[-hx*.62,hy*.82],[-hx*.9,hy*.5]].map(Hd),s.light,{noline:1,ox:0,oy:0})}};
SP.chow={name:'Bao',breed:'Chow Chow',personality:'A dignified fluffy lion with a blue tongue. Picks friends carefully.',joke:'I am not grumpy. This is just my face.',
  col:'#D2894A',hcol:'#D2894A',light:'#EBB477',dark:'#A9652E',fluff:1,hfluff:1,body:{x:110,y:146,rx:43,ry:27},head:{x:160,y:106,rx:30,ry:27},
  legs:{h:-27,f:25,w:11.8},ears:'prick',earS:.72,earRound:2,tail:'chowcurl',tailFn:chowTail,ruff:1,ruffFn:chowRuff,faceFn:chowFace,eyes:[4.4,4.2],
  face:{eyes:'open',mouth:'tongue',e0:[-.12,-.14],e1:[.38,-.18],nose:[1.2,.22],snout:2,snoutL:1.22,snoutD:.66,pupil:.8},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=curlCol(s.col);h.crayon(b.rx,b.ry,B,s.dark,7);
   [[-.6,-.42],[-.08,-.64],[.4,-.4],[-.7,.3],[.12,.45]].forEach(q=>{const x=q[0]*b.rx,y=q[1]*b.ry;h.line([[x-5,y-2],[x-2,y+3],[x+1,y-2],[x+4,y+3]].map(B),2.2,K,.4)});
   h.shape(circ(hx*.8,hy*.36,hx*.36,hy*.26,9).map(Hd),mix(s.light,s.hcol,.3),{noline:1,ox:0,oy:0})}};
SP.stdpoodle={name:'Madeleine',breed:'Standard Poodle',personality:'A tall, clever, curly athlete. Learns tricks before you teach them.',joke:'I am the big poodle. The small one is my cousin.',
  col:'#2B2430',hcol:'#2B2430',light:'#4A3F4E',dark:'#1D1A22',fluff:1,hfluff:1,body:{x:106,y:118,rx:44,ry:24},head:{x:160,y:74,rx:25,ry:24},neck:1,
  legs:{h:-28,f:25,w:7,pom:1},ears:'flopL',curlEar:1,topknot:1,tail:'pom',tsc:1.25,eyes:[5.6,5],faceFn:spFace,
  face:{eyes:'smug',mouth:'smile',e0:[-.1,-.16],e1:[.34,-.2],nose:[1.72,.12],snout:1,snoutL:1.72,tilt:-10,browCol:'#CFC6C0'},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,c=curlCol(s.col),c2=curlCol(s.hcol);
   [[-.66,-.34],[-.1,-.56],[.45,-.42],[.7,.05],[-.36,.28],[.24,.36],[-.84,.02],[.0,-.06]].forEach((q,i)=>h.line(spiral(b.rx*q[0],b.ry*q[1],.8,5,1.1,8,i*1.3).map(B),2.6,c,.7));
   [[-.52,-.42],[-.08,-.66],[-.62,.12],[-.28,.42]].forEach((q,i)=>h.line(spiral(hx*q[0],hy*q[1],.5,3.8,1.25,8,i*1.7).map(Hd),2,c2,.3))}};
/* end v2.12 ART B */
/* v2.12 ART C: schnauzer, westie, yorkie */
/* Their extras: tail 'carrot' (westie) and tanHead (yorkie: head and ears in the coat's tan, see coated) are new spec fields;
   the beard, the bushy brows, the fringe skirt, the chrysanthemum face and the topknot bow are drawn by their own marks */
const ccl=q=>[q[0],Math.min(q[1],GY-1)];// keep hanging hair off the ground (NaN stays NaN)
function ccFringe(h,P,col,n,amp){// a fringe of hair: P = closed outline (canvas px), filled, inked, a few strands inside
  h.shape(P,col,{step:30,amp:amp||.9,w:3.2});const K=curlCol(col),c=P.reduce((a,q)=>[a[0]+q[0]/P.length,a[1]+q[1]/P.length],[0,0]);
  for(let i=0;i<n;i++){const q=P[1+Math.floor(i*(P.length-2)/n)];if(q)h.line([[c[0]+(q[0]-c[0])*.2,c[1]+(q[1]-c[1])*.2],[c[0]+(q[0]-c[0])*.72,c[1]+(q[1]-c[1])*.72]],1.8,K,.3)}}
SP.schnauzer={name:'Muesli',breed:'Miniature Schnauzer',personality:'Bearded, bossy and very alert. Reports every leaf.',joke:'The beard is for wisdom. And soup.',
  col:'#9A9AA3',hcol:'#9A9AA3',light:'#E6E4E0',dark:'#4A4652',ear:'#4A4652',body:{x:112,y:146,rx:37,ry:19,sq:1},head:{x:160,y:108,rx:26,ry:22},neck:1,sqHead:1,
  legs:{h:-25,f:24,w:7.2,col:'#E6E4E0'},ears:'semi',earS:.78,earRound:1,tail:'sickle',tsc:.85,eyes:[5,4.6],
  face:{eyes:'open',mouth:'smile',e0:[-.1,-.06],e1:[.36,-.1],nose:[1.5,.08],snout:1,snoutL:1.5,pupil:.72},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,f=s.face,sl=f.snoutL||1.5,K=s.dark;
   h.crayon(b.rx,b.ry,B,K,8);// salt and pepper: dark ticks on the back, a silver fringe skirt under the belly
   [[-.72,-.5],[-.46,-.78],[-.18,-.56],[.1,-.8],[.36,-.58],[-.6,-.12],[-.05,-.22]].forEach(q=>h.line([[b.rx*q[0],b.ry*q[1]],[b.rx*(q[0]+.05),b.ry*(q[1]+.24)]].map(B),2.2,K,.4));
   const sk=[[b.rx*1.02,-b.ry*.15],[b.rx*1.0,b.ry*.55]];for(let i=0;i<=10;i++)sk.push([b.rx*(.9-1.62*i/10),b.ry*(i%2?1.2:1.0)]);
   const P=sk.concat([[-b.rx*.74,b.ry*.5],[b.rx*.1,b.ry*.42],[b.rx*.62,b.ry*.12]]).map(B).map(ccl);
   if(!isNaN(P[0][0])){h.shape(P,s.light,{noline:1,ox:0,oy:0,sc:1,own:1});h.line(P.slice(1,13),h.LW*.85,INK,.8);[3,6,9].forEach(i=>h.line([[P[i][0],P[i][1]-7],P[i]],1.8,curlCol(s.light),.3))}
   // the beard under the long muzzle (the muzzle box is drawn over its top) and the bushy brows
   ccFringe(h,[[hx*.36,hy*.3],[hx*(sl+.04),hy*.24],[hx*(sl+.18),hy*.7],[hx*(sl+.08),hy*1.3],[hx*(sl-.08),hy*1.04],[hx*(sl-.24),hy*1.42],[hx*(sl-.42),hy*1.1],[hx*(sl-.6),hy*1.38],[hx*(sl-.78),hy*1.04],[hx*.42,hy*1.14],[hx*.22,hy*.66]].map(Hd).map(ccl),s.light,5);
   const er=s.eyes;[f.e0||[-.1,-.04],f.e1||[.42,-.1]].forEach((e,i)=>{const x=hx*e[0],y=hy*e[1],r=er[i]*1.15;
    ccFringe(h,[[x-r*1.5,y-r*1.0],[x-r*1.8,y-r*1.85],[x-r*.8,y-r*1.6],[x-r*.4,y-r*2.3],[x+r*.45,y-r*1.7],[x+r*1.2,y-r*2.2],[x+r*1.9,y-r*1.4],[x+r*3.0,y-r*1.1],[x+r*1.2,y-r*.9]].map(Hd),s.light,0,.6)})}};
SP.westie={name:'Shortbread',breed:'West Highland White Terrier',personality:'A cheerful little white terrier. Digs first, asks later.',joke:'I was white this morning. I promise.',
  col:'#FBF8F1',hcol:'#FBF8F1',light:W,dark:'#E3D9C8',fluff:1,hfluff:1,body:{x:114,y:147,rx:37,ry:23},head:{x:158,y:110,rx:31,ry:29},
  legs:{h:-24,f:22,w:7.8},ears:'prick',earS:.92,earRound:1,earIn:1,tail:'carrot',eyes:[5.4,5],
  face:{eyes:'open',mouth:'smile',e0:[-.12,-.12],e1:[.34,-.16],nose:[.68,.22],pupil:.8},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=mix(s.dark,PEN,.3);h.crayon(b.rx,b.ry,B,mix(s.dark,PEN,.35),7);
   [[-.6,-.36],[-.1,-.6],[.45,-.34],[-.7,.34],[.15,.46]].forEach(q=>{const x=q[0]*b.rx,y=q[1]*b.ry;h.line([[x-5,y-2],[x-2,y+3],[x+1,y-2],[x+4,y+3]].map(B),2.2,K,.4)});
   // the chrysanthemum: little tufts all round the face, pointing out from the middle
   [-150,-120,-90,-60,-30,0,150,120,90].forEach((a,i)=>{const c=Math.cos(a*D2R),n=Math.sin(a*D2R),r0=.62+(i%2)*.06;
    h.line([[hx*.12+c*hx*r0,hy*.05+n*hy*r0],[hx*.12+c*hx*(r0+.24)+n*2,hy*.05+n*hy*(r0+.24)-c*2],[hx*.12+c*hx*(r0+.3),hy*.05+n*hy*(r0+.3)]].map(Hd),2,K,.3)});
   h.line([[hx*.3,hy*.5],[hx*.5,hy*.66],[hx*.72,hy*.58]].map(Hd),2,K,.3)}};
SP.yorkie={name:'Toffee',breed:'Yorkshire Terrier',personality:'A tiny terrier with silky hair and a giant attitude.',joke:'I am in charge here. Please lift me onto the sofa.',
  col:'#617389',hcol:'#D9A35C',light:'#D9A35C',dark:'#3E4A5E',ear:'#D9A35C',tanHead:1,body:{x:118,y:151,rx:31,ry:16,lop:.04},head:{x:156,y:118,rx:24,ry:22},neck:1,// v2.12 neck fix (owner): the neck tube in every pose, the head floated over the body (pitbull, lab, schnauzer too, in their head-up poses)
  legs:{h:-20,f:19,w:5.4,col:'#D9A35C'},ears:'prick',earS:.84,earRound:1,tail:'sickle',tsc:.9,eyes:[5,4.6],// v2.12 art fix: smaller eyes and pupils (the head looked owl-like)
  face:{eyes:'open',mouth:'smile',e0:[-.2,-.12],e1:[.38,-.16],nose:[.88,.26],pupil:.6,brow:'curious'},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=mix(s.col,W,.32);
   hangHair(h,B,s,b.ry*1.4);// the long silky steel coat, parted along the back
   h.line([[-b.rx*.88,-b.ry*.5],[-b.rx*.35,-b.ry*.86],[b.rx*.25,-b.ry*.86],[b.rx*.6,-b.ry*.62]].map(B),2,K,.3);
   [[-.62,-.5],[-.22,-.62],[.2,-.56]].forEach(q=>h.line([[b.rx*q[0],b.ry*q[1]],[b.rx*(q[0]-.05),b.ry*(q[1]+.5)],[b.rx*(q[0]+.02),b.ry*(q[1]+.95)]].map(B),2,K,.4));
   // silky tan strands on the cheeks, the topknot and its little bow
   const T2=curlCol(s.hcol);[[-.5,.2,-.56,.7],[-.2,.5,-.2,.9],[.3,.62,.36,.98]].forEach(q=>h.line([[hx*q[0],hy*q[1]],[hx*(q[0]+q[2])/2+1.5,hy*(q[1]+q[3])/2],[hx*q[2],hy*q[3]]].map(Hd),2,T2,.3));
   h.shape(furR(s.wet,-hx*.1,-hy*.88,hx*.26,hy*.2,6,.22).map(Hd),s.hcol,{step:30,amp:.6,w:3});
   const k=[-hx*.1,-hy*1.06],BW='#E8325A';[-1,1].forEach(sd=>h.shape([k,[k[0]+sd*hx*.3,k[1]-hy*.17],[k[0]+sd*hx*.33,k[1]+hy*.13]].map(Hd),BW,{w:2.4,step:30,ox:0,oy:0,sc:1,amp:.4,closed:1}));
   {const c=Hd(k);h.dot(c[0],c[1],2.2,2,'#B81E44')}}};
/* end v2.12 ART C */
/* v2.12 ART D: bichon, maltese, shihtzu */
/* Their extras: topknot 3 (a gathered tuft with a little bow, drawn by knotD), the cotton puffs (puffD), the floor-length coat
   (hairD, in their own marks) and face hair. topknot 3 is a new value, so drawTopknot and dogHead take it for these three only */
function puffD(h,M,rx,ry,a0,a1,n,z,col,ink){// cotton bumps round an ellipse (local px, mapped by M): each a filled lump that covers the old outline, then its outer arc
  if(isNaN(M([0,0])[0]))return;
  for(let i=0;i<n;i++){const a=(a0+(a1-a0)*(n>1?i/(n-1):.5))*D2R,k=(h.wet?.95:1)+(i%2?.04:-.03),c=[Math.cos(a)*rx*k,Math.sin(a)*ry*k],zz=z*(i%3===1?1.12:.94)*(h.wet?.66:1);// wet: the cotton goes flat
   h.shape(circ(c[0],c[1],zz,zz,9).map(M),col,{noline:1,ox:0,oy:0,sc:1,own:1});
   const arc=[];for(let j=-3;j<=3;j++){const t=a+j*.42;arc.push([c[0]+Math.cos(t)*zz,c[1]+Math.sin(t)*zz])}h.line(arc.map(M),ink||3.3,INK,.7)}}
function hairD(h,B,s,col,o){// the floor-length coat, parted along the spine: silky hair falls from the sides of the body (o.up: how high it starts) to just above the ground (o.len: the longest it hangs, so a jump lifts it), a flared ragged hem
  const b=s.body,c=B([0,0]);if(isNaN(c[0]))return;const n=30,R=[],ok=[],e=B([10,0]),tilt=Math.max(0,-Math.atan2(e[1]-c[1],e[0]-c[0])/D2R-12)*.5;// sitting up: the hair also falls from the chest
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,p=B([Math.cos(a)*b.rx*.93,Math.sin(a)*b.ry*.6]);R.push(p);ok.push(p[1]>c[1]-b.ry*o.up*.6-tilt)}
  const st=ok.findIndex((v,i)=>v&&!ok[(i+n-1)%n]);if(st<0)return;const top=[];for(let i=0;i<n&&ok[(st+i)%n];i++)top.push(R[(st+i)%n]);
  if(top.length<3)return;
  const fl=GY-(o.gap||4),cx=(top[0][0]+top[top.length-1][0])/2,span=Math.abs(top[top.length-1][0]-top[0][0])||1;
  const yb=Math.min(fl,Math.max(...top.map(p=>p[1]))+b.ry*o.len),wt=s.wet,bot=top.map((p,i)=>{let y=Math.max(p[1]+4,Math.min(GY-1,wt?(i%3===1?yb+2:p[1]+(yb-p[1])*(i%3===0?.5:.7)):yb+(i%3===1?2.5:i%3===2?-1:0)));// wet: stuck-together strands, notched up between them
   if(s.expecting){const d=(p[0]-cx)/(span*.34);if(Math.abs(d)<1)y=Math.min(GY-1,y+4*Math.sqrt(1-d*d))}
   const f=Math.min(1,(y-p[1])/(b.ry*1.5));return[p[0]+(p[0]-cx)*(wt?.06:.18)*f+(wt?(i%3===1?.6:-.3):(i%2?1.6:-1.2)),y]});
  h.shape(top.concat(bot.slice().reverse()),col,{noline:1,ox:0,oy:0,sc:1,own:1});
  h.line([top[0]].concat(bot,[top[top.length-1]]),h.LW*.9,INK,1);
  const K=curlCol(col);top.forEach((t,i)=>{if(i%3!==1||i>top.length-3)return;const p=bot[i];if(p[1]-t[1]<10)return;h.line([[t[0],t[1]+4],[t[0]+(p[0]-t[0])*.5+(i%2?1.5:-1.5),t[1]+(p[1]-t[1])*.5],[p[0],p[1]-4]],2,K,.35)});
  if(s.expecting){const y=Math.min(GY-8,c[1]+b.ry*.3),A=[];// the round tummy shows as a low curve through the coat
   for(let i=0;i<=10;i++){const t=Math.PI*(.12+i/10*.76);A.push([cx+Math.cos(t)*span*.3,Math.min(GY-2,y+Math.sin(t)*b.ry*.85)])}h.line(A,h.LW*.75,INK,1)}}
function knotD(h,s,HT){// a little tuft gathered on the crown with a pink bow, the hair fanning out above it and flopping back (behind the skull outline, so only the top shows)
  const hx=s.head.rx,hy=s.head.ry,k=s.knotK||1,c=s.hcol,bw=Math.max(5,hx*.26),Y=-hy*(s.hfluff?1.2:1.1);
  const F=[[-hx*.3,-hy*.6],[-hx*.13,Y],[-hx*.38,Y-hy*.16*k],[-hx*.58,Y-hy*.34*k],[-hx*.44,Y-hy*.5*k],[-hx*.24,Y-hy*.64*k],[-hx*.02,Y-hy*.68*k],[hx*.18,Y-hy*.58*k],[hx*.3,Y-hy*.38*k],[hx*.16,Y-hy*.14*k],[hx*.11,Y],[hx*.28,-hy*.6]];
  h.shape(F.map(HT),c,{step:30,amp:.8,w:3.6});
  const K=curlCol(c);[[-.04,-.3,-.42],[.04,-.06,-.56],[.08,.18,-.44]].forEach(q=>h.line([[hx*q[0],Y-2],[hx*(q[0]+q[1])/2,Y+hy*q[2]*k*.55],[hx*q[1],Y+hy*q[2]*k]].map(HT),2,K,.3));
  const m=[0,Y+1],lp=sd=>[[0,0],[sd*bw*.5,-bw*.6],[sd*bw*1.2,-bw*.62],[sd*bw*1.15,bw*.52],[sd*bw*.5,bw*.42]];
  [-1,1].forEach(sd=>h.shape(lp(sd).map(q=>HT([m[0]+q[0],m[1]+q[1]])),'#FF6FA8',{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4}));
  const kc=HT(m);h.shape(circ(kc[0],kc[1],bw*.36,bw*.4,7),'#E8407E',{w:2.2,ox:0,oy:0,sc:1,closed:1,amp:.3})}
SP.bichon={name:'Meringue',breed:'Bichon Frise',personality:'A happy cotton ball who bounces everywhere.',joke:'Is this a haircut or a cloud? Yes.',
  col:'#FDFBF6',hcol:'#FDFBF6',light:W,dark:'#E4DCCD',fluff:1,hfluff:1,body:{x:114,y:146,rx:35,ry:27},head:{x:157,y:108,rx:31,ry:29},
  legs:{h:-20,f:19,w:7.4},ears:'flop2',earS:.78,earRound:3,tail:'plume',plumeUp:1,tsc:.78,eyes:[6.6,6.2],
  face:{eyes:'open',mouth:'smile',e0:[-.1,-.02],e1:[.4,-.06],nose:[.74,.3],pupil:.84,sweet:1},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K2=mix(s.dark,s.col,.15);h.crayon(b.rx,b.ry,B,mix(s.dark,PEN,.35),7);
   puffD(h,B,b.rx*.98,b.ry*.98,-160,-20,6,b.ry*.3,s.col);
   [[-.6,-.3],[-.15,-.5],[.35,-.35],[-.55,.3],[.1,.38],[.6,.2]].forEach((q,i)=>h.line(spiral(b.rx*q[0],b.ry*q[1],.5,2.6,1.1,7,i*1.4).map(B),1.8,K2,.3));
   puffD(h,Hd,hx*.98,hy*.98,-205,-15,7,hx*.27,s.hcol);
   [[-.5,-.48],[-.12,-.7],[.3,-.6]].forEach((q,i)=>h.line(spiral(hx*q[0],hy*q[1],.5,2.4,1.1,7,i*2).map(Hd),1.6,K2,.3))}};
SP.maltese={name:'Marshmallow',breed:'Maltese',personality:'A gentle little lap dog in a long white coat.',joke:'I do not walk. I float, elegantly.',
  col:'#FFFDF8',hcol:'#FFFDF8',light:W,dark:'#E6DDCE',body:{x:114,y:146,rx:37,ry:19,lop:.03},head:{x:159,y:112,rx:27,ry:25},
  legs:{h:-25,f:23,w:5.6},ears:'curtain',earS:.76,earRound:1,earSwing:62,topknot:3,knotK:.7,tail:'plume',plumeUp:1,tsc:.74,eyes:[6.4,6],
  face:{eyes:'open',mouth:'smile',e0:[-.1,-.08],e1:[.42,-.12],nose:[.94,.26],pupil:.8},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=mix(s.dark,PEN,.35);h.crayon(b.rx,b.ry,B,mix(s.dark,PEN,.35),7);hairD(h,B,s,s.col,{up:.3,len:1.25});
   [[-.75,-.5],[-.35,-.72],[.05,-.74],[.45,-.6]].forEach(q=>h.line([[b.rx*q[0],b.ry*q[1]],[b.rx*(q[0]-.04),b.ry*(q[1]+.5)],[b.rx*(q[0]+.01),b.ry*(q[1]+1.0)]].map(B),2,K,.4));
   [[.62,.5,.5,.86],[.82,.42,.86,.8]].forEach(q=>h.line([[hx*q[0],hy*q[1]],[hx*(q[0]+q[2])/2-1,hy*(q[1]+q[3])/2+1],[hx*q[2],hy*q[3]]].map(Hd),1.8,K,.3));
   h.line([[-hx*.5,-hy*.66],[-hx*.2,-hy*.86],[hx*.12,-hy*.8]].map(Hd),1.8,K,.3)}};
SP.shihtzu={name:'Wonton',breed:'Shih Tzu',personality:'A relaxed lap dog with a top-knot and big opinions about naps.',joke:'Top-knot up. Nap time down.',
  col:'#E0A458',hcol:'#E0A458',light:'#FFFBF2',dark:'#9A6430',hfluff:1,body:{x:114,y:147,rx:37,ry:21,lop:.03},head:{x:159,y:110,rx:29,ry:27},
  legs:{h:-25,f:23,w:6.4},ears:'curtain',earS:.74,earRound:1,earSwing:62,topknot:3,tail:'plume',plumeUp:1,tsc:.8,eyes:[7.8,7.6],
  face:{eyes:'open',mouth:'smile',e0:[-.2,-.14],e1:[.38,-.18],nose:[.52,.22],pupil:.66,brow:'soft'},
  marks:(h,B,Hd,s)=>{const b=s.body,hx=s.head.rx,hy=s.head.ry,K=curlCol(s.col),KL=curlCol(s.light);brindle(h,B,Hd,s);
   h.shape([[b.rx*.38,-b.ry*.1],[b.rx*.88,-b.ry*.5],[b.rx*1.02,b.ry*.3],[b.rx*.7,b.ry*.95],[b.rx*.3,b.ry*.7]].map(B),s.light,{noline:1});
   hairD(h,B,s,s.light,{up:.02,len:1.2});
   [[-.7,-.62],[-.3,-.8],[.1,-.76]].forEach(q=>h.line([[b.rx*q[0],b.ry*q[1]],[b.rx*(q[0]-.05),b.ry*(q[1]+.45)],[b.rx*q[0],b.ry*(q[1]+.9)]].map(B),2.2,K,.4));
   h.shape([[hx*.02,-hy*.98],[hx*.24,-hy*.98],[hx*.3,-hy*.25],[hx*.06,-hy*.25]].map(Hd),s.light,{noline:1,ox:0,oy:0});
   h.shape([[-hx*.12,hy*.28],[hx*.1,-hy*.06],[hx*.6,-hy*.04],[hx*.98,hy*.2],[hx*.9,hy*.78],[hx*.62,hy*1.3],[hx*.3,hy*1.42],[0,hy*1.24],[-hx*.2,hy*.8]].map(Hd),s.light,{w:3.2,step:30,amp:.8});
   [[.18,.62,.12,1.2],[.42,.7,.4,1.32],[.66,.62,.7,1.12]].forEach(q=>h.line([[hx*q[0],hy*q[1]],[hx*(q[0]+q[2])/2-1,hy*(q[1]+q[3])/2],[hx*q[2],hy*q[3]]].map(Hd),1.8,KL,.3));
   [[-.42,-.62],[-.14,-.8]].forEach((q,i)=>h.line([[hx*q[0],hy*q[1]],[hx*(q[0]-.1),hy*(q[1]+.3)]].map(Hd),2,K,.3))}};
/* end v2.12 ART D */
/* v2.21 ART A: dalmatian, bernese, aussie */
/* Natural ears and tails (no cropping, no docking: the Aussie gets its full tail). Their extras are new spec fields, so no older dog takes these
   branches: coatFn (a breed's own coat pass at the end of coated(): the aussie's merle marbling and white trim), earFn (marks inside an ear: the
   dalmatian's spots), legFn (marks on a leg: the dalmatian's spots), legs.toe (white feet: the bernese, the aussie's trim), bib (the white of the chest:
   the bernese ruff and muzzle, through ART B's face.snoutK; the aussie's collar), EARS_A.tri and EARS_A.dropD (the bernese's broad triangle ear, the
   dalmatian's high drop ear; their pivots sit inside the skull), faceFn (the aussie's pale eye creases on a dark head without copper), tail 'dal' (drawn by
   its tailFn), headShut (art fix: the head outline drawn closed, no crayon gap; on the white dalmatian a gap left a loose stub over the muzzle). The dalmatian uses ART B's ownWhite (its white ground: coat.white lays no white patches over the spots). Every colour fill stays inside its own outline: the marks are laid while
   the body, head, ear or tail part is open (h.part), so a spot or patch that reaches the edge is pinned inside the line */
EARS_A.tri=function(pr,E){// v2.21 bernese: a broad, soft triangle set high on the skull, hanging flat by the cheek, the tip rounded
  E.push({pts:pr([[-.3,-.98],[-.96,-.84],[-1.16,-.3],[-1.04,.16],[-.84,.12],[-.62,-.5]]),pivot:pr([[-.52,-.72]])[0],side:-1,flop:1});
  E.push({pts:pr([[.1,-1.02],[.66,-.98],[.84,-.6],[.74,-.2],[.56,-.26],[.34,-.72]]),pivot:pr([[.32,-.8]])[0],side:1,flop:1})};// the pivots sit inside the skull, so a turned or shrunk ear (the Astronaut Helmet) keeps its root on the head
EARS_A.dropD=function(pr,E){// v2.21 dalmatian: the v2.12 drop ear set high, its pivots inside the skull (a puppy's ear lying flat under the Astronaut Helmet stays on the head)
  E.push({pts:pr([[-.4,-.94],[-1.0,-.88],[-1.24,-.36],[-1.16,.32],[-.98,.42],[-.8,-.26]]),pivot:pr([[-.5,-.62]])[0],side:-1,flop:1,fold:[0,1]});
  E.push({pts:pr([[.04,-1.0],[.56,-1.02],[.8,-.72],[.74,-.4],[.58,-.42],[.3,-.74]]),pivot:pr([[.28,-.8]])[0],side:1,flop:1,fold:[0,1]})};
EARS_A.roseA=function(pr,E){// v2.21 art fix, aussie: a high-set triangle ear lifted clear of the skull, the top third folded forward (half-folded rose), behind the head like the collie's
  E.push({pts:pr([[-.82,-.46],[-.72,-1.12],[-.54,-1.36],[-.12,-1.2],[-.34,-1.1],[-.1,-.84]]),pivot:pr([[-.44,-.72]])[0],side:-1,fold:[1,4]});
  E.push({pts:pr([[.04,-.9],[.16,-1.18],[.36,-1.4],[.82,-1.14],[.56,-1.1],[.74,-.42]]),pivot:pr([[.42,-.72]])[0],side:1,fold:[1,4]})};
function aussieEar(h,s,e,p,HT){// the ear's own pale crayon rim just inside its outline (up the back edge, over the fold), so a dark ear reads on a dark head even at chip size
  if(!e.fold)return;let cx=0,cy=0;p.forEach(q=>{cx+=q[0]/p.length;cy+=q[1]/p.length});const c=s.ear||s.hcol,in_=q=>{const dx=cx-q[0],dy=cy-q[1],m=Math.hypot(dx,dy)||1,d=Math.min(2.6,m*.4);return[q[0]+dx/m*d,q[1]+dy/m*d]};
  h.line([p[0],p[1],p[2],p[3]].map(in_).map(HT),1.9,mix(c,W,lum(c)<.32?.5:.4),.3)}
const spotA=(h,M,x,y,r,col)=>h.shape(circ(x,y,r,r*.9,8,.16).map(M),col,{noline:1,ox:0,oy:0,famp:.5});// one round crayon spot, kept inside the open part
// dalmatian spots: [x, y] of the body or head (x rx, y ry), r in rx. A puppy has the first few only, a newborn none (real: they are born white, the spots come in from two weeks)
const DAL_B=[[-.62,-.42,.1],[-.2,-.12,.13],[.28,-.5,.1],[-.5,.3,.12],[.2,.36,.11],[.58,-.08,.08],[-.86,.1,.08],[.02,-.7,.08],[-.34,-.74,.07],[.5,.62,.07],[-.1,.68,.08],[.78,.3,.07],[-.72,.66,.06],[.66,-.56,.06],[.04,.14,.06],[-.94,-.36,.05]];
const DAL_H=[[-.56,-.44,.13],[-.66,.24,.1],[.0,-.8,.08],[.1,.34,.085],[-.24,.6,.08],[.66,-.62,.07],[-.3,-.86,.06],[.18,-.6,.065]];// v2.21 art fix: a cheek spot (a puppy has it too) and a forehead spot, so the face is spotty, not only the back of the skull
function dalMarks(h,B,Hd,s){const b=s.body,hx=s.head.rx,hy=s.head.ry,K=s.dark,n=s.pup===2?0:s.pup?6:DAL_B.length,m=s.pup===2?0:s.pup?4:DAL_H.length,z=s.pup?.86:1;
  DAL_B.slice(0,n).forEach(q=>spotA(h,B,b.rx*q[0],b.ry*q[1],b.rx*q[2]*z,K));DAL_H.slice(0,m).forEach(q=>spotA(h,Hd,hx*q[0],hy*q[1],hx*q[2]*z,K))}
function dalEar(h,s,e,p,HT){if(s.pup===2)return;// v2.21 art fix: a big dark spot over the tip of each ear and a small one by the crease (a puppy: the tip spot), pinned inside the ear's own outline,
  // so the white ear reads on the white head even at chip size
  let cx=0,cy=0;p.forEach(q=>{cx+=q[0]/p.length;cy+=q[1]/p.length});const K=s.dark,hx=s.head.rx,lp=(a,t)=>[cx+(a[0]-cx)*t,cy+(a[1]-cy)*t],tip=[(p[3][0]+p[4][0])/2,(p[3][1]+p[4][1])/2];
  h.part(1);{const c=lp(tip,1.05);spotA(h,HT,c[0],c[1],hx*(s.pup?.4:.46),K)}if(!s.pup){const c=lp(p[1],.42);spotA(h,HT,c[0],c[1],hx*.1,K)}h.part(0)}
function dalTail(h,s,L,map,col){// dalmatian: a long tail, thick at the root and tapering to a fine point, curved a little up; a few spots
  const C=dense([[0,0],[-11,-8],[-18,-21],[-20,-35],[-15,-48]],false,4),M=map(C),n=M.length,on=q=>q[1]>=GY-2.01;let P=M;
  if(M.filter(on).length*3>=n){// the tail lies on the ground (sit, ...): map() flattens it onto the ground line, so lay it there with its own width, the lower edge on the ground
   const r=map([[0,0],[4,0],[0,-4]]),k=Math.max(Math.hypot(r[1][0]-r[0][0],r[1][1]-r[0][1]),Math.hypot(r[2][0]-r[0][0],r[2][1]-r[0][1]))/4||1;
   P=M.map((q,i)=>on(q)?[q[0],GY-2-(5.6+(1.7-5.6)*i/(n-1))*k]:q);h.shape(taperB(P,5.6*k,1.7*k).map(q=>[q[0],Math.min(q[1],GY-2)]),col,{step:30,amp:.6,w:3.4})}
  else h.shape(map(taperB(C,5.6,1.7)),col,{step:30,amp:.6,w:3.4});
  if(s.pup===2)return;h.part(1);[[.3,2.3],[.62,1.8]].slice(0,s.pup?1:2).forEach(([t,r])=>{const p=P[Math.round(t*(n-1))];h.shape(circ(p[0],p[1],r,r*.9,7),s.dark,{noline:1,ox:0,oy:0,famp:.3})});h.part(0)}
function dalLeg(h,s,L,l){if(s.pup===2||!l.foot||l.raised&&!l.mid)return;// a spot or two down the leg (a puppy: one), small enough to sit inside the leg's own fill
  const C=[l.hip,l.mid||[(l.hip[0]+l.foot[0])/2+1,(l.hip[1]+l.foot[1])/2],l.foot],at=t=>t<.5?[C[0][0]+(C[1][0]-C[0][0])*t*2,C[0][1]+(C[1][1]-C[0][1])*t*2]:[C[1][0]+(C[2][0]-C[1][0])*(t-.5)*2,C[1][1]+(C[2][1]-C[1][1])*(t-.5)*2],r=l.w*.3;
  [[.42,1],[.72,.8]].slice(0,s.pup?1:(l.i%2?1:2)).forEach(([t,k])=>{const p=at(t+(l.i%2)*.08);h.acc.push('<ellipse cx="'+R1(p[0]+h.J(.4))+'" cy="'+R1(p[1])+'" rx="'+R1(r*k)+'" ry="'+R1(r*k*1.15)+'" fill="'+(l.near?s.dark:mix(s.dark,PEN,.2))+'"/>')})}
SP.dalmatian={name:'Sprinkles',breed:'Dalmatian',personality:'A spotty athlete who loves a long run and a crowd to show off to.',joke:'Yes, I have counted my spots. I lost count. Twice.',
  col:'#FBF8F2',hcol:'#FBF8F2',light:'#FFFFFF',dark:'#1D1A22',ownWhite:()=>{},body:{x:108,y:127,rx:48,ry:24,lop:.05},head:{x:166,y:87,rx:28,ry:24},neck:1,
  legs:{h:-31,f:29,w:8.4},legFn:dalLeg,headShut:1,ears:'dropD',earS:1,earRound:1,earFn:dalEar,tail:'dal',tailFn:dalTail,tsc:1.08,eyes:[5.8,5.4],
  face:{eyes:'open',mouth:'tongue',e0:[-.12,-.22],e1:[.4,-.26],nose:[1.6,.12],snout:1,snoutL:1.6,brow:'soft'},
  marks:dalMarks};
function berneseMarks(h,B,Hd,s){// tricolour: rust (light) on the cheeks, over the eyes, the forelegs and under the tail; always white: the blaze, the chest cross (and the ruff, feet and tail tip)
  const b=s.body,hx=s.head.rx,hy=s.head.ry,f=s.face,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],K=s.light,Wb=s.bib||W,F=mix(s.col,W,.3);
  h.shape([[b.rx*.46,b.ry*.28],[b.rx*.72,b.ry*.36],[b.rx*.86,b.ry*.92],[b.rx*.44,b.ry*.95]].map(B),K,{noline:1,ox:0,oy:0});
  h.shape(circ(-b.rx*.86,b.ry*.12,b.rx*.1,b.ry*.28,7).map(B),K,{noline:1,ox:0,oy:0});
  h.shape([[b.rx*.62,-b.ry*.58],[b.rx*.88,-b.ry*.5],[b.rx*1.02,b.ry*.1],[b.rx*.9,b.ry*.7],[b.rx*.74,b.ry*.62],[b.rx*.7,b.ry*.12]].map(B),Wb,{noline:1,ox:0,oy:0});
  [[-.62,-.5],[-.14,-.66],[.3,-.46],[-.66,.32],[-.08,.36]].forEach(q=>{const x=q[0]*b.rx,y=q[1]*b.ry;h.line([[x-5,y-2],[x-2,y+3],[x+1,y-2],[x+4,y+3]].map(B),2.2,F,.4)});
  [e0,e1].forEach((e,i)=>h.dot(...Hd([hx*(e[0]+.04),hy*(e[1]-.4)]),3.6*(i?.9:1),2.6,K));
  h.shape(circ(hx*.5,hy*.46,hx*.36,hy*.3,9).map(Hd),K,{noline:1,ox:0,oy:0});h.shape(circ(-hx*.3,hy*.62,hx*.22,hy*.2,8).map(Hd),K,{noline:1,ox:0,oy:0});
  h.shape([[hx*.06,-hy*.98],[hx*.24,-hy*.98],[hx*.3,-hy*.3],[hx*.5,hy*.06],[hx*.02,hy*.08],[hx*.1,-hy*.3]].map(Hd),Wb,{noline:1,ox:0,oy:0})}
SP.bernese={name:'Fondue',breed:'Bernese Mountain Dog',personality:'A big, gentle, fluffy friend. Happiest leaning on the people it loves.',joke:'I am not lying on your feet. I am keeping them warm.',
  col:'#2B2628',hcol:'#2B2628',light:'#C8743A',dark:'#1D1A1C',bib:W,fluff:1,bellyFl:1,hfluff:0,body:{x:104,y:134,rx:56,ry:31},head:{x:163,y:97,rx:35,ry:30},
  legs:{h:-33,f:30,w:12.6,sock:'#C8743A',toe:W},ears:'tri',earS:.92,earRound:1,tail:'brush',tsc:1.06,tailTip:W,ruff:1.02,ruffK:'bib',eyes:[5.4,5],
  face:{eyes:'open',mouth:'tongue',e0:[-.16,-.16],e1:[.36,-.2],nose:[1.3,.14],snout:1,snoutL:1.3,snoutK:'bib',brow:'soft',browCol:'#D9A27A',pupil:.7},
  marks:berneseMarks};
// aussie: the coat pass. White trim (coat.white, capped at 0.25 by the genes): a white collar (neck tube and ruff), chest, blaze and feet; none = the coat colour.
// Merle: the aussie draws its own marbling under the copper and white (the shared smudges would lie over them): torn patches in dark, a few half-dark and pale ones.
function aussieCoat(s,coat,o){const R=o.R;s.wt=o.white>0?1:0;if(!s.mixHead)s.ear=!o.merle&&lum(s.hcol)<.2?mix(s.hcol,W,.2):s.dark;// v2.21 art fix: a lighter ear on a black head (merle and red keep the dark ear)
  s.bib=s.wt?W:undefined;s.neckCol=s.wt?W:undefined;s.legs.toe=s.wt?W:undefined;s.tailTip=undefined;
  if(!o.merle){s.mrl=null;if(s.pat)s.pat={body:()=>{},head:s.mixHead?s.pat.head:()=>{}};return}
  const P=[];for(let i=0;i<13;i++)P.push({b:i<9,x:(R()-.5)*(i<9?1.5:1.0),y:(R()-.5)*(i<9?1.2:.9),rx:.12+R()*.12,ry:.16+R()*.16,k:i%4===3?2:i%3===2?1:0,a:R()*180});
  s.mrl=P;if(s.pat)s.pat={body:()=>{},head:s.mixHead?s.pat.head:()=>{}}}
function aussieMarks(h,B,Hd,s){const b=s.body,hx=s.head.rx,hy=s.head.ry,f=s.face,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],K=s.light,dk=s.dark||INK;
  if(s.mrl){const C=[dk,mix(s.col,dk,.5),mix(s.col,W,.42)];// merle: a pale base marbled with torn dark patches
    s.mrl.forEach(q=>{const M=q.b?B:Hd,rx=q.b?b.rx:hx,ry=q.b?b.ry:hy,x=q.b?q.x:q.x*.8-.2,y=q.b?q.y:q.y*.8-.3;
      h.shape(rotAbout(circ(rx*x,ry*y,rx*q.rx,ry*q.ry,9,.34),q.a,[rx*x,ry*y]).map(M),C[q.k],{noline:1,ox:0,oy:0});
      if(!q.k)h.shape(circ(rx*(x+q.rx*.9),ry*(y-q.ry*.5),rx*q.rx*.45,ry*q.ry*.5,7,.3).map(M),C[0],{noline:1,ox:0,oy:0})});
    h.crayon(b.rx,b.ry,B,mix(s.col,dk,.3),6)}
  h.shape([[b.rx*.44,b.ry*.36],[b.rx*.72,b.ry*.42],[b.rx*.82,b.ry*.92],[b.rx*.42,b.ry*.95]].map(B),K,{noline:1,ox:0,oy:0});// copper behind the forelegs and under the tail
  h.shape(circ(-b.rx*.86,b.ry*.14,b.rx*.1,b.ry*.26,7).map(B),K,{noline:1,ox:0,oy:0});
  if(s.wt)h.shape([[b.rx*.56,-b.ry*.72],[b.rx*.86,-b.ry*.6],[b.rx*1.02,b.ry*.05],[b.rx*.88,b.ry*.6],[b.rx*.7,b.ry*.5],[b.rx*.64,-b.ry*.1]].map(B),W,{noline:1,ox:0,oy:0});
  [e0,e1].forEach((e,i)=>h.dot(...Hd([hx*(e[0]+.04),hy*(e[1]-.4)]),3.2*(i?.9:1),2.3,K));// copper eyebrow dots and cheeks
  h.shape(circ(hx*.48,hy*.44,hx*.34,hy*.28,9).map(Hd),K,{noline:1,ox:0,oy:0});
  if(s.wt)h.shape([[hx*.12,-hy*.68],[hx*.22,-hy*.7],[hx*.25,-hy*.22],[hx*.34,hy*.04],[hx*.12,hy*.04],[hx*.14,-hy*.26]].map(Hd),W,{noline:1,ox:0,oy:0})}// a short, thin blaze (the bernese's runs wide to the crown)
function aussieFace(h,s,L,HT){if(lum(s.hcol)<.32&&lum(s.light)<.32)ringA(h,s,L,HT,1.9)}// a dark head with no copper (Black, Black and white): pale eye creases, so the face reads
SP.aussie={name:'Pavlova',breed:'Australian Shepherd',personality:'A clever, busy herder with a lot of ideas. Needs a job, any job.',joke:'I have herded the cushions. They are in a circle now. You are next.',
  col:'#2B2430',hcol:'#2B2430',light:'#C8743A',dark:'#1D1A22',ear:'#55505A',wt:1,bib:W,neckCol:W,body:{x:110,y:143,rx:43,ry:23,lop:.04},head:{x:164,y:104,rx:29,ry:26},neck:1,
  legs:{h:-27,f:24,w:9,sock:'#C8743A',toe:W},ears:'roseA',earS:.9,earRound:1,earFn:aussieEar,tail:'brush',tsc:.86,ruff:.96,ruffK:'bib',coatFn:aussieCoat,faceFn:aussieFace,eyes:[6.2,5.8],
  face:{eyes:'open',mouth:'smile',e0:[-.14,-.18],e1:[.38,-.22],nose:[1.38,.12],snout:1,snoutL:1.38,brow:'curious',browCol:'#CFC6C0'},
  marks:aussieMarks};
/* end v2.21 ART A */
/* v2.21 ART B: cavalier, jrt */
/* Their extras are new spec fields, so no older dog takes these branches: ownWhite (coated() hands the coat's white to the breed's own function as
   s.parti, with no white socks, dots or blaze), face.snoutK (the muzzle takes that spec colour: the Blenheim's white muzzle is its white neckCol),
   ears 'button' (in EARS_A: the Jack Russell's small ears folded forward) and tailFn (the cavalier's feathered tail, the Jack Russell's natural tail
   held up). The cavalier's long feathered ears are the v2.11 curtain ear with the v2.12 earSwing: they swing out behind in jump and shake and stay
   on the skull (earOn) */
const whB=s=>s.neckCol||(s.wet?wetC(W):W);// the parti white (a spec colour, so a wet coat lays it a shade darker too)
const inEB=(b,P,k=.95)=>dense(P,true,3).map(q=>{const r=Math.hypot(q[0]/b.rx,q[1]/b.ry);return r>k?[q[0]*k/r,q[1]*k/r]:q});// a body mark kept inside the body even with no part open (the expecting belly closes it); k: the clamp
const warmB=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));return v[0]-v[2]>80&&v[0]>=v[1]&&v[1]>=v[2]};// a red or cream coat (no tan points)
EARS_A.button=function(pr,E){// v2.21 jrt: a small V ear that lifts off the skull and folds forward at the crease, the tip pointing down toward the eye
  E.push({pts:pr([[-.66,-.8],[-.56,-1.06],[-.22,-1.1],[.02,-.78],[.0,-.44],[-.16,-.56],[-.42,-.76]]),pivot:pr([[-.38,-.92]])[0],side:-1,flop:1,fold:[1,3]});
  E.push({pts:pr([[.04,-.9],[.16,-1.1],[.52,-1.08],[.8,-.72],[.78,-.36],[.6,-.48],[.36,-.76]]),pivot:pr([[.3,-.94]])[0],side:1,flop:1,fold:[1,3]})};
function cavTail(h,s,L,map,col){// cavalier: carried happily, a little up, the long silky feathering hanging under it
  const c=(s.parti||0)>=.6?whB(s):col,wt=s.wet,C=dense([[0,0],[-10,-7],[-21,-11],[-32,-12],[-40,-9]],false,3.5),n=C.length,up=[],dn=[];
  C.forEach((p,i)=>{const t=i/(n-1),a=C[Math.max(0,i-1)],b=C[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,u=[-dy/m,dx/m],
   wu=4.6-t*2.4,wd=(wt?2.6+4.6*Math.sin(Math.PI*Math.min(1,t*1.08)):3+9.5*Math.sin(Math.PI*Math.min(1,t*1.08)))*(i%2?(wt?.8:1.1):(wt?1.2:.94));
   up.push([p[0]+u[0]*wu,p[1]+u[1]*wu]);dn.push([p[0]-u[0]*wd,p[1]-u[1]*wd])});
  h.shape(map(up.concat(dn.reverse())),c,{step:30,amp:.8,w:3.6});// the plume of silky feathering hanging under the tail
  const K=lum(c)<.32?mix(c,W,.32):mix(c,PEN,.3);h.line(map([[-12,-1],[-17,5]]),1.8,K,.3);h.line(map([[-23,-4],[-28,3]]),1.8,K,.3)}
function cavCoat(s,w){// cavalier: Blenheim and Tricolour are the parti coat (w 0.6: white with the colour in patches), Ruby and Black and tan the whole colours
  s.parti=w;s.tanPts=!warmB(s.col);s.face=Object.assign({},s.face);
  if(w>=.6){s.neckCol=W;s.legs.col=W;delete s.legs.sock;s.face.snoutK='neckCol';s.bellyK='neckCol';s.bodyShut=1}// art fix (new spec field bodyShut): the body outline closed, so no crayon gap shows the chestnut ground under the white
  else{delete s.bodyShut;delete s.neckCol;delete s.bellyK;delete s.legs.col;if(s.tanPts)s.legs.sock=s.light;else delete s.legs.sock;delete s.face.snoutK}}
function cavMarks(h,B,Hd,s){const b=s.body,hx=s.head.rx,hy=s.head.ry,f=s.face,pw=s.parti||0,Wc=whB(s),tan=s.tanPts,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1];
  const K=curlCol(s.col),KW=mix('#E3D9C8',PEN,.3),o={noline:1,ox:0,oy:0};
  if(pw>=.6){// white all over, the colour left as a saddle on the back and a patch over the rump (art fix: with the body part open the white runs out to the ink, pinned inside it, so no chestnut seam along the belly; expecting, the part is closed: clamped at .95)
   h.shape(inEB(b,[[b.rx*1.1,-b.ry*1.1],[b.rx*.4,-b.ry*1.1],[b.rx*.44,-b.ry*.56],[b.rx*.3,-b.ry*.16],[-b.rx*.04,-b.ry*.04],[-b.rx*.22,-b.ry*.42],[-b.rx*.26,-b.ry*1.1],[-b.rx*.5,-b.ry*1.1],
    [-b.rx*.46,-b.ry*.5],[-b.rx*.6,-b.ry*.02],[-b.rx*.86,b.ry*.2],[-b.rx*1.1,b.ry*.22],[-b.rx*1.1,b.ry*1.1],[b.rx*1.1,b.ry*1.1]],s.expecting?.95:1.1).map(B),Wc,o);
   [[.6,.3],[.1,.5],[-.4,.55]].forEach(q=>h.line([[b.rx*q[0],b.ry*q[1]],[b.rx*(q[0]-.03),b.ry*(q[1]+.26)]].map(B),1.8,KW,.3))}
  else if(pw>=.25)h.shape(circ(b.rx*.8,b.ry*.38,b.rx*.15,b.ry*.42,8).map(B),Wc,o);// a little white star on the chest
  if(tan){if(pw<.6)h.shape(inEB(b,[[b.rx*.6,-b.ry*.05],[b.rx*.94,-b.ry*.18],[b.rx*1.02,b.ry*.36],[b.rx*.84,b.ry*.9],[b.rx*.62,b.ry*.6]]).map(B),s.light,o);
   h.shape(circ(-b.rx*.86,b.ry*.02,b.rx*.1,b.ry*.24,7).map(B),s.light,o)}
  [[-.36,-.66],[.12,-.72]].forEach(q=>h.line([[b.rx*q[0],b.ry*q[1]],[b.rx*(q[0]+.04),b.ry*(q[1]+.16)],[b.rx*(q[0]+.01),b.ry*(q[1]+.3)]].map(B),2,K,.3));// the silky wave on the back
  // the head: the white blaze up between the eyes, the white muzzle, cheeks and chin, the chestnut "lozenge" on the crown
  if(pw>=.6){h.shape([[hx*.06,-hy*1.08],[hx*.22,-hy*1.08],[hx*.24,-hy*.5],[hx*.3,-hy*.02],[hx*.64,hy*.04],[hx*1.08,hy*.02],[hx*1.08,hy*1.08],[-hx*.34,hy*1.08],[-hx*.46,hy*.56],[-hx*.16,hy*.22],[hx*.02,-hy*.46]].map(Hd),Wc,o);
   h.shape(circ(hx*.14,-hy*.66,hx*.085,hy*.1,7).map(Hd),s.col,o)}
  if(tan){[e0,e1].forEach((e,i)=>h.shape(circ(hx*(e[0]+.03),hy*(e[1]-.42),hx*(i?.09:.1),hy*.07,7).map(Hd),s.light,o));
   h.shape(circ(-hx*.3,hy*.3,hx*.16,hy*.12,8).map(Hd),s.light,o)}}
SP.cavalier={name:'Scone',breed:'Cavalier King Charles Spaniel',personality:'A sweet little lap dog with soft feathered ears. Friends with everyone.',joke:'My ears are not hair. They are a gentle hug for my face.',
  col:'#C8642E',hcol:'#C8642E',light:'#E8A06A',dark:'#8A3E1C',neckCol:W,bellyK:'neckCol',bodyShut:1,parti:.6,ownWhite:cavCoat,body:{x:114,y:147,rx:37,ry:21,lop:.03},head:{x:160,y:109,rx:28,ry:26},
  legs:{h:-25,f:23,w:6.8,col:W},ears:'curtain',earS:.8,earRound:1,earSwing:62,tail:'feather',tailFn:cavTail,eyes:[7.6,7.2],
  face:{eyes:'open',mouth:'smile',e0:[-.16,-.12],e1:[.38,-.16],nose:[1.2,.2],snout:1,snoutL:1.2,snoutD:.58,snoutK:'neckCol',pupil:.8,brow:'soft',browCol:'#D9A27A',sweet:1},
  marks:cavMarks};
function jrtTail(h,s,L,map,col){// jack russell: a natural tail, carried straight up, thick at the root
  const C=dense([[0,0],[-3,-10],[-3,-21],[1,-31]],false,4);h.shape(map(taperB(C,s.wet?4.8:5.6,2.4)),col,{step:30,amp:.7,w:3.6});h.line(map([[-1,-6],[-2,-16]]),1.8,mix('#E3D9C8',PEN,.3),.3)}
function jrtFace(h,s,L,HT){// on black patches: a pale crayon crease round each open eye, so the face reads even at chip size
  if(lum(s.dark||W)>=.32)return;const f=L.face;if(/^(happy|closed|x)$/.test(f.eyes))return;const hx=s.head.rx,hy=s.head.ry,c=mix(s.dark,W,.55);
  [[f.e0||[-.1,-.04],s.eyes[0]],[f.e1||[.42,-.1],s.eyes[1]]].forEach(([e,r])=>{const [x,y]=HT([hx*e[0],hy*e[1]]),R=r+2.4,A=[];for(let i=0;i<=8;i++){const t=(15+i*18.75)*D2R;A.push([x+Math.cos(t)*R,y+Math.sin(t)*R*1.05])}h.line(A,1.9,c,.3)})}
function jrtCoat(s,w){s.parti=w}// always white with patches (the patches grow a little on a mix with less white)
function jrtMarks(h,B,Hd,s){const b=s.body,hx=s.head.rx,hy=s.head.ry,f=s.face,K=s.dark,pw=s.parti===undefined?.6:s.parti,big=pw<.6?1.3:1,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1];
  const o={noline:1,ox:0,oy:0},tan=lum(s.light)<.9,KW=mix('#E3D9C8',PEN,.3);
  // a patch over the back by the tail and a little one on the shoulder; short white coat ticks
  h.shape(inEB(b,circ(-b.rx*.5,-b.ry*.5,b.rx*.36*big,b.ry*.6*big,10,.12)).map(B),K,o);h.shape(inEB(b,circ(b.rx*.3,-b.ry*.74,b.rx*.14*big,b.ry*.26*big,8)).map(B),K,o);
  [[.55,.1],[.1,.35],[-.5,.45]].forEach(q=>{const x=q[0]*b.rx,y=q[1]*b.ry;h.line([[x-3,y-1],[x-1,y+2],[x+1,y-1],[x+3,y+2]].map(B),1.8,KW,.3)});
  // the head: the colour over the ears and both eyes, a white blaze up the middle, a white muzzle; tan eyebrow dots and cheeks on the tricolour
  h.shape([[-hx*1.08,-hy*1.08],[hx*.04,-hy*1.08],[hx*.06,-hy*.46],[-hx*.02,hy*.12],[-hx*.36,hy*.34],[-hx*1.08,hy*.36]].map(Hd),K,o);
  h.shape(circ(hx*(e1[0]+.06),hy*(e1[1]-.06),hx*.3,hy*.34,10).map(Hd),K,o);
  if(tan){[e0,e1].forEach((e,i)=>h.shape(circ(hx*(e[0]+.03),hy*(e[1]-.42),hx*(i?.1:.11),hy*.085,7).map(Hd),s.light,o));h.shape(circ(-hx*.34,hy*.16,hx*.14,hy*.12,8).map(Hd),s.light,o)}}
SP.jrt={name:'Pickle',breed:'Jack Russell Terrier',personality:'A small dog with an enormous amount of bounce. Digs, jumps and never stops.',joke:'I am not hyper. I am just ready. For everything. Right now.',
  col:'#FBF8F2',hcol:'#FBF8F2',light:'#E0A050',dark:'#C97A32',ear:'#C97A32',ownWhite:jrtCoat,body:{x:114,y:148,rx:35,ry:20,lop:.03},head:{x:157,y:113,rx:26,ry:23},
  legs:{h:-24,f:22,w:7},ears:'button',earRound:1,earSwing:40,tail:'jrt',tailFn:jrtTail,faceFn:jrtFace,eyes:[5.8,5.4],
  face:{eyes:'open',mouth:'tongue',e0:[-.12,-.16],e1:[.36,-.2],nose:[1.38,.12],snout:2,snoutL:1.38,snoutD:.56,pupil:.74,brow:'eager'},
  marks:jrtMarks};
/* end v2.21 ART B */
const KEYS=['shiba','corgi','golden','dachs','husky','mutt','chihuahua','pug','greyhound','beagle','poodle','collie','samoyed','frenchie','akita','spitz','pom','afghan','dane','mastiff','gsd',
  'dobie','corso','pitbull','minpin','lab','malamute','chow','stdpoodle','schnauzer','westie','yorkie','bichon','maltese','shihtzu',
  'dalmatian','bernese','aussie','cavalier','jrt'];// v2.12: fourteen appended (V212.md 2); v2.21 ART A and B: five more (V221.md 2)
const NEWK=/^(poodle|collie|samoyed|frenchie|akita|spitz|pom|afghan|dane|mastiff|gsd|dobie|corso|pitbull|minpin|lab|malamute|chow|stdpoodle|schnauzer|westie|yorkie|bichon|maltese|shihtzu|dalmatian|bernese|aussie|cavalier|jrt)$/;
/* v2.13 neck fix (owner: "Make sure the head is stick to the body"; V213.md 5): the old breeds whose head floated off the body in a few poses.
   Per breed, per pose: [dx, dy] moves the head (canvas px, before its tilt) and the pose draws the neck tube, as the neck:1 breeds do in every pose.
   Adults only (spec field nfix; puppies and newborns keep their big heads on the body as they were). Every other pose of these breeds is unchanged.
   game/v212_neck_check.js finds the list: a frame floats when the skull does not touch the body and most of the neck's place is empty paper. */
const NECKFIX={
  shiba:{yawn:[0,0],idle:[0,0],walk:[0,0],pet:[0,0],dirty:[0,0],happy:[0,0],speak:[0,0],howl:[0,0],leglift:[0,0],shake:[0,0]},
  husky:{walk:[0,0],dirty:[0,0],idle:[0,0],speak:[0,0],happy:[0,0],leglift:[0,0],howl:[0,0]},
  mutt:{happy:[0,0],dirty:[0,0],idle:[0,0],speak:[0,0],leglift:[0,0],walk:[0,0]},
  chihuahua:{pet:[0,0],beg:[0,0],squat:[0,0],dance:[0,0],idle:[0,0],walk:[0,0],dirty:[0,0],scratch:[0,0],happy:[0,0],speak:[0,0],howl:[-3,7],leglift:[0,0],yawn:[0,0],shake:[0,0],paw:[0,0]},
  pug:{howl:[0,0],speak:[0,0],happy:[0,0],shake:[0,0]},
  dachs:{shake:[0,0],scratch:[0,0]},
  beagle:{shake:[0,0],happy:[0,0],speak:[0,0],howl:[0,0]},
  collie:{howl:[-2,3]},
  westie:{howl:[0,0]},
  maltese:{scratch:[0,0],dance:[0,0],happy:[0,0],speak:[0,0],shake:[0,0]},
  cavalier:{shake:[0,0],dance:[0,0],dirty:[0,0],happy:[0,0],idle:[0,0],paw:[0,0],speak:[0,0]},// v2.21 ART B
  jrt:{idle:[0,0],happy:[0,0],pet:[0,0],walk:[0,0],dirty:[0,0],shake:[0,0],beg:[0,0],squat:[0,0],leglift:[0,0],paw:[0,0],speak:[0,0],dance:[0,0],scratch:[0,0],yawn:[0,0],howl:[0,0]}};
Object.keys(NECKFIX).forEach(k=>{SP[k].nfix=NECKFIX[k]});

/* ---------- pose -> rig layout ---------- */
function layout(s,pose,k,aOv){
  const b=s.body,hd=s.head,L={pose,k,face:{...s.face},ears:'norm',tailA:0,tailS:1,blush:0,hearts:0,zz:0,stink:0,mud:0,tear:0};
  L.bT={x:b.x,y:b.y,a:0};L.hT={x:hd.x,y:hd.y,a:0};
  const rel=[hd.x-b.x,hd.y-b.y];
  if(s.face.tilt&&(pose==='idle'||pose==='dirty'||pose==='walk'))L.hT.a=s.face.tilt;
  let legMode='stand',swing=null,kick=-1,lift=0;
  switch(pose){
   case 'happy':L.face.eyes='open';L.face.mouth=s.face.mouth==='grin'?'grin':'tongue';L.tailA=25;L.ears='perk';L.hearts=2;L.hT.a=-7;L.hT.y-=3;break;
   case 'pet':L.face.eyes='happy';L.face.mouth=s.face.mouth==='grin'?'grin':'tongue';L.blush=1;L.hearts=2;L.hT.a=-12+[0,5,-4][k];L.bT.a=[-2,2,-1][k];L.tailA=[18,34,8][k];kick=0;L.kick=[[-16,-18],[-6,-6],[-22,-26]][k];L.ears='perk';L.wiggle=1;break;
   case 'eat':{L.ears='eat';L.face.eyes='down';L.face.mouth='chew';L.tailA=8;L.bT.a=5;eatHead(s,L);break}
   case 'sleep':L.face.eyes='closed';L.face.mouth='sleep';L.ears='sleep';L.tailA=-100;L.zz=1;legMode='lie';
     L.bT.y=GY-b.ry*(s.fluff?1.02:.86);L.tailS=.75;L.bT.x=b.x-(b.long?4:8);L.hT.x=L.bT.x+b.rx*.92+hd.rx*.3;L.hT.y=GY-hd.ry*.8;L.hT.a=6;break;
   case 'walk':swing=[1,0,-1][k];L.lift=k===1;L.bT.y+=[0,-3,0][k];L.hT.y+=[0,-4,1][k];L.tailA=[14,26,-4][k];L.face.eyes=s.face.eyes==='smug'?'smug':'open';L.face.mouth=s.face.mouth==='o'?'smile':s.face.mouth;break;
   case 'jump':legMode='splay';{const lift=s.fluff?26:b.long?36:34;L.bT.y-=lift;L.hT.y-=lift+10;L.bT.x+=b.long?8:0;L.hT.x+=b.long?6:5}L.bT.a=b.long?-9:-12;L.hT.a=-14;L.speed=1;L.ears='fly';L.tailA=30;L.face.eyes='open';L.face.mouth='open';break;
   case 'sit':{legMode='sit';const a=aOv??(b.long?-30:b.deep?-52:-34);if(b.deep)L.gfold=1;L.bT.a=a;if(b.long){L.bT.sx=.58;L.scrunch=1}const rear=[-b.rx*.72,b.ry*.62],rq=rot(rear,a);const R=[b.x-b.rx*(b.long?.2:.45),GY-3];L.bT.x=R[0]-rq[0];L.bT.y=R[1]-rq[1];
     {const BT=T(L.bT);let my=-1e9;bodyPts(s).forEach(p=>{const q=BT(p);if(q[1]>my)my=q[1]});if(my>GY-1)L.bT.y-=my-(GY-1)}
     const hq=rot([rel[0]*(L.bT.sx||1),rel[1]],a*.55);L.hT.x=L.bT.x+hq[0]+4-(b.long?14:0);L.hT.y=L.bT.y+hq[1]-2-(b.long?8:0);L.tailA=-70;L.face.mouth=s.face.mouth==='o'?'smile':s.face.mouth;if(L.gfold)gfoldHead(s,L,rel,a);break}
   case 'beg':{legMode='beg';L.face.eyes='hope';L.face.mouth=s.face.mouth==='o'||s.face.mouth==='smirk'?'smile':s.face.mouth==='grin'?'grin':'smile';L.ears='perk';L.hope=1;const a=b.long?-48:b.deep?-66:-58;if(b.deep)L.gfold=1;L.bT.a=a;if(b.long){L.bT.sx=.58;L.scrunch=1}const rear=[-b.rx*.72,b.ry*.62],rq=rot(rear,a);const R=[b.x-b.rx*(b.long?.2:.45),GY-3];L.bT.x=R[0]-rq[0];L.bT.y=R[1]-rq[1];
     {const BT=T(L.bT);let my=-1e9;bodyPts(s).forEach(p=>{const q=BT(p);if(q[1]>my)my=q[1]});if(my>GY-1)L.bT.y-=my-(GY-1)}
     const hq=rot([rel[0]*(L.bT.sx||1),rel[1]],a*.55);L.hT.x=L.bT.x+hq[0]+4-(b.long?14:0);L.hT.y=L.bT.y+hq[1]-2-(b.long?8:0);L.tailA=-70;L.face.mouth=s.face.mouth==='o'?'smile':s.face.mouth;if(L.gfold)gfoldHead(s,L,rel,a);break}
   case 'sad':L.face.eyes='sad';L.face.mouth='frown';L.ears='droop';L.tear=1;L.tailA=-80;L.tailS=.85;L.hT.y+=11;L.hT.x-=2;L.hT.a=10;break;
   case 'dirty':L.mud=1;L.stink=1;break;
   case 'sniff':{legMode='sniff';L.face.eyes='down';L.face.mouth='smile';L.ears='perk';L.tailA=-8;L.tailS=1.05;L.bT.a=6;
     const N=noseLocal(s),q=rot(N,26);L.hT.a=26;L.hT.x=hd.x+6;L.hT.y=Math.min(176-q[1]+2,GY-3-hd.ry);L.sniffFx=1;break}
   case 'yawn':case 'howl':{legMode='sit';const a=aOv??(b.long?-30:-34);L.bT.a=a;if(b.long){L.bT.sx=.58;L.scrunch=1}const rear=[-b.rx*.72,b.ry*.62],rq=rot(rear,a);const R=[b.x-b.rx*(b.long?.2:.45),GY-3];L.bT.x=R[0]-rq[0];L.bT.y=R[1]-rq[1];
     {const BT=T(L.bT);let my=-1e9;bodyPts(s).forEach(p=>{const q=BT(p);if(q[1]>my)my=q[1]});if(my>GY-1)L.bT.y-=my-(GY-1)}
     const hq=rot([rel[0]*(L.bT.sx||1),rel[1]],a*.55);L.hT.x=L.bT.x+hq[0]+4-(b.long?14:0);L.hT.y=L.bT.y+hq[1]-2-(b.long?8:0);L.tailA=-70;L.face.eyes='closed';
     if(pose==='yawn'){L.face.mouth='yawn';L.hT.a=-8+[0,-3,0][k];L.ears='norm';L.yawnFx=1}else{L.face.mouth='howl';L.hT.a=-50+[0,-3,2][k];L.hT.y-=8;L.hT.x-=4;L.ears='perk';L.howlFx=1}break}
   case 'paw':case 'scratch':{legMode=pose;const a=aOv??(b.long?-30:-34);L.bT.a=a;if(b.long){L.bT.sx=.58;L.scrunch=1}const rear=[-b.rx*.72,b.ry*.62],rq=rot(rear,a);const R=[b.x-b.rx*(b.long?.2:.45),GY-3];L.bT.x=R[0]-rq[0];L.bT.y=R[1]-rq[1];
     {const BT=T(L.bT);let my=-1e9;bodyPts(s).forEach(p=>{const q=BT(p);if(q[1]>my)my=q[1]});if(my>GY-1)L.bT.y-=my-(GY-1)}
     const hq=rot([rel[0]*(L.bT.sx||1),rel[1]],a*.55);L.hT.x=L.bT.x+hq[0]+4-(b.long?14:0);L.hT.y=L.bT.y+hq[1]-2-(b.long?8:0);L.tailA=-70;
     if(pose==='paw'){L.face.eyes='open';L.face.mouth=s.face.mouth==='o'||s.face.mouth==='smirk'?'smile':s.face.mouth;L.ears='perk';L.hT.a=-6}
     else{L.face.eyes='happy';L.face.mouth=s.face.mouth==='grin'?'grin':'smile';L.blush=1;L.hT.a=14+[0,4,-2][k];L.hT.x-=3;L.itch=1}break}
   case 'down':legMode='down';L.face.eyes='open';L.face.mouth=s.face.mouth==='o'?'smile':s.face.mouth;L.ears='perk';L.tailA=-20;L.tailS=.85;
     L.bT.y=GY-b.ry*(s.fluff?.95:.8);L.bT.x=b.x-(b.long?2:6);L.hT.x=L.bT.x+b.rx*.8+hd.rx*.25;L.hT.y=L.bT.y-b.ry*.4-hd.ry*.75;break;
   case 'rollover':legMode='roll';L.face.eyes='happy';L.face.mouth=s.face.mouth==='grin'?'grin':'tongue';L.ears='flat';L.tailA=30+[0,12,-6][k];L.blush=1;
     L.bT.sy=-1;L.bT.y=GY-b.ry*(s.fluff?.95:.85)-2;L.bT.x=b.x-(b.long?0:6)+[0,2,-2][k];L.hT.a=150;L.hT.x=L.bT.x+b.rx*.85+hd.rx*.35;L.hT.y=GY-hd.ry*1.0-2;L.wig=1;break;
   case 'playdead':legMode='dead';L.face.eyes='x';L.face.mouth='dead';L.ears='flat';L.tailA=-100;L.tailS=.8;
     L.bT.y=GY-b.ry*(s.fluff?1.0:.86);L.bT.x=b.x-(b.long?10:14);L.hT.a=s.face.snoutL?14:60;L.hT.x=L.bT.x+b.rx*.9+hd.rx*.45;L.hT.y=s.face.snoutL?GY-hd.ry*1.1:GY-hd.rx*.95;L.dead=1;break;
   case 'speak':L.face.eyes='open';L.face.mouth='bark';L.ears='perk';L.hT.a=-12+[0,-4,2][k];L.hT.y-=4+[0,2,0][k];L.tailA=26;L.woof=1;break;
   case 'dance':{legMode='dance';L.face.eyes='happy';L.face.mouth=s.face.mouth==='grin'?'grin':'tongue';L.ears='perk';const a=(b.long?-52:-64)+[0,6,-6][k];L.bT.a=a;if(b.long){L.bT.sx=.62;L.scrunch=1}
     const rear=[-b.rx*.72,b.ry*.3],rq=rot([rear[0]*(L.bT.sx||1),rear[1]],a);const R=[b.x-b.rx*(b.long?.15:.35)+[0,4,-4][k],GY-(aOv??24)];L.bT.x=R[0]-rq[0];L.bT.y=R[1]-rq[1];
     const hq=rot([rel[0]*(L.bT.sx||1),rel[1]],a*.6);L.hT.x=L.bT.x+hq[0]-(b.long?16:4);L.hT.y=L.bT.y+hq[1]-4;L.hT.a=[0,-10,10][k];L.tailA=-40;L.danceFx=1;break}
   case 'bow':legMode='bow';L.face.eyes='open';L.face.mouth=s.face.mouth==='grin'?'grin':'tongue';L.ears='perk';L.bT.a=b.long?9:16;L.bT.y+=2;L.tailA=34+[0,18,-10][k];L.hT.y=GY-hd.ry*1.05-6;L.hT.x+=6;L.hT.a=-10;L.wiggle=0;L.wagFx=1;break;
   case 'squat':legMode='squat';L.face.eyes='strain';L.face.mouth='tight';L.ears='norm';L.tailA=38;L.bT.a=s.pup===1&&b.long?-8:-14;L.bT.y+=b.long?3:6;L.bT.x+=2;L.hT.y+=2;L.hT.a=-4;L.sweat=1;L.blush=0;L.shy=1;break;
   case 'leglift':legMode='lift';L.face.eyes='whistle';L.face.mouth='whistle';L.tailA=12;L.bT.a=3;L.hT.a=-10;L.hT.y-=2;L.notes=1;break;
   case 'crouch':{legMode='crouch';L.ears='flat';L.face.eyes='open';L.face.mouth=s.face.mouth==='o'?'o':'smile';L.tailA=-60;L.tailS=.8;{const sy=s.fluff?.52:b.long?.62:.8;L.bT.sy=sy;L.bT.y=GY-6-b.ry*sy;}L.hT.y=GY-3-hd.ry*(s.fluff?.85:.95);L.hT.x=hd.x+8;L.hT.a=6;L.speed=0;L.duck=1;break}
   case 'shake':L.face.eyes='closed';L.face.mouth='smile';L.ears='fly';L.hT.a=[-16,14,-6][k];L.bT.a=[5,-5,2][k];L.hT.x+=[-3,3,0][k];L.tailA=[30,-20,10][k];L.spray=1;break;
   case 'cold':L.face.eyes='sad';L.face.mouth='frown';L.ears='droop';L.tailA=-90;L.tailS=.7;{const j=[-2,2,-1][k];L.bT.x+=j;L.hT.x+=j*1.5;L.bT.y+=3;L.hT.y+=8;L.hT.a=6}L.snow=1;L.blueNose=1;L.shiver=1;break;
   case 'hot':L.face.eyes='sad';L.face.mouth='pant';L.ears='droop';L.tailA=-60;L.tailS=.85;L.hT.y+=8;L.hT.a=8;L.heat=1;L.bT.y+=2;break;
   case 'dig':{legMode='dig';L.face.eyes='down';L.face.mouth='open';L.ears='perk';L.tailA=34;L.bT.a=b.long&&s.pup?7:12;
     const N=noseLocal(s),q=rot(N,28);L.hT.a=28;L.hT.x=hd.x+4;L.hT.y=Math.min(hd.y+30,GY-6-hd.ry);L.dirt=1;
     if(b.deep){L.gdig=1;L.bT.a=20;L.bT.y+=b.ry*1.1;L.bT.x-=4;L.hT.a=34;L.hT.x=hd.x-2;L.hT.y=GY-8-hd.ry*1.1}break}
  }
  if(s.nfix&&!s.pup&&s.nfix[pose]){const q=s.nfix[pose];L.hT.x+=q[0];L.hT.y+=q[1];L.neckT=1}// v2.13 neck fix (NECKFIX)
  if(s.mixHead&&s.pup!==2)L.neckT=1;// v2.13 mix neck: a mix (adult or puppy) always draws the neck tube. The head breed's skull sits where the body breed's
  // head was, and a smaller or shorter head (yorkie, greyhound, pug on a collie, husky or shih tzu body) floated by up to 6.5 px; the tube bridges that
  // gap with a short neck (the necked breeds bridge up to 20 px). Newborns keep no neck, as pupSpec drops it.
  // legs: exactly four. Far legs sit a little forward, higher, darker; front pair under the chest, hind pair under the hips
  const B=T(L.bT),lg=s.legs;L.legs=[];
  const FAR=s.pup===1?PUPLEG[2]:10;// a puppy's far legs stand further off, so the four short legs read as four, with a gap
  [['FH',0,0],['NH',0,1],['FF',1,0],['NF',1,1]].forEach(([id,front,near],i)=>{
    const x=(front?lg.f:lg.h)+(near?0:FAR),hip=B([x,b.ry*(near?.42:.22)]),base=(lg.cols&&lg.cols[id])||lg.col||s.col;
    const col=near?base:mix(base,PEN,.28),sock=lg.sock?(near?lg.sock:mix(lg.sock,PEN,.28)):null,w=lg.w*(near?1:.88),up=near?0:3.5;
    let foot;
    if(legMode==='stand'){foot=[hip[0],GY-up];
      if(swing!=null){const diagA=id==='NF'||id==='FH',sw=(diagA?swing:-swing)*(b.long?11:15)*(s.pup===1?PUPLEG[3]:1);foot=[hip[0]+sw,GY-up-(L.lift&&diagA?(s.pup===1?5:8):0)]}
      if(id==='NH'&&L.kick)foot=[hip[0]+L.kick[0],GY+L.kick[1]];}
    else if(legMode==='lie'){foot=front?[hip[0]+22+(near?0:5),GY-2-up]:[hip[0]+14,GY-1-up];}
    else if(legMode==='squat'){if(front)foot=[hip[0]+6,GY-up];else{const kn=[hip[0]+(near?14:12),GY-8-up*.5];L.legs.push({hip,mid:kn,foot:[hip[0]-4,GY-up],col,sock,w,i,id,near});return}}
    else if(legMode==='lift'){if(id==='NH'){L.legs.push({hip,mid:[hip[0]-14,hip[1]+2],foot:[hip[0]-26,hip[1]-20],col,sock,w,i,id,near,lifted:1,raised:1});L.paw=1;return}foot=[hip[0]+(id==='FH'?-4:0),GY-up];}
    else if(legMode==='sniff'){if(id==='NF'){const wv=[0,-2,1][L.k||0];L.legs.push({hip,mid:[hip[0]+6,GY-14+wv],foot:[hip[0]+12,GY-8+wv],col,sock,w,i,id,near});return}foot=[hip[0]+(front?2:-4),GY-up];}
    else if(legMode==='paw'){if(!front){L.legs.push({haunch:near?1:0,sitfoot:near?0:1,hip,col,w,i,id,near});return}
      if(near){const wv=[0,-3,2][L.k||0],sh=hip;L.legs.push({hip:sh,mid:[sh[0]+16,sh[1]-2],foot:[sh[0]+30,sh[1]-10+wv],col,sock,w,i,id,near,raised:1});L.paw=1;return}foot=[hip[0]+3,GY-up];}
    else if(legMode==='scratch'){if(!front){if(near){const ear=T(L.hT)([-s.head.rx*.55,-s.head.ry*.35]),wv=[0,-4,3][L.k||0];L.legs.push({hip,mid:[hip[0]+20,hip[1]-2],foot:[ear[0]-6,ear[1]+8+wv],col,sock,w,i,id,near,raised:1});L.paw=1;return}
        L.legs.push({haunch:0,sitfoot:1,hip,col,w,i,id,near});return}foot=[hip[0]+3,GY-up];}
    else if(legMode==='down'){foot=front?[hip[0]+30+(near?0:6),GY-2-up]:[hip[0]+16,GY-1-up];}
    else if(legMode==='roll'){const wv=[0,-3,3][L.k||0]*(near?1:-1);L.legs.push({hip,mid:[hip[0]+(front?10:-8),hip[1]-18],foot:[hip[0]+(front?18:-14)+wv,hip[1]-38+(near?0:5)],col,sock,w,i,id,near,raised:1});L.paw=1;return}
    else if(legMode==='dead'){const f=[hip[0]+(front?32:28)+(near?0:6),Math.min(GY-2,hip[1]+(near?2:-6))];L.legs.push({hip,foot:f,col,sock,w,i,id,near,raised:1});L.paw=1;return}
    else if(legMode==='dance'){if(!front){foot=[hip[0]+(near?6:-2),GY-up];}else{const wv=[0,-5,4][L.k||0],sh=B([b.rx*(near?.62:.5),-b.ry*.15]);L.legs.push({hip:sh,mid:[sh[0]+(near?14:10),sh[1]+10+wv*.3],foot:[sh[0]+(near?18:13),sh[1]-6+wv],col,sock,w,i,id,near,raised:1});L.paw=1;return}}
    else if(legMode==='bow'){foot=front?[hip[0]+22+(near?0:5),GY-1-up]:[hip[0]-2,GY-up];if(front){L.legs.push({hip,mid:[hip[0]+4,GY-6-up],foot,col,sock,w,i,id,near});return}}
    else if(legMode==='crouch'){foot=front?[hip[0]+12,GY-up*.5]:[hip[0]-10,GY-up*.5];}
    else if(legMode==='dig'){if(front){const pw=[[18,-14],[6,-2],[22,-6]][L.k]||[18,-14];foot=near?[hip[0]+pw[0],GY+pw[1]]:[hip[0]+10-pw[0]*.3,GY-up];
      if(L.gdig){foot=near?[hip[0]+pw[0]+6,GY+pw[1]*.7]:[hip[0]+14,GY-up];L.legs.push({hip,mid:[hip[0]-7+(near?0:2),hip[1]+(foot[1]-hip[1])*.55],foot,col,sock,w,i,id,near});return}}
      else foot=L.gdig?[hip[0]-10,GY-up]:[hip[0]-4,GY-up];}
    else if(legMode==='splay'){foot=front?[hip[0]+26+(near?0:4),hip[1]+12-(near?0:5)]:[hip[0]-28+(near?0:4),hip[1]+10-(near?0:5)];
      // v2.18.3: a short-legged dog (the dachshund, corgi, pug, a puppy) leaps with its own short legs, bent at the knee, never a long straight noodle
      {const st=GY-up-(b.y+b.ry*(near?.42:.22)),v=[foot[0]-hip[0],foot[1]-hip[1]],n=Math.hypot(v[0],v[1]);if(n>st){const q=st/n,f2=[hip[0]+v[0]*q,hip[1]+v[1]*q];L.legs.push({hip,mid:[hip[0]+v[0]*q*.55,hip[1]+v[1]*q*.55+w*.45],foot:f2,col,sock,w,i,id,near});return}}}
    else if(legMode==='beg'){if(!front){L.legs.push({haunch:near?1:0,sitfoot:near?0:1,hip,col,w,i,id,near});return}
      const wv=[0,-3,1][L.k||0],sh=B([b.rx*(near?.62:.5),-b.ry*.15]);L.legs.push({hip:sh,foot:[sh[0]+(near?20:15),sh[1]+(near?4:-1)+wv],mid:[sh[0]+(near?10:7),sh[1]+(near?16:11)],col,sock,w,i,id,near,raised:1});L.paw=1;return}
    else if(legMode==='sit'){if(!front){L.legs.push({haunch:near?1:0,sitfoot:near?0:1,hip,col,w,i,id,near});return}foot=[hip[0]+3,GY-up];}
    L.legs.push({hip,foot,col,sock,w,i,id,near});
  });
  L.legMode=legMode;
  // v2.18.3 "All in one piece" (owner, 29 Oct 2026: legs are proper legs, not noodles): sitting, a front leg that would reach down from a chest held
  // too high (the long dachshund and corgi, the short-legged puppies) has the body sit lower, its angle eased toward level until the leg is the breed's own
  // dancing, a short dog (a puppy) whose hind legs would stretch to hold its hips 24 px up holds them lower, at its own leg's height
  if(aOv===undefined&&legMode==='dance'&&legLong(s,L,2))return layout(s,pose,k,Math.min(24,GY-(b.y+b.ry*.42)));
  if(aOv===undefined&&/^(sit|paw|scratch)$/.test(legMode)&&!L.gfold&&legLong(s,L,1)){let a=L.bT.a,L2=L;while(a<-6&&legLong(s,L2,1)){a+=2;L2=layout(s,pose,k,a)}return L2}
  return legFit(s,L);
}
// v2.18.3: a leg's centre line (hip, knee, foot) outside the body outline (its hull: a wet coat's locks leave notches), and the breed's own leg standing (hip to ground, as idle draws it)
function legOut(l,Q){if(!l.foot)return 0;const C=[l.hip,l.mid||[(l.hip[0]+l.foot[0])/2,(l.hip[1]+l.foot[1])/2],l.foot];let n=0;
  for(let i=0;i<2;i++){const a=C[i],b=C[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]),st=Math.max(1,Math.ceil(d));for(let j=0;j<st;j++){const t=(j+.5)/st;if(!inPoly([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],Q))n+=d/st}}return n}
function inPoly(p,Q){let c=false;for(let i=0,j=Q.length-1;i<Q.length;j=i++){const a=Q[i],b=Q[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function legStand(s,l){return GY-(l.near?0:3.5)-(s.body.y+s.body.ry*(l.near?.42:.22))}
const sitGround=(L,l)=>/^(sit|paw|scratch)$/.test(L.legMode)&&!l.raised&&(l.id==='FF'||l.id==='NF');
// ground 1: only the front legs a sitting dog stands on; 2: the legs on the ground; else every leg
function legLong(s,L,ground){const Q=hull(bodyPts(s).map(T(L.bT)));return L.legs.some(l=>l.foot&&(!ground||(ground===2?!l.raised:sitGround(L,l)))&&legOut(l,Q)>1.35*legStand(s,l))}
// a free leg (jumping, rolling, lying, a raised paw) that sticks out longer than the breed's own leg is drawn in toward its hip; a foot on the ground stays on it
function legFit(s,L){const Q=hull(bodyPts(s).map(T(L.bT)));
  L.legs.forEach(l=>{if(!l.foot||sitGround(L,l))return;const st=legStand(s,l);if(legOut(l,Q)<=1.35*st)return;
    const h=l.hip,m0=l.mid,f0=l.foot,gd=f0[1]>=GY-7,sc=(p,k)=>[h[0]+(p[0]-h[0])*k,gd?p[1]:h[1]+(p[1]-h[1])*k];
    for(let k=.95;k>.1;k-=.05){l.foot=sc(f0,k);if(m0)l.mid=sc(m0,k);if(legOut(l,Q)<=1.25*st)break}});
  return L}
function gfoldHead(s,L,rel,a){// greyhound sit/beg: head carried up on the long neck, above the chest
  const b=s.body,hd=s.head,sh=T(L.bT)([b.rx*.78,-b.ry*.55]);L.hT.x=sh[0]+hd.rx*.55;L.hT.y=sh[1]-hd.ry*1.5;L.hT.a=L.pose==='beg'?-8:-4;L.bT.x-=2}
function noseLocal(s){const f=s.face,hx=s.head.rx,hy=s.head.ry;return f.nose?[hx*f.nose[0],hy*f.nose[1]]:[hx*.66,hy*.26]}
// v2.19 (owner, 2 Nov 2026: "the neck looks twisted when a dog eats or drinks"): eating and drinking, the dog lowers its head straight down and forward to the bowl,
// in profile like its body: the head hangs just in front of the chest, nose down, on the neck tube (no more head pulled back over the chest, the ears flapping up).
// L.eatNose is where the nose lands (in the 240 box, facing right): the game stands the dog so it meets the bowl (PA.eatNose).
var EAT_A=34,EAT_X=.35,EAT_E=.7,EAT_P=.3,EAT_N=.95;
function eatHead(s,L){const b=s.body,hd=s.head,N=noseLocal(s),B=T(L.bT),ch=B([b.rx*.94,b.ry*.05]),nb=B([b.rx*.62,-b.ry*.3]);
  let q=rot(N,EAT_A),y=Math.min(176-q[1],GY-3-hd.ry);const drop=y-nb[1],A=EAT_A+Math.max(0,Math.min(14,(drop-20)*.3));q=rot(N,A);y=Math.min(176-q[1],GY-3-hd.ry);
  L.hT.a=A;L.hT.x=Math.max(ch[0]+hd.rx*EAT_X,nb[0]+(y-nb[1])*EAT_N);L.hT.y=y;L.eatNose=[L.hT.x+q[0],L.hT.y+q[1]]}

/* ---------- parts ---------- */
function earList(s){// the ear shapes in head-local px, before any pose rotation
  const hx=s.head.rx,hy=s.head.ry,ty=s.ears;
  const E=[];// {pts,pivot,front,flop,inner,col}
  const pr=(p)=>p.map(q=>[q[0]*hx,q[1]*hy]);
  if(ty==='prick'||ty==='tall'||ty==='giant'||ty==='mixed'){
    const tall=ty==='tall'?1.75:ty==='giant'?2.95:1.58;
    const back=pr([[-.78,-.42],[ty==='giant'?-1.12:-.6,-tall],[-.06,-.86]]),fr=pr([[.08,-.88],[ty==='giant'?.62:.52,-tall],[.78,-.38]]);
    if(ty!=='mixed')E.push({pts:back,pivot:pr([[-.42,-.7]])[0],side:-1,inner:ty!=='prick'});
    E.push({pts:fr,pivot:pr([[.43,-.7]])[0],side:1,inner:ty!=='prick',col:ty==='mixed'?s.dark:null});
  }
  if(ty==='flop2'||ty==='mixed'){E.push({pts:pr([[-.42,-.86],[-.95,-.62],[-1.18,.15],[-.95,.42],[-.72,-.12]]),pivot:pr([[-.6,-.78]])[0],side:-1,flop:1,col:ty==='mixed'?s.dark:null});}
  if(ty==='flop2')E.push({pts:pr([[.4,-.88],[.92,-.6],[1.12,.12],[.92,.4],[.7,-.1]]),pivot:pr([[.6,-.8]])[0],side:1,flop:1});
  if(ty==='bat'){E.push({pts:pr([[-.82,-.32],[-1.85,-2.05],[-1.35,-2.2],[-.12,-.86]]),pivot:pr([[-.45,-.62]])[0],side:-1,inner:1});E.push({pts:pr([[0,-.92],[1.12,-2.25],[1.5,-1.98],[.86,-.3]]),pivot:pr([[.43,-.62]])[0],side:1,inner:1})}
  if(ty==='rose2'){E.push({pts:pr([[-.42,-.9],[-.98,-.82],[-.92,-.45],[-.62,-.6]]),pivot:pr([[-.6,-.8]])[0],side:-1,flop:1});E.push({pts:pr([[.38,-.92],[.96,-.85],[.92,-.48],[.6,-.62]]),pivot:pr([[.6,-.8]])[0],side:1,flop:1})}
  if(ty==='roseG')E.push({pts:pr([[-.1,-.88],[-.95,-1.15],[-.75,-.7],[-.35,-.55]]),pivot:pr([[-.3,-.8]])[0],side:-1,flop:1});
  if(ty==='flopL'){E.push({pts:pr([[-.42,-.86],[-.98,-.62],[-1.22,.42],[-.98,.88],[-.72,.05]]),pivot:pr([[-.6,-.78]])[0],side:-1,flop:1});E.push({pts:pr([[.4,-.88],[.95,-.6],[1.16,.4],[.95,.85],[.7,.0]]),pivot:pr([[.6,-.8]])[0],side:1,flop:1})}
  if(ty==='curtain')E.push({pts:pr([[-.2,-.92],[-.9,-.78],[-1.26,.4],[-1.2,1.5],[-.98,1.95],[-.7,1.75],[-.5,.6]]),pivot:pr([[-.55,-.82]])[0],side:-1,flop:1,hair:1});// v2.11 afghan: one long silky ear hanging past the jaw
  if(ty==='dflop')E.push({pts:pr([[-.25,-.85],[-.85,-.6],[-1.02,.7],[-.7,1.0],[-.42,.2]]),pivot:pr([[-.5,-.75]])[0],side:-1,flop:1});
  if(ty==='semi'){// upright to about two thirds, then the tip folds forward and down
    E.push({pts:pr([[-.78,-.44],[-.66,-1.18],[-.5,-1.4],[-.12,-1.2],[-.3,-1.12],[-.06,-.86]]),pivot:pr([[-.42,-.7]])[0],side:-1,fold:[1,4]});
    E.push({pts:pr([[.08,-.88],[.24,-1.3],[.42,-1.5],[.84,-1.24],[.6,-1.2],[.78,-.38]]),pivot:pr([[.43,-.7]])[0],side:1,fold:[1,4]})}
  if(EARS_A[ty])EARS_A[ty](pr,E);// v2.12 ART A: the natural drop ear (dobie, corso, minpin)
  if(s.earW)E.forEach(e=>{const c=e.pivot;e.pts=e.pts.map(q=>[c[0]+(q[0]-c[0])*s.earW,q[1]])});// Frenchie: wider, rounder bat ears
  if(s.earTilt)E.forEach(e=>{e.pts=rotAbout(e.pts,e.flop?0:s.earTilt,e.pivot)});// v2.11 akita: small ears tipped forward
  if(s.earS)E.forEach(e=>{const c=e.pivot,k=s.earS;e.pts=e.pts.map(q=>[c[0]+(q[0]-c[0])*k,c[1]+(q[1]-c[1])*k])});
  if(s.earIn)E.forEach(e=>{if(!e.flop)e.inner=1});// v2.12 westie: pink inside the prick ears (new spec field earIn), so they read above the fluffy head
  return E;
}
function earAngle(s,mode,e){
    let a=0;
    if(mode==='droop')a=e.flop?-e.side*8:-e.side*-68*(/^(giant|bat)$/.test(s.ears)?.9:1);
    if(mode==='sleep')a=e.flop?0:e.side*48;
    if(mode==='fly')a=e.flop?e.side*-150+(e.side<0?0:300):-35;
    if(mode==='fly'&&e.flop&&s.earSwing)a=-e.side*s.earSwing;// v2.12 maltese, shihtzu: the long ears swing out behind (new spec field earSwing), not up like a rabbit's
    if(mode==='perk')a=e.flop?e.side*-10:e.side*6;
    if(mode==='eat'&&e.flop)a=e.side*-30;
    if(mode==='flat')a=e.flop?e.side*-35:(/^(giant|bat)$/.test(s.ears)?-78:-62)+(e.side<0?-8:0);
    if(mode==='droop'&&!e.flop)a=e.side*(/^(giant|bat)$/.test(s.ears)?38:62);
    return a;
}
function earPose(s,L,e){// the ear after its pose rotation; L.earFit (Astronaut Helmet only) shrinks it toward its root to stay inside that radius
  const a=L.ears==='eat'?-L.hT.a*(e.flop?EAT_E:EAT_P):earAngle(s,L.ears,e);let p=a?rotAbout(e.pts,a,e.pivot):e.pts;
  if(a&&e.flop)p=earOn(s,p,e);
  if(L.earFit){const R=L.earFit,c=e.pivot,at=k=>p.map(q=>[c[0]+(q[0]-c[0])*k,c[1]+(q[1]-c[1])*k]);let k=1;while(k>.3&&!at(k).every(q=>Math.hypot(q[0],q[1])<=R))k-=.05;if(k<1)p=at(k)}
  return p}
// v2.18.3 "All in one piece": a hanging ear turned by its pose (flying back, lying flat, eating) keeps its root on the skull. Turned about its root, a drop ear could swing clear of the
// head (the doberman's and the miniature pinscher's): an ear that reaches less than 2.5 px (a puppy's: 3.5 px, its lines are thicker) inside the skull outline slides in toward the middle of the
// head until it sits 1 px deeper than that (the crayon wobble then still leaves its colour on the skull's). Ears that reach the skull do not move.
function earDepth(P,Q){let dm=-99;P.forEach(q=>{let d=1e9;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],ex=b[0]-a[0],ey=b[1]-a[1],t=Math.max(0,Math.min(1,((q[0]-a[0])*ex+(q[1]-a[1])*ey)/(ex*ex+ey*ey||1)));d=Math.min(d,Math.hypot(a[0]+ex*t-q[0],a[1]+ey*t-q[1]))}dm=Math.max(dm,inPoly(q,Q)?d:-d)});return dm}
function earOn(s,p,e){const H=headPts(s),c=e.pivot,m=Math.hypot(c[0],c[1])||1,u=[-c[0]/m,-c[1]/m];let q=p;
  const d0=s.pup?3.5:2.5;if(earDepth(dense(p,true,1),H)>=d0)return p;for(let t=0;t<=14&&earDepth(dense(q,true,1),H)<d0+1;t+=.5)q=p.map(v=>[v[0]+u[0]*t,v[1]+u[1]*t]);return q}
function curlyEar(h,s,p,HT,col){// Poodle: a long drop ear with a lumpy outline and two curls in it
  const P=dense(p,true,5.5);let cx=0,cy=0;P.forEach(q=>{cx+=q[0]/P.length;cy+=q[1]/P.length});
  const Q=P.map((q,i)=>{const dx=q[0]-cx,dy=q[1]-cy,m=Math.hypot(dx,dy)||1,k=i%2?2.6:-.4;return[q[0]+dx/m*k,q[1]+dy/m*k]});
  h.shape(Q.map(HT),col,{w:3.6,step:30,amp:.9});const c=curlCol(col);
  [[.0,-.05],[.05,.38]].forEach((o,i)=>{const x=cx+o[0]*(cx-p[0][0]),y=cy+o[1]*Math.abs(p[2][1]-p[0][1]);h.line(spiral(x,y,.5,3.6,1.25,8,i*2.1).map(HT),2,c,.3)})}
function drawTopknot(h,s,HT){// Poodle: a round pom of hair on top of the head, behind the skull outline
  const hx=s.head.rx,hy=s.head.ry;
  if(s.topknot===3)return knotD(h,s,HT);// v2.12 maltese, shihtzu: a gathered tuft with a bow
  if(s.topknot===2){// v2.11 afghan: a silky topknot swept back over the skull, a few long strands
    h.shape([[-hx*.92,-hy*.2],[-hx*1.05,-hy*.95],[-hx*.55,-hy*1.5],[hx*.12,-hy*1.62],[hx*.62,-hy*1.25],[hx*.5,-hy*.6]].map(HT),s.hcol,{step:30,amp:.8});
    const K=curlCol(s.hcol);[[-.1,-1.45,-.75,-.9],[.3,-1.35,-.35,-.75]].forEach(q=>h.line([[hx*q[0],hy*q[1]],[hx*(q[0]+q[2])/2+1.5,hy*(q[1]+q[3])/2],[hx*q[2],hy*q[3]]].map(HT),2,K,.3));return}
  h.shape(furR(s.wet,-hx*.1,-hy*.86,hx*.56,hy*.44,8,.2).map(HT),s.hcol,{step:30,amp:.8});
  [[-.3,-1.0],[.12,-1.06]].forEach((q,i)=>h.line(spiral(hx*q[0],hy*q[1],.5,3.6,1.25,8,i*2.4).map(HT),2,curlCol(s.hcol),.3))}
// v2.18.1: under a market hood (L.hmHood) the ears tuck in, and the stream moves on as the plain dog's ears would leave it
function drawEars(h,s,L,HT,front){if(!L.hmHood)return drawEars0(h,s,L,HT,front);hmPlain(h,g=>drawEars0(g,s,L,HT,front),g=>{L.hood=0;drawEars0(g,s,L,HT,front);L.hood=1})}
function drawEars0(h,s,L,HT,front){
  const mode=L.ears,col=s.ear||s.hcol,ef=(s.mixHead?SP[s.mixHead]:s).earFn;const HTg=q=>{const c=HT(q);return[c[0],Math.min(c[1],GY-1)]};// v2.11 curtain ears stop at the ground
  earList(s).forEach(e=>{
    const isFront=!!e.flop;if(isFront!==front||L.hood)return;
    let p=earPose(s,L,e);
    if(s.curlEar&&e.flop){if(e.side>0){const c=e.pivot,hx=s.head.rx;p=p.map(q=>[c[0]+(q[0]-c[0])*.84-hx*.16,c[1]+(q[1]-c[1])*.9])}curlyEar(h,s,p,HT,mix(e.col||col,PEN,.16));return}
    h.shape((s.earRound?chaikin(p,s.earRound):p).map(e.hair?HTg:HT),e.col||col,{w:3.8});
    if(ef)ef(h,s,e,p,HT);// v2.21 ART A: marks inside the ear just drawn (new spec field earFn: the dalmatian's spots)
    if(e.inner){const c=[(p[0][0]+p[2][0])/2,(p[0][1]+p[2][1])/2];const ip=p.map(q=>[c[0]+(q[0]-c[0])*.55,c[1]+(q[1]-c[1])*.55]);ip[1]=[c[0]+(p[1][0]-c[0])*.7,c[1]+(p[1][1]-c[1])*.7];h.shape((s.earRound?chaikin(ip,s.earRound):ip).map(HT),s.ears==='tall'?W:'#FFB8C4',{noline:1,ox:0,oy:0});}
    if(e.hair){const K=curlCol(e.col||col),lp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];[.35,.7].forEach((t,i)=>{const a=lp(p[0],p[1],t),b=lp(p[6],p[4],t),m=lp(a,b,.5);h.line([a,[m[0]+(i?-2:2),m[1]],b].map(HTg),2,K,.4)})}
    if(e.fold){const a=p[e.fold[0]],b=p[e.fold[1]],c=e.col||col;h.line([a,[(a[0]+b[0])/2,(a[1]+b[1])/2+1.5],b].map(HT),2.4,lum(c)<.32?mix(c,W,.45):mix(c,PEN,.45),.4)}
  });
}
function drawTail(h,s,L,B){
  const b=s.body,a=L.tailA,sc=L.tailS*(s.tsc||1),col=s.col;
  const base=[-b.rx*(b.long?.96:.86),-b.ry*.25];
  let aa=a,ss=sc;if(s.tail==='spiral'){if(L.pose==='sleep'){aa=22;ss=.82}else if(L.pose==='sit'){aa=-22;ss=.85}else if(L.pose==='sad'){aa=-34;ss=.84}if(s.spS&&/^(sleep|sit|sad)$/.test(L.pose))ss*=s.spS}
  if(s.plumeUp&&/^(sit|beg|yawn|howl|paw|scratch|dance)$/.test(L.pose)){aa=-L.bT.a*.85;ss=sc*.92}// v2.11 spitz: the plume stays curled over the back when sitting
  const map=pts=>pts.map(p=>{const q=rot([p[0]*ss,p[1]*ss],aa),c=B([base[0]+q[0],base[1]+q[1]]);return[c[0],Math.min(c[1],GY-2)]});
  switch(s.tail){
   case 'spiral':h.tube(map(spiral(-18,-46,4,30,1.55,26,2.0).reverse().concat([[0,0]]).reverse()),13*Math.min(1,ss*1.1),col,{ow:ss<1?5.5:undefined});break;
   case 'nub':h.shape(map(circ(-6,-4,10,8,9)),col);break;
   case 'wiggle':h.line(map([[0,0],[-12,-8],[-8,-18],[-20,-24],[-16,-34],[-28,-42]]),4.8);break;
   case 'thin':h.tube(map([[0,0],[-12,-8],[-18,-22],[-17,-36]]),6,col);break;
   case 'fluffy':{const tw=s.wet?10:14;h.tube(map([[0,0],[-22,-6],[-32,-26],[-24,-46]]),tw,col);h.tube(map([[-30,-34],[-24,-46]]),tw,s.wet?wetC(W):W,{ow:0});break}
   case 'sickle':h.tube(map([[0,0],[-8,-10],[-7,-22],[3,-27]]),5,col);break;
   case 'curl':h.tube(map(spiral(-7,-13,2,10,1.85,24,1.4).reverse().concat([[0,0]]).reverse()),6.5,col,{ow:5});break;
   case 'whip':h.tube(map([[0,0],[-14,10],[-24,26],[-24,42],[-14,50]]),3.6,col,{ow:4.6});break;
   case 'flag':h.tube(map([[0,0],[-5,-14],[-7,-30],[-5,-42]]),7.5,col);{const t=map([[-5,-42]])[0];h.dot(t[0],t[1],5.2,5.2,W)}break;
   case 'carrot':{const C=[[0,0],[-3,-9],[-5,-19],[-4,-28],[-1,-35]],lt=[],rt=[];C.forEach((p,i)=>{const w=6.6*(1-i/4)+1.3;lt.push([p[0]-w,p[1]]);rt.push([p[0]+w,p[1]])});
     h.shape(map(lt.concat(rt.reverse())),col,{step:30,amp:.8,w:3.6});h.line(map([[-1,-5],[-2.5,-17],[-2.5,-26]]),2,curlCol(col),.3);break}// v2.12 westie: short, thick at the root, straight up
   case 'line':h.line(map([[0,0],[-14,-10],[-10,-22],[-22,-30],[-22,-44]]),4.8);break;
   case 'pom':{h.tube(map([[0,0],[-6,-10],[-8,-22]]),4.2,col,{ow:4.6});const t=map([[-9,-29]])[0],z=9.5*Math.max(.6,ss);h.shape(furR(s.wet,t[0],t[1],z,z*.92,7,.22),col,{step:30,amp:.8,w:3.6});h.line(spiral(t[0]-1,t[1]-1,.5,3.6,1.25,8,.6),2,curlCol(col),.3);break}
   case 'plume':drawPlume(h,s,L,map,col);break;// v2.11 spitz and pom
   case 'ring':h.tube(map([[0,0],[-6,-10],[-8.5,-19]].concat(spiral(-3,-27,4.6,7.2,.86,14,2.3))),4.4,col,{ow:4.6});break;// v2.11 afghan: thin, a ring curl at the end
   case 'brush':{h.tube(map([[0,0],[-12,10],[-21,25],[-24,40],[-19,52]]),s.wet?9.5:12.5,col);h.line(map([[-3,-3],[-14,6],[-24,20],[-28,34]]),3.2,s.dark?mix(s.dark,col,.25):curlCol(col),.6);
     h.line(map([[-16,30],[-19,40],[-16,47]]),2,curlCol(col),.3);break}// v2.11 gsd: long, bushy, carried low, darker on top
   case 'low':h.tube(map([[0,0],[-8,11],[-13,24],[-12,38]]),8.4,col);break;// v2.11 mastiff: thick and hanging
  }  if(s.tailTip){const E={ring:[-1,-33],brush:[-19,52],low:[-12,38],plume:PLUME_TIP,pom:[-9,-29],spiral:[-18,-46],nub:[-8,-6],wiggle:[-28,-42],thin:[-17,-36],fluffy:[-24,-46],line:[-22,-44],sickle:[3,-27],curl:[-7,-13],whip:[-14,50]}[s.tail];if(E&&s.tail!=='fluffy'){const t=map([E])[0];h.dot(t[0],t[1],s.tail==='spiral'?6:4.5,s.tail==='spiral'?6:4.5,W);
    if(/^(line|wiggle|whip|plume|ring)$/.test(s.tail)){const i=h.acc.length-1;h.acc[i]=h.acc[i].replace('/>',` stroke="${INK}" stroke-width="2.2"/>`)}}}// 24 Nov 2026: where the tail ends thinner than its white tip (a stick tail, the plume's point, the afghan's ring) the tip gets its own ink ring (no new jitter)
  if(s.tailFn)s.tailFn(h,s,L,map,col);// v2.12 ART B: a breed's own tail drawing (new spec field tailFn)
}
/* v2.11: the plumed tail (spitz, pom) and the neck ruff (spitz, pom, a little on the akita) */
const PLUME=[[0,0],[-5,-12],[-3,-25],[6,-35],[20,-39],[33,-34],[40,-25]],PLUME_TIP=[40,-25];
function drawPlume(h,s,L,map,col){// a fat fluffy plume up off the rump and curled forward over the back, lumpy edge, two fur strokes
  const C=dense(PLUME,false,4),n=C.length,lt=[],rt=[];
  C.forEach((p,i)=>{const t=i/(n-1),a=C[Math.max(0,i-1)],b=C[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,w=s.wet?(3+8*Math.sin(Math.PI*Math.min(1,t*1.15)))*(i%3===1?1.32:.8):(3.5+11*Math.sin(Math.PI*Math.min(1,t*1.15)))*(i%2?1.16:.94);
   lt.push([p[0]-dy/m*w,p[1]+dx/m*w]);rt.push([p[0]+dy/m*w*.9,p[1]-dx/m*w*.9])});
  h.shape(map(lt.concat(rt.reverse())),col,{step:30,amp:.8,w:3.6});
  const K=curlCol(col);[[.18,.62,-2],[.4,.92,3]].forEach(q=>{const a=Math.floor(q[0]*(n-1)),b=Math.floor(q[1]*(n-1));h.line(map(C.slice(a,b).map(p=>[p[0]+q[2],p[1]+q[2]*.5])),2.2,K,.4)})}
function drawRuff(h,s,L,HT){// a big scalloped mane round the neck, behind the head (the head is drawn over most of it)
  if(s.ruffFn)return s.ruffFn(h,s,L,HT);// v2.12 ART B: a breed's own mane (new spec field ruffFn)
  const hx=s.head.rx,hy=s.head.ry,k=s.ruff,col=s.ruffK&&s[s.ruffK]?s[s.ruffK]:s.hcol,cl=q=>[q[0],Math.min(q[1],GY-1)];
  h.shape((s.wet?wetPts(-hx*.16,hy*.6,hx*.9*k,hy*.6*k,7,.36,.2):scallop(-hx*.16,hy*.6,hx*.98*k,hy*.66*k,9,.2)).map(HT).map(cl),col,{step:30,amp:.8,w:3.6});
  const K=curlCol(col);[[-.7,.95],[-.2,1.12],[.3,1.02]].forEach(q=>{const x=hx*q[0]*k,y=hy*q[1]*k;h.line([[x-3,y-5],[x,y],[x+3,y-5]].map(HT).map(cl),2,K,.3)})}
// v2.21 ART A: legs.toe, a white foot: the last 14% of the leg (as the sock, along the leg's bend), the far legs a shade darker; none = null (every older dog)
const legTc=(s,l)=>s.legs.toe?(l.near?s.legs.toe:mix(s.legs.toe,PEN,.28)):null;
function legToe(h,l,c){const C=[l.hip,l.mid||[(l.hip[0]+l.foot[0])/2+1,(l.hip[1]+l.foot[1])/2],l.foot],d1=Math.hypot(C[1][0]-C[0][0],C[1][1]-C[0][1]),d2=Math.hypot(C[2][0]-C[1][0],C[2][1]-C[1][1]),g=(d1+d2)*.86,
  sp=g<=d1?[C[0][0]+(C[1][0]-C[0][0])*g/(d1||1),C[0][1]+(C[1][1]-C[0][1])*g/(d1||1)]:[C[1][0]+(C[2][0]-C[1][0])*(g-d1)/(d2||1),C[1][1]+(C[2][1]-C[1][1])*(g-d1)/(d2||1)],P=g<d1?[sp,C[1],C[2]]:[sp,C[2]];
  h.acc.push(`<path d="${P.map((q,i)=>(i?'L':'M')+R1(q[0])+' '+R1(q[1])).join('')}" fill="none" stroke="${c}" stroke-width="${R1(l.w)}" stroke-linecap="round" stroke-linejoin="round"/>`)}
function drawLegs(h,s,L){
  const one=l=>{
    const a=h.acc.length;
    if(l.sitfoot&&L.gfold){const hp=T(L.bT)([-s.body.rx*.45,s.body.ry*.25]),y=GY-3.5;hock(h,s,L,l,hp,[hp[0]-s.body.ry*.2+8,y-7],[[hp[0]-s.body.ry*.2+8,y-7]]);h.tube([[hp[0]-s.body.ry*.2+8,y-7],[hp[0]+s.body.ry*1.9+8,y]],l.w*.95,l.col);h.shape(circ(hp[0]+s.body.ry*1.9+11,y,l.w*.8,l.w*.55,7),l.col,{w:2.6,ox:0,oy:0,sc:1,closed:1})}
    else if(l.sitfoot){const hp=T(L.bT)([-s.body.rx*.45,s.body.ry*.25]);hock(h,s,L,l,hp,[hp[0]+s.body.ry*.9+7,GY-7],ovalTop(hp[0]+s.body.ry*.9+9,GY-6,s.body.ry*.5+3,4));h.shape(circ(hp[0]+s.body.ry*.9+9,GY-6,s.body.ry*.5+3,4,8),legTc(s,l)||l.col,{w:3.4})}
    else{h.tube([l.hip,l.mid||[(l.hip[0]+l.foot[0])/2+1,(l.hip[1]+l.foot[1])/2],l.foot],l.w,l.col);
      if(L.paw&&l.foot&&(l.id==='NF'||l.id==='FF'))h.shape(circ(l.foot[0]+2,l.foot[1],l.w*.75,l.w*.6,7),legTc(s,l)||l.sock||l.col,{w:2.8,ox:0,oy:0,sc:1,closed:1});
      if(l.sock&&!l.raised){// the sock: the last 38% of the leg, along the leg's own bend and down the middle of its ink (25 Oct 2026: it used to cut the knee corner and poke out)
        const C=[l.hip,l.mid||[(l.hip[0]+l.foot[0])/2+1,(l.hip[1]+l.foot[1])/2],l.foot],d1=Math.hypot(C[1][0]-C[0][0],C[1][1]-C[0][1]),d2=Math.hypot(C[2][0]-C[1][0],C[2][1]-C[1][1]),g=(d1+d2)*.62,
          sp=g<=d1?[C[0][0]+(C[1][0]-C[0][0])*g/(d1||1),C[0][1]+(C[1][1]-C[0][1])*g/(d1||1)]:[C[1][0]+(C[2][0]-C[1][0])*(g-d1)/(d2||1),C[1][1]+(C[2][1]-C[1][1])*(g-d1)/(d2||1)],SP=g<d1?[sp,C[1],C[2]]:[sp,C[2]];
        h.acc.push(`<path d="${SP.map((q,i)=>(i?'L':'M')+R1(q[0])+' '+R1(q[1])).join('')}" fill="none" stroke="${l.sock}" stroke-width="${R1(l.w)}" stroke-linecap="round" stroke-linejoin="round"/>`)}
      if(s.legFn)s.legFn(h,s,L,l);// v2.21 ART A: marks on the leg (new spec field legFn: the dalmatian's spots)
      if(s.legs.toe&&!l.raised)legToe(h,l,legTc(s,l));// v2.21 ART A: white feet (new spec field legs.toe: the bernese, the aussie's white trim)
      if(s.pup&&!(L.paw&&(l.id==='NF'||l.id==='FF')))h.shape(s.pup===1?circ(l.foot[0]+1.5,l.foot[1]-l.w*PUPLEG[5],l.w*PUPLEG[4],l.w*.5,8):circ(l.foot[0]+2.5,l.foot[1]-l.w*.42,l.w*1.0,l.w*.66,8),legTc(s,l)||l.sock||l.col,{w:3,ox:0,oy:0,sc:1,closed:1});
      if(s.legs.pom){const m=l.mid||l.hip,t=.7,x=m[0]+(l.foot[0]-m[0])*t,y=m[1]+(l.foot[1]-m[1])*t;h.shape(furR(s.wet,x,y,l.w*1.05,l.w*.9,6,.25),l.sock||l.col,{step:30,amp:.6,w:3,ox:0,oy:0,sc:1})}
      if(s.legs.hair)legHair(h,l,s.wet)}
    if(L.feet&&FEET2[L.feet])FEET2[L.feet](h,s,L,l);// v2.24: a shoe on this leg's foot (outfit.feet)
    h.acc.splice(a,0,`<g class="pa-d-leg pa-d-leg-${l.id}">`);h.acc.push('</g>');
  };
  const only=h._legPass||'ground';const ok=l=>(only==='raised'?l.raised:!l.raised)&&(!h._legSkip||l.id!==h._legSkip)&&(!h._legOnly||l.id===h._legOnly);
  L.legs.filter(l=>!l.near&&!l.haunch&&ok(l)).forEach(one);L.legs.filter(l=>l.near&&!l.haunch&&ok(l)).forEach(one);
}
// v2.18.3 "All in one piece": a sitting dog's hind foot flat on the ground must meet the body (or its own thigh, th = [cx, cy, rx, ry]). When the body sits
// high (a long dog begging, a puppy), a hock joins them: a short leg from the hip (inside the body) down to the foot, drawn first so the body, thigh and
// foot lie over its ends. Feet that already meet the body draw nothing new, so those dogs stay exactly as they were.
function ovalTop(cx,cy,rx,ry){const P=[];for(let i=0;i<=8;i++){const a=Math.PI*(1+i/8);P.push([cx+Math.cos(a)*(rx+2.2),cy+Math.sin(a)*(ry+2.2)])}return P}
function hock(h,s,L,l,hip,foot,top,th){const Q=bodyPts(s).map(T(L.bT)),inTh=p=>th&&((p[0]-th[0])/th[2])**2+((p[1]-th[1])/th[3])**2<=1;
  if(top.some(p=>inPoly(p,Q)||inTh(p)))return;// on its own crayon stream, so the rest of the dog wobbles exactly as before
  const g=kit(rng(hashS('hock'+l.id+R1(hip[0])+R1(hip[1]))));g.setJ(h.getJ());g.cy=h.cy;g.tube([hip,[(hip[0]+foot[0])/2-2,(hip[1]+foot[1])/2],foot],R1(l.w*1.05),l.col);
  g.acc.forEach(a=>h.acc.push(a));for(let i=0;i<2;i++){h.bb[i]=Math.min(h.bb[i],g.bb[i]);h.bb[i+2]=Math.max(h.bb[i+2],g.bb[i+2])}}
function legHair(h,l,wet){// v2.11 afghan: flared silky trousers from the knee down, covering the foot
  const m=l.mid||[(l.hip[0]+l.foot[0])/2,(l.hip[1]+l.foot[1])/2],a=[l.hip[0]+(m[0]-l.hip[0])*.7,l.hip[1]+(m[1]-l.hip[1])*.7],f=l.foot,dx=f[0]-a[0],dy=f[1]-a[1],d=Math.hypot(dx,dy)||1,u=[dx/d,dy/d],n=[-u[1],u[0]],w=l.w,cl=q=>[q[0],Math.min(q[1],GY+1)];
  const P=(t,k,e)=>cl([a[0]+dx*t+n[0]*w*k+u[0]*e,a[1]+dy*t+n[1]*w*k+u[1]*e]);
  h.shape(wet?[P(0,-.66,0),P(.55,-.86,0),P(1,-1.0,1),P(1,-.62,6.5),P(1,-.2,1.5),P(1,.25,7),P(1,.7,1.5),P(1,1.02,5.5),P(.55,.86,0),P(0,.66,0)]:[P(0,-.72,0),P(.55,-1.08,0),P(1,-1.5,2.5),P(1,-.5,5),P(1,.5,3.5),P(1,1.5,4.5),P(.55,1.08,0),P(0,.72,0)],l.sock||l.col,{w:3,step:30,amp:.7,ox:0,oy:0,sc:1});// wet: clinging, three dripping strands
  h.line([P(.15,.1,0),P(.6,-.2,0),P(1,.1,1)],1.8,curlCol(l.sock||l.col),.3)}
function drawHaunch(h,s,L,B){
  const b=s.body;L.legs.filter(l=>l.haunch).forEach(l=>{
    const a=h.acc.length,c=B([-b.rx*.45,b.ry*.25]);
    if(L.gfold){// long folded thigh, then the hock and long foot flat along the ground
      const th=rotAbout(circ(c[0]+3,c[1]-2,b.ry*1.45,b.ry*.95,11),-28,[c[0]+3,c[1]-2]);const y=GY-4,hl=[c[0]-b.ry*.9,Math.min(c[1]+b.ry*.7,y-4)];
      h.tube([hl,[hl[0]+4,y],[c[0]+b.ry*2.1,y]],l.w*1.05,l.col);h.shape(circ(c[0]+b.ry*2.1+3,y,l.w*.85,l.w*.6,7),l.col,{w:2.8,ox:0,oy:0,sc:1,closed:1});h.shape(th,s.col);
    }else{
    {const th=s.fluff?null:[c[0],c[1]+2,b.ry*.95,b.ry*.85];hock(h,s,L,l,c,[c[0]+b.ry*.75,GY-5],ovalTop(c[0]+b.ry*.9,GY-4,b.ry*.6+3,4.5),th)}
    if(!s.fluff)h.shape(circ(c[0],c[1]+2,b.ry*.95,b.ry*.85,10),s.col);
    h.shape(circ(c[0]+b.ry*.9,GY-4,b.ry*.6+3,4.5,8),legTc(s,l)||l.col,{w:3.6});}
    if(L.feet&&FEET2[L.feet])FEET2[L.feet](h,s,L,l,1);// v2.24: the sitting hind foot's shoe
    h.acc.splice(a,0,`<g class="pa-d-leg pa-d-leg-NH">`);h.acc.push('</g>');
  });
}
function bodyPts(s){const b=s.body;if(b.sq){const x=b.rx,y=b.ry;return chaikin([[x*1.02,-y*.86],[x*1.06,y*.5],[x*.8,y*1.0],[-x*.1,y*.9],[-x*.82,y*1.0],[-x*1.04,y*.45],[-x*1.0,-y*.78],[-x*.3,-y*1.04],[x*.5,-y*1.0]],1)}// v2.11 dane, mastiff: a squarer box
  if(b.deep){const x=b.rx,y=b.ry;return [[x*1.02,-y*.45],[x*.95,y*.35],[x*.75,y*1.25],[x*.35,y*1.35],[0,y*.7],[-x*.4,y*.25],[-x*.78,y*.45],[-x*1.0,y*.1],[-x*.98,-y*.55],[-x*.55,-y*.95],[x*.1,-y*.92],[x*.7,-y*1.0]]}return s.fluff?(s.wet?wetPts(0,0,b.rx,b.ry,9,.24,.3):scallop(0,0,b.rx,b.ry,13,.13)):circ(0,0,b.rx,b.ry,b.long?18:15,b.lop||0)}
function headPts(s){const hd=s.head;if(s.sqHead){const x=hd.rx,y=hd.ry;return chaikin([[-x*.96,-y*.88],[x*.2,-y*1.02],[x*.98,-y*.84],[x*1.04,y*.7],[x*.52,y*1.0],[-x*.6,y*.98],[-x*1.02,y*.6]],2)}// v2.11 dane, mastiff
  return(s.hfluff===undefined?s.fluff:s.hfluff)?(s.wet?wetPts(0,0,hd.rx,hd.ry,8,.16,.15):scallop(0,0,hd.rx,hd.ry,10,.12)):circ(0,0,hd.rx,hd.ry,13,.04)}
function drawFace(h,s,L,HT){
  const f=L.face,hx=s.head.rx,hy=s.head.ry,sf=hx/33;
  const e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],er=s.eyes;
  const eyes=[[hx*e0[0],hy*e0[1],er[0]],[hx*e1[0],hy*e1[1],er[1]]];
  if(s.face.snout){const sl=s.face.snoutL||1.5,sd=s.face.snoutD,sn=[[hx*.5,-hy*.02],[hx*sl,hy*.0],[hx*(sl+.05),hy*(sd||.5)],[hx*.6,hy*(sd?sd+.12:.62)]],mc=s.face.snout===3?maskCol(s):0;
    if(s.face.jowl){const jy=sd||.5;h.shape([[hx*(sl-.04),hy*(jy-.1)],[hx*(sl+.02),hy*(jy+.3)],[hx*(sl-.22),hy*(jy+.5)],[hx*(sl-.5),hy*(jy+.4)],[hx*.62,hy*(jy+.12)]].map(HT).map(q=>[q[0],Math.min(q[1],GY-1)]),mc||s.hcol,{w:3.8});// v2.11 mastiff: droopy jowls, a little drool
      if(/^(idle|happy|eat|walk|hot)$/.test(L.pose)){const p=HT([hx*(sl-.3),hy*(jy+.5)]);if(p[1]<GY-12)h.shape([[p[0],p[1]],[p[0]+2.6,p[1]+7],[p[0],p[1]+10],[p[0]-2.6,p[1]+7]],'#9EDCFF',{w:2,ox:0,oy:0,sc:1,closed:1})}}
    h.shape(sn.map(HT),mc?s.hcol:s.face.snout===2?s.hcol:(s.face.snoutK&&s[s.face.snoutK])||s.light,{w:4.4});
    if(mc){const a=.42,y1=sd||.5;h.shape([[hx*(.5+(sl-.5)*a),-hy*.01],[hx*sl,0],[hx*(sl+.05),hy*y1],[hx*(.6+(sl-.6)*a),hy*(y1+.12)]].map(HT),mc,{noline:1,ox:0,oy:0,sc:.93})}}// v2.11: the dark mask on the front of the muzzle
  const bc=f.browCol&&lum(s.hcol)<.32?f.browCol:undefined;// light lines on a dark head (v2.5 collie)
  eyes.forEach((e,i)=>{
    const [x,y]=HT([e[0],e[1]]),r=e[2],m=f.eyes;
    if(L.ex&&L.ex.eye&&L.ex.eye(h,s,L,x,y,r,i,bc))return;// v2.13: an expression may draw its own eye (true = drawn)
    if(m==='happy'){h.line([[x-r,y+r*.35],[x,y-r*.55],[x+r,y+r*.35]],4.2,bc);return}
    if(m==='x'){h.line([[x-r*.8,y-r*.8],[x+r*.8,y+r*.8]],3.6,bc);h.line([[x+r*.8,y-r*.8],[x-r*.8,y+r*.8]],3.6,bc);return}
    if(m==='closed'){h.line([[x-r,y],[x,y+r*.5],[x+r,y]],3.8,bc);return}
    h.shape(circ(x,y,r,r*1.05,12),W,{ox:0,oy:0,sc:1,w:2.3,amp:.45,closed:1,famp:.25});
    let lx=.06,ly=.1;const lk=s.face.look&&(L.pose==='idle'||L.pose==='walk'||L.pose==='dirty')?s.face.look[i]:null;if(lk){lx=lk[0];ly=lk[1]}if(m==='hope'){lx=.15;ly=-.45}if(m==='strain'){lx=.1;ly=.1}if(m==='whistle'){lx=-.4;ly=-.5}if(m==='down'||m==='sad')ly=.6;if(m==='smug'){lx=.12;ly=.5}if(L.pose==='jump'){lx=.4;ly=-.35}if(L.pose==='eat')lx=.35;
    const px=x+lx*r*.4,py=y+ly*r*.4;
    const ir=s.irises?s.irises[i]:s.iris;if(ir){h.dot(px,py,r*.68,r*.72,ir);h.dot(px,py,r*.34,r*.36)}else{const pr=s.face.pupil||.57;h.dot(px,py,r*pr,r*(pr+.03))}
    h.dot(px-r*.2,py-r*.26,r*.2,r*.2,W);h.dot(px+r*.2,py+r*.22,r*.09,r*.09,W);
    if(m==='smug'){const ly2=y-r*.05;h.acc.push(`<path d="M${R1(x-r-1.5)} ${R1(ly2)}L${R1(x-r-1.5)} ${R1(y-r-3)}L${R1(x+r+1.5)} ${R1(y-r-3)}L${R1(x+r+1.5)} ${R1(ly2)}Z" fill="${s.hcol}"/>`);h.line([[x-r-2,ly2],[x+r+2,ly2]],3.4,bc)}
    const inner=i===0?1:-1;// brow: inner end is toward the other eye
    if(m==='strain'){h.line([[x-r*1.1,y-r*1.3-(inner>0?4:0)],[x+r*1.1,y-r*1.3-(inner>0?0:4)]],3,bc);if(i===0){h.acc.push(`<path d="M${R1(x-r-1.5)} ${R1(y-r*.15)}L${R1(x-r-1.5)} ${R1(y-r-3)}L${R1(x+r+1.5)} ${R1(y-r-3)}L${R1(x+r+1.5)} ${R1(y-r*.15)}Z" fill="${s.hcol}"/>`);h.line([[x-r-2,y-r*.15],[x+r+2,y-r*.15]],2.6,bc)}}
    else if(m==='whistle'){h.line([[x-r*1.1,y-r*1.6],[x+r*1.1,y-r*1.75]],2.6,bc)}
    else if(m==='hope'){h.dot(px+r*.22,py+r*.05,r*.12,r*.12,W);h.line([[x-r*1.1,y-r*1.45-(inner<0?5:0)],[x+r*1.1,y-r*1.45-(inner>0?5:0)]],2.6,bc)}
    else if(m==='sad')h.line([[x-r*1.1,y-r*1.25-(inner<0?5:0)],[x+r*1.1,y-r*1.25-(inner>0?5:0)]],3.6,bc);
    else if(f.brow==='angry'&&L.pose!=='happy'&&L.pose!=='pet')h.line([[x-r*1.15,y-r*1.3-(inner>0?0:6)],[x+r*1.15,y-r*1.3-(inner>0?6:0)]],4.6,bc);
    else if(f.eyes==='smug'&&i===1)h.line([[x-r*1.1,y-r*1.6],[x+r*1.1,y-r*2.1]],3.4,bc);
    else if(f.brow==='eager'&&m!=='down')h.line([[x-r*.55,y-r*2.0-(inner>0?0:2)],[x+r*.55,y-r*2.0-(inner>0?2:0)]],2.8,bc);
    else if(f.brow==='curious'&&i===1&&m!=='down')h.line([[x-r*1.1,y-r*1.7],[x,y-r*2.4],[x+r*1.2,y-r*1.9]],2.8,bc);
    else if(f.brow==='soft'&&m!=='down')h.line([[x-r*1.1,y-r*1.45-(inner>0?0:3)],[x+r*1.1,y-r*1.45-(inner>0?3:0)]],2.6,bc);
  });
  const N=noseLocal(s),[nx,ny]=HT(N);
  h.dot(nx,ny,4.6*sf,3.5*sf);if(L.blueNose)h.dot(nx+1.5*sf,ny-.5,2.6*sf,2*sf,'#7CC8FF');
  const M=p=>HT([N[0]+p[0]*sf,N[1]+p[1]*sf]);
  const mo=L.ex&&L.ex.mouth&&L.ex.mouth(h,s,L,M,sf,N)?'':f.mouth;// v2.13: an expression may draw its own mouth (true = drawn, the pose's mouth is skipped)
  const tongue=(len)=>{h.shape([[-9,8],[1,8],[0,8+len],[-5,11+len],[-10,8+len]].map(M),'#FF6F9A',{w:3,ox:0,oy:0,sc:1,closed:1});h.line([[-4.5,10],[-4.5,6+len]].map(M),2.2,'#C9406A')};
  if(mo==='smile'||mo==='tongue'||mo==='sleep'){if(mo==='tongue'){if(s.face.tside&&L.pose!=='happy'){h.shape([[-12,8],[-3,9],[-6,24],[-13,27],[-17,21]].map(M),'#FF6F9A',{w:3,ox:0,oy:0,sc:1,closed:1});h.line([[-9,11],[-11,21]].map(M),2.2,'#C9406A')}else tongue(L.pose==='happy'?16:11)}h.line([[-17,5],[-9,11],[0,9],[5,3]].map(M),mo==='sleep'?3:3.8)}
  if(mo==='pant'){h.shape([[-17,5],[4,4],[1,14],[-14,15]].map(M),'#7A1F2E',{w:3,ox:0,oy:0,sc:1});h.shape([[-11,10],[-1,10],[-1,30],[-6,34],[-12,30]].map(M),'#FF6F9A',{w:3,ox:0,oy:0,sc:1,closed:1});h.line([[-6,13],[-6,28]].map(M),2.2,'#C9406A')}
  if(mo==='yawn'){h.shape([[-17,2],[5,1],[4,24],[-6,30],[-15,24]].map(M),'#7A1F2E',{w:3.2,ox:0,oy:0,sc:1});h.shape([[-12,20],[0,19],[1,25],[-5,29],[-11,25]].map(M),'#FF6F9A',{noline:1,ox:0,oy:0});h.line([[-11,19],[-5,15],[0,19]].map(M),2,'#C9406A');h.line([[-15,3],[-14,7]].map(M),2.2,W);h.line([[2,2],[1,6]].map(M),2.2,W)}
  if(mo==='howl'){h.shape(circ(0,0,6,8,10).map(q=>M([q[0]-3,q[1]+15])),'#7A1F2E',{w:3.2,ox:0,oy:0,sc:1,closed:1})}
  if(mo==='bark'){h.shape([[-18,3],[6,1],[3,22],[-13,24]].map(M),'#7A1F2E',{w:3.2,ox:0,oy:0,sc:1});h.shape([[-11,16],[0,15],[-2,23],[-10,23]].map(M),'#FF6F9A',{noline:1,ox:0,oy:0});h.line([[-15,5],[-13,9]].map(M),2.4,W)}
  if(mo==='dead'){h.line([[-15,7],[-6,9],[3,7]].map(M),3);h.shape([[-8,8],[0,8],[1,20],[-4,24],[-9,19]].map(M),'#FF6F9A',{w:2.8,ox:0,oy:0,sc:1,closed:1})}
  if(mo==='tight'){h.line([[-15,10],[-10,8],[-5,11],[0,8],[4,10]].map(M),3.2)}
  if(mo==='whistle'){h.shape(circ(0,0,3.6,3.6,8).map(q=>M([q[0]-4,q[1]+11])),'#7A1F2E',{w:2.6,ox:0,oy:0,sc:1,closed:1})}
  if(mo==='smirk')h.line([[-16,9],[-6,11],[3,6],[7,0]].map(M),3.8);
  if(mo==='frown')h.line([[-16,14],[-7,8],[2,13]].map(M),3.8);
  if(mo==='sammy'){h.line([[-21,1],[-17,9],[-9,12],[-2,9],[4,7],[6,-2]].map(M),3.8,INK,1.6);h.line([[-22,-2],[-19,2]].map(M),2.2,PEN,.3);h.line([[8,-3],[8,2]].map(M),2.2,PEN,.3)}
  if(mo==='grump'){h.line([[-17,13],[-11,9],[-5,11],[1,9],[5,12]].map(M),3.6);h.line([[-20,6],[-17,13]].map(M),2.2,PEN,.4)}
  if(mo==='o')h.shape(circ(0,0,5,6.5,9).map(q=>M([q[0]-1,q[1]+16])),'#7A1F2E',{w:3.2,ox:0,oy:0,sc:1,closed:1});
  if(s.face.grinA&&(mo==='grin'||mo==='open'))grinA(h,M);// v2.12 ART A: the pitbull's wide grin
  else if(mo==='grin'||mo==='open'){h.shape([[-17,5],[4,4],[0,16],[-12,18]].map(M),'#7A1F2E',{w:3.4,ox:0,oy:0,sc:1});h.shape([[-12,13],[-1,12],[-3,18],[-10,18]].map(M),'#FF6F9A',{noline:1,ox:0,oy:0})}
  if(mo==='chew'){h.shape(circ(0,0,5,3.5,8).map(q=>M([q[0]-6,q[1]+9])),'#7A1F2E',{w:3,ox:0,oy:0,sc:1,closed:1});[[6,16],[-16,18],[2,24]].forEach(c=>{const p=M(c);h.dot(p[0],p[1],2,1.6,'#C98A4E')});if(L.k===1)h.text('nom',HT([N[0]+16*sf,N[1]-6*sf])[0],HT([N[0]+16*sf,N[1]-6*sf])[1],14,INK,-8)}
  if(s.face.drool&&(L.pose==='idle'||L.pose==='happy'||L.pose==='eat'||L.pose==='walk')){const p=M([-15,12]);h.shape([[p[0],p[1]],[p[0]+3,p[1]+7],[p[0],p[1]+10],[p[0]-3,p[1]+7]],'#9EDCFF',{w:2,ox:0,oy:0,sc:1,closed:1})}
  if(s.face.sweet&&!L.blush&&L.pose!=='sad'){[[hx*(e0[0]-.1),hy*(e0[1]+.48)],[hx*(e1[0]+.2),hy*(e1[1]+.5)]].forEach(p=>{const [x,y]=HT(p);h.acc.push(`<ellipse cx="${R1(x)}" cy="${R1(y)}" rx="${R1(7*sf)}" ry="${R1(4*sf)}" fill="#FF8FAE" opacity=".5"/>`)})}
  if(L.blush){[[hx*(e0[0]-.12),hy*(e0[1]+.5)],[hx*(e1[0]+.2),hy*(e1[1]+.5)]].forEach(p=>{const [x,y]=HT(p);h.acc.push(`<ellipse cx="${R1(x)}" cy="${R1(y)}" rx="${R1(9*sf)}" ry="${R1(5*sf)}" fill="#FF5C8A" opacity=".55"/>`);h.line([[x-6*sf,y+2],[x-2*sf,y-2],[x+2*sf,y+2],[x+6*sf,y-2]],2,'#E8326A')})}
  if(L.tear){const [x,y]=HT([eyes[1][0],eyes[1][1]]);const r=eyes[1][2];h.shape([[x,y+r+2],[x+4,y+r+10],[x,y+r+14],[x-4,y+r+10]],'#5BC8FF',{w:2.6,ox:0,oy:0,sc:1,closed:1})}
}

/* ---------- outfits ---------- */
const OUT={head:['Party Hat','Flower Crown','Acorn Cap','Rain Hat','Pom-pom Beanie','Chef Hat','Wizard Hat','Sun Hat','Cowboy Hat','Astronaut Helmet','Leaf Beret','Witch Hat','Reindeer Antlers','Year of the Sheep Hood','Sailor Cap','Crayon Crown'],eyes:['Heart Sunglasses','Explorer Goggles'],neck:['Red Bandana','Bow Tie','Seashell Necklace','Clover Collar','Rainbow Collar','Sailor Collar','Knit Scarf','Autumn Scarf','Parade Rosette','Candy Corn Bandana','Snowflake Snood','Ugly Sweater Rosette','Shibuya Bandana','Asakusa Bandana','Tokyo Tower Bandana','Sunflower Collar','Golden Collar','Lion Mane','Jingle Bell Collar'],body:['Yellow Raincoat','Knit Winter Sweater','Superhero Cape','Mossy Poncho','Frog Raincoat','Polka-dot Raincoat','Bubble Raincoat','Happi Coat','Bumblebee Suit','Cozy Hoodie','Tutu','Pyjamas','Ghost Sheet','Pumpkin Suit','Vampire Cape','Bat Wings','Very Ugly Sweater','Pumpkin Patch Suit','Trick-or-Treat Ghost','Little Bat Costume','Doggy Life Vest',
  'Little Witch Hat & Cape','Scarecrow Overalls','Mummy Wraps','Skeleton Suit','Black Cat Ears & Bow','Pirate Hat & Sash','Dinosaur Hood','Little Owl Wings','Wizard Robe & Star Hat',
  'Father Christmas Suit','Little Elf Outfit','Gingerbread Pup Suit','Snowman Suit','Polar Bear Hood','Penguin Suit','Puffer Jacket','Nutcracker Jacket & Hat','Snowflake Wings']};// v2.17.1 Halloween Market costumes; Winter Market 2026 costumes
function coatPts(s){const b=s.body,p=[],f=s.fluff?1.12:1.08;for(let a=-108;a<=108;a+=12){const t=a*D2R;p.push([Math.cos(t)*b.rx*f,Math.sin(t)*b.ry*(f+.04)])}return p}
function drawCape(h,s,L,B){
  // billows up and back behind the body, so most of it shows above the back and past the rump
  const b=s.body,fl=L.pose==='jump'?1.25:1,w=h.J(3),cw=Math.min(b.rx,s.fluff?32:46),nx=b.rx*.5,sl=L.pose==='sleep',up=(sl?.55:1)*(s.fluff?.6:1);
  const p=[[nx,-b.ry*.9],[nx-.5*cw,-b.ry*(1.25+.5*up)+w],[nx-1.2*cw*fl,-b.ry*(1.3+.9*up)],[nx-1.85*cw*fl,-b.ry*(1.0+.8*up)-w],[nx-2.05*cw*fl,-b.ry*.2],[nx-1.9*cw*fl,b.ry*.55+w],[nx-1.4*cw,b.ry*.4],[nx-.6*cw,-b.ry*.2]];
  h.shape(p.map(B).map(q=>[q[0],Math.min(q[1],GY)]),'#E8322B',{w:4.4});
  const st=B([nx-1.35*cw*fl,-b.ry*(1.0+.7*up)]);h.shape(circ(st[0],st[1],6,6,5).map((q,i)=>i%1?q:q),'#FFC21A',{w:2.6,ox:0,oy:0,sc:1});
}
function drawCapeTie(h,s,L,B){const b=s.body,c=B([b.rx*.5,-b.ry*.82]);h.dot(c[0],c[1],4.5,4.5,'#FFC21A');}
function drawCoat(h,s,L,B,kind){
  const b=s.body,p=coatPts(s);
  if(BODY2[kind])return BODY2[kind](h,s,L,B,p);
  if(kind==='Frog Raincoat'||kind==='Polka-dot Raincoat'||kind==='Bubble Raincoat'){
    const hood=B([b.rx*.62,-b.ry*1.05]),bub=kind==='Bubble Raincoat',col=kind==='Frog Raincoat'?'#7BCB5A':kind==='Polka-dot Raincoat'?'#FF8FB8':'#CFEFFF';
    h.shape(circ(hood[0]-4,hood[1]-2,b.ry*.75,b.ry*.6,9),col,{w:3.6,fop:bub?.45:0});h.shape(p.map(B),col,{w:3.8,fop:bub?.42:0});
    if(kind==='Frog Raincoat'){[-1,1].forEach(sd=>{const e0=B([b.rx*(.18+sd*.16),-b.ry*1.12]),e=[e0[0],e0[1]];h.shape(circ(e[0],e[1],5.5,5.5,8),'#7BCB5A',{w:2.6,ox:0,oy:0,sc:1,closed:1});h.dot(e[0],e[1]-.5,3.4,3.4,W);h.dot(e[0]+.6,e[1],1.8,1.8,INK)});
      h.line([[b.rx*.05,b.ry*.35],[b.rx*.35,b.ry*.5],[b.rx*.65,b.ry*.35]].map(B),2.4,'#3E8A35');[[b.rx*.4,-b.ry*.1],[b.rx*.45,b.ry*.25]].forEach(q=>{const c=B(q);h.dot(c[0],c[1],2.8,2.8,'#3E8A35')})}
    if(kind==='Polka-dot Raincoat'){for(let i=0;i<9;i++){const a=-.9+i*.22,q=[Math.cos(a*2)*b.rx*(.2+(i%3)*.28),(i%3-1)*b.ry*.42],c=B(q);h.dot(c[0],c[1],3.6,3.6,W)}h.line(p.slice(-6).map(B),5.5,'#E04F86',.7)}
    if(kind==='Bubble Raincoat'){h.line([[-b.rx*.6,-b.ry*.55],[-b.rx*.2,-b.ry*.85]].map(B),3.6,W,.3);h.line([[b.rx*.55,-b.ry*.5],[b.rx*.7,-b.ry*.15]].map(B),3,W,.3);[[-b.rx*.3,b.ry*.2],[b.rx*.2,b.ry*.4]].forEach(q=>{const c=B(q);h.acc.push(`<circle cx="${R1(c[0])}" cy="${R1(c[1])}" r="3" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>`)});h.line(p.slice(-6).map(B),3.6,'#8CC8E8',.7)}
    return}
  if(kind==='Mossy Poncho'){const f=s.fluff?1.14:1.1,cw=Math.min(b.rx,58),top=[];for(let a=-172;a<=-8;a+=14){const t=a*D2R;top.push([b.rx*.5+Math.cos(t)*cw*f,Math.sin(t)*b.ry*f])}
    const fr=[];const x0=top[top.length-1][0],x1=top[0][0];for(let i=0;i<=10;i++){const x=x0+(x1-x0)*i/10;fr.push([x,b.ry*(.38+(i%2?.16:0))])}
    h.shape(top.concat(fr).map(B),'#86B46A',{w:3.8,step:9});
    for(let i=0;i<9;i++){const q=[b.rx*.5+(h.r()-.5)*cw*1.5,-b.ry*(.15+h.r()*.6)],c=B(q);h.dot(c[0],c[1],2.4,1.8,'#5E8F4E')}
    for(let i=1;i<10;i+=2){const x=x0+(x1-x0)*i/10;h.line([[x,b.ry*.5],[x+1,b.ry*.72]].map(B),2,'#5E8F4E')}
    const lf=B([b.rx*.2,-b.ry*.72]);h.shape([[lf[0]-7,lf[1]+2],[lf[0],lf[1]-7],[lf[0]+8,lf[1]+1],[lf[0],lf[1]+6]],'#B6D96B',{w:2.4,ox:0,oy:0,sc:1});h.line([[lf[0]-6,lf[1]+2],[lf[0]+7,lf[1]+1]],1.6,'#5E8F4E');return}
  if(kind==='Yellow Raincoat'){const hood=B([b.rx*.62,-b.ry*1.05]);h.shape(circ(hood[0]-4,hood[1]-2,b.ry*.75,b.ry*.6,9),'#FFF27A',{w:4.2});h.shape(p.map(B),'#FFF27A',{w:4.6});h.line(p.slice(-6).map(B),6.5,'#1FA6A0',.7);h.line(p.slice(0,5).map(B),6.5,'#1FA6A0',.7);h.line([[-b.rx*.15,b.ry*.62],[b.rx*.9,b.ry*.5]].map(B),4,W,.5);h.line([[b.rx*.25,-b.ry*.9],[b.rx*.55,-b.ry*.35],[b.rx*.85,-b.ry*.75]].map(B),3.6);
    [[b.rx*.35,b.ry*.05],[b.rx*.4,b.ry*.55]].forEach(q=>{const c=B(q);h.dot(c[0],c[1],3.2,3.2)});h.line([[-b.rx*.1,b.ry*.3],[b.rx*.1,b.ry*.32]].map(B),3);}
  else{h.shape(p.map(B),'#D7263D',{w:4.6});
    [-.32,.22].forEach(yy=>{const y=yy*b.ry*1.05,half=Math.sqrt(Math.max(0,1-yy*yy))*b.rx*1.02,x0=-b.rx*.24,pts=[];for(let x=x0,i=0;x<half-3;x+=7,i++)pts.push([x,y+(i%2?-3.5:3.5)]);if(pts.length>1)h.line(pts.map(B),3.2,W,.6)});
    const hm=[];for(let i=0;i<5;i++){const yy=-.95+i*.47;hm.push([-b.rx*.2,yy*b.ry],[-b.rx*.32,yy*b.ry])}
    h.line([[b.rx*.84,-b.ry*.72],[b.rx*1.02,-b.ry*.15]].map(B),6,'#9E1426',.6);}
}
function neckAnchor(s,HT){const hx=s.head.rx,hy=s.head.ry;return{c:HT([-hx*.12,hy*.86]),l:HT([-hx*.62,hy*.72]),r:HT([hx*.42,hy*.86]),tip:HT([-hx*.2,hy*1.5])}}
function clampG(p){return[p[0],Math.min(p[1],GY+5)]}
function drawNeck(h,s,L,HT,kind){
  if(NECK2[kind])return NECK2[kind](h,s,L,HT);
  if(kind==='Autumn Scarf')return drawAScarf(h,s,L,HT);if(kind==='Candy Corn Bandana')return drawCandyCorn(h,s,L,HT);if(kind==='Parade Rosette')return drawRosette(h,s,L,HT);
  if(kind==='Sailor Collar')return drawSailor(h,s,L,HT);if(kind==='Knit Scarf')return drawScarf(h,s,L,HT);
  const a=neckAnchor(s,HT);
  if(kind==='Red Bandana'){const t=clampG(a.tip);h.shape([a.l,a.r,t],'#E8322B',{w:4,step:9});
    [[.35,.3],[.55,.5],[.6,.25]].forEach(q=>{const x=a.l[0]+(a.r[0]-a.l[0])*q[0]+(t[0]-(a.l[0]+a.r[0])/2)*q[1],y=a.l[1]+(a.r[1]-a.l[1])*q[0]+(t[1]-(a.l[1]+a.r[1])/2)*q[1];h.dot(x,y,1.8,1.8,W)});}
  else if(kind==='Seashell Necklace'||kind==='Clover Collar'){
    const sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*8;return[x,Math.min(y,GY-18)]};
    const pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));
    if(kind==='Clover Collar'){h.line(pts,6.5,INK);h.line(pts,4.2,'#3FA24A',.4);const c=sag(.55);
      [[0,-6],[6,0],[0,6],[-6,0]].forEach(o=>h.shape(circ(c[0]+o[0],c[1]+5+o[1],4.6,4.6,7),'#5CC461',{w:2.2,ox:0,oy:0,sc:1,closed:1}));h.dot(c[0],c[1]+5,2,2,'#FFD84A');h.line([[c[0]+2,c[1]+10],[c[0]+5,c[1]+16]],2,'#3FA24A');
      h.acc.push(`<path d="M${R1(c[0]+12)} ${R1(c[1]-6)}l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z" fill="#FFD84A" stroke="${INK}" stroke-width="1"/>`)}
    else{h.line(pts,2.2,INK);[.2,.4,.6,.8].forEach((t,i)=>{const c=sag(t);if(i%2){h.dot(c[0],c[1]+2,2.6,2.6,'#FFF6EE')}else{const sh=[];for(let j=0;j<=6;j++){const an=Math.PI*(1.1+j/6*.8);sh.push([c[0]+Math.cos(an)*8.5,c[1]+10+Math.sin(an)*11])}sh.push([c[0],c[1]+10]);h.shape(sh,i?'#FFD2C2':'#FFE7B8',{w:2.2,step:6,ox:0,oy:0,sc:1,closed:1});h.line([[c[0],c[1]+9],[c[0]-3,c[1]+2]],1.2,INK);h.line([[c[0],c[1]+9],[c[0]+3,c[1]+2]],1.2,INK)}})}}
  else if(kind==='Rainbow Collar'){
    const sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*8;return[x,Math.min(y,GY-18)]};
    const cols=['#E5533D','#F29A38','#F2D04B','#6DBE5A','#4F8FD6','#8E63C7'];
    const pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));
    cols.forEach((col,i)=>{const offset=i*1.8-4.5;const offsetPts=pts.map(p=>[p[0],p[1]+offset]);h.line(offsetPts,2.8,col)});
    const tipPt=sag(.55);const starX=R1(tipPt[0]+8),starY=R1(tipPt[1]+10);
    // v2.6.1: the tag is a 5-point star (it was a 4-point sparkle), same centre and size
    const sc=starY+4.2,sp=[];for(let i=0;i<10;i++){const an=-Math.PI/2+i*Math.PI/5,rr=i%2?2.1:5;sp.push(R1(starX+Math.cos(an)*rr)+' '+R1(sc+Math.sin(an)*rr))}
    h.acc.push(`<path d="M${sp.join('L')}Z" fill="#F2C14E" stroke="${INK}" stroke-width="0.8" stroke-linejoin="round"/>`);}
  else{const c=a.c,d=[a.r[0]-a.l[0],a.r[1]-a.l[1]],m=Math.hypot(d[0],d[1])||1,u=[d[0]/m,d[1]/m],v=[-u[1],u[0]],S=11;
    const P=(x,y)=>[c[0]+u[0]*x+v[0]*y,c[1]+u[1]*x+v[1]*y];
    h.shape([P(0,0),P(-S*1.2,-S*.7),P(-S*1.3,S*.75)],'#2D6CDF',{w:3.6,step:8});h.shape([P(0,0),P(S*1.2,-S*.75),P(S*1.2,S*.7)],'#2D6CDF',{w:3.6,step:8});h.shape(circ(...P(0,0),3.6,3.6,6),'#1B4AA8',{w:3,ox:0,oy:0,sc:1,closed:1});}
}
function drawHat(h,s,L,HT,kind){
  if(HAT2[kind])return HAT2[kind](h,s,L,HT);
  const hx=s.head.rx,hy=s.head.ry;
  if(kind==='Rain Hat'){const base=[hx*.06,-hy*.7],P=p=>{const q=rot(p,-6);return HT([base[0]+q[0],base[1]+q[1]])},W2=hx*.62,H=hy*.6,cap=[];
    for(let i=0;i<=10;i++){const an=Math.PI+i/10*Math.PI;cap.push([Math.cos(an)*W2*.78,Math.sin(an)*H])}
    h.shape([[-W2*1.35,4],[-W2*.9,-2],[W2*.9,-2],[W2*1.15,2],[W2*.9,8],[-W2,8]].map(P),'#FFD43B',{w:3.4,step:8});h.shape(cap.map(P),'#FFD43B',{w:3.6,step:8});
    h.line([[-W2*.7,-H*.35],[W2*.7,-H*.38]].map(P),1.6,'#C99A12');h.line([[-W2*.4,0],[-W2*.5,H*.9]].map(P),1.8);return}
  if(kind==='Pom-pom Beanie'){const base=[hx*.06,-hy*.72],P=p=>{const q=rot(p,-4);return HT([base[0]+q[0],base[1]+q[1]])},W2=hx*.66,H=hy*.66,cap=[];
    for(let i=0;i<=10;i++){const an=Math.PI+i/10*Math.PI;cap.push([Math.cos(an)*W2,Math.sin(an)*H])}h.shape(cap.map(P),'#E8506A',{w:3.6,step:8});
    for(let i=-2;i<=2;i++)h.line([[i*W2*.32,-2],[i*W2*.28,-H*.75]].map(P),1.5,'#B5304A');h.shape([[-W2*1.05,-6],[W2*1.05,-6],[W2*1.05,6],[-W2*1.05,6]].map(P),'#FFF1E8',{w:3,step:8});
    const t=P([0,-H-4]);h.shape(scallop(t[0],t[1],7,7,7,.22),'#FFF1E8',{w:2.6,step:30,ox:0,oy:0,sc:1});return}
  if(kind==='Acorn Cap'){const base=[hx*.08,-hy*.78],P=p=>{const q=rot(p,-6);return HT([base[0]+q[0],base[1]+q[1]])};const W2=hx*.58,H=hy*.55,cap=[];
    for(let i=0;i<=10;i++){const an=Math.PI+i/10*Math.PI;cap.push([Math.cos(an)*W2,Math.sin(an)*H])}h.shape(cap.map(P),'#B07A45',{w:3.6,step:8});
    for(let i=-2;i<=2;i++){h.line([[i*W2*.3-W2*.2,-H*.1],[i*W2*.3+W2*.2,-H*.8]].map(P),1.4,'#7A4E26');h.line([[i*W2*.3+W2*.2,-H*.1],[i*W2*.3-W2*.2,-H*.8]].map(P),1.4,'#7A4E26')}
    h.line([[-W2*1.02,0],[W2*1.02,0]].map(P),3.4);h.tube([[0,-H],[3,-H-8]].map(P),3,'#7A4E26',{ow:3});return}
  if(kind==='Party Hat'){const base=/^(giant|bat)$/.test(s.ears)?[hx*.0,-hy*.82]:[hx*.12,-hy*.86],t=8,P=p=>{const q=rot(p,t);return HT([base[0]+q[0],base[1]+q[1]])};
    const W2=hx*.42,H=hy*1.25;h.shape([[-W2,0],[0,-H],[W2,0]].map(P),'#FF5CA8',{w:4,step:9});
    h.line([[-W2*.6,-H*.3],[W2*.6,-H*.32]].map(P),3.6,'#FFE14D',.6);h.line([[-W2*.32,-H*.62],[W2*.3,-H*.6]].map(P),3.4,'#38C6F4',.6);
    const top=P([0,-H]);h.shape(circ(top[0],top[1],5.5,5.5,8),'#FFE14D',{w:3.2,ox:0,oy:0,sc:1,closed:1});}
  else{const pts=[];for(let i=0;i<=6;i++){const t=i/6,a=Math.PI*(1-t);pts.push([Math.cos(a)*hx*.86,-hy*.45-Math.sin(a)*hy*.55])}
    h.line(pts.map(HT),4,'#2E9E3E');const cols=['#FF6FA8','#FFE14D','#B98CFF','#FF8A3D','#FF6FA8'];
    [1,2,3,4,5].forEach((i,j)=>{const c=HT(pts[i]);for(let k=0;k<5;k++){const a=k/5*Math.PI*2;h.dot(c[0]+Math.cos(a)*4.2,c[1]+Math.sin(a)*4.2,3.4,3.4,cols[j])}h.dot(c[0],c[1],2.4,2.4,'#FF9E1A')});}
}
function drawGoggles(h,s,L,HT){
  const f=s.face,hx=s.head.rx,hy=s.head.ry,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],er=s.eyes;
  const a=HT([hx*e0[0],hy*e0[1]]),b=HT([hx*e1[0],hy*e1[1]]),s0=Math.max(er[0],7)+4.5,s1=Math.max(er[1],7)+4.5;
  h.line([HT([-hx*.98,-hy*.25]),[a[0]-s0,a[1]]],5.5,'#8A5A34',.5);
  h.line([[a[0]+s0*.8,a[1]],[b[0]-s1*.8,b[1]]],4,'#8A5A34',.5);
  [[a,s0],[b,s1]].forEach(([c,z])=>{h.shape(circ(c[0],c[1],z,z,12),'#BFE6F7',{w:4.6,ox:0,oy:0,sc:1,closed:1,famp:.3,fop:.55,amp:.5});h.acc.push(`<circle cx="${R1(c[0])}" cy="${R1(c[1])}" r="${R1(z-2.6)}" fill="none" stroke="#C9A06A" stroke-width="2.2"/>`);h.line([[c[0]-z*.45,c[1]-z*.15],[c[0]-z*.1,c[1]-z*.5]],2.2,W,.2)});
}
function drawGlasses(h,s,L,HT){
  const f=s.face,hx=s.head.rx,hy=s.head.ry,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],er=s.eyes;
  const a=HT([hx*e0[0],hy*e0[1]]),b=HT([hx*e1[0],hy*e1[1]]),s0=Math.max(er[0],7)+5,s1=Math.max(er[1],7)+5;
  h.line([a,[(a[0]+b[0])/2,Math.min(a[1],b[1])-4],b],3.2);h.line([a,HT([-hx*.85,-hy*.2])],3.2);
  [[a,s0],[b,s1]].forEach(([c,z])=>{const p=[];for(let i=0;i<14;i++){const t=i/14*Math.PI*2;p.push([c[0]+z*.06*16*Math.pow(Math.sin(t),3),c[1]+1-z*.06*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))])}h.shape(p,'#FF2E74',{w:3.2,step:30,ox:0,oy:0,sc:1,famp:.4,fop:.88,amp:.6});h.dot(c[0]-z*.35,c[1]-z*.3,z*.18,z*.12,W)});
}
/* ---------- v2.4 Shop Day outfits ---------- */
// hat-local space: x right (toward the nose), y up is negative; P maps it onto the head like the Party Hat base point
function hatP(s,L,HT,dy,t){const hx=s.head.rx,hy=s.head.ry,sq=L.pose==='rollover'?.55:1,base=/^(giant|bat)$/.test(s.ears)?[0,-hy*(.82+dy)]:[hx*.1,-hy*(.84+dy)];return p=>{const q=rot([p[0],p[1]*sq],t);return HT([base[0]+q[0],base[1]+q[1]])}}
function star5(h,c,z,fill,w){const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?z*.45:z;p.push([c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r])}h.shape(p,fill,{w:w||2,step:30,ox:.6,oy:-.4,sc:1,amp:.35,famp:.3,closed:1})}
const HAT2={
 'Chef Hat'(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,0,6),W2=hx*.44,H=hy*1.2;
  h.shape(scallop(0,-H*.74,W2*1.42,H*.34,6,.16).map(P),W,{w:3.8,step:30,amp:.8});
  [[-.62,-.6,-.4,-.98],[.05,-.56,.15,-1.02],[.7,-.62,.55,-.92]].forEach(q=>h.line([[W2*q[0],H*q[1]],[W2*q[2],H*q[3]]].map(P),1.8,'#C9BFB0',.6));
  h.shape([[-W2,3],[-W2*1.06,-H*.52],[W2*1.06,-H*.52],[W2,3]].map(P),W,{w:3.6,step:8});
  for(let i=-2;i<=2;i++)h.line([[i*W2*.4,0],[i*W2*.43,-H*.46]].map(P),1.6,'#C9BFB0',.4);
  h.crayon(W2,H*.3,q=>P([q[0],q[1]-H*.62]),'#E8E2D8',4)},
 'Wizard Hat'(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.02,4),W2=hx*.46,H=hy*1.4,PU='#7B4FC9';
  h.shape([[-W2,0],[-W2*.5,-H*.52],[-W2*.22,-H*.8],[-W2*.55,-H*.98],[-W2*1.1,-H*.92],[-W2*.75,-H*1.1],[-W2*.05,-H*1.04],[W2*.18,-H*.66],[W2,0]].map(P),PU,{w:3.8,step:8});
  h.line([[-W2*.9,-4],[W2*.9,-4]].map(P),4.2,'#FFD84A',.5);
  h.shape(circ(0,1,W2*1.8,5.5,14).map(P),'#6A3FB5',{w:3.6,step:8});
  [[-.25,-.32,6],[.32,-.2,4.5],[-.08,-.62,4.5]].forEach(q=>star5(h,P([W2*q[0],H*q[1]]),q[2],'#FFE14D',1.8));
  const tp=P([-W2*1.1,-H*.92]);h.dot(tp[0],tp[1],3,3,'#FFE14D')},
 'Sun Hat'(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,.1,-6),W2=hx*.52,H=hy*.56,SW='#F4D27A',DK='#C9A04E',PK='#FF7EB6';
  const k=P([-W2*.96,-6]);h.tube([k,P([-W2*1.75,-2]),P([-W2*2.25,7])],3.4,PK,{ow:3});h.tube([k,P([-W2*1.55,3]),P([-W2*1.85,13])],3.4,PK,{ow:3});
  const br=[];for(let i=0;i<18;i++){const a=i/18*Math.PI*2;br.push([Math.cos(a)*hx*1.3*(1+.04*Math.sin(a*6)),2+Math.sin(a)*8.5])}
  h.shape(br.map(P),SW,{w:3.8,step:9});
  for(let i=-5;i<=5;i++){if(Math.abs(i)<2)continue;h.line([[i*hx*.22,-3],[i*hx*.24,7]].map(P),1.4,DK,.4)}
  h.line(br.slice(1,8).map(q=>[q[0]*.86,q[1]*.7]).map(P),1.4,DK,.4);
  const cap=[];for(let i=0;i<=10;i++){const an=Math.PI+i/10*Math.PI;cap.push([Math.cos(an)*W2,Math.sin(an)*H*1.2-2])}h.shape(cap.map(P),SW,{w:3.6,step:8});
  [[-.55,-.45,-.2,-.95],[.05,-.35,.35,-.9]].forEach(q=>h.line([[W2*q[0],H*q[1]],[W2*q[2],H*q[3]]].map(P),1.4,DK,.4));
  h.line([[-W2*.98,-6],[W2*.98,-6]].map(P),5.5,PK,.5);h.shape(circ(k[0],k[1],4,3.4,7),'#FF5CA8',{w:2.4,ox:0,oy:0,sc:1,closed:1})},
 'Cowboy Hat'(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,.05,-4),W2=hx*.52,H=hy*.74,BR='#A8683A',DK='#6E3F1C';
  h.shape([[-W2*.82,0],[-W2*.92,-H*.78],[-W2*.55,-H*1.04],[-W2*.08,-H*.84],[W2*.3,-H*1.06],[W2*.84,-H*.86],[W2*.82,0]].map(P),BR,{w:3.8,step:8});
  h.line([[-W2*.08,-H*.84],[-W2*.02,-H*.5]].map(P),2,DK,.4);
  h.line([[-W2*.84,-H*.2],[W2*.84,-H*.22]].map(P),4.6,'#4A2A14',.4);const bk=P([W2*.3,-H*.21]);h.dot(bk[0],bk[1],2.6,2.2,'#FFD84A');
  h.shape([[-W2*1.9,-H*.5],[-W2*1.82,-H*.18],[-W2*1.45,1.5],[-W2*.6,5],[W2*.6,5],[W2*1.45,1.5],[W2*1.82,-H*.18],[W2*1.9,-H*.5],[W2*1.62,-H*.42],[W2*1.3,-H*.12],[W2*.6,-2],[-W2*.6,-2],[-W2*1.3,-H*.12],[-W2*1.62,-H*.42]].map(P),BR,{w:3.6,step:7});
  h.line([[-W2*1.35,1],[-W2*.5,3.2],[W2*.5,3.2],[W2*1.35,1]].map(P),1.6,DK,.4)},
 'Astronaut Helmet'(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,pts=circ(0,0,hx,hy,16),N=noseLocal(s);
  earList(s).forEach(e=>earPose(s,L,e).forEach(q=>pts.push(q)));
  pts.push([N[0]+hx*.16,N[1]],[N[0],N[1]+hy*.55],[N[0]-hx*.3,N[1]+hy*.5]);
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;pts.forEach(q=>{x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])});
  const cx=(x0+x1)/2,cy=(y0+y1)/2,a=(x1-x0)/2,b=(y1-y0)/2;let k=0;pts.forEach(q=>{k=Math.max(k,Math.hypot((q[0]-cx)/a,(q[1]-cy)/b))});
  const lie=/^(rollover|playdead)$/.test(L.pose),rx=Math.min(a*k+5,lie||!s.face.snout?hx*1.75:a*1.06+4),ry=Math.min(b*k+5,hy*1.7),E=(an,f)=>[cx+Math.cos(an*D2R)*rx*f,cy+Math.sin(an*D2R)*ry*f],cl=q=>[q[0],Math.min(q[1],GY+3)];
  const bub=[];for(let i=0;i<24;i++)bub.push(E(i*15,1));
  h.shape(bub.map(HT).map(cl),'#CFEFFF',{w:3.8,fop:.25});
  const hl=[];for(let an=200;an<=250;an+=10)hl.push(E(an,.84));h.line(hl.map(HT).map(cl),4,W,.3);const hd=HT(E(262,.84));h.dot(hd[0],hd[1],2.4,2.4,W);
  const ring=[];for(let an=48;an<=150;an+=17)ring.push(E(an,1));h.tube(ring.map(HT).map(cl),6.5,'#B4BCC8',{ow:4.2});
  [70,100,130].forEach(an=>{const q=cl(HT(E(an,1)));h.dot(q[0],q[1],1.6,1.6,'#6E7886')})},
 'Antennae'(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry*(L.pose==='rollover'?.6:1),g=/^(giant|bat)$/.test(s.ears)?-.08:0;
  [[-.12+g,-.92,-.42+g,-1.62],[.24+g,-.9,.4+g,-1.66]].forEach(q=>{const a=[hx*q[0],hy*q[1]],c=[hx*q[2],hy*q[3]],m=[(a[0]+c[0])/2+hx*.1,(a[1]+c[1])/2];h.line([a,m,c].map(HT),3,INK,.5);const t=HT(c);h.shape(circ(t[0],t[1],4.6,4.6,8),'#2B2430',{w:2.4,ox:0,oy:0,sc:1,closed:1});h.dot(t[0]-1.4,t[1]-1.6,1.2,1.2,W)})},
 'Nightcap'(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.1,-6),W2=hx*.64,H=hy*.75,BL='#5B8FD8';
  const cone=[[W2,0],[W2*.55,-H*.85],[-W2*.1,-H*1.18],[-W2*.9,-H*1.0],[-W2*1.42,-H*.4],[-W2*1.58,H*.05],[-W2*1.2,-H*.42],[-W2*.72,-H*.62],[-W2*.62,-H*.3],[-W2,0]];
  h.shape(cone.map(P),'#F2F6FF',{w:3.6,step:8});
  [[[W2*.62,-H*.3],[-W2*.62,-H*.42]],[[W2*.3,-H*.72],[-W2*.68,-H*.7]],[[-W2*.18,-H*1.02],[-W2*.86,-H*.78]],[[-W2*.95,-H*.95],[-W2*1.25,-H*.48]]].forEach(q=>h.line(q.map(P),4.2,BL,.5));
  h.shape([[-W2*1.05,-5],[W2*1.05,-5],[W2*1.05,5],[-W2*1.05,5]].map(P),BL,{w:3,step:8});
  const t=P([-W2*1.56,H*.08]);h.shape(scallop(t[0],t[1],6.5,6.5,7,.22),W,{w:2.6,step:30,ox:0,oy:0,sc:1})}
};
function drawHood(h,s,L,HT){// Cozy Hoodie, hood up: a soft crescent over the back of the head, face and ears out
  const hx=s.head.rx,hy=s.head.ry,o=[],n=[];
  for(let an=-38;an>=-232;an-=14)o.push([Math.cos(an*D2R)*hx*1.16,Math.sin(an*D2R)*hy*1.2]);
  for(let an=-232;an<=-38;an+=14)n.push([hx*.14+Math.cos(an*D2R)*hx*.82,hy*.08+Math.sin(an*D2R)*hy*.8]);
  h.shape(o.concat(n).map(HT),'#D6CCC0',{w:3.8,step:9});h.line(n.map(HT),3.4,'#EDE6DC',.5);h.line(n.slice(2,-2).map(q=>[q[0]*1.05,q[1]*1.05]).map(HT),1.6,'#7E6E5F',.5)}
const BODY2={
 'Happi Coat'(h,s,L,B,p){const b=s.body,f=s.fluff?1.12:1.08;
  h.shape(p.map(B),'#3A4FA8',{w:4.6});h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.3,q[1]]),'#3A4FA8',6);
  const hem=[];for(let a=108;a>=30;a-=6)hem.push([Math.cos(a*D2R)*b.rx*f*.88,Math.sin(a*D2R)*b.ry*f*.8]);h.line(hem.map(B),7.5,INK,.5);h.line(hem.map(B),5.2,W,.5);
  const wave=(P0,P1,n)=>{const q=[];for(let i=0;i<=n*2;i++){const t=i/(n*2),x=P0[0]+(P1[0]-P0[0])*t,y=P0[1]+(P1[1]-P0[1])*t;q.push([x,y+(i%2?-2.2:2.2)])}return q};
  for(let i=0;i<hem.length-2;i+=2)h.line(wave(B(hem[i]),B(hem[i+2]),1),2,'#3A4FA8',.2);
  const sl=[[b.rx*.5,b.ry*.32],[b.rx*.82,b.ry*.62]];h.line(sl.map(B),7,INK,.5);h.line(sl.map(B),4.6,W,.5);h.line(wave(B(sl[0]),B(sl[1]),2),1.8,'#3A4FA8',.2);
  const ed=[];for(let a=-74;a<=58;a+=12)ed.push([Math.cos(a*D2R)*b.rx*f*.86,Math.sin(a*D2R)*b.ry*f*.86]);h.line(ed.map(B),6.5,INK,.5);h.line(ed.map(B),4.2,W,.5);
  const t=B([b.rx*.86,b.ry*.12]);h.line([[t[0],t[1]],[t[0]-5,t[1]+10]],3.2,'#E8322B',.5);h.line([[t[0],t[1]],[t[0]+3,t[1]+11]],3.2,'#E8322B',.5);h.shape(circ(t[0],t[1],4.2,3.4,7),'#E8322B',{w:2.4,ox:0,oy:0,sc:1,closed:1})},
 'Bumblebee Suit'(h,s,L,B,p){const b=s.body,f=s.fluff?1.12:1.08;
  h.shape(p.map(B),'#FFD23A',{w:4.6});
  [.66,.28,-.1].forEach(xx=>{const bw=b.rx*.09,y=x=>b.ry*(f+.02)*.94*Math.sqrt(Math.max(0,1-Math.pow(x/(b.rx*f),2)));
   const x0=b.rx*xx-bw,x1=b.rx*xx+bw;h.shape([[x0,-y(x0)],[x1,-y(x1)],[x1,y(x1)],[x0,y(x0)]].map(B),'#2B2430',{noline:1,ox:0,oy:0,step:7,famp:.9})});
  h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.3,q[1]]),'#FFD23A',6);
  const wl=Math.min(20,b.ry*.95),wb=[b.rx*.02,-b.ry*(s.fluff?1.05:.92)];
  [[-38,1.05,0],[-10,.85,7]].forEach(([an,sz,dx])=>{const c=[wb[0]+dx,wb[1]],e=circ(0,-wl*sz*.5,wl*sz*.36,wl*sz*.55,10).map(q=>{const r2=rot(q,an);return[c[0]+r2[0],c[1]+r2[1]]});
   h.shape(e.map(B),'#E6F6FF',{w:2.6,step:7,fop:.6,ox:0,oy:0,sc:1});h.line([c,[c[0]+Math.sin(an*D2R)*wl*sz*.6,c[1]-Math.cos(an*D2R)*wl*sz*.6]].map(B),1.6,'#8CC8E8',.3)})},
 'Cozy Hoodie'(h,s,L,B,p){const b=s.body,G='#D6CCC0',DK='#7E6E5F';
  if(!/^(cold|sleep)$/.test(L.pose)){const hood=B([b.rx*.6,-b.ry*1.05]);h.shape(circ(hood[0]-4,hood[1]-1,b.ry*.82,b.ry*.62,9),G,{w:3.8});h.line([[hood[0]-b.ry*.5,hood[1]],[hood[0]-b.ry*.1,hood[1]-b.ry*.32],[hood[0]+b.ry*.3,hood[1]-b.ry*.05]],2.4,DK,.4)}
  h.shape(p.map(B),G,{w:4.6});h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.3,q[1]]),G,7);
  for(let i=0;i<7;i++){const q=B([b.rx*(-.15+h.r()*1.0),b.ry*(h.r()-.5)*1.2]);h.dot(q[0],q[1],1.3,1.3,'#B1A493')}
  h.shape([[b.rx*.06,b.ry*.2],[b.rx*.62,b.ry*.14],[b.rx*.72,b.ry*.74],[-b.rx*.02,b.ry*.8]].map(B),'#C6BAAC',{w:2.6,step:8,ox:1.2,oy:-.8});
  h.line([[b.rx*.12,b.ry*.28],[b.rx*.02,b.ry*.7]].map(B),1.8,DK,.3);h.line([[b.rx*.58,b.ry*.22],[b.rx*.66,b.ry*.66]].map(B),1.8,DK,.3);
  h.line(p.slice(-6).map(B),5,DK,.7);h.line(p.slice(0,4).map(B),5,DK,.7);
  [[.8,-.55,.84,.05],[.7,-.6,.7,-.05]].forEach(q=>{h.line([[b.rx*q[0],b.ry*q[1]],[b.rx*q[2],b.ry*q[3]]].map(B),2.2,W,.4);const e=B([b.rx*q[2],b.ry*q[3]]);h.dot(e[0],e[1],2,2,DK)})},
 'Tutu'(h,s,L,B){// a flat flared skirt round the hips, seen from the side: three scalloped layers; the near hind leg is drawn over the body, under the skirt
  const b=s.body,lie=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose),sq=lie?.68:1,cx=-b.rx*(b.long?.5:.36),R0=s.fluff?b.rx*.55:Math.min(b.rx*.62,34)+6,H0=(b.ry*(s.fluff?.3:.4)+5)*sq,cl=q=>[q[0],Math.min(q[1],GY-1)];
  h._legOnly='NH';drawLegs(h,s,L);h._legOnly=0;
  [['#FF7AB2',1,.56],['#FF9EC8',.88,.4],['#FFC2DE',.76,.24]].forEach(([col,k,cy])=>{
   const pts=scallop(0,0,R0*k,H0*(.55+.45*k),14,.16).map(q=>[cx+q[0],b.ry*cy*sq+q[1]]);h.shape(pts.map(B).map(cl),col,{w:2.8,step:30,amp:.8})});
  const wb=[];for(let i=0;i<=6;i++){const t=-1+i/3;wb.push([cx+t*R0*.66,b.ry*(.24*sq-.16)+Math.abs(t)*-2])}h.line(wb.map(B).map(cl),4.2,'#E04F86',.5);
  [[-.5,.5],[.1,.7],[.55,.45]].forEach(q=>{const c=cl(B([cx+q[0]*R0,b.ry*q[1]*sq]));h.line([[c[0]-2.5,c[1]-2.5],[c[0]+2.5,c[1]+2.5]],1.4,'#E04F86',.2);h.line([[c[0]+2.5,c[1]-2.5],[c[0]-2.5,c[1]+2.5]],1.4,'#E04F86',.2)})},
 'Pyjamas'(h,s,L,B,p){const b=s.body,f=s.fluff?1.12:1.08,BL='#5B8FD8',DK='#3F6FB8';
  h.shape(p.map(B),'#EEF4FF',{w:4.6});
  const y=x=>b.ry*(f+.04)*.9*Math.sqrt(Math.max(0,1-Math.pow(x/(b.rx*f),2)));
  for(let x=-b.rx*.22;x<b.rx*f*.95;x+=9){if(Math.abs(x-b.rx*.7)<5)continue;h.line([[x,-y(x)],[x+1.5,y(x+1.5)]].map(B),3.8,BL,.6)}
  h.line(p.slice(-6).map(B),5,DK,.7);h.line(p.slice(0,4).map(B),5,DK,.7);
  h.line([[b.rx*.7,-b.ry*.62],[b.rx*.72,b.ry*.72]].map(B),2.4,DK,.4);
  [-.35,.05,.45].forEach(yy=>{const c=B([b.rx*.71,b.ry*yy]);h.shape(circ(c[0],c[1],3,3,7),W,{w:1.8,ox:0,oy:0,sc:1,closed:1});h.dot(c[0],c[1],.9,.9,DK)})}
};
function drawSailor(h,s,L,HT){
  const a=neckAnchor(s,HT),c=a.c,d=[a.r[0]-a.l[0],a.r[1]-a.l[1]],m=Math.hypot(d[0],d[1])||1,u=[d[0]/m,d[1]/m],v=[-u[1],u[0]],S=m*(/^(howl|rollover|playdead)$/.test(L.pose)?.36:.6);
  const P=(x,y)=>[c[0]+u[0]*x*S+v[0]*y*S,Math.min(GY-1,c[1]+u[1]*x*S+v[1]*y*S)],tl=q=>[q[0],Math.min(q[1],GY+1)];
  h.shape([P(-1.25,-.15),P(-1.95,.3),P(-1.8,1.42),P(-.5,1.36),P(.12,1.0),P(.6,1.5),P(1.08,.36),P(1.02,-.18),P(0,-.06)],W,{w:3.8,step:8});
  h.line([P(-1.72,.44),P(-1.6,1.2),P(-.55,1.14),P(.1,.8),P(.6,1.24),P(.86,.42)],3.2,'#23367A',.4);
  const k=P(.6,1.42);h.line([k,tl([k[0]-4,k[1]+10])],3.4,'#E8322B',.5);h.line([k,tl([k[0]+4,k[1]+10])],3.4,'#E8322B',.5);h.shape(circ(k[0],k[1],4.4,3.6,7),'#E8322B',{w:2.4,ox:0,oy:0,sc:1,closed:1})}
function drawScarf(h,s,L,HT){
  const a=neckAnchor(s,HT),hy=s.head.ry,RD='#D7263D',CR='#FFF1D6';
  const sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*7;return[x,Math.min(y,GY-3)]};
  const band=[];for(let i=0;i<=8;i++)band.push(sag(-.12+i/8*.9));h.tube(band,8,RD,{ow:4.6});
  const xs=(P0,P1,w)=>{const dx=P1[0]-P0[0],dy=P1[1]-P0[1],mm=Math.hypot(dx,dy)||1,nx=-dy/mm*w,ny=dx/mm*w,mx=(P0[0]+P1[0])/2,my=(P0[1]+P1[1])/2;h.line([[mx-nx,my-ny],[mx+nx,my+ny]],3,CR,.3)};
  for(let i=1;i<band.length-1;i+=2)xs(band[i-1],band[i+1],4.4);
  const k=sag(.62),dn=Math.max(hy*.95,16),e1=clampG([k[0]+3,Math.min(k[1]+dn*.5,GY-4)]),e2=[k[0]-1,Math.min(k[1]+dn,GY-3)],end=[e2[0]+(e2[1]>=GY-3?-dn*.5:0),e2[1]];
  const tail=[k,e1,end];h.tube(tail,8,RD,{ow:4.6});
  const T2=dense(tail,false,6);for(let i=2;i<T2.length-1;i+=2)xs(T2[i-1],T2[i+1],4.4);
  const z=T2[T2.length-1],zz=T2[T2.length-2],dx=z[0]-zz[0],dy=z[1]-zz[1],mm=Math.hypot(dx,dy)||1,ux=dx/mm,uy=dy/mm;
  for(let j=-1.5;j<=1.5;j++){const bx=z[0]-uy*j*2.6,by=z[1]+ux*j*2.6;h.line([[bx,by],[Math.max(4,bx+ux*6),Math.min(by+uy*6,GY+3)]],1.8,RD,.4)}
  h.shape(circ(k[0],k[1],5.5,4.6,8),RD,{w:2.6,ox:0,oy:0,sc:1,closed:1})}
/* ---------- v2.5 Autumn & New Pups outfits ---------- */
HAT2['Leaf Beret']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,.02,-10),W2=hx*.6,H=hy*.4,RU='#B5532A',DK='#7E3416';
  const cr=[];for(let i=0;i<16;i++){const a=i/16*Math.PI*2;cr.push([-W2*.28+Math.cos(a)*W2*1.28*(1+.05*Math.sin(a*3)),-H*.95+Math.sin(a)*H*.8])}
  h.shape(cr.map(P),RU,{w:3.8,step:8});h.crayon(W2,H*.45,q=>P([q[0]-W2*.3,q[1]-H*1.05]),RU,4);
  h.shape([[-W2*.84,2],[-W2*.9,-H*.32],[W2*.82,-H*.32],[W2*.78,2]].map(P),DK,{w:3.2,step:8});
  h.tube([[-W2*.3,-H*1.7],[-W2*.18,-H*2.15],[-W2*.02,-H*2.3]].map(P),2.4,DK,{ow:2.8});
  const c=P([W2*.5,-H*.2]),lf=[[0,-8],[3,-3],[8,-5],[5,1],[8,5],[2,4],[0,9],[-2,4],[-8,5],[-5,1],[-8,-5],[-3,-3]].map(q=>{const r2=rot(q,-25);return[c[0]+r2[0]*.95,c[1]+r2[1]*.95]});
  h.shape(lf,'#E8A030',{w:2.4,step:30,ox:.8,oy:-.6,sc:1,amp:.4,closed:1});h.line([c,[c[0]+3,c[1]+8]],1.6,'#9A5A1A',.2);h.line([[c[0]-4,c[1]-2],[c[0]+4,c[1]+2]],1.4,'#9A5A1A',.2)};
BODY2['Pumpkin Suit']=function(h,s,L,B){// round as a pumpkin, crayon ribs, a ring of green leaves at the neck; rounder still when sitting
  const b=s.body,f=s.fluff?1.1:1.06,sit=/^(sit|beg|yawn|howl|paw|scratch|dance)$/.test(L.pose),OR='#F08A24',DK='#C25E12',GR='#5E9E3A',GD='#3E6E22',cl=q=>[q[0],Math.min(q[1],GY-1)];
  const rx=b.rx*f,up=b.ry*(f+.12),dn=b.ry*(f+(sit?.42:.22)),E=a=>{const c=Math.cos(a),sn=Math.sin(a);return[c*rx*(1+.035*Math.cos(a*6)),sn*(sn>0?dn:up)]};
  const pts=[];for(let i=0;i<22;i++)pts.push(E(i/22*Math.PI*2));
  h.shape(pts.map(B).map(cl),OR,{w:4.6});h.crayon(rx*.8,b.ry*.85,B,OR,8);
  [-.64,-.24,.18,.58].forEach(xx=>{const x=xx*rx,yy=Math.sqrt(Math.max(0,1-xx*xx));h.line(dense([[x*.84,-up*yy*.86],[x*1.06,0],[x*.84,dn*yy*.86]],false,6).map(B).map(cl),2.6,DK,.5)});
  [[.56,-.98],[.8,-.74],[.97,-.36],[1.02,.06]].forEach(([x,y],i)=>{const c=B([rx*x,up*y]),an=Math.atan2(y*up,x*rx)/D2R+(L.bT.a||0)+(i%2?14:-10),lf=[[0,0],[6,-4],[12,-2],[16,2],[10,6],[4,5]].map(q=>{const r2=rot(q,an);return[c[0]+r2[0],c[1]+r2[1]]});
   h.shape(lf.map(cl),i%2?GR:'#74B04A',{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.5});h.line([lf[0],lf[3]].map(cl),1.6,GD,.2)});
  const v=B([rx*.42,-up*1.02]);h.line(spiral(v[0],v[1]-3,.5,4.5,1.1,9,1).map(cl),2,GD,.3)};
function drawAScarf(h,s,L,HT){// Autumn Scarf: long, mustard and rust stripes, one end hanging to the knees
  const a=neckAnchor(s,HT),hy=s.head.ry,MU='#E3A72F',RU='#B5532A';
  const sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*7;return[x,Math.min(y,GY-3)]};
  const band=[];for(let i=0;i<=8;i++)band.push(sag(-.14+i/8*.94));h.tube(band,9,MU,{ow:4.6});
  const xs=(P0,P1,w)=>{const dx=P1[0]-P0[0],dy=P1[1]-P0[1],mm=Math.hypot(dx,dy)||1,nx=-dy/mm*w,ny=dx/mm*w,mx=(P0[0]+P1[0])/2,my=(P0[1]+P1[1])/2;h.line([[mx-nx,my-ny],[mx+nx,my+ny]],3.8,RU,.3)};
  for(let i=1;i<band.length-1;i+=2)xs(band[i-1],band[i+1],4.6);
  const k=sag(.6),dn=Math.max(hy*1.35,22),e1=clampG([k[0]-3,Math.min(k[1]+dn*.5,GY-4)]),e2=[k[0]+2,Math.min(k[1]+dn,GY-3)],end=[e2[0]+(e2[1]>=GY-3?-dn*.55:0),e2[1]],lie=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose);
  const tail=lie?[k,[k[0]-dn*.45,Math.min(k[1]+6,GY-4)],[k[0]-dn*1.05,GY-4]]:[k,e1,end];h.tube(tail,9,MU,{ow:4.6});
  const T2=dense(tail,false,6);for(let i=2;i<T2.length-1;i+=2)xs(T2[i-1],T2[i+1],4.6);
  const z=T2[T2.length-1],zz=T2[T2.length-2],dx=z[0]-zz[0],dy=z[1]-zz[1],mm=Math.hypot(dx,dy)||1,ux=dx/mm,uy=dy/mm;
  for(let j=-1.5;j<=1.5;j++){const bx=z[0]-uy*j*2.8,by=z[1]+ux*j*2.8;h.line([[bx,by],[Math.max(4,bx+ux*7),Math.min(by+uy*7,GY+3)]],2,j%2?RU:MU,.4)}
  h.shape(circ(k[0],k[1],6,5,8),MU,{w:2.6,ox:0,oy:0,sc:1,closed:1});h.line([[k[0]-3,k[1]-3],[k[0]+3,k[1]+3]],2.6,RU,.3)}
function drawRosette(h,s,L,HT){// Parade Rosette: an orange crumpled rosette on a purple collar, two ribbons, a little bent
  const a=neckAnchor(s,HT),OR='#F08A24',DK='#C25E12',BK='#2B2430',cl=q=>[q[0],Math.min(q[1],GY-1)];
  const sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*8;return[x,Math.min(y,GY-18)]};
  const pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));h.line(pts,6.4,INK);h.line(pts,4,'#6A4AA8',.4);
  const lie=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose),c=sag(lie?.15:.58),k=[c[0]+(lie?-4:2),Math.min(c[1]+(lie?0:7),GY-14)];
  h.shape([[k[0]-2,k[1]],[k[0]-11,k[1]+17],[k[0]-6,k[1]+14],[k[0]-4,k[1]+20],[k[0]+2,k[1]+3]].map(cl),OR,{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4});
  h.shape([[k[0]+1,k[1]],[k[0]+4,k[1]+16],[k[0]+8,k[1]+12],[k[0]+12,k[1]+17],[k[0]+6,k[1]+1]].map(cl),BK,{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4});
  const ro=scallop(0,0,10.5,9.5,9,.24).map(q=>{const r2=rot(q,14);return[k[0]+r2[0]+(r2[1]<0?r2[1]*.18:0),k[1]+r2[1]*.86]});
  h.shape(ro.map(cl),OR,{w:2.8,step:30,ox:.6,oy:-.4,sc:1,amp:.5});h.shape(circ(k[0]+.6,k[1],5,4.4,8).map(cl),'#FFD23A',{w:2.2,ox:0,oy:0,sc:1,closed:1,amp:.3});h.dot(k[0]+.6,k[1],1.8,1.8,BK);
  h.line([[k[0]-8,k[1]-2],[k[0]-4,k[1]-6],[k[0]-1,k[1]-4]].map(cl),1.6,DK,.3)}
function drawMedalCharm(h,s,L,HT,neck){// v2.20 Missions v2: the Crayon Medal charm (outfit.charm === 'Crayon Medal'; no other charm is drawn on the dog): a gold scalloped
  // medal with a crayon on it, hung on two short crayon straps (pink and blue, like the card's rainbow ribbon) from the collar line (its own little
  // two-stripe ribbon round the neck when no neck item is worn). Asleep or rolled over it is not drawn (it would land on the face); lying down it rests
  // on the chest by the throat. Under a bandana, scarf or snood it hangs lower, clear of the knot; with the Lion Mane it hangs from the mane's chin tuft.
  if(/^(sleep|rollover)$/.test(L.pose))return;
  const a=neckAnchor(s,HT),hx=s.head.rx,hy=s.head.ry,cl=q=>[q[0],Math.min(q[1],GY-1)],PK='#F28FA5',BL='#7FB7E0';
  const sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*8;return[x,Math.min(y,GY-18)]};
  if(!neck){const pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));h.line(pts,5.2,INK);h.line(pts.map(q=>[q[0],q[1]-.85]),1.5,PK,.3);h.line(pts.map(q=>[q[0],q[1]+.85]),1.5,BL,.3)}
  const lie=/^(down|crouch|playdead)$/.test(L.pose),low=!!neck&&/Bandana|Scarf|Snood/.test(neck),mane=neck==='Lion Mane';
  let c,k;
  if(lie){c=HT([-hx*(L.pose==="crouch"?.85:.62),hy*1.02]);c=[c[0],Math.min(c[1],GY-18)];k=[c[0]-2,Math.min(c[1]+6,GY-11)]}
  else if(mane){const z=Math.max(5,hx*.24),mb=HT([-hx*.1,hy*1.5]);c=HT([-hx*.05,hy*.98+z*.6]);c=[c[0],Math.min(c[1],GY-18)];k=[c[0]-1,Math.min(Math.max(c[1]+11,mb[1]+4),GY-12)]}
  else{c=sag(.4);k=[c[0]-1,Math.min(c[1]+(low?(/Bandana/.test(neck)?16:14):10),GY-12)]}
  const t0=[c[0]-2.4,c[1]],t1=[c[0]+2.4,c[1]],m0=[k[0]-1.6,k[1]-5],m1=[k[0]+1.4,k[1]-5];
  h.line([t0,m0].map(cl),3.2,INK,.2);h.line([t1,m1].map(cl),3.2,INK,.2);h.line([t0,m0].map(cl),1.7,PK,.2);h.line([t1,m1].map(cl),1.7,BL,.2);
  h.shape(scallop(k[0],k[1],8.6,8.6,10,.16).map(cl),'#FFD152',{w:2.6,step:30,ox:0,oy:0,sc:1,amp:.35});
  h.shape(circ(k[0],k[1],4.8,4.8,8).map(cl),'#FFFBF3',{w:1.8,ox:0,oy:0,sc:1,closed:1,amp:.2});
  h.line([[k[0]-3,k[1]+2.5],[k[0]+2.7,k[1]-2.3]].map(cl),2.4,'#E8322B',.15);h.dot(k[0]+3.1,k[1]-2.7,.9,.9,INK)}
function drawGhost(h,s,L,B,HT){// Ghost Sheet: one white sheet over body and head, scalloped hem, ear bumps, eye holes, tail out the back
  const b=s.body,hx=s.head.rx,hy=s.head.ry,f=s.fluff?1.12:1.1,P=[],SH='#D9D2C8';
  circ(0,b.ry*.12,b.rx*f,b.ry*(f+.22),16).forEach(q=>P.push(B(q)));
  circ(0,0,hx*1.14,hy*1.16,14).forEach(q=>P.push(HT(q)));
  {const N=noseLocal(s);P.push(HT([N[0]-hx*.3,N[1]+hy*.95]),HT([N[0]+hx*.1,N[1]+hy*.6]))}
  if(s.face.snout){const N=noseLocal(s);P.push(HT([N[0]+hx*.14,N[1]-hy*.1]),HT([N[0]+hx*.06,N[1]+hy*.32]))}
  const H=chaikin(hull(P),2);let cx=0,cy=0,my=-1e9;H.forEach(q=>{cx+=q[0]/H.length;cy+=q[1]/H.length;my=Math.max(my,q[1])});
  // the hem: big soft scallops along the lowest edge only, fading in from the sides
  const D=dense(H,true,6),y0=cy+(my-cy)*.35,y1=cy+(my-cy)*.7,pts=D.map((q,i)=>{const wt=Math.max(0,Math.min(1,(q[1]-y0)/(y1-y0)));if(!wt)return q;const dx=q[0]-cx,dy=q[1]-cy,m=Math.hypot(dx,dy)||1,k=wt*(6*Math.abs(Math.sin(i*Math.PI/3))-2);return[q[0]+dx/m*k,Math.min(q[1]+dy/m*k,GY+1)]});
  h.shape(pts,W,{w:4.2,step:30,amp:.45,famp:.5});h.crayon(b.rx,b.ry,B,W,8);h.crayon(hx,hy*.6,q=>HT([q[0],q[1]-hy*.2]),W,4);
  [[[.6,-.4],[.42,1.25]],[[-.2,-.7],[-.36,1.25]]].forEach(q=>h.line(q.map(B).map(p=>[p[0],Math.min(p[1],GY-2)]),2,SH,.6));
  earList(s).forEach(e=>{if(e.flop)return;const p=earPose(s,L,e);let ex=0,ey=0;p.forEach(q=>{ex+=q[0]/p.length;ey+=q[1]/p.length});
   const m=Math.hypot(ex/hx,ey/hy)||1,dir=[ex/hx/m,ey/hy/m],z=hx*(/^(giant|bat|tall)$/.test(s.ears)?.36:.3),c=HT([dir[0]*hx*1.12,dir[1]*hy*1.14]),an=Math.atan2(c[1]-HT([0,0])[1],c[0]-HT([0,0])[0]);
   h.shape(circ(c[0],c[1],z,z,10),W,{noline:1,ox:0,oy:0,sc:1});const arc=[];for(let j=-4;j<=4;j++){const t=an+j*Math.PI/8.5;arc.push([c[0]+Math.cos(t)*z,c[1]+Math.sin(t)*z])}h.line(arc,4,INK,.8)});
  ghostEyes(h,s,L,HT)}
function ghostEyes(h,s,L,HT){const f=L.face,hx=s.head.rx,hy=s.head.ry,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],er=s.eyes,m=f.eyes,lc=lum(s.hcol)<.32?'#CFC6C0':INK;
  [[e0,er[0]],[e1,er[1]]].forEach(([e,r],i)=>{const [x,y]=HT([hx*e[0],hy*e[1]]),z=Math.max(r,5.5);
   if(m==='closed'||m==='happy'||m==='x'){h.line(m==='happy'?[[x-r,y+r*.35],[x,y-r*.55],[x+r,y+r*.35]]:[[x-r,y],[x,y+r*.5],[x+r,y]],3.8);return}
   h.shape(circ(x,y,z*1.08+2.4,z*1.22+2.4,10),mix(s.hcol,INK,.6),{w:3,ox:0,oy:0,sc:1,closed:1,amp:.5,famp:.3});
   if(m==='closed'||m==='happy'||m==='x'){h.line(m==='happy'?[[x-r,y+r*.35],[x,y-r*.55],[x+r,y+r*.35]]:[[x-r,y],[x,y+r*.5],[x+r,y]],3.6,lc);return}
   h.shape(circ(x,y,r,r*1.05,12),W,{ox:0,oy:0,sc:1,w:2.3,amp:.45,closed:1,famp:.25});
   const ir=s.irises?s.irises[i]:s.iris,ly=m==='down'||m==='sad'?.6:.1,px=x+.06*r*.4,py=y+ly*r*.4;if(ir){h.dot(px,py,r*.68,r*.72,ir);h.dot(px,py,r*.34,r*.36)}else h.dot(px,py,r*.57,r*.6);h.dot(px-r*.2,py-r*.26,r*.2,r*.2,W)})}
/* ---------- v2.6 Halloween 2026 outfits ---------- */
// cute-spooky: felt, crayon and smiles. BACK2 holds the body items that also have a part behind the dog (the cape layer, before the tail)
const HW_BK='#3B3346',HW_GR='#7D7488',HW_RD='#D7263D',BACK2={};
HAT2['Witch Hat']=function(h,s,L,HT){// a tall black cone, the tip crooked and flopping forward, a wide floppy brim, an orange band with a buckle
  const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.02,-3),W2=hx*.5,H=hy*1.72,OR='#F08A24';
  h.shape([[-W2*.95,-2],[-W2*.6,-H*.42],[-W2*.55,-H*.64],[-W2*.14,-H*.9],[W2*.42,-H*1.03],[W2*1.02,-H*.9],[W2*.62,-H*.8],[W2*.3,-H*.83],[W2*.06,-H*.66],[W2*.18,-H*.45],[W2*.58,-H*.22],[W2*.95,-2]].map(P),HW_BK,{w:3.8,step:8});
  h.line([[-W2*.62,-H*.2],[-W2*.4,-H*.48],[-W2*.34,-H*.68],[-W2*.04,-H*.88]].map(P),2.4,HW_GR,.5);
  h.line([[-W2*.9,-8],[W2*.9,-8]].map(P),5.5,OR,.5);
  const bk=P([W2*.12,-8]);h.shape([[-3.6,-3.4],[3.6,-3.4],[3.6,3.4],[-3.6,3.4]].map(q=>[bk[0]+q[0],bk[1]+q[1]]),'#FFD23A',{w:2,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});h.dot(bk[0],bk[1],1.3,1.3,HW_BK);
  const br=[];for(let i=0;i<20;i++){const a=i/20*Math.PI*2,c=Math.cos(a);br.push([c*hx*1.12,1+Math.sin(a)*5.5+(c>.5?(c-.5)*12:0)+(c<-.7?(-.7-c)*7:0)])}
  h.shape(br.map(P),HW_BK,{w:3.6,step:8});h.line(br.slice(1,9).map(q=>[q[0]*.86,q[1]*.6+1.5]).map(P),1.6,HW_GR,.4)};
function drawCandyCorn(h,s,L,HT){// Candy Corn Bandana: a long triangle in yellow, orange and white stripes, the white tip hanging well below the chin, a heavy ink edge so it reads on yellow and orange coats
  const a=neckAnchor(s,HT),hx=s.head.rx,hy=s.head.ry,up=/^(howl|rollover|playdead)$/.test(L.pose),t=clampG(HT([-hx*.24,hy*(up?1.6:2.1)])),l=[a.l[0]-(a.r[0]-a.l[0])*.08,a.l[1]],r=[a.r[0]+(a.r[0]-a.l[0])*.06,a.r[1]];
  const lp=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u],o={noline:1,ox:1,oy:-.6,sc:1,famp:.5};
  const l1=lp(l,t,.3),r1=lp(r,t,.3),l2=lp(l,t,.62),r2=lp(r,t,.62);
  h.shape([l,r,t],'#FFE14D',o);h.shape([l1,r1,r2,l2],'#FF7A12',o);h.shape([l2,r2,t],'#FFFDF6',o);
  const ins=(p,q,k)=>[p[0]+(t[0]-p[0])*k*.06+(q[0]-p[0])*k*.04,p[1]+(t[1]-p[1])*k*.06+(q[1]-p[1])*k*.04];// a step in from an edge, for the inner line
  h.line([ins(l,r,1),lp(ins(l,r,1),t,.92)],2,'#9A4A10',.4);h.line([ins(r,l,1),lp(ins(r,l,1),t,.92)],2,'#9A4A10',.4);
  h.line([l1,r1],2.8,INK,.5);h.line([l2,r2],2.8,INK,.5);h.shape([l,r,t],null,{w:5,step:9,closed:1});
  h.shape(circ(l[0],l[1],5,4.4,7),'#FFE14D',{w:3,ox:0,oy:0,sc:1,closed:1})}
function hwHem(a,b,n,dep){// a scalloped hem from a to b (local px): n soft arcs with little points between, dep = how far the points hang
  const o=[];for(let i=0;i<=n;i++){const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;o.push([x,y+dep]);if(i<n){const u=(i+.5)/n;o.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-dep*.2])}}return o}
BACK2['Vampire Cape']=function(h,s,L,B){// the far side of the cape: it flares out past the rump and swishes, black outside with the red lining showing
  const b=s.body,f=s.fluff?1.12:1.06,mv=L.pose==='walk'||L.pose==='happy'||L.pose==='jump'||L.pose==='dance',sw=[0,5,-3][L.k||0]*(mv?1:.4),cl=q=>[q[0],Math.min(q[1],GY)],lie=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose),dn=lie?.45:1,fx=(L.pose==='jump'?1.3:1)*(s.fluff?.8:1),e=Math.min(b.rx,40);// e: the flare past the rump, capped so long dogs keep a cape, not a train
  const top=[[b.rx*.5,-b.ry*f],[b.rx*.05,-b.ry*(f+.12)],[-b.rx*.55,-b.ry*(f+.06)],[-b.rx-e*.12*fx,-b.ry*.72],[-b.rx-e*(.2+.3*fx)-sw,-b.ry*.05]];
  const hem=hwHem([-b.rx-e*(.32+.42*fx)-sw*1.5,b.ry*(.3+.62*dn)],[b.rx*.32,b.ry*(.28+.42*dn)],6,b.ry*.17);
  h.shape(top.concat(hem).map(B).map(cl),HW_RD,{w:4.2,step:9});
  h.line(top.map(B).map(cl),5,HW_BK,.5);h.line([[-b.rx*.9,-b.ry*.45],[-b.rx-e*(.15+.32*fx)-sw*1.2,b.ry*(.2+.5*dn)]].map(B).map(cl),2,'#9E1426',.5);
  h.line([[-b.rx*.6,-b.ry*.75],[-b.rx*.9-e*.25*fx-sw,b.ry*(.25+.5*dn)]].map(B).map(cl),2,'#9E1426',.5)};
BODY2['Vampire Cape']=function(h,s,L,B){// the near side over the back, black with a red edge, a scalloped hem, and the tall stand-up collar behind the head
  const b=s.body,f=s.fluff?1.12:1.06,HT=T(L.hT),hx=s.head.rx,hy=s.head.ry,cl=q=>[q[0],Math.min(q[1],GY)],lie=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose),dn=lie?.5:1,mv=L.pose==='walk'||L.pose==='happy'||L.pose==='jump'||L.pose==='dance',sw=[0,3,-2][L.k||0]*(mv?1:.4);
  const hem=hwHem([-b.rx*1.1-sw,b.ry*(.05+.32*dn)],[b.rx*.52,b.ry*(-.05+.25*dn)],5,b.ry*.14);
  const p=[[b.rx*.62,-b.ry*f*.92],[b.rx*.15,-b.ry*(f+.04)],[-b.rx*.5,-b.ry*f*.96],[-b.rx*.98,-b.ry*.62],[-b.rx*1.14-sw,-b.ry*.2]].concat(hem).concat([[b.rx*.66,-b.ry*.35]]);
  h.shape(p.map(B).map(cl),HW_BK,{w:4.4,step:9});h.crayon(b.rx*.6,b.ry*.4,q=>B([q[0]-b.rx*.2,q[1]-b.ry*.35]),HW_BK,6);
  h.line([[b.rx*.62,-b.ry*.8],[b.rx*.68,-b.ry*.35],[b.rx*.54,b.ry*(-.05+.25*dn)]].map(B).map(cl),4.4,HW_RD,.5);
  h.line([[-b.rx*.15,-b.ry*.75],[-b.rx*.6,-b.ry*.55],[-b.rx*.86,-b.ry*.2]].map(B).map(cl),2,HW_GR,.5);
  // the collar: two tall points standing up behind the head, red inside
  const C=[[-hx*.05,hy*1.02],[-hx*.85,hy*.95],[-hx*1.38,hy*.45],[-hx*1.66,-hy*.5],[-hx*1.2,-hy*.2],[-hx*1.12,-hy*.98],[-hx*.55,-hy*.3],[-hx*.1,hy*.5]];
  h.shape(C.map(HT).map(cl),HW_BK,{w:3.8,step:8});
  h.shape([[-hx*.3,hy*.88],[-hx*.86,hy*.78],[-hx*1.24,hy*.38],[-hx*1.46,-hy*.3],[-hx*1.12,-hy*.04],[-hx*1.04,-hy*.72],[-hx*.62,-hy*.18],[-hx*.3,hy*.5]].map(HT).map(cl),HW_RD,{noline:1,ox:0,oy:0,sc:1,famp:.5});
  h.line([[-hx*.95,hy*.6],[-hx*1.3,-hy*.1]].map(HT).map(cl),1.6,'#9E1426',.4);
  const c=cl(HT([-hx*.14,hy*.98]));h.dot(c[0],c[1],3.8,3.8,'#FFD23A');h.dot(c[0],c[1],1.4,1.4,HW_BK)};
function hwWing(h,B,root,ang,z,cl,far,pal){// one felt bat wing: root on the back (body px), ang tilts it (deg, 0 = straight up), z = span; pal (v2.11.1): [far fill, near fill, vein], none = the v2.6 black felt
  pal=pal||['#2E2834',HW_BK,HW_GR];
  const scal=(p,q,k)=>{const o=[],dx=q[0]-p[0],dy=q[1]-p[1],m=Math.hypot(dx,dy)||1;for(let i=1;i<=4;i++){const t=i/5,s=Math.sin(Math.PI*t)*k;o.push([p[0]+dx*t+dy/m*s,p[1]+dy*t-dx/m*s])}return o};// the edge between two finger tips, sagging in toward the root
  const Wr=[z*.12,-z*.76],T1=[-z*.6,-z*.98],T2=[-z*1.02,-z*.56],T3=[-z*1.16,-z*.06],R0=[-z*.46,z*.06];
  const pts=[[0,0],[z*.18,-z*.38],Wr,[z*.16,-z*.9],[z*.04,-z*.84],[-z*.2,-z*.94]].concat([T1],scal(T1,T2,z*.21),[T2],scal(T2,T3,z*.2),[T3],scal(T3,R0,z*.16),[R0]);
  const M=q=>{const r2=rot(q,ang);return cl(B([root[0]+r2[0],root[1]+r2[1]]))};
  h.shape(pts.map(M),far?pal[0]:pal[1],{w:far?3.4:3.8,step:6,amp:.7});
  if(!far){[T2,T3].forEach(t=>h.line([Wr,[(Wr[0]+t[0])/2+z*.06,(Wr[1]+t[1])/2+z*.08],t].map(M),1.8,pal[2],.4));h.line([[z*.1,-z*.14],[z*.18,-z*.42],[z*.1,-z*.7]].map(M),2.8,pal[2],.4);h.line([[-z*.12,-z*.82],[-z*.42,-z*.86]].map(M),2.4,pal[2],.4)}}
function hwWingSet(s,L){const b=s.body,lie=/^(sleep|down|crouch|playdead)$/.test(L.pose),roll=L.pose==='rollover',fl=Math.max(-8,Math.min(8,(L.tailA||0)*.2)),z=Math.max(34,Math.min(52,b.ry*2))*(lie?.78:roll?.62:1);
  return{z,root:[b.rx*.1,-b.ry*(s.fluff?(s.wet?.84:.98):.84)],ang:roll?-112:lie?-22:4-fl,far:[b.rx*.26,-b.ry*(s.fluff?(s.wet?.86:1.0):.88)],fang:roll?-84:lie?6:34-fl*.6}}
BACK2['Bat Wings']=function(h,s,L,B){const w=hwWingSet(s,L);hwWing(h,B,w.far,w.fang,w.z*.94,q=>[q[0],Math.min(q[1],GY)],1)};
BODY2['Bat Wings']=function(h,s,L,B){// the harness strap round the chest, then the near wing over the back
  const b=s.body,w=hwWingSet(s,L),cl=q=>[q[0],Math.min(q[1],GY)];
  const st=[[b.rx*.4,-b.ry*.98],[b.rx*.47,0],[b.rx*.42,b.ry*.95]];h.line(st.map(B).map(cl),6.2,INK,.4);h.line(st.map(B).map(cl),3.8,'#8E63C7',.4);
  h.line([[b.rx*.4,-b.ry*.9],[w.root[0],w.root[1]+2]].map(B).map(cl),5,INK,.4);h.line([[b.rx*.4,-b.ry*.9],[w.root[0],w.root[1]+2]].map(B).map(cl),2.8,'#8E63C7',.4);
  hwWing(h,B,w.root,w.ang,w.z,cl,0);
  const bk=cl(B([b.rx*.46,b.ry*.12]));h.shape([[bk[0]-3.4,bk[1]-3.2],[bk[0]+3.4,bk[1]-3.2],[bk[0]+3.4,bk[1]+3.2],[bk[0]-3.4,bk[1]+3.2]],'#FFD23A',{w:2,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2})};
/* ---------- v2.8 Winter & New Year outfits ---------- */
// NECK2 holds the neck items from v2.8 on (drawNeck looks there first); older necks keep their own branches
const NECK2={},WN_GR='#3F8F3A',WN_GD='#28682A',WN_RD='#D7263D',WN_RK='#9E1426',WN_CR='#FFF1D6';
function wnFlake(h,c,z,col,w,wonky){// a crayon snowflake round c (canvas px): three crossing strokes, little V tips; wonky = uneven arms, one tip missing
  const A=wonky?[12,74,128]:[0,60,120],K=wonky?[[1,.7],[1.25,.85],[.8,1.1]]:[[1,1],[1,1],[1,1]];
  A.forEach((a,i)=>{const u=[Math.cos(a*D2R),Math.sin(a*D2R)],e0=[c[0]-u[0]*z*K[i][0],c[1]-u[1]*z*K[i][0]],e1=[c[0]+u[0]*z*K[i][1],c[1]+u[1]*z*K[i][1]];h.line([e0,e1],w,col,.35);
   [[e1,1],[e0,-1]].forEach(([e,sg],j)=>{if(wonky&&i===1&&j)return;const m=[e[0]-u[0]*sg*z*.32,e[1]-u[1]*sg*z*.32],v=[-u[1]*z*.24,u[0]*z*.24];h.line([[m[0]+v[0],m[1]+v[1]],[e[0]-u[0]*sg*z*.08,e[1]-u[1]*sg*z*.08],[m[0]-v[0],m[1]-v[1]]],w*.75,col,.25)})})}
function wnAlong(P,k){// the start of polyline P up to fraction k of its length
  let tot=0;for(let i=1;i<P.length;i++)tot+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);const o=[P[0]];let acc=0;
  for(let i=1;i<P.length;i++){const d=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(acc+d>=tot*k){const t=d?(tot*k-acc)/d:0;o.push([P[i-1][0]+(P[i][0]-P[i-1][0])*t,P[i-1][1]+(P[i][1]-P[i-1][1])*t]);return o}acc+=d;o.push(P[i])}return o}
BODY2['Very Ugly Sweater']=function(h,s,L,B,p){// green with lumpy red stripes, a wonky crayon snowflake, red ribbing, one sleeve longer than the other, a loose thread
  const b=s.body,f=s.fluff?1.12:1.08,cl=q=>[q[0],Math.min(q[1],GY-1)];
  // the sleeves first, so the sweater covers their tops: the far one short, the near one long
  L.legs.filter(l=>(l.id==='FF'||l.id==='NF')&&l.foot&&!l.raised&&!l.haunch&&!l.sitfoot).sort((x,y)=>x.near-y.near).forEach(l=>{
   const P=dense([l.hip,l.mid||[(l.hip[0]+l.foot[0])/2+1,(l.hip[1]+l.foot[1])/2],l.foot],false,2),S=wnAlong(P,l.near?.66:.42),cw=Math.max(3.4,l.w*.42),
    e=S[S.length-1],q=S[Math.max(0,S.length-1-Math.round(cw*1.3))];
   h.tube(S.map(cl),l.w+3.6,l.near?WN_GR:mix(WN_GR,PEN,.28));h.tube([q,e].map(cl),l.w+5.4,l.near?WN_RD:mix(WN_RD,PEN,.28),{ow:3.6});
   const dx=e[0]-q[0],dy=e[1]-q[1],m=Math.hypot(dx,dy)||1,nx=-dy/m*(l.w*.5+2),ny=dx/m*(l.w*.5+2),c=[(q[0]+e[0])/2,(q[1]+e[1])/2];h.line([[c[0]-nx,c[1]-ny],[c[0]+nx,c[1]+ny]].map(cl),1.6,WN_RK,.2)});
  const lp=p.map((q,i)=>{const k=1+.035*Math.sin(i*2.7);return[q[0]*k,q[1]*k]});
  h.shape(lp.map(B).map(cl),WN_GR,{w:4.6});h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.3,q[1]]),WN_GR,6);
  const yy=x=>b.ry*(f+.02)*.95*Math.sqrt(Math.max(0,1-Math.pow(x/(b.rx*f),2)));
  [[.74,.09],[.3,.1],[-.12,.09]].forEach(([cx,w],i)=>{const E=[],R=[];for(let j=0;j<=6;j++){const t=-1+j/3,wb=Math.sin(j*1.9+i*2.3)*b.rx*.035,xl=b.rx*(cx-w)+wb,xr=b.rx*(cx+w)+wb*.5+Math.cos(j*1.3+i)*b.rx*.03;E.push([xl,yy(xl)*t]);R.unshift([xr,yy(xr)*t])}
   h.shape(E.concat(R).map(B).map(cl),WN_RD,{noline:1,ox:0,oy:0,step:6,famp:1});h.line(E.map(B).map(cl),1.8,WN_RK,.5)});
  for(let i=0;i<6;i++){const q=B([b.rx*(-.25+h.r()*1.1),b.ry*(h.r()-.5)*1.3]);h.dot(q[0],q[1],1.4,1.4,'#FFF6E0')}
  h.line([[b.rx*.84,-b.ry*.74],[b.rx*.97,-b.ry*.45],[b.rx*1.03,-b.ry*.12]].map(B).map(cl),6.5,WN_RD,.7);
  [[.86,-.66],[.94,-.42],[1.0,-.2]].forEach(q=>{const c=B([b.rx*q[0],b.ry*q[1]]),d=B([b.rx*(q[0]-.07),b.ry*q[1]]);h.line([c,d].map(cl),1.6,WN_RK,.2)});
  h.line([lp[0],[lp[0][0]-1.5,-b.ry*.3],[lp[0][0]+1.5,b.ry*.3],lp[lp.length-1]].map(B).map(cl),5.5,WN_RD,.8);
  wnFlake(h,cl(B([b.rx*.5,-b.ry*.1])),Math.max(6.5,Math.min(b.ry*.5,11.5)),W,3.2,1);
  // the loose thread, from whichever back corner of the hem is lower
  const c0=B([lp[0][0]+3,lp[0][1]*.9]),c1=B([lp[lp.length-1][0]+3,lp[lp.length-1][1]*.9]),st=c0[1]>c1[1]?c0:c1,Lt=Math.max(12,Math.min(21,b.ry*.85));
  const th=[[0,0],[-2.5,Lt*.3],[1.5,Lt*.55],[-2.5,Lt*.8],[-.5,Lt]].map(q=>cl([st[0]+q[0],st[1]+q[1]]));h.line(th,2.2,WN_GD,.35);
  const e=th[th.length-1];h.line(spiral(e[0]+2.6,e[1]-1.2,.4,2.8,1,8,3.1).map(cl),1.8,WN_GD,.2)};
HAT2['Reindeer Antlers']=function(h,s,L,HT){// a red felt headband over the crown, two soft brown felt antlers between the ears, a tiny gold bell on each
  const hx=s.head.rx,hy=s.head.ry,sq=L.pose==='rollover'?.55:1,g=/^(giant|bat)$/.test(s.ears)?-.08:0,z=Math.max(hy,hx*.82)*(L.pose==='rollover'?.75:1.12),BR='#9C6234',BL='#C8925A',GD='#F2C14E',cl=q=>[q[0],Math.min(q[1],GY+3)];
  const P=q=>HT([q[0],-hy*.42+(q[1]+hy*.42)*sq]);
  const antler=(root,lean,far)=>{const col=far?mix(BR,PEN,.28):BR,M=q=>{const r2=rot([q[0]*z,q[1]*z],lean);return cl(P([root[0]+r2[0],root[1]+r2[1]]))};
   const beam=[[0,0],[-.06,-.4],[-.03,-.76],[.1,-1.04]],t1=[[-.04,-.44],[.2,-.58],[.3,-.78]],t2=[[-.03,-.74],[-.22,-.88],[-.27,-1.06]];
   h.tube(t1.map(M),z*.2,col,{ow:3.4});h.tube(t2.map(M),z*.2,col,{ow:3.4});h.tube(beam.map(M),z*.26,col,{ow:3.6});
   if(!far)h.line([[-.02,-.12],[-.03,-.6],[.04,-.92]].map(M),Math.max(1.6,z*.05),BL,.3);
   const k=M([.22,-.6]),bz=Math.max(3.2,z*.14),bc=[k[0],k[1]+bz*1.3];h.line([k,bc],1.4,INK,.1);
   h.shape(circ(bc[0],bc[1],bz,bz,8),far?mix(GD,PEN,.25):GD,{w:2,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.2});h.line([[bc[0]-bz*.6,bc[1]+bz*.25],[bc[0]+bz*.6,bc[1]+bz*.25]],1.2,INK,.1);h.dot(bc[0],bc[1]+bz*.62,bz*.28,bz*.28,INK)};
  antler([hx*(-.12+g),-hy*.95],-27,1);
  const band=[];for(let i=0;i<=8;i++){const a=Math.PI*(1-i/8);band.push([Math.cos(a)*hx*.84,-hy*.4-Math.sin(a)*hy*.6])}
  h.tube(band.map(P).map(cl),Math.max(4.6,z*.17),WN_RD,{ow:3.6});h.line(band.slice(2,6).map(q=>[q[0],q[1]-z*.03]).map(P).map(cl),1.4,'#F07080',.3);
  antler([hx*(.18+g),-hy*.96],24,0)};
HAT2['Year of the Sheep Hood']=function(h,s,L,HT){// a cream woolly hood, face open; prick ears poke out through two holes (flop ears stay inside, see frame), floppy sheep ears, two small curled horns
  const hx=s.head.rx,hy=s.head.ry,f=L.face,er=s.eyes,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],CR='#FBF3E2',CU='#D8C8A6',HN='#D9B77E',HD='#A8844C',PK='#F6B6C2',cl=q=>[q[0],Math.min(q[1],GY+3)];
  // the face opening: an ellipse that clears both eyes
  const ox=hx*.2,oy=hy*.12,ex=Math.min(hx*e0[0]-er[0],hx*e1[0]-er[1]),ey=Math.min(hy*e0[1]-er[0],hy*e1[1]-er[1]),rx=Math.max(hx*.8,ox-ex+4),ry=Math.max(hy*.8,oy-ey+3);
  const o=[],n=[];for(let an=-30,i=0;an>=-238;an-=13,i++){const k=1.15+(i%2?.06:0);o.push([Math.cos(an*D2R)*hx*k,Math.sin(an*D2R)*hy*(k+.03)])}
  for(let an=-238;an<=-30;an+=13)n.push([ox+Math.cos(an*D2R)*rx,oy+Math.sin(an*D2R)*ry]);
  h.shape(o.concat(n).map(HT).map(cl),CR,{w:3.8,step:7,amp:.9});
  h.line(n.slice(1,-1).map(q=>[ox+(q[0]-ox)*1.08,oy+(q[1]-oy)*1.08]).map(HT).map(cl),3,CU,.6);
  [-60,-100,-140,-175,-205,-80,-160].forEach((an,i)=>{const t=i<5?.5:.75,a=an*D2R,ri=[ox+Math.cos(a)*rx,oy+Math.sin(a)*ry],ro=[Math.cos(a)*hx*1.15,Math.sin(a)*hy*1.18],c=HT([ri[0]+(ro[0]-ri[0])*t,ri[1]+(ro[1]-ri[1])*t]);h.line(spiral(c[0],c[1],.4,Math.max(2.6,hx*.09),1.2,8,i*1.7).map(cl),1.8,CU,.3)});
  const ear=(root,ang,far)=>{const z=hx*.74,M=q=>{const r2=rot([q[0]*z,q[1]*z],ang);return HT([root[0]+r2[0],root[1]+r2[1]])},E=[[0,-.22],[-.5,-.32],[-.95,-.14],[-1.06,.08],[-.62,.26],[0,.22]];
   h.shape(E.map(M).map(cl),far?mix(CR,PEN,.22):CR,{w:3.2,step:6,ox:0,oy:0,sc:1,amp:.6});h.shape([[-.12,-.07],[-.56,-.15],[-.86,-.02],[-.56,.11],[-.12,.09]].map(M).map(cl),far?mix(PK,PEN,.2):PK,{noline:1,ox:0,oy:0,sc:1})};
  ear([-hx*.88,-hy*.66],-30,1);ear([-hx*1.0,-hy*.1],24,0);
  // the dog's own prick ears out through two holes (frame skips every ear under the hood): each ear from where it leaves the wool, a woolly rim at the hole
  if(!L.ghost)earList(s).forEach(e=>{if(e.flop)return;let p=earPose(s,L,e).slice();const n=p.length,out=q=>Math.hypot(q[0]/hx,q[1]/hy)>=1.1,cut=(q,t)=>{for(let k=0;k<.85;k+=.05){const r=[q[0]+(t[0]-q[0])*k,q[1]+(t[1]-q[1])*k];if(out(r))return r}return[q[0]+(t[0]-q[0])*.85,q[1]+(t[1]-q[1])*.85]};
   p[0]=cut(p[0],p[1]);p[n-1]=cut(p[n-1],p[n-2]);const col=e.col||s.ear||s.hcol;
   h.shape((s.earRound?chaikin(p,s.earRound):p).map(HT).map(cl),col,{w:3.8});
   if(e.inner){const c=[(p[0][0]+p[2][0])/2,(p[0][1]+p[2][1])/2],ip=p.map(q=>[c[0]+(q[0]-c[0])*.55,c[1]+(q[1]-c[1])*.55]);ip[1]=[c[0]+(p[1][0]-c[0])*.7,c[1]+(p[1][1]-c[1])*.7];h.shape((s.earRound?chaikin(ip,s.earRound):ip).map(HT).map(cl),s.ears==='tall'?W:'#FFB8C4',{noline:1,ox:0,oy:0})}
   if(e.fold){const a=p[e.fold[0]],b=p[e.fold[1]];h.line([a,[(a[0]+b[0])/2,(a[1]+b[1])/2+1.5],b].map(HT).map(cl),2.4,lum(col)<.32?mix(col,W,.45):mix(col,PEN,.45),.4)}
   const a=p[0],c=p[n-1],m=[(a[0]+c[0])/2,(a[1]+c[1])/2],k=-.14,ml=Math.hypot(m[0]/hx,m[1]/hy)||1;
   h.tube([[a[0]+(a[0]-m[0])*-k,a[1]+(a[1]-m[1])*-k],[m[0]*(1+.06/ml),m[1]*(1+.06/ml)],[c[0]+(c[0]-m[0])*-k,c[1]+(c[1]-m[1])*-k]].map(HT).map(cl),Math.max(4.4,hx*.16),CR,{ow:3.2})});
  // two small curled horns on top, after the ears: the far one peeks out behind the near one
  const horn=(c,a0,dir,far)=>{const r=Math.max(4.6,hx*.2),sp=spiral(0,0,r*.28,r,.95,16,a0).map(q=>HT([c[0]+q[0]*dir,c[1]+q[1]])).map(cl),col=far?mix(HN,PEN,.25):HN;
   h.tube(sp.slice(0,9),r*.5,col,{ow:3.2});h.tube(sp.slice(8),r*.34,col,{ow:3});h.line(sp.slice(2,14),1.4,HD,.2)};
  horn([-hx*.2,-hy*1.08],-2.4,-1,1);horn([hx*.12,-hy*1.04],-2.4,1,0)};
NECK2['Snowflake Snood']=function(h,s,L,HT){// a chunky knitted tube: blue with cream ribbed rims and white snowflakes, no ends
  const a=neckAnchor(s,HT),hy=s.head.ry,BL='#4F7FC9',BD='#2F5A9E',th=Math.max(13,hy*.6),cl=q=>[q[0],Math.min(q[1],GY-1)];
  const d=[a.r[0]-a.l[0],a.r[1]-a.l[1]],m=Math.hypot(d[0],d[1])||1,u=[d[0]/m,d[1]/m],v=[-u[1],u[0]];
  let lift=0;const sag=t=>{const x=a.l[0]+d[0]*t,y=a.l[1]+d[1]*t,k=Math.sin(Math.PI*Math.max(0,Math.min(1,t)))*6+th*.3;return[x+v[0]*k,y+v[1]*k-lift]};
  {let my=-1e9;for(let i=0;i<=8;i++){const c=sag(-.22+i/8*1.2);my=Math.max(my,c[1]+Math.max(0,v[1])*th*.6)}lift=Math.min(th*.7,Math.max(0,my-(GY-1)))}// lying down: ride up the chin instead of flattening on the ground
  const top=[],bot=[];for(let i=0;i<=8;i++){const t=-.22+i/8*1.2,c=sag(t),w=th*(.5+.08*Math.sin(i*2.2));top.push([c[0]-v[0]*th*.5,c[1]-v[1]*th*.5]);bot.unshift([c[0]+v[0]*w*1.1,c[1]+v[1]*w*1.1])}
  h.shape(chaikin(top.concat(bot),1).map(cl),BL,{w:4,step:7,amp:.9});
  const rim=(P,dd)=>P.map(q=>[q[0]+v[0]*dd,q[1]+v[1]*dd]);
  h.line(rim(top.slice(1,-1),th*.13).map(cl),th*.17,WN_CR,.4);h.line(rim(bot.slice(1,-1),-th*.15).map(cl),th*.17,WN_CR,.4);
  [rim(top.slice(1,-1),th*.13),rim(bot.slice(1,-1),-th*.15)].forEach(R=>R.forEach((q,i)=>{if(i%2)return;h.line([[q[0]-v[0]*th*.07,q[1]-v[1]*th*.07],[q[0]+v[0]*th*.07,q[1]+v[1]*th*.07]].map(cl),1.3,'#C9B48E',.15)}));
  [.06,.42,.78].forEach((t,i)=>{const c=sag(t);wnFlake(h,cl([c[0]+v[0]*th*.08,c[1]+v[1]*th*.08]),th*(i===1?.25:.2),W,1.9,0)});
  h.line([sag(-.16),sag(.4),sag(.94)].map(q=>[q[0]+v[0]*th*.42,q[1]+v[1]*th*.42]).map(cl),1.6,BD,.6)};
NECK2['Ugly Sweater Rosette']=function(h,s,L,HT){// the Parade Rosette's shape in red and green, lumpier, odd ribbons, a tiny knitted sweater badge in the middle
  const a=neckAnchor(s,HT),GO='#F2C14E',cl=q=>[q[0],Math.min(q[1],GY-1)];
  const sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*8;return[x,Math.min(y,GY-18)]};
  const pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));h.line(pts,6.4,INK);h.line(pts,4,WN_GR,.4);
  for(let i=1;i<8;i+=2){const q=pts[i];h.line([[q[0]-2,q[1]-1.5],[q[0]+2,q[1]+1.5]],1.4,WN_RD,.1)}
  const lie=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose),c=sag(lie?.15:.58),k=[c[0]+(lie?-4:2),Math.min(c[1]+(lie?0:7),GY-14)];
  h.shape([[k[0]-2,k[1]],[k[0]-12,k[1]+19],[k[0]-8,k[1]+15],[k[0]-6,k[1]+21],[k[0]-3,k[1]+16],[k[0]+2,k[1]+3]].map(cl),WN_RD,{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4});
  h.shape([[k[0]+1,k[1]],[k[0]+5,k[1]+13],[k[0]+9,k[1]+10],[k[0]+11,k[1]+14],[k[0]+6,k[1]+1]].map(cl),WN_GR,{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4});
  const ro=scallop(0,0,12.5,11.5,10,.3).map((q,i)=>{const r2=rot(q,-10),j=1+.07*Math.sin(i*1.9);return[k[0]+r2[0]*j+(r2[1]<0?r2[1]*.16:0),k[1]+r2[1]*.86*j]});
  h.shape(ro.map(cl),'#EE3B35',{w:2.8,step:30,ox:.6,oy:-.4,sc:1,amp:.6});
  h.shape(scallop(k[0]+.5,k[1],8.4,7.6,8,.22).map(cl),'#55B24C',{noline:1,step:30,ox:0,oy:0,sc:1});h.line(scallop(k[0]+.5,k[1],8.4,7.6,8,.22).slice(4,26).map(cl),1.4,WN_GD,.3);
  [[-9.5,-5],[10,4]].forEach(o=>h.dot(k[0]+o[0],k[1]+o[1]*.86,1.6,1.6,GO));
  const sw=[[-3.2,-4],[-1.2,-5],[1.2,-5],[3.2,-4],[6.4,-.6],[5,1],[3.4,-.4],[3.4,4.6],[-3.4,4.6],[-3.4,-.4],[-5,1],[-6.4,-.6]].map(q=>cl([k[0]+.5+q[0]*1.05,k[1]+q[1]*1.05]));
  h.shape(sw,WN_CR,{w:1.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.15});
  h.line([[k[0]-2.6,k[1]+1],[k[0]-1,k[1]-.6],[k[0]+.5,k[1]+1],[k[0]+2,k[1]-.6],[k[0]+3.6,k[1]+1]].map(cl),1.3,WN_RD,.05);h.dot(k[0]+.5,k[1]+3,.9,.9,WN_GR)};
/* ---------- v2.11 Tokyo Trip bandanas (V211.md 5.2): a crude triangle under the chin like the Red Bandana, one picture each ---------- */
function tkBand(h,s,L,HT,col,deco){// fill, then the picture (Q(u,v): u across the top edge, v down toward the tip), then the ink edge and the knot
  const a=neckAnchor(s,HT),hx=s.head.rx,hy=s.head.ry,up=/^(howl|rollover|playdead)$/.test(L.pose),t=clampG(HT([-hx*.22,hy*(up?1.45:1.78)])),d=[a.r[0]-a.l[0],a.r[1]-a.l[1]],l=[a.l[0]-d[0]*.06,a.l[1]-d[1]*.06],r=[a.r[0]+d[0]*.05,a.r[1]+d[1]*.05];
  const lp=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u],Q=(u,v)=>lp(lp(l,r,u),t,v),z=Math.max(4.2,Math.hypot(d[0],d[1])*.16);
  h.shape([l,r,t],col,{noline:1,ox:1,oy:-.6,sc:1,famp:.5});
  deco(Q,z);
  h.shape([l,r,t],null,{w:4,step:9,closed:1});h.shape(circ(l[0],l[1],4.6,4,7),col,{w:2.8,ox:0,oy:0,sc:1,closed:1})}
NECK2['Shibuya Bandana']=function(h,s,L,HT){// green, a little scramble crossing: one set of white zebra bars, a second set across it
  tkBand(h,s,L,HT,'#3FA45A',(Q,z)=>{const w=Math.max(2,z*.42);[.3,.42,.54,.66].forEach(u=>h.line([Q(u,.1),Q(u,.36)],w,W,.25));
   [.5,.64].forEach(v=>h.line([Q(.38,v),Q(.64,v)],w,W,.25));h.line([Q(.16,.14),Q(.8,.12)],1.6,'#22703A',.3)})};
NECK2['Asakusa Bandana']=function(h,s,L,HT){// red with a tiny Kaminarimon lantern: a fat orange-red paper lantern, black caps, a gold tassel
  tkBand(h,s,L,HT,'#D7263D',(Q,z)=>{const c=Q(.5,.36),rx=z*.78,ry=z*.98;
   [[.2,.18],[.8,.16],[.34,.66]].forEach(q=>{const p=Q(q[0],q[1]);h.dot(p[0],p[1],1.6,1.6,W)});
   h.shape(circ(c[0],c[1],rx,ry,10),'#FF7A45',{w:2.2,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
   h.line([[c[0]-rx*.62,c[1]-ry*.92],[c[0]+rx*.62,c[1]-ry*.92]],2.6,INK,.15);h.line([[c[0]-rx*.62,c[1]+ry*.92],[c[0]+rx*.62,c[1]+ry*.92]],2.6,INK,.15);
   h.line([[c[0]-rx*.5,c[1]],[c[0]+rx*.5,c[1]]],1.4,'#7A1020',.15);h.line([[c[0],c[1]+ry],[c[0],c[1]+ry+3.5]],1.6,'#F2C14E',.1)})};
NECK2['Tokyo Tower Bandana']=function(h,s,L,HT){// orange and white bands like the tower, a little lattice on the white band
  tkBand(h,s,L,HT,'#F25C1E',(Q,z)=>{h.shape([Q(0,.32),Q(1,.32),Q(1,.54),Q(0,.54)],'#FFFBF2',{noline:1,ox:0,oy:0,sc:1,famp:.3});h.shape([Q(0,.76),Q(1,.76),Q(.5,1)],'#FFFBF2',{noline:1,ox:0,oy:0,sc:1,famp:.3});
   [.25,.45,.65].forEach(u=>{h.line([Q(u,.34),Q(u+.14,.52)],1.3,'#F25C1E',.15);h.line([Q(u+.14,.34),Q(u,.52)],1.3,'#F25C1E',.15)});
   h.line([Q(.02,.32),Q(.98,.32)],1.8,INK,.3);h.line([Q(.02,.54),Q(.98,.54)],1.8,INK,.3);h.line([Q(.02,.76),Q(.98,.76)],1.8,INK,.3)})};
/* ---------- v2.15 Around Town (V215.md 6.2, 6.3): the Sunflower Collar, the Sailor Cap and the Doggy Life Vest (new names only: old renders never reach them) ---------- */
const V215_GR='#4FA845',V215_GD='#2F7A2C',V215_YE='#FFD23A',V215_NV='#25397A',V215_OR='#FF8A24',V215_OD='#D9621A',V215_BL='#2D6CDF';
NECK2['Sunflower Collar']=function(h,s,L,HT){// a green collar with two leaf nicks, one big crude sunflower under the chin on a leaf
  const a=neckAnchor(s,HT),sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*8;return[x,Math.min(y,GY-18)]};
  const pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));h.line(pts,7,INK);h.line(pts,4.6,V215_GR,.4);
  [2,6].forEach(i=>{const q=pts[i];h.line([[q[0]-2.4,q[1]-1.4],[q[0]+1.6,q[1]+2]],1.5,V215_GD,.1)});
  const lie=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose),c0=sag(lie?.2:.56),R=Math.max(9,Math.min(13,s.head.rx*.4)),c=[c0[0]+(lie?-3:1),Math.min(c0[1]+(lie?2:R*.6),GY-R-1)];
  h.shape([[c[0]-2,c[1]+2],[c[0]-R*1.1,c[1]+R*1.05],[c[0]-R*1.6,c[1]+R*.45],[c[0]-R*.8,c[1]-.5]],'#5CC461',{w:2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4});
  h.shape(scallop(c[0],c[1],R,R*.94,9,.34),V215_YE,{w:2,step:30,ox:.6,oy:-.4,sc:1,amp:.4});
  h.shape(circ(c[0]+.5,c[1],R*.44,R*.42,9),'#8A5426',{w:1.8,ox:0,oy:0,sc:1,closed:1,amp:.3});
  [[-.16,-.12],[.16,.04],[-.02,.2],[.2,-.2]].forEach(o=>h.dot(c[0]+.5+o[0]*R,c[1]+o[1]*R,1,1,'#5A3418'))};
HAT2['Sailor Cap']=function(h,s,L,HT){// a white sailor cap: a round crown, a navy band with a little gold anchor, two navy ribbon tails off the back
  const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.02,-5),W2=hx*.5,H=hy*.62;
  h.tube([[-W2*.9,-3],[-W2*1.45,4],[-W2*1.7,12]].map(P),3.2,V215_NV,{ow:2.8});h.tube([[-W2*.8,-2],[-W2*1.2,7],[-W2*1.25,15]].map(P),3.2,V215_NV,{ow:2.8});
  h.shape([[-W2,0],[-W2*1.08,-H*.55],[-W2*.75,-H*.95],[-W2*.1,-H*1.06],[W2*.6,-H*.98],[W2*1.06,-H*.6],[W2,0]].map(P),W,{w:3.8,step:8});
  h.crayon(W2*.9,H*.36,q=>P([q[0],q[1]-H*.55]),'#E8E2D8',4);h.line([[-W2*.55,-H*.9],[W2*.45,-H*.86]].map(P),1.6,'#C9BFB0',.5);
  h.shape([[-W2*1.12,4],[W2*1.12,4],[W2*1.1,-H*.32],[-W2*1.1,-H*.32]].map(P),V215_NV,{w:3.4,step:8});
  h.line([[-W2*1.02,-H*.16],[W2*1.02,-H*.17]].map(P),1.4,'#FFFFFF',.3);
  const an=P([W2*.42,-H*.14]),u=P([W2*.42,-H*.14-6]);h.line([u,an],1.8,V215_YE,.1);h.line([[an[0]-3.4,an[1]-1.6],[an[0],an[1]+1.6],[an[0]+3.4,an[1]-1.6]],1.8,V215_YE,.1);h.line([[u[0]-2.4,u[1]+1.4],[u[0]+2.4,u[1]+1.4]],1.6,V215_YE,.1)};
BODY2['Doggy Life Vest']=function(h,s,L,B,p){// a puffy bright orange float vest: yellow trim, a white stripe, two blue straps with buckles round the tummy, a grab handle on the back
  const b=s.body,f=s.fluff?1.12:1.08,cl=q=>[q[0],Math.min(q[1],GY-1)],vp=p.map(q=>[q[0]*1.04,q[1]*1.05]);
  const yy=x=>b.ry*(f+.06)*.97*Math.sqrt(Math.max(0,1-Math.pow(x/(b.rx*f*1.04),2))),hx=[.3,.56];
  {const t0=B([b.rx*hx[0],-yy(b.rx*hx[0])*.9]),t1=B([b.rx*(hx[0]+.04),-yy(b.rx*hx[0])-Math.max(9,b.ry*.48)]),t2=B([b.rx*(hx[1]-.04),-yy(b.rx*hx[1])-Math.max(9,b.ry*.48)]),t3=B([b.rx*hx[1],-yy(b.rx*hx[1])*.9]);h.tube([t0,t1,t2,t3].map(cl),3,V215_NV,{ow:3})}
  h.shape(vp.map(B).map(cl),V215_OR,{w:4.6});h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.3,q[1]]),V215_OR,6);
  [.84,.4,-.04].forEach(xx=>{const x=b.rx*xx;h.line([[x,-yy(x)*.86],[x+b.rx*.03,0],[x,yy(x)*.86]].map(B).map(cl),1.8,V215_OD,.5)});
  [.62,.18].forEach(xx=>{const bw=b.rx*.045,x0=b.rx*xx-bw,x1=b.rx*xx+bw;h.shape([[x0,-yy(x0)],[x1,-yy(x1)],[x1,yy(x1)],[x0,yy(x0)]].map(B).map(cl),V215_NV,{noline:1,ox:0,oy:0,step:7,famp:.7});
   const k=B([b.rx*xx,yy(b.rx*xx)*.4]);h.shape([[k[0]-4.6,k[1]-3.4],[k[0]+4.6,k[1]-3.4],[k[0]+4.6,k[1]+3.4],[k[0]-4.6,k[1]+3.4]],V215_YE,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3});h.line([[k[0],k[1]-2.2],[k[0],k[1]+2.2]],1.3,INK,.1)});
  h.line([[b.rx*.9,-b.ry*.5],[b.rx*.5,-b.ry*.62],[b.rx*.05,-b.ry*.6]].map(B).map(cl),3.4,W,.5);
  h.line(vp.slice(0,5).map(B).map(cl),6,V215_YE,.7);h.line(vp.slice(-6).map(B).map(cl),6,V215_YE,.7)};
/* ---------- v2.17 Dog Days (V217.md 2): the Bond 10 gifts, the Crayon Crown and the Golden Collar (new names only: old renders never reach them) ---------- */
HAT2['Crayon Crown']=function(h,s,L,HT){// a wobbly paper crown coloured in with crayons: five uneven points, a red band, three crayon-dot jewels, a pink blob on each tip
  const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.02,-4),W2=hx*.54,H=hy*.8;
  const pts=[[-W2,2],[-W2*1.05,-H*.4],[-W2*1.1,-H*1],[-W2*.62,-H*.5],[-W2*.32,-H*1.12],[0,-H*.54],[W2*.36,-H*1.06],[W2*.64,-H*.5],[W2*1.08,-H*.96],[W2*1.04,-H*.4],[W2,2]];
  h.shape(pts.map(P),'#FFD23A',{w:3.8,step:8});
  h.part(true);h.crayon(W2*.8,H*.34,q=>P([q[0],q[1]-H*.52]),'#F2A93B',5);h.part(false);
  h.shape([[-W2*1.01,2],[W2*1.01,2],[W2*1.03,-H*.3],[-W2*1.03,-H*.3]].map(P),'#E8473D',{w:3,step:8});
  [[-.56,'#4F8FD6'],[0,'#6DBE5A'],[.56,'#8E63C7']].forEach(([x,c])=>{const q=P([W2*x,-H*.14]);h.shape(circ(q[0],q[1],3.3,2.9,7),c,{w:1.8,ox:0,oy:0,sc:1,closed:1,amp:.3})});
  [[-1.1,-1],[-.32,-1.12],[.36,-1.06],[1.08,-.96]].forEach(([x,y])=>{const q=P([W2*x,H*y]);h.shape(circ(q[0],q[1],2.8,2.6,7),'#F28FA5',{w:1.6,ox:0,oy:0,sc:1,closed:1,amp:.25})});
  h.line([[-W2*.5,-H*.42],[-W2*.4,-H*.82]].map(P),1.4,'#FFF3B0',.3)};
/* v2.29 art fix (art review item 13, owner 12 Nov 2026): the Bond collars (the Golden Collar and the Star Collar) sit on the neck in every pose.
   Head up, the band hangs under the chin as before; where the tag would hang down among the front paws (a puppy, a short-legged dog), it sits up on the band, a little smaller.
   Head down or resting on the ground (eat, sleep, crouch, bow, sniff, dig, play dead, roll over, and any pose whose chin is near the ground),
   the band goes round the neck where it leaves the head, drawn behind the head (NECKB, before the ears and the head) so it never crosses the face,
   and the tag is tucked away. frame() hands the dog's random stream back after the tucked band, so the dog drawn over it is the plain dog. */
const NECKB={},BC_TUCK=/^(eat|sleep|crouch|bow|sniff|dig|playdead|rollover)$/;
function bcSag(s,HT){const a=neckAnchor(s,HT);return t=>[a.l[0]+(a.r[0]-a.l[0])*t,a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*8]}
function bcTuck(s,L,HT){if(BC_TUCK.test(L.pose))return true;const sg=bcSag(s,HT);for(let i=0;i<=8;i++)if(sg(i/8)[1]>GY-18)return true;return false}
// head up: the band under the chin, then tag(c,R); a tag that would hang down among the front paws (its foot within 16 px of the ground) sits up on the band instead
function bcFront(h,s,L,HT,col,shine,Rk,tag){if(bcTuck(s,L,HT))return;
  const sag=bcSag(s,HT),pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));h.line(pts,7.4,INK);h.line(pts,5,col,.4);h.line(pts.slice(1,5).map(q=>[q[0],q[1]-1]),1.4,shine,.3);
  if(L.pose==='down')return;// lying down, head up: the tag is tucked under the chin (as before)
  const c0=sag(.56),R=Math.max(Rk[0],Math.min(Rk[1],s.head.rx*Rk[2])),c=[c0[0],Math.min(c0[1]+R+3,GY-R-1)];
  if(c[1]+R>GY-16){tag([c0[0],c0[1]+R*.36],R*.76);return}
  h.line([[c0[0],c0[1]+1],[c[0],c[1]-R+1]],1.8,INK,.1);tag(c,R)}
// head down: a short band across the neck just past the head's outline, square to the neck (the head end to the chest), bowed a little round it
function bcBand(s,L,HT){// the tucked band's five points and the neck's direction u (the Gold Chain Collar lays its links on the same band)
  const b=s.body,hx=s.head.rx,hy=s.head.ry,ht=L.hT,an=-(ht.a||0)*D2R,ca=Math.cos(an),sa=Math.sin(an),
   loc=p=>{const dx=p[0]-ht.x,dy=p[1]-ht.y;return[(dx*ca-dy*sa)/(hx*(ht.sx||1)),(dx*sa+dy*ca)/(hy*(ht.sy||1))]},
   nh=HT([-hx*.2,hy*.35]),nb=T(L.bT)([b.rx*.62,-b.ry*.3]),dx=nb[0]-nh[0],dy=nb[1]-nh[1],ln=Math.hypot(dx,dy)||1,u=[dx/ln,dy/ln],nv=[-u[1],u[0]];
  let t=0;for(;t<1;t+=.04){const q=loc([nh[0]+dx*t,nh[1]+dy*t]);if(q[0]*q[0]+q[1]*q[1]>1)break}
  t=Math.min(t,1);const c=[nh[0]+dx*t+u[0]*4,nh[1]+dy*t+u[1]*4],hl=Math.max(8,Math.min(16,hx*.5)),pts=[];
  for(let i=0;i<=4;i++){const v=i/2-1,bw=(1-v*v)*2.6;pts.push([c[0]+nv[0]*hl*v-u[0]*bw,Math.min(c[1]+nv[1]*hl*v-u[1]*bw,GY-2)])}
  return[pts,u]}
function bcBehind(h,s,L,HT,col,shine){if(!bcTuck(s,L,HT))return;const[pts,u]=bcBand(s,L,HT);
  h.line(pts,7.4,INK);h.line(pts,5,col,.4);h.line(pts.slice(1,3).map(q=>[q[0]-u[0]*1.2,q[1]-u[1]*1.2]),1.4,shine,.3)}
NECK2['Golden Collar']=function(h,s,L,HT){// a shiny gold collar (a gold line in its own ink), a white shine, and a round gold tag with a pink crayon heart under the chin
  bcFront(h,s,L,HT,'#F2B83A','#FFF3B0',[6.5,9,.28],(c,R)=>{h.shape(circ(c[0],c[1],R,R*.96,10),'#F2B83A',{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3});h.heart(c[0],c[1]+.6,R*.62,'#F28FA5')})};
NECKB['Golden Collar']=(h,s,L,HT)=>bcBehind(h,s,L,HT,'#F2B83A','#FFF3B0');
/* v2.28 Stories and stars (V228.md 2): the Star Collar, the 10 Bond stars keepsake (a new name only: old renders never reach it).
   The Golden Collar's shape: a blue crayon collar (a blue line inside its own ink), a pale shine, and a gold star tag with a little ring */
NECK2['Star Collar']=function(h,s,L,HT){bcFront(h,s,L,HT,'#4F8FD6','#CFE3F7',[7,9.5,.3],(c,R)=>star5(h,c,R,'#FFD23A',2.2))};
NECKB['Star Collar']=(h,s,L,HT)=>bcBehind(h,s,L,HT,'#4F8FD6','#CFE3F7');
OUT.neck.push('Star Collar');
/* ---------- v2.11.1 Halloween 2026 costumes (V2111.md 3): body slot, each with its own head piece ----------
   TOP2 holds the costume's head piece, drawn after the neck item in place of the hat (frame drops the head-slot hat while one is worn).
   Neck items: the Pumpkin Patch Suit's leaf collar and the Little Bat Costume's ruffle sit over the neck item (it peeks out under them);
   the Trick-or-Treat Ghost's sheet hides it (and the dog's ears, ruff and topknot, like the Ghost Sheet). */
const TOP2={},HW2_PU='#6E4AA8',HW2_PD='#4A2F7E',HW2_PL='#B79BE0',HW2_OR='#F08A24',HW2_OD='#C25E12',HW2_GR='#5E9E3A',HW2_GD='#3E6E22';
function hw2Sag(a,t,k){return[a.l[0]+(a.r[0]-a.l[0])*t,a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*k]}
BODY2['Pumpkin Patch Suit']=function(h,s,L,B){// a fat round pumpkin over the body: deep crayon ribs, a pale shine, a little vine curling off the back
  const b=s.body,f=s.fluff?1.12:1.08,sit=/^(sit|beg|yawn|howl|paw|scratch|dance)$/.test(L.pose),cl=q=>[q[0],Math.min(q[1],GY-1)];
  const rx=b.rx*f*1.02,up=b.ry*(f+.16),dn=b.ry*(f+(sit?.38:.2)),E=a=>{const c=Math.cos(a),sn=Math.sin(a);return[c*rx*(1+.05*Math.cos(a*8)),sn*(sn>0?dn:up)*(1+.04*Math.cos(a*8))]};
  const pts=[];for(let i=0;i<26;i++)pts.push(E(i/26*Math.PI*2));
  h.shape(pts.map(B).map(cl),'#F7892E',{w:4.6,step:9});h.crayon(rx*.8,b.ry*.8,B,'#F7892E',9);
  [-.78,-.48,-.16,.16,.48,.78].forEach((xx,i)=>{const x=xx*rx,yy=Math.sqrt(Math.max(0,1-xx*xx)),w=i%2?2.4:3;
   h.line(dense([[x*.8,-up*yy*.9],[x*1.08+(i%2?1.5:-1.5),0],[x*.8,dn*yy*.9]],false,5).map(B).map(cl),w,HW2_OD,.6)});
  h.line([[-rx*.3,-up*.62],[-rx*.05,-up*.74]].map(B).map(cl),3.4,'#FFC27A',.4);h.line([[rx*.3,-up*.6],[rx*.42,-up*.48]].map(B).map(cl),2.6,'#FFC27A',.3);
  const v=B([-rx*.62,-up*.82]);h.line(spiral(v[0]-5,v[1]-4,.5,5.5,1.25,10,.6).map(cl),2.2,HW2_GD,.3);
  const lf=[[0,0],[5,-5],[11,-4],[13,0],[8,4],[3,3]].map(q=>{const r2=rot(q,-150+(L.bT.a||0));return cl([v[0]+r2[0],v[1]+r2[1]])});h.shape(lf,'#74B04A',{w:2.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4});h.line([lf[0],lf[3]],1.4,HW2_GD,.2)};
TOP2['Pumpkin Patch Suit']=function(h,s,L,HT){// the green leaf collar over the neck, then a stubby stem with a curly tendril on top of the head
  const hx=s.head.rx,hy=s.head.ry,a=neckAnchor(s,HT),cl=q=>[q[0],Math.min(q[1],GY-1)],z=Math.max(7,Math.min(12,hy*.42));
  const band=[];for(let i=0;i<=8;i++)band.push(cl(hw2Sag(a,-.08+i/8*1.14,7)));h.tube(band,6,HW2_GR,{ow:3.6});
  [-.04,.2,.44,.68,.92].forEach((t,i)=>{const c=cl(hw2Sag(a,t,7)),d=hw2Sag(a,t+.05,7),an=Math.atan2(d[1]-c[1],d[0]-c[0])/D2R+90+(i%2?16:-12);
   const lf=[[0,0],[z*.42,z*.38],[z*.28,z*.9],[0,z*1.3],[-z*.28,z*.9],[-z*.42,z*.38]].map(q=>{const r2=rot([q[1],-q[0]],an);return cl([c[0]+r2[0],c[1]+r2[1]])});
   h.shape(lf,i%2?HW2_GR:'#74B04A',{w:2.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4});h.line([lf[0],lf[3]],1.4,HW2_GD,.2)});
  const P=hatP(s,L,HT,-.04,-8),H=hy*.5,w=Math.max(4.6,hx*.2);
  h.tube([[0,4],[-w*.2,-H*.45],[w*.35,-H]].map(P),w,'#7A6A2E',{ow:3.4});h.line([[-w*.1,0],[-w*.15,-H*.5]].map(P),1.4,'#B6A35A',.2);
  h.line(spiral(0,0,.4,Math.max(4,hx*.17),1.3,12,2.4).map(q=>P([w*.6+q[0]+hx*.16,-H*.55+q[1]])),2.2,HW2_GD,.3);
  const k=P([-w*.6,-H*.3]),lf=[[0,0],[-5,-4],[-11,-3],[-13,1],[-7,4],[-2,3]].map(q=>{const r2=rot(q,-12);return[k[0]+r2[0],k[1]+r2[1]]});
  h.shape(lf.map(cl),'#74B04A',{w:2.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4})};
TOP2['Trick-or-Treat Ghost']=function(h,s,L,HT){// one big white sheet over everything, a ragged pointy hem, ear bumps, two eye holes, a jack-o'-lantern bucket held in the mouth
  const B=T(L.bT),b=s.body,hx=s.head.rx,hy=s.head.ry,f=s.fluff?1.12:1.1,P=[],N=noseLocal(s),SH='#FFFDF8';
  circ(0,b.ry*.12,b.rx*f,b.ry*(f+.26),16).forEach(q=>P.push(B(q)));
  circ(0,-hy*.04,hx*1.16,hy*1.2,14).forEach(q=>P.push(HT(q)));
  P.push(HT([N[0]-hx*.3,N[1]+hy*.95]),HT([N[0]+hx*.1,N[1]+hy*.6]));if(s.face.snout)P.push(HT([N[0]+hx*.14,N[1]-hy*.1]),HT([N[0]+hx*.06,N[1]+hy*.32]));
  const H=chaikin(hull(P),2);let cx=0,cy=0,my=-1e9;H.forEach(q=>{cx+=q[0]/H.length;cy+=q[1]/H.length;my=Math.max(my,q[1])});
  // the hem: ragged points along the lowest edge (a sheet cut with blunt scissors), not the Ghost Sheet's soft scallops
  const D=dense(H,true,5),y0=cy+(my-cy)*.3,y1=cy+(my-cy)*.65,pts=D.map((q,i)=>{const wt=Math.max(0,Math.min(1,(q[1]-y0)/(y1-y0)));if(!wt)return q;const dx=q[0]-cx,dy=q[1]-cy,m=Math.hypot(dx,dy)||1,k=wt*(i%3===0?7:i%3===1?-1:2);return[q[0]+dx/m*k,Math.min(q[1]+dy/m*k,GY+1)]});
  h.shape(pts,SH,{w:4.2,step:30,amp:.5,famp:.5});h.crayon(b.rx,b.ry,B,SH,7);h.crayon(hx,hy*.6,q=>HT([q[0],q[1]-hy*.2]),SH,4);
  [[[.45,-.55],[.3,1.2]],[[-.35,-.6],[-.5,1.25]],[[-.75,-.2],[-.85,1.1]]].forEach(q=>h.line(q.map(B).map(p=>[p[0],Math.min(p[1],GY-2)]),2,'#C9CED8',.7));
  const lie=/^(rollover|playdead)$/.test(L.pose);// lying on its side or rolled over: no ear bumps (they would float off the sheet), the bucket set down on the ground
  if(!lie)earList(s).forEach(e=>{if(e.flop)return;const p=earPose(s,L,e);let ex=0,ey=0;p.forEach(q=>{ex+=q[0]/p.length;ey+=q[1]/p.length});
   const m=Math.hypot(ex/hx,ey/hy)||1,dir=[ex/hx/m,ey/hy/m],z=hx*(/^(giant|bat|tall)$/.test(s.ears)?.34:.28),c=HT([dir[0]*hx*1.14,dir[1]*hy*1.18]),an=Math.atan2(c[1]-HT([0,0])[1],c[0]-HT([0,0])[0]);
   h.shape(circ(c[0],c[1],z,z,10),SH,{noline:1,ox:0,oy:0,sc:1});const arc=[];for(let j=-4;j<=4;j++){const t=an+j*Math.PI/8.5;arc.push([c[0]+Math.cos(t)*z,c[1]+Math.sin(t)*z])}h.line(arc,4,INK,.8)});
  ghostEyes(h,s,L,HT);
  // the treat bucket: a round orange pail with a carved face, hanging by its handle from the mouth (resting on the ground when the head is low);
  // lying down it stands on the ground just in front of the head, its handle up
  const m=HT([N[0]-hx*.12,N[1]+hy*.42]),z=Math.max(10,Math.min(16,hx*.46));let c;
  if(lie){let fx=-1e9;circ(0,0,hx*1.1,hy*1.1,12).forEach(q=>{fx=Math.max(fx,HT(q)[0])});c=[fx+z*.45,GY-z*.9]}
  else{c=[m[0]+2,m[1]+z*1.35];if(c[1]+z*.9>GY)c=[c[0]+z*.4,GY-z*.9]}
  const rim=[[c[0]-z*.92,c[1]-z*.62],[c[0]+z*.92,c[1]-z*.62]],ty=lie?c[1]-z*1.5:Math.min(m[1],c[1]-z*.9),tx=lie?c[0]-z*.15:m[0];
  h.line([rim[0],[c[0]-z*.5,ty-z*.25],[tx,ty-1],[c[0]+z*.5,ty-z*.25],rim[1]],2.4,INK,.4);
  const pail=[];for(let i=0;i<14;i++){const an=i/14*Math.PI*2,k=1+.05*Math.cos(an*5);pail.push([c[0]+Math.cos(an)*z*k,c[1]+Math.sin(an)*z*.9*k])}
  h.shape(pail,HW2_OR,{w:2.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.3});
  h.line([[c[0]-z*.35,c[1]-z*.82],[c[0]-z*.42,c[1]+z*.82]],1.6,HW2_OD,.2);h.line([[c[0]+z*.35,c[1]-z*.82],[c[0]+z*.42,c[1]+z*.82]],1.6,HW2_OD,.2);
  h.shape(circ(c[0],c[1]-z*.66,z*.8,z*.2,10),HW_BK,{w:2,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.2});
  [-1,1].forEach(sd=>h.shape([[c[0]+sd*z*.42,c[1]-z*.3],[c[0]+sd*z*.18,c[1]+z*.02],[c[0]+sd*z*.62,c[1]+z*.04]],HW_BK,{noline:1,ox:0,oy:0,sc:1}));
  h.line([[c[0]-z*.55,c[1]+z*.3],[c[0]-z*.3,c[1]+z*.5],[c[0]-z*.1,c[1]+z*.32],[c[0]+z*.12,c[1]+z*.52],[c[0]+z*.32,c[1]+z*.32],[c[0]+z*.55,c[1]+z*.48]],2.2,HW_BK,.2);
  h.dot(c[0]-z*.2,c[1]-z*.78,2.2,1.6,'#FF5CA8');h.dot(c[0]+z*.25,c[1]-z*.8,2,1.6,'#FFE14D')};
BACK2['Little Bat Costume']=function(h,s,L,B){const w=hwWingSet(s,L);hwWing(h,B,w.far,w.fang,w.z*.66,q=>[q[0],Math.min(q[1],GY)],1,[HW2_PD,HW2_PU,HW2_PL])};
BODY2['Little Bat Costume']=function(h,s,L,B,p){// a soft purple suit, lighter tufts on the tummy, then a small felt wing over the back
  const b=s.body,w=hwWingSet(s,L),cl=q=>[q[0],Math.min(q[1],GY)];
  h.shape(p.map(B).map(cl),HW2_PU,{w:4.6});h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.2,q[1]]),HW2_PU,6);
  [[-.4,.55],[0,.62],[.4,.5]].forEach(q=>{const c=B([b.rx*q[0],b.ry*q[1]]);h.line([[c[0]-4,c[1]-1],[c[0]-1.5,c[1]+2.5],[c[0]+1,c[1]-1],[c[0]+3.5,c[1]+2.5]].map(cl),2,HW2_PL,.3)});
  hwWing(h,B,w.root,w.ang,w.z*.7,cl,0,[HW2_PD,HW2_PU,HW2_PL])};
TOP2['Little Bat Costume']=function(h,s,L,HT){// the purple hood over the head (face open, the dog's own ears tucked inside), two big pointy bat ears, then the orange ruffle collar
  const hx=s.head.rx,hy=s.head.ry,f=L.face,er=s.eyes,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],cl=q=>[q[0],Math.min(q[1],GY+3)];
  const ear=(root,ang,far)=>{const z=Math.max(hx,hy)*.95,M=q=>{const r2=rot([q[0]*z,q[1]*z],ang);return HT([root[0]+r2[0],root[1]+r2[1]])};
   h.shape([[-.34,.1],[-.3,-.42],[-.1,-.98],[.08,-.5],[.3,-.3],[.36,.12]].map(M).map(cl),far?HW2_PD:HW2_PU,{w:3.4,step:7,ox:0,oy:0,sc:1,amp:.6});
   h.shape([[-.18,0],[-.15,-.38],[-.07,-.72],[.06,-.4],[.2,-.22],[.2,0]].map(M).map(cl),far?mix(HW2_PL,PEN,.25):HW2_PL,{noline:1,ox:0,oy:0,sc:1})};
  ear([-hx*.52,-hy*.72],-24,1);
  const ox=hx*.22,oy=hy*.14,ex=Math.min(hx*e0[0]-er[0],hx*e1[0]-er[1]),ey=Math.min(hy*e0[1]-er[0],hy*e1[1]-er[1]),rx=Math.max(hx*.78,ox-ex+4),ry=Math.max(hy*.78,oy-ey+3);
  const o=[],n=[];for(let an=-28;an>=-236;an-=13)o.push([Math.cos(an*D2R)*hx*1.15,Math.sin(an*D2R)*hy*1.18]);
  for(let an=-236;an<=-28;an+=13)n.push([ox+Math.cos(an*D2R)*rx,oy+Math.sin(an*D2R)*ry]);
  h.shape(o.concat(n).map(HT).map(cl),HW2_PU,{w:3.8,step:7,amp:.9});h.crayon(hx*.5,hy*.3,q=>HT([q[0]-hx*.45,q[1]-hy*.5]),HW2_PU,4);
  h.line(n.slice(1,-1).map(q=>[ox+(q[0]-ox)*1.08,oy+(q[1]-oy)*1.08]).map(HT).map(cl),2.6,HW2_PD,.6);
  ear([hx*.1,-hy*.9],14,0);
  // the ruffle: an orange frill round the neck, pleated, over whatever neck item is on
  const a=neckAnchor(s,HT),d=[a.r[0]-a.l[0],a.r[1]-a.l[1]],m=Math.hypot(d[0],d[1])||1,u=[d[0]/m,d[1]/m],v=[-u[1],u[0]],th=Math.max(8,Math.min(13,hy*.42));
  const top=[],bot=[];for(let i=0;i<=10;i++){const t=-.12+i/10*1.22,c=hw2Sag(a,t,6);top.push([c[0]-v[0]*th*.25,c[1]-v[1]*th*.25]);const k=th*(i%2?.7:1.15);bot.unshift([c[0]+v[0]*k,c[1]+v[1]*k])}
  h.shape(top.concat(bot).map(cl),HW2_OR,{w:3,step:6,amp:.6,ox:0,oy:0,sc:1});
  for(let i=1;i<10;i+=2){const q=top[i],r2=bot[10-i];h.line([q,[(q[0]+r2[0])/2,(q[1]+r2[1])/2]].map(cl),1.6,HW2_OD,.2)}
  h.line(top.slice(1,-1).map(cl),2,'#FFC27A',.3)};
/* ---------- fx ---------- */
function drawFx(h,s,L,B,HT){
  const hx=s.head.rx,hy=s.head.ry,b=s.body;
  if(L.hearts){const c=HT([0,0]),up=L.wiggle?[0,6,12][L.k]:0;h.heart(c[0]-hx*1.35,c[1]-hy*1.15+h.J(2)-up,7.5,'#FF4F7B');if(L.hearts>1)h.heart(c[0]+hx*1.05,c[1]-hy*1.55+h.J(2)-up*.6,5.5,'#FF8FB1');}
  if(L.wiggle){const t=B([-b.rx*1.05,-b.ry*.6]);[[0,0],[-6,10]].forEach(o=>h.line([[t[0]-10+o[0],t[1]-8+o[1]],[t[0]-15+o[0],t[1]-2+o[1]],[t[0]-10+o[0],t[1]+4+o[1]]],2.4,PEN))}
  if(L.speed){[[-1.25,-.3],[-1.35,.25],[-1.15,.75]].forEach((q,i)=>{const p=B([b.rx*q[0],b.ry*q[1]]);h.line([[p[0]-4,p[1]],[p[0]-22-i*4,p[1]+3]],2.6,PEN)})}
  if(L.zz){const c=HT([0,0]),dz=[0,4,8][L.k||0];h.text('z',c[0]-hx*1.5,c[1]-hy*1.45-dz,20,INK,-10);h.text('Z',c[0]-hx*1.1,c[1]-hy*2.15-dz,28,INK,-12);}
  if(L.spray){const c=T(L.bT)([0,0]);for(let i=0;i<14;i++){const a=h.r()*Math.PI*2,rr=Math.min(b.rx,52)*(1.15+h.r()*.5),x=Math.max(10,Math.min(230,c[0]+Math.cos(a)*(b.long?b.rx*.9+12:rr))),y=Math.min(GY-4,c[1]-8+Math.sin(a)*b.ry*2.2);h.shape([[x,y-4],[x+3,y+1],[x,y+4],[x-3,y+1]],'#8FD3FF',{w:1.8,ox:0,oy:0,sc:1,closed:1})}
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sy])=>{const x=Math.max(10,Math.min(230,c[0]+sx*(b.rx+16))),y=c[1]+sy*b.ry*.5-10;h.line([[x,y-8],[x+sx*6,y],[x,y+8]],2.6,PEN)});}
  if(L.snow){for(let i=0;i<7;i++){const x=30+h.r()*190,y=20+h.r()*110,r2=3+h.r()*2;h.line([[x-r2,y],[x+r2,y]],1.8,'#7FB3E0',.2);h.line([[x,y-r2],[x,y+r2]],1.8,'#7FB3E0',.2);h.line([[x-r2*.7,y-r2*.7],[x+r2*.7,y+r2*.7]],1.4,'#7FB3E0',.2)}
    [-1,1].forEach(sd=>{const c=T(L.bT)([sd*(b.rx+8),-b.ry*.2]);h.line([[c[0],c[1]-8],[c[0]+sd*3,c[1]-3],[c[0],c[1]+2],[c[0]+sd*3,c[1]+7]],2.2,'#7FB3E0')});}
  if(L.heat){[-.6,0,.6].forEach(xx=>{const c=B([b.rx*xx,-b.ry*1.2]);const p=[];for(let j=0;j<6;j++)p.push([c[0]+Math.sin(j*1.6)*4,c[1]-4-j*6]);h.line(p,2.6,'#FF9A3C',1)});const sw=HT([-hx*.9,-hy*.3]);h.shape([[sw[0],sw[1]],[sw[0]+3,sw[1]+6],[sw[0],sw[1]+9],[sw[0]-3,sw[1]+6]],'#9EDCFF',{w:2,ox:0,oy:0,sc:1,closed:1});}
  if(L.dirt){const t=B([-b.rx*.9,b.ry*.6]);for(let i=0;i<6;i++){const x=Math.max(8,t[0]-12-h.r()*44),y=GY-16-h.r()*46;h.shape(circ(x,y,3+h.r()*3,3+h.r()*2,6,.2),'#9A6A3E',{w:2,ox:0,oy:0,sc:1,closed:1})}
    h.line([[t[0]-6,t[1]-4],[Math.max(6,t[0]-26),t[1]-22]],2.2,PEN);h.line([[t[0]-4,t[1]+4],[Math.max(6,t[0]-30),t[1]-6]],2.2,PEN);
    const fp=L.legs.find(l=>l.id==='NF');if(fp&&fp.foot){h.shape([[fp.foot[0]-20,GY+1],[fp.foot[0]-8,GY-8],[fp.foot[0]+10,GY-9],[fp.foot[0]+24,GY+1]],'#9A6A3E',{w:2.6})}}
  if(L.sniffFx){const n=HT(noseLocal(s));[[8,-4],[14,-12],[20,-6]].forEach((o,j)=>{const up=[0,3,6][L.k||0];h.line([[n[0]+o[0],n[1]+o[1]-up],[n[0]+o[0]+3,n[1]+o[1]-5-up],[n[0]+o[0]+1,n[1]+o[1]-10-up]],2,PEN)});if(L.k===1)h.text('sniff',Math.min(n[0]+4,190),n[1]-24,13,INK,-6)}
  if(L.yawnFx){const c=HT([hx*.2,-hy*1.2]),up=[0,4,8][L.k||0];h.text('~',c[0]+hx*.6,c[1]-up,18,INK,-10);h.text('o',c[0]+hx*1.0,c[1]-12-up,12,INK,0)}
  if(L.howlFx){const n=HT(noseLocal(s));for(let j=0;j<3;j++){const r2=10+j*8+[0,3,1][L.k||0],a0=-1.9,a1=-.5,pts=[];for(let t=0;t<=6;t++){const a=a0+(a1-a0)*t/6;pts.push([n[0]+Math.cos(a)*r2+4,n[1]-6+Math.sin(a)*r2])}h.line(pts,2.4,PEN)}h.text('♪',Math.min(n[0]+30,200),n[1]-34,16,INK,-8)}
  if(s.shiver&&/^(idle|sit|cold|sad|beg|paw|walk|dirty)$/.test(L.pose)){const c=T(L.bT)([0,0]);[-1,1].forEach(sd=>{const x=c[0]+sd*(b.rx+9)+(L.k===1?sd*2:0);h.line([[x,c[1]-8],[x+sd*3,c[1]-3],[x,c[1]+2],[x+sd*3,c[1]+7]],2,PEN)})}
  if(L.woof){const c=HT([hx*1.2,-hy*.6]),up=[0,4,1][L.k||0];h.text('WOOF!',Math.min(c[0]+4,176),c[1]-6-up,20,INK,-12);[[0,0],[5,10],[2,-10]].forEach(o=>h.line([[c[0]-2+o[0],c[1]+8+o[1]],[c[0]+6+o[0],c[1]+5+o[1]]],2.2,PEN))}
  if(L.itch){const c=HT([-hx*.7,-hy*.7]);[[-8,-6],[-12,4]].forEach(o=>h.line([[c[0]+o[0],c[1]+o[1]],[c[0]+o[0]-6,c[1]+o[1]-4]],2.2,PEN));if(L.k===1)h.text('scritch',c[0]-46,c[1]-14,13,INK,-8)}
  if(L.danceFx){const c=T(L.bT)([0,0]);[-1,1].forEach(sd=>{const x=c[0]+sd*(b.rx*.6+18)+(L.k===1?sd*4:0),y=c[1]-10;h.line([[x,y-10],[x+sd*5,y],[x,y+10]],2.4,PEN)});h.text('♪',c[0]+30,c[1]-60-[0,6,3][L.k||0],18,INK,-8)}
  if(L.wagFx){const t=B([-b.rx*1.05,-b.ry*.9]);[[0,0],[-6,10]].forEach(o=>h.line([[t[0]-8+o[0],t[1]-10+o[1]],[t[0]-14+o[0],t[1]-4+o[1]],[t[0]-8+o[0],t[1]+2+o[1]]],2.4,PEN))}
  if(L.wig){const c=T(L.bT)([0,0]);[-1,1].forEach(sd=>h.line([[c[0]+sd*(b.rx+12),GY-6],[c[0]+sd*(b.rx+18),GY-14]],2.2,PEN))}
  if(L.dead){const c=HT([0,-hy*1.3]);h.shape(circ(c[0],c[1]-6,12,4,10),null,{w:2.4});}
  if(L.shy){const c=HT([0,0]);const sw=HT([-hx*.95,-hy*.55]);h.shape([[sw[0],sw[1]],[sw[0]+3,sw[1]+6],[sw[0],sw[1]+9],[sw[0]-3,sw[1]+6]],'#9EDCFF',{w:2,ox:0,oy:0,sc:1,closed:1});
    [[hx*.45,hy*.42],[-hx*.15,hy*.42]].forEach(p=>{const q=HT(p);h.acc.push(`<ellipse cx="${R1(q[0])}" cy="${R1(q[1])}" rx="6" ry="3.4" fill="#FF8FAE" opacity=".55"/>`)});
    [[0,-1.5],[.5,-1.75]].forEach((o,i)=>{const p=HT([hx*o[0],hy*o[1]]);h.line([[p[0]-3,p[1]-[0,3,1][L.k||0]],[p[0]+3,p[1]-4-[0,3,1][L.k||0]]],2.2,PEN)})}
  if(L.notes){const c=HT([hx*.9,-hy*.4]),up=[0,6,12][L.k||0];h.text('♪',c[0]+8,c[1]-4-up,20,INK,-10);if(L.k!==1)h.text('♫',c[0]+24,c[1]-20-up*.5,16,INK,8)}
  if(L.hope){const c=HT([0,0]);h.heart(c[0]+hx*1.2,c[1]-hy*1.3+h.J(2)-[0,3,6][L.k||0],5,'#FF8FB1')}
  if(L.duck){[-.35,.15].forEach((q,i)=>{const p=B([-b.rx*1.1,b.ry*q]);h.line([[p[0]-2,p[1]],[Math.max(6,p[0]-20-i*5),p[1]+1]],2.4,PEN)})}
  if(L.stink){[-.55,0,.5].forEach((xx,i)=>{const c=B([b.rx*xx,-b.ry*1.1]);const p=[];for(let j=0;j<5;j++)p.push([c[0]+(j%2?5:-5),c[1]-6-j*7]);h.line(p,3.4,'#4CBF3A',1.2)});}
}
function drawMud(h,s,L,B,HT){
  const b=s.body,hx=s.head.rx,hy=s.head.ry,M='#7A4A22';
  [[-.45,.15,.22,.38],[.35,-.35,.16,.3],[.1,.55,.2,.3]].forEach(q=>h.shape(circ(q[0]*b.rx,q[1]*b.ry,q[2]*b.rx,q[3]*b.ry,8,.15).map(B),M,{noline:1,ox:0,oy:0}));
  L.legs.filter(l=>l.near&&l.foot).forEach(l=>h.dot(l.foot[0],l.foot[1]-5,6,4,M));
}

/* ---------- v2 extras: newborn layout, expecting belly, sparkle ---------- */
/* ---------- v2.17.1 Halloween Market costumes (art/halloween-market): body slot items with their own head piece (TOP2), and the Lion Mane (neck slot) ----------
   Every fill has its own ink line (or sits inside one); every colour stays inside its outline. Nothing covers the eyes or the nose: hoods leave the face
   open (the opening is sized from the eyes, like the Little Bat Costume), hats sit on the crown, bands sit above the eyes.
   RUFF2[neck item]: drawn where the dog's own ruff goes (behind the head), so a mane can frame the face. NECK2 draws the part under the chin. */
const RUFF2={},HM_PU='#7B4FC9',HM_PUD='#55339A',HM_YE='#FFD84A',HM_NV='#34407E',HM_NVD='#232C5E',HM_GR='#6DBE5A',HM_GRD='#3F8A3A',HM_GRL='#B6E59A',
  HM_BK='#2E2832',HM_BKL='#4A4252',HM_CR='#F5EFE2',HM_CRD='#B3A58C',HM_DN='#6F8FCB',HM_DND='#4A69A6',HM_ST='#E8C46A',HM_STD='#B8913A',HM_RD='#E0483E',HM_BR='#9A6A44',HM_BRD='#6E4A2E',HM_BRL='#D6AE7E';
const hmCl=q=>[q[0],Math.min(q[1],GY-1)];
// the hood over the back of the head: the outer arc round the skull, the open face (sized from the eyes, so the eyes and nose always show)
function hmHood(s,L){const hx=s.head.rx,hy=s.head.ry,f=L.face,er=s.eyes,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1];
  const ox=hx*.22,oy=hy*.14,ex=Math.min(hx*e0[0]-er[0],hx*e1[0]-er[1]),ey=Math.min(hy*e0[1]-er[0],hy*e1[1]-er[1]),rx=Math.max(hx*.78,ox-ex+4),ry=Math.max(hy*.78,oy-ey+3);
  const o=[],n=[];for(let an=-28;an>=-236;an-=13)o.push([Math.cos(an*D2R)*hx*1.15,Math.sin(an*D2R)*hy*1.18]);
  for(let an=-236;an<=-28;an+=13)n.push([ox+Math.cos(an*D2R)*rx,oy+Math.sin(an*D2R)*ry]);return{o,n,ox,oy}}
// a cape billowing up and back behind the body (the Superhero Cape's sweep), fill col, a darker lining strip, and n little stars
function hmCape(h,s,L,B,col,dark,stars,starCol){const b=s.body,fl=L.pose==='jump'?1.2:1,cw=Math.min(b.rx,s.fluff?38:44),nx=b.rx*.5,sl=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose),up=(sl?.5:1)*(s.fluff?.85:1);
  const p=[[nx,-b.ry*.9],[nx-.5*cw,-b.ry*(1.18+.42*up)],[nx-1.15*cw*fl,-b.ry*(1.22+.8*up)],[nx-1.75*cw*fl,-b.ry*(.95+.7*up)],[nx-1.95*cw*fl,-b.ry*.2],[nx-1.8*cw*fl,b.ry*.5],[nx-1.3*cw,b.ry*.36],[nx-.55*cw,-b.ry*.2]].map(B).map(q=>[q[0],Math.min(q[1],GY)]);
  h.shape(p,col,{w:4.2,step:9});
  h.line([p[2],p[3],p[4]].map(q=>[q[0]+(p[0][0]-q[0])*.12,q[1]+(p[0][1]-q[1])*.12]),2.4,dark,.4);
  const c=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0]);
  stars.forEach(([t,z])=>{const q=p[Math.min(p.length-1,Math.floor(t))],k=t%1;star5(h,[c[0]+(q[0]-c[0])*(.35+k*.3),c[1]+(q[1]-c[1])*(.35+k*.3)],z,starCol,1.7)})}
// a bow (two loops and a knot) at c, z = loop size, an = tilt (deg)
function hmBow(h,c,z,an,col,dk){[-1,1].forEach(sd=>{const lp=[[0,0],[sd*z*.5,-z*.62],[sd*z*1.2,-z*.6],[sd*z*1.15,z*.55],[sd*z*.5,z*.45]].map(q=>{const r2=rot(q,an);return hmCl([c[0]+r2[0],c[1]+r2[1]])});
  h.shape(lp,col,{w:2.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.35,famp:.3});h.line([lp[0],lp[2]].map(q=>[q[0]*.7+lp[0][0]*.3,q[1]*.7+lp[0][1]*.3]),1.3,dk,.2)});
  h.shape(circ(c[0],c[1],z*.38,z*.42,7).map(hmCl),dk,{w:2,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.2})}
// the body suit: the coat outline p (body px) in col, a few crayon streaks
function hmSuit(h,s,B,p,col){const b=s.body;h.shape(p.map(B).map(hmCl),col,{w:4.6});h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.25,q[1]]),col,6)}
// a point inside the suit (x, y in -1..1 of the body ellipse, kept to 80%)
const hmIn=(s,x,y,lim=.8)=>{const b=s.body,m=Math.hypot(x,y),k=m>lim?lim/m:1;return[b.rx*x*k,b.ry*y*k]};

/* 1. Little Witch Hat & Cape: a short purple cape with yellow stars behind the body, a bow at the chest, a small crooked purple hat with a green band */
BACK2['Little Witch Hat & Cape']=function(h,s,L,B){hmCape(h,s,L,B,HM_PU,HM_PUD,[[2.4,4.6],[4.3,3.8],[5.6,3.4]],HM_YE)};
BODY2['Little Witch Hat & Cape']=function(h,s,L,B){const b=s.body,c=hmCl(B([b.rx*.56,-b.ry*.7]));hmBow(h,c,Math.max(5,b.ry*.26),-10,HM_GR,HM_GRD)};
TOP2['Little Witch Hat & Cape']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.02,-6),W2=hx*.4,H=hy*1.12;
  h.shape([[-W2,0],[-W2*.45,-H*.5],[-W2*.12,-H*.86],[W2*.35,-H*1.02],[W2*.62,-H*.86],[W2*.2,-H*.72],[W2*.3,-H*.4],[W2,0]].map(P),HM_PU,{w:3.6,step:8});
  h.part(true);h.crayon(W2*.6,H*.3,q=>P([q[0],q[1]-H*.4]),HM_PU,4);h.part(false);
  h.line([[-W2*.88,-4],[W2*.88,-4]].map(P),4.4,HM_GR,.4);
  h.shape(circ(0,1,W2*1.7,5,14).map(P),HM_PUD,{w:3.4,step:8});
  star5(h,P([-W2*.1,-H*.36]),Math.max(3.4,hx*.16),HM_YE,1.6)};

/* 2. Scarecrow Overalls (in place of a second vampire cape): patched denim dungarees with straw peeking out, a floppy straw hat */
BODY2['Scarecrow Overalls']=function(h,s,L,B,p){const b=s.body;hmSuit(h,s,B,p,HM_DN);
  const pc=hmIn(s,-.3,.05),q=[[-7,-6],[7,-6],[7,6],[-7,6]].map(d=>B([pc[0]+d[0],pc[1]+d[1]]));h.shape(q,'#F29150',{w:2.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
  [[-5,-6],[0,-6],[5,-6]].forEach(d=>{const a=B([pc[0]+d[0],pc[1]+d[1]+1]);h.line([[a[0],a[1]],[a[0],a[1]+3]],1.2,INK,.1)});
  const st=hmIn(s,.35,-.55),sd=hmIn(s,.62,.35);h.line([B(st),B(sd)],2.6,HM_DND,.3);h.dot(...B(sd),2.6,2.6,HM_YE);
  [-.6,-.2,.2].forEach((x,i)=>{const a=hmIn(s,x,.72);h.line([B(a),B([a[0]+(i%2?2:-2),a[1]+b.ry*.12])].map(hmCl),2,HM_STD,.3)});
  h.line(p.slice(-7).map(B).map(hmCl),3,HM_DND,.4)};
TOP2['Scarecrow Overalls']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.04,-5),W2=hx*.5,H=hy*.62;
  h.shape(circ(0,0,W2*2,H*.34,16).map(P),HM_ST,{w:3.4,step:8});
  h.shape([[-W2,-1],[-W2*.86,-H*.8],[-W2*.2,-H*1.04],[W2*.62,-H*.9],[W2,-1]].map(P),HM_ST,{w:3.6,step:8});
  h.line([[-W2*.96,-H*.18],[W2*.97,-H*.2]].map(P),4,HM_RD,.4);
  [[-.5,-.5,-.4,-.85],[.1,-.6,.2,-.95],[.55,-.45,.6,-.8]].forEach(q=>h.line([[W2*q[0],H*q[1]],[W2*q[2],H*q[3]]].map(P),1.4,HM_STD,.3));
  [[-1.9,.1,-2.25,.5],[-1.7,.2,-1.85,.7],[1.85,.1,2.2,.45]].forEach(q=>h.line([[W2*q[0],H*q[1]],[W2*q[2],H*q[3]]].map(P),2,HM_STD,.3))};

/* 3. Mummy Wraps: soft cream bandages wound round the body, one loose end, a wrapped band over the crown (above the eyes) */
BODY2['Mummy Wraps']=function(h,s,L,B,p){const b=s.body;hmSuit(h,s,B,p,HM_CR);
  [-.78,-.48,-.18,.12,.42,.72].forEach((x,i)=>{const a=hmIn(s,x-.12,-.78),c=hmIn(s,x+.12,.78);h.line([B(a),B([(a[0]+c[0])/2+(i%2?2:-2),(a[1]+c[1])/2]),B(c)].map(hmCl),2.2,HM_CRD,.5)});
  [-.6,0,.55].forEach(x=>{const a=hmIn(s,x,-.2),c=hmIn(s,x+.18,.15);h.line([B(a),B(c)],1.6,HM_CRD,.3)});
  const r=B([-b.rx*.9,b.ry*.1]),dn=/^(rollover)$/.test(L.pose)?-1:1,tl=[[0,-3],[-8,4*dn],[-14,14*dn],[-9,15*dn],[-4,6*dn],[3,3]].map(q=>hmCl([r[0]+q[0],r[1]+q[1]]));
  h.shape(tl,HM_CR,{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.3});h.line([tl[1],tl[3]].map(q=>[q[0]*.8+tl[2][0]*.2,q[1]*.8+tl[2][1]*.2]),1.3,HM_CRD,.2)};
TOP2['Mummy Wraps']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,er=Math.max(...s.eyes),f=L.face,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],top=Math.min(hy*e0[1],hy*e1[1])-er-3;
  const inn=Math.max(.5,Math.min(.82,-top/hy)),o=[],n=[];for(let a=-195;a<=-15;a+=10)o.push([Math.cos(a*D2R)*hx*1.06,Math.sin(a*D2R)*hy*1.08]);
  for(let a=-15;a>=-195;a-=10)n.push([Math.cos(a*D2R)*hx*.9,Math.min(Math.sin(a*D2R)*hy*inn,top)]);
  const pts=o.concat(n).map(HT).map(hmCl);h.shape(pts,HM_CR,{w:3.2,step:7,amp:.7});
  for(let i=0;i<5;i++){const t=.12+i*.19,a=(-195+t*180)*D2R;h.line([[Math.cos(a)*hx*1.02,Math.sin(a)*hy*1.02],[Math.cos(a+.22)*hx*.92,Math.min(Math.sin(a+.22)*hy*inn,top)+1.5]].map(HT),1.6,HM_CRD,.3)}};

/* 4. Skeleton Suit: a soft black suit with white crayon bones (spine, ribs, hip), friendly rather than spooky */
BODY2['Skeleton Suit']=function(h,s,L,B,p){const b=s.body;hmSuit(h,s,B,p,HM_BK);
  const sp=[];for(let x=-.72;x<=.62;x+=.12)sp.push(hmIn(s,x,-.58+Math.abs(x)*.06));h.line(sp.map(B),3.2,W,.4);
  [.38,.2,.02,-.16].forEach((x,i)=>{const a=hmIn(s,x,-.56),m=hmIn(s,x+.08,-.05),c=hmIn(s,x+.02,.55-i*.04);h.line([a,m,c].map(B),2.8,W,.4)});
  const hp=hmIn(s,-.55,.05);h.shape(circ(hp[0],hp[1],b.rx*.13,b.ry*.22,9).map(B),HM_CR,{w:2.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
  [-.62,-.48].forEach(x=>{const a=hmIn(s,x,.3);h.line([B(a),B([a[0],a[1]+b.ry*.25])],2.4,W,.3)})};
TOP2['Skeleton Suit']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.06,-10),z=Math.max(4,hx*.2);// a little bone clip on the crown
  const bn=[[-z*1.6,-z*.3],[-z*1.15,-z*.55],[z*1.15,-z*.55],[z*1.6,-z*.3],[z*1.75,z*.15],[z*1.2,z*.4],[-z*1.2,z*.4],[-z*1.75,z*.15]];
  h.shape(bn.map(P),HM_CR,{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});[-1,1].forEach(sd=>h.shape(circ(sd*z*1.6,-z*.55,z*.42,z*.42,8).map(P),HM_CR,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.2}))};

/* 5. Black Cat Ears & Bow: two black felt cat ears with pink insides on a band, a big orange bow at the root of the tail */
BODY2['Black Cat Ears & Bow']=function(h,s,L,B){const b=s.body,c=hmCl(B([-b.rx*.84,-b.ry*.42]));hmBow(h,c,Math.max(5.5,b.ry*.3),20,'#F29150','#C25E12');
  const col=[[b.rx*.62,-b.ry*.62],[b.rx*.76,-b.ry*.12],[b.rx*.72,b.ry*.38]].map(B).map(hmCl);h.line(col,4.6,INK,.4);h.line(col,2.8,HM_BKL,.3)};
TOP2['Black Cat Ears & Bow']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,.08,-4),z=Math.max(hx,hy)*.5;
  h.line([[-hx*.72,6],[-hx*.3,-1],[hx*.3,-1],[hx*.72,6]].map(P),4.6,INK,.4);h.line([[-hx*.72,6],[-hx*.3,-1],[hx*.3,-1],[hx*.72,6]].map(P),2.6,HM_BKL,.3);
  [[-hx*.42,-12],[hx*.36,12]].forEach(([x,an])=>{const M=q=>{const r2=rot(q,an);return P([x+r2[0],r2[1]-1])};
   h.shape([[-z*.55,0],[-z*.25,-z*.7],[0,-z*1.05],[z*.2,-z*.65],[z*.55,0]].map(M),HM_BK,{w:3.2,step:7,ox:0,oy:0,sc:1,closed:1,amp:.5});
   h.shape([[-z*.28,-z*.08],[-z*.1,-z*.52],[z*.02,-z*.72],[z*.12,-z*.46],[z*.3,-z*.08]].map(M),'#F7A1B5',{noline:1,ox:0,oy:0,sc:1})})};

/* 6. Pirate Hat & Sash: a red sash with a knot at the hip, a black tricorn with gold trim and a white crayon paw (no eyepatch) */
BODY2['Pirate Hat & Sash']=function(h,s,L,B){const b=s.body,a0=hmIn(s,.42,-.95),a1=hmIn(s,.62,-.88),c1=hmIn(s,-.12,.95),c0=hmIn(s,-.34,.9);
  const band=[a0,a1,c1,c0].map(B).map(hmCl);h.shape(band,HM_RD,{w:3,step:8});h.line([B(a0),B(c0)].map(q=>q),1.4,'#FFC6A8',.2);
  const k=hmCl(B(hmIn(s,-.2,.78)));h.shape(circ(k[0],k[1],4.6,4,8).map(hmCl),HM_RD,{w:2.2,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
  [[-3,1],[2,1.2]].forEach(([dx,k2])=>h.shape([[k[0]-2+dx*.3,k[1]+2],[k[0]+dx,k[1]+12*k2],[k[0]+dx+4,k[1]+11*k2],[k[0]+2+dx*.3,k[1]+2]].map(hmCl),HM_RD,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2}))};
TOP2['Pirate Hat & Sash']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.04,-4),W2=hx*.62,H=hy*.66;
  h.shape([[-W2*1.45,0],[-W2*1.1,-H*.62],[-W2*.5,-H*.9],[0,-H*1.05],[W2*.5,-H*.9],[W2*1.1,-H*.62],[W2*1.45,0],[W2*.7,-H*.16],[0,-H*.24],[-W2*.7,-H*.16]].map(P),HM_BK,{w:3.6,step:8});
  h.line([[-W2*1.38,-2],[-W2*.7,-H*.2],[0,-H*.28],[W2*.7,-H*.2],[W2*1.38,-2]].map(P),2,HM_YE,.3);
  const c=P([0,-H*.6]),z=Math.max(2.2,hx*.09);[[0,.6,1.1],[-1.3,-.6,.5],[-.45,-1.3,.5],[.45,-1.3,.5],[1.3,-.6,.5]].forEach(([dx,dy,k])=>h.dot(c[0]+dx*z,c[1]+dy*z,z*k,z*k*.9,W))};

/* 7. Dinosaur Hood: a green suit with soft spikes down the back, a green hood (face open) with spikes and a rim of felt teeth */
BODY2['Dinosaur Hood']=function(h,s,L,B,p){const b=s.body;hmSuit(h,s,B,p,HM_GR);
  h.shape([[b.rx*.15,b.ry*.35],[b.rx*.7,b.ry*.25],[b.rx*.6,b.ry*.75],[b.rx*.05,b.ry*.78]].map(B).map(hmCl),HM_GRL,{noline:1,ox:0,oy:0});
  [-.7,-.42,-.14,.14,.42].forEach((x,i)=>{const z=b.ry*(i%2?.3:.36),c=[b.rx*x,-b.ry*(s.fluff?1.08:1.02)*Math.sqrt(Math.max(0,1-x*x*.8))+2];
   h.shape([[c[0]-z*.6,c[1]+2],[c[0]-z*.05,c[1]-z],[c[0]+z*.6,c[1]+2]].map(B).map(hmCl),'#FFB04A',{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.3})})};
TOP2['Dinosaur Hood']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,{o,n,ox,oy}=hmHood(s,L),z=Math.max(hx,hy)*.32;
  [-150,-115,-80].forEach((an,i)=>{const t=an*D2R,c=[Math.cos(t)*hx*1.1,Math.sin(t)*hy*1.12],u=[Math.cos(t),Math.sin(t)],v=[-u[1],u[0]],k=i===1?1.15:.9;
   h.shape([[c[0]-v[0]*z*.55,c[1]-v[1]*z*.55],[c[0]+u[0]*z*k,c[1]+u[1]*z*k],[c[0]+v[0]*z*.55,c[1]+v[1]*z*.55]].map(HT).map(hmCl),'#FFB04A',{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.3})});
  h.shape(o.concat(n).map(HT).map(hmCl),HM_GR,{w:3.8,step:7,amp:.9});h.crayon(hx*.5,hy*.3,q=>HT([q[0]-hx*.45,q[1]-hy*.5]),HM_GR,4);
  for(let i=2;i<n.length-2;i+=2){const q=n[i],d=[(q[0]-ox),(q[1]-oy)],m=Math.hypot(d[0],d[1])||1,u=[d[0]/m,d[1]/m],v=[-u[1],u[0]],tz=Math.max(2.4,hx*.1);
   h.shape([[q[0]+u[0]*1.5-v[0]*tz*.6,q[1]+u[1]*1.5-v[1]*tz*.6],[q[0]-u[0]*tz*.9,q[1]-u[1]*tz*.9],[q[0]+u[0]*1.5+v[0]*tz*.6,q[1]+u[1]*1.5+v[1]*tz*.6]].map(HT).map(hmCl),W,{w:1.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.15})}
  [[-.62,-.35],[-.3,-.7]].forEach(q=>{const c=HT([hx*q[0],hy*q[1]]);h.dot(c[0],c[1],2.2,2,HM_GRD)})};

// a back costume's near wing; on a dog with a mane (chow, pom, spitz, malamute) frame() lays the same strokes again after the mane, so the mane never hides it
const WING_OVER={'Little Owl Wings':1,'Snowflake Wings':1};
function wmNearWing(h,s,draw){const a=h.acc.length;draw();if(s.ruff)h._wing=h.acc.slice(a)}
function wingOver(h){if(h._wing){h._wing.forEach(x=>h.acc.push(x));h._wing=null}}
/* 8. Little Owl Wings (in place of bumblebee wings: the Bumblebee Suit has them): soft brown feathered wings, a feather-tuft headband */
function hmOwlWing(h,B,root,ang,z,far){const pts=[[0,0],[-.18,-.32],[-.5,-.58],[-.92,-.66],[-1.02,-.48],[-.86,-.36],[-.98,-.2],[-.8,-.1],[-.88,.06],[-.6,.06],[-.3,.12]].map(q=>{const r2=rot([q[0]*z,q[1]*z],ang);return B([root[0]+r2[0],root[1]+r2[1]])}).map(q=>[q[0],Math.min(q[1],GY)]);
  h.shape(pts,far?HM_BRD:HM_BR,{w:3,step:30,ox:0,oy:0,sc:1,closed:1,amp:.5,famp:.4});
  [[2,7],[3,6],[4,8]].forEach(([a,c])=>h.line([pts[a].map((v,i)=>v*.7+pts[0][i]*.3),pts[c].map((v,i)=>v*.75+pts[0][i]*.25)],1.6,far?HM_BR:HM_BRL,.2));
  [[.3,-.12],[.48,-.2]].forEach(q=>{const c=pts[0].map((v,i)=>v+(pts[3][i]-v)*q[0]);h.dot(c[0],c[1]+q[1]*z*.3,1.6,1.4,far?HM_BR:HM_BRL)})}
BACK2['Little Owl Wings']=function(h,s,L,B){const b=s.body,lie=/^(sleep|down|crouch|playdead)$/.test(L.pose),z=Math.max(30,Math.min(48,b.ry*1.8))*(lie?.8:1);
  hmOwlWing(h,B,[b.rx*.3,-b.ry*(s.fluff?(s.wet?.84:.9):.8)],lie?-6:12,z*.92,1)};
BODY2['Little Owl Wings']=function(h,s,L,B){wmNearWing(h,s,()=>{const b=s.body,lie=/^(sleep|down|crouch|playdead)$/.test(L.pose),z=Math.max(30,Math.min(48,b.ry*1.8))*(lie?.8:1);
  hmOwlWing(h,B,[b.rx*.12,-b.ry*(s.fluff?.72:.6)],lie?-14:-4,z,0)})};
TOP2['Little Owl Wings']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,.06,-4),z=Math.max(hx,hy)*.36,band=[[-hx*.72,6],[-hx*.3,-1],[hx*.3,-1],[hx*.72,6]].map(P);
  h.line(band,4.6,INK,.4);h.line(band,2.6,HM_BRL,.3);
  [[-hx*.45,-18],[hx*.4,18]].forEach(([x,an])=>{const M=q=>{const r2=rot(q,an);return P([x+r2[0],r2[1]-1])};
   h.shape([[-z*.4,0],[-z*.35,-z*.6],[-z*.1,-z*1.1],[z*.08,-z*.7],[z*.3,-z*.95],[z*.42,-z*.4],[z*.4,0]].map(M),HM_BR,{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.3});
   h.line([[0,-z*.05],[-z*.05,-z*.6]].map(M),1.4,HM_BRL,.2)})};

/* 9. Wizard Robe & Star Hat: a navy robe with yellow stars and a moon, gold hem; a tall navy cone hat with a star on the tip */
BODY2['Wizard Robe & Star Hat']=function(h,s,L,B,p){const b=s.body;hmSuit(h,s,B,p,HM_NV);
  h.line(p.slice(-7).map(B).map(hmCl),3.4,HM_YE,.4);h.line(p.slice(0,5).map(B).map(hmCl),3.4,HM_YE,.4);
  [[-.5,-.25,4.2],[.1,-.45,3.6],[.45,.2,3.4],[-.1,.35,3]].forEach(([x,y,z])=>star5(h,B(hmIn(s,x,y)),Math.max(2.6,z*b.ry/30),HM_YE,1.5));
  const m=B(hmIn(s,-.3,.45)),r=Math.max(4,b.ry*.2),cr2=[];for(let a=-120;a<=120;a+=20)cr2.push([m[0]+Math.cos(a*D2R)*r,m[1]+Math.sin(a*D2R)*r]);for(let a=100;a>=-100;a-=20)cr2.push([m[0]+r*.35+Math.cos(a*D2R)*r*.75,m[1]+Math.sin(a*D2R)*r*.8]);
  h.shape(cr2.map(hmCl),'#FFF3B0',{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.2})};
TOP2['Wizard Robe & Star Hat']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.02,8),W2=hx*.44,H=hy*1.55;
  h.shape([[-W2,0],[-W2*.4,-H*.55],[0,-H],[W2*.4,-H*.55],[W2,0]].map(P),HM_NV,{w:3.6,step:8});
  h.part(true);h.crayon(W2*.6,H*.3,q=>P([q[0],q[1]-H*.35]),HM_NV,4);h.part(false);
  h.shape(circ(0,1,W2*1.6,4.6,14).map(P),HM_NVD,{w:3.4,step:8});
  [[-.3,-.25,3],[.25,-.42,2.6]].forEach(q=>star5(h,P([W2*q[0],H*q[1]]),Math.max(2.4,q[2]*hx/28),HM_YE,1.4));
  star5(h,P([0,-H-2]),Math.max(4.2,hx*.2),HM_YE,1.8)};

/* 10. Lion Mane (neck slot): a big golden mane round the face (behind the head, so the face shows), a tuft under the chin */
RUFF2['Lion Mane']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,cx=-hx*.1,cy=hy*.12,rx=hx*1.42,ry=hy*1.4;
  h.shape(scallop(cx,cy,rx,ry,13,.18).map(HT).map(hmCl),'#E8A33A',{step:30,amp:.8,w:3.6});
  h.shape(scallop(cx,cy,rx*.82,ry*.82,11,.14).map(HT).map(hmCl),'#F6C25E',{noline:1,ox:0,oy:0,sc:1});
  [200,232,262,128,150,96,70,40].forEach(a=>{const t=a*D2R,x=cx+Math.cos(t)*rx*.9,y=cy+Math.sin(t)*ry*.9,u=[Math.cos(t),Math.sin(t)];
   h.line([[x-u[1]*3-u[0]*5,y+u[0]*3-u[1]*5],[x,y],[x+u[1]*3-u[0]*5,y-u[0]*3-u[1]*5]].map(HT).map(hmCl),2,'#B8751E',.3)})};
NECK2['Lion Mane']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,c=[-hx*.05,hy*.98],z=Math.max(5,hx*.24);
  const pts=[[c[0]-z,c[1]-z*.3],[c[0]-z*.7,c[1]+z*.5],[c[0]-z*.3,c[1]+z*.2],[c[0],c[1]+z*.75],[c[0]+z*.35,c[1]+z*.2],[c[0]+z*.75,c[1]+z*.5],[c[0]+z,c[1]-z*.3]];
  h.shape(pts.map(HT).map(hmCl),'#E8A33A',{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.3})};
/* ---------- Winter Market 2026 costumes (art/winter-market part 2, docs/design/winter-market.md): sold at the Winter Market every December ----------
   The Halloween Market pattern: body slot costumes with their own head piece in TOP2 (the hat comes off while one is worn), the Jingle Bell Collar in the
   neck slot (NECK2). Each one hands the dog back its random stream (HM_OWN below), so the dog under it is the plain dog line for line. Nothing covers the
   eyes or the nose (the hoods use hmHood's open face; the snowman's carrot sits on its hat); every fill has its own ink line or sits inside one.
   Body only, so a hat can go on top: the Gingerbread Pup Suit, the Puffer Jacket and the Snowflake Wings. */
const WM_RD='#E2403A',WM_RDD='#A82A2A',WM_SN='#FFFDF8',WM_SND='#C9D2DE',WM_GR='#4FA548',WM_GRD='#2F7A35',WM_GRL='#A8DC8E',WM_GD='#F2C14E',WM_GDD='#B8862A',
  WM_GB='#B8733C',WM_GBD='#86502A',WM_BK='#2E2832',WM_BKL='#5A5262',WM_PU='#3DB5C6',WM_PUD='#1F8494',WM_PUL='#A6E3EA',WM_IC='#CFE8F7',WM_ICD='#7FB3E0',WM_OR='#F28A2E',WM_NC='#D23A48',WM_NV='#2F3F86';
// a fluffy band (Father Christmas trim) along the canvas polyline Q, w wide: lumpy edges, rounded ends, its own ink line
function wmFluff(h,Q,w,col){const D=dense(Q,false,Math.max(3,w*.55)),n=D.length,lf=[],rt=[];if(n<2)return;
  for(let i=0;i<n;i++){const a=D[Math.max(0,i-1)],c=D[Math.min(n-1,i+1)],dx=c[0]-a[0],dy=c[1]-a[1],m=Math.hypot(dx,dy)||1,v=[-dy/m,dx/m],k=w*.5*(i%2?1.2:.92),k2=w*.5*(i%2?.92:1.16);
   lf.push([D[i][0]+v[0]*k,D[i][1]+v[1]*k]);rt.unshift([D[i][0]-v[0]*k2,D[i][1]-v[1]*k2])}
  const u=(i,j)=>{const dx=D[j][0]-D[i][0],dy=D[j][1]-D[i][1],m=Math.hypot(dx,dy)||1;return[dx/m,dy/m]},u0=u(1,0),u1=u(n-2,n-1);
  h.shape([[D[0][0]+u0[0]*w*.55,D[0][1]+u0[1]*w*.55]].concat(lf,[[D[n-1][0]+u1[0]*w*.55,D[n-1][1]+u1[1]*w*.55]],rt).map(hmCl),col||WM_SN,{w:2.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.5,famp:.3})}
// a belt round the middle of the suit just drawn (kept inside its line), with a square buckle
function wmBelt(h,s,B,x,col,buck){const b=s.body,f=s.fluff?1.12:1.08,bw=b.rx*.065,yy=xx=>b.ry*(f+.06)*Math.sqrt(Math.max(0,1-Math.pow(xx/(b.rx*f),2)));
  h.part(true);h.shape([[x-bw,-yy(x-bw)],[x+bw,-yy(x+bw)],[x+bw,yy(x+bw)],[x-bw,yy(x-bw)]].map(B).map(hmCl),col,{noline:1,ox:0,oy:0,step:7,famp:.6});h.part(false);
  const k=hmCl(B([x,b.ry*.2])),z=Math.max(3.6,Math.min(6,b.ry*.22));h.shape([[k[0]-z,k[1]-z*1.1],[k[0]+z,k[1]-z*1.1],[k[0]+z,k[1]+z*1.1],[k[0]-z,k[1]+z*1.1]].map(hmCl),buck,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
  h.line([[k[0]-z*.35,k[1]-z*.5],[k[0]-z*.35,k[1]+z*.5]].map(hmCl),1.3,INK,.1)}
// a little gold bell at c (canvas px), radius z: round, a slot, a clapper
function wmBell(h,c,z,far){h.shape(circ(c[0],c[1],z,z*.94,9).map(hmCl),far?mix(WM_GD,PEN,.25):WM_GD,{w:2,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.2});
  h.line([[c[0]-z*.62,c[1]+z*.2],[c[0]+z*.62,c[1]+z*.2]],1.2,INK,.1);h.dot(c[0],c[1]+z*.56,z*.26,z*.26,INK);h.line([[c[0]-z*.4,c[1]-z*.45],[c[0]-z*.1,c[1]-z*.65]],1.1,'#FFF3B0',.1)}
// a wavy icing line along the body-local polyline Q (the Gingerbread Pup Suit)
function wmIcing(h,B,Q,k){const D=dense(Q,false,4),o=[];D.forEach((q,i)=>{const a=D[Math.max(0,i-1)],c=D[Math.min(D.length-1,i+1)],dx=c[0]-a[0],dy=c[1]-a[1],m=Math.hypot(dx,dy)||1,sg=i%2?k:-k;o.push([q[0]-dy/m*sg,q[1]+dx/m*sg])});h.line(o.map(B).map(hmCl),2.4,W,.3)}
// a paper snowflake (6 arms, cut with blunt scissors) at c, radius z, a white crayon snowflake drawn on it
function wmPaperFlake(h,c,z,an,col,far){const R=[1,.8,.64,.8],p=[];for(let i=0;i<24;i++){const a=(an+i*15)*D2R,r=z*R[i%4]*(1+.05*Math.sin(i*2.1));p.push(hmCl([c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r]))}
  h.shape(p,far?mix(col,WM_ICD,.45):col,{w:far?2.4:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.3});
  if(!far){wnFlake(h,hmCl(c),z*.56,W,1.8,0);h.dot(c[0],Math.min(c[1],GY-2),Math.max(1.6,z*.1),Math.max(1.6,z*.1),WM_ICD)}}

/* 1. Father Christmas Suit: a red coat, a black belt with a gold buckle, fluffy white trim at the hem; a floppy red hat with a white brim and a pompom */
BODY2['Father Christmas Suit']=function(h,s,L,B,p){const b=s.body;hmSuit(h,s,B,p,WM_RD);wmBelt(h,s,B,b.rx*.1,WM_BK,WM_GD);
  const a=p[p.length-1],c=p[0];wmFluff(h,[[a[0]+2,a[1]*.88],[(a[0]+c[0])/2+3,0],[c[0]+2,c[1]*.88]].map(B),Math.max(7,Math.min(12,b.ry*.42)))};
TOP2['Father Christmas Suit']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.04,-6),W2=hx*.54,H=hy*.95;
  const cone=[[-W2,0],[-W2*.72,-H*.48],[-W2*1.02,-H*.5],[-W2*1.38,-H*.46],[-W2*1.46,-H*.64],[-W2*.92,-H*.94],[-W2*.1,-H*1.08],[W2*.5,-H*.78],[W2*.9,-H*.32],[W2,0]];
  h.shape(cone.map(P),WM_RD,{w:3.6,step:8});h.part(true);h.crayon(W2*.6,H*.3,q=>P([q[0],q[1]-H*.45]),WM_RD,4);h.part(false);
  h.line([[-W2*.4,-H*.86],[W2*.3,-H*.82]].map(P),1.6,WM_RDD,.3);
  const t=P([-W2*1.5,-H*.56]),z=Math.max(4.4,Math.min(7.5,hx*.21));h.shape(scallop(t[0],t[1],z,z,7,.2).map(hmCl),WM_SN,{w:2.6,step:30,ox:0,oy:0,sc:1});
  wmFluff(h,[[-W2*1.06,-1],[0,-2.5],[W2*1.06,-1]].map(P),Math.max(7,Math.min(11,hy*.32)))};

/* 2. Little Elf Outfit: a green tunic with a pointy hem, a brown belt, a red pointy collar; a pointy green hat that bends back, a red band and a bell on the tip */
BODY2['Little Elf Outfit']=function(h,s,L,B,p){const b=s.body,a=p[p.length-1],c=p[0],zz=[];
  for(let i=1;i<6;i++){const t=i/6;zz.push([a[0]+(c[0]-a[0])*t-(i%2?b.rx*.14:0),a[1]+(c[1]-a[1])*t])}
  hmSuit(h,s,B,p.concat(zz),WM_GR);h.line([a].concat(zz,[c]).map(q=>[q[0]+4,q[1]*.94]).map(B).map(hmCl),2,WM_GRL,.3);wmBelt(h,s,B,b.rx*.12,'#7A4E2C',WM_GD)};
TOP2['Little Elf Outfit']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.02,-4),W2=hx*.46,H=hy*1.2;
  // the pointy collar first, over whatever neck item is on (it peeks out under the points)
  const a=neckAnchor(s,HT),d=[a.r[0]-a.l[0],a.r[1]-a.l[1]],m=Math.hypot(d[0],d[1])||1,u=[d[0]/m,d[1]/m],v=[-u[1],u[0]],th=Math.max(8,Math.min(13,hy*.42)),cl=q=>[q[0],Math.min(q[1],GY+3)];
  const top=[],bot=[];for(let i=0;i<=8;i++){const t=-.1+i/8*1.18,c=hw2Sag(a,t,6);top.push([c[0]-v[0]*th*.2,c[1]-v[1]*th*.2]);const k=th*(i%2?.35:1.15);bot.unshift([c[0]+v[0]*k,c[1]+v[1]*k])}
  h.shape(top.concat(bot).map(cl),WM_RD,{w:2.8,step:30,amp:.5,ox:0,oy:0,sc:1,closed:1,famp:.3});h.line(top.slice(1,-1).map(cl),1.8,'#FF9A90',.3);
  const hat=[[-W2,0],[-W2*.55,-H*.5],[-W2*.5,-H*.84],[-W2*.8,-H*1.06],[-W2*1.3,-H*1.04],[-W2*.92,-H*1.16],[-W2*.12,-H*.9],[W2*.45,-H*.44],[W2,0]];
  h.shape(hat.map(P),WM_GR,{w:3.6,step:8});h.part(true);h.crayon(W2*.6,H*.25,q=>P([q[0],q[1]-H*.35]),WM_GR,4);h.part(false);
  h.line([[-W2*.9,-4],[W2*.9,-4]].map(P),4.6,WM_RD,.4);h.line([[-W2*.5,-H*.5],[-W2*.62,-H*.8]].map(P),1.4,WM_GRL,.3);
  const bz=Math.max(4,Math.min(6.4,hx*.19)),t=P([-W2*1.3-bz*.5,-H*1.04+bz*.7]);wmBell(h,t,bz)};

/* 3. Gingerbread Pup Suit (a look, not food): a brown suit, white icing squiggles at the hems and on the back, two gumdrop buttons, a little icing heart */
BODY2['Gingerbread Pup Suit']=function(h,s,L,B,p){const b=s.body,a=p[p.length-1],c=p[0];hmSuit(h,s,B,p,WM_GB);
  wmIcing(h,B,[[a[0]+5,a[1]*.8],[(a[0]+c[0])/2+6,0],[c[0]+5,c[1]*.8]],1.8);
  wmIcing(h,B,p.slice(-7,-1).map(q=>[q[0]*.86,q[1]*.8]),1.6);wmIcing(h,B,p.slice(1,6).map(q=>[q[0]*.92,q[1]*.8]),1.6);
  [[.42,-.12,'#E8505B'],[.46,.34,'#6CC25A']].forEach(([x,y,col])=>{const q=hmCl(B(hmIn(s,x,y))),z=Math.max(3.4,Math.min(5.6,b.ry*.2));h.shape(circ(q[0],q[1],z,z*.9,8).map(hmCl),col,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});h.dot(q[0]-z*.3,q[1]-z*.3,z*.22,z*.2,W)});
  const hc=hmCl(B(hmIn(s,-.02,-.2)));h.line([[hc[0]-4,hc[1]-1],[hc[0]-2,hc[1]-4],[hc[0],hc[1]-1.5],[hc[0]+2,hc[1]-4],[hc[0]+4,hc[1]-1],[hc[0],hc[1]+4],[hc[0]-4,hc[1]-1]].map(hmCl),1.8,W,.2)};

/* 4. Snowman Suit: a white suit with three coal buttons and a few snowflakes; a little black top hat with a red band and the carrot tucked in the band
   (the carrot sits on the hat, never on the dog's nose) */
BODY2['Snowman Suit']=function(h,s,L,B,p){const b=s.body;hmSuit(h,s,B,p,WM_SN);
  h.line(p.slice(-7,-1).map(q=>[q[0]*.86,q[1]*.82]).map(B).map(hmCl),2.4,WM_SND,.4);
  [[.62,-.42],[.7,0],[.62,.42]].forEach(([x,y],i)=>{const q=hmCl(B(hmIn(s,x,y))),z=Math.max(2.6,Math.min(4.4,b.ry*.16));h.shape(circ(q[0],q[1],z,z*.92,7,.12).map(hmCl),'#3A3236',{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2})});
  [[-.45,-.35],[.1,.3],[-.2,.45]].forEach(([x,y])=>wnFlake(h,hmCl(B(hmIn(s,x,y))),Math.max(3,Math.min(5,b.ry*.2)),WM_ICD,1.4,0))};
TOP2['Snowman Suit']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.04,-6),W2=hx*.4,H=hy*.88;
  h.shape([[-W2,0],[-W2*.94,-H],[W2*.94,-H],[W2,0]].map(P),WM_BK,{w:3.4,step:8});h.line([[-W2*.6,-H*.85],[-W2*.62,-H*.4]].map(P),1.6,WM_BKL,.3);
  h.line([[-W2*.98,-H*.2],[W2*.98,-H*.2]].map(P),4,WM_RD,.3);
  h.shape(circ(0,1,W2*1.75,4.2,14).map(P),WM_BK,{w:3.2,step:8});
  // the carrot, tucked in the band and pointing up and back (away from the face), a green sprig at its root
  const r=[-W2*.45,-H*.24],z=Math.max(12,Math.min(20,hy*.72)),M=q=>{const r2=rot(q,-152);return P([r[0]+r2[0],r[1]+r2[1]])};
  h.shape([[0,-z*.2],[z*.55,-z*.1],[z,0],[z*.55,z*.1],[0,z*.2]].map(M),WM_OR,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.2});
  [.35,.6].forEach(t=>h.line([[z*t,-z*.12*(1-t)],[z*t+1.6,z*.08*(1-t)]].map(M),1.2,'#B5561C',.1));
  [[-z*.22,-z*.2],[-z*.26,z*.06]].forEach(q=>h.line([[0,0],q].map(M),1.8,WM_GRD,.2))};

/* 5. Polar Bear Hood: a fluffy white suit and a white hood with two round ears (the face open, the dog's own ears tucked in) */
BODY2['Polar Bear Hood']=function(h,s,L,B,p){const b=s.body,a=p[p.length-1],c=p[0],zz=[];for(let i=1;i<5;i++){const t=i/5;zz.push([a[0]+(c[0]-a[0])*t-(i%2?b.rx*.06:b.rx*.02),a[1]+(c[1]-a[1])*t])}
  hmSuit(h,s,B,p.concat(zz),'#FBFAF4');
  [[-.35,-.5],[.15,-.62],[.5,-.3],[-.1,.1],[.3,.42],[-.4,.45]].forEach(([x,y])=>{const q=B(hmIn(s,x,y));h.line([[q[0]-3,q[1]-1],[q[0]-1,q[1]+1.5],[q[0]+1,q[1]-1],[q[0]+3,q[1]+1.5]].map(hmCl),1.5,WM_SND,.2)})};
TOP2['Polar Bear Hood']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,{o,n,ox,oy}=hmHood(s,L);
  h.shape(o.concat(n).map(HT).map(hmCl),'#FBFAF4',{w:3.8,step:7,amp:.9});h.crayon(hx*.5,hy*.3,q=>HT([q[0]-hx*.45,q[1]-hy*.5]),'#FBFAF4',4);
  h.line(n.slice(1,-1).map(q=>[ox+(q[0]-ox)*1.08,oy+(q[1]-oy)*1.08]).map(HT).map(hmCl),2,WM_SND,.5);
  const z=Math.max(hx,hy)*.27;[-138,-76].forEach(an=>{const t=an*D2R,c=HT([Math.cos(t)*hx*1.08,Math.sin(t)*hy*1.1]);
   h.shape(circ(c[0],c[1],z,z,10).map(hmCl),'#FBFAF4',{w:3,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.25});const dr=Math.min(1,Math.max(.4,(GY-1-c[1]+z)/(z*2)));h.dot(c[0],Math.min(c[1]+z*.08,GY-3-z*.46*dr),z*.5*dr,z*.46*dr,'#E9D2CC')});// the inner ear stays inside an ear the ground flattens (akita roll-over)
  [[-.7,-.45],[-.35,-.85]].forEach(q=>{const c=HT([hx*q[0],hy*q[1]]);h.line([[c[0]-3,c[1]],[c[0]-1,c[1]+2],[c[0]+1,c[1]],[c[0]+3,c[1]+2]].map(hmCl),1.4,WM_SND,.2)})};

/* 6. Penguin Suit: a black suit with a white chest and tummy along the underside, two black flippers with white edges, two orange webbed feet at the hem;
   a black hood whose own penguin face sits on the crown: two big googly eyes and an orange beak sticking out over the brow like a cap's peak
   (all of it above the dog's eyes, so the dog's face stays open) */
function wmFlipper(h,B,root,ang,z,far){const pts=[[0,-z*.18],[z*.5,-z*.24],[z*.96,-z*.1],[z*1.08,z*.04],[z*.5,z*.22],[0,z*.18]].map(q=>{const r2=rot(q,ang);return hmCl(B([root[0]+r2[0],root[1]+r2[1]]))});
  h.shape(pts,far?'#24202A':'#4A4258',{w:2.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.25});if(!far)h.line([pts[0],pts[1],pts[2]].map(q=>[q[0]+(pts[4][0]-q[0])*.18,q[1]+(pts[4][1]-q[1])*.18]),2,W,.2)}
// an orange webbed foot (three toes) at the body-local point c, toes pointing forward
function wmPFoot(h,c,z,far){const pts=[[-z*.45,-z*.3],[z*.3,-z*.34],[z*.95,-z*.5],[z*.78,-z*.16],[z*1.2,-z*.06],[z*.86,z*.1],[z*1.1,z*.3],[z*.3,z*.3],[-z*.45,z*.24]].map(q=>hmCl([c[0]+q[0],c[1]+q[1]]));
  h.shape(pts,far?'#C96A1E':WM_OR,{w:2.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});if(!far)h.line([pts[1],pts[3]].map(q=>[q[0]-1,q[1]]),1.2,'#B5561C',.1)}
const wmFlipAng=L=>/^(sleep|down|crouch|playdead)$/.test(L.pose)?168:L.pose==='rollover'?-60:L.pose==='jump'?140:118;
BACK2['Penguin Suit']=function(h,s,L,B){const b=s.body;wmFlipper(h,B,[b.rx*.62,b.ry*.1],wmFlipAng(L)-18,Math.max(14,Math.min(24,b.ry*1.05))*.85,1)};
BODY2['Penguin Suit']=function(h,s,L,B,p){const b=s.body,lie=/^(sleep|down|crouch|playdead)$/.test(L.pose);hmSuit(h,s,B,p,WM_BK);
  // the white chest and tummy: a band round the front and the underside of the suit, kept inside the suit's line
  h.part(true);h.shape([[-b.rx*.62,b.ry*1.5],[-b.rx*.56,b.ry*.72],[-b.rx*.1,b.ry*.46],[b.rx*.38,b.ry*.3],[b.rx*.66,b.ry*.02],[b.rx*.8,-b.ry*.4],[b.rx*.9,-b.ry*.9],[b.rx*1.6,-b.ry*.9],[b.rx*1.6,b.ry*1.5]].map(B).map(hmCl),W,{noline:1,ox:0,oy:0,step:9,famp:.6});h.part(false);
  h.line([[-b.rx*.5,b.ry*.76],[-b.rx*.1,b.ry*.5],[b.rx*.38,b.ry*.34],[b.rx*.66,b.ry*.06],[b.rx*.8,-b.ry*.36]].map(B).map(hmCl),1.6,WM_SND,.3);
  h.line([[b.rx*-.25,-b.ry*.55],[b.rx*.3,-b.ry*.72]].map(B).map(hmCl),2,WM_BKL,.3);
  // orange webbed feet over the two front paws, toes forward (on a very long-legged dog they sit a touch up the leg, never far below the suit)
  let by=-1e9;for(let an=0;an<360;an+=15){const q=B([b.rx*Math.cos(an*D2R),b.ry*Math.sin(an*D2R)]);by=Math.max(by,q[1])}const fz=l=>Math.max(7,Math.min(13,l.w*1.5)),lim=l=>by+b.ry*1.6+14-fz(l)*.3-6;
  (L.legs||[]).filter(l=>(l.id==='NF'||l.id==='FF')&&l.foot&&!l.raised&&!l.sitfoot).sort((a,c)=>(a.id==='FF'?0:1)-(c.id==='FF'?0:1)).forEach(l=>wmPFoot(h,[l.foot[0]+2,Math.min(l.foot[1]+1,GY-3,lim(l))],fz(l),l.id==='FF'));
  wmFlipper(h,B,[b.rx*.36,-b.ry*.34],wmFlipAng(L),Math.max(16,Math.min(28,b.ry*1.2)),0)};
TOP2['Penguin Suit']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,{o,n,ox,oy}=hmHood(s,L);
  h.shape(o.concat(n).map(HT).map(hmCl),WM_BK,{w:3.8,step:7,amp:.9});h.crayon(hx*.5,hy*.3,q=>HT([q[0]-hx*.45,q[1]-hy*.5]),WM_BK,4);
  h.line([[-hx*.8,-hy*.45],[-hx*.62,-hy*.8]].map(HT).map(hmCl),1.8,WM_BKL,.3);
  // the hood's own penguin face on the crown: two big googly eyes, the beak sticking out forward over the brow; all of it stays above the dog's eyes
  const f=L.face,er=s.eyes,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],top=Math.min(hy*e0[1]-er[0],hy*e1[1]-er[1])-3,z=Math.max(5,Math.min(9,hx*.27)),fy=Math.min(-hy*.98,top-z*1.25),fx=-hx*.16,P=q=>HT([fx+q[0],fy+q[1]]);
  [-1,1].forEach(sd=>{const c=P([sd*z*1.02,0]);h.shape(circ(c[0],c[1],z,z*1.06,10).map(hmCl),W,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15});h.dot(c[0]+z*.3,c[1]+z*.12,z*.46,z*.5,INK);h.dot(c[0]+z*.12,c[1]-z*.12,z*.14,z*.14,W)});
  h.shape([[z*1.6,-z*.5],[z*2.6,-z*.56],[z*4.3,z*.06],[z*2.6,z*.72],[z*1.6,z*.62]].map(P).map(hmCl),WM_OR,{w:2.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15});
  h.line([[z*1.8,z*.1],[z*3.8,z*.1]].map(P).map(hmCl),1.4,'#B5561C',.1)};

/* 7. Puffer Jacket: a bright quilted puffer (lumpy edge, stitched channels, a shine on each puff), a zip pull and a pink trim; body only, so a hat goes on top */
BODY2['Puffer Jacket']=function(h,s,L,B,p){const b=s.body,f=s.fluff?1.12:1.08,lp=p.map((q,i)=>{const k=i%3===1?1.07:1.02;return[q[0]*k,q[1]*k]});
  h.shape(lp.map(B).map(hmCl),WM_PU,{w:4.6,step:9});h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.25,q[1]]),WM_PU,6);
  const yy=x=>b.ry*(f+.04)*.9*Math.sqrt(Math.max(0,1-Math.pow(x/(b.rx*f),2)));
  [.74,.44,.14,-.14].forEach(xx=>{const x=b.rx*xx;h.line([[x,-yy(x)],[x+b.rx*.04,0],[x,yy(x)]].map(B).map(hmCl),2,WM_PUD,.4)});
  [.6,.29,0].forEach(xx=>{const x=b.rx*xx;h.line([[x-b.rx*.06,-yy(x)*.62],[x+b.rx*.04,-yy(x)*.7]].map(B).map(hmCl),2.4,WM_PUL,.3)});
  h.line(lp.slice(-6).map(B).map(hmCl),5.4,'#F0679A',.6);h.line(lp.slice(0,4).map(B).map(hmCl),5.4,'#F0679A',.6);
  const z=hmCl(B([b.rx*.78,-b.ry*.42]));h.shape([[z[0]-2.2,z[1]],[z[0]+2.2,z[1]],[z[0]+2.6,z[1]+7],[z[0]-2.6,z[1]+7]].map(hmCl),'#FFD84A',{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.15})};

/* 8. Nutcracker Jacket & Hat: a red soldier jacket, a white cross strap, gold buttons, a gold shoulder fringe, a navy hem; a tall black hat with gold trim and a red plume */
BODY2['Nutcracker Jacket & Hat']=function(h,s,L,B,p){const b=s.body;hmSuit(h,s,B,p,WM_NC);
  h.line(p.slice(-7).map(B).map(hmCl),4.4,WM_NV,.4);
  const a0=hmIn(s,.48,-.85),a1=hmIn(s,-.12,.84);h.tube([a0,[(a0[0]+a1[0])/2+2,(a0[1]+a1[1])/2],a1].map(B).map(hmCl),Math.max(3.4,b.ry*.17),W,{ow:3});
  [[.66,-.42],[.72,-.06],[.68,.32]].forEach(([x,y])=>{const q=hmCl(B(hmIn(s,x,y))),z=Math.max(2.6,Math.min(4,b.ry*.15));h.shape(circ(q[0],q[1],z,z,7).map(hmCl),WM_GD,{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.2})});
  const e=hmCl(B(hmIn(s,.42,-.78))),z=Math.max(6,Math.min(10,b.ry*.36));
  h.shape([[e[0]-z,e[1]+z*.2],[e[0]-z*.7,e[1]-z*.4],[e[0]+z*.7,e[1]-z*.4],[e[0]+z,e[1]+z*.2]].map(hmCl),WM_GD,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
  [-.6,-.2,.2,.6].forEach(t=>h.line([[e[0]+z*t,e[1]+z*.25],[e[0]+z*t,e[1]+z*.62]].map(hmCl),1.6,WM_GDD,.15))};
TOP2['Nutcracker Jacket & Hat']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.04,4),W2=hx*.4,H=hy*1.12;
  const pl=P([0,-H-2]),z=Math.max(4.2,Math.min(7,hx*.2));h.shape(scallop(pl[0],pl[1]-z*.4,z*.8,z*1.1,6,.18).map(hmCl),WM_RD,{w:2.4,step:30,ox:0,oy:0,sc:1});
  h.shape([[-W2,0],[-W2*1.1,-H],[W2*1.1,-H],[W2,0]].map(P),WM_BK,{w:3.6,step:8});h.line([[-W2*.6,-H*.9],[-W2*.55,-H*.3]].map(P),1.6,WM_BKL,.3);
  h.line([[-W2*1.02,-3],[W2*1.02,-3]].map(P),4.2,WM_GD,.3);h.line([[-W2*1.06,-H+2.5],[W2*1.06,-H+2.5]].map(P),3,WM_GD,.3);
  star5(h,P([W2*.05,-H*.52]),Math.max(3.4,hx*.15),WM_GD,1.6)};

/* 9. Snowflake Wings: two pale blue paper snowflakes on each side, on a soft strap round the chest; body only, so a hat goes on top */
function wmFlakeWing(h,B,root,ang,z,far){const M=q=>{const r2=rot(q,ang);return B([root[0]+r2[0],root[1]+r2[1]])},c1=M([-z*.14,-z*.62]),c2=M([-z*.72,-z*.28]);
  const tc=far?mix(WM_IC,WM_ICD,.45):WM_IC;h.tube([B(root),c1].map(hmCl),3,tc,{ow:2.6});h.tube([B(root),c2].map(hmCl),3,tc,{ow:2.6});
  wmPaperFlake(h,c2,z*.36,ang+8,WM_IC,far);wmPaperFlake(h,c1,z*.5,ang,WM_IC,far)}
BACK2['Snowflake Wings']=function(h,s,L,B){const w=hwWingSet(s,L);wmFlakeWing(h,B,w.far,w.fang,w.z*.9,1)};
BODY2['Snowflake Wings']=function(h,s,L,B){const b=s.body,w=hwWingSet(s,L);
  const st=[[b.rx*.4,-b.ry*.98],[b.rx*.47,0],[b.rx*.42,b.ry*.95]];h.line(st.map(B).map(hmCl),6,INK,.4);h.line(st.map(B).map(hmCl),3.6,WM_ICD,.4);
  h.line([[b.rx*.4,-b.ry*.9],[w.root[0],w.root[1]+2]].map(B).map(hmCl),5,INK,.4);h.line([[b.rx*.4,-b.ry*.9],[w.root[0],w.root[1]+2]].map(B).map(hmCl),2.8,WM_ICD,.4);
  wmNearWing(h,s,()=>wmFlakeWing(h,B,w.root,w.ang,w.z,0))};

/* 10. Jingle Bell Collar (neck slot): a soft red felt collar with three little gold bells (lying down, the bells rest on the collar) */
NECK2['Jingle Bell Collar']=function(h,s,L,HT){const a=neckAnchor(s,HT),sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*8;return[x,Math.min(y,GY-18)]};
  const pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));h.line(pts,8,INK);h.line(pts,5.6,WM_RD,.4);h.line(pts.slice(1,6).map(q=>[q[0],q[1]-1.2]),1.4,'#FF9A90',.3);
  const lie=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose),R=Math.max(3.4,Math.min(5,s.head.rx*.15));
  [.18,.52,.86].forEach((t,i)=>{const c0=sag(t);if(lie){wmBell(h,[c0[0],Math.min(c0[1]+R*.5,GY-R-1)],R*.85);return}
   const c=[c0[0],Math.min(c0[1]+R+(i===1?4.5:2),GY-R-1)];h.line([[c0[0],c0[1]+1],[c[0],c[1]-R+1]],1.6,INK,.1);wmBell(h,c,R)})};
// v2.18.1 "Tidy costumes": a market costume draws on the dog's random stream and then hands it back where it found it, so the dog's own lines
// (head, face, muzzle, haunch, legs drawn after it) are exactly the plain dog's, byte for byte, and a costume can never push the dog's fills past its lines.
// The costume keeps its own jitter (it starts from the same point of the stream as before).
// Where a market costume changes the dog itself (the topknot stays under the hat, the ears tuck into the Dinosaur Hood), frame() and drawEars move the stream
// on as the plain dog would (hmPlain), so the head drawn after is the plain dog's too.
const HM_OWN=new Set(['Little Witch Hat & Cape','Scarecrow Overalls','Mummy Wraps','Skeleton Suit','Black Cat Ears & Bow','Pirate Hat & Sash','Dinosaur Hood','Little Owl Wings','Wizard Robe & Star Hat','Lion Mane',
  'Father Christmas Suit','Little Elf Outfit','Gingerbread Pup Suit','Snowman Suit','Polar Bear Hood','Penguin Suit','Puffer Jacket','Nutcracker Jacket & Hat','Snowflake Wings','Jingle Bell Collar']);// and the Winter Market 2026 costumes
HM_OWN.forEach(n=>[BACK2,BODY2,TOP2,RUFF2,NECK2].forEach(R=>{const fn=R[n];if(fn)R[n]=function(h,...a){const st=h.r.st();fn(h,...a);h.r.st(st)}}));

// draw(h) on the dog, then leave its random stream where plain(g) would have left it (plain draws on a throwaway kit that shares the stream)
function hmPlain(h,draw,plain){const st=h.r.st(),g=kit(h.r);g.setJ(h.getJ());g.cy=h.cy;if(h.wet)g.wet=1;plain(g);const e=h.r.st();h.r.st(st);draw(h);h.r.st(e)}

/* ---------- v2.24 "Kind shop" wearables (docs/design/kind-shop.md; the owner's approved preview of 3 Nov 2026, world/pawart_shop.js) ----------
   neck 'Golden Name Tag' (the Supporter Pack: a gold bone tag on a blue collar, not the Bond 10 Golden Collar), and the Tokyo Street set:
   body 'Sukajan Jacket', head 'Bucket Hat', neck 'Paw Tote', neck 'Lucky Cat Charm', eyes 'Round Shades' (EYES2, the eyes slot's own table from v2.24),
   feet 'Little Sneakers': a NEW slot, outfit.feet (FEET2). A shoe goes on every foot of every pose but sleep and playdead (the eyes slot's rule), on adults and puppies,
   never on a newborn; each foot's shoe is drawn inside its own leg (its pa-d-leg group), so the body still lies over the far feet.
   Every draw hands the dog back its random stream (the v2.18.1 rule), so a dog without them is byte for byte the plain dog, and with them its own
   lines are; under the Bucket Hat a topknot moves the stream on as if drawn (hmPlain), so the head is the plain dog's head too. */
const KS={jade:'#2F8F6E',jadeL:'#8FD3B4',rib:'#2B2430',ribS:'#F08A24',hat:'#B9A6E8',hatD:'#7E63C7',hatB:'#FFF1D6',canvas:'#F6EBD3',strap:'#C99A5E',shade:'#3B3346',
  sole:'#7FCBB0',pink:'#FF7EB6',red:'#D7263D',blue:'#4F8FD6',gold:'#F2C14E',goldD:'#C9962A'},EYES2={},FEET2={};
OUT.head.push('Bucket Hat');OUT.neck.push('Golden Name Tag','Paw Tote','Lucky Cat Charm');OUT.body.push('Sukajan Jacket');OUT.eyes.push('Round Shades');OUT.feet=['Little Sneakers'];
const KS_HAT=new Set(['Bucket Hat']);
function ksBone(cx,cy,len,th){const L=len/2-th*.42,kr=th*.44,k1=th*.4,t=th*.22,half=[];// a dog bone outline (from world B's boneP), level
  for(let i=0;i<=3;i++)half.push([-L*.5+i*L*.5/3*2,-t]);
  const arc=(ox,oy,a0,a1,n)=>{for(let i=0;i<=n;i++){const q=(a0+(a1-a0)*i/n)*D2R;half.push([ox+Math.cos(q)*kr,oy+Math.sin(q)*kr])}};
  arc(L,-k1,165,415,8);half.push([L+kr*.2,0]);arc(L,k1,-55,195,8);for(let i=3;i>=0;i--)half.push([-L*.5+i*L*.5/3*2,t]);
  const right=half.filter(p=>p[0]>=-0.001),left=right.map(p=>[-p[0],-p[1]]);return right.concat(left).map(p=>[cx+p[0],cy+p[1]])}
function ksSag(s,HT){const a=neckAnchor(s,HT);return t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*8;return[x,Math.min(y,GY-18)]}}
NECK2['Golden Name Tag']=function(h,s,L,HT){// a soft blue leather collar and a big gold bone tag under the chin with an engraved paw
  const sag=ksSag(s,HT),pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));h.line(pts,7.6,INK);h.line(pts,5.2,KS.blue,.4);
  const c0=sag(.56),R=Math.max(6,Math.min(8.5,s.head.rx*.26)),c=[c0[0],Math.min(c0[1]+R+4,GY-R-2)];
  h.line([[c0[0],c0[1]+1],[c[0],c[1]-R*.6]],1.6,INK,.1);
  h.shape(ksBone(c[0],c[1],R*3.1,R*1.35),KS.gold,{w:2.6,step:5,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.25});
  [[-.25,0],[.05,-.28],[.32,-.02],[.05,.22]].forEach(([dx,dy],i)=>h.dot(c[0]+dx*R*1.1,c[1]+dy*R*1.1,i===3?R*.24:R*.13,i===3?R*.2:R*.13,KS.goldD));
  h.line([[c[0]-R*.9,c[1]-R*.3],[c[0]-R*.55,c[1]-R*.45]],1.4,'#FFF6CC',.2)};
BODY2['Sukajan Jacket']=function(h,s,L,B,p){// a jade satin souvenir jacket: black and orange ribbed hem and collar, a pink blossom and a gold star stitched on the side
  const b=s.body,f=s.fluff?1.12:1.08;
  h.shape(p.map(B),KS.jade,{w:4.6});h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.3,q[1]]),KS.jade,6);
  h.line([[b.rx*.05,-b.ry*.6],[b.rx*.35,-b.ry*.74],[b.rx*.62,-b.ry*.62]].map(B),3.2,KS.jadeL,.4);
  const hem=[];for(let a=104;a>=34;a-=7)hem.push([Math.cos(a*D2R)*b.rx*f*.9,Math.sin(a*D2R)*b.ry*f*.84]);h.line(hem.map(B),7.6,KS.rib,.5);h.line(hem.map(B),2.4,KS.ribS,.4);
  const ed=[];for(let a=-64;a<=-6;a+=8)ed.push([Math.cos(a*D2R)*b.rx*f*.88,Math.sin(a*D2R)*b.ry*f*.88]);h.line(ed.map(B),7,KS.rib,.5);h.line(ed.map(B),2.2,KS.ribS,.4);
  const fl=B([b.rx*.12,-b.ry*.08]),R=Math.max(3.4,b.ry*.17);for(let i=0;i<5;i++){const t=-Math.PI/2+i/5*Math.PI*2;h.dot(fl[0]+Math.cos(t)*R,fl[1]+Math.sin(t)*R,R*.72,R*.72,'#FFB3CF')}h.dot(fl[0],fl[1],R*.42,R*.42,'#FFD84A');
  const sc=B([b.rx*.5,b.ry*.05]),Z=Math.max(5,b.ry*.26),sp=[];for(let i=0;i<10;i++){const t=-Math.PI/2+i*Math.PI/5,r=i%2?Z*.45:Z;sp.push([sc[0]+Math.cos(t)*r,sc[1]+Math.sin(t)*r])}
  h.shape(sp,KS.gold,{w:2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2})};
HAT2['Bucket Hat']=function(h,s,L,HT){// a soft lilac bucket hat with crayon checks, a cream band and a drooping brim
  const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,.1,-5),W2=hx*.62,H=hy*.46;
  h.shape([[-W2*1.7,12],[-W2*1.3,-1],[W2*1.3,-1],[W2*1.7,12],[W2*1.15,15],[-W2*1.15,15]].map(P),KS.hat,{w:3.6,step:8});
  h.shape([[-W2,1],[-W2*.94,-H*.7],[-W2*.62,-H],[W2*.62,-H],[W2*.94,-H*.7],[W2,1]].map(P),KS.hat,{w:3.8,step:8});
  for(let i=-2;i<=2;i++)h.line([[i*W2*.34,-2],[i*W2*.3,-H*.92]].map(P),1.8,KS.hatD,.4);
  [[.34,.92],[.68,.8]].forEach(([y,k])=>h.line([[-W2*k,-H*y],[W2*k,-H*y]].map(P),1.8,KS.hatD,.4));
  h.line([[-W2*.98,-3],[W2*.98,-3]].map(P),4.6,KS.hatB,.4);
  h.line([[-W2*1.4,9],[0,11],[W2*1.4,9]].map(P),1.4,KS.hatD,.5)};
NECK2['Paw Tote']=function(h,s,L,HT){// a little canvas tote on a strap round the neck, a blue stripe and a pink paw, resting on the chest
  const a=neckAnchor(s,HT),hx=s.head.rx,pk=s.pup?.78:1,bw=Math.max(14,hx*.78*pk),bh=Math.max(13,hx*.7*pk),cl=q=>[q[0],Math.min(q[1],GY-4)],c=[a.c[0]-hx*.06,Math.min(a.c[1]+bh*.95,GY-4-bh*.5)];// the whole bag stays above the ground (head down, it rests there)
  h.line([a.l,[(a.l[0]+a.r[0])/2,(a.l[1]+a.r[1])/2+5],a.r],2.6,KS.strap);
  // v2.24 art fix: only the strap when the bag would lie on the face: a newborn, a head tipped over (rollover, playdead: the neck no longer under
  // the head), or the bag over an eye (a head held low)
  const hc=HT([0,0]),dv=[a.c[0]-hc[0],a.c[1]-hc[1]],f=s.face,er=s.eyes,box=[c[0]-bw*.6,c[1]-bh*.55,c[0]+bw*.6,c[1]+bh*.55];
  const onEye=[[f.e0||[-.1,-.04],er[0]],[f.e1||[.42,-.1],er[1]]].some(([e,r])=>{const p=HT([hx*e[0],s.head.ry*e[1]]),z=Math.max(r,5)+1;return p[0]+z>box[0]&&p[0]-z<box[2]&&p[1]+z>box[1]&&p[1]-z<box[3]});
  if(s.pup===2||L.pose==='rollover'||L.pose==='playdead'||dv[1]<Math.hypot(dv[0],dv[1])*.6||onEye)return;
  h.line([a.l,[c[0]-bw*.3,c[1]-bh*.48]],2.6,KS.strap);h.line([a.r,[c[0]+bw*.3,c[1]-bh*.48]],2.6,KS.strap);
  h.shape([[c[0]-bw*.5,c[1]-bh*.5],[c[0]+bw*.5,c[1]-bh*.5],[c[0]+bw*.58,c[1]+bh*.5],[c[0]-bw*.58,c[1]+bh*.5]].map(cl),KS.canvas,{w:3,step:7,ox:0,oy:0,sc:1,closed:1,amp:.6,famp:.4});
  h.line([[c[0]-bw*.48,c[1]-bh*.22],[c[0]+bw*.48,c[1]-bh*.22]],2.6,KS.blue,.3);
  const q=[c[0],c[1]+bh*.14];h.dot(q[0],q[1]+1.5,3,2.4,KS.pink);[[-3.2,-2],[-1,-4],[1.4,-4],[3.4,-2]].forEach(([dx,dy])=>h.dot(q[0]+dx,q[1]+dy,1.1,1.2,KS.pink))};
NECK2['Lucky Cat Charm']=function(h,s,L,HT){// a red cord with a tiny white beckoning cat charm (a cat on a dog: the joke), one paw up, a gold bell
  const sag=ksSag(s,HT),pts=[];for(let i=0;i<=8;i++)pts.push(sag(i/8));h.line(pts,5.6,INK);h.line(pts,3.4,KS.red,.4);
  const c0=sag(.56),R=Math.max(8,Math.min(10.5,s.head.rx*.33)),c=[c0[0],Math.min(c0[1]+R+3,GY-R-2)];
  h.shape([[c[0]-R,c[1]-R*.2],[c[0]-R*.95,c[1]-R*1.5],[c[0]-R*.3,c[1]-R*.9],[c[0]+R*.3,c[1]-R*.9],[c[0]+R*.95,c[1]-R*1.5],[c[0]+R,c[1]-R*.2],[c[0]+R*.8,c[1]+R*.8],[c[0]-R*.8,c[1]+R*.8]],W,{w:2.4,step:5,ox:0,oy:0,sc:1,closed:1,amp:.35,famp:.2});
  h.line([[c[0]-R*.5,c[1]-R*.2],[c[0]-R*.2,c[1]-R*.3]],1.4,INK,.1);h.line([[c[0]+R*.2,c[1]-R*.3],[c[0]+R*.5,c[1]-R*.2]],1.4,INK,.1);
  h.dot(c[0]-R*.68,c[1]-R*.95,R*.14,R*.22,'#FF9EB8');h.dot(c[0]+R*.68,c[1]-R*.95,R*.14,R*.22,'#FF9EB8');h.dot(c[0],c[1]+R*.25,R*.24,R*.24,KS.gold);
  h.shape(circ(c[0]+R*1.15,c[1]-R*.75,R*.34,R*.42,7),W,{w:1.8,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15})};
EYES2['Round Shades']=function(h,s,L,HT){// round tinted glasses in a thin gold frame, a white shine on each lens
  const f=s.face,hx=s.head.rx,hy=s.head.ry,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],er=s.eyes;
  const a=HT([hx*e0[0],hy*e0[1]]),b=HT([hx*e1[0],hy*e1[1]]),s0=Math.max(er[0],7)+4,s1=Math.max(er[1],7)+4;
  h.line([[a[0]+s0*.8,a[1]-1],[(a[0]+b[0])/2,Math.min(a[1],b[1])-5],[b[0]-s1*.8,b[1]-1]],2.6,KS.goldD);h.line([[a[0]-s0,a[1]],HT([-hx*.88,-hy*.22])],2.6,KS.goldD);
  [[a,s0],[b,s1]].forEach(([c,z])=>{h.shape(circ(c[0],c[1],z,z,12),KS.shade,{w:3,ox:0,oy:0,sc:1,closed:1,famp:.3,fop:.88,amp:.5});h.line([[c[0]-z*.5,c[1]-z*.1],[c[0]-z*.15,c[1]-z*.5]],2.2,W,.2)})};
// Little Sneakers: white with a mint sole, a pink dot on the side and two pink lace dots. The shoe in its own units (x toward the toe, y down; the sole at y .4):
const KS_SHOE=[[-.95,-1.15],[.45,-1.25],[1.05,-.65],[1.75,-.3],[1.8,.4],[-1.05,.4]],KS_SHF=mix(W,PEN,.2),KS_PKF=mix(KS.pink,PEN,.28);
// where the shoe sits on leg l: {x, y} its origin (the foot), kx, ky its size, a its turn. haunch: the sitting near hind foot (drawHaunch's oval)
function ksFoot(s,L,l,haunch){const b=s.body,far=!l.near,w=Math.max(5,l.w);
  const oval=(cx,cy,rx,ry,k)=>{const kx=(rx*2+3)/2.85,ky=Math.max(6,w*(k||.95));return{x:cx-rx-1.5+1.05*kx,y:cy+ry+1.6-.4*ky,kx,ky,a:0,far}};
  if(haunch){const c=T(L.bT)([-b.rx*.45,b.ry*.25]);if(L.gfold)return{x:c[0]+b.ry*2.1+1,y:GY-4+w*.15,kx:w*.95,ky:w*.85,a:0,far};return oval(c[0]+b.ry*.9,GY-4,b.ry*.6+3,4.5)}
  if(l.sitfoot){const hp=T(L.bT)([-b.rx*.45,b.ry*.25]);if(L.gfold)return{x:hp[0]+b.ry*1.9+9,y:GY-3.5+w*.15,kx:w*.9,ky:w*.8,a:0,far};return oval(hp[0]+b.ry*.9+9,GY-6,b.ry*.5+3,4,.85)}
  if(!l.foot)return null;const f=l.foot;
  if(l.raised){const m=l.mid||l.hip,dx=f[0]-m[0],dy=f[1]-m[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,k=s.pup?.8:1;
    // a leg held up: a leg pointing up or down wears the shoe on its end (the sole away from the knee); one held out level, the toe along it
    let a;if(Math.abs(uy)>=Math.abs(ux))a=Math.atan2(uy,ux)-Math.PI/2;else a=ux>0?Math.atan2(uy,ux):Math.atan2(uy,ux)+Math.PI;
    const o=Math.abs(uy)>=Math.abs(ux)?[0,w*.1]:[-w*.45,-w*.15],c=Math.cos(a),sn=Math.sin(a);return{x:f[0]+o[0]*c-o[1]*sn,y:f[1]+o[0]*sn+o[1]*c,kx:w*k,ky:w*k,a,far}}
  if(s.pup)return{x:f[0]+1.5-.3*w*.88,y:f[1]+w*.34+1.6-.4*w*.88,kx:w*.88,ky:w*.88,a:0,far};// over the puppy's round paw (drawLegs)
  return{x:f[0],y:Math.min(f[1],GY)+w*.15,kx:w,ky:w,a:0,far}}
function ksShoe(h,F){const c=Math.cos(F.a),sn=Math.sin(F.a),R=q=>{const x=q[0]*F.kx,y=q[1]*F.ky;return[F.x+x*c-y*sn,F.y+x*sn+y*c]};
  h.shape(KS_SHOE.map(R),F.far?KS_SHF:W,{w:2.8,step:5,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.25});
  h.line([[-1,.28],[1.75,.28]].map(R),3,KS.sole,.3);
  const pk=F.far?KS_PKF:KS.pink,p=R([-.2,-.35]);h.dot(p[0],p[1],F.kx*.32,F.ky*.3,pk);[[.35,-1],[.7,-.75]].forEach(q=>{const d=R(q);h.dot(d[0],d[1],F.kx*.14,F.kx*.14,pk)})}
FEET2['Little Sneakers']=function(h,s,L,l,haunch){const F=ksFoot(s,L,l,haunch);if(F)ksShoe(h,F)};
// the v2.18.1 rule: each draw hands the dog back its random stream
[HAT2,NECK2,BODY2,EYES2,FEET2].forEach(R=>['Bucket Hat','Golden Name Tag','Paw Tote','Lucky Cat Charm','Sukajan Jacket','Round Shades','Little Sneakers'].forEach(n=>{const fn=R[n];
  if(fn)R[n]=function(h,...a){const st=h.r.st();fn(h,...a);h.r.st(st)}}));
/* ---------- Promo-code looks (docs/design/promo-items.md): never sold or earned, a promotion code only. New names only: old renders never reach them ----------
   neck 'Follower Star Bandana': a sky-blue bandana under the chin (the Tokyo bandanas' crude triangle and knot), a darker blue hem band,
   two crayon stars (yellow, each in its own ink) and a tiny white paw print below them. Hands the dog back its random stream (the v2.18.1 rule). */
const PRM={sky:'#4FA8E6',skyD:'#2F78BE',star:'#FFD84A',paw:'#FFFBF2'};
function prmStar(c,R,a){const p=[];for(let i=0;i<10;i++){const t=-Math.PI/2+a+i*Math.PI/5,r=i%2?R*.46:R;p.push([c[0]+Math.cos(t)*r,c[1]+Math.sin(t)*r])}return p}
NECK2['Follower Star Bandana']=function(h,s,L,HT){
  tkBand(h,s,L,HT,PRM.sky,(Q,z)=>{
   h.shape([Q(0,0),Q(1,0),Q(1,.16),Q(0,.16)],PRM.skyD,{noline:1,ox:0,oy:0,sc:1,famp:.3});
   [[.29,.29,1.12,.2],[.71,.27,1,-.25]].forEach(([u,v,k,a])=>h.shape(prmStar(Q(u,v),Math.max(3.4,z*k),a),PRM.star,{w:1.7,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15}));
   const p=Q(.5,.6),q=Math.max(1.1,z*.27);h.dot(p[0],p[1]+q*.9,q*1.45,q*1.15,PRM.paw);[[-1.55,-.6],[-.55,-1.45],[.55,-1.45],[1.55,-.6]].forEach(([dx,dy])=>h.dot(p[0]+dx*q,p[1]+dy*q,q*.5,q*.6,PRM.paw))})};
OUT.neck.push('Follower Star Bandana');
{const fn=NECK2['Follower Star Bandana'];NECK2['Follower Star Bandana']=function(h,...a){const st=h.r.st();fn(h,...a);h.r.st(st)}}
/* ---------- v2.30 "Better together" (V230.md 3): the friend invite gift, only from a friend's invite link ----------
   neck 'Friendship Bandana': a lavender bandana (the Tokyo bandanas' crude triangle and knot), a darker violet hem band with a cream dashed
   stitch, and two little hearts side by side, one pink and one yellow, touching like two friends holding paws, each in its own ink. */
const FSB={or:'#A98BE3',orD:'#7458BE',pink:'#F47C9C',yel:'#FFD84A',crm:'#FFF6E4'};
function fsbHeart(c,R){const p=[];for(let i=0;i<22;i++){const t=i/22*Math.PI*2;p.push([c[0]+16*Math.pow(Math.sin(t),3)*R/17,c[1]-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*R/17-R*.1])}return p}
NECK2['Friendship Bandana']=function(h,s,L,HT){
  tkBand(h,s,L,HT,FSB.or,(Q,z)=>{
   h.shape([Q(0,0),Q(1,0),Q(1,.16),Q(0,.16)],FSB.orD,{noline:1,ox:0,oy:0,sc:1,famp:.3});
   h.line([Q(.1,.12),Q(.9,.12)],Math.max(.9,z*.16),FSB.crm,.2);// art review 2: the stitch low on the hem band, clear of the knot's line
   const R=Math.max(2.5,z*.72);// art review 1: smaller hearts, further apart, so the pink and the yellow sit side by side (not one blob)
   [[.34,.33,FSB.pink],[.66,.33,FSB.yel]].forEach(([u,v,c])=>h.shape(fsbHeart(Q(u,v),R),c,{w:1.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15}))})};
OUT.neck.push('Friendship Bandana');
{const fn=NECK2['Friendship Bandana'];NECK2['Friendship Bandana']=function(h,...a){const st=h.r.st();fn(h,...a);h.r.st(st)}}
/* ---------- v2.34 "Nice City" (V234.md 2, 7; docs/design/nice-city.md): a neon beach city at sunset, our own crayon, no lettering or logo ----------
   The Kind shop pack "Nice City Sunset": body 'Flamingo Shirt', body 'Neon Windbreaker', head 'Neon Sun Visor', eyes 'Sunset Shades' (EYES2),
   neck 'Paper Flower Lei', feet 'Little Pool Slides' (FEET2, the Little Sneakers' feet: none asleep or playing dead, none on a newborn).
   The stall, for coins: body 'Flamingo Suit' (its hood and little flamingo head in TOP2, in HM_OWN: the hat comes off, the dog's ears tuck in),
   head 'Palm Tree Hat', head 'Neon Sweatband', body 'Beach Towel Poncho', neck 'Sunset Bandana'.
   Every sunset band and lens stripe is its own outlined shape; colour blocks sit inside their garment's line (h.part) with an ink seam between them.
   Nothing covers the eyes or the nose but the shades. Every draw hands the dog back its random stream (the v2.18.1 rule), so a dog without them is
   byte for byte the plain dog. The visor and the sweatband have no crown, so a topknot still shows (NC_OPEN); under the Palm Tree Hat it stays
   under the hat and the stream moves on as if drawn (KS_HAT). */
const NC={pink:'#FF5FA2',pinkD:'#D63F80',pinkL:'#FFB3D1',teal:'#2EC4B6',tealD:'#16857C',tealL:'#9BE7DE',purple:'#8A5CC8',purpleD:'#5B3A92',
  orange:'#FF9A3C',orangeD:'#D9701E',yellow:'#FFD84A',coral:'#FF6B5A',fl:'#FF8DB5',flD:'#DD5F92',flL:'#FFC4DA',straw:'#F4D27A',strawD:'#C9A04E',
  leaf:'#3FA45A',leafD:'#22703A',trunk:'#9A6A44',beak:'#FFF1D6',tip:'#2E2832'};
const NC_OPEN=new Set(['Neon Sun Visor','Neon Sweatband']);KS_HAT.add('Palm Tree Hat');
OUT.head.push('Neon Sun Visor','Palm Tree Hat','Neon Sweatband');OUT.eyes.push('Sunset Shades');OUT.neck.push('Paper Flower Lei','Sunset Bandana');
OUT.body.push('Flamingo Shirt','Neon Windbreaker','Flamingo Suit','Beach Towel Poncho');OUT.feet.push('Little Pool Slides');
// a pointed leaf (or frond) from a to b, w wide, bowed by bow (px, to the left of a->b), as a closed outline
function ncLeaf(a,b,w,bow){const dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m,P=[];
  for(let i=0;i<=6;i++){const t=i/6,bw=Math.sin(Math.PI*t)*bow,ww=Math.sin(Math.PI*t)*w*.5;P.push([a[0]+dx*t+nx*(bw+ww),a[1]+dy*t+ny*(bw+ww)])}
  for(let i=5;i>=1;i--){const t=i/6,bw=Math.sin(Math.PI*t)*bow,ww=Math.sin(Math.PI*t)*w*.5;P.push([a[0]+dx*t+nx*(bw-ww),a[1]+dy*t+ny*(bw-ww)])}return P}
// a little crayon palm: trunk from base up to top, n fronds, each its own outline; col fills both (a sunset silhouette when col is purple)
function ncPalm(h,base,top,z,col,trunk,cl){cl=cl||hmCl;const mid=[(base[0]+top[0])/2+z*.18,(base[1]+top[1])/2];h.tube([base,mid,top].map(cl),Math.max(1.6,z*.34),trunk||col,{ow:2.2});
  [[-150,1],[-105,.9],[-60,1],[-15,.85],[-200,.8]].forEach(([an,k])=>{const t=an*D2R,e=[top[0]+Math.cos(t)*z*1.25*k,top[1]+Math.sin(t)*z*.95*k+z*.35];
   h.shape(ncLeaf(top,e,Math.max(2.2,z*.5),z*.22*(an<-90?-1:1)).map(cl),col,{w:1.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15})})}
// a tiny crude flamingo at c (canvas px), size z: an outlined pink body, an ink-edged S neck, a round head, a dark beak tip, one ink leg
function ncFlamingo(h,c,z,cl){cl=cl||hmCl;const nk=[[c[0]+z*.7,c[1]-z*.2],[c[0]+z*1.05,c[1]-z*1.1],[c[0]+z*.6,c[1]-z*1.75],[c[0]+z*.95,c[1]-z*2.1]].map(cl);
  h.line([[c[0]-z*.1,c[1]+z*.5],[c[0]-z*.05,c[1]+z*1.5]].map(cl),1.2,INK,.1);
  h.line(nk,Math.max(2.6,z*.5),INK,.15);h.line(nk,Math.max(1.3,z*.26),NC.fl,.1);
  h.shape(circ(c[0],c[1],z,z*.62,9).map(cl),NC.fl,{w:1.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15});
  const hc=cl([c[0]+z*1.05,c[1]-z*2.15]);h.dot(hc[0],hc[1],z*.32,z*.3,NC.fl);h.line([[hc[0]+z*.2,hc[1]],[hc[0]+z*.6,hc[1]+z*.35]].map(cl),Math.max(1.2,z*.2),NC.tip,.1)}
// stripe bands across the garment just outlined (body-local x from x0 to x1 for each col), kept inside its line, an ink seam at each inner edge
function ncBlocks(h,s,B,bands,f){const b=s.body,yy=x=>b.ry*(f+.08)*Math.sqrt(Math.max(0,1-Math.pow(x/(b.rx*(f+.04)),2)))+2;
  h.part(true);bands.forEach(([x0,x1,col,sl])=>{const a0=b.rx*x0,a1=b.rx*x1,d=(sl||0)*b.rx;h.shape([[a0+d,-yy(a0)-2],[a1+d,-yy(a1)-2],[a1-d,yy(a1)+2],[a0-d,yy(a0)+2]].map(B).map(hmCl),col,{noline:1,ox:0,oy:0,step:7,famp:.6})});h.part(false);
  const seams=[];bands.forEach(([x0,x1,,sl])=>[x0,x1].forEach(x=>{if(x>-1&&x<1&&!seams.some(q=>Math.abs(q[0]-x)<1e-6))seams.push([x,sl])}));// only the edges between two bands
  seams.forEach(([x0,sl])=>{const a=b.rx*x0,d=(sl||0)*b.rx,y=yy(a)*.9;h.line([[a+d,-y],[a+d*.3,-y*.3],[a-d*.3,y*.3],[a-d,y]].map(B).map(hmCl),1.8,INK,.5)})}

/* 1. Flamingo Shirt: a loose teal holiday shirt, a pale collar, white buttons down the front, two pink flamingos and two palm leaves */
BODY2['Flamingo Shirt']=function(h,s,L,B,p){const b=s.body,f=s.fluff?1.12:1.08,lp=p.map(q=>[q[0]*1.03,q[1]*1.04]);
  h.shape(lp.map(B).map(hmCl),NC.teal,{w:4.6});h.crayon(b.rx*.7,b.ry*.7,q=>B([q[0]+b.rx*.3,q[1]]),NC.teal,6);
  // the leaves are laid out in the body's own frame (start and tip), so both stay on the cloth in every pose (art review 1: the back leaf used to print on the fur)
  const lv=(x,y,an,k)=>{const c0=hmIn(s,x,y),z=Math.max(5,b.ry*.36)*k,t=an*D2R,c=B(c0),e=B([c0[0]+Math.cos(t)*z*1.6,c0[1]+Math.sin(t)*z*1.6]);
   h.shape(ncLeaf(c,e,Math.max(3,z*.55),z*.18).map(hmCl),NC.leaf,{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15});h.line([c,e].map(q=>[q[0]*.9+c[0]*.1,q[1]*.9+c[1]*.1]).map(hmCl),1.1,NC.leafD,.1)};
  lv(-.2,-.44,-14,.85);lv(.18,.42,-160,.85);
  const z=Math.max(3.2,Math.min(6,b.ry*.2));ncFlamingo(h,hmCl(B(hmIn(s,-.22,.12))),z);ncFlamingo(h,hmCl(B(hmIn(s,.38,-.05))),z*.9);
  const ed=[];for(let a=-70;a<=-14;a+=8)ed.push([Math.cos(a*D2R)*b.rx*f*.9,Math.sin(a*D2R)*b.ry*f*.9]);h.line(ed.map(B).map(hmCl),6.6,INK,.5);h.line(ed.map(B).map(hmCl),3.8,NC.tealL,.4);
  [[.8,-.2],[.82,.2],[.76,.56]].forEach(([x,y],i)=>{const q=hmCl(B(hmIn(s,x,y,.86)));if(i===1)h.line([[q[0]-1.6,q[1]],[q[0]+1.6,q[1]]],1.3,INK,.1);else h.dot(q[0],q[1],1.9,1.9,W)});// one button is always undone
  h.line(lp.slice(-6).map(B).map(hmCl),2.4,NC.tealD,.5)};

/* 2. Neon Windbreaker: crinkly teal, a pink block and a purple block behind it, a white zip with a pull, crinkle marks */
BODY2['Neon Windbreaker']=function(h,s,L,B,p){const b=s.body,f=s.fluff?1.12:1.08,lp=p.map((q,i)=>[q[0]*(i%2?1.04:1.01),q[1]*(i%2?1.05:1.02)]);
  h.shape(lp.map(B).map(hmCl),NC.teal,{w:4.6,step:8});h.crayon(b.rx*.5,b.ry*.7,q=>B([q[0]+b.rx*.5,q[1]]),NC.teal,5);
  ncBlocks(h,s,B,[[-1.4,.06,NC.purple,.08],[.06,.46,NC.pink,.08]],f);
  const yy=x=>b.ry*f*.84*Math.sqrt(Math.max(0,1-Math.pow(x/(b.rx*f),2)));
  [[-.16,'#B79BE0'],[.26,NC.pinkL],[.7,NC.tealL]].forEach(([x,col])=>{const xx=b.rx*x;h.line([[xx-b.rx*.08,-yy(xx)*.6],[xx,-yy(xx)*.44],[xx+b.rx*.08,-yy(xx)*.62]].map(B).map(hmCl),2,col,.3)});
  [[-.1,.3],[.28,.38],[.62,.2]].forEach(([x,y])=>{const c=B(hmIn(s,x,y));h.line([[c[0]-4,c[1]-2],[c[0]-1,c[1]+1],[c[0]+2,c[1]-2],[c[0]+4,c[1]+1]].map(hmCl),1.3,INK,.2)});
  const zp=[[.78,-.62],[.86,0],[.8,.62]].map(q=>hmIn(s,q[0],q[1],.9));h.line(zp.map(B).map(hmCl),4.6,INK,.4);h.line(zp.map(B).map(hmCl),2.4,W,.4);
  const k=hmCl(B(hmIn(s,.8,-.42,.9)));h.shape([[k[0]-2.2,k[1]],[k[0]+2.2,k[1]],[k[0]+2.6,k[1]+6.5],[k[0]-2.6,k[1]+6.5]].map(hmCl),W,{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.15});
  h.line(lp.slice(-6).map(B).map(hmCl),5,NC.purpleD,.6);h.line(lp.slice(0,4).map(B).map(hmCl),5,NC.tealD,.6)};

/* 3. Neon Sun Visor: a pink band round the head, a teal brim out over the brow; no crown, so the ears (and a topknot) stay out on top */
HAT2['Neon Sun Visor']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,-.06,-6),W2=hx*.62,bh=Math.max(5,Math.min(8,hy*.26));
  h.shape([[W2*.5,-1],[W2*1.2,-2.5],[W2*1.85,1],[W2*1.95,4.5],[W2*1.25,bh+1],[W2*.45,bh*.8]].map(P),NC.teal,{w:3.4,step:8});
  h.line([[W2*.7,bh*.55],[W2*1.25,bh*.6],[W2*1.75,3.5]].map(P),1.6,NC.tealD,.3);
  h.shape([[-W2*1.02,-bh*.35],[-W2*.2,-bh*.62],[W2*.95,-bh*.55],[W2*1.02,bh*.45],[-W2*.2,bh*.4],[-W2*1.05,bh*.7]].map(P),NC.pink,{w:3,step:8});
  h.line([[-W2*.82,-bh*.05],[W2*.8,-bh*.15]].map(P),1.5,NC.pinkL,.3)};

/* 4. Sunset Shades (eyes slot): square pink frames, each lens three outlined stripes (yellow, orange, deep pink), a pink bridge and arm */
EYES2['Sunset Shades']=function(h,s,L,HT){const f=s.face,hx=s.head.rx,hy=s.head.ry,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],er=s.eyes;
  const a=HT([hx*e0[0],hy*e0[1]]),b=HT([hx*e1[0],hy*e1[1]]),s0=Math.max(er[0],7)+3,s1=Math.max(er[1],7)+3;
  const br=[[a[0]+s0*.85,a[1]-s0*.2],[(a[0]+b[0])/2,Math.min(a[1],b[1])-s0*.45],[b[0]-s1*.85,b[1]-s1*.2]],arm=[[a[0]-s0*.9,a[1]-s0*.3],HT([-hx*.9,-hy*.24])];
  [br,arm].forEach(q=>{h.line(q,4.4,INK,.3);h.line(q,2.2,NC.pink,.2)});
  const sq=(c,z,k)=>[[c[0]-z,c[1]-z*.78*k],[c[0]-z*.8,c[1]-z*.92*k],[c[0]+z*.8,c[1]-z*.92*k],[c[0]+z,c[1]-z*.78*k],[c[0]+z,c[1]+z*.7*k],[c[0]+z*.8,c[1]+z*.84*k],[c[0]-z*.8,c[1]+z*.84*k],[c[0]-z,c[1]+z*.7*k]];
  [[a,s0],[b,s1]].forEach(([c,z])=>{h.shape(sq(c,z,1),NC.pink,{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
   const i=z*.72,top=c[1]-i*.8,bot=c[1]+i*.74,y=t=>top+(bot-top)*t;
   [[0,.36,NC.yellow],[.36,.68,NC.orange],[.68,1,NC.pinkD]].forEach(([t0,t1,col])=>h.shape([[c[0]-i,y(t0)],[c[0]+i,y(t0)],[c[0]+i,y(t1)],[c[0]-i,y(t1)]],col,{w:1.3,step:30,ox:0,oy:0,sc:1,closed:1,amp:.15,famp:.1}));
   h.line([[c[0]-i*.6,y(.12)],[c[0]-i*.15,y(.12)]],1.6,W,.1)})};

/* 5. Paper Flower Lei: a string round the neck with paper flowers in pink, yellow and teal (paper, nothing to nibble) */
NECK2['Paper Flower Lei']=function(h,s,L,HT){const a=neckAnchor(s,HT),sag=t=>{const x=a.l[0]+(a.r[0]-a.l[0])*t,y=a.l[1]+(a.r[1]-a.l[1])*t+Math.sin(Math.PI*t)*9;return[x,Math.min(y,GY-14)]};
  const pts=[];for(let i=0;i<=8;i++)pts.push(sag(-.06+i/8*1.12));h.line(pts,2,INK,.3);
  const lie=/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose),R=Math.max(lie?3.4:4.2,Math.min(7,s.head.rx*.22)*(lie?.75:1)),C=[[NC.pink,NC.yellow],[NC.yellow,NC.orange],[NC.teal,NC.yellow],[NC.pinkL,NC.pinkD]];
  // a flower never sits on an eye or the nose (a head held low or asleep): that one is left off the string
  const hx=s.head.rx,hy=s.head.ry,f=s.face,er=s.eyes,N=noseLocal(s),keep=[[f.e0||[-.1,-.04],er[0]],[f.e1||[.42,-.1],er[1]]].map(([e,r])=>[HT([hx*e[0],hy*e[1]]),Math.max(r,5)]).concat([[HT(N),Math.max(5,hx*.16)]]);
  [0,.2,.4,.6,.8,1].forEach((t,i)=>{const c0=sag(t),c=[c0[0],Math.min(c0[1]+R*.35,GY-R-1)],[col,mid]=C[i%4];if(keep.some(([q,r])=>Math.hypot(q[0]-c[0],q[1]-c[1])<R+r+1))return;
   h.shape(scallop(c[0],c[1],R,R*.92,5,.34),col,{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});h.dot(c[0],c[1],R*.28,R*.28,mid)})};

/* 6. Little Pool Slides (feet slot): a teal sole under each foot and a wide pink strap over the top; the toes peep out in front */
const NC_SOLE=[[-1.05,.08],[1.7,.08],[1.95,.26],[1.75,.5],[-1.1,.5]],NC_STRAP=[[-.3,-.78],[.8,-.86],[1.12,.14],[-.48,.14]];
FEET2['Little Pool Slides']=function(h,s,L,l,haunch){const F=ksFoot(s,L,l,haunch);if(!F)return;const c=Math.cos(F.a),sn=Math.sin(F.a),R=q=>{const x=q[0]*F.kx,y=q[1]*F.ky;return[F.x+x*c-y*sn,F.y+x*sn+y*c]};
  h.shape(NC_SOLE.map(R),F.far?mix(NC.teal,PEN,.28):NC.teal,{w:2.4,step:5,ox:0,oy:0,sc:1,closed:1,amp:.35,famp:.2});
  h.shape(NC_STRAP.map(R),F.far?mix(NC.pink,PEN,.28):NC.pink,{w:2.4,step:5,ox:0,oy:0,sc:1,closed:1,amp:.35,famp:.2});
  if(!F.far)h.line([[-.1,-.45],[.75,-.5]].map(R),1.3,NC.pinkL,.1)};

/* 7. Flamingo Suit (the stall's costume, Bond 2): a fluffy pink suit with a lumpy hem, a folded wing with feather marks; a pink hood (face open,
   the dog's own ears tucked inside) with a little flamingo head on its crown: an S neck, a round head, a pale beak bent down with a dark tip */
BODY2['Flamingo Suit']=function(h,s,L,B,p){const b=s.body,a=p[p.length-1],c=p[0],zz=[];for(let i=1;i<6;i++){const t=i/6;zz.push([a[0]+(c[0]-a[0])*t-(i%2?b.rx*.07:b.rx*.02),a[1]+(c[1]-a[1])*t])}
  hmSuit(h,s,B,p.concat(zz),NC.fl);
  [[-.5,-.45],[.05,-.66],[.45,.3],[-.2,.5]].forEach(([x,y])=>{const q=B(hmIn(s,x,y));h.line([[q[0]-3,q[1]-1],[q[0]-1,q[1]+1.5],[q[0]+1,q[1]-1],[q[0]+3,q[1]+1.5]].map(hmCl),1.4,NC.flD,.2)});
  const lie=/^(sleep|down|crouch|playdead)$/.test(L.pose),w0=hmIn(s,.42,-.42),w1=hmIn(s,-.62,lie?-.02:.1),w2=hmIn(s,.3,.36),M=(u,v)=>[w0[0]+(w1[0]-w0[0])*u+(w2[0]-w0[0])*v,w0[1]+(w1[1]-w0[1])*u+(w2[1]-w0[1])*v];
  const wing=[M(0,0),M(.35,-.12),M(.75,-.06),M(1,0),M(.72,.28),M(.4,.55),M(.06,.72),M(-.04,.35)].map(B).map(hmCl);
  h.shape(wing,NC.flL,{w:2.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.25});
  [[.3,.12,.5,.34],[.5,.06,.72,.22],[.16,.22,.3,.5]].forEach(q=>h.line([M(q[0],q[1]),M((q[0]+q[2])/2+.04,(q[1]+q[3])/2-.04),M(q[2],q[3])].map(B).map(hmCl),1.4,NC.flD,.2))};
TOP2['Flamingo Suit']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,{o,n,ox,oy}=hmHood(s,L),cl=q=>[q[0],Math.min(q[1],GY-1)];
  h.shape(o.concat(n).map(HT).map(hmCl),NC.fl,{w:3.8,step:7,amp:.9});h.crayon(hx*.5,hy*.3,q=>HT([q[0]-hx*.45,q[1]-hy*.5]),NC.fl,4);
  h.line(n.slice(1,-1).map(q=>[ox+(q[0]-ox)*1.08,oy+(q[1]-oy)*1.08]).map(HT).map(hmCl),2,NC.flD,.5);
  const sq=L.pose==='rollover'?.6:1,z=Math.max(4.2,Math.min(7.5,hx*.22)),Y=v=>-hy*(1.06+(v-1.06)*sq);
  const nk=[[-hx*.18,Y(1.04)],[-hx*.42,Y(1.42)],[-hx*.08,Y(1.74)],[hx*.14,Y(1.9)]].map(HT).map(cl),hc=cl(HT([hx*.22,Y(1.94)]));
  h.line(nk,Math.max(5.6,z*1.05),INK,.3);h.line(nk,Math.max(3,z*.62),NC.fl,.2);
  h.shape(circ(hc[0],hc[1],z,z*.92,9).map(cl),NC.fl,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15});
  const fw=HT([1,0])[0]>=HT([0,0])[0]?1:-1,bk=q=>cl([hc[0]+q[0]*fw,hc[1]+q[1]]);
  h.shape([[z*.7,-z*.38],[z*1.75,-z*.22],[z*1.95,z*.5],[z*1.55,z*.9],[z*.75,z*.35]].map(bk),NC.beak,{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.12});
  h.shape([[z*1.5,-z*.2],[z*1.75,-z*.22],[z*1.95,z*.5],[z*1.55,z*.9],[z*1.38,z*.3]].map(bk),NC.tip,{w:1.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.15,famp:.1});
  const ey=bk([z*.2,-z*.2]);h.dot(ey[0],ey[1],z*.16,z*.18,INK)};
HM_OWN.add('Flamingo Suit');

/* 8. Palm Tree Hat: a straw sun hat with a pink band and a little felt palm (felt, not a real palm) with two felt coconuts on top */
HAT2['Palm Tree Hat']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,.06,-6),W2=hx*.46,H=hy*.46;
  const br=[];for(let i=0;i<18;i++){const a=i/18*Math.PI*2;br.push([Math.cos(a)*hx*1.08*(1+.04*Math.sin(a*6)),2+Math.sin(a)*7])}
  h.shape(br.map(P),NC.straw,{w:3.6,step:9});for(let i=-4;i<=4;i++){if(Math.abs(i)<2)continue;h.line([[i*hx*.22,-2.5],[i*hx*.24,6]].map(P),1.3,NC.strawD,.4)}
  const cap=[];for(let i=0;i<=10;i++){const an=Math.PI+i/10*Math.PI;cap.push([Math.cos(an)*W2,Math.sin(an)*H*1.15-2])}h.shape(cap.map(P),NC.straw,{w:3.4,step:8});
  h.line([[-W2*.5,-H*.4],[-W2*.15,-H*.95]].map(P),1.3,NC.strawD,.4);h.line([[-W2*.98,-5.5],[W2*.98,-5.5]].map(P),4.6,NC.pink,.4);
  const z=Math.max(8,Math.min(13,hx*.5)),base=P([0,-H*1.1]),top=P([-z*.3,-H*1.1-Math.max(14,hy*.75)]);
  ncPalm(h,base,top,z,NC.leaf,NC.trunk);
  [[-.3,.5],[.32,.56]].forEach(([dx,dy])=>h.shape(circ(top[0]+dx*z,top[1]+dy*z,z*.28,z*.26,7).map(hmCl),NC.trunk,{w:1.5,step:30,ox:0,oy:0,sc:1,closed:1,amp:.15,famp:.1}))};

/* 9. Neon Sweatband: a terry band across the forehead in three outlined stripes, pink, teal and pink, above the eyes */
HAT2['Neon Sweatband']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,f=L.face,er=s.eyes,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1];
  const top=Math.min(hy*e0[1]-er[0],hy*e1[1]-er[1])-3,bh=Math.max(8,Math.min(12,hy*.38)),dy=Math.max(-.16,Math.min(.1,(-top-bh)/hy-.84)),P=hatP(s,L,HT,dy,-4),W2=hx*.74;
  const yv=(x,v)=>v*bh-bh+Math.pow(x/W2,2)*3,row=v=>[-1.02,-.5,0,.5,.98].map(k=>[W2*k,yv(W2*k,v)]);
  [[0,.5,NC.pink],[.5,1,NC.teal]].forEach(([v0,v1,col])=>h.shape(row(v0).concat(row(v1).reverse()).map(P),col,{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2}));
  [-.6,-.2,.2,.6].forEach(k=>{h.line([[W2*k,yv(W2*k,.14)],[W2*k+2,yv(W2*k,.34)]].map(P),1.1,NC.pinkL,.1);h.line([[W2*k+1,yv(W2*k,.64)],[W2*k+3,yv(W2*k,.84)]].map(P),1.1,NC.tealL,.1)})};

/* 10. Beach Towel Poncho: a hooded towel in sunset stripes (yellow, orange, pink, purple, each band inside the towel's line), a little fringe at the hem,
   the hood resting behind the neck (a towel, not a raincoat) */
BODY2['Beach Towel Poncho']=function(h,s,L,B,p){const b=s.body,f=s.fluff?1.12:1.08,lp=p.map(q=>[q[0]*1.04,q[1]*1.06]);
  // the hood resting behind the neck (art review 5: it read as a pink lump): a towel hood with a peak at the back, its darker lining showing at the
  // opening toward the head, a yellow stripe across it; the lining and the stripe sit inside the hood's line
  if(!/^(sleep|rollover|playdead)$/.test(L.pose)){const hood=B([b.rx*.42,-b.ry*1.0]),hx=hood[0]-2,hy=hood[1]-1,rx=b.ry*.8,ry=b.ry*.62,O=[];
   for(let a=0;a<360;a+=24){const t=a*D2R,pk=1+.3*Math.max(0,Math.cos(t-225*D2R))**3;O.push([hx+Math.cos(t)*rx*pk,hy+Math.sin(t)*ry*pk])}
   h.shape(O.map(hmCl),NC.pink,{w:3.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.5,famp:.3});
   h.line([[hx-rx*.78,hy+ry*.28],[hx-rx*.5,hy-ry*.3],[hx-rx*.12,hy-ry*.72]].map(hmCl),3,NC.yellow,.2);
   h.shape(circ(hx+rx*.28,hy-ry*.24,rx*.44,ry*.42,9).map(hmCl),NC.pinkD,{w:2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2})}
  h.shape(lp.map(B).map(hmCl),NC.orange,{w:4.6});
  ncBlocks(h,s,B,[[.72,1.4,NC.yellow,-.04],[.38,.72,NC.orange,-.04],[.04,.38,NC.pink,-.04],[-1.4,.04,NC.purple,-.04]],f);
  // a towel fringe under the hem (art review 5: the old one did not show): six tassels, an ink line with a stripe colour inside, along the hem
  if(!/^(sleep|down|crouch|playdead|rollover)$/.test(L.pose)){const fy=(f+.04)*1.06,tl=Math.max(5.5,b.ry*.24),TC=[NC.yellow,NC.orange,NC.pink,NC.purple];
   [-.2,0,.2,.4,.6,.8].forEach((u,i)=>{const t=Math.acos(u),x=Math.cos(t)*b.rx*f*1.04,y=Math.sin(t)*b.ry*fy,c=B([x,y-1.5]);let d=B([x-1.5,y+tl]);
    if(d[1]>GY-2){const k=Math.max(0,(GY-2-c[1])/((d[1]-c[1])||1));d=[c[0]+(d[0]-c[0])*k,c[1]+(d[1]-c[1])*k]}if(d[1]-c[1]<2.5)return;
    h.line([c,d],3.4,INK,.2);h.line([c,d],1.6,TC[i%4],.1)})}
  h.line(lp.slice(-5).map(B).map(hmCl),2.4,NC.purpleD,.4);h.line(lp.slice(0,4).map(B).map(hmCl),2.4,NC.orangeD,.4)};

/* 11. Sunset Bandana: the Tokyo bandanas' triangle, orange at the top, a coral band, a pink tip (each its own outlined shape), and a big yellow
   half sun setting on the coral band (art review 2: the little purple palm read as a bug) */
NECK2['Sunset Bandana']=function(h,s,L,HT){
  tkBand(h,s,L,HT,NC.orange,(Q,z)=>{
   h.shape([Q(0,.4),Q(1,.4),Q(1,.68),Q(0,.68)],NC.coral,{w:1.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.15});
   h.shape([Q(0,.68),Q(1,.68),Q(0,1)],NC.pink,{w:1.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.15});
   // the half sun: an arc in the triangle's own frame (u across, v down), its flat edge on the coral band's top line, kept inside the orange part
   const tp=Q(.5,1),lu=Math.hypot(Q(1,0)[0]-Q(0,0)[0],Q(1,0)[1]-Q(0,0)[1])||1,lv=Math.hypot(tp[0]-Q(.5,0)[0],tp[1]-Q(.5,0)[1])||1,R=Math.min(z*1.15,lu*.2,lv*.3),S=[];
   for(let i=0;i<=8;i++){const a=Math.PI*i/8;S.push(Q(.5+Math.cos(a)*R/lu,.4-Math.sin(a)*R/lv))}
   h.shape(S,NC.yellow,{w:1.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.15,famp:.1})})};

// the v2.18.1 rule: each draw hands the dog back its random stream
[HAT2,NECK2,BODY2,EYES2,FEET2,TOP2].forEach(R=>['Flamingo Shirt','Neon Windbreaker','Neon Sun Visor','Sunset Shades','Paper Flower Lei','Little Pool Slides',
  'Flamingo Suit','Palm Tree Hat','Neon Sweatband','Beach Towel Poncho','Sunset Bandana'].forEach(n=>{const fn=R[n];if(fn)R[n]=function(h,...a){const st=h.r.st();fn(h,...a);h.r.st(st)}}));

/* ---------- "Nice City, more" (v2.35.1 "More Nice City", drawn 6 Dec 2026; docs/design/nice-city-more/): five more 80s beach-city looks, our own crayon ----------
   In the Kind shop pack "Nice City Sunset" from v2.35.1 (V234.md 5b), each also for coins. body 'Pastel Blazer' (an open pink jacket over a white tee,
   rolled sleeves with mint cuffs), eyes 'Aviator Shades' (EYES2: gold wire teardrops, an orange and a pink band in each lens), neck 'Gold Chain Collar'
   (chunky gold links and a round medallion with a little bone on it), head 'Palm Bucket Hat' (teal, a pink band, three palm leaves; the v2.24
   'Bucket Hat' name is taken), body 'Palm Bomber Jacket' (purple satin, teal ribbed hem, collar and cuffs, a palm in front of a setting sun on the side).
   No lettering, no logo, no brand. Every band, leaf, link and cuff is its own outlined shape inside its garment; the aviators sit over the eyes, the
   bucket hat's brim comes down over long heads' eyes like the v2.24 Bucket Hat's, and the chain tucks behind a lowered head (below); every draw hands the dog back its random stream (the v2.18.1 rule); under the bucket hat a topknot stays under it (KS_HAT). */
const NC2={blz:'#FFC2DA',lap:'#EE86B6',blzD:'#DB6FA2',mint:'#A6EBDD',mintD:'#4FB8A6',gold:'#F2C14E',goldD:'#C9962A',goldL:'#FFF0A8',sat:'#B99AE8',sun:'#FFD84A',lime:'#9BD84E'};
KS_HAT.add('Palm Bucket Hat');
OUT.head.push('Palm Bucket Hat');OUT.eyes.push('Aviator Shades');OUT.neck.push('Gold Chain Collar');OUT.body.push('Pastel Blazer','Palm Bomber Jacket');
// a sleeve from the near shoulder down over the top of the near front leg (its hip: legs.f, .42 ry), the cuff its own outlined band at the bottom
// (rolled: a fold line; ribbed: rib ticks)
function ncSleeve(h,s,B,col,crease,cuff,cuffD,rib){const b=s.body,cx=Math.min(s.legs.f,b.rx*.7),sw=Math.max(s.legs.w*.95,b.ry*.36),P=q=>hmCl(B([cx+q[0]*sw,b.ry*q[1]]));
  h.shape([[-1.15,-.3],[.1,-.42],[.95,-.2],[1.08,.4],[1,.86],[-.9,.9],[-1.05,.3]].map(P),col,{w:2.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.4,famp:.25});
  h.line([[-.2,-.22],[-.05,.2],[0,.5]].map(P),1.4,crease,.3);
  h.shape([[-1.08,.54],[1.1,.5],[1.06,.9],[-.95,.94]].map(P),cuff,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
  if(rib)[-.5,0,.5].forEach(x=>h.line([[x,.6],[x+.02,.84]].map(P),1.2,cuffD,.1));else h.line([[-.9,.72],[.95,.69]].map(P),1.3,cuffD,.2)}

/* 1. Pastel Blazer: a pastel pink jacket worn open over a white tee, a deeper pink lapel, a mint pocket square, sleeves rolled up to mint cuffs */
BODY2['Pastel Blazer']=function(h,s,L,B,p){const b=s.body,f=s.fluff?1.12:1.08,lp=p.map(q=>[q[0]*1.02,q[1]*1.03]),P=(x,y)=>hmCl(B(hmIn(s,x,y,.84)));
  h.shape(lp.map(B).map(hmCl),NC2.blz,{w:4.6});h.crayon(b.rx*.6,b.ry*.7,q=>B([q[0]+b.rx*.2,q[1]]),NC2.blz,6);
  ncBlocks(h,s,B,[[.76,1.4,W,-.05]],f);
  ncSleeve(h,s,B,NC2.blz,NC2.blzD,NC2.mint,NC2.mintD,0);
  h.shape([P(.74,-.72),P(.56,-.66),P(.6,-.3),P(.72,.12),P(.8,-.2)],NC2.lap,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
  h.shape([P(-.12,-.56),P(.14,-.6),P(.04,-.34)],NC2.mint,{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.15});h.line([P(-.18,-.38),P(.18,-.42)],1.8,NC2.blzD,.2);
  h.line([P(-.22,.3),P(.12,.28)],1.6,NC2.blzD,.3);
  h.line(lp.slice(-5).map(B).map(hmCl),2.4,NC2.blzD,.4)};

/* 2. Aviator Shades (eyes slot): thin gold wire teardrops, the lower corner dropping toward the nose; each lens an orange band over a pink band
   (each its own outlined shape), a double gold bridge and an arm to the ear */
function ncClipY(P,y0,below){const o=[],n=P.length,in_=q=>below?q[1]>=y0:q[1]<=y0;
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],ia=in_(a),ib=in_(b);if(ia)o.push(a);if(ia!==ib){const t=(y0-a[1])/(b[1]-a[1]);o.push([a[0]+(b[0]-a[0])*t,y0])}}return o}
const NC_TEAR=[[-1,-.62],[-.4,-.74],[.4,-.74],[1,-.6],[1.08,-.18],[.98,.3],[.66,.76],[.16,.96],[-.42,.8],[-.88,.4],[-1.08,-.14]];
EYES2['Aviator Shades']=function(h,s,L,HT){const f=s.face,hx=s.head.rx,hy=s.head.ry,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],er=s.eyes;
  const a=HT([hx*e0[0],hy*e0[1]]),b=HT([hx*e1[0],hy*e1[1]]),s0=Math.max(er[0],7)+3,s1=Math.max(er[1],7)+3,dir=b[0]>=a[0]?1:-1;
  const td=(c,z,d,k)=>NC_TEAR.map(q=>[c[0]+q[0]*z*1.04*k*d,c[1]+q[1]*z*.92*k]);
  const br=[[a[0]+s0*.92*dir,a[1]-s0*.5],[(a[0]+b[0])/2,Math.min(a[1],b[1])-s0*.72],[b[0]-s1*.92*dir,b[1]-s1*.5]],br2=[[a[0]+s0*1.02*dir,a[1]-s0*.08],[(a[0]+b[0])/2,(a[1]+b[1])/2-s0*.22],[b[0]-s1*1.02*dir,b[1]-s1*.08]],
   arm=[[a[0]-s0*1.04*dir,a[1]-s0*.42],HT([-hx*.9,-hy*.24])];
  [arm,br,br2].forEach(q=>{h.line(q,3.6,INK,.25);h.line(q,1.6,NC2.gold,.15)});
  [[a,s0,dir],[b,s1,-dir]].forEach(([c,z,d])=>{h.shape(td(c,z,d,1),NC2.gold,{w:2.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.25,famp:.15});
   const ln=td(c,z,d,.76),cut=c[1]+z*.08;
   [[ncClipY(ln,cut,0),NC.orange],[ncClipY(ln,cut,1),NC.pink]].forEach(([q,col])=>{if(q.length>2)h.shape(q,col,{w:1.2,step:30,ox:0,oy:0,sc:1,closed:1,amp:.12,famp:.08})});
   h.line([[c[0]-z*.55*d,c[1]-z*.42],[c[0]-z*.1*d,c[1]-z*.5]],1.5,W,.1)})};

/* 3. Gold Chain Collar: a chunky crayon gold chain (round and edge-on links, each its own outline) and a round gold medallion with a little bone on it.
   It keeps the Bond collars' rules (bcTuck): head up, the chain hangs under the chin and the medallion below it; a medallion that would hang down among
   the front paws sits up on the chain, a little smaller; lying down head up (down) it is tucked under the chin; with the Crayon Medal charm the charm
   hangs in the medallion's place. Head down or resting (eat, sleep, crouch, bow, sniff, dig, play dead, roll over, a chin near the ground), a short stretch
   of chain goes round the neck behind the head (NECKB, on the Bond collars' tucked band) and the medallion is tucked away, so nothing crosses the face. */
let NC_MEDAL=0;// frame() sets it round drawNeck: the Crayon Medal charm is worn (only the Gold Chain Collar reads it)
// one link: round (gold, a dark hole) or edge-on (dark gold), its long side along the chain (a: the chain's angle)
function ncLink(h,c,r,a,edge){const ca=Math.cos(a),sa=Math.sin(a),o={w:1.5,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.12},
  R=P=>P.map(q=>[c[0]+(q[0]-c[0])*ca-(q[1]-c[1])*sa,c[1]+(q[0]-c[0])*sa+(q[1]-c[1])*ca]);
  if(edge)h.shape(R(circ(c[0],c[1],r*.52,r*.86,8)),NC2.goldD,o);else{h.shape(R(circ(c[0],c[1],r,r*.72,9)),NC2.gold,o);h.dot(c[0],c[1],r*.36,r*.24,NC2.goldD)}}
function ncMedallion(h,c,R){h.shape(circ(c[0],c[1],R,R,12),NC2.gold,{w:2.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.3,famp:.2});
  const rg=[];for(let i=0;i<=12;i++){const t=i/12*Math.PI*2;rg.push([c[0]+Math.cos(t)*R*.74,c[1]+Math.sin(t)*R*.74])}h.line(rg,1.2,NC2.goldD,.15);
  h.shape(ksBone(c[0],c[1],R*1.2,R*.56),NC2.goldL,{w:1.4,step:5,ox:0,oy:0,sc:1,closed:1,amp:.15,famp:.1});
  h.line([[c[0]-R*.62,c[1]-R*.36],[c[0]-R*.3,c[1]-R*.6]],1.4,W,.1)}
NECK2['Gold Chain Collar']=function(h,s,L,HT){if(bcTuck(s,L,HT))return;
  const sag=ksSag(s,HT),hx=s.head.rx,r=Math.max(3,Math.min(4.8,hx*.15)),N=Math.max(7,Math.round(hx*.34));
  for(let i=0;i<=N;i++){const c=sag(i/N),o={w:1.5,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.12};
   if(i%2)h.shape(circ(c[0],c[1],r*.52,r*.86,8),NC2.goldD,o);else{h.shape(circ(c[0],c[1],r,r*.72,9),NC2.gold,o);h.dot(c[0],c[1],r*.36,r*.24,NC2.goldD)}}
  if(L.pose==='down'||NC_MEDAL)return;
  const c0=sag(.56),R=Math.max(6.5,Math.min(9,hx*.3)),c=[c0[0],Math.min(c0[1]+R+3.5,GY-R-2)];
  if(c[1]+R>GY-16){ncMedallion(h,[c0[0],c0[1]+R*.36],R*.76);return}
  h.shape(circ((c0[0]+c[0])/2,(c0[1]+c[1]-R)/2+1,r*.5,r*.8,8),NC2.goldD,{w:1.4,step:30,ox:0,oy:0,sc:1,closed:1,amp:.15,famp:.1});
  ncMedallion(h,c,R)};
NECKB['Gold Chain Collar']=function(h,s,L,HT){if(!bcTuck(s,L,HT))return;const[pts]=bcBand(s,L,HT),r=Math.max(3,Math.min(4.6,s.head.rx*.14)),q=[0];
  for(let i=1;i<pts.length;i++)q.push(q[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const tot=q[q.length-1]||1,n=Math.max(4,Math.round(tot/(r*1.05)));
  for(let j=0;j<=n;j++){const d=tot*j/n;let i=1;while(i<pts.length-1&&q[i]<d)i++;
   const p0=pts[i-1],p1=pts[i],t=Math.min(1,Math.max(0,(d-q[i-1])/((q[i]-q[i-1])||1))),c=[p0[0]+(p1[0]-p0[0])*t,Math.min(p0[1]+(p1[1]-p0[1])*t,GY-r)];
   ncLink(h,c,r,Math.atan2(p1[1]-p0[1],p1[0]-p0[0]),j%2)}};

/* 4. Palm Bucket Hat: a soft teal bucket hat, a pink band, three little palm leaves printed on it (two on the crown, one on the brim) */
HAT2['Palm Bucket Hat']=function(h,s,L,HT){const hx=s.head.rx,hy=s.head.ry,P=hatP(s,L,HT,.1,-5),W2=hx*.62,H=hy*.46;
  h.shape([[-W2*1.7,12],[-W2*1.3,-1],[W2*1.3,-1],[W2*1.7,12],[W2*1.15,15],[-W2*1.15,15]].map(P),NC.teal,{w:3.6,step:8});
  h.line([[-W2*1.4,9],[0,11],[W2*1.4,9]].map(P),1.4,NC.tealD,.5);
  h.shape([[-W2,1],[-W2*.94,-H*.7],[-W2*.62,-H],[W2*.62,-H],[W2*.94,-H*.7],[W2,1]].map(P),NC.teal,{w:3.8,step:8});
  h.line([[-W2*.98,-3],[W2*.98,-3]].map(P),4.6,NC.pink,.4);
  const lf=(a,b,w,bow)=>{h.shape(ncLeaf(a,b,w,bow).map(P),NC2.lime,{w:1.6,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.12});h.line([a,[a[0]+(b[0]-a[0])*.85,a[1]+(b[1]-a[1])*.85]].map(P),1,NC.leafD,.1)};
  const lw=Math.max(3,H*.3);
  lf([-W2*.66,-H*.34],[-W2*.08,-H*.84],lw,lw*.3);lf([W2*.1,-H*.3],[W2*.7,-H*.66],lw,-lw*.3);lf([-W2*1.52,9.5],[-W2*.92,5],Math.max(3,lw*.85),1)};

/* 5. Palm Bomber Jacket: a short purple satin bomber, a satin shine, teal ribbed hem, collar and cuffs; on the side a palm in front of a setting sun */
BODY2['Palm Bomber Jacket']=function(h,s,L,B,p){const b=s.body,f=s.fluff?1.12:1.08,P=(x,y)=>hmCl(B(hmIn(s,x,y,.84)));
  h.shape(p.map(B).map(hmCl),NC.purple,{w:4.6});h.crayon(b.rx*.6,b.ry*.7,q=>B([q[0]+b.rx*.2,q[1]]),NC.purple,6);
  h.line([[-b.rx*.12,-b.ry*.62],[b.rx*.18,-b.ry*.76],[b.rx*.4,-b.ry*.7]].map(B).map(hmCl),3,NC2.sat,.3);
  // the side picture, between the back edge and the sleeve: a sun (a yellow top, an orange lower half, each its own outline), a palm in front
  const x0=-b.rx*.28,x1=Math.min(s.legs.f,b.rx*.7)-Math.max(s.legs.w*.95,b.ry*.36)*1.1,xc=(x0+x1)/2,R=Math.max(5,Math.min(b.ry*.52,(x1-x0)*.56)),
   sc=hmCl(B([xc,-b.ry*.08])),S=circ(sc[0],sc[1],R,R,14);
  [[ncClipY(S,sc[1]+R*.2,0),NC2.sun],[ncClipY(S,sc[1]+R*.2,1),NC.orange]].forEach(([q,col])=>{if(q.length>2)h.shape(q.map(hmCl),col,{w:1.8,step:30,ox:0,oy:0,sc:1,closed:1,amp:.2,famp:.12})});
  const z=Math.max(4.5,R*.82),base=hmCl(B([xc+R*.25,b.ry*.5])),top=hmCl(B([xc-R*.2,-b.ry*.08-R*.45]));ncPalm(h,base,top,z,NC.leaf,NC.trunk);
  ncSleeve(h,s,B,NC.purple,NC.purpleD,NC.teal,NC.tealD,1);
  const hem=[];for(let a=104;a>=34;a-=7)hem.push([Math.cos(a*D2R)*b.rx*f*.9,Math.sin(a*D2R)*b.ry*f*.84]);h.line(hem.map(B).map(hmCl),7.6,INK,.5);h.line(hem.map(B).map(hmCl),4.4,NC.teal,.4);
  for(let i=1;i<hem.length-1;i+=1){const q=hem[i];h.line([[q[0],q[1]-2],[q[0],q[1]+2]].map(B).map(hmCl),1.1,NC.tealD,.1)}
  const ed=[];for(let a=-64;a<=-6;a+=8)ed.push([Math.cos(a*D2R)*b.rx*f*.88,Math.sin(a*D2R)*b.ry*f*.88]);h.line(ed.map(B).map(hmCl),7,INK,.5);h.line(ed.map(B).map(hmCl),3.8,NC.teal,.4)};

[HAT2,NECK2,BODY2,EYES2].forEach(R=>['Pastel Blazer','Aviator Shades','Gold Chain Collar','Palm Bucket Hat','Palm Bomber Jacket'].forEach(n=>{const fn=R[n];if(fn)R[n]=function(h,...a){const st=h.r.st();fn(h,...a);h.r.st(st)}}));

/* ---------- v2.36 "Draw your own" (V236.md 9, 16; docs/design/draw-your-own.md): the Doodle Bandana, the player's own 8 x 8 crayon page ----------
   neck 'Doodle Bandana': the Tokyo bandanas' crude triangle and knot (tkBand). PA.dog(key, { dw: '<64 digits 0-7>' }) draws a page on it (the game's
   crayons, DWP's order, row by row from the top left). Two looks, picked by the page's outer ring of 28 cells (art review, 13 Dec 2026):
   - the sewn patch (a picture on a background: one colour holds 18 or more of the 28 ring cells): the cloth (and the knot) takes that colour and the
     whole page is drawn undistorted in a square under the top edge, about half the bandana wide, with a thin pencil edge, like a patch sewn on;
   - the pattern (stripes, checks, a test card: no ring colour that strong): the whole page laid over the triangle, each row narrower toward the tip;
   - a blank page (or no dw, or not 64 digits 0-7): the plain bandana, cream with a dashed pencil hem.
   Facing left the whole dog is mirrored, so each row is read backwards there: the drawing always reads the same way round (letters, arrows).
   Cells of one colour side by side in a row are one shape, cut to the triangle pulled in by half its line width (a plain polygon cut, no clipPath), a fill
   with no line of its own (famp .15); then the ink edge and the knot over them. Like every bandana it hangs under the chin in every pose (tkBand's tip
   folds up for howl, roll over and play dead). New name only (dog option dw is read by nothing else), and the draw hands the dog back its random stream
   (the v2.18.1 rule). */
const DWP=['#FFF6E4','#F47C9C','#E8322B','#FFD84A','#3FA45A','#4FA8E6','#A98BE3','#5B3D32'],DW_RE=/^[0-7]{64}$/,DW_RING=18;
let DW_C=null,DW_L=false;// dog() sets them round the frames: the page the Doodle Bandana shows (null: the plain bandana) and whether the dog faces left
// a convex polygon P cut to the convex polygon K (Sutherland-Hodgman; both counter-clockwise or both clockwise)
function dwCut(P,K){let out=P;const n=K.length,sg=Math.sign(K.reduce((a,p,i)=>{const q=K[(i+1)%n];return a+p[0]*q[1]-q[0]*p[1]},0))||1;
  for(let i=0;i<n&&out.length;i++){const a=K[i],b=K[(i+1)%n],side=p=>((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))*sg,inp=out;out=[];
    for(let j=0;j<inp.length;j++){const p=inp[j],q=inp[(j+1)%inp.length],sp=side(p),sq=side(q);if(sp>=0)out.push(p);
      if((sp>=0)!==(sq>=0)){const t=sp/(sp-sq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}}
  return out}
// the triangle a, b, c pulled in by d (each side moved in by d, the corners where the moved sides meet)
function dwIn(T,d){const n=T.length,sg=Math.sign(T.reduce((a,p,i)=>{const q=T[(i+1)%n];return a+p[0]*q[1]-q[0]*p[1]},0))||1,
  L=T.map((p,i)=>{const q=T[(i+1)%n],ex=q[0]-p[0],ey=q[1]-p[1],m=Math.hypot(ex,ey)||1,nx=-ey/m*sg,ny=ex/m*sg;return[[p[0]+nx*d,p[1]+ny*d],[ex,ey]]});
  return L.map((A,i)=>{const B=L[(i+n-1)%n],cr=B[1][0]*A[1][1]-B[1][1]*A[1][0];if(Math.abs(cr)<1e-9)return A[0];
    const t=((A[0][0]-B[0][0])*A[1][1]-(A[0][1]-B[0][1])*A[1][0])/cr;return[B[0][0]+B[1][0]*t,B[0][1]+B[1][1]*t]})}
// which look a page gets: {k:'plain'} (blank), {k:'patch', bg} (one colour holds DW_RING or more of the 28 ring cells), else {k:'pattern', bg} (bg: the most used colour)
function dwLook(c){if(!c||/^0{64}$/.test(c))return{k:'plain'};const R=[0,0,0,0,0,0,0,0],N=[0,0,0,0,0,0,0,0];
  for(let i=0;i<64;i++){const x=i%8,y=i>>3,k=+c[i];N[k]++;if(x===0||x===7||y===0||y===7)R[k]++}
  let rb=0,bg=0;for(let k=1;k<8;k++){if(R[k]>R[rb])rb=k;if(N[k]>N[bg])bg=k}
  return R[rb]>=DW_RING?{k:'patch',bg:rb}:{k:'pattern',bg}}
NECK2['Doodle Bandana']=function(h,s,L,HT){
  const c=DW_C&&DW_RE.test(DW_C)?DW_C:null,lk=dwLook(c);
  if(lk.k==='plain'){tkBand(h,s,L,HT,DWP[0],(Q,z)=>{const w=Math.max(1.1,z*.24);for(let i=0;i<9;i++){const u=.1+i*.094;h.line([Q(u,.14),Q(u+.05,.14)],w,'#B39C80',.15)}});return}
  const cell=(x,y)=>+c[y*8+(DW_L?7-x:x)];// facing left the frame is mirrored: read the row backwards so the drawing keeps its way round
  tkBand(h,s,L,HT,DWP[lk.bg],Q=>{
    const l=Q(0,0),r=Q(1,0),t=Q(0,1),K=dwIn([l,r,t],2),fill=q=>q.length>2;
    if(lk.k==='pattern'){// the whole page over the triangle: row y between v = y/8 and (y+1)/8, each row across the width at its depth
      for(let y=0;y<8;y++)for(let x=0;x<8;){const k=cell(x,y);let x1=x;while(x1<7&&cell(x1+1,y)===k)x1++;
        if(k!==lk.bg){const u0=Math.max(0,x/8-.01),u1=Math.min(1,(x1+1)/8+.01),v0=Math.max(0,y/8-.01),v1=Math.min(1,(y+1)/8+.01),q=dwCut([Q(u0,v0),Q(u1,v0),Q(u1,v1),Q(u0,v1)],K);
          if(fill(q))h.shape(q,DWP[k],{noline:1,step:30,ox:0,oy:0,sc:1,famp:.15})}
        x=x1+1}
      return}
    // the patch: a true square in the frame of the top edge (e1 along it, e2 toward the tip), its top on the inside of the ink, centred where it fits best
    const W=Math.hypot(r[0]-l[0],r[1]-l[1])||1,e1=[(r[0]-l[0])/W,(r[1]-l[1])/W],sn=((t[0]-l[0])*e1[1]-(t[1]-l[1])*e1[0])>0?-1:1,e2=[-e1[1]*sn,e1[0]*sn],
      loc=p=>[(p[0]-l[0])*e1[0]+(p[1]-l[1])*e1[1],(p[0]-l[0])*e2[0]+(p[1]-l[1])*e2[1]],wd=(x,y)=>[l[0]+e1[0]*x+e2[0]*y,l[1]+e1[1]*x+e2[1]*y],
      kl=loc(K[0]),kr=loc(K[1]),kt=loc(K[2]),y0=kl[1],Hk=Math.max(1,kt[1]-y0),Wk=Math.max(1,kr[0]-kl[0]),fit=Wk*Hk/(Wk+Hk),S=Math.min(W*.5,fit*1.3),
      at=y=>{const f=Math.min(1,(y-y0)/Hk);return[kl[0]+(kt[0]-kl[0])*f,kr[0]+(kt[0]-kr[0])*f]},ex=at(y0+S),x0=(ex[0]+ex[1])/2-S/2,g=S/8,e=.25;
    for(let y=0;y<8;y++)for(let x=0;x<8;){const k=cell(x,y);let x1=x;while(x1<7&&cell(x1+1,y)===k)x1++;
      if(k!==lk.bg){const a=x0+x*g-e,b=x0+(x1+1)*g+e,p=y0+y*g-e,q2=y0+(y+1)*g+e,q=dwCut([wd(a,p),wd(b,p),wd(b,q2),wd(a,q2)],K);
        if(fill(q))h.shape(q,DWP[k],{noline:1,step:30,ox:0,oy:0,sc:1,famp:.15})}
      x=x1+1}
    // the pencil edge: the square's sides and bottom (its top is under the ink edge), the parts inside the cut triangle (so it never runs over the ink edge)
    const sk=Math.sign((K[1][0]-K[0][0])*(K[2][1]-K[0][1])-(K[1][1]-K[0][1])*(K[2][0]-K[0][0]))||1,inK=p=>K.every((a,i)=>{const b=K[(i+1)%3];return((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))*sk>=0}),sq=[[x0,y0+.6],[x0+S,y0+.6],[x0+S,y0+S],[x0,y0+S]];
    for(let i=1;i<4;i++){const A=sq[i],B=sq[(i+1)%4];let run=[];for(let j=0;j<=10;j++){const p=wd(A[0]+(B[0]-A[0])*j/10,A[1]+(B[1]-A[1])*j/10);if(inK(p))run.push(p);else{if(run.length>1)h.line(run,1.1,'#5B3D32',.12);run=[]}}
      if(run.length>1)h.line(run,1.1,'#5B3D32',.12)}})};
OUT.neck.push('Doodle Bandana');PA.dwLook=c=>dwLook(typeof c==='string'&&DW_RE.test(c)?c:null);// the game's drawing screen shows the same look (63_draw.js dwBandSVG)
{const fn=NECK2['Doodle Bandana'];NECK2['Doodle Bandana']=function(h,...a){const st=h.r.st();fn(h,...a);h.r.st(st)}}
function drawEyewear(h,s,L,HT,e){if(EYES2[e])return EYES2[e](h,s,L,HT);(e==='Explorer Goggles'?drawGoggles:drawGlasses)(h,s,L,HT)}

function newbornL(s,L){// eyes shut, ears folded, everything soft and curled
  L.face.eyes='closed';L.ears='sleep';L.face.mouth=L.pose==='sleep'?'sleep':'smile';L.blush=0;L.hearts=0;L.tear=0;L.tailS*=.8;
  if(L.pose==='sleep'){L.hT.x-=s.head.rx*.42;L.hT.y+=s.head.ry*.08;L.hT.a=16;L.tailA=-140}else{L.hT.y+=s.head.ry*.18;L.hT.a=8;L.tailA=-120}}
const BELLY=/^(idle|happy|pet|eat|sleep|walk|sit|sad|dirty|crouch|shake|cold|hot|dig|beg|squat|leglift|paw|down|speak|bow|scratch|sniff|yawn|howl)$/;
function drawBelly(h,s,L,B){// a rounder, lower belly: fill over the body's underline, then a new lower curve
  const b=s.body,lie=/^(sleep|down|crouch)$/.test(L.pose),fl=!!s.fluff&&!b.long&&!s.bellyFl,cy=b.ry*(lie?.36:.5)+(fl?b.ry*(lie?.1:.07):0),rx=b.rx*(b.long?.36:.5)*(fl?1.12:1),ry=b.ry*(lie?.6:.68)*(fl?1.1:1),cl=q=>[q[0],Math.min(q[1],GY-1)],E=[],A=[];
  for(let i=0;i<16;i++){const t=i/16*Math.PI*2;E.push([-b.rx*.04+Math.cos(t)*rx,cy+Math.sin(t)*ry])}
  if(fl){// fluffy coat: the bulge hangs low behind the ground, so show it by a lighter tummy and a tufty dome line over it
    const n=15;for(let i=0;i<=n;i++){const f=i/n,t=(1.02+f*.96)*Math.PI,k=1+(i%2?.06:-.02);A.push([-b.rx*.04+Math.cos(t)*rx*k,cy+Math.sin(t)*ry*k])}}
  else if(s.bellyFl){// v2.21 art fix (new spec field bellyFl: the bernese): a dark fluffy coat shows the bulge as a coat-coloured tummy under the body with a tufty ink line;
    // the fill is the tufty line closed over the top of the oval, so it never pokes past its line
    const n=14;for(let i=0;i<=n;i++){const t=(.17+i/n*.66)*Math.PI,k=1+(i%2?.07:-.02);A.push([-b.rx*.04+Math.cos(t)*rx*k,cy+Math.sin(t)*ry*k])}
    E.length=0;A.forEach(q=>E.push(q));for(let i=1;i<10;i++){const t=(.83+i/10*1.34)*Math.PI;E.push([-b.rx*.04+Math.cos(t)*rx,cy+Math.sin(t)*ry])}}
  else for(let i=0;i<=8;i++){const t=(.17+i/8*.66)*Math.PI;A.push([-b.rx*.04+Math.cos(t)*rx,cy+Math.sin(t)*ry])}
  h.shape(E.map(B).map(cl),fl?mix(s.col,'#FFFFFF',.22):(s.bellyK&&s[s.bellyK])||s.col,{noline:1,ox:0,oy:0,sc:1});h.line(A.map(B).map(cl),fl?h.LW*.75:h.LW,INK,fl?1.4:.9)
  if(s.bellyFl)[.3,.5,.7].forEach((f,i)=>{const t=f*Math.PI,x=-b.rx*.04+Math.cos(t)*rx*.72,y=cy+Math.sin(t)*ry*.72;h.line([[x-4,y-2],[x-1.5,y+2],[x+1,y-2],[x+3.5,y+2]].map(B).map(cl),2.2,mix(s.col,W,.3),.4)})}
function glitter(h,s,M,k,head){// glitter flecks on the coat: own rng, so nothing else moves
  const r=rng(hashS('glit'+(s.name||'')+head)+k*31),rx=head?s.head.rx:s.body.rx,ry=head?s.head.ry:s.body.ry,n=head?2:5;let d='',g='';
  for(let i=0;i<n;i++){const a=r()*Math.PI*2,rr=.25+r()*.5,p=M([Math.cos(a)*rx*rr,Math.sin(a)*ry*rr*(head?.6:1)-(head?ry*.35:0)]),z=2.2+r()*1.6;if(isNaN(p[0]))return;
    if(i%2)g+=`M${R1(p[0])} ${R1(p[1]-z)}L${R1(p[0]+z*.3)} ${R1(p[1]-z*.3)}L${R1(p[0]+z)} ${R1(p[1])}L${R1(p[0]+z*.3)} ${R1(p[1]+z*.3)}L${R1(p[0])} ${R1(p[1]+z)}L${R1(p[0]-z*.3)} ${R1(p[1]+z*.3)}L${R1(p[0]-z)} ${R1(p[1])}L${R1(p[0]-z*.3)} ${R1(p[1]-z*.3)}Z`;
    else d+=`M${R1(p[0]-z)} ${R1(p[1])}L${R1(p[0]+z)} ${R1(p[1])}M${R1(p[0])} ${R1(p[1]-z)}L${R1(p[0])} ${R1(p[1]+z)}`}
  h.acc.push(`<path class="pa-d-glit" d="${g}" fill="#FFE14D" stroke="#fff" stroke-width=".8"/><path class="pa-d-glit" d="${d}" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>`)}
// 3-5 crayon stars around the dog (canvas coords), twinkling by CSS
function stars(seed,bx,n0,sz){
  const r=rng(seed),w=bx[2]-bx[0],ht=bx[3]-bx[1],cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const spots=[[bx[0]-2,bx[1]+ht*.22],[bx[2]+2,bx[1]+ht*.12],[bx[0]+w*.42,bx[1]-6],[bx[2]+4,bx[1]+ht*.62],[bx[0]-4,bx[1]+ht*.7]];
  const n=n0||3+Math.floor(r()*3),cols=['#FFE14D','#FFF3A0','#FF9EC8','#FFE14D','#9EE6FF'];let o='';
  for(let i=0;i<n;i++){const sp=spots[i],x=cl(sp[0]+(r()-.5)*10,10,230),y=cl(sp[1]+(r()-.5)*8,10,176),z=(sz||8)+r()*4,P=[];
    for(let j=0;j<8;j++){const a=j/8*Math.PI*2-Math.PI/2,rr=(j%2?z*.36:z)*(1+(r()-.5)*.25);P.push([x+Math.cos(a)*rr+(r()-.5)*1.2,y+Math.sin(a)*rr+(r()-.5)*1.2])}
    const d='M'+P.map(p=>R1(p[0])+' '+R1(p[1])).join('L')+'Z';
    o+=`<g class="pa-d-tw" style="animation-delay:-${(r()*1.6).toFixed(2)}s"><path d="${d}" fill="${cols[i]}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M${R1(x-z*.25)} ${R1(y-z*.2)}l${R1(z*.12)} ${R1(-z*.25)}" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></g>`}
  return `<g class="pa-d-spk">${o}</g>`}

/* ---------- one complete redraw ---------- */
/* ---------- v2.13 face expressions (V213.md section 3) ----------
   PA.dog(key,{pose,expr}) / PA.dogHead(key,{expr}): expr is one of EXPR_LIST. No expr (or one not ok for the pose, or a newborn) = the old render, byte for byte.
   An entry: { ok: /pose regex/ (the poses it may show on; absent = every pose),
     pose(s,L,k)   optional: changes the frame's layout before anything is drawn (a small head tilt, chin up, ears); keep it small so the head stays on the neck,
     pre(s,LX,k)   optional: changes LX (a copy of L with its own LX.face) for the face pass only: LX.face.eyes / mouth / brow, LX.blush, LX.tear stays 0,
     eye(h,s,LX,x,y,r,i,bc)  optional: draws eye i (0 = far, 1 = near) itself at canvas (x,y), radius r, bc = light brow colour on dark heads; return true when drawn,
     mouth(h,s,LX,M,sf,N)    optional: draws the mouth itself (M maps nose-local px, sf = head scale); return true when drawn,
     face(h,s,LX,HT)          optional: extras over the face (cheeks, a puff, a drop of bath water), still under glasses, hats and the front ears,
     fx(h,s,L,B,HT)           optional: marks round the dog on the top layer (a ?, sparkles, speed lines); not drawn by dogHead }
   The face is drawn again on its own kit (exSub), so every other layer keeps its crayon wobble whether an expression is on or off. */
const EXPR_LIST=['sleepy','surprised','curious','hearts','proud','guilty','sneeze','blep','zoomies','pout','dreamy','wow','wink','yum'];
const EX_AWAKE=/^(idle|happy|pet|walk|jump|sit|crouch|shake|cold|hot|dig|beg|paw|down|dance|bow|scratch|sniff|dirty)$/;
const EXPR={};EXPR_LIST.forEach(n=>{EXPR[n]={ok:EX_AWAKE}});// placeholders until ART A / ART B fill them in
function exOk(n,pose,age){const X=typeof n==='string'&&Object.prototype.hasOwnProperty.call(EXPR,n)?EXPR[n]:null;return X&&age!=='newborn'&&(!X.ok||X.ok.test(pose))?n:null}
function exSub(h,sd,fn){const g=kit(rng(sd>>>0));g.setJ(h.getJ());g.cy=h.cy;fn(g);g.acc.forEach(a=>h.acc.push(a));g.texts.forEach(t=>h.texts.push(t));for(let i=0;i<2;i++){h.bb[i]=Math.min(h.bb[i],g.bb[i]);h.bb[i+2]=Math.max(h.bb[i+2],g.bb[i+2])}}
function exFace(h,s,L,HT,X,k,xa,seed){// drop the face just drawn (h's random stream has already moved past it), draw the expression's face on its own kit
  const pb=h.bb.slice();// the plain face's box: the fit stays where it was, so a dog never changes size when a face starts
  h.acc.length=xa[0];h.texts.length=xa[1];for(let i=0;i<4;i++)h.bb[i]=xa[2][i];
  const LX=Object.assign({},L,{face:{...L.face},ex:X}),ff=(s.mixHead?SP[s.mixHead]:s).faceFn;if(X.pre)X.pre(s,LX,k);
  exSub(h,seed*5+k*977+11,g=>{drawFace(g,s,LX,HT);if(ff)ff(g,s,LX,HT,0);if(X.face)X.face(g,s,LX,HT)});
  for(let i=0;i<4;i++)h.bb[i]=pb[i];
}
/* ---------- v2.13 expressions: ART A (sleepy, surprised, curious, hearts, proud, guilty, sneeze) ---------- */
// XA: ART A helpers. Lines on the face use the light brow colour on any dark head (bc, or a pale crayon when the breed has none).
// fx marks stay inside the canvas and leave the fit box alone (exSub would merge their bounds), so an expression never shrinks or moves the dog.
const XA={
  c:(s,bc)=>bc||(lum(s.hcol)<.32?'#CFC6C0':INK),
  eyes:(s,L)=>{const f=L.face,hx=s.head.rx,hy=s.head.ry,e0=f.e0||[-.1,-.04],e1=f.e1||[.42,-.1],HT=T(L.hT);return[HT([hx*e0[0],hy*e0[1]]),HT([hx*e1[0],hy*e1[1]])]},
  white:(h,x,y,rx,ry)=>h.shape(circ(x,y,rx,ry||rx*1.05,12),W,{ox:0,oy:0,sc:1,w:2.3,amp:.45,closed:1,famp:.25}),
  pupil:(h,s,i,x,y,p)=>{const ir=s.irises?s.irises[i]:s.iris;if(ir){h.dot(x,y,p*1.2,p*1.26,ir);h.dot(x,y,p*.6,p*.63)}else h.dot(x,y,p,p*1.05)},
  up:(L,a)=>a[L.k||0]||0,
  cl:(x,y,w,ht)=>[Math.max(6,Math.min(x,234-w)),Math.max(ht+5,y)],
  text:(h,t,x,y,z,rt,b)=>{const q=XA.cl(x,y,z*.7*t.length,z);if(!b)return h.text(t,q[0],q[1],z,INK,rt);// b: bold, the hand font laid down three times a hair apart (text stays readable when the dog faces left)
    const x0=q[0]+h.J(1.2),y0=q[1]+h.J(1),r0=rt+h.J(3),d=Math.max(.7,z*.035),e=Math.max(1.5,z*.085),P=(o,col)=>h.texts.push({s:t,x:x0+o[0],y:y0+o[1],size:z,col,rt:r0});
    [[-e,0],[e+d,0],[d*.5,-e],[d*.5,e+d],[-e*.7,-e*.7],[e*.7+d,-e*.7],[-e*.7,e*.7+d],[e*.7+d,e*.7+d]].forEach(o=>P(o,XA.paper));// a paper-coloured rim, so the word reads on any coat, ear or hat
    [[0,0],[d,0],[d*.5,d]].forEach(o=>P(o,INK));h.tr(x0-2,y0-z);h.tr(x0+z*.7*t.length,y0+4)},
  paper:'#FBF5E8',
  // where a word goes by the face, clear of the head, ears and hat brims: in front of the head front or the nose (whichever is further), at nose level (lv 0)
  // or above it (lv 1); when that runs off the canvas, under the nose instead. Returns the word's bottom left.
  say(s,HT,t,z,lv,u){const hx=s.head.rx,hy=s.head.ry,n=HT(noseLocal(s)),f=HT([hx*1.05,lv?-hy*.85:hy*.1]),w=z*.62*t.length,x=Math.max(f[0],n[0])+5;
    if(x+w<=236)return[x,(lv?Math.min(f[1],n[1]-16):n[1]+z*.45)-u];const ch=Math.max(HT([hx*.3,hy*1.02])[1],n[1]+hx*.85);
    if(ch+z*.8<=GY-4)return[n[0]-w*.5,ch+z*.8-u];return[236-w,Math.min(HT([hx*1.05,-hy*.85])[1],n[1]-16)-u]},// under the chin and the tongue; no room there (a bow): up over the muzzle
  star:(cx,cy,R)=>{const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?R*.45:R;p.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr])}return p},
  fr:(s,HT,dy)=>HT([s.head.rx*1.15,-s.head.ry*dy]),// a spot in front of the face, clear of the ears and hats
  // a crayon "!" drawn as thick marks (bolder than the hand font at game size, and it reads the same when the dog faces left); (x,y) = bottom left, z = height, kept inside the canvas
  bang(h,x,y,z,a){const q=XA.cl(x,y,z*.62,z),o=[q[0],q[1]],m=P=>P.map(p=>{const r2=rot([p[0]*z,p[1]*z],a||0);return[o[0]+r2[0],o[1]+r2[1]]}),w=Math.max(2.6,z*.13);
    h.shape(m([[.06,-1],[.3,-1],[.22,-.32],[.14,-.32]]),INK,{w:w*.6,ox:0,oy:0,sc:1,closed:1,amp:.4});const d=m([[.18,-.08]])[0];h.dot(d[0],d[1],z*.09,z*.09)},
  tilt:(s,L,da)=>{const q=[-s.head.rx*.2,s.head.ry*.35],p0=T(L.hT)(q);L.hT.a+=da;const p1=T(L.hT)(q);L.hT.x+=p0[0]-p1[0];L.hT.y+=p0[1]-p1[1];if(da>0)L.neckT=1},// turn the head about its neck join, so it stays on the body; a forward tip draws the neck tube too
  free:g=>{g.bb[0]=g.bb[1]=1e9;g.bb[2]=g.bb[3]=-1e9},// the fx marks do not count for the fit
  mouth:(s,keep)=>s.face.grinA||s.face.mouth==='sammy'||(keep&&s.face.mouth==='grin')
};
// sleepy: heavy half-lids over the lower half of each eye, a small yawn "o", a tiny "z" drifting up
EXPR.sleepy={ok:/^(idle|sit|down|walk|crouch|dirty)$/,
  pose(s,L){XA.tilt(s,L,4)},
  pre(s,LX){LX.face.eyes='down'},
  eye(h,s,L,x,y,r,i,bc){const c=XA.c(s,bc),o=i?1:-1,y0=y+r*.28,P=[];for(let j=0;j<=8;j++){const a=.28+j/8*(Math.PI-.56);P.push([x+Math.cos(a)*r,y+Math.sin(a)*r*1.05])}
    h.shape(P,W,{ox:0,oy:0,sc:1,w:2.3,amp:.45,closed:1,famp:.25});XA.pupil(h,s,i,x+r*.05,y+r*.66,r*.33);
    h.line([[x-o*r*1.2,y0+r*.05],[x+o*r*.1,y0-r*.2],[x+o*r*1.25,y0+r*.2]],4.6,c);h.line([[x-r*.7,y+r*1.45],[x,y+r*1.62],[x+r*.7,y+r*1.45]],1.8,c,.3);return true},
  mouth(h,s,L,M){const z=[1,1.2,1.1][L.k||0];h.shape(circ(-4,13,4.4*z,5.6*z,9).map(q=>M(q)),'#7A1F2E',{w:2.8,ox:0,oy:0,sc:1,closed:1});const p=M([-4,13+3.6*z]);h.dot(p[0],p[1]-1,2.4*z,1.5*z,'#FF6F9A');return true},
  fx(h,s,L,B,HT){const hx=s.head.rx,hy=s.head.ry,c=HT([hx*1.1,-hy*.6]),u=XA.up(L,[0,4,8]);XA.text(h,'z',c[0]+6,c[1]-u,17,-10,1);XA.text(h,'Z',c[0]+16,c[1]-14-u*.6,22,-14,1);XA.free(h)}};
// surprised: big round eyes with small pupils, brows up high, a small "o" mouth, a "!"
EXPR.surprised={ok:/^(idle|sit|walk|jump|sniff|dig|crouch|down|paw|beg|dirty|bow)$/,
  pose(s,L){if(L.ears==='norm')L.ears='perk'},
  pre(s,LX){LX.face.eyes='x'},// 'x': the breed's faceFn leaves the eyes alone (no chow lids, no eye rings) so the big eyes show
  eye(h,s,L,x,y,r,i,bc){const c=XA.c(s,bc),E=XA.eyes(s,L),d=Math.hypot(E[1][0]-E[0][0],E[1][1]-E[0][1]),g=Math.min(Math.max(r*.32,2.2),Math.max(.6,(d-s.eyes[0]-s.eyes[1])/2+1.4)),R=r+g,yc=y-g*.35;
    XA.white(h,x,yc,R,R*1.08);XA.pupil(h,s,i,x+r*.06,yc+r*.04,Math.max(1.5,r*.27));
    h.line([[x-R*.95,yc-R-2],[x,yc-R-5.5],[x+R*.95,yc-R-2]],3.2,c);return true},
  mouth(h,s,L,M){const z=[1,1.15,1.05][L.k||0];h.shape(circ(-3,13,4*z,5.4*z,9).map(q=>M(q)),'#7A1F2E',{w:3,ox:0,oy:0,sc:1,closed:1});return true},
  fx(h,s,L,B,HT){const c=XA.fr(s,HT,.45),u=XA.up(L,[0,3,1]);XA.bang(h,c[0]+4,c[1]-u,26,10);XA.bang(h,c[0]+15,c[1]-4-u,19,24);XA.free(h)}};
// curious: head tilted, the near brow up, the far eye a touch squinty, eyes up and forward, a small "hm", a crayon "?"
EXPR.curious={ok:/^(idle|sit|walk|sniff|down|crouch|beg|paw|dig|bow|dirty)$/,
  pose(s,L){if(/^(idle|sit|walk|down|paw|beg|dirty)$/.test(L.pose))XA.tilt(s,L,9);if(L.ears==='norm')L.ears='perk'},
  pre(s,LX){LX.face.eyes='x'},
  eye(h,s,L,x,y,r,i,bc){const c=XA.c(s,bc),R=r*(i?1.12:.95),pr=(s.face.pupil||.57)*r;XA.white(h,x,y,R);XA.pupil(h,s,i,x+R*.24,y-R*.2,pr);h.dot(x+R*.24-pr*.35,y-R*.2-pr*.45,pr*.35,pr*.35,W);
    if(i)h.line([[x-R*1.15,y-R*1.5],[x,y-R*2.3],[x+R*1.2,y-R*1.7]],3.2,c);else h.line([[x-R*1.2,y-R*1.15],[x+R*1.2,y-R*1.35]],3.4,c);return true},
  mouth(h,s,L,M){if(XA.mouth(s))return false;h.line([[-16,9],[-11,11],[-6,9],[-2,10.5]].map(M),3.4);return true},
  fx(h,s,L,B,HT){const c=XA.fr(s,HT,.5),u=XA.up(L,[0,3,1]);XA.text(h,'?',c[0]+4,c[1]-u,36,12,1);XA.free(h)}};
// hearts: pink heart eyes, blush, a happy open mouth, little hearts floating up
EXPR.hearts={ok:/^(idle|pet|sit|happy|down|beg|paw|walk|dance|bow|scratch)$/,
  pre(s,LX){LX.face.eyes='happy';LX.blush=1;if(!XA.mouth(s,1))LX.face.mouth='tongue'},
  eye(h,s,L,x,y,r){const z=Math.max(5.8,r*1.08,s.head.rx*.2),yc=y-z*.17;
    if(lum(s.hcol)<.32){const P=[];for(let j=0;j<16;j++){const t=j/16*Math.PI*2;P.push([x+z*1.3*Math.pow(Math.sin(t),3),yc-z*.081*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))])}h.shape(P,'#FFE3EC',{noline:1,ox:0,oy:0,sc:1})}// a pale rim on a dark head
    h.heart(x,yc,z,'#FF4F7B');h.dot(x-z*.42,y-z*.42,z*.16,z*.16,W);return true},
  fx(h,s,L,B,HT){if(L.hearts||L.hope)return;const hx=s.head.rx,hy=s.head.ry,c=HT([0,0]),u=XA.up(L,[0,5,10]),a=XA.cl(c[0]-hx*1.25,c[1]-hy*1.15-u,8,8),b=XA.cl(c[0]+hx*.95,c[1]-hy*1.5-u*.6,6,8);
    h.heart(a[0],a[1],7,'#FF4F7B');h.heart(b[0],b[1],5,'#FF8FB1');XA.free(h)}};
// proud: chin up, eyes shut in happy arcs, a smug smile, a little "ta-da" star
EXPR.proud={ok:/^(idle|sit|happy|paw|bow|dance|walk|beg|dirty|dig)$/,
  pose(s,L){if(/^(idle|sit|happy|paw|walk|beg|dirty)$/.test(L.pose))XA.tilt(s,L,-8);if(L.ears==='norm')L.ears='perk'},
  pre(s,LX){LX.face.eyes='happy';if(!XA.mouth(s,1))LX.face.mouth='smirk'},
  eye(h,s,L,x,y,r,i,bc){const c=XA.c(s,bc);h.line([[x-r*1.05,y+r*.3],[x,y-r*.6],[x+r*1.05,y+r*.3]],4.4,c);if(i)h.line([[x-r*.9,y-r*1.75],[x+r*1.1,y-r*2.15]],3,c);return true},
  fx(h,s,L,B,HT){const c=XA.fr(s,HT,.75),n=HT(noseLocal(s)),u=XA.up(L,[0,3,5]),x=Math.max(c[0],n[0]+2)+13,q=XA.cl(x,Math.min(c[1],n[1]-14)-u-Math.max(0,x-214)*1.1,20,14);// no room in front of a long muzzle: the star goes up over it
    h.shape(XA.star(q[0],q[1],12),'#FFD23F',{w:3,ox:0,oy:0,sc:1,closed:1,amp:.5,step:6});h.shape(XA.star(q[0]+17,q[1]+9,6),'#FFE57A',{w:2.4,ox:0,oy:0,sc:1,closed:1,amp:.4,step:5});
    [[15,-10,21,-15],[-15,-9,-21,-13],[3,-17,4,-23]].forEach(o=>h.line([[q[0]+o[0],q[1]+o[1]],[q[0]+o[2],q[1]+o[3]]],2.4,PEN));
    XA.text(h,'ta-da!',q[0]-8,q[1]-20,18,-8,1);XA.free(h)}};
// guilty: side-eyes under a low lid, soft worried brows, a sheepish wavy smile, a crumb of dirt on the nose, a small "oops"
EXPR.guilty={ok:/^(idle|sit|dig|down|crouch|dirty|walk|sniff)$/,
  pose(s,L){if(/^(norm|perk)$/.test(L.ears)&&/^(prick|tall|giant|bat|semi)$/.test(s.ears))L.ears='flat';if(/^(idle|sit|walk|dirty|down)$/.test(L.pose))XA.tilt(s,L,4)},// ears back (the standing ones; drop ears already hang)
  pre(s,LX){LX.face.eyes='x'},
  eye(h,s,L,x,y,r,i,bc){const c=XA.c(s,bc),pr=(s.face.pupil||.57)*r*.85,inner=i===0?1:-1,R=r*1.05;XA.white(h,x,y,R);XA.pupil(h,s,i,x-R*.42,y-R*.22,pr);h.dot(x-R*.42-pr*.3,y-R*.22-pr*.4,pr*.3,pr*.3,W);
    h.line([[x-R*1.15,y-R*1.3-(inner<0?R*.75:0)],[x+R*1.15,y-R*1.3-(inner>0?R*.75:0)]],3,c);return true},
  mouth(h,s,L,M){h.line([[-17,8],[-13,11],[-9,8.5],[-5,11],[-1,8.5],[3,5.5]].map(M),3.4);[[-2,-5,1.9],[3,-3,1.5],[-20,12,1.6]].forEach(q=>{const p=M([q[0],q[1]]),z=q[2]*s.head.rx/33;h.dot(p[0],p[1],z+.6,z,'#9A6A3E')});return true},
  fx(h,s,L,B,HT){const q=XA.say(s,HT,'oops',19,0,XA.up(L,[0,2,1]));XA.text(h,'oops',q[0],q[1],19,-6,1);XA.free(h)}};
// sneeze: eyes squeezed shut > <, a scrunched nose, an open "achoo" mouth, a puff with a flower and bubbles, "achoo!"
EXPR.sneeze={ok:/^(idle|sit|sniff|walk|down|dig|dirty|paw|crouch)$/,
  pose(s,L){if(/^(idle|sit|walk|down|paw|dirty)$/.test(L.pose))XA.tilt(s,L,5)},
  pre(s,LX){LX.face.eyes='closed'},
  eye(h,s,L,x,y,r,i,bc){const c=XA.c(s,bc),d=i?-1:1;h.line([[x-d*r*.95,y-r*.8],[x+d*r*.8,y],[x-d*r*.95,y+r*.8]],3.9,c);return true},
  mouth(h,s,L,M){const c=XA.c(s);[0,1,2].forEach(j=>h.line([[-7-j*5,-6],[-5-j*5,-9.5],[-3-j*5,-6]].map(M),2.2,c,.3));
    h.shape([[-16,5],[3,4],[0,15],[-12,16]].map(M),'#7A1F2E',{w:3.2,ox:0,oy:0,sc:1});h.shape([[-11,12],[-2,11.5],[-3,15],[-10,15]].map(M),'#FF6F9A',{noline:1,ox:0,oy:0});return true},
  fx(h,s,L,B,HT){const hx=s.head.rx,hy=s.head.ry,n=HT(noseLocal(s)),z=[.9,1.1,1][L.k||0],px=Math.min(Math.max(n[0]+8,HT([hx*.98,hy*.15])[0]+2),200),py=Math.max(30,Math.min(n[1]+2,GY-16));
    h.shape(scallop(px+11,py,14*z,10*z,6,.28),'#F2FAFF',{w:2.8,ox:0,oy:0,sc:1,closed:1,amp:.6,step:5});
    const f=[px+24,py-13];[0,1,2,3,4].forEach(j=>{const a=j*1.2566+.3;h.dot(f[0]+Math.cos(a)*4,f[1]+Math.sin(a)*4,3,3,'#FF8FB1')});h.dot(f[0],f[1],2.2,2.2,'#FFD23F');
    [[px+27,py+9,3.4],[px+5,py-14,2.6],[px+32,py-1,2]].forEach(b=>h.shape(circ(b[0],b[1],b[2]*z,b[2]*z,8),W,{w:1.8,ox:0,oy:0,sc:1,closed:1,amp:.3}));
    const t=HT([hx*.25,-hy*1.25]);XA.text(h,'achoo!',t[0]-30,t[1]-XA.up(L,[0,3,1]),18,-8,1);XA.free(h)}};
/* ---------- ART A end ---------- */
/* ---------- v2.13 expressions: ART B (blep, zoomies, pout, dreamy, wow, wink, yum) ---------- */
// Helpers are xb-prefixed. Tongues use the pose palette (#FF6F9A / #C9406A), so the chow's faceFn still turns them blue-black. An eye hook that draws
// the whole eye sets LX.face.eyes='x' in pre: drawFace skips its brow, and the chow lids and the dark-coat eye rings (faceFn) stay off that eye.
const XB_PK='#FF6F9A',XB_PKD='#C9406A',XB_MO='#7A1F2E',XB_DROP='#9EDCFF',XB_LIP='#F2849F',XB_YEL='#FFE14D';
function xbSurf(s){const f=s.face,c=f.snout===1?(f.snoutK&&s[f.snoutK])||s.light:f.snout===3?maskCol(s):s.hcol;return c||s.hcol}// the colour under the mouth
function xbLine(s){const c=xbSurf(s);return lum(c)<.3?mix(c,W,.62):INK}// the mouth line: ink, or a pale line on a dark muzzle
function xbEyeO(h,s,x,y,r,i,o){// an open eye drawn the way drawFace draws it, with its own size (k), pupil size (p) and look (lx, ly)
  const R=r*(o.k||1),pk=o.p||1,px=x+(o.lx||0)*R*.4,py=y+(o.ly||0)*R*.4,ir=s.irises?s.irises[i]:s.iris,pr=(s.face.pupil||.57)*pk;
  h.shape(circ(x,y,R,R*1.05,12),W,{ox:0,oy:0,sc:1,w:2.3,amp:.45,closed:1,famp:.25});
  if(ir){h.dot(px,py,R*.68*pk,R*.72*pk,ir);h.dot(px,py,R*.34*pk,R*.36*pk)}else h.dot(px,py,R*pr,R*(pr+.03));
  h.dot(px-R*.2*pk,py-R*.26*pk,R*.2*pk,R*.2*pk,W);h.dot(px+R*.2*pk,py+R*.22*pk,R*.09,R*.09,W)}
function xbEyeH(h,s,x,y,r,i,o){// a half-shut eye: the white under a thick lid line (o.up: lid height in r, o.lx: look, o.arc: a soft droopy lid, o.bc: line colour)
  const y0=y-r*(o.up||0),a0=Math.asin(Math.max(-.9,Math.min(.9,(y0-y)/r))),P=[];for(let j=0;j<=8;j++){const a=a0+(Math.PI-2*a0)*j/8;P.push([x+Math.cos(a)*r,y+Math.sin(a)*r*1.05])}
  h.shape(P,W,{ox:0,oy:0,sc:1,w:2.3,amp:.4,closed:1,famp:.2});
  const ir=s.irises?s.irises[i]:s.iris,pr=Math.min(r*.5,(y+r-y0)*.4),px=x+(o.lx||0)*r*.42,py=Math.min(y+r*.98-pr,(y0+y+r)/2+r*.08);
  if(ir){h.dot(px,py,pr*1.2,pr*1.15,ir);h.dot(px,py,pr*.6,pr*.6)}else h.dot(px,py,pr,pr*1.05);h.dot(px-pr*.4,py-pr*.3,pr*.34,pr*.34,W);
  if(o.arc)h.line([[x-r*1.2,y0+r*.32],[x-r*.55,y0-r*.08],[x+r*.55,y0-r*.08],[x+r*1.2,y0+r*.32]],3.8,o.bc);
  else h.line([[x-r*1.2,y0],[x+r*1.2,y0]],4,o.bc)}
function xbStar(h,x,y,z,n,fill,w){// a crude crayon star: n=5 a star, n=4 a sparkle
  const P=[];for(let j=0;j<n*2;j++){const a=j/(n*2)*Math.PI*2-Math.PI/2,rr=j%2?z*(n===4?.34:.46):z;P.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr])}
  h.shape(P,fill,{w:w||2.4,ox:0,oy:0,sc:1,closed:1,amp:.45,famp:.25,step:40})}
function xbBub(h,x,y,r){h.shape(circ(x,y,r,r,9),'#DDF3FF',{w:1.9,ox:0,oy:0,sc:1,closed:1,amp:.35,famp:.2});h.dot(x-r*.36,y-r*.36,r*.26,r*.22,W)}
const xbCl=(v,a,b)=>Math.max(a,Math.min(b,v));
const xbSay=(h,s,HT,w,up,k)=>{// a short crayon word by the face in the ART A bold hand: up = above the front of the head, else in front of the nose (XA.say)
  const q=XA.say(s,HT,w,18,up?1:0,[0,3,1][k||0]);XA.text(h,w,q[0],q[1],18,-8,1)};
// blep: a blank happy stare, the mouth shut and just the tip of the tongue poking out
EXPR.blep={ok:/^(idle|pet|walk|sit|down|paw|beg|bow|crouch|dirty)$/,
  pre(s,LX){LX.face.eyes=LX.face.eyes==='happy'?'happy':'open';LX.face.brow=0},
  mouth(h,s,L,M){h.shape([[-14,8],[1.6,8],[2.3,19],[-5.5,26],[-13.3,19]].map(M),XB_PK,{w:3.2,ox:0,oy:0,sc:1,closed:1});h.line([[-5.6,10],[-5.6,20]].map(M),2.4,XB_PKD);
    h.line([[-17,6],[-11,10],[-5.5,8.6],[0,10],[4.5,5.5]].map(M),3.8,xbLine(s));return true},
  fx(h,s,L,B,HT){xbSay(h,s,HT,'blep',0,L.k);XA.free(h)}};
// zoomies: huge eyes, the biggest open grin with the tongue flapping back, speed lines and dust behind
EXPR.zoomies={ok:/^(idle|happy|walk|jump|bow|dance)$/,
  pre(s,LX){LX.face.eyes='x'},
  eye(h,s,L,x,y,r,i,bc){bc=XA.c(s,bc);xbEyeO(h,s,x,y,r,i,{k:i?1.24:1.14,p:.66,lx:.6,ly:-.2});h.line([[x-r*.95,y-r*1.7],[x,y-r*2.15],[x+r*.95,y-r*1.8]],2.8,bc);return true},
  mouth(h,s,L,M){const w=[0,4,-3][L.k||0];
    h.shape([[-22,3],[-8,5.5],[7,1],[3,15],[-6,21],[-18,16]].map(M),XB_MO,{w:3.6,ox:0,oy:0,sc:1});
    const q=L.pose==='bow'?.5:1,T2=p=>M([p[0],12+(p[1]-12)*q]);// bowing: the head is near the ground, so the tongue flaps back, not down
    h.shape([[-16,12],[-7,15],[-15,26+w],[-28,29+w],[-33,22+w],[-24,16]].map(T2),XB_PK,{w:3,ox:0,oy:0,sc:1,closed:1});h.line([[-13,15],[-25,24+w]].map(T2),2.2,XB_PKD);
    h.line([[-19,4.5],[-18,9]].map(M),2.4,W);h.line([[3.5,2.5],[2.5,7]].map(M),2.4,W);return true},
  fx(h,s,L,B,HT){const b=s.body,k=L.k||0,o=[0,7,3][k],cl=v=>Math.max(6,v);
    [[-.6,24],[-.05,34],[.5,22]].forEach(q=>{const p=B([-b.rx*1.04,b.ry*q[0]]);h.line([[p[0]-6-o*.4,p[1]],[cl(p[0]-6-q[1]-o),p[1]+1]],3.2,PEN)});
    const ft=B([-b.rx*.75,b.ry]);[[0,0,6.5],[-12,-5,5],[-21,1,3.8]].forEach((c,j)=>{const x=cl(ft[0]-12+c[0]-o*.7),y=Math.min(GY-5,GY-6+c[1]);h.shape(circ(x,y,c[2]+(k===j?1.2:0),c[2]*.82,11,.12),'#F4ECDA',{w:2,ox:0,oy:0,sc:1,closed:1})});XA.free(h)}};
// pout: chin up, sulky half-lids glancing away, a puffed cheek, the lower lip pushed out, "hmph" (a comic sulk: the toy was taken)
EXPR.pout={ok:/^(idle|sit|down|crouch|dirty|beg)$/,
  pose(s,L){L.hT.a-=6},
  pre(s,LX){LX.face.eyes='x'},
  eye(h,s,L,x,y,r,i,bc){bc=XA.c(s,bc);xbEyeH(h,s,x,y,r,i,{up:.12,lx:-.65,bc});const o=i?-1:1;h.line([[x-o*r*1.15,y-r*1.4],[x+o*r*.2,y-r*1.6],[x+o*r*1.05,y-r*2.2]],2.8,bc);return true},// inner end up: a sulk
  mouth(h,s,L,M,sf){const S=xbSurf(s),c=M([-21,6]),R=9.5*sf,A=[];for(let j=0;j<=7;j++){const a=(70+j*25)*D2R;A.push([c[0]+Math.cos(a)*R,c[1]+Math.sin(a)*R*.9])}
    h.shape(circ(c[0],c[1],R,R*.9,12),mix(S,'#FF9EB5',.3),{noline:1,ox:0,oy:0,sc:1});h.line(A,3.2,INK,.5);h.line([[c[0]-R*.45,c[1]-R*.35],[c[0]-R*.1,c[1]-R*.55]],2.2,W,.2);
    h.shape([[-13,9.5],[-.5,9],[1.5,13.5],[-5,17.5],[-11.5,14.5]].map(M),XB_LIP,{w:3,ox:0,oy:0,sc:1,closed:1});
    h.line([[-17,13.5],[-13,9],[-6,7.5],[1,9]].map(M),3.6,xbLine(s));return true},
  fx(h,s,L,B,HT){const k=L.k||0,N=noseLocal(s),sf=s.head.rx/33,n=HT([N[0]+5*sf,N[1]]);
    [[-4,-3],[4,-1]].forEach(o=>h.line([[n[0]+4+k,n[1]+o[0]],[n[0]+11+k*2,n[1]+o[0]+o[1]]],2.2,PEN));xbSay(h,s,HT,'hmph',1,k);XA.free(h)}};
// dreamy: bath and brushing bliss, droopy content eyes, blush, a soft smile, bubbles floating up
EXPR.dreamy={ok:/^(idle|happy|pet|sit|down|shake|beg)$/,
  pre(s,LX){LX.face.eyes='x';LX.face.mouth='smile';LX.blush=1},
  eye(h,s,L,x,y,r,i,bc){bc=XA.c(s,bc);const R=Math.max(r,4.6);h.line([[x-R*1.15,y-R*.15],[x-R*.55,y+R*.42],[x+R*.55,y+R*.42],[x+R*1.15,y-R*.15]],4.2,bc);
    h.line([[x+R*1.05,y-R*.05],[x+R*1.6,y-R*.45]],2.4,bc,.3);h.line([[x+R*.75,y+R*.25],[x+R*1.25,y+R*.05]],2.2,bc,.3);return true},
  fx(h,s,L,B,HT){const k=L.k||0,hx=s.head.rx,hy=s.head.ry,c=HT([0,0]),up=[0,5,10][k],z=Math.max(.85,Math.min(1.25,hx/30));
    [[-1.3,-.95,8.5],[1.2,-1.25,7],[-.45,-1.75,5],[1.6,-.3,4.5],[-1.8,.2,5.5]].forEach((q,j)=>{const y=c[1]+q[1]*hy-up*(j%2?1:.6)-(j===k?3:0);xbBub(h,xbCl(c[0]+q[0]*hx,10,230),xbCl(y,10,GY-8),q[2]*z)});XA.free(h)}};
// wow: yellow star eyes, brows up, a big open "ooh" smile, chin up, sparkles round the head (a new place: Tokyo, Mt. Fuji)
EXPR.wow={ok:/^(idle|happy|walk|jump|sit|beg|paw|down)$/,
  pose(s,L){if(L.pose!=='jump')L.hT.a-=5},// chin up (not mid-jump: the head is at the top of the canvas there and would change the fit)
  pre(s,LX){LX.face.eyes='x'},
  eye(h,s,L,x,y,r,i,bc){bc=XA.c(s,bc);const z=Math.min(Math.max(r*1.5,7.5),s.head.rx*.38);xbStar(h,x,y,z,5,XB_YEL,2.6);h.line([[x-z*.42,y-z*.1],[x-z*.2,y-z*.4]],1.8,W,.2);
    h.line([[x-r*1.1,y-z-r*.9],[x,y-z-r*1.4],[x+r*1.1,y-z-r*.95]],2.8,bc);return true},
  mouth(h,s,L,M){h.shape([[-15,4],[-5,6],[4,3],[2,13],[-5,19],[-13,14.5]].map(M),XB_MO,{w:3.4,ox:0,oy:0,sc:1});h.shape([[-11,13.5],[-2,13.5],[-4,18],[-10,17.5]].map(M),XB_PK,{noline:1,ox:0,oy:0});return true},
  fx(h,s,L,B,HT){const k=L.k||0,hx=s.head.rx,hy=s.head.ry,c=HT([0,0]);
    [[-1.4,-.95,8],[1.3,-1.35,8.5],[0,-1.8,5.5],[1.65,.05,5.5]].forEach((q,j)=>{const z=q[2]*(j%3===k?1.25:.85);xbStar(h,xbCl(c[0]+q[0]*hx,12,228),xbCl(c[1]+q[1]*hy,12,GY-12),z,4,j%2?'#FFF3A0':XB_YEL,z<7?1.8:2.2)});XA.free(h)}};
// wink: the near eye shut in a squeezed arc with a lash, the far eye open under a raised brow, a cheeky grin, one glint by the wink
EXPR.wink={ok:/^(idle|sit|happy|paw|pet|walk|beg|bow|dance|down)$/,
  pre(s,LX){LX.face.eyes='x'},
  eye(h,s,L,x,y,r,i,bc){bc=XA.c(s,bc);
    if(i===1){const R=Math.max(r*1.1,5.6);h.line([[x-R*1.1,y+R*.2],[x-R*.3,y-R*.5],[x+R*.6,y-R*.3],[x+R*1.1,y+R*.25]],5.6,bc);h.line([[x+R*.95,y-R*.05],[x+R*1.6,y-R*.55]],2.6,bc,.3);
      h.line([[x-R*.8,y+R*.95],[x,y+R*1.15],[x+R*.8,y+R*.9]],2.4,bc,.3);return true}
    xbEyeO(h,s,x,y,r,i,{k:1.12,lx:.25,ly:-.05});h.line([[x-r*1.1,y-r*1.6],[x-r*.1,y-r*2.3],[x+r*1.1,y-r*1.9]],2.8,bc);return true},
  mouth(h,s,L,M){const c=xbLine(s);h.shape([[-16,5],[4,3.5],[1,12.5],[-5,15],[-12,12]].map(M),XB_MO,{w:3.2,ox:0,oy:0,sc:1});h.shape([[-10,11],[-1,10.5],[-2.5,14],[-8.5,14]].map(M),XB_PK,{noline:1,ox:0,oy:0});
    h.line([[-13.5,5],[-12.5,8.5]].map(M),2.4,W);h.line([[-20,1.5],[-16,5]].map(M),2.4,c,.3);h.line([[4,3.5],[8.5,-2.5]].map(M),3,c,.3);return true},
  fx(h,s,L,B,HT){const k=L.k||0,hx=s.head.rx,hy=s.head.ry,e=L.face.e1||[.42,-.1],r=s.eyes[1],p=HT([hx*e[0],hy*e[1]]),z=[12.5,15,11][k];
    xbStar(h,xbCl(p[0]+r*1.5+12,17,223),xbCl(p[1]-r*1.5-11,17,GY-17),z,4,XB_YEL,2.6);XA.free(h)}};
// yum: happy eyes, the tongue licking up round the front of the lip toward the nose, a drop of drool, "yum!"
EXPR.yum={ok:/^(idle|sit|beg|happy|paw|down|walk)$/,
  pre(s,LX){LX.face.eyes='happy'},
  mouth(h,s,L,M){const t=[0,2,-1.5][L.k||0];h.line([[-17,5],[-9,11],[0,9],[4,5]].map(M),3.8,xbLine(s));
    const Z=p=>M([2+(p[0]-2)*1.35,8+(p[1]-8)*1.35]),b0=h.bb.slice();h.shape([[-3,10],[5,8.5],[10.5,3.5+t],[12,-3+t],[8.5,-6.5+t],[5,-3+t*.5],[0,5]].map(Z),XB_PK,{w:3.2,ox:0,oy:0,sc:1,closed:1});h.line([[4,6.5],[8.5,-1.5+t]].map(Z),2.4,XB_PKD);b0.forEach((v,i)=>{h.bb[i]=v});// the curl stays out of the fit (a dog at the canvas edge keeps its size)
    if(!s.face.drool){const p=M([-14,12]);h.shape([[p[0],p[1]],[p[0]+3,p[1]+7],[p[0],p[1]+10],[p[0]-3,p[1]+7]],XB_DROP,{w:2,ox:0,oy:0,sc:1,closed:1})}return true},
  fx(h,s,L,B,HT){xbSay(h,s,HT,'yum!',1,L.k);XA.free(h)}};
/* ---------- ART B end ---------- */
/* ---------- rain (preview, art/rain-wet): PA.dog(key,{wet:true}) = the same dog, wet. No wet = the old render, byte for byte. ----------
   wetSpec: the coat a shade darker (every coat colour mixed a little toward a cool slate). bodyPts/headPts/drawRuff/drawPlume: fluff -> wetPts locks.
   wetFur: a few wet streaks down the fur and a pale shine on the back, inside the body or head outline. wetDrops: crayon raindrops sitting on the back
   and head, two falling off (they move down over the three frames and splash on the ground). dog(): a little puddle shine under the feet.
   Not wired yet. Wiring: dogOpts(d,o) (game/src/13_more_dogs.js) adds wet = outdoorsNow() && weatherNow()==='rain' && !hasRaincoat() (00_core.js);
   renderDog's cache key (03_yard.js) and the pack renders take it in; checkEnv (00_core.js) already redraws on a weather change. Preview shots: game/rain_yard_shot.js. */
const WET_C='#5A7A9A',WET_DROP='#9EDCFF',WET_RIM='#7FB3E0';
const wetC=c=>typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c)?mix(c,lum(c)<.3?'#161C26':WET_C,.13):c;// a shade darker (a dark coat toward ink, so it never turns paler)
// a kit that lays every colour a shade darker (white spotting and merle patches: their colours were fixed when the coat was made)
const wetH=h=>Object.assign({},h,{shape:(p,f,o)=>h.shape(p,f&&wetC(f),o),crayon:(rx,ry,M,c,n)=>h.crayon(rx,ry,M,wetC(c),n),line:(p,w,c,a)=>h.line(p,w,c&&c!==INK?wetC(c):c,a),dot:(x,y,rx,ry,f)=>h.dot(x,y,rx,ry,f&&wetC(f))});
function wetSpec(S0){const s=Object.assign({},S0),d=wetC;
  ['col','hcol','light','dark','ear','neckCol','tailTip','harl','bib','tan'].forEach(k=>{if(s[k])s[k]=d(s[k])});
  s.legs=Object.assign({},S0.legs);['col','sock','toe'].forEach(k=>{if(s.legs[k])s.legs[k]=d(s.legs[k])});
  if(S0.legs.cols){s.legs.cols={};Object.keys(S0.legs.cols).forEach(k=>{s.legs.cols[k]=d(S0.legs.cols[k])})}
  if(S0.pat)s.pat={body:(h,B,L)=>S0.pat.body(wetH(h),B,L),head:(h,HT,L)=>S0.pat.head(wetH(h),HT,L)};
  s.wet=1;return s}
function wetFur(h,s,M,head){// streaks that follow the fur down and back, and a wet shine; all well inside the outline (the part is open)
  const r=rng(hashS('wetf'+(s.name||'')+head)),rx=head?s.head.rx:s.body.rx,ry=head?s.head.ry:s.body.ry,c=head?s.hcol:s.col,lt=lum(c)>.45,
    K=lt?mix(c,'#35506E',.42):mix(c,W,.42),Sh=lt?W:mix(c,W,.62),y0=head?-.55:0,n=head?1:3;
  for(let i=0;i<n;i++){const x=head?-.42:-.5+i*.36+(r()-.5)*.08,y=head?-.5:-.6+(i%2)*.08,l=head?.3:.42+r()*.1,
    P=[[x,y],[x-.03,y+l*.35],[x+.02,y+l*.7],[x-.04,y+l]].map(q=>M([q[0]*rx,q[1]*ry]));h.line(P,head?1.9:2.2,K,.35)}
  const dk=lum(c)<.3,arc=(A,k,w)=>{const sp=[];for(let a=A[0];a<=A[1];a+=8){const t=a*D2R;sp.push(M([Math.cos(t)*rx*k,Math.sin(t)*ry*k*.94]))}h.line(sp,w,Sh,.3)};
  arc(head?[-150,-118]:[-128,-82],.66,(head?2:2.6)*(dk?1.3:1));// the wet shine; a dark coat gets a wider one and a second, so the wet reads on black
  if(dk)arc(head?[-160,-140]:[-150,-126],.44,head?1.8:2.2)}
function wetDrop(h,x,y,z,tilt){// one crayon raindrop: a round bottom and a point on top, inked, with a white glint inside
  const P=[];for(let i=0;i<=8;i++){const a=(-.12+i/8*1.24)*Math.PI;P.push([x+Math.cos(a)*z,y+Math.sin(a)*z])}P.push([x+(tilt||0)*z,y-z*1.95]);
  h.shape(P,WET_DROP,{w:2.1,step:30,ox:0,oy:0,sc:1,closed:1,amp:.35,famp:.2});h.dot(x-z*.32,y-z*.08,z*.26,z*.3,W)}
function wetDrops(h,s,L,B,HT,bp,hp,k,dryHead){
  const z=s.pup===2?4.4:s.pup?4.6:4.8,hc=HT([0,0]),hR=Math.max(s.head.rx,s.head.ry)*1.12,BP=dense(bp,true,3).map(B),HP=dense(hp,true,3).map(HT);
  const tops=(P,f,away)=>{const ys=P.map(p=>p[1]),y0=Math.min(...ys),y1=Math.max(...ys),c=P.filter(p=>p[1]<y0+(y1-y0)*f&&(!away||Math.hypot(p[0]-hc[0],p[1]-hc[1])>hR)).sort((a,b)=>a[0]-b[0]);return c};
  // sitting on the back (two, away from the head) and on the crown (one, toward the back of the skull)
  const bt=tops(BP,.24,1);[.18,.62].forEach((f,i)=>{const p=bt[Math.floor(f*(bt.length-1))];if(p)wetDrop(h,p[0],p[1]-z*.45,z*(i?.86:1),i?.15:-.1)});
  const ht=dryHead?[]:tops(HP,.16,0);{const p=ht[Math.floor(.5*(ht.length-1))];if(p)wetDrop(h,p[0],p[1]-z*.4,z*.82,.1)}
  // falling off: one from the chin (front, bottom of the head), one off the rump; frame k moves them down, the ground makes a little splash
  const chin=HP.reduce((a,p)=>p[0]+p[1]*1.4>a[0]+a[1]*1.4?p:a,HP[0]),rump=BP.reduce((a,p)=>p[0]-p[1]*.35<a[0]-a[1]*.35?p:a,BP[0]);
  [[chin,3,1],[rump,-4,0]].forEach(([p,dx,j])=>{if(!p)return;const kk=(k+j)%3,x=p[0]+dx*(1+kk*.5),y=p[1]+z*2.6+kk*9;
    if(y+z>GY-1){h.line([[x-7,GY-5],[x-3,GY-1]],1.9,WET_RIM,.2);h.line([[x+7,GY-5],[x+3,GY-1]],1.9,WET_RIM,.2);h.line([[x,GY-8],[x,GY-4]],1.9,WET_RIM,.2);return}
    wetDrop(h,x,y,z*.78,0);h.line([[x-1,y-z*2.6],[x-1,y-z*3.7]],1.7,WET_RIM,.2);h.line([[x+2.5,y-z*2.9],[x+2.5,y-z*3.6]],1.7,WET_RIM,.2)})}
function frame(key,s,pose,outfit,k,seed,ex){
  const h=kit(rng(seed+k*7717)),L=layout(s,pose,k);if(s.wet)h.wet=1;if(s.pup){h.setJ(s.pup===2?1.5:1.3);if(s.pup===2)newbornL(s,L)}const X=ex?EXPR[ex]:null;if(X&&X.pose)X.pose(s,L,k);if(pose==='rollover'||pose==='playdead')h.cy=GY+3;const _u=0,B=T(L.bT),HT=T(L.hT),hp=headPts(s),bp=bodyPts(s);
  const has=(slot)=>outfit&&outfit[slot]&&OUT[slot].includes(outfit[slot])?outfit[slot]:null;
  const body=has('body'),top=body&&TOP2[body]?body:null,neck=has('neck'),hat=top?null:has('head'),eyes=has('eyes'),feet=has('feet'),sheet=body==='Ghost Sheet'||body==='Trick-or-Treat Ghost';// v2.11.1: a costume with its own head piece (TOP2) drops the hat
  if(top==='Little Bat Costume'||top==='Dinosaur Hood'||top==='Polar Bear Hood'||top==='Penguin Suit'||top==='Flamingo Suit')L.hood=1;// the dog's own ears stay inside the bat hood
  if(hat==='Astronaut Helmet'){if(L.ears!=='flat')L.ears=/^(giant|bat|tall)$/.test(s.ears)?'sleep':'norm';L.earFit=Math.max(s.head.rx,s.head.ry)*1.38}
  if(hat==='Year of the Sheep Hood'){L.hood=1;if(body==='Ghost Sheet')L.ghost=1}// v2.8: flop ears stay inside the hood, the hood draws the prick ears itself
  if(feet&&pose!=='sleep'&&pose!=='playdead'&&s.pup!==2)L.feet=feet;// v2.24: shoes (outfit.feet), drawn on each leg by drawLegs and drawHaunch; none asleep or playing dead (its legs lie tucked on the body), none on a newborn
  if(body==='Superhero Cape')drawCape(h,s,L,B);
  if(body&&BACK2[body])BACK2[body](h,s,L,B);
  drawTail(h,s,L,B);
  if(body==='Tutu'){h._legSkip='NH';drawLegs(h,s,L);h._legSkip=0}else drawLegs(h,s,L);
  // neck: a short tube from the chest to the head, behind the body
  {const nb=B([s.body.rx*.62,-s.body.ry*.3]),nh=HT([-s.head.rx*.2,s.head.ry*.35]);if(L.pose==='eat'||L.pose==='jump'||L.pose==='sit'||L.pose==='sad'||s.neck||L.neckT)h.tube([nb,nh],s.head.rx*.7,s.neckCol||s.col)}
  h.shape(bp.map(B),s.col,{step:s.body.long?14:11,closed:s.bodyShut});h.part(1);h.crayon(s.body.rx,s.body.ry,B,s.col,s.body.long?16:12);
  if(s.expecting&&BELLY.test(pose)){h.part(0);drawBelly(h,s,L,B)}// the belly bulges past the body on purpose; the marks still keep to the body
  if(s.marks)s.marks(h,B,HT,s);
  if(s.pat)s.pat.body(h,B,L);
  if(s.spk)glitter(h,s,B,k,0);
  if(s.wet)wetFur(h,s,B,0);
  h.part(0);
  if(L.scrunch)[-.45,-.1,.25].forEach(x=>h.line([[s.body.rx*x,-s.body.ry*.85],[s.body.rx*(x+.06),0],[s.body.rx*x,s.body.ry*.85]].map(B),2.6));
  if(L.mud)drawMud(h,s,L,B,HT);
  if(body&&body!=='Superhero Cape'&&body!=='Tutu'&&!sheet)drawCoat(h,s,L,B,body);
  if(body==='Superhero Cape')drawCapeTie(h,s,L,B);
  drawHaunch(h,s,L,B);
  if(body==='Tutu')drawCoat(h,s,L,B,body);
  if(L.paw){h._legPass='raised';drawLegs(h,s,L);h._legPass='ground'}
  if(s.ruff&&!sheet)drawRuff(h,s,L,HT);
  if(neck&&RUFF2[neck]&&!sheet&&top!=='Trick-or-Treat Ghost')RUFF2[neck](h,s,L,HT);// v2.17.1: a mane worn round the face (Lion Mane)
  if(neck&&NECKB[neck]&&top!=='Trick-or-Treat Ghost'){const st=h.r.st();NECKB[neck](h,s,L,HT);h.r.st(st)}// v2.29: a Bond collar tucks behind a lowered head (the dog's stream handed back)
  if(s.ruff&&body&&WING_OVER[body])wingOver(h);// a back costume's near wing sits over the mane
  const hmk=top&&HM_OWN.has(top);if(hmk&&L.hood)L.hmHood=1;// v2.18.1: drawEars hands the stream on as the plain dog's ears would
  if(!sheet)drawEars(h,s,L,HT,false);
  if(s.topknot&&(!hat||NC_OPEN.has(hat))&&(!top||top==='Pumpkin Patch Suit')&&!(sheet&&s.topknot===3))drawTopknot(h,s,HT);// v2.12: the maltese and shihtzu tuft stays under the Ghost Sheet
  else if((hmk||KS_HAT.has(hat))&&s.topknot)hmPlain(h,()=>0,g=>drawTopknot(g,s,HT));// v2.24: and under the Bucket Hat// v2.18.1: the topknot stays under a market hat; the stream moves on as if it were drawn
  {const hf=s.hfluff===undefined?s.fluff:s.hfluff;h.shape(hp.map(HT),s.hcol,{step:hf?30:11,amp:hf?.8:1.2,closed:(s.mixHead?SP[s.mixHead]:s).headShut})};h.part(1);h.crayon(s.head.rx,s.head.ry*.6,p=>HT([p[0],p[1]-s.head.ry*.3]),s.hcol,6);
  if(s.headMarks)s.headMarks(h,HT,s);
  if(s.pat)s.pat.head(h,HT,L);
  if(s.spk)glitter(h,s,HT,k,1);
  if(s.wet)wetFur(h,s,HT,1);
  h.part(0);
  if(L.mud){const hx=s.head.rx,hy=s.head.ry;h.shape(circ(-hx*.45,-hy*.45,hx*.18,hy*.15,7,.2).map(HT),'#7A4A22',{noline:1,ox:0,oy:0})}
  const xa=X?[h.acc.length,h.texts.length,h.bb.slice()]:0;
  {const a0=h.acc.length;drawFace(h,s,L,HT);const ff=(s.mixHead?SP[s.mixHead]:s).faceFn;if(ff)ff(h,s,L,HT,a0)}// v2.12 ART B: the head breed's own face extras (new spec field faceFn)
  if(X)exFace(h,s,L,HT,X,k,xa,seed);
  if(eyes&&pose!=='sleep'&&!sheet)drawEyewear(h,s,L,HT,eyes);
  if(body==='Cozy Hoodie'&&/^(cold|sleep)$/.test(pose))drawHood(h,s,L,HT);
  if(!sheet)drawEars(h,s,L,HT,true);
  if(body==='Ghost Sheet'){drawGhost(h,s,L,B,HT);if(eyes&&pose!=='sleep')drawEyewear(h,s,L,HT,eyes)}
  if(neck&&top!=='Trick-or-Treat Ghost'){NC_MEDAL=!!(outfit&&outfit.charm==='Crayon Medal'&&!sheet);drawNeck(h,s,L,HT,neck);NC_MEDAL=0}// the Gold Chain Collar's medallion gives way to the charm
  if(hat)drawHat(h,s,L,HT,hat);
  else if(body==='Bumblebee Suit')HAT2.Antennae(h,s,L,HT);
  else if(body==='Pyjamas'&&outfit.sleepwear)HAT2.Nightcap(h,s,L,HT);
  if(top){TOP2[top](h,s,L,HT);if(top==='Trick-or-Treat Ghost'&&eyes&&pose!=='sleep')drawEyewear(h,s,L,HT,eyes)}
  if(outfit&&outfit.charm==='Crayon Medal'&&!sheet)drawMedalCharm(h,s,L,HT,neck);// v2.20: the only charm drawn on the dog
  if(s.wet)wetDrops(h,s,L,B,HT,bp,hp,k,hat==='Rain Hat'||hat==='Astronaut Helmet');
  drawFx(h,s,L,B,HT);
  if(X&&X.fx){h.acc.push('<g pointer-events="none">');exSub(h,seed*3+k*131+7,g=>X.fx(g,s,L,B,HT));h.acc.push('</g>')}// the marks round the dog never take a tap
  return {h,L};
}
// marks draw on both body and head; run them twice, once per layer (points mapped to NaN are skipped)
const NAN=()=>[NaN,NaN];
Object.keys(SP).forEach(k=>{const s=SP[k],m=s.marks;if(!m)return;s.marks=(h,B,HT,sp)=>m(h,B,NAN,sp);s.headMarks=(h,HT,sp)=>m(h,NAN,HT,sp)});

/* ---------- coat variants (v1.5A): recolour a breed spec; no coat = the original spec object ---------- */
const HEX=/^#[0-9a-fA-F]{6}$/,EYE={blue:'#3FA9F5',amber:'#E2A23A',brown:null};
function coated(key,coat,seed,S0){
  S0=S0||SP[key];if(!coat||typeof coat!=='object')return S0;
  if(S0.ownWhite&&!coat._own){const s1=coated(key,Object.assign({},coat,{white:0,_own:1}),seed,S0);S0.ownWhite(s1,+coat.white||0);return s1}// v2.21 ART B: the breed draws its own white (cavalier, jrt)
  const c=k=>HEX.test(coat[k]||'')?coat[k]:null,base=c('base'),light=c('light'),dark=c('dark'),white=+coat.white||0,merle=!!coat.merle;
  const s=Object.assign({},S0);s.legs=Object.assign({},S0.legs);
  if(key==='mutt'){// Pepper: white dog with base-coloured patches when piebald; otherwise a solid base dog
    const pc=base||S0.dark;if(white>=.6){s.dark=pc;s.legs.cols={NH:pc}}else{s.col=s.hcol=pc;s.dark=dark||pc;s.legs.cols=null;s.marks=null;s.headMarks=null}}
  else{if(base){s.col=s.hcol=base}
    if(light){s.light=light;if(S0.legs.col)s.legs.col=light;if(S0.legs.sock)s.legs.sock=light}
    if(dark&&S0.ear&&key!=='beagle')s.ear=dark;if(dark&&S0.dark)s.dark=dark;}
  if(coat.brindle)s.brindle=1;// v2.11 dane, mastiff: the brindle look (no other dog draws it)
  if(S0.tanHead&&light){if(S0.ear===S0.hcol)s.ear=light;s.hcol=light}// v2.12 yorkie: the head and ears are the coat's tan
  if(key==='dane'&&merle&&white>=.6){s.harl=base||'#2A2628';s.col=s.hcol='#FBF8F2';s.light=W}// v2.11 harlequin look: black merle patches on white
  const ey=coat.eyes;if(ey==='odd')s.irises=['#3FA9F5',null];else if(ey in EYE){s.iris=EYE[ey];s.irises=null}
  const R0=rng(hashS('coat'+key+String(seed==null?'':seed))),dots=[];
  const b=s.body,hd=s.head,Wt=W;
  // white spotting
  if(white>=.25&&!(key==='mutt'&&white>=.6)){if(!s.legs.sock&&!s.legs.col)s.legs.sock=Wt}
  if(white>=.6&&key!=='mutt'&&!s.harl){for(let i=0;i<3;i++)dots.push({w:1,b:1,x:(R0()-.5)*1.2,y:(R0()-.5)*.8,rx:.22+R0()*.18,ry:.45+R0()*.3});dots.push({w:1,h:1,x:-.4+R0()*.3,y:-.3+R0()*.2,rx:.38,ry:.42})}
  if(key==='mutt'&&white>=.6&&seed!=null){// reshuffle Pepper's patches per dog
    const sp=[];for(let i=0;i<3;i++)sp.push([(R0()-.5)*1.2,(R0()-.5)*.6,.2+R0()*.15,.45+R0()*.2]);const hp=[R0()>.5?.42:-.4,-.18,.42,.46];
    s.marks=(h,B,Hd,ss)=>{const K=ss.dark;sp.forEach(q=>h.shape(circ(b.rx*q[0],b.ry*q[1],b.rx*q[2],b.ry*q[3],10).map(B),K,{noline:1,ox:0,oy:0}));h.shape(circ(hd.rx*hp[0],hd.ry*hp[1],hd.rx*hp[2],hd.ry*hp[3],11).map(Hd),K,{noline:1,ox:0,oy:0})};
    s.headMarks=(h,HT,ss)=>s.marks(h,()=>[NaN,NaN],HT,ss)}
  // merle smudges: darker and lighter crayon patches over the base
  const sm=[];if(s.harl){for(let i=0;i<12;i++)sm.push({b:i<8,x:(R0()-.5)*1.4,y:(R0()-.5)*.9,rx:.12+R0()*.16,ry:.22+R0()*.3,col:i%4===3?mix(s.harl,W,.45):s.harl})}// torn black patches, a few grey
  else if(merle){const md=mix(s.col,'#2E2320',.45),ml=mix(s.col,'#FFFFFF',.5);for(let i=0;i<10;i++)sm.push({b:i<7,x:(R0()-.5)*1.3,y:(R0()-.5)*.9,rx:.13+R0()*.14,ry:.26+R0()*.28,col:i%2?ml:md})}
  if(white||merle){
    s.pat={
      body:(h,B,L)=>{
        if(white>=.25&&!(key==='mutt'&&white>=.6)){h.shape(circ(b.rx*.82,b.ry*.35,b.rx*.16,b.ry*.48,8).map(B),Wt,{noline:1,ox:0,oy:0});
          const tt=B([-b.rx*.86,-b.ry*.25]);}
        sm.filter(q=>q.b).forEach(q=>h.shape(circ(b.rx*q.x,b.ry*q.y,b.rx*q.rx,b.ry*q.ry,7,.25).map(B),q.col,{noline:1,ox:0,oy:0}));
        dots.filter(q=>q.b).forEach(q=>h.shape(circ(b.rx*q.x,b.ry*q.y,b.rx*q.rx,b.ry*q.ry,9,.2).map(B),Wt,{noline:1,ox:0,oy:0}));
        if(merle)h.crayon(b.rx,b.ry,B,mix(s.col,'#2E2320',.3),6)},
      head:(h,HT,L)=>{
        if(white>=.25&&!(key==='mutt'&&white>=.6))h.shape([[hd.rx*.12,-hd.ry*.98],[hd.rx*.3,-hd.ry*.98],[hd.rx*.34,hd.ry*.1],[hd.rx*.06,hd.ry*.1]].map(HT),Wt,{noline:1,ox:0,oy:0});
        sm.filter(q=>!q.b).forEach(q=>h.shape(circ(hd.rx*q.x*.7,hd.ry*q.y*.7-hd.ry*.2,hd.rx*q.rx*1.4,hd.ry*q.ry*.6,7,.25).map(HT),q.col,{noline:1,ox:0,oy:0}));
        dots.filter(q=>q.h).forEach(q=>h.shape(circ(hd.rx*q.x,hd.ry*q.y,hd.rx*q.rx,hd.ry*q.ry,9,.2).map(HT),Wt,{noline:1,ox:0,oy:0}))}
    };
    if(white>=.25)s.tailTip=Wt;
  }
  if(c('tan')&&(key==='collie'||key==='corgi')){s.tan=c('tan');if(key==='collie')s.legs.sock=s.tan;else s.legs.col=s.tan;s.legs.toe=Wt}// tan points (coat.tan, mods/genes.js TAN_ART): tan lower legs with white feet (the collie), tan legs with white feet (the corgi)
  if(S0.coatFn)S0.coatFn(s,coat,{white:+coat.white||0,merle,R:R0});// v2.21 ART A: a breed's own coat pass (new spec field coatFn: the aussie's merle and white trim)
  return s;
}
/* ---------- v2 looks: mixes, puppies, newborns (each returns a NEW spec; SP is never touched) ---------- */
function lookOf(o){const c=o&&o.coat&&typeof o.coat==='object'&&o.coat.look&&typeof o.coat.look==='object'?o.coat.look:{},m=o&&o.mix,cm=c.mix;
  const age=(o&&o.age)||c.age,head=(m&&typeof m==='object'?m.head:typeof m==='string'?m:null)||c.mixHead||(cm&&typeof cm==='object'?cm.head:null);
  return{age:age==='puppy'||age==='newborn'?age:null,head:head&&SP[head]?head:null,sparkle:!!((o&&o.sparkle)||c.sparkle),expecting:!!((o&&o.expecting)||c.expecting)}}
// head breed's skull, ears, muzzle and eyes on the body breed's body, legs and tail (coloured by the body palette)
function mixSpec(bk,hk){
  const B0=SP[bk],H0=SP[hk],s=Object.assign({},B0),hr=(B0.head.rx+H0.head.rx)/2/H0.head.rx,f=H0.face;
  s.head={x:B0.head.x-(f.snoutL?(f.snoutL-1)*H0.head.rx*hr*.35:f.snout?6:0)+(B0.face.snoutL?8:B0.face.snout?6:0),y:B0.head.y+(H0.ears==='giant'||H0.ears==='bat'?4:0),rx:H0.head.rx*hr,ry:H0.head.ry*hr};
  s.ears=H0.ears;s.eyes=H0.eyes.map(e=>e*Math.min(1.12,Math.max(.88,hr)));s.face=Object.assign({},f);
  if(f.snout&&!B0.face.snout){const sl=f.snoutL||1.5;s.face.snoutL=1+(sl-1)*.72;if(f.nose)s.face.nose=[1+(f.nose[0]-1)*.72,f.nose[1]]}// a mix blends the long muzzle a littles.iris=H0.iris;s.hfluff=!!H0.fluff;
  s.light=B0.light||H0.light;s.dark=B0.dark||H0.dark;s.hcol=B0.hcol;
  s.ear=H0.ear?(H0.ear===H0.dark?s.dark:mix(B0.col===W?'#E8D2B8':B0.col,PEN,.3)):undefined;
  s.marks=B0.marks;s.headMarks=H0.headMarks;s.mixHead=hk;
  if(NEWK.test(hk)||NEWK.test(bk)){// v2.5 keys only: the head breed brings its own head (fluff, iris, ear extras, topknot)
    s.hfluff=H0.hfluff===undefined?!!H0.fluff:!!H0.hfluff;s.iris=H0.iris;s.curlEar=H0.curlEar;s.topknot=H0.topknot;s.earS=H0.earS;s.earRound=H0.earRound;s.sqHead=H0.sqHead;
    if(H0.earIn||B0.earIn)s.earIn=H0.earIn;if(H0.earSwing||B0.earSwing)s.earSwing=H0.earSwing}// v2.12 art fix: the head breed's ear extras, never the body breed's
  return s;
}
// puppy (62%) and newborn (42%): drawn at adult scale with puppy proportions, then scaled down by pupScale in dog()
// PUPLEG: [share of the breed's own leg below the belly, + px, far-leg offset, walk swing, paw rx and lift (x leg width), least leg below the belly px]
var PUPLEG=[.38,2,16,.65,.62,.28,6.5];
function pupSpec(S0,age){
  const nb=age==='newborn',s=Object.assign({},S0),b=S0.body,hd=S0.head,lg=S0.legs,f=S0.face;
  const BK=b.long?(nb?.62:.72):(nb?.84:.9),HK=(nb?1.2:1.3)*(b.deep?1.18:1),legK=nb?.32:(b.deep?.56:.5),leg=GY-(b.y+b.ry*.42);
  s.body=Object.assign({},b,{rx:b.rx*BK,ry:b.ry*(b.deep?1.12:nb?1.08:1.04)});
  s.body.y=GY-s.body.ry*.42-leg*legK;s.body.x=b.x+(b.long?6:2);
  // puppy legs (owner, 7 Nov 2026: "the legs is bit weird"): legK of the hip height left 0-5 px of leg below the belly (none on the fluffy and
  // stocky breeds), so the paws sat in a pile under the body. A puppy (not a newborn) now shows a bit over half its breed's own leg below the belly.
  // Owner, 7 Nov 2026: stubby, but the paws never tuck back under a fluffy belly (golden, samoyed, chow): at least PUPLEG[6] px below its real outline.
  if(!nb){const lo=q=>Math.max(...bodyPts(q).map(p=>p[1])),bl=lo(s);s.body.y=Math.min(s.body.y,GY-bl-Math.max(PUPLEG[6],Math.min(s.body.ry,(GY-b.y-lo(S0))*PUPLEG[0]+PUPLEG[1])))}
  const rel=[hd.x-b.x,hd.y-b.y];
  s.head={rx:hd.rx*HK,ry:hd.ry*HK*(f.snoutL?1.12:1.04),x:s.body.x+rel[0]*(b.long?.62:.86)-(f.snout?hd.rx*.3:0),y:s.body.y+rel[1]*(b.deep?.62:.92)-hd.ry*(HK-1)*.55};
  s.legs=Object.assign({},lg,{h:lg.h*BK,f:lg.f*BK,w:lg.w*1.12});
  s.eyes=S0.eyes.map(e=>Math.min(e*HK*1.18,hd.rx*HK*.3));
  s.face=Object.assign({},f,{pupil:Math.min(.72,(f.pupil||.57)*1.12)});
  if(f.snout){const sl=f.snoutL||1.5;s.face.snoutL=1+(sl-1)*.45;if(f.nose)s.face.nose=[1+(f.nose[0]-1)*.45,f.nose[1]]}
  else if(f.nose)s.face.nose=[f.nose[0]*.92,f.nose[1]];
  s.tsc=(S0.tsc||1)*(nb?.5:.78);s.pup=nb?2:1;s.pupScale=nb?.5:.7;
  if(s.neck&&nb)s.neck=0;
  // centre the puppy on x=120 by its standing extents (tail root to nose)
  const l=s.body.x-s.body.rx-12,r=s.head.x+s.head.rx*(s.face.snoutL||1.05);s.pupDx=120-(l+r)/2;
  return s;
}
/* ---------- public API ---------- */
const POSES=['idle','happy','pet','eat','sleep','walk','jump','sit','sad','dirty','crouch','shake','cold','hot','dig','beg','squat','leglift','paw','down','rollover','playdead','speak','dance','bow','scratch','sniff','yawn','howl'];
const NBSLEEP=/^(sleep|sad|cold|hot|playdead|rollover|yawn|crouch|scratch|dirty|shake)$/;
function specFor(key,o){// the breed spec plus any v2 look; with no look this is exactly coated(key,coat,seed)
  const lk=lookOf(o),hk=lk.head&&lk.head!==key?lk.head:null,nu=!!(lk.age||hk||lk.sparkle||lk.expecting);
  if(!nu)return{s:coated(key,o&&o.coat,o&&o.seed),lk,nu};
  let S0=SP[key];if(hk)S0=mixSpec(key,hk);if(lk.age)S0=pupSpec(S0,lk.age);
  const s=Object.assign({},coated(key,o&&o.coat,o&&o.seed,S0));s.spk=lk.sparkle;s.expecting=lk.expecting&&lk.age!=='newborn';
  return{s,lk,nu};
}
function dog(key,o={}){
  key=SP[key]?key:'shiba';const SF=specFor(key,o),lk=SF.lk,s=o&&o.wet?wetSpec(SF.s):SF.s;
  let pose=POSES.includes(o.pose)?o.pose:'idle';const anim=o.anim!==false,nF=anim?3:1,left=o.facing==='left';
  if(lk.age==='newborn')pose=NBSLEEP.test(pose)?'sleep':'down';
  const ex=exOk(o.expr,pose,lk.age);// v2.13: a face expression over the pose (null = none: the render is exactly the old one)
  const seed=hashS('pa'+key+pose)*5+3;
  const fr=[];const bb=[1e9,1e9,-1e9,-1e9];
  DW_C=typeof o.dw==='string'&&DW_RE.test(o.dw)?o.dw:null;DW_L=left;// v2.36: the Doodle Bandana's page and the facing (read only by NECK2['Doodle Bandana'])
  for(let k=0;k<nF;k++){const f=frame(key,s,pose,o.outfit,k,seed,ex);fr.push(f);const b=f.h.bb;bb[0]=Math.min(bb[0],b[0]);bb[1]=Math.min(bb[1],b[1]);bb[2]=Math.max(bb[2],b[2]);bb[3]=Math.max(bb[3],b[3])}
  DW_C=null;
  // keep everything inside the canvas: shrink around the feet anchor if anything pokes out (puppies: scale to size first)
  const ps=s.pupScale||1,pdr=ps===1?0:(s.pupDx||0)*ps,pdx=left?-pdr:pdr,bx=ps===1?bb:[120+(bb[0]-120)*ps+pdr,GY+(bb[1]-GY)*ps,120+(bb[2]-120)*ps+pdr,GY+(bb[3]-GY)*ps];
  const m=3,sc=Math.min(1,(GY-m)/(GY-bx[1]),(120-m)/(120-bx[0]),(240-m-120)/(bx[2]-120),bx[3]>GY?(199.5-GY)/(bx[3]-GY):1),tot=sc*ps;
  const fit=tot<.999?` transform="translate(${pdx?R1(120+pdx*sc):120} ${GY}) scale(${tot.toFixed(3)}) translate(-120 -${GY})"`:'';
  const L0=fr[0].L,shx=pose==='sleep'?L0.bT.x+12:L0.bT.x+8,shw=(s.body.rx*(pose==='jump'?.7:1.15)+(pose==='sleep'?20:0));
  const shy=pose==='jump'?3.5:6;let hd='';for(let x=-shw+3;x<shw-2;x+=5.5){const t=x/shw,half=shy*Math.sqrt(Math.max(0,1-t*t));if(half<1)continue;hd+=`M${R1(shx+x)} ${R1(GY+1.5+half*.9)}l4 ${R1(-half*1.8)}`}
  const shadow=(s.wet&&pose!=='jump'?wetPuddle(shx,shw):'')+`<ellipse cx="${R1(shx)}" cy="${GY+1.5}" rx="${R1(shw)}" ry="${shy}" fill="${PEN}" opacity="${pose==='jump'?.06:.1}"/><path d="${hd}" stroke="${PEN}" stroke-width="1.3" stroke-linecap="round" opacity="${pose==='jump'?.25:.4}" fill="none"/>`;
  let frames='';
  fr.forEach((f,k)=>{
    const tx=f.h.texts.map(t=>{const x=left?240-t.x-t.size*.6*t.s.length:t.x;return `<text x="${R1(x)}" y="${R1(t.y)}" transform="rotate(${R1(left?-t.rt:t.rt)} ${R1(x)} ${R1(t.y)})" font-family="'Gloria Hallelujah',cursive" font-size="${t.size}" fill="${t.col}">${t.s}</text>`}).join('');
    frames+=`<g class="pa-d-f${k}">${left?`<g transform="translate(240 0) scale(-1 1)">${f.h.acc.join('')}</g>`:f.h.acc.join('')}${tx}</g>`;
  });
  if(s.pup){const SW=s.pup===2?1.5:1.3;frames=frames.replace(/stroke-width="([\d.]+)"/g,(q,v)=>`stroke-width="${R1(v*SW)}"`).replace(/font-size="([\d.]+)"/g,(q,v)=>`font-size="${R1(v*1.35)}"`)}
  let spk='';if(s.spk){const f=[120+(bx[0]-120)*sc,GY+(bx[1]-GY)*sc,120+(bx[2]-120)*sc,GY+(bx[3]-GY)*sc],fb=left?[240-f[2],f[1],240-f[0],f[3]]:f;spk=stars(hashS('spk'+key+pose+String(o.seed==null?'':o.seed)),fb,0,s.pup===2?6:s.pup?7:8)}
  const AR=typeof o.aria==='string'&&o.aria?o.aria.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'):null;// v2.14: the game's own (translated) label; without o.aria the old label, byte for byte
  const lab=AR!==null?AR:`${s.name} the ${s.breed}, ${pose}`;
  if(!SF.nu)return `<svg class="pa-dog pa-pose-${pose}${anim?' pa-d-anim':''}${ex?' pa-ex-'+ex:''}${s.wet?' pa-d-wet':''}" viewBox="0 0 240 200" role="img" aria-label="${lab}"><g${fit}>${left?`<g transform="translate(240 0) scale(-1 1)">${shadow}</g>`:shadow}${frames}</g></svg>`;
  const cls=(lk.age?' pa-d-'+lk.age:'')+(s.mixHead?' pa-d-mix':'')+(s.spk?' pa-d-sparkle':'')+(s.expecting?' pa-d-expecting':'')+(s.wet?' pa-d-wet':'');
  return `<svg class="pa-dog pa-pose-${pose}${anim?' pa-d-anim':''}${cls}${ex?' pa-ex-'+ex:''}" viewBox="0 0 240 200" role="img" aria-label="${lab}${AR!==null?'':(lk.age?', '+lk.age:'')+(s.mixHead?' mix':'')}"><g${fit}>${left?`<g transform="translate(240 0) scale(-1 1)">${shadow}</g>`:shadow}${frames}</g>${spk}</svg>`;
}
function wetPuddle(x,w){// a flat crayon puddle under the feet (wider than the shadow), a blue rim, two white shine dashes
  const r=rng(hashS('pud'+R1(x)+R1(w))),pw=w*1.18+10,ph=6.5,P=[];for(let i=0;i<18;i++){const a=i/18*Math.PI*2;P.push([x+Math.cos(a)*pw*(1+(r()-.5)*.06),GY+2+Math.sin(a)*ph*(1+(r()-.5)*.2)])}
  const d=P.map((q,i)=>(i?'L':'M')+R1(q[0])+' '+R1(q[1])).join('')+'Z';
  return `<path d="${d}" fill="#D4EEFB" opacity=".85"/><path d="${d}" fill="none" stroke="${WET_RIM}" stroke-width="1.8" stroke-linejoin="round" opacity=".9"/><path d="M${R1(x-pw*.62)} ${GY+3.2}l${R1(pw*.2)} -1.6M${R1(x+pw*.42)} ${GY+4}l${R1(pw*.12)} -1" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/>`}
function dogHead(key,o={}){
  key=SP[key]?key:'shiba';const SF=specFor(key,o),s=SF.s,h=kit(rng(hashS('pahead'+key))),L=layout(s,'idle',0),HT=T(L.hT);
  if(s.ears!=='giant')L.face.eyes=s.face.eyes;if(s.pup===2){L.face.eyes='closed';L.ears='sleep';L.face.mouth='smile'}
  if(s.pup)h.setJ(s.pup===2?1.25:1.15);
  if(s.ruff)drawRuff(h,s,L,HT);drawEars(h,s,L,HT,false);if(s.topknot===2||s.topknot===3)drawTopknot(h,s,HT);h.shape(headPts(s).map(HT),s.hcol,{step:(s.hfluff===undefined?s.fluff:s.hfluff)?30:11,closed:(s.mixHead?SP[s.mixHead]:s).headShut});h.part(1);if(s.headMarks)s.headMarks(h,HT,s);if(s.pat)s.pat.head(h,HT,L);h.part(0);{const a0=h.acc.length,ff=(s.mixHead?SP[s.mixHead]:s).faceFn,X=s.pup===2?null:EXPR[exOk(o.expr,'idle',SF.lk.age)],xa=X?[h.acc.length,h.texts.length,h.bb.slice()]:0;drawFace(h,s,L,HT);if(ff)ff(h,s,L,HT,a0);if(X)exFace(h,s,L,HT,X,0,xa,hashS('pahead'+key))}drawEars(h,s,L,HT,true);
  let b=h.bb;if(NEWK.test(s.mixHead||key)){if(s.ears==='bat'){const hd=s.head,c=HT([0,0]);b=[c[0]-hd.rx*1.4,c[1]-hd.ry*1.8,c[0]+hd.rx*1.4,c[1]+hd.ry*1.08]}}// v2.5 heads fit by what was drawn (their ears and muzzles differ from the fixed boxes below)
  else if(/^(giant|bat)$/.test(s.ears)){const hd=s.head,c=HT([0,0]);b=[c[0]-hd.rx*1.25,c[1]-hd.ry*2.1,c[0]+hd.rx*1.25,c[1]+hd.ry*1.05]}else if(s.face.snoutL){const hd=s.head,c=HT([0,0]);b=[c[0]-hd.rx*1.25,c[1]-hd.ry*1.7,c[0]+hd.rx*1.75,c[1]+hd.ry*1.25]}
  const HL=typeof o.aria==='string'&&o.aria?o.aria.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'):`${s.name} the ${s.breed}`;// v2.14: o.aria from the game
  const w=b[2]-b[0],ht=b[3]-b[1],sc=Math.min(86/w,86/ht),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
  if(!SF.nu)return `<svg class="pa-dog-head" viewBox="0 0 100 100" overflow="hidden" role="img" aria-label="${HL}"><g transform="translate(50 ${R1(50+ (ht*sc<80?4:0))}) scale(${sc.toFixed(3)}) translate(${R1(-cx)} ${R1(-cy)})">${h.acc.join('')}</g></svg>`;
  const spk=s.spk?stars(hashS('spkh'+key+String(o.seed==null?'':o.seed)),[12,10,88,64],3,5):'';
  return `<svg class="pa-dog-head${SF.lk.age?' pa-d-'+SF.lk.age:''}${s.mixHead?' pa-d-mix':''}${s.spk?' pa-d-sparkle':''}" viewBox="0 0 100 100" overflow="hidden" role="img" aria-label="${HL}"><g transform="translate(50 ${R1(50+ (ht*sc<80?4:0))}) scale(${sc.toFixed(3)}) translate(${R1(-cx)} ${R1(-cy)})">${h.acc.join('')}</g>${spk}</svg>`;
}
const css=`.pa-dog .pa-d-f1,.pa-dog .pa-d-f2{opacity:0}
.pa-dog.pa-d-anim .pa-d-f0{animation:pa-d-b0 1s steps(1,end) infinite}
.pa-dog.pa-d-anim .pa-d-f1{animation:pa-d-b1 1s steps(1,end) infinite}
.pa-dog.pa-d-anim .pa-d-f2{animation:pa-d-b2 1s steps(1,end) infinite}
@keyframes pa-d-b0{0%{opacity:1}33.333%{opacity:0}100%{opacity:0}}
@keyframes pa-d-b1{0%{opacity:0}33.333%{opacity:1}66.666%{opacity:0}100%{opacity:0}}
@keyframes pa-d-b2{0%{opacity:0}66.666%{opacity:1}100%{opacity:1}}
html[data-motion="off"] .pa-dog *,.pa-still .pa-dog *{animation-play-state:paused!important}
@media (prefers-reduced-motion: reduce){.pa-dog *{animation-play-state:paused!important}}
.pa-dog.pa-d-anim .pa-d-tw,.pa-dog-head .pa-d-tw{transform-box:fill-box;transform-origin:50% 50%;animation:pa-d-tw 1.6s ease-in-out infinite}
@keyframes pa-d-tw{0%,100%{transform:scale(.5) rotate(-10deg);opacity:.35}50%{transform:scale(1.1) rotate(12deg);opacity:1}}
[data-motion="off"] .pa-d-tw,.pa-still .pa-d-tw{animation:none!important;opacity:1}
@media (prefers-reduced-motion: reduce){.pa-d-tw{animation:none!important}}`;
if(typeof document!=='undefined'&&!document.getElementById('pawart-dogs-css')){const st=document.createElement('style');st.id='pawart-dogs-css';st.textContent=css;document.head.appendChild(st)}
// v2.19: PA.eatNose(key, o) = [x, y], where the nose lands in PA.dog(key, {...o, pose:'eat'}) facing right, in the 240 x 200 box (facing left: 240 - x).
// The game stands a dog at its bowl by it (the old eat pose put every nose at 170, 176 before the puppy scale).
function eatNose(key,o={}){
  key=SP[key]?key:'shiba';const SF=specFor(key,o),lk=SF.lk,s=o&&o.wet?wetSpec(SF.s):SF.s;if(lk.age==='newborn')return null;
  const ex=exOk(o.expr,'eat',lk.age),seed=hashS('pa'+key+'eat')*5+3,nF=o.anim!==false?3:1,bb=[1e9,1e9,-1e9,-1e9];let L0=null;
  for(let k=0;k<nF;k++){const f=frame(key,s,'eat',o.outfit,k,seed,ex),b=f.h.bb;if(!k)L0=f.L;bb[0]=Math.min(bb[0],b[0]);bb[1]=Math.min(bb[1],b[1]);bb[2]=Math.max(bb[2],b[2]);bb[3]=Math.max(bb[3],b[3])}
  const ps=s.pupScale||1,pdr=ps===1?0:(s.pupDx||0)*ps,bx=ps===1?bb:[120+(bb[0]-120)*ps+pdr,GY+(bb[1]-GY)*ps,120+(bb[2]-120)*ps+pdr,GY+(bb[3]-GY)*ps];
  const m=3,sc=Math.min(1,(GY-m)/(GY-bx[1]),(120-m)/(120-bx[0]),(240-m-120)/(bx[2]-120),bx[3]>GY?(199.5-GY)/(bx[3]-GY):1),tot=sc*ps,n=L0.eatNose;
  return tot<.999?[120+pdr*sc+(n[0]-120)*tot,GY+(n[1]-GY)*tot]:[n[0],n[1]]}
PA.dog=dog;PA.dogHead=dogHead;PA.eatNose=eatNose;PA.EXPR_LIST=EXPR_LIST.slice();PA.exprOk=(n,pose)=>!!exOk(n,pose||'idle',null);
PA.DOGS=KEYS.map(k=>({key:k,name:SP[k].name,breed:SP[k].breed,personality:SP[k].personality,joke:SP[k].joke}));
})();
