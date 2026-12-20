'use strict';
/* Animated demo "videos": a phone, a finger and the result for each mode, using the CURRENT settings. */
const demo={raf:0};
const sw=pts=>({t:'swipe',pts}),tp=(x,y)=>({t:'tap',x,y}),tl=c=>({t:'tilt',c});
const lab=v=>v==='H'?'HEADS':v==='T'?'TAILS':'RANDOM';
function inf(pts){const f=pts[0],l=pts[pts.length-1],p=pts[Math.max(0,pts.length-2)];return{dx:l[0]-f[0],dy:l[1]-f[1],hx:(l[0]-p[0])*100,hy:(l[1]-p[1])*100,sx:f[0],sy:f[1]}}

function buildScenes(k){
  const c=S.cfg[k],
    up=[[.5,.85],[.5,.55],[.45,.2]],dn=[[.5,.2],[.5,.5],[.55,.85]],
    lf=[[.75,.8],[.7,.55],[.5,.35],[.2,.3]],rt=[[.25,.8],[.3,.55],[.5,.35],[.8,.3]],hz=[[.15,.5],[.5,.52],[.85,.5]];
  const sc=(cap,steps,res)=>({cap,steps,res});
  switch(k){
    case'a':return[sc('Swipe ends towards the LEFT',[sw(lf)],resolve('a',c,inf(lf))),sc('Swipe ends towards the RIGHT',[sw(rt)],resolve('a',c,inf(rt)))];
    case'b':return[sc('Swipe ends going UP',[sw(up)],resolve('b',c,inf(up))),sc('Swipe ends going DOWN',[sw(dn)],resolve('b',c,inf(dn)))];
    case'c':return[sc('VERTICAL swipe',[sw(up)],resolve('c',c,inf(up))),sc('HORIZONTAL swipe',[sw(hz)],resolve('c',c,inf(hz)))];
    case'd':{const lr=c.axis==='lr',z=lr?[[.2,.5],[.8,.5]]:[[.5,.22],[.5,.78]];
      return[sc('First toss: nothing can be controlled',[sw(up)],null),
        sc('After the toss, tap the '+(lr?'LEFT':'TOP')+' zone, then swipe',[tp(...z[0]),sw(up)],resolve('d',c,{tap:{x:z[0][0],y:z[0][1]}})),
        sc('Tap the '+(lr?'RIGHT':'BOTTOM')+' zone, then swipe',[tp(...z[1]),sw(up)],resolve('d',c,{tap:{x:z[1][0],y:z[1][1]}}))]}
    case'e':return[sc('Tap during the celebration, then swipe',[tp(.5,.3),sw(up)],resolve('e',c,{tapped:true})),sc('Swipe straight away (no tap)',[sw(up)],resolve('e',c,{tapped:false}))];
    case'f':{const lr=c.axis==='lr',A=lr?[[.15,.7],[.4,.5],[.7,.25]]:[[.5,.15],[.55,.35],[.5,.55]],B=lr?[[.85,.7],[.6,.5],[.3,.25]]:[[.5,.88],[.45,.68],[.5,.45]];
      return[sc('Swipe STARTS on the '+(lr?'left':'top')+' half',[sw(A)],resolve('f',c,inf(A))),sc('Swipe STARTS on the '+(lr?'right':'bottom')+' half',[sw(B)],resolve('f',c,inf(B)))]}
    case'g':{const N={TL:'top-left',TR:'top-right',BL:'bottom-left',BR:'bottom-right'};
      return['TL','TR','BL','BR'].map(q=>sc('Swipe, then tilt the '+N[q]+' corner down',[sw(up),tl(q)],c[q]==='R'?null:c[q]))}
    case'h':{const pair=c.pair==='rand'?'bw':c.pair;
      return[sc('Next toss is '+lab(c.light)+': the LIGHT side stays lit longer',[{t:'hint',next:c.light,pair}],c.light),sc('Next toss is '+lab(opp(c.light))+': the DARK side stays lit longer',[{t:'hint',next:opp(c.light),pair}],opp(c.light))]}
    case'i':return[sc('Press the side sensor ONCE (odd)',[{t:'side',n:1}],resolve('i',c,{fp:1})),sc('Press the side sensor TWICE (even)',[{t:'side',n:2}],resolve('i',c,{fp:2}))];
  }
  return[];
}

function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
const SX=34,SY=30,SW=232,SH=440,sp=(u,v)=>[SX+u*SW,SY+v*SH];
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

function polyAt(pts,p){
  const P=pts.map(q=>sp(q[0],q[1])),L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const d=L[L.length-1]*p;let i=1;while(i<P.length-1&&L[i]<d)i++;
  const f=(d-L[i-1])/((L[i]-L[i-1])||1),x=P[i-1][0]+(P[i][0]-P[i-1][0])*f,y=P[i-1][1]+(P[i][1]-P[i-1][1])*f;
  return{x,y,trail:P.slice(0,i).concat([[x,y]])};
}
function finger(g,x,y,a){g.save();g.globalAlpha=a;g.fillStyle='rgba(255,255,255,.35)';g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.arc(x,y,17,0,Math.PI*2);g.fill();g.stroke();g.restore()}
function ripple(g,x,y,p){g.save();g.strokeStyle='rgba(255,214,10,'+(1-p)+')';g.lineWidth=3;g.beginPath();g.arc(x,y,12+p*34,0,Math.PI*2);g.stroke();g.restore()}

function drawDemo(g,seg,p,k){
  const st=seg.st,c=S.cfg[k];
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,300,500);g.save();
  if(st.t==='tilt'){const e=Math.sin(Math.min(1,p*3)*Math.PI/2)*(p>.85?(1-p)/.15:1);g.translate(150,250);g.rotate((st.c[1]==='L'?-1:1)*.1*e);g.scale(1,1+(st.c[0]==='T'?-1:1)*.035*e);g.translate(-150,-250)}
  g.fillStyle='#1c1c2e';rr(g,20,14,260,472,34);g.fill();g.strokeStyle='#4a4a6a';g.lineWidth=3;g.stroke();
  const gr=g.createLinearGradient(0,30,0,470);gr.addColorStop(0,'#2a1b6e');gr.addColorStop(1,'#0e0a26');g.fillStyle=gr;rr(g,SX,SY,SW,SH,22);g.fill();
  g.save();rr(g,SX,SY,SW,SH,22);g.clip();
  /* zone guides */
  if(k==='d'||k==='f'){g.strokeStyle='rgba(255,255,255,.25)';g.setLineDash([6,6]);g.lineWidth=2;g.beginPath();if(c.axis==='lr'){g.moveTo(150,SY);g.lineTo(150,SY+SH)}else{g.moveTo(SX,250);g.lineTo(SX+SW,250)}g.stroke();g.setLineDash([])}
  /* colour hint halves */
  if(st.t==='hint'){const pr=PAIRS[st.pair],ph=(p*3.3)%1,lit=ph<(st.next===c.light?.72:.28);
    g.globalAlpha=lit?.95:.2;g.fillStyle=pr[0];g.fillRect(SX,SY,SW/2,SH);g.globalAlpha=lit?.2:.95;g.fillStyle=pr[1];g.fillRect(SX+SW/2,SY,SW/2,SH);g.globalAlpha=1}
  g.restore();
  /* coin */
  let cy=250;if(st.t==='swipe'&&p>.4)cy-=Math.sin((p-.4)/.6*Math.PI)*80;
  const cg=g.createRadialGradient(135,cy-18,6,150,cy,56);cg.addColorStop(0,'#fff3b0');cg.addColorStop(.6,'#e8b52b');cg.addColorStop(1,'#9a6a08');
  g.fillStyle=cg;g.beginPath();g.arc(150,cy,54,0,Math.PI*2);g.fill();g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=4;g.stroke();
  const shown=st.t==='res'?seg.s.res:undefined;
  g.fillStyle='#7a4d00';g.font='800 46px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(shown===undefined?'?':shown===null?'?':shown,150,cy+2);
  /* tilt corners */
  if(st.t==='tilt'){const q=st.c,x=q[1]==='L'?SX+16:SX+SW-16,y=q[0]==='T'?SY+16:SY+SH-16;g.fillStyle='#ffd60a';g.beginPath();g.arc(x,y,9+4*Math.sin(p*20),0,Math.PI*2);g.fill();g.fillStyle='#fff';g.font='700 20px system-ui';g.fillText('\u2193',x,y+ (q[0]==='T'?26:-26))}
  g.restore();
  /* finger */
  if(st.t==='swipe'){const q=polyAt(st.pts,ease(Math.min(1,p/.8)));
    g.strokeStyle='rgba(255,214,10,.85)';g.lineWidth=5;g.lineCap='round';g.lineJoin='round';g.beginPath();q.trail.forEach((a,i)=>g[i?'lineTo':'moveTo'](a[0],a[1]));g.stroke();
    finger(g,q.x,q.y,p<.85?1:(1-p)/.15)}
  else if(st.t==='tap'){const q=sp(st.x,st.y);ripple(g,q[0],q[1],p);finger(g,q[0],q[1],p<.7?1:(1-p)/.3)}
  else if(st.t==='side'){const ph=(p*(st.n*520+400)/520)%1,n=Math.floor(p*(st.n*520+400)/520);
    g.fillStyle=n<st.n?'#ffd60a':'#555';g.fillRect(282,150,6,80);
    if(n<st.n){ripple(g,285,190,ph);finger(g,292-8*Math.sin(ph*Math.PI),190,.95)}}
}

function demoStop(){cancelAnimationFrame(demo.raf);demo.raf=0}
function demoStart(k){
  demoStop();
  const sc=buildScenes(k),g=$('demoCv').getContext('2d'),segs=[];let t=0;
  const dur={swipe:1100,tap:650,tilt:1600,hint:3300};
  sc.forEach(s=>{s.steps.forEach(st=>{const d=st.t==='side'?st.n*520+400:dur[st.t];segs.push({s,st,a:t,b:t+d});t+=d});segs.push({s,st:{t:'res'},a:t,b:t+1600});t+=1600});
  const t0=performance.now();let lastS=null;
  (function frame(now){
    const tt=(now-t0)%t,seg=segs.find(x=>tt>=x.a&&tt<x.b)||segs[0];
    drawDemo(g,seg,(tt-seg.a)/(seg.b-seg.a),k);
    if(seg.s!==lastS){lastS=seg.s;$('demoCap').textContent=seg.s.cap}
    $('demoRes').textContent=seg.st.t==='res'?'\u2192 '+lab(seg.s.res):'\u00a0';
    demo.raf=requestAnimationFrame(frame);
  })(performance.now());
}
