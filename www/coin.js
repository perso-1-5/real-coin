'use strict';
/* The coin is drawn on ONE 2D canvas. No stacked 3D layers, so there is nothing for the GPU compositor
   to clip or turn black. The face is an ellipse squashed by cos(angle); the rim is the exact silhouette
   of a cylinder (far cap + near cap + the band between them) with ridges and lighting. */
const REDUCE=matchMedia('(prefers-reduced-motion: reduce)');
const cvCoin=$('coinCv'),gc=cvCoin.getContext('2d');
const LOWMEM=(navigator.deviceMemory||4)<=2;
let R=150,T=26,DPR=1,BOX=400,BH=400,tex={f:null,b:null},base=[200,170,60],rot=0,idleOn=true,uiOpen=false,coinKey='';
const _c=document.createElement('canvas');_c.width=_c.height=1;const _g=_c.getContext('2d',{willReadFrequently:true});
function parseRGB(s){_g.clearRect(0,0,1,1);_g.fillStyle='#808080';_g.fillStyle=s;_g.fillRect(0,0,1,1);const d=_g.getImageData(0,0,1,1).data;return[d[0],d[1],d[2]]}
const LGT=(()=>{const v=[-.3,-.5,.8],n=Math.hypot(...v);return v.map(x=>x/n)})();

function prep(src,key,slot){
  const im=new Image();
  im.onload=()=>{
    if(key!==coinKey)return;                                  /* a newer coin was chosen meanwhile */
    const s=Math.ceil(2*R*DPR),c=document.createElement('canvas');c.width=c.height=s;
    const g=c.getContext('2d');g.beginPath();g.arc(s/2,s/2,s/2,0,Math.PI*2);g.clip();g.drawImage(im,0,0,s,s);
    tex[slot]=c;if(idleOn)render(rot,0,1,0);
  };
  im.src=src;
}
function buildCoin(c){
  const D=$('coinWrap').clientWidth||300;
  DPR=Math.min(window.devicePixelRatio||1,LOWMEM?1.5:2);
  BOX=Math.ceil(D*1.6);R=D/2;T=Math.round(D*.085);
  /* tall enough for the whole toss arc, so the flying coin is never clipped */
  BH=BOX+2*Math.ceil(Math.min(innerHeight*.24,210)+16);
  cvCoin.width=Math.ceil(BOX*DPR);cvCoin.height=Math.ceil(BH*DPR);cvCoin.style.width=BOX+'px';cvCoin.style.height=BH+'px';
  base=parseRGB(c.edge||'#c9a227');tex={f:null,b:null};coinKey=c.id+':'+D+':'+DPR;
  prep(c.front,coinKey,'f');prep(c.back,coinKey,'b');
  rot=0;render(0,0,1,0);
}
const shadeOf=(r,g,b,k)=>'rgb('+Math.min(255,r*k|0)+','+Math.min(255,g*k|0)+','+Math.min(255,b*k|0)+')';

function render(a,y,s,z){
  const g=gc,cx=BOX/2,cy=BH/2+y,ar=a*Math.PI/180,ca=Math.cos(ar),sa=Math.sin(ar),k=Math.abs(ca),ry=R*k,front=ca>=0;
  g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,BOX,BH);
  g.translate(cx,cy);g.rotate(z*Math.PI/180);g.scale(s,s);
  /* front face sits at -(T/2)sin(a) on screen, back face at +(T/2)sin(a) */
  const off=(T/2)*sa,yN=front?-off:off,yF=front?off:-off;
  /* rim colour from the light direction (rim normal tilts with the coin) */
  const rimL=.5+.4*Math.abs(sa);
  const [br,bg,bb]=base;
  /* far cap */
  g.fillStyle=shadeOf(br,bg,bb,.5);g.beginPath();g.ellipse(0,yF,R,Math.max(ry,.5),0,0,Math.PI*2);g.fill();
  /* band between the caps, curved shading + ridges */
  const top=Math.min(yN,yF),h=Math.abs(yN-yF);
  if(h>.4){
    const gr=g.createLinearGradient(-R,0,R,0);
    gr.addColorStop(0,shadeOf(br,bg,bb,.35));gr.addColorStop(.3,shadeOf(br,bg,bb,.35+rimL*.95));gr.addColorStop(.55,shadeOf(br,bg,bb,.3+rimL*.8));gr.addColorStop(1,shadeOf(br,bg,bb,.3));
    g.fillStyle=gr;g.fillRect(-R,top,2*R,h);
    g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=1.3;g.beginPath();
    for(let x=-R+4;x<R;x+=7){g.moveTo(x,top);g.lineTo(x,top+h)}g.stroke();
  }
  /* near cap = the visible face */
  g.save();g.translate(0,yN);g.scale(1,Math.max(k,.0001));
  const t=front?tex.f:tex.b;
  if(t)g.drawImage(t,-R,-R,2*R,2*R);
  else{g.fillStyle=shadeOf(br,bg,bb,1);g.beginPath();g.arc(0,0,R,0,Math.PI*2);g.fill()}
  g.restore();
  /* face lighting: darker when turned away from the light, a moving shine when facing it */
  const d=front?Math.max(0,-sa*LGT[1]+ca*LGT[2]):Math.max(0,sa*LGT[1]-ca*LGT[2]);
  g.beginPath();g.ellipse(0,yN,R,Math.max(ry,.5),0,0,Math.PI*2);
  g.fillStyle='rgba(0,0,0,'+(.5*(1-d)).toFixed(3)+')';g.fill();
  if(ry>R*.12){
    g.save();g.clip();
    const sh=g.createLinearGradient(-R,yN-ry,R,yN+ry),p=.5+Math.sin(ar)*.45*(front?1:-1);
    sh.addColorStop(Math.max(0,p-.18),'rgba(255,255,255,0)');sh.addColorStop(p,'rgba(255,255,255,'+(Math.pow(d,6)*.4).toFixed(3)+')');sh.addColorStop(Math.min(1,p+.18),'rgba(255,255,255,0)');
    g.fillStyle=sh;g.fillRect(-R,yN-ry,2*R,2*ry);g.restore();
  }
  g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.22)';g.beginPath();g.ellipse(0,yN,R-1,Math.max(ry-1,.5),0,0,Math.PI*2);g.stroke();
}

/* idle: a gentle wobble so the rim and the shine are visible (still when motion is reduced, hidden or a panel is open) */
let idleN=0;
requestAnimationFrame(function idle(now){
  requestAnimationFrame(idle);
  if(!idleOn||uiOpen||document.hidden||REDUCE.matches||(++idleN%3))return;
  const t=now/1000;render(rot+6*Math.cos(t*.8),-5*Math.sin(t*1.5),1,0);
});
REDUCE.addEventListener&&REDUCE.addEventListener('change',()=>render(rot,0,1,0));
let rsT=0;addEventListener('resize',()=>{clearTimeout(rsT);rsT=setTimeout(()=>{if(idleOn)buildCoin(curCoin())},150)});

/* ---------- toss animation ---------- */
function flight(getRes){
  return new Promise(resolve=>{
    idleOn=false;
    const D=REDUCE.matches?1500:2300,start=rot,t0=performance.now(),H=Math.min(innerHeight*.24,210),sh=$('shadow'),res=getRes();
    const want=res==='H'?0:180,target=Math.ceil((start+(REDUCE.matches?720:2160+(Math.random()*3|0)*360)-want)/360)*360+want;
    function frame(now){
      const t=Math.min(now-t0,D),u=t/D,e=1-Math.pow(1-u,3),a=start+(target-start)*e,arc=4*u*(1-u);
      render(a,-H*arc,1+.22*arc,Math.sin(u*Math.PI*3)*6*arc);
      sh.style.transform='scale('+(1-.45*arc)+')';sh.style.opacity=1-.6*arc;
      if(t>=D){rot=((target%360)+360)%360;render(rot,0,1,0);sh.style.transform='';sh.style.opacity=1;idleOn=true;resolve(res)}
      else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}
