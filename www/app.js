'use strict';
/* ---------- runtime state ---------- */
let phase='idle',tossIdx=0,tap=null,tapped=false,celebTok=0,pre=null,G=null;
const tapReset=()=>{tap=null;tapped=false};

/* ---------- colour per toss ---------- */
function colourCtx(){
  if(!(S.cheat&&S.on.colour))return null;
  const seq=colorSeq(S.cfg.colour);if(!seq.length)return null;
  const cur=S.cc&&colorById(S.cc)?S.cc:seq[seq.length-1];
  return{cur,next:nextColorId(cur,S.cfg.colour)};
}
function rollColour(col){
  if(!S.newTheme)return;
  if(col)S.cc=col.next;
  else{const l=allColors().filter(c=>c.id!==S.cc);S.cc=l[Math.floor(Math.random()*l.length)].id}
  save();applyBg();
}

/* ---------- toss + celebration ---------- */
function endVisuals(){
  $('rays').classList.remove('on');$('result').classList.remove('show');$('coinWrap').classList.remove('win');lightsStop();
}
async function celebrate(res,my){
  const r=$('result');r.classList.remove('show');void r.offsetWidth;r.textContent=res==='H'?'HEADS':'TAILS';r.classList.add('show');
  $('rays').classList.add('on');$('coinWrap').classList.add('win');
  [$('flash'),$('rings')].forEach(e=>{e.classList.remove('go');void e.offsetWidth;e.classList.add('go')});
  sfx.land();setTimeout(sfx.win,100);sfx.pop(.05);sfx.pop(.35);buzz(60);
  cannons();
  setTimeout(()=>{if(celebTok===my)cannons()},380);
  setTimeout(()=>{if(celebTok===my)rain(110)},800);
  let wait=3400;
  if(S.cheat&&S.on.lights&&!REDUCE.matches){
    pre=plannedNext({tossIdx,tap:null,tapped:false})||rnd();
    lightsStart(pre,S.cfg.lights.bulb);wait=Math.max(wait,L_TOTAL+100);
  }else if(S.cheat&&S.on.lights)pre=plannedNext({tossIdx,tap:null,tapped:false})||rnd();
  await sleep(wait);
  if(celebTok!==my)return;
  endVisuals();phase='idle';
}
async function doToss(an,pts,holdMs){
  const my=++celebTok;endVisuals();clearConfetti();phase='flight';$('tip').style.opacity=0;sfx.whoosh();
  const col=colourCtx();
  const x={an,pts,W:innerWidth,H:innerHeight,tossIdx,tap,tapped,holdMs,col,pre};
  let res;if(S.cheat)res=decide(x);else{lastRule=null;res=rnd()}
  tapReset();pre=null;
  rollColour(col);
  if(typeof refreshStatus==='function')refreshStatus();
  await flight(()=>res);
  tossIdx++;phase='celebrate';
  await celebrate(res,my);
}

/* ---------- gestures ---------- */
const modalOpen=()=>document.querySelector('.modal.open');
const holdPicker=()=>!(S.cheat&&S.on.hold);          /* hold-to-pick is off while hold-time control is on (Settings has Choose coin) */
function hitCoin(e){const r=$('coinWrap').getBoundingClientRect();return Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))<=r.width*.62}
$('app').addEventListener('pointerdown',e=>{
  if(modalOpen()||e.target.closest('button,.modal'))return;
  ac();
  if(G){G.multi=true;return}
  const t0=performance.now();
  G={id:e.pointerId,t0,pts:[{x:e.clientX,y:e.clientY,t:0}],onCoin:hitCoin(e),moved:false,multi:false,long:false,holdMs:null};
  if(holdPicker())G.lp=setTimeout(()=>{if(G&&!G.moved&&!G.multi&&G.onCoin&&phase!=='flight'){G.long=true;renderCoins();openModal('mCoins')}},600);
});
addEventListener('pointermove',e=>{
  if(!G||e.pointerId!==G.id)return;
  const now=performance.now();
  G.pts.push({x:e.clientX,y:e.clientY,t:now-G.t0});
  const f=G.pts[0];
  if(!G.moved&&Math.hypot(e.clientX-f.x,e.clientY-f.y)>14){G.moved=true;G.holdMs=now-G.t0;clearTimeout(G.lp)}
});
addEventListener('pointerup',e=>{if(G&&e.pointerId===G.id){const g=G;G=null;finish(g)}});
addEventListener('pointercancel',e=>{if(G&&e.pointerId===G.id){clearTimeout(G.lp);G=null}});
function finish(g){
  clearTimeout(g.lp);if(g.long||g.multi)return;
  const dur=performance.now()-g.t0,f=g.pts[0],l=g.pts[g.pts.length-1],dx=l.x-f.x,dy=l.y-f.y;
  if(!g.moved||Math.hypot(dx,dy)<30){if(dur<350)onTap(l.x,l.y);return}
  if(dur-(g.holdMs||0)>1500||phase==='flight')return;
  if(!S.cheat&&!g.onCoin)return;
  const an=GS.analyze(g.pts,innerWidth,innerHeight);
  doToss(an,g.pts,g.holdMs);
}
function onTap(x,y){
  if(phase==='flight'||!S.cheat)return;
  tap={x:x/innerWidth,y:y/innerHeight};tapped=true;
  if(S.vib)buzz(20);
}

/* ---------- start ---------- */
buildCoin(curCoin());applyBg();
idb.all().then(list=>{list.forEach(c=>{c.custom=true;COINS.push(c)});if(S.coin&&COINS.some(c=>c.id===S.coin)){buildCoin(curCoin());applyBg()}}).catch(()=>{});
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js').catch(()=>{});
