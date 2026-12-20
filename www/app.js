'use strict';
/* ---------- runtime state ---------- */
let phase='idle',tossCount=0,lastTap=null,tapped=false,fp=0,forced=null,celebTok=0,lightSide='L',hintRAF=0,hintT0=0,hintLast='',openRow=null,liveT=0,infoMode=null;
window.rhtFingerTap=()=>{if(S.cheat&&S.mode==='i'&&phase!=='flight')fp++};   // hook for a future native fingerprint service
const clearInputs=()=>{lastTap=null;tapped=false;fp=0};
const openModal=id=>$(id).classList.add('open');
function closeModal(id){$(id).classList.remove('open');if(id==='mDemo')demoStop();if(id==='mSecret'){clearInterval(liveT);liveT=0}}

/* what the next toss will be, when it is already known */
function previewNext(){
  if(forced)return forced;
  if(!S.cheat||!S.mode)return null;
  const m=S.mode,c=S.cfg[m];
  if(m==='d'&&tossCount>0&&lastTap)return resolve('d',c,{tap:lastTap});
  if(m==='e')return resolve('e',c,{tapped});
  if(m==='i')return resolve('i',c,{fp});
  return null;
}
function decideNow(info,corner){
  let r=forced;forced=null;
  if(!r&&S.cheat&&S.mode)r=resolve(S.mode,S.cfg[S.mode],Object.assign({},info,{tap:tossCount>0?lastTap:null,tapped,fp,corner}));
  clearInputs();
  return r||rnd();
}

/* ---------- toss + celebration ---------- */
function endVisuals(){
  ['rays','lights'].forEach(i=>$(i).classList.remove('on'));
  $('result').classList.remove('show');$('coinWrap').classList.remove('win');$('halves').classList.remove('on');
  cancelAnimationFrame(hintRAF);hintRAF=0;
}
function hintStart(){
  const hc=S.cfg.h,key=hc.pair==='rand'?Object.keys(PAIRS)[Math.random()*4|0]:hc.pair,pr=PAIRS[key];
  lightSide=Math.random()<.5?'L':'R';
  const L=$(lightSide==='L'?'hL':'hR'),D=$(lightSide==='L'?'hR':'hL');
  L.style.background=pr[0];D.style.background=pr[1];
  $('halves').classList.add('on');hintT0=performance.now();hintLast='';
  (function f(now){
    const n=previewNext(),frac=n?(n===hc.light?.72:.28):.5,lit=((now-hintT0)%1000)/1000<frac,k=lit?'1':'0';
    if(k!==hintLast){hintLast=k;L.style.opacity=lit?.95:.18;D.style.opacity=lit?.18:.95}
    hintRAF=requestAnimationFrame(f);
  })(performance.now());
}
async function celebrate(res,my){
  const r=$('result');r.classList.remove('show');void r.offsetWidth;r.textContent=res==='H'?'HEADS':'TAILS';r.classList.add('show');
  $('rays').classList.add('on');$('lights').classList.add('on');$('coinWrap').classList.add('win');
  [$('flash'),$('rings')].forEach(e=>{e.classList.remove('go');void e.offsetWidth;e.classList.add('go')});
  sfx.land();setTimeout(sfx.win,100);sfx.pop(.05);sfx.pop(.35);buzz(60);
  cannons();
  setTimeout(()=>{if(celebTok===my)cannons()},380);
  setTimeout(()=>{if(celebTok===my)rain(110)},800);
  if(S.cheat&&S.hOn)hintStart();
  await sleep(3400);
  if(celebTok!==my)return;
  endVisuals();phase='idle';
}
async function doToss(info){
  const my=++celebTok;endVisuals();clearConfetti();phase='flight';$('tip').style.opacity=0;sfx.whoosh();
  const gm=S.cheat&&S.mode==='g';
  const res=await flight(()=>decideNow(info,gm?tiltCorner():null),gm?1000:0);
  tossCount++;phase='celebrate';
  await celebrate(res,my);
}

/* ---------- gestures ---------- */
let G=null;
const modalOpen=()=>document.querySelector('.modal.open');
function hitCoin(e){const r=$('coinWrap').getBoundingClientRect();return Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))<=r.width*.62}
$('app').addEventListener('pointerdown',e=>{
  if(modalOpen()||e.target.closest('button,.modal'))return;
  ac();
  if(G){G.multi=true;return}
  G={id:e.pointerId,t0:performance.now(),pts:[[e.clientX,e.clientY]],onCoin:hitCoin(e),moved:false,multi:false,long:false};
  G.lp=setTimeout(()=>{if(G&&!G.moved&&!G.multi&&G.onCoin&&phase!=='flight'){G.long=true;renderCoins();openModal('mCoins')}},600);
});
addEventListener('pointermove',e=>{
  if(!G||e.pointerId!==G.id)return;
  G.pts.push([e.clientX,e.clientY]);
  const f=G.pts[0];if(Math.hypot(e.clientX-f[0],e.clientY-f[1])>14){G.moved=true;clearTimeout(G.lp)}
});
addEventListener('pointerup',e=>{if(G&&e.pointerId===G.id){const g=G;G=null;finish(g)}});
addEventListener('pointercancel',e=>{if(G&&e.pointerId===G.id){clearTimeout(G.lp);G=null}});
function finish(g){
  clearTimeout(g.lp);if(g.long||g.multi)return;
  const dur=performance.now()-g.t0,f=g.pts[0],l=g.pts[g.pts.length-1],dx=l[0]-f[0],dy=l[1]-f[1];
  if(!g.moved||Math.hypot(dx,dy)<30){if(dur<350)onTap(l[0],l[1]);return}
  if(dur>1500||phase==='flight')return;
  if(!S.cheat&&!g.onCoin)return;
  let acc=0,i=g.pts.length-1;while(i>0&&acc<60){acc+=Math.hypot(g.pts[i][0]-g.pts[i-1][0],g.pts[i][1]-g.pts[i-1][1]);i--}
  doToss({dx,dy,hx:l[0]-g.pts[i][0],hy:l[1]-g.pts[i][1],sx:f[0]/innerWidth,sy:f[1]/innerHeight});
}
function onTap(x,y){
  if(phase==='flight'||!S.cheat)return;
  if(phase==='celebrate'&&S.hOn&&S.cfg.h.force==='1'){forced=(x<innerWidth/2?'L':'R')===lightSide?S.cfg.h.light:opp(S.cfg.h.light);if(S.vib)buzz(20);return}
  if(S.mode==='d'&&tossCount>0)lastTap={x:x/innerWidth,y:y/innerHeight};
  if(S.mode==='e')tapped=true;
  if(S.vib)buzz(20);
}

/* ---------- modal plumbing ---------- */
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeModal(b.closest('.modal').id));
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m&&m.id!=='mCrop')closeModal(m.id)}));
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- settings (themes + sound only) ---------- */
function syncSettings(){document.querySelectorAll('.theme').forEach(b=>b.classList.toggle('sel',b.dataset.t===S.theme));$('soundToggle').checked=S.sound}
(function(){
  const g=$('themeGrid');
  [['auto','Auto']].concat(Object.keys(THEMES).map(k=>[k,k[0].toUpperCase()+k.slice(1)])).forEach(([k,n])=>{
    const b=document.createElement('button');b.className='theme';b.dataset.t=k;b.textContent=n;
    b.style.background=k==='auto'?'linear-gradient(135deg,#444,#999)':'linear-gradient(135deg,'+THEMES[k].join(',')+')';
    b.onclick=()=>{S.theme=k;save();applyBg();syncSettings()};g.appendChild(b);
    if(k==='auto'){   // secret entry: tap, tap, then press and HOLD the 3rd time for 3 seconds
      let taps=[],tm=0;
      b.addEventListener('pointerdown',()=>{
        const now=performance.now();taps=taps.filter(t=>now-t<1600);
        if(taps.length>=2){clearTimeout(tm);tm=setTimeout(()=>{tm=0;taps=[];buzz(90);openSecret()},3000)}
        taps.push(now);
      });
      ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>{if(tm){clearTimeout(tm);tm=0}}));
    }
  });
})();
$('btnSettings').onclick=()=>{syncSettings();openModal('mSettings')};
$('soundToggle').onchange=e=>{S.sound=e.target.checked;save()};

/* ---------- secret panel ---------- */
function openSecret(){clearInputs();renderSecret();openModal('mSecret')}
$('cheatToggle').onchange=e=>{S.cheat=e.target.checked;save();renderSecret()};
$('vibToggle').onchange=e=>{S.vib=e.target.checked;save()};
function openInfo(m){infoMode=m;$('infoTitle').textContent=m.k.toUpperCase()+' \u00b7 '+m.name;$('infoBody').innerHTML=m.info;openModal('mInfo')}
function openDemo(m){$('demoTitle').textContent=m.k.toUpperCase()+' \u00b7 '+m.name;openModal('mDemo');demoStart(m.k)}
$('infoPlay').onclick=()=>infoMode&&openDemo(infoMode);
function optsPane(box,m){
  const c=S.cfg[m.k];
  m.opts.forEach(o=>{
    const lb=document.createElement('label');lb.className='ol';lb.textContent=o.label;box.appendChild(lb);
    const sg=document.createElement('div');sg.className='seg';
    o.ch.forEach(([v,t])=>{const b=document.createElement('button');b.textContent=t;b.className=c[o.k]===v?'on':'';b.onclick=()=>{c[o.k]=v;save();renderSecret()};sg.appendChild(b)});
    box.appendChild(sg);
    if(o.note){const n=document.createElement('div');n.className='note';n.textContent=o.note;box.appendChild(n)}
  });
  const bt=document.createElement('div');bt.className='btns';bt.style.marginTop='14px';
  if(m.calib){
    const cb=document.createElement('button');cb.className='btn ghost sm';cb.textContent='Calibrate';
    cb.onclick=async()=>{await enableTilt();cb.textContent='Hold still...';await sleep(1300);const o=avgOr(1000);if(o){S.calib={b:o.b,g:o.g};save();cb.textContent='Calibrated \u2713'}else cb.textContent='No sensor data'};
    bt.appendChild(cb);
  }
  const pv=document.createElement('button');pv.className='btn sm';pv.textContent='Preview \u25B6';pv.onclick=()=>openDemo(m);bt.appendChild(pv);
  box.appendChild(bt);
  if(m.calib){
    const lv=document.createElement('div');lv.id='liveTilt';lv.textContent='Detected: -';box.appendChild(lv);
    clearInterval(liveT);liveT=setInterval(()=>{const e=$('liveTilt');if(!e||!$('mSecret').classList.contains('open')){clearInterval(liveT);return}e.textContent=OR.length?'Detected: '+tiltCorner():'No sensor data yet (try on a phone)'},250);
  }
}
function renderSecret(){
  $('cheatToggle').checked=S.cheat;$('vibToggle').checked=S.vib;
  $('modeList').classList.toggle('dim',!S.cheat);document.querySelector('.dimable').classList.toggle('dim',!S.cheat);
  if(openRow!=='g'){clearInterval(liveT);liveT=0}
  const L=$('modeList');L.innerHTML='';
  MODES.forEach(m=>{
    const on=m.k==='h'?S.hOn:S.mode===m.k,c=S.cfg[m.k],o0=m.opts.find(o=>o.s);
    const sum=o0?o0.s+' \u2192 '+o0.ch.find(x=>x[0]===c[o0.k])[1]:m.sub;
    const row=document.createElement('div');row.className='mrow'+(on?' on':'')+(openRow===m.k?' open':'');
    row.innerHTML='<div class="mhead"><span class="ltr">'+m.k+'</span><div class="mname"><b>'+m.name+(m.soon?'<span class="tag">SOON</span>':'')+'</b><small>'+sum+'</small></div><button class="ic play" data-a="play">\u25B6</button><button class="ic" data-a="info">i</button><input type="checkbox" data-a="tg"'+(on?' checked':'')+'></div><div class="opts"></div>';
    row.querySelector('.mhead').addEventListener('click',e=>{
      const a=e.target.closest('[data-a]');
      if(!a){openRow=openRow===m.k?null:m.k;renderSecret();return}
      if(a.dataset.a==='play')openDemo(m);
      else if(a.dataset.a==='info')openInfo(m);
      else{const v=a.checked;if(m.k==='h')S.hOn=v;else{S.mode=v?m.k:null;if(v&&m.k==='g')enableTilt()}clearInputs();save();renderSecret()}
    });
    if(openRow===m.k)optsPane(row.querySelector('.opts'),m);
    L.appendChild(row);
  });
}

/* ---------- start ---------- */
buildCoin(curCoin());applyBg();syncSettings();
idb.all().then(list=>{list.forEach(c=>{c.custom=true;COINS.push(c)});if(S.coin&&COINS.some(c=>c.id===S.coin)){buildCoin(curCoin());applyBg()}}).catch(()=>{});
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js').catch(()=>{});
