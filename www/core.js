'use strict';
const $=id=>document.getElementById(id);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rnd=()=>{const a=new Uint8Array(1);crypto.getRandomValues(a);return a[0]&1?'H':'T'};
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
const THEMES_OLD=['sunset','ocean','forest','neon','midnight'];
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const S=Object.assign({theme:'auto',sound:true,coin:'gold',cheat:false,on:null,cfg:null,prio:null,newTheme:false,vib:false,lines:null,colors:null,seq:null,hold:null,cc:null},store.get('rht3',store.get('rht2',{})));
/* migrate the older save: theme names, the single active mode, the old hint feature */
if(S.theme&&!/^(auto|g:|c:)/.test(S.theme))S.theme=THEMES_OLD.includes(S.theme)?'g:'+S.theme:'auto';
if(!S.on){S.on={};if(S.mode&&'abcdef'.includes(S.mode))S.on[S.mode]=true}
delete S.mode;delete S.hOn;delete S.calib;
if(S.cfg){['g','i','h'].forEach(k=>{delete S.cfg[k]})}
ensureState();
const save=()=>store.set('rht3',S);

/* ---------- storage for uploaded coins ---------- */
const idb=(()=>{let p;
  const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('rht',1);r.onupgradeneeded=()=>r.result.createObjectStore('coins',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=async(m,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction('coins',m);const r=fn(t.objectStore('coins'));t.oncomplete=()=>res(r.result);t.onerror=()=>rej(t.error)})};
  return{all:()=>tx('readonly',s=>s.getAll()),put:c=>tx('readwrite',s=>s.put(c)),del:id=>tx('readwrite',s=>s.delete(id))};
})();

/* ---------- coin artwork (drawn in code) ---------- */
function emblem(g,type,x,y,r,fill){
  g.save();g.fillStyle=fill;g.strokeStyle=fill;
  const poly=pts=>{g.beginPath();pts.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](x+a*r,y+b*r));g.closePath();g.fill()};
  switch(type){
    case'star':{const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?.42:1;p.push([Math.cos(a)*k,Math.sin(a)*k])}poly(p);break}
    case'crown':poly([[-1,.6],[-1,-.5],[-.5,0],[0,-.8],[.5,0],[1,-.5],[1,.6]]);g.fillRect(x-r,y+.7*r,2*r,.22*r);break;
    case'diamond':poly([[0,-1],[.8,-.25],[0,1],[-.8,-.25]]);break;
    case'bolt':poly([[.2,-1],[-.65,.15],[-.05,.15],[-.25,1],[.65,-.2],[.05,-.2]]);break;
    case'moon':g.beginPath();g.rect(0,0,512,512);g.arc(x+.45*r,y-.12*r,.85*r,0,Math.PI*2,true);g.clip('evenodd');g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();break;
    case'wheel':g.lineWidth=r*.14;g.beginPath();g.arc(x,y,r*.92,0,Math.PI*2);g.stroke();g.beginPath();g.arc(x,y,r*.2,0,Math.PI*2);g.fill();g.lineWidth=r*.05;
      for(let i=0;i<24;i++){const a=i/24*Math.PI*2;g.beginPath();g.moveTo(x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2);g.lineTo(x+Math.cos(a)*r*.85,y+Math.sin(a)*r*.85);g.stroke()}break;
    default:g.font='800 '+(r*2)+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(type,x,y+r*.05);
  }
  g.restore();
}
function faceCanvas(p,type,text){
  const S2=512,m=256,c=document.createElement('canvas');c.width=c.height=S2;const g=c.getContext('2d');
  const gr=g.createRadialGradient(m*.7,m*.6,20,m,m,m);gr.addColorStop(0,p.hi);gr.addColorStop(.55,p.mid);gr.addColorStop(1,p.lo);
  g.fillStyle=gr;g.beginPath();g.arc(m,m,m,0,Math.PI*2);g.fill();
  g.lineWidth=14;g.strokeStyle=p.lo;g.beginPath();g.arc(m,m,m-8,0,Math.PI*2);g.stroke();
  g.lineWidth=4;g.strokeStyle=p.ring||p.hi;g.beginPath();g.arc(m,m,m-20,0,Math.PI*2);g.stroke();
  g.fillStyle=p.ring||p.hi;for(let i=0;i<72;i++){const a=i/72*Math.PI*2;g.beginPath();g.arc(m+Math.cos(a)*(m-34),m+Math.sin(a)*(m-34),4,0,Math.PI*2);g.fill()}
  g.fillStyle='rgba(255,255,255,.07)';g.beginPath();g.arc(m,m,m-52,0,Math.PI*2);g.fill();
  g.lineWidth=3;g.strokeStyle=p.lo;g.globalAlpha=.6;g.beginPath();g.arc(m,m,m-52,0,Math.PI*2);g.stroke();g.globalAlpha=1;
  const cy=m-24,r=104;
  if(p.glow){g.shadowColor=p.glow;g.shadowBlur=24}
  emblem(g,type,m+3,cy+3,r,'rgba(0,0,0,.28)');
  emblem(g,type,m-2,cy-2,r,p.hi);
  emblem(g,type,m,cy,r,p.em);
  g.font='800 56px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=p.hi;g.fillText(text,m-1.5,S2*.8-1.5);g.fillStyle=p.em;g.fillText(text,m,S2*.8);
  return c;
}
const PRE=[
 {id:'gold',name:'Gold Crown',pal:{hi:'#fff3b0',mid:'#e8b52b',lo:'#9a6a08',em:'#8a5a00'},f:['crown','HEADS'],b:['star','TAILS'],bg:['#1a1203','#6b4a08','#d9a521']},
 {id:'silver',name:'Silver Moon',pal:{hi:'#ffffff',mid:'#c5ccd6',lo:'#7b8594',em:'#58626f'},f:['moon','HEADS'],b:['diamond','TAILS'],bg:['#0a1424','#2f4a6e','#8fb0d6']},
 {id:'copper',name:'Copper Rupee',pal:{hi:'#ffd8b8',mid:'#c9763e',lo:'#7a3c16',em:'#6a300e'},f:['\u20B9','HEADS'],b:['wheel','TAILS'],bg:['#240c06','#7d3517','#d9733c']},
 {id:'neon',name:'Neon',pal:{hi:'#3a3f78',mid:'#171a3a',lo:'#0a0b1d',em:'#19f0ff',ring:'#19f0ff',glow:'#19f0ff'},f:['H','HEADS'],b:['T','TAILS'],bg:['#05020f','#2a0a6e','#7209b7']},
 {id:'emerald',name:'Emerald',pal:{hi:'#c8ffe2',mid:'#2fbf71',lo:'#0b6b3a',em:'#064d29'},f:['diamond','HEADS'],b:['bolt','TAILS'],bg:['#021a10','#0d6b3e','#3fd68c']}
];
const THEMES={sunset:['#2b0a3d','#c2185b','#ff9e00'],ocean:['#001d3d','#0077b6','#48cae4'],forest:['#08210f','#2d6a4f','#95d5b2'],neon:['#0d0221','#7209b7','#00f5d4'],midnight:['#04040c','#16213e','#0f3460']};
let COINS=PRE.map(p=>({id:p.id,name:p.name,front:faceCanvas(p.pal,p.f[0],p.f[1]).toDataURL(),back:faceCanvas(p.pal,p.b[0],p.b[1]).toDataURL(),edge:p.pal.mid,bg:p.bg}));
const curCoin=()=>COINS.find(c=>c.id===S.coin)||COINS[0];

/* ---------- theme / background ---------- */
const mixHex=(h1,h2,t)=>{const a=hex2rgb(h1),b=hex2rgb(h2);return'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const bgKey=()=>S.newTheme&&S.cc&&colorById(S.cc)?'c:'+S.cc:S.theme;
function themeSpec(){
  const k=bgKey();
  if(k.startsWith('c:')){const c=colorById(k.slice(2));if(c){const L=lum(c.hex),f=L>.55?.22:.55;return{cols:[mixHex(c.hex,'#000000',f),c.hex,mixHex(c.hex,'#ffffff',L>.55?.1:.28)],light:L>.4}}}
  if(k.startsWith('g:')&&THEMES[k.slice(2)])return{cols:THEMES[k.slice(2)],light:false};
  return{cols:curCoin().bg,light:false};
}
let bgIdx=1,bgSig='';
function applyBg(){
  const sp=themeSpec(),sig=sp.cols.join();
  document.documentElement.dataset.light=sp.light?'1':'0';
  if(sig===bgSig)return;bgSig=sig;
  const next=$('bg'+(bgIdx===1?2:1)),prev=$('bg'+bgIdx);
  next.style.background='radial-gradient(circle at 50% 42%,rgba(255,255,255,.16),transparent 55%),linear-gradient(165deg,'+sp.cols.join(',')+')';
  next.style.opacity=1;prev.style.opacity=0;bgIdx=bgIdx===1?2:1;
}
function setCoin(id){S.coin=id;save();buildCoin(curCoin());bgSig='';applyBg()}

/* ---------- sound ---------- */
let AC;
function ac(){if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C()}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f,t0,d,type,v){const a=ac();if(!a||!S.sound)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+t0;o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v||.2,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.05)}
function noise(t0,d,f0,f1,v){const a=ac();if(!a||!S.sound)return;const n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),ch=b.getChannelData(0);for(let i=0;i<n;i++)ch[i]=Math.random()*2-1;
  const s=a.createBufferSource();s.buffer=b;const fl=a.createBiquadFilter();fl.type='bandpass';const t=a.currentTime+t0;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+d);
  const g=a.createGain();g.gain.setValueAtTime(v||.15,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(a.destination);s.start(t)}
const sfx={
  whoosh(){noise(0,.6,300,2800,.18)},
  land(){tone(1800,0,.25,'triangle',.18);tone(2700,.03,.35,'sine',.1);noise(0,.06,3000,3200,.12)},
  pop(t){noise(t,.12,900,300,.22);tone(180,t,.12,'sine',.18)},
  win(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.05+i*.08,.4,'triangle',.17));tone(1568,.5,.9,'sine',.12);tone(2093,.6,.7,'sine',.06);for(let i=0;i<22;i++)noise(.15+Math.random()*2.4,.09,1500+Math.random()*3000,2500+Math.random()*2000,.05)}
};

/* ---------- confetti: cannons + streamers + rain ---------- */
const cv=$('confetti'),cx=cv.getContext('2d');
let parts=[],cRun=false;
function sizeCv(){const d=window.devicePixelRatio||1;cv.width=innerWidth*d;cv.height=innerHeight*d;cx.setTransform(d,0,0,d,0,0)}
addEventListener('resize',sizeCv);sizeCv();
const CC=['#ff2d55','#ffd60a','#30d158','#0a84ff','#bf5af2','#ff9f0a','#ffffff','#64d2ff'];
const KIND=['r','r','r','c','s','t','t'];
function mkPart(x,y,vx,vy,g,dr,max){return{x,y,vx,vy,g,dr,r:Math.random()*6,vr:(Math.random()-.5)*.35,fl:Math.random()*6,vf:.1+Math.random()*.25,w:6+Math.random()*8,h:10+Math.random()*12,c:CC[Math.random()*CC.length|0],k:KIND[Math.random()*KIND.length|0],life:0,max}}
function burst(x,y,n,ang,spread,speed){
  for(let i=0;i<n;i++){const a=ang+(Math.random()-.5)*spread,v=speed*(.4+Math.random()*.8);parts.push(mkPart(x,y,Math.cos(a)*v,Math.sin(a)*v,.3+Math.random()*.1,.975+Math.random()*.015,170+Math.random()*90))}
  start();
}
function rain(n){n=Math.round(n*(REDUCE.matches?.35:1));for(let i=0;i<n;i++)parts.push(mkPart(Math.random()*innerWidth,-20-Math.random()*240,(Math.random()-.5)*2,1+Math.random()*2,.045,.996,260+Math.random()*80));start()}
function start(){if(!cRun){cRun=true;requestAnimationFrame(loop)}}
function star(g,r){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?.45:1;g[i?'lineTo':'moveTo'](Math.cos(a)*r*k,Math.sin(a)*r*k)}g.closePath();g.fill()}
function loop(){
  cx.clearRect(0,0,innerWidth,innerHeight);
  parts=parts.filter(p=>p.life<p.max&&p.y<innerHeight+50);
  for(const p of parts){
    p.vx*=p.dr;p.vy=p.vy*p.dr+p.g;p.x+=p.vx+Math.sin(p.life/9+p.fl)*.5;p.y+=p.vy;p.r+=p.vr;p.fl+=p.vf;p.life++;
    cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.globalAlpha=Math.min(1,(p.max-p.life)/35);cx.fillStyle=p.c;cx.strokeStyle=p.c;
    if(p.k==='r'){cx.scale(1,Math.cos(p.fl));cx.fillRect(-p.w/2,-p.h/2,p.w,p.h)}
    else if(p.k==='c'){cx.beginPath();cx.arc(0,0,p.w/2.2,0,Math.PI*2);cx.fill()}
    else if(p.k==='s')star(cx,p.w*.8);
    else{cx.lineWidth=3;cx.lineCap='round';cx.beginPath();cx.moveTo(0,-p.h*1.2);cx.quadraticCurveTo(Math.sin(p.fl)*p.w*2,0,0,p.h*1.2);cx.stroke()}
    cx.restore();
  }
  if(parts.length)requestAnimationFrame(loop);else{cRun=false;cx.clearRect(0,0,innerWidth,innerHeight)}
}
function cannons(){
  const y=innerHeight*.92,s=Math.min(26,innerHeight/32);
  const n=REDUCE.matches?25:(LOWMEM?45:70);burst(innerWidth*.04,y,n,-Math.PI/3,.7,s);burst(innerWidth*.96,y,n,-2*Math.PI/3,.7,s);
}
function clearConfetti(){parts=[]}
