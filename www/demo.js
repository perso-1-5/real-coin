'use strict';
/* Animated previews: a phone, a finger and the result, using the CURRENT settings and the REAL rule code. */
const demo={raf:0};
const swp=pts=>({t:'swipe',pts}),tpp=(x,y)=>({t:'tap',x,y}),tl=c=>({t:'tilt',c});
const showRes=v=>v===undefined?'':v===null?'NORMAL RESULT':lab(v);

/* resample a polyline into dense points (real touch events are dense) */
function dense(P,step){
  const o=[P[0]];
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/step));for(let k=1;k<=n;k++)o.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n})}
  return o.map((q,i)=>({x:q.x,y:q.y,t:i*16}));
}
/* run one rule on a normalised path (0..1 of the screen) */
function sceneEval(id,path,extra){
  const W=innerWidth,Hh=innerHeight,P=dense(path.map(q=>({x:q[0]*W,y:q[1]*Hh})),8),an=GS.analyze(P,W,Hh);
  const x=Object.assign({an,pts:P,W,H:Hh,tossIdx:1,tap:null,tapped:false,holdMs:null,col:null,pre:null},extra);
  return FMAP[id].eval(x,S.cfg[id]);
}

function buildScenes(id){
  const c=S.cfg[id],sc=(cap,steps,res)=>({cap,steps,res}),
    up=[[.5,.85],[.5,.5],[.5,.15]],dn=[[.5,.15],[.5,.5],[.5,.85]],
    lf=[[.75,.8],[.7,.55],[.5,.35],[.2,.3]],rt=[[.25,.8],[.3,.55],[.5,.35],[.8,.3]],hz=[[.15,.5],[.5,.52],[.85,.5]],
    ev=(p,x)=>sceneEval(id,p,x);
  const W=innerWidth,Hh=innerHeight;
  switch(id){
    case'a':return[sc('Swipe ends towards the LEFT',[swp(lf)],ev(lf)),sc('Swipe ends towards the RIGHT',[swp(rt)],ev(rt))];
    case'start':{const L=[[.7,.85],[.5,.65],[.35,.4],[.3,.15]],R=[[.3,.85],[.5,.65],[.65,.4],[.7,.15]];
      return[sc('Starts leaning LEFT by more than 10\u00b0',[swp(L)],ev(L)),sc('Starts leaning RIGHT by more than 10\u00b0',[swp(R)],ev(R)),sc('Starts almost straight (under 10\u00b0): random',[swp(up)],ev(up))]}
    case'b':return[sc('Swipe ends going UP',[swp(up)],ev(up)),sc('Swipe ends going DOWN',[swp(dn)],ev(dn))];
    case'c':return[sc('VERTICAL swipe',[swp(up)],ev(up)),sc('SIDEWAYS swipe',[swp(hz)],ev(hz))];
    case'd':{const lr=c.axis==='lr',z=lr?[[.2,.5],[.8,.5]]:[[.5,.22],[.5,.78]],T=q=>({tap:{x:q[0],y:q[1]}});
      return[sc('The first toss can not be controlled',[swp(up)],undefined),
        sc('After a toss, tap the '+(lr?'LEFT':'TOP')+' zone, then swipe',[tpp(...z[0]),swp(up)],ev(up,T(z[0]))),
        sc('Tap the '+(lr?'RIGHT':'BOTTOM')+' zone, then swipe',[tpp(...z[1]),swp(up)],ev(up,T(z[1])))]}
    case'e':return[sc('Tap after the toss, then swipe',[tpp(.5,.3),swp(up)],ev(up,{tapped:true})),sc('Swipe straight away, no tap',[swp(up)],ev(up,{tapped:false}))];
    case'f':{const lr=c.axis==='lr',A=lr?[[.15,.7],[.4,.5],[.7,.25]]:[[.5,.15],[.55,.35],[.5,.55]],B=lr?[[.85,.7],[.6,.5],[.3,.25]]:[[.5,.88],[.45,.68],[.5,.45]];
      return[sc('Swipe STARTS on the '+(lr?'left':'top')+' half',[swp(A)],ev(A)),sc('Swipe STARTS on the '+(lr?'right':'bottom')+' half',[swp(B)],ev(B))]}
    case'dirbox':{
      const sq=c.geom==='square',s=Math.min(W,Hh),dg=sq?[.3*s/W,.3*s/Hh]:[.3,.3],
        U=[[.5,.8],[.5,.5],[.5,.2]],R=[[.2,.5],[.5,.5],[.8,.5]],D=[[.5,.2],[.5,.5],[.5,.8]],Lf=[[.8,.5],[.5,.5],[.2,.5]],
        X=[[.5-dg[0],.5-dg[1]],[.5,.5],[.5+dg[0],.5+dg[1]]];
      return[sc('Swipe UP (top sector)',[swp(U)],ev(U)),sc('Swipe RIGHT (right sector)',[swp(R)],ev(R)),sc('Swipe DOWN (bottom sector)',[swp(D)],ev(D)),sc('Swipe LEFT (left sector)',[swp(Lf)],ev(Lf)),sc('Exactly along a diagonal: random',[swp(X)],ev(X))]}
    case'vgest':{
      const kind=c.pattern,where=c.where;
      const P={V:{end:[[.45,.9],[.45,.3],[.5,.55],[.55,.3]],start:[[.4,.55],[.45,.8],[.5,.55],[.5,.1]]},
               A:{end:[[.3,.9],[.3,.5],[.45,.25],[.6,.5]],start:[[.4,.5],[.5,.15],[.6,.5],[.6,.9]]}}[kind][where];
      return[sc((kind==='V'?'A V':'An inverted V')+' at the '+where+' of the swipe',[swp(P)],ev(P)),sc('A plain swipe: pattern not found',[swp(up)],ev(up))]}
    case'hold':{
      const lim=S.hold.ms,fm=GS.fmtHold,short=Math.max(50,Math.round(lim*.5)),long_=Math.round(lim*1.5)+100;
      return[sc('Touch, wait '+fm(short)+', then swipe (limit '+fm(lim)+')',[{t:'hold',d:1300,k:.5,txt:fm(short)},swp(up)],ev(up,{holdMs:short})),
             sc('Touch, wait '+fm(long_)+', then swipe',[{t:'hold',d:1700,k:1.5,txt:fm(long_)},swp(up)],ev(up,{holdMs:long_})),
             sc('Exactly on the limit ('+fm(lim)+') counts as within',[{t:'hold',d:1500,k:1,txt:fm(lim)},swp(up)],ev(up,{holdMs:lim}))]}
    case'stroke':{
      const out=[],pat=[['p_up','Straight stroke UP',[[.5,.85],[.5,.5],[.5,.15]]],['p_down','Straight stroke DOWN',[[.5,.15],[.5,.5],[.5,.85]]],
        ['p_downUp','Down first, then UP',[[.5,.4],[.5,.8],[.5,.1]]],['p_upDown','Up first, then DOWN',[[.5,.7],[.5,.25],[.5,.6]]]];
      (S.lines||[]).forEach((l,i)=>{
        const h=l.o==='h',reach=h?[[.5,.9],[.5,.5],[.5,.08]]:[[.08,.5],[.5,.5],[.92,.5]],
          miss=h?(l.pos<.7?[[.5,.9],[.5,.7],[.5,Math.min(.85,l.pos+.1)]]:[[.5,.1],[.5,.3],[.5,Math.max(.15,l.pos-.1)]]):(l.pos<.5?[[.9,.8],[.88,.55],[.85,.3]]:[[.1,.8],[.12,.55],[.15,.3]]);
        out.push(sc('Line '+(i+1)+': stroke REACHES it',[swp(reach)],ev(reach)),sc('Line '+(i+1)+': stroke does NOT reach it',[swp(miss)],ev(miss)));
      });
      pat.forEach(([k,t,p])=>{if(c[k]!=='O'&&out.length<8)out.push(sc(t,[swp(p)],ev(p)))});
      if(!out.length)out.push(sc('Nothing is set yet. Add a line or pick a pattern result',[swp(up)],ev(up)));
      return out}
    case'actions':{
      const pt={normal:[[.15,.8],[.5,.5],[.9,.25]],up:up,curveL:[[.55,.85],[.2,.5],[.55,.15]],curveR:[[.45,.85],[.8,.5],[.45,.15]],downUp:[[.5,.4],[.5,.8],[.5,.1]],
        hookStart:[[.7,.8],[.55,.8],[.5,.78],[.5,.1]],hookEnd:[[.5,.9],[.5,.2],[.55,.18],[.7,.18]]};
      return ACTIONS.map(([k,t])=>sc(t,[swp(pt[k])],ev(pt[k])))}
    case'seq':{
      const q=S.seq,out=[];
      if(!q.list.length)return[sc('Add some results to the list first',[swp(up)],undefined)];
      for(let i=0;i<Math.min(3,Math.max(1,q.list.length-q.pos));i++){const j=Math.min(q.pos+i,q.list.length-1);out.push(sc('Toss '+(i+1)+' from now uses entry '+(j+1)+(q.pos+i>=q.list.length?' (list finished: normal rules)':''),[swp(up)],q.pos+i<q.list.length?q.list[j]:null))}
      return out}
    case'colour':{
      const c2=S.cfg.colour,seq=colorSeq(c2),out=[];
      if(seq.length<2)return[sc('Pick at least 2 colours',[swp(up)],undefined)];
      let cur=S.cc&&seq.includes(S.cc)?S.cc:seq[0];
      for(let i=0;i<Math.min(4,seq.length);i++){const nx=nextColorId(cur,c2),r=cmpColors(cur,nx,c2);
        out.push(sc('Background goes '+colorById(cur).name+' \u2192 '+colorById(nx).name,[{t:'colors',a:colorById(cur),b:colorById(nx)}],r));cur=nx}
      return out}
    case'lights':return[sc('The chosen bulb: 2nd pulse BRIGHTER = Heads',[{t:'bulbs',next:'H'}],'H'),sc('The chosen bulb: 2nd pulse DIMMER = Tails',[{t:'bulbs',next:'T'}],'T')];
    case'g':{const N={TL:'top-left',TR:'top-right',BL:'bottom-left',BR:'bottom-right'};
      return['TL','TR','BL','BR'].map(q=>sc('Idea: swipe, then tilt the '+N[q]+' corner down',[swp(up),tl(q)],undefined))}
    case'i':return[sc('Idea: press the side sensor ONCE',[{t:'side',n:1}],undefined),sc('Idea: press the side sensor TWICE',[{t:'side',n:2}],undefined)];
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
function glow(g,x,y,r,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,244,214,'+a+')');gr.addColorStop(1,'rgba(255,244,214,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
const lights=(()=>{let s=7;return()=>{s=(s*16807)%2147483647;return s/2147483647}})();

function drawDemo(g,seg,p,k){
  const st=seg.st,c=S.cfg[k]||{};
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,300,500);g.save();
  if(st.t==='tilt'){const e=Math.sin(Math.min(1,p*3)*Math.PI/2)*(p>.85?(1-p)/.15:1);g.translate(150,250);g.rotate((st.c[1]==='L'?-1:1)*.1*e);g.scale(1,1+(st.c[0]==='T'?-1:1)*.035*e);g.translate(-150,-250)}
  g.fillStyle='#1c1c2e';rr(g,20,14,260,472,34);g.fill();g.strokeStyle='#4a4a6a';g.lineWidth=3;g.stroke();
  let bg=['#2a1b6e','#0e0a26'];
  if(st.t==='colors'){const f=Math.min(1,Math.max(0,(p-.35)/.25)),A=st.a.hex,B=st.b.hex;bg=[mixHex(A,B,f),mixHex(mixHex(A,'#000000',.6),mixHex(B,'#000000',.6),f)]}
  const gr=g.createLinearGradient(0,30,0,470);gr.addColorStop(0,bg[0]);gr.addColorStop(1,bg[1]);g.fillStyle=gr;rr(g,SX,SY,SW,SH,22);g.fill();
  g.save();rr(g,SX,SY,SW,SH,22);g.clip();
  g.strokeStyle='rgba(255,255,255,.25)';g.setLineDash([6,6]);g.lineWidth=2;
  if(k==='d'||k==='f'){g.beginPath();if(c.axis==='lr'){g.moveTo(150,SY);g.lineTo(150,SY+SH)}else{g.moveTo(SX,250);g.lineTo(SX+SW,250)}g.stroke()}
  if(k==='start'){g.strokeStyle='rgba(255,138,0,.7)';g.beginPath();g.moveTo(150,SY);g.lineTo(150,SY+SH);g.stroke()}
  if(k==='dirbox'){const sq=c.geom==='square',s=Math.min(SW,SH),w=sq?s:SW,h=sq?s:SH,x0=150-w/2,y0=250-h/2;
    g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+w,y0+h);g.moveTo(x0+w,y0);g.lineTo(x0,y0+h);g.stroke();g.setLineDash([]);g.strokeRect(x0,y0,w,h)}
  if(k==='stroke'){g.setLineDash([]);(S.lines||[]).forEach((l,i)=>{g.strokeStyle=['#ff4f9a','#30d158','#5ac8fa','#ffd60a'][i%4];g.lineWidth=3;g.beginPath();if(l.o==='h'){const y=SY+SH*l.pos;g.moveTo(SX,y);g.lineTo(SX+SW,y)}else{const x=SX+SW*l.pos;g.moveTo(x,SY);g.lineTo(x,SY+SH)}g.stroke()})}
  g.setLineDash([]);
  /* celebration lights */
  if(st.t==='bulbs'){
    const t=p*L_TOTAL,pk=seg.peaks||(seg.peaks=makePeaks(st.next,lights)),pl=pulseAt(t),bulb=S.cfg.lights.bulb,pos=bulbPositions(SW,SH,SW/2,SH/2,54,t);
    g.globalCompositeOperation='lighter';
    BULBS.forEach(id=>{let a=L_BASE;if(id===bulb&&pl.k>=0)a=L_BASE+(pk[pl.k]-L_BASE)*pl.a;const q=pos[id];glow(g,SX+q.x,SY+q.y,id==='o1'||id[0]==='o'?20:34,a*1.5);
      if(id===bulb){g.globalCompositeOperation='source-over';g.strokeStyle='#ff8a00';g.lineWidth=2;g.beginPath();g.arc(SX+q.x,SY+q.y,7,0,Math.PI*2);g.stroke();g.globalCompositeOperation='lighter'}});
    g.globalCompositeOperation='source-over';
  }
  g.restore();
  /* coin */
  let cy=250;if(st.t==='swipe'&&p>.4)cy-=Math.sin((p-.4)/.6*Math.PI)*80;
  const cg=g.createRadialGradient(135,cy-18,6,150,cy,56);cg.addColorStop(0,'#fff3b0');cg.addColorStop(.6,'#e8b52b');cg.addColorStop(1,'#9a6a08');
  g.fillStyle=cg;g.beginPath();g.arc(150,cy,54,0,Math.PI*2);g.fill();g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=4;g.stroke();
  const shown=st.t==='res'?seg.s.res:undefined;
  g.fillStyle='#7a4d00';g.font='800 46px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(shown===undefined||shown===null||shown==='R'?'?':shown,150,cy+2);
  if(st.t==='colors'){g.fillStyle='#fff';g.font='700 15px system-ui';g.shadowColor='#000';g.shadowBlur=6;g.fillText(p<.5?st.a.name:st.b.name,150,SY+30);g.shadowBlur=0}
  if(st.t==='tilt'){const q=st.c,x=q[1]==='L'?SX+16:SX+SW-16,y=q[0]==='T'?SY+16:SY+SH-16;g.fillStyle='#ffd60a';g.beginPath();g.arc(x,y,9+4*Math.sin(p*20),0,Math.PI*2);g.fill();g.fillStyle='#fff';g.font='700 20px system-ui';g.fillText('\u2193',x,y+(q[0]==='T'?26:-26))}
  g.restore();
  if(st.t==='swipe'){const q=polyAt(st.pts,ease(Math.min(1,p/.8)));
    g.strokeStyle='rgba(255,214,10,.85)';g.lineWidth=5;g.lineCap='round';g.lineJoin='round';g.beginPath();q.trail.forEach((a,i)=>g[i?'lineTo':'moveTo'](a[0],a[1]));g.stroke();
    finger(g,q.x,q.y,p<.85?1:(1-p)/.15)}
  else if(st.t==='tap'){const q=sp(st.x,st.y);ripple(g,q[0],q[1],p);finger(g,q[0],q[1],p<.7?1:(1-p)/.3)}
  else if(st.t==='hold'){const q=sp(.5,.82),f=Math.min(1,p/.85);finger(g,q[0],q[1],p<.9?1:(1-p)/.1);
    g.strokeStyle='#ffd60a';g.lineWidth=4;g.beginPath();g.arc(q[0],q[1],26,-Math.PI/2,-Math.PI/2+Math.PI*2*f*Math.min(1,st.k));g.stroke();
    g.fillStyle='#fff';g.font='700 16px system-ui';g.textAlign='center';g.fillText(st.txt,q[0],q[1]-42)}
  else if(st.t==='side'){const ph=(p*(st.n*520+400)/520)%1,n=Math.floor(p*(st.n*520+400)/520);
    g.fillStyle=n<st.n?'#ffd60a':'#555';g.fillRect(282,150,6,80);
    if(n<st.n){ripple(g,285,190,ph);finger(g,292-8*Math.sin(ph*Math.PI),190,.95)}}
}

function demoStop(){cancelAnimationFrame(demo.raf);demo.raf=0}
function demoStart(id){
  demoStop();
  const sc=buildScenes(id),g=$('demoCv').getContext('2d'),segs=[];let t=0;
  const dur={swipe:1100,tap:650,tilt:1600,bulbs:L_TOTAL+300,colors:2200};
  sc.forEach(s=>{s.steps.forEach(st=>{const d=st.t==='side'?st.n*520+400:st.t==='hold'?st.d:dur[st.t];segs.push({s,st,a:t,b:t+d});t+=d});segs.push({s,st:{t:'res'},a:t,b:t+1600});t+=1600});
  if(!segs.length)return;
  const t0=performance.now();let lastS=null;
  (function frame(now){
    const tt=REDUCE.matches?segs[segs.length-1].a:(now-t0)%t,seg=segs.find(x=>tt>=x.a&&tt<x.b)||segs[segs.length-1];
    drawDemo(g,seg,Math.min(.999,(tt-seg.a)/(seg.b-seg.a)),id);
    if(seg.s!==lastS){lastS=seg.s;$('demoCap').textContent=seg.s.cap}
    $('demoRes').textContent=seg.st.t==='res'&&seg.s.res!==undefined?'\u2192 '+showRes(seg.s.res):'\u00a0';
    demo.raf=requestAnimationFrame(frame);
  })(performance.now());
}
