'use strict';
/* Celebration lights: four soft corner beams + five small lights orbiting under the coin, all around 40% brightness.
   One chosen bulb pulses 6 times with EQUAL pulse length and EQUAL gaps. The first two pulses carry the hint:
   second brighter than first = Heads, second dimmer = Tails. The other four pulses are random. */
const BULBS=['c1','c2','c3','c4','o1','o2','o3','o4','o5'];
const BULB_NAMES={c1:'Top-left corner',c2:'Top-right corner',c3:'Bottom-left corner',c4:'Bottom-right corner',o1:'Orbit light 1',o2:'Orbit light 2',o3:'Orbit light 3',o4:'Orbit light 4',o5:'Orbit light 5'};
const L_BASE=.28,L_LEVELS=[.38,.46,.54,.62,.70],P_LEN=250,P_GAP=250,P_START=350,P_COUNT=6,L_TOTAL=3500;

/* peaks for the 6 pulses. First two: increasing = Heads, decreasing = Tails. Always at least 2 steps (0.16) apart. */
function makePeaks(next,rnd01){
  const r=rnd01||Math.random,i=Math.floor(r()*3),j=i+2+Math.floor(r()*(3-i)),lo=L_LEVELS[i],hi=L_LEVELS[Math.min(4,j)];
  const out=next==='H'?[lo,hi]:[hi,lo];
  while(out.length<P_COUNT)out.push(L_LEVELS[Math.floor(r()*L_LEVELS.length)]);
  return out;
}
/* pulse 0..1 at time t ms; every pulse lasts P_LEN, gaps are P_GAP */
function pulseAt(t){
  const u=t-P_START;if(u<0)return{k:-1,a:0};
  const k=Math.floor(u/(P_LEN+P_GAP));if(k>=P_COUNT)return{k:-1,a:0};
  const w=u-k*(P_LEN+P_GAP);return w>P_LEN?{k:k,a:0}:{k:k,a:Math.pow(Math.sin(Math.PI*w/P_LEN),2)};
}
/* positions of all bulbs for a screen W x H with the coin at (cx,cy) radius R; t in ms drives the orbit */
function bulbPositions(W,H,cx,cy,R,t){
  const m=Math.min(W,H)*.07,p={c1:{x:m,y:m*1.6},c2:{x:W-m,y:m*1.6},c3:{x:m,y:H-m*1.6},c4:{x:W-m,y:H-m*1.6}};
  const oy=cy+R*1.05,rx=R*1.3,ry=R*.3;
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2+t/7000*Math.PI*2;p['o'+(i+1)]={x:cx+rx*Math.cos(a),y:oy+ry*Math.sin(a),orbit:true}}
  return p;
}

const lightsCv=$('lightsCv'),lg=lightsCv.getContext('2d');
let LRAF=0;
function sizeLights(){lightsCv.width=innerWidth;lightsCv.height=innerHeight}
addEventListener('resize',sizeLights);sizeLights();

function beam(g,x,y,tx,ty,len,half,alpha){
  const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,px=-uy,py=ux,L=len||d,ex=x+ux*L,ey=y+uy*L;
  for(const f of[1,.6]){                                       /* two layers = soft edges */
    const gr=g.createLinearGradient(x,y,ex,ey);gr.addColorStop(0,'rgba(255,238,200,'+(alpha*.55*f)+')');gr.addColorStop(1,'rgba(255,238,200,0)');
    g.fillStyle=gr;g.beginPath();g.moveTo(x,y);g.lineTo(ex+px*half*f,ey+py*half*f);g.lineTo(ex-px*half*f,ey-py*half*f);g.closePath();g.fill();
  }
  const rg=g.createRadialGradient(x,y,0,x,y,16);rg.addColorStop(0,'rgba(255,244,214,'+alpha+')');rg.addColorStop(1,'rgba(255,244,214,0)');
  g.fillStyle=rg;g.beginPath();g.arc(x,y,16,0,Math.PI*2);g.fill();
}
function lightsStart(next,bulb){
  lightsStop();
  const peaks=makePeaks(next),t0=performance.now();
  $('lightsCv').classList.add('on');
  (function frame(now){
    const t=now-t0,W=innerWidth,H=innerHeight,r=$('coinWrap').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,R=r.width/2;
    lg.clearRect(0,0,W,H);lg.globalCompositeOperation='lighter';
    const env=Math.min(1,t/400)*Math.min(1,Math.max(0,(L_TOTAL-t)/500)),pl=pulseAt(t),pos=bulbPositions(W,H,cx,cy,R,t);
    for(const id of BULBS){
      const p=pos[id];let a=L_BASE;
      if(id===bulb&&pl.k>=0)a=L_BASE+(peaks[pl.k]-L_BASE)*pl.a;
      a*=env;if(a<=.002)continue;
      if(p.orbit)beam(lg,p.x,p.y,cx,cy,R*.55,R*.16,a*1.2);else beam(lg,p.x,p.y,cx,cy,0,R*.95,a);
    }
    lg.globalCompositeOperation='source-over';
    if(t<L_TOTAL)LRAF=requestAnimationFrame(frame);else lightsStop();
  })(t0);
  return peaks;
}
function lightsStop(){cancelAnimationFrame(LRAF);LRAF=0;lg.clearRect(0,0,lightsCv.width,lightsCv.height);lightsCv.classList.remove('on')}
