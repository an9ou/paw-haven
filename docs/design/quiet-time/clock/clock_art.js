/* Quiet time clock mock-ups (owner, 9 Dec 2026: "the clock can we redesign? I want it smaller and more good looking"). Not in the game.
   make_preview.js splices this file into world/pawart_world_q.js just before its closing line, so these drawings use world Q's own kit:
   the pencil (mk, b.sh, b.ln, pen) for paper and outlines, the dogs' crude crayon (cy, cyl) for the colour. No words, letters or digits in
   any drawing: the game writes the digits and every word. Every colour fill stays inside its own outline.
   PA.QTMOCK.A(p)  "Moon Fills Up"      130x192: a paper tag hanging on two strings; a pencil moon that fills with yellow crayon from a new moon
                                         (p 0) to a full moon (p 1), lit from the right like a waxing moon; the digits under it (box MOCK_IN.A).
   PA.QTMOCK.B(p)  "Little Alarm Clock"  150x172: a crude crayon twin-bell alarm clock in a lilac nightcap, the progress a crayon arc round
                                         its paper dial (as today's ring), the digits in the dial (box MOCK_IN.B).
   PA.QTMOCK.C(p)  "Ring Round Moon"     100x100: a pencil track with a crayon arc that goes round the moon button; and PA.QTMOCK.Csign():
                                         200x112 a paper sign with two bits of tape for the label and the digits (box MOCK_IN.C). */
const MOCK_IN={A:[20,124,90,52],B:[40,70,70,40],C:[16,14,168,86]};
// the lit part of a moon of radius R round (cx, cy) at phase p: the right half's edge, then the terminator back (an ellipse of x radius R(1-2p))
function moonLit(cx,cy0,R,p){if(!(p>.004))return null;if(p>=.996)return E(cx,cy0,R,R,44);const e=1-2*p,P=[];
  for(let i=0;i<=22;i++){const a=-Math.PI/2+Math.PI*i/22;P.push([cx+Math.cos(a)*R,cy0+Math.sin(a)*R])}
  for(let i=21;i>=1;i--){const a=-Math.PI/2+Math.PI*i/22;P.push([cx+e*Math.cos(a)*R,cy0+Math.sin(a)*R])}
  return P}
// a crayon band (an arc of a ring) from 12 o'clock clockwise to p, round at both ends: its own fill, light strokes, a dark crayon outline
function bandArc(b,cx,cy0,ro,ri,p,fill,lt){if(!(p>0))return;p=Math.min(1,p);const a0=-Math.PI/2,a1=a0+Math.PI*2*p,rm=(ro+ri)/2,hw=(ro-ri)/2,st=5/rm;
  const at=(a,R,i,s)=>{const w=hj(i,s)*.8;return[cx+Math.cos(a)*(R+w),cy0+Math.sin(a)*(R+w)]};
  const cap=(a,dir)=>{const ex=Math.cos(a),ey=Math.sin(a),tx=-ey,ty=ex,c=[cx+ex*rm,cy0+ey*rm],q=[];for(let k=1;k<8;k++){const t=k/8*Math.PI,u=Math.cos(t)*dir,v=Math.sin(t)*dir;q.push([c[0]+ex*u*hw+tx*v*hw,c[1]+ey*u*hw+ty*v*hw])}return q};
  let d,evo='';
  if(p>=.985){const A=[];for(let i=0;a0+i*st<a0+Math.PI*2-st*.25;i++)A.push(a0+i*st);d=poly(A.map((a,i)=>at(a,ro,i,1)))+poly(A.map((a,i)=>at(a,ri,i,2)).reverse());evo=' fill-rule="evenodd" clip-rule="evenodd"'}
  else{const n=Math.max(1,Math.floor((a1-a0)/st)),A=[];for(let i=0;i<=n;i++)A.push(a0+i*st);A[A.length-1]=a1;
    d=poly(A.map((a,i)=>at(a,ro,i,1)).concat(cap(a1,1),A.map((a,i)=>at(a,ri,i,2)).reverse(),cap(a0,-1)))}
  let sk='';for(let i=0;i*10*Math.PI/180<(a1-a0);i++){const a=a0+i*10*Math.PI/180+.05;sk+=`M${R1(cx+Math.cos(a)*(ri+1.2))} ${R1(cy0+Math.sin(a)*(ri+1.2))}L${R1(cx+Math.cos(a+.08)*(ro-1.2))} ${R1(cy0+Math.sin(a+.08)*(ro-1.2))}`}
  const cl=IDT+'ba'+(b.nc=(b.nc||0)+1).toString(36);b.D.push(`<clipPath id="${cl}"><path d="${d}"${evo}/></clipPath>`);
  b.raw(`<path d="${d}" fill="${fill}"${evo}/><g clip-path="url(#${cl})"><path d="${sk}" stroke="${lt}" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".9"/></g><path d="${d}" fill="none" stroke="${CK}" stroke-width="2" stroke-linejoin="round"/>`)}

// A. Moon Fills Up
function mockA(p){const b=mk('prop','qtmock:A');
  b.ln([[37,0],[39,16],[41,33]],{w:1.5,top:1});b.ln([[93,0],[91,16],[89,33]],{w:1.5,top:1});// the two strings up to the sign
  b.raw(`<rect x="13" y="30" width="114" height="159" rx="18" fill="${SHADOW}" opacity=".9"/>`,'under');
  b.sh(RR(8,24,114,160,18,3),PAPER,{base:'#FFFFFF',hatch:0,hl:0,lw:.95});
  [[41,34],[89,34]].forEach(([x,y])=>b.sh(E(x,y,4.2,4.2,10),'#EADDCB',{hatch:0,hl:0,lw:.6}));// the punched holes
  const cx=65,cy0=80,R=37;
  b.sh(E(cx,cy0,R,R,44),'#E4DEF4',{base:'#EFEBF9',hatch:0,hl:0,lw:1.05});// the moon's night side
  const L=moonLit(cx,cy0,R-3.4,p);if(L)cy(b,L,'#FFE07A',{w:2,step:5,j:.6,dens:150,lt:'#FFF4BE',dk:'#E9B44C',sw:2.6});
  [[52,66,5.6,4.6],[76,94,6.4,5],[60,99,3.4,2.8],[82,63,3,2.6]].forEach(([x,y,rx,ry])=>b.sh(E(x,y,rx,ry,12),null,{lw:.5,lo:.55}));// pencil craters over both sides
  cy(b,starP(22,58,5.2,2.4,5,-1.4),'#FFE08A',{w:1.6,strokes:0,step:3,j:.4});cy(b,starP(108,104,4.4,2,5,-1.7),'#F7B2C4',{w:1.6,strokes:0,step:3,j:.4});
  b.ex('spark',106,52,3.6,'#FFF3C2');b.ex('spark',24,108,3,'#FFE59A');
  b.ln([[30,122],[65,120.5],[100,122]],{w:.8,col:GRAPH});// a faint pencil rule the digits sit on
  return mockId(b.svg('0 0 130 192',' data-mock="A"','Quiet time clock A'))}

// B. Little Alarm Clock
function mockB(p){const b=mk('prop','qtmock:B'),cx=75,cy0=96;
  limb(b,[[44,146],[34,164]],'#F28FA5',9);limb(b,[[106,146],[116,164]],'#F28FA5',9);// the feet
  cyl(b,[[46,22],[75,14],[104,22]],{w:3.4});cy(b,E(75,12,5,4.4,10),'#FFD56B',{w:2,strokes:0,step:3,j:.4});// the hammer bar and its knob
  cy(b,rot(E(36,34,21,15,24),-.62,36,34),'#FFD56B',{w:3,step:6,j:.7,dens:180,lt:'#FFF0B0',dk:'#D9A23C'});
  cy(b,rot(E(114,34,21,15,24),.62,114,34),'#FFD56B',{w:3,step:6,j:.7,dens:180,lt:'#FFF0B0',dk:'#D9A23C'});
  // the nightcap on the right bell: a floppy lilac cone, a white pom on its tip
  cy(b,[[96,30],[106,16],[120,12],[134,20],[142,36],[146,52],[140,50],[132,36],[124,30],[112,36]],'#D3C6F1',{w:2.8,step:6,j:.6,dens:120,lt:'#EAE2FB',dk:'#A68CEA',marks:[{pts:[[96,30],[112,36],[124,30],[122,24],[108,28]],fill:'#FFFFFF'}]});
  cy(b,cloudP(144,56,7,6.4,5,.22,20),'#FFFFFF',{w:2.2,strokes:0,step:3,j:.4});
  cy(b,E(cx,cy0,64,62,48),'#F7B2C4',{w:3.2,step:7,j:.8,dens:260,lt:'#FFD9E3',dk:'#E07893'});// the body
  b.sh(E(cx,cy0,53,53,44),'#F2EEFA',{base:'#F7F5FC',hatch:0,hl:0,lw:.95});// the dial's track
  b.sh(E(cx,cy0,43.5,43.5,40),PAPER,{base:'#FFFFFF',hatch:0,hl:0,lw:.9});// the clear middle
  bandArc(b,cx,cy0,51,45.6,p,'#A68CEA','#CDBDF7');
  cy(b,starP(cx,cy0-58.6,4.6,2.2,5),'#FFD56B',{w:1.4,strokes:0,step:3,j:.3});// 12 o'clock
  [[cx+57.5,cy0],[cx,cy0+57.5],[cx-57.5,cy0]].forEach(([x,y])=>b.dot(x,y,1.7,INK,'top'));
  return mockId(b.svg('0 0 150 172',' data-mock="B"','Quiet time clock B'))}

// C. Ring Round Moon: the ring (it goes round the 48 px moon button) and the sign
function mockC(p){const b=mk("prop","qtmock:C"),c=50,O=E(c,c,48,48,44),I=E(c,c,35.5,35.5,40);
  b.raw(`<path d="${poly(O)}${poly(I.slice().reverse())}" fill="#F2EEFA" fill-rule="evenodd"/>`);// the track only: the middle stays clear for the button
  b.loop(O,{w:2.5});b.loop(I,{w:2.2});
  bandArc(b,c,c,46.3,37.2,p,'#A68CEA','#CDBDF7');
  cy(b,starP(c,2.6,4.2,2,5),'#FFD56B',{w:1.3,strokes:0,step:3,j:.3});
  return mockId(b.svg('0 0 100 100',' data-mock="C"','Quiet time clock C'))}
const mockId=s=>{const u='pwm'+(++UID).toString(36);return s.split(IDT).join(u)};
function mockCsign(){const b=mk('prop','qtmock:Csign');
  b.raw(`<rect x="8" y="9" width="188" height="100" rx="16" fill="${SHADOW}" opacity=".9"/>`,'under');
  b.sh(RR(4,4,188,100,16,3),PAPER,{base:'#FFFFFF',hatch:0,hl:0,lw:.95});
  [[22,8,-.55],[176,8,.55]].forEach(([x,y,a])=>b.sh(rot(RR(x-15,y-5,30,10,1.5,1),a,x,y),'#D3C6F1',{k:0,hatch:0,hl:0,lw:.5,op:.75,base:'#EAE2FB'}));
  b.ln([[22,44],[98,42.5],[174,44]],{w:.8,col:GRAPH});
  return mockId(b.svg('0 0 196 110',' data-mock="Csign"','Quiet time sign'))}
PA.QTMOCK={A:mockA,B:mockB,C:mockC,Csign:mockCsign,IN:MOCK_IN};
