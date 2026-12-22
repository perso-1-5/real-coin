'use strict';
/* Every secret feature: its shelf, text, options and the rule that decides Heads / Tails.
   A rule returns 'H', 'T', 'R' (random on purpose) or null (does not apply, the next rule gets a turn). */
const opp=v=>v==='H'?'T':'H';
const OUT=[['H','Heads'],['T','Tails'],['R','Random']];
const OUT4=[['O','Off'],['H','Heads'],['T','Tails'],['R','Random']];
const HT=[['H','Heads'],['T','Tails']];
const AX=[['lr','Left / Right'],['tb','Top / Bottom']];
const SHELVES={control:{name:'Control the Next One',sub:'Your gesture decides the result'},see:{name:'See the Next One',sub:'Secret hints that show the next result'}};
const LV=[['1','Strict'],['2','Firm'],['3','Normal'],['4','Easy'],['5','Loose']];

const BASE_COLORS=[['red','#e53935'],['pink','#ff4f9a'],['yellow','#ffd60a'],['orange','#ff8a00'],['peach','#ffb38a'],['light blue','#5ec8ff'],['dark blue','#0d3b9e'],['violet','#8e44ff'],['light green','#7be495'],['dark green','#0b6b3a'],['brown','#7a4a2a'],['black','#0b0b0f'],['white','#f4f4f7'],['silver','#c0c6cf'],['gold','#e0a81c']];
const ACTIONS=[['normal','Normal swipe (no special shape)'],['up','Straight upward stroke'],['curveL','Curved stroke, bulging left'],['curveR','Curved stroke, bulging right'],['downUp','Down first, then up'],['hookStart','Hook at the start'],['hookEnd','Hook at the end']];

const FEATURES=[
 {id:'a',shelf:'control',name:'End Trail',sub:'Where the swipe ends: left or right',
  opts:[{k:'left',s:'Ends left',label:'Swipe ends towards the LEFT =',ch:HT,def:'H',note:'Ending towards the right gives the other result.'}],
  info:'<p>Swipe anywhere. Only the <b>last part</b> of your swipe counts.</p><p>If your finger is moving to the left when it lifts, you get your left result. Moving to the right gives the other one.</p>',
  eval(x,c){if(!x.an.valid)return null;const v=Math.abs(x.an.hx)>3?x.an.hx:x.an.dx;return v<0?c.left:opp(c.left)}},
 {id:'start',shelf:'control',name:'Start Trail',sub:'Which way the swipe leans at the very start',
  opts:[{k:'left',s:'Leans left',label:'Swipe starts leaning LEFT =',ch:HT,def:'H',note:'Leaning right gives the other result.'}],pad:true,
  info:'<p>Like End Trail, but it looks at the <b>beginning</b> of the swipe.</p><p>The app takes the first 40 px of your swipe and extends it as a straight line. It measures how far that line leans from the vertical line through the centre of the screen.</p><p><b>Less than 10 degrees</b> (nearly straight up or down): random result.<br><b>Otherwise:</b> leaning left gives your left result, leaning right gives the other.</p>',
  eval(x,c){if(!x.an.valid)return null;if(GS.angV(x.an.start)<10)return'R';return x.an.start.x<0?c.left:opp(c.left)}},
 {id:'b',shelf:'control',name:'End direction: up / down',sub:'Whether the swipe ends going up or down',
  opts:[{k:'up',s:'Ends up',label:'Swipe ends going UP =',ch:HT,def:'H',note:'Ending going down gives the other result.'}],
  info:'<p>Swipe anywhere. If your finger is moving <b>up</b> at the end you get your chosen result, <b>down</b> gives the other.</p>',
  eval(x,c){if(!x.an.valid)return null;const v=Math.abs(x.an.hy)>3?x.an.hy:x.an.dy;return v<0?c.up:opp(c.up)}},
 {id:'c',shelf:'control',name:'Swipe shape: vertical / sideways',sub:'Straight up-down or across',
  opts:[{k:'vert',s:'Vertical',label:'VERTICAL swipe =',ch:HT,def:'H',note:'A sideways swipe gives the other result.'}],
  info:'<p>The whole swipe is judged. A mostly <b>vertical</b> swipe gives one result, a mostly <b>sideways</b> swipe gives the other.</p>',
  eval(x,c){if(!x.an.valid)return null;return Math.abs(x.an.dy)>Math.abs(x.an.dx)?c.vert:opp(c.vert)}},
 {id:'d',shelf:'control',name:'Tap zones after the first toss',sub:'Tap a zone during or after the celebration',
  opts:[{k:'axis',label:'Tap zones',ch:AX,def:'lr'},{k:'first',s:'First zone',label:'LEFT / TOP zone =',ch:HT,def:'H',note:'The other zone gives the other result. No tap: no rule.'}],
  info:'<p>The <b>first toss</b> can not be controlled.</p><p>After that, tap the screen during the celebration or before your next swipe. Left half (or top half) gives your chosen result, the other half the other one. No tap means this rule stays out of the way.</p>',
  eval(x,c){if(!x.tap||x.tossIdx<1)return null;const f=c.axis==='lr'?x.tap.x<.5:x.tap.y<.5;return f?c.first:opp(c.first)}},
 {id:'e',shelf:'control',name:'Tap or no tap',sub:'Tap before swiping, or swipe straight away',
  opts:[{k:'tap',s:'Tap',label:'Tap during celebration / before swiping =',ch:HT,def:'H',note:'Swiping with no tap gives the other result.'}],
  info:'<p>After a toss, <b>tap anywhere</b> (during the celebration or before swiping) and the next toss is your chosen result.</p><p>Swipe straight away with no tap and you get the other result.</p>',
  eval(x,c){return x.tapped?c.tap:opp(c.tap)}},
 {id:'f',shelf:'control',name:'Start zone',sub:'Which half the swipe starts in',
  opts:[{k:'axis',label:'Start zones',ch:AX,def:'lr'},{k:'first',s:'Start left/top',label:'Start on the LEFT / TOP half =',ch:HT,def:'H',note:'Starting on the other half gives the other result.'}],
  info:'<p>Where your finger first touches the screen decides. Start on the left half (or top half) for one result, the other half for the other.</p>',
  eval(x,c){if(!x.an.valid)return null;const f=c.axis==='lr'?x.an.sx<.5:x.an.sy<.5;return f?c.first:opp(c.first)}},
 {id:'dirbox',shelf:'control',name:'Direction Box',sub:'Top / bottom against left / right sectors',custom:'dirbox',pad:true,
  opts:[{k:'src',label:'Use which part of the swipe',ch:[['start','Start trail'],['end','End trail'],['either','Either']],def:'end'},
        {k:'prefer',label:'If start and end disagree, prefer',ch:[['end','End'],['start','Start']],def:'end',showIf:c=>c.src==='either'},
        {k:'geom',label:'Shape',ch:[['square','Square'],['phone','Phone shape']],def:'square'},
        {k:'tb',s:'Top / bottom',label:'TOP and BOTTOM directions =',ch:HT,def:'H',note:'LEFT and RIGHT directions give the opposite result.'}],
  info:'<p>Imagine a box in the middle of the screen. Its two diagonals cut it into four sectors: top, right, bottom, left. The direction of your swipe lands in one sector.</p><p><b>Square:</b> a square centred on the screen, side = the shorter screen side. All four sectors are 90 degrees.</p><p><b>Phone shape:</b> the real screen rectangle. The diagonals run corner to corner, so top and bottom sectors are narrower than left and right on a tall phone.</p><p>Top and bottom give the result you pick, left and right give the opposite. A swipe exactly along a diagonal (within about 3 degrees) is random.</p>',
  eval(x,c){
    if(!x.an.valid)return null;
    const rs=r=>r?(r==='T'||r==='B'?c.tb:opp(c.tb)):null,s=rs(GS.boxRegion(x.an.start,x.W,x.H,c.geom)),e=rs(GS.boxRegion(x.an.end,x.W,x.H,c.geom));
    if(c.src==='start')return s||'R';if(c.src==='end')return e||'R';
    if(s&&e)return s===e?s:(c.prefer==='start'?s:e);return s||e||'R';}},
 {id:'vgest',shelf:'control',name:'V / inverted-V gesture',sub:'A V-shaped hook at the start or end',pad:true,
  opts:[{k:'pattern',label:'Pattern',ch:[['V','V'],['A','Inverted V']],def:'V'},{k:'where',label:'Look for it at the',ch:[['start','Start'],['end','End']],def:'end'},{k:'res',s:'When found',label:'When the pattern is found =',ch:OUT,def:'H',note:'Not found: the normal result is used.'},{k:'tol',label:'Recognition tolerance',ch:LV,def:'3'}],
  info:'<p>Draw a small <b>V</b> (finger goes down, then up) or an <b>inverted V</b> (up, then down) at the start or the end of your swipe.</p><p>If the app sees the pattern you get the result you chose. If not, the normal result is used.</p><p><b>Tolerance:</b> Strict needs a deep, clear V. Loose accepts a small wiggle.</p>',
  eval(x,c){return x.pts&&GS.detectV(x.pts,c.pattern==='V'?'V':'A',c.where,+c.tol)?c.res:null}},
 {id:'hold',shelf:'control',name:'Hold-time control',sub:'How long you wait before swiping',custom:'hold',
  opts:[{k:'within',s:'Within',label:'Swipe started WITHIN the time =',ch:OUT,def:'H'},{k:'after',label:'Swipe started AFTER the time =',ch:OUT,def:'T'}],
  info:'<p>The timer starts when your finger touches the screen and stops when the swipe begins to move.</p><p>At or below your time limit counts as <b>within</b>. Longer counts as <b>after</b>. Each can give Heads, Tails or Random.</p><p>Example: limit 2.0 s. A swipe that starts after 1.5 s is within. One that starts after 2.4 s is after.</p><p>While this feature is on, holding the coin does not open the coin picker. Use Settings instead.</p>',
  eval(x,c){return x.holdMs==null?null:(x.holdMs<=S.hold.ms?c.within:c.after)}},
 {id:'stroke',shelf:'control',name:'Stroke / Line control',sub:'Stroke direction and reference lines',custom:'stroke',pad:true,
  opts:[{k:'tol',label:'Line tolerance',ch:[['10','10 px'],['24','24 px'],['40','40 px'],['60','60 px']],def:'24'},{k:'p_up',s:'Up',label:'Stroke from bottom to TOP =',ch:OUT4,def:'O'},{k:'p_down',label:'Stroke from top to BOTTOM =',ch:OUT4,def:'O'},{k:'p_downUp',label:'Down first, then UP =',ch:OUT4,def:'O'},{k:'p_upDown',label:'Up first, then DOWN =',ch:OUT4,def:'O'}],
  info:'<p>Control the result by how you draw the swipe.</p><p><b>Patterns:</b> a straight stroke up, a stroke down, a stroke that goes down first and then up, or up first and then down. Each one can give Heads, Tails, Random or Off.</p><p><b>Add Line:</b> draw a reference line across the screen. Choose one result when your stroke <b>reaches or crosses</b> the line and another when it does not. The tolerance is how close counts as reaching.</p><p>Lines are checked first, then the patterns. Anything else uses the normal result.</p>',
  eval(x,c){
    if(!x.an.valid)return null;
    for(const l of (S.lines||[])){const r=GS.reachesLine(x.an,l,+c.tol)?l.hit:l.miss;if(r&&r!=='O')return r}
    const p=x.an.downUp?c.p_downUp:x.an.upDown?c.p_upDown:x.an.up?c.p_up:x.an.down?c.p_down:'O';
    return p&&p!=='O'?p:null;}},
 {id:'seq',shelf:'control',name:'Preselected sequence',sub:'Choose up to 20 upcoming results',custom:'seq',
  opts:[],
  info:'<p>Choose up to <b>20</b> results in advance. Each toss uses the next one in order.</p><p>When the list runs out the normal rules come back, unless you press Reset to start again.</p><p>The list stays private inside this panel.</p>',
  eval(){const q=S.seq;return q.pos<q.list.length?q.list[q.pos]:null},
  commit(){S.seq.pos++;save()}},
 {id:'g',shelf:'control',name:'Accelerometer mode',sub:'Tilt the phone to choose',soon:'g',
  info:'<p><b>Coming soon.</b> This will use the motion sensor. After a swipe you tilt a corner of the phone down, and the corner you pick decides the result.</p><p>It is not switched on yet, so it does nothing right now. The preview is only an animated idea of how it will work.</p>'},
 {id:'i',shelf:'control',name:'Fingerprint mode',sub:'Press the side or back sensor',soon:'i',
  info:'<p><b>Coming soon.</b> This will count presses on the fingerprint sensor on the side or back of the phone. An odd number of presses gives one result, even gives the other.</p><p>Normal apps can not read that sensor, so it needs a small extra Android add-on. It is not available yet and does nothing right now. The preview is only an animated idea.</p>'},
 {id:'colour',shelf:'see',name:'Change colour for every toss',sub:'Colour order shows the next result',custom:'colour',
  opts:[],
  info:'<p>Every toss changes the background colour. Compare the <b>name</b> of the colour you were on with the name of the new one, using the alphabet.</p><p><b>Ascending</b> (for example blue then red) = <b>Heads</b>. <b>Descending</b> (red then blue) = <b>Tails</b>.</p><p>You choose the colours and the order they appear in, so you always know which colour comes next and what it will give.</p><p>Turning this on also turns on <b>New theme for every toss</b>. It can not run together with Celebration lights.</p>',
  eval(x,c){return x.col?cmpColors(x.col.cur,x.col.next,c):null}},
 {id:'lights',shelf:'see',name:'Celebration lights',sub:'A secret bulb shows the next result',custom:'lights',
  opts:[],
  info:'<p>During the celebration, soft lights glow around the coin: four in the corners and a few small ones circling underneath.</p><p>Watch your <b>chosen bulb</b>. It pulses 6 times, all the same length with the same gaps. Look at the <b>first two pulses</b>: if the second is brighter than the first, the next toss is <b>Heads</b>. If it is dimmer, the next toss is <b>Tails</b>. The other pulses are random.</p><p>The lights show the next result when it is already decided. If a swipe rule overrides it, that rule wins.</p><p>Turning this on turns off <b>New theme for every toss</b>. It can not run together with Change colour for every toss.</p>',
  eval(x){return x.pre||null}}
];
const FMAP={};FEATURES.forEach(f=>{FMAP[f.id]=f;f.def={};(f.opts||[]).forEach(o=>f.def[o.k]=o.def)});
FMAP.actions={id:'actions',def:Object.fromEntries(ACTIONS.map(([k])=>[k,'O'])),eval(x,c){
  const an=x.an;if(!an.valid)return null;
  const tag=an.downUp?'downUp':an.hookStart?'hookStart':an.hookEnd?'hookEnd':an.bulge<=-.12?'curveL':an.bulge>=.12?'curveR':an.up?'up':null;
  const hit=tag?c[tag]:null;if(hit&&hit!=='O')return hit;
  return c.normal&&c.normal!=='O'?c.normal:null;}};
FMAP.colour.def={sel:null,order:'palette',mode:'alpha',pos:'first',asc:'H'};
FMAP.lights.def={bulb:'c1'};
const PRIO_DEFAULT=['seq','hold','vgest','stroke','dirbox','start','a','b','c','d','e','f','actions','colour','lights'];
const RULE_NAMES={actions:'Per-action rules'};
const ruleName=id=>RULE_NAMES[id]||(FMAP[id]?FMAP[id].name:id);

/* ---------- colours ---------- */
const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function lum(hex){const [r,g,b]=hex2rgb(hex).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b}
const allColors=()=>BASE_COLORS.map(([n,h])=>({id:n,name:n,hex:h})).concat(S.colors||[]);
const colorById=id=>allColors().find(c=>c.id===id);
/* the colours used, in the order they appear: palette order, A to Z, Z to A, light to dark, dark to light, or the order you tapped */
function colorSeq(c){
  const all=allColors(),sel=c.sel&&c.sel.length?c.sel.filter(id=>colorById(id)):all.map(x=>x.id);
  let list=sel.map(colorById);
  if(c.order==='palette')list=all.filter(x=>sel.includes(x.id));
  else if(c.order==='az')list.sort((a,b)=>a.name.localeCompare(b.name));
  else if(c.order==='za')list.sort((a,b)=>b.name.localeCompare(a.name));
  else if(c.order==='light')list.sort((a,b)=>lum(b.hex)-lum(a.hex));
  else if(c.order==='dark')list.sort((a,b)=>lum(a.hex)-lum(b.hex));
  return list.map(x=>x.id);
}
function nextColorId(cur,c){const s=colorSeq(c);if(!s.length)return null;const i=s.indexOf(cur);return s[(i+1)%s.length]}
const lettersOf=n=>n.toLowerCase().replace(/[^a-z0-9\u00c0-\uffff]/g,'');
/* alphabetical comparison of two names starting at the chosen letter: -1 ascending, 1 descending, 0 tied.
   A missing position uses that name's last letter. Ties continue with the following letters
   (a name that runs out sorts first), then with the earlier letters. 'last' walks backwards from the end. */
function cmpNames(a,b,pos){
  const A=lettersOf(a),B=lettersOf(b);if(!A||!B)return 0;
  const at=(s,i)=>(i<0||i>=s.length)?'':s[i],cmp=(p,q)=>p===q?0:(p<q?-1:1);
  if(pos==='last'){for(let i=0;i<Math.max(A.length,B.length);i++){const r=cmp(at(A,A.length-1-i),at(B,B.length-1-i));if(r)return r}return 0}
  const p0={first:0,second:1,third:2}[pos]||0,sa=Math.min(p0,A.length-1),sb=Math.min(p0,B.length-1);
  for(let k=0;sa+k<A.length||sb+k<B.length;k++){const r=cmp(at(A,sa+k),at(B,sb+k));if(r)return r}
  for(let i=0;i<Math.min(sa,sb);i++){const r=cmp(A[i],B[i]);if(r)return r}
  return 0;
}
function cmpColors(curId,nextId,c){
  const a=colorById(curId),b=colorById(nextId);if(!a||!b)return null;
  let r=0;
  if(c.mode==='light'){const d=lum(a.hex)-lum(b.hex);if(Math.abs(d)>.02)r=d>0?-1:1}   /* light is lower, dark is higher */
  if(!r)r=cmpNames(a.name,b.name,c.pos);
  return r===0?'R':(r<0?c.asc:opp(c.asc));
}

/* ---------- state defaults and migration ---------- */
function ensureState(){
  S.on=S.on||{};S.cfg=S.cfg||{};
  Object.keys(FMAP).forEach(id=>{S.cfg[id]=Object.assign({},FMAP[id].def,S.cfg[id]||{})});
  S.prio=(S.prio||[]).filter(id=>PRIO_DEFAULT.includes(id));PRIO_DEFAULT.forEach(id=>{if(!S.prio.includes(id))S.prio.push(id)});
  S.seq=S.seq||{list:[],pos:0};S.lines=S.lines||[];S.colors=S.colors||[];
  S.hold=S.hold||{ms:2000,unit:'s',text:'2.0'};
  S.on.g=false;S.on.i=false;                         /* coming soon: never switched on */
  if(S.on.colour&&S.on.lights)S.on.lights=false;
  if(S.on.colour)S.newTheme=true;if(S.on.lights)S.newTheme=false;
}

/* ---------- decision chain: the first enabled rule (in priority order) that applies wins ---------- */
let lastRule=null;
function decide(x){
  for(const id of S.prio){
    const f=FMAP[id];if(!f||!f.eval||!S.on[id])continue;
    const r=f.eval(x,S.cfg[id]);
    if(r){if(f.commit)f.commit(x);lastRule={id,r};return r==='R'?rnd():r}
  }
  lastRule=null;return rnd();
}
/* the next result, when it is already known before the swipe (used by Celebration lights) */
function plannedNext(x){
  for(const id of S.prio){
    if(!S.on[id])continue;
    if(id==='seq'){const r=FMAP.seq.eval();if(r)return r}
    else if(id==='e')return FMAP.e.eval(x,S.cfg.e);
    else if(id==='d'&&x.tap){const r=FMAP.d.eval(x,S.cfg.d);if(r)return r}
  }
  return null;
}
