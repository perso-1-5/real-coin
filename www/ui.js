'use strict';
/* Modals, settings, help and the secret panel. */
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const lab=v=>v==='H'?'HEADS':v==='T'?'TAILS':v==='O'?'OFF':'RANDOM';

/* ---------- modal plumbing ---------- */
function syncUi(){uiOpen=!!document.querySelector('.modal.open')}
function openModal(id){$(id).classList.add('open');syncUi()}
function closeModal(id){
  $(id).classList.remove('open');
  if(id==='mDemo')demoStop();
  if(id==='mSecret'){secretOpen=false}
  syncUi();
}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeModal(b.closest('.modal').id));
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m&&m.id!=='mCrop')closeModal(m.id)}));
document.addEventListener('contextmenu',e=>e.preventDefault());
let toastT=0;
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),3200)}

/* ---------- shared widgets ---------- */
function segW(choices,cur,on,cls){
  const d=el('div','seg '+(cls||''));
  choices.forEach(([v,t])=>{const b=el('button',v===cur?'on':'');b.textContent=t;b.type='button';b.onclick=()=>on(v);d.appendChild(b)});
  return d;
}
function switchW(on,fn,label){const i=el('input');i.type='checkbox';i.checked=!!on;if(label)i.setAttribute('aria-label',label);i.onchange=()=>fn(i.checked);return i}
function labelW(t){return el('label','ol',esc(t))}
function noteW(t){return el('div','note',esc(t))}

/* =====================  SETTINGS  ===================== */
const SOCIAL=[{id:'instagram',name:'Instagram',handle:'@_unknown_irl_',url:'https://www.instagram.com/_unknown_irl_',
  icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>'}];
async function openSocial(s){
  /* the Capacitor App Launcher fires a normal "view this link" intent: Android hands it to the Instagram app when installed, otherwise to the browser */
  try{
    const AL=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.AppLauncher;
    if(AL&&AL.openUrl){await AL.openUrl({url:s.url});return}
  }catch(e){}
  try{const w=window.open(s.url,'_blank','noopener');if(w)return}catch(e){}
  location.href=s.url;
}
function renderSocials(){
  const box=$('socials');box.innerHTML='';
  SOCIAL.forEach(s=>{
    const r=el('div','social');r.appendChild(el('span','sico',s.icon));
    const t=el('span','shandle',esc(s.handle));r.appendChild(t);
    const b=el('button','btn sm','Open');b.onclick=()=>openSocial(s);r.appendChild(b);box.appendChild(r);
  });
}

let secTaps=[],secTm=0;
function renderThemes(){
  const g=$('themeGrid');g.innerHTML='';
  const tile=(key,name,bg)=>{
    const d=el('div','tile2'+(S.theme===key?' sel':''));
    const b=el('button','theme');b.style.background=bg;b.setAttribute('aria-label',name);
    d.appendChild(b);d.appendChild(el('div','tname',esc(name)));
    b.onclick=()=>{S.theme=key;save();bgSig='';applyBg();renderThemes()};
    g.appendChild(d);return b;
  };
  const auto=tile('auto','Auto','linear-gradient(135deg,#444,#999)');
  Object.keys(THEMES).forEach(k=>tile('g:'+k,k[0].toUpperCase()+k.slice(1),'linear-gradient(135deg,'+THEMES[k].join(',')+')'));
  allColors().forEach(c=>{
    const b=tile('c:'+c.id,c.name,c.hex);
    if(!BASE_COLORS.some(x=>x[0]===c.id)){
      const x=el('button','cdel','\u00d7');x.setAttribute('aria-label','Delete '+c.name);
      x.onclick=ev=>{ev.stopPropagation();removeColor(c.id)};b.parentNode.appendChild(x);
    }
  });
  /* secret entry: tap, tap, then press and HOLD the 3rd time for 3 seconds on the Auto button.
     The state lives outside this function because every tap redraws the theme grid. */
  auto.addEventListener('pointerdown',()=>{
    const now=performance.now();secTaps=secTaps.filter(t=>now-t<1800);
    if(secTaps.length>=2){clearTimeout(secTm);secTm=setTimeout(()=>{secTm=0;secTaps=[];buzz(90);openSecret()},3000)}
    secTaps.push(now);
  });
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>auto.addEventListener(ev,()=>{if(secTm){clearTimeout(secTm);secTm=0}}));
}
function removeColor(id){
  S.colors=S.colors.filter(c=>c.id!==id);
  if(S.theme==='c:'+id)S.theme='auto';
  const cc=S.cfg.colour;if(cc.sel)cc.sel=cc.sel.filter(x=>x!==id);
  if(S.cc===id)S.cc=null;
  save();bgSig='';applyBg();renderThemes();
}
const normName=s=>s.trim().replace(/\s+/g,' ');
function addColour(){
  const err=$('colErr'),name=normName($('colName').value),hex=$('colPick').value.toLowerCase();
  const fail=m=>{err.textContent=m;err.classList.add('show')};
  if(!name)return fail('Give the colour a name.');
  if(!/^[A-Za-z0-9][A-Za-z0-9 \-]*$/.test(name))return fail('Use letters, numbers, spaces or hyphens only.');
  const all=allColors(),dupN=all.find(c=>c.name.toLowerCase()===name.toLowerCase());
  if(dupN)return fail('A colour named "'+dupN.name+'" already exists.');
  const dupC=all.find(c=>c.hex.toLowerCase()===hex);
  if(dupC)return fail('That exact colour already exists as "'+dupC.name+'".');
  if(S.colors.length>=30)return fail('You can add up to 30 colours.');
  S.colors.push({id:name.toLowerCase(),name,hex});S.theme='c:'+name.toLowerCase();
  save();err.classList.remove('show');$('colName').value='';bgSig='';applyBg();renderThemes();
}
$('colAdd').onclick=addColour;
$('colName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addColour()}});
$('colName').addEventListener('input',()=>$('colErr').classList.remove('show'));
function syncSettings(){
  renderThemes();renderSocials();
  $('soundToggle').checked=S.sound;$('ntToggle').checked=S.newTheme;
}
$('btnSettings').onclick=()=>{syncSettings();openModal('mSettings')};
$('soundToggle').onchange=e=>{S.sound=e.target.checked;save()};
$('ntToggle').onchange=e=>{
  S.newTheme=e.target.checked;
  /* the two colour-based features depend on this setting: keep everything consistent, silently */
  if(S.newTheme&&S.on.lights)S.on.lights=false;
  if(!S.newTheme&&S.on.colour)S.on.colour=false;
  save();bgSig='';applyBg();
};
$('btnChoose').onclick=()=>{closeModal('mSettings');renderCoins();openModal('mCoins')};
$('btnHelp').onclick=()=>{closeModal('mSettings');openModal('mHelp')};

/* =====================  SECRET PANEL  ===================== */
let secretOpen=false,openRows=new Set(),SECRET_NEW=false;
const ACT_F={id:'actions',shelf:'control',name:'Per-action rules',sub:'A result for each kind of swipe shape',
  info:'<p>Give each kind of swipe its own result: <b>Random</b>, <b>Heads</b>, <b>Tails</b> or <b>Off</b>.</p><p>Shapes are checked from most specific to least: down-then-up, hook at the start, hook at the end, curved left, curved right, straight up. Anything else is a <b>Normal swipe</b>.</p><p>A shape set to Off passes to the Normal swipe rule. If that is Off too, the next rule in the priority list decides.</p>'};
const SHELF_FEATS=sh=>{const l=FEATURES.filter(f=>f.shelf===sh);if(sh==='control'){const i=l.findIndex(f=>f.id==='seq');l.splice(i,0,ACT_F)}return l};
const PAD_NAMES={start:'start',dirbox:'dirbox',vgest:'vgest',stroke:'stroke'};

function openSecret(){tapClear();secretOpen=true;renderSecret();openModal('mSecret')}
$('cheatToggle').onchange=e=>{S.cheat=e.target.checked;save();renderSecret()};

function setOn(id,v){
  S.on[id]=v;
  if(v&&id==='colour'){
    S.on.lights=false;S.newTheme=true;const s=colorSeq(S.cfg.colour);if(!s.includes(S.cc))S.cc=s[0]||null;
    toast('New theme for every toss was turned ON for you (needed by this feature). Celebration lights was turned off.');
  }
  if(v&&id==='lights'){
    S.on.colour=false;S.newTheme=false;
    toast('New theme for every toss was turned OFF for you. Change colour for every toss was turned off.');
  }
  save();bgSig='';applyBg();renderSecret();
}
function allowedMsg(id){return id==='colour'?'Needs New theme for every toss':id==='lights'?'Can not run with Change colour':''}

/* which enabled rules can never be reached because a rule above them always decides */
const ALWAYS={a:1,b:1,c:1,e:1,f:1,start:1,dirbox:1,hold:1,colour:1};
function shadowed(){
  const out={};let cut=null;
  S.prio.forEach(id=>{
    if(!S.on[id])return;
    if(cut)out[id]=cut;
    else if(ALWAYS[id]||(id==='actions'&&S.cfg.actions.normal!=='O'))cut=ruleName(id);
  });
  return out;
}
function refreshStatus(){
  const e=$('ruleNow');if(!e)return;
  const first=S.prio.find(id=>S.on[id]);
  e.innerHTML='Decides first: <b>'+esc(first?ruleName(first):'none (fully random)')+'</b>'+(lastRule?' &middot; Last toss: <b>'+esc(ruleName(lastRule.id))+'</b>':'');
}

function renderSecret(){
  const sheet=$('mSecret').firstElementChild,top=sheet.scrollTop,b=$('secretBody');
  b.innerHTML='';b.className=S.cheat?'':'dim';$('cheatToggle').checked=S.cheat;
  const st=el('div','status');st.id='ruleNow';b.appendChild(st);
  ['control','see'].forEach(sh=>{
    const meta=SHELVES[sh],sec=el('section','shelf');
    sec.appendChild(el('div','shelfh','<h3>'+esc(meta.name)+'</h3><small>'+esc(meta.sub)+'</small>'));
    SHELF_FEATS(sh).forEach(f=>sec.appendChild(featureRow(f)));
    b.appendChild(sec);
  });
  b.appendChild(rulesCard());
  const vr=el('label','row');vr.appendChild(el('span','','<b>Vibrate on secret input</b><small>Taps give a tiny buzz</small>'));vr.appendChild(switchW(S.vib,v=>{S.vib=v;save()}));b.appendChild(vr);
  const rs=el('button','btn ghost wide','Reset all secret settings');
  rs.onclick=()=>{if(!confirm('Reset every secret setting to its default?'))return;S.on={};S.cfg=null;S.prio=null;S.seq=null;S.lines=[];S.hold=null;S.cc=null;ensureState();save();bgSig='';applyBg();renderSecret()};
  b.appendChild(rs);
  refreshStatus();
  sheet.scrollTop=top;
}

function featureRow(f){
  const on=!!S.on[f.id],row=el('div','mrow'+(on?' on':'')+(openRows.has(f.id)?' open':'')+(f.soon?' soon':''));
  const h=el('div','mhead');
  const nm=el('div','mname','<b>'+esc(f.name)+(f.soon?'<span class="tag">COMING SOON</span>':'')+'</b><small>'+esc(f.sub)+'</small>');
  h.appendChild(nm);
  const info=el('button','ic','i');info.setAttribute('aria-label','Info about '+f.name);info.onclick=ev=>{ev.stopPropagation();openInfo(f)};h.appendChild(info);
  const pv=el('button','ic play','\u25B6');pv.setAttribute('aria-label','Preview '+f.name);pv.onclick=ev=>{ev.stopPropagation();openDemo(f)};h.appendChild(pv);
  if(!f.soon){const w=switchW(on,v=>setOn(f.id,v),f.name);w.onclick=ev=>ev.stopPropagation();h.appendChild(w)}
  row.appendChild(h);
  if(!f.soon){
    nm.onclick=()=>{row.classList.toggle('open');row.classList.contains('open')?openRows.add(f.id):openRows.delete(f.id)};
    const ob=el('div','ob'),inner=el('div','oi');ob.appendChild(inner);fillBody(inner,f);row.appendChild(ob);
  }else{
    h.style.cursor='default';
    row.appendChild(el('div','soonnote','Not available yet. This switch is locked off and the feature does nothing. Use Info and Preview to see the idea.'));
  }
  return row;
}

function fillBody(box,f){
  const c=S.cfg[f.id];
  if(f.id==='start')box.appendChild(el('div','dgw',dgStart()));
  if(f.id==='dirbox')box.appendChild(el('div','dgw',dgDirbox(c)));
  if(f.id==='vgest')box.appendChild(el('div','dgw',dgV(c)));
  if(f.id==='hold'){holdPane(box);}
  (f.opts||[]).forEach(o=>{
    if(o.showIf&&!o.showIf(c))return;
    box.appendChild(labelW(o.label));
    box.appendChild(segW(o.ch,c[o.k],v=>{c[o.k]=v;save();renderSecret()}));
    if(o.note)box.appendChild(noteW(o.note));
  });
  if(f.id==='stroke')strokePane(box);
  if(f.id==='actions')actionsPane(box);
  if(f.id==='seq')seqPane(box);
  if(f.id==='colour')colourPane(box);
  if(f.id==='lights')lightsPane(box);
  if(f.pad)box.appendChild(padW(f));
  if(f.eval&&S.on.colour&&S.on.lights){}
  const bt=el('div','btns');
  const pv=el('button','btn sm','Preview \u25B6');pv.onclick=()=>openDemo(f);bt.appendChild(pv);
  const iv=el('button','btn ghost sm','How it works');iv.onclick=()=>openInfo(f);bt.appendChild(iv);
  box.appendChild(bt);
}

/* ---------- hold-time ---------- */
function holdPane(box){
  const h=S.hold;
  box.appendChild(el('div','dgw',dgHold()));
  box.appendChild(labelW('Time limit (touch down until the swipe starts moving)'));
  const r=el('div','holdrow'),inp=el('input');inp.type='text';inp.inputMode='decimal';inp.value=h.text;inp.setAttribute('aria-label','Time limit');
  r.appendChild(inp);
  r.appendChild(segW([['ms','ms'],['s','sec']],h.unit,u=>{
    if(u===h.unit)return;
    h.unit=u;h.text=u==='ms'?String(h.ms):String(+(h.ms/1000).toFixed(2));if(u==='s'&&!/\./.test(h.text))h.text+='.0';
    save();renderSecret();
  },'unit'));
  const ap=el('button','btn sm','Apply');r.appendChild(ap);box.appendChild(r);
  const msg=el('div','err');box.appendChild(msg);
  const apply=()=>{
    const p=GS.parseHold(inp.value,h.unit);
    if(!p.ok){msg.textContent=p.msg;msg.className='err show';return}
    h.ms=p.ms;h.text=inp.value.trim().replace(',','.');save();
    msg.textContent='Saved: '+GS.fmtHold(p.ms)+'. At or below this counts as within.';msg.className='err show ok';
    const dg=box.querySelector('.dgw');if(dg)dg.innerHTML=dgHold();
  };
  ap.onclick=apply;inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();apply()}});
  box.appendChild(noteW(h.unit==='ms'?'Milliseconds: multiples of 10, starting at 100.':'Seconds: from 0.1 up to 1000, decimals allowed (steps of 0.01).'));
}

/* ---------- stroke / lines ---------- */
function strokePane(box){
  box.appendChild(el('div','dgw',dgLines()));
  box.appendChild(labelW('Reference lines'));
  (S.lines||[]).forEach((l,i)=>{
    const card=el('div','lcard');
    card.appendChild(el('b','','Line '+(i+1)+' \u00b7 '+(l.o==='h'?'horizontal':'vertical')));
    const sl=el('input');sl.type='range';sl.min=5;sl.max=95;sl.value=Math.round(l.pos*100);sl.setAttribute('aria-label','Line position');
    sl.oninput=()=>{l.pos=sl.value/100;pv.textContent=sl.value+'% '+(l.o==='h'?'from top':'from left')};
    sl.onchange=()=>{save();renderSecret()};
    const pv=el('span','pv',sl.value+'% '+(l.o==='h'?'from top':'from left'));card.appendChild(sl);card.appendChild(pv);
    card.appendChild(labelW('Stroke reaches or crosses the line ='));card.appendChild(segW(OUT4,l.hit,v=>{l.hit=v;save();renderSecret()}));
    card.appendChild(labelW('Stroke does not reach it ='));card.appendChild(segW(OUT4,l.miss,v=>{l.miss=v;save();renderSecret()}));
    const d=el('button','btn ghost sm','Delete line');d.onclick=()=>{S.lines.splice(i,1);save();renderSecret()};card.appendChild(d);
    box.appendChild(card);
  });
  const bt=el('div','btns');
  if((S.lines||[]).length<4){
    [['h','Add horizontal line'],['v','Add vertical line']].forEach(([o,t])=>{const a=el('button','btn sm',t);a.onclick=()=>{S.lines.push({o,pos:.5,hit:'H',miss:'O'});save();openRows.add('stroke');renderSecret()};bt.appendChild(a)});
  }else box.appendChild(noteW('Up to 4 lines.'));
  box.appendChild(bt);
  box.appendChild(noteW('Lines are checked first, in order, then the stroke patterns above. A line set to Off is skipped.'));
}

/* ---------- per-action ---------- */
function actionsPane(box){
  const c=S.cfg.actions;
  ACTIONS.forEach(([k,t])=>{box.appendChild(labelW(t));box.appendChild(segW(OUT4,c[k],v=>{c[k]=v;save();renderSecret()}))});
  box.appendChild(noteW('Off = this shape adds no rule of its own.'));
}

/* ---------- preselected sequence ---------- */
function seqPane(box){
  const q=S.seq,n=q.list.length;
  const used=Math.min(q.pos,n);
  box.appendChild(el('div','prog','<b>'+used+' of '+n+' used</b>'+(n&&used>=n?' \u00b7 finished, normal rules are back':'')));
  const bar=el('div','pbar');const fill=el('i');fill.style.width=(n?used/n*100:0)+'%';bar.appendChild(fill);box.appendChild(bar);
  const g=el('div','seqgrid');
  q.list.forEach((v,i)=>{
    const d=el('div','sq'+(i<q.pos?' done':'')+(i===q.pos?' next':''));
    d.appendChild(el('span','n',String(i+1)));
    const w=switchW(v==='H',on=>{q.list[i]=on?'H':'T';save();renderSecret()},'Result '+(i+1));
    d.appendChild(w);d.appendChild(el('span','v',v));g.appendChild(d);
  });
  box.appendChild(g);
  box.appendChild(noteW('Switch on = Heads (H), off = Tails (T). Each toss uses the next one. You can edit any slot.'));
  const bt=el('div','btns');
  const add=el('button','btn sm','+ Add');add.disabled=n>=20;add.onclick=()=>{if(q.list.length<20){q.list.push('H');save();renderSecret()}};
  const rem=el('button','btn ghost sm','\u2212 Remove last');rem.disabled=!n;rem.onclick=()=>{q.list.pop();q.pos=Math.min(q.pos,q.list.length);save();renderSecret()};
  const rn=el('button','btn ghost sm','Fill random');rn.onclick=()=>{const m=Math.max(n,1);q.list=[];for(let i=0;i<Math.min(20,Math.max(m,5));i++)q.list.push(rnd());q.pos=0;save();renderSecret()};
  const rs=el('button','btn sm','Reset progress');rs.onclick=()=>{q.pos=0;save();renderSecret()};
  [add,rem,rn,rs].forEach(x=>bt.appendChild(x));box.appendChild(bt);
}

/* ---------- colour feature ---------- */
function colourPane(box){
  const c=S.cfg.colour,all=allColors(),sel=c.sel&&c.sel.length?c.sel.filter(id=>colorById(id)):all.map(x=>x.id);
  box.appendChild(labelW('Colours to use (tap to include or leave out)'));
  const chips=el('div','chips');
  all.forEach(col=>{
    const on=sel.includes(col.id),b=el('button','chip'+(on?' on':''));b.type='button';
    b.innerHTML='<i style="background:'+col.hex+'"></i>'+esc(col.name);
    b.onclick=()=>{
      let s=sel.slice();
      if(on){if(s.length<=1){toast('Keep at least one colour.');return}s=s.filter(x=>x!==col.id)}else s.push(col.id);
      c.sel=s.length===all.length&&c.order!=='tap'?null:s;fixCC();save();renderSecret();
    };
    chips.appendChild(b);
  });
  box.appendChild(chips);
  const sb=el('div','btns');
  const sa=el('button','btn ghost sm','Select all');sa.onclick=()=>{c.sel=null;fixCC();save();renderSecret()};sb.appendChild(sa);box.appendChild(sb);
  if(sel.length<2)box.appendChild(el('div','warn','Pick at least 2 colours, otherwise every comparison is a tie and gives Random.'));
  box.appendChild(labelW('Order the colours appear in'));
  box.appendChild(segW([['palette','Palette'],['az','A\u2192Z'],['za','Z\u2192A'],['light','Light first'],['dark','Dark first'],['tap','My tap order']],c.order,v=>{c.order=v;fixCC();save();renderSecret()}));
  box.appendChild(noteW(c.order==='tap'?'Colours come in the order you tapped them (leave all on for palette order).':'The next colour is the one after the current one in this order, then it wraps around.'));
  box.appendChild(labelW('How two colours are compared'));
  box.appendChild(segW([['alpha','Alphabet only'],['light','Light vs dark first']],c.mode,v=>{c.mode=v;save();renderSecret()}));
  box.appendChild(noteW(c.mode==='light'?'Light colours count as lower, dark colours as higher. If two are almost equally bright the letters decide.':'Only the colour names are compared.'));
  box.appendChild(labelW('Which letter of the name to compare'));
  box.appendChild(segW([['first','1st'],['second','2nd'],['third','3rd'],['last','Last']],c.pos,v=>{c.pos=v;save();renderSecret()}));
  box.appendChild(noteW('If the two letters are the same, the next letters decide. Still tied: Random.'));
  box.appendChild(labelW('Direction'));
  box.appendChild(segW([['H','Ascending = Heads'],['T','Ascending = Tails']],c.asc,v=>{c.asc=v;save();renderSecret()}));
  box.appendChild(noteW('Descending gives the other result. Example (alphabet): red then blue goes down the alphabet.'));
  /* preview of the next pairs */
  const seq=colorSeq(c),pv=el('div','pairs');pv.appendChild(el('b','','Preview of the next pairs'));
  if(seq.length<2)pv.appendChild(el('div','note','Not enough colours.'));
  else{
    let cur=S.cc&&seq.includes(S.cc)?S.cc:seq[0];
    for(let i=0;i<Math.min(8,seq.length+1);i++){
      const nx=nextColorId(cur,c),r=cmpColors(cur,nx,c),a=colorById(cur),b2=colorById(nx);
      pv.appendChild(el('div','pair'+(i===0?' first':''),'<i style="background:'+a.hex+'"></i>'+esc(a.name)+' <span>\u2192</span> <i style="background:'+b2.hex+'"></i>'+esc(b2.name)+'<em class="r'+r+'">'+(r==='R'?'Random':r==='H'?'Heads':'Tails')+'</em>'));
      cur=nx;
    }
  }
  box.appendChild(pv);
  box.appendChild(noteW('The first line is the next toss. Right now the background is "'+((colorById(S.cc)||{}).name||'not set yet')+'".'));
}
function fixCC(){const s=colorSeq(S.cfg.colour);if(S.on.colour&&!s.includes(S.cc)){S.cc=s[0]||null;bgSig='';applyBg()}}

/* ---------- lights ---------- */
function lightsPane(box){
  const c=S.cfg.lights;
  box.appendChild(labelW('Your secret bulb (tap one)'));
  const d=el('div','dgw',dgBulbs(c));
  d.addEventListener('click',e=>{const g=e.target.closest('[data-bulb]');if(g){c.bulb=g.dataset.bulb;save();renderSecret()}});
  box.appendChild(d);
  box.appendChild(el('div','note','Selected: <b>'+esc(BULB_NAMES[c.bulb])+'</b>. Watch the first two pulses: second brighter = Heads, dimmer = Tails.'));
  box.appendChild(el('div','warn','It can only show a result that is already known. Rules that depend on your next swipe (shape, direction, hold time) decide after the lights, so keep those off when you use the lights, or put Preselected sequence or tap rules above them.'));
}

/* ---------- try pad ---------- */
function padW(f){
  const wrap=el('div','padw');wrap.appendChild(labelW('Try it: draw a swipe here'));
  const cvs=el('canvas','pad'),pw=Math.min(230,Math.round(innerWidth*.5)),ph=Math.round(pw*aspect()),d=Math.min(2,window.devicePixelRatio||1);
  cvs.width=pw*d;cvs.height=ph*d;cvs.style.width=pw+'px';cvs.style.height=ph+'px';
  const g=cvs.getContext('2d'),k=pw/innerWidth,out=el('div','padout','Draw a swipe to see the result and the measurements.');
  const clear=()=>{g.setTransform(d,0,0,d,0,0);g.fillStyle='#0e0a26';g.fillRect(0,0,pw,ph);g.strokeStyle='#4a4a6a';g.lineWidth=2;g.strokeRect(1,1,pw-2,ph-2)};clear();
  let pts=null;
  cvs.addEventListener('pointerdown',e=>{e.preventDefault();cvs.setPointerCapture(e.pointerId);const r=cvs.getBoundingClientRect();pts=[{x:(e.clientX-r.left),y:(e.clientY-r.top)}];clear();g.strokeStyle='#ffd60a';g.lineWidth=3;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(pts[0].x,pts[0].y)});
  cvs.addEventListener('pointermove',e=>{if(!pts)return;const r=cvs.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top};pts.push(p);g.lineTo(p.x,p.y);g.stroke()});
  const end=()=>{
    if(!pts)return;const P=pts.map((p,i)=>({x:p.x/k,y:p.y/k,t:i*16}));pts=null;
    const an=GS.analyze(P,innerWidth,innerHeight);
    if(!an.valid){out.innerHTML='Too short. Draw a longer swipe.';return}
    const ctx={an,pts:P,W:innerWidth,H:innerHeight,tossIdx:1,tap:null,tapped:false,holdMs:null,col:null,pre:null};
    let r=f.eval(ctx,S.cfg[f.id]),m='';
    if(f.id==='start')m='Start angle from vertical: <b>'+GS.angV(an.start).toFixed(1)+'\u00b0</b> ('+(GS.angV(an.start)<10?'under 10\u00b0':'10\u00b0 or more')+'), leaning '+(an.start.x<0?'left':'right');
    if(f.id==='dirbox'){const nm={T:'top',B:'bottom',L:'left',R:'right'},a=GS.boxRegion(an.start,innerWidth,innerHeight,S.cfg.dirbox.geom),b=GS.boxRegion(an.end,innerWidth,innerHeight,S.cfg.dirbox.geom);m='Start sector: <b>'+(nm[a]||'on a diagonal')+'</b> \u00b7 End sector: <b>'+(nm[b]||'on a diagonal')+'</b>'}
    if(f.id==='vgest')m='Pattern found: <b>'+(r?'yes':'no')+'</b>';
    if(f.id==='stroke'){const tags=[an.downUp&&'down then up',an.upDown&&'up then down',an.up&&'straight up',an.down&&'straight down'].filter(Boolean);m='Shape: <b>'+(tags.join(', ')||'other')+'</b>'+((S.lines||[]).length?' \u00b7 lines reached: <b>'+((S.lines.map((l,i)=>GS.reachesLine(an,l,+S.cfg.stroke.tol)?i+1:0).filter(Boolean).join(', '))||'none')+'</b>':'')}
    out.innerHTML=m+'<br>'+(r?'This rule gives <b>'+lab(r)+'</b>':'This rule does not apply, so the next rule or the normal result is used')+(S.on[f.id]?'':' <i>(feature is switched off)</i>');
  };
  cvs.addEventListener('pointerup',end);cvs.addEventListener('pointercancel',end);
  wrap.appendChild(cvs);wrap.appendChild(out);return wrap;
}

/* ---------- priority + conflicts ---------- */
function rulesCard(){
  const card=el('section','shelf rules');
  card.appendChild(el('div','shelfh','<h3>Rule priority</h3><small>The first switched-on rule that applies decides. Use the arrows to reorder.</small>'));
  const sh=shadowed();
  S.prio.forEach((id,i)=>{
    const on=!!S.on[id],r=el('div','prow'+(on?' on':''));
    r.appendChild(el('span','pn',String(i+1)));
    r.appendChild(el('span','pt',esc(ruleName(id))+(on?'':' <small>off</small>')+(sh[id]?'<span class="tag sh">never reached: "'+esc(sh[id])+'" always decides first</span>':'')));
    const up=el('button','ar','\u25B2'),dn=el('button','ar','\u25BC');up.disabled=i===0;dn.disabled=i===S.prio.length-1;
    up.setAttribute('aria-label','Move up');dn.setAttribute('aria-label','Move down');
    up.onclick=()=>{[S.prio[i-1],S.prio[i]]=[S.prio[i],S.prio[i-1]];save();renderSecret()};
    dn.onclick=()=>{[S.prio[i+1],S.prio[i]]=[S.prio[i],S.prio[i+1]];save();renderSecret()};
    r.appendChild(up);r.appendChild(dn);card.appendChild(r);
  });
  card.appendChild(el('div','note','Rules that only apply sometimes (V gesture, lines, tap zones, sequence) pass to the next rule when they do not match. Rules that always match end the search, so the ones below them are marked.'));
  return card;
}
function tapClear(){tapReset()}

/* ---------- info + demo ---------- */
let infoF=null;
function openInfo(f){infoF=f;$('infoTitle').textContent=f.name;$('infoBody').innerHTML=f.info;openModal('mInfo')}
function openDemo(f){
  $('demoTitle').textContent=f.name;openModal('mDemo');
  let n=$('demoNote');if(!n){n=el('div','demonote');n.id='demoNote';$('demoCv').before(n)}
  n.textContent=f.soon?'Concept preview. This feature is NOT working yet.':'Preview uses your current settings.';n.classList.toggle('soon',!!f.soon);
  demoStart(f.id);
}
$('infoPlay').onclick=()=>infoF&&openDemo(infoF);
