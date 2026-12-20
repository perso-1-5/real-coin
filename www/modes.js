'use strict';
/* ---- shared helpers (needed here because modes.js loads first) ---- */
const opp=v=>v==='H'?'T':'H';

const HT=[['H','Heads'],['T','Tails']];
const HTR=[['H','Heads'],['T','Tails'],['R','Random']];
const AX=[['lr','Left / Right'],['tb','Top / Bottom']];
const OO=[['1','On'],['0','Off']];
/* colour pairs: [light, dark, name] */
const PAIRS={bw:['#ffffff','#000000','Black / White'],rg:['#46ff7a','#c4001d','Red / Green'],by:['#ffe433','#0a3cff','Blue / Yellow'],pb:['#c27bff','#5a3416','Purple / Brown']};

const MODES=[
 {k:'a',name:'End of swipe: left / right',sub:'Where the swipe ends, anywhere on screen',
  opts:[{k:'left',s:'Ends left',label:'Swipe ends to the LEFT =',ch:HT,def:'H',note:'Ending to the right gives the other result.'}],
  info:'<p>Swipe <b>anywhere</b> on the screen. Only the direction your finger is moving at the very <b>end</b> of the swipe counts.</p><p>Ending towards the left gives one result, ending towards the right gives the other. Pick which one in the options.</p>'},
 {k:'b',name:'End of swipe: up / down',sub:'Whether the swipe ends going up or down',
  opts:[{k:'up',s:'Ends up',label:'Swipe ends going UP =',ch:HT,def:'H',note:'Ending going down gives the other result.'}],
  info:'<p>Swipe anywhere. If your finger is moving <b>upwards</b> at the end of the swipe you get your chosen result, <b>downwards</b> gives the other.</p>'},
 {k:'c',name:'Swipe shape: vertical / horizontal',sub:'Straight up-down or sideways swipe',
  opts:[{k:'vert',s:'Vertical',label:'VERTICAL swipe =',ch:HT,def:'H',note:'A horizontal swipe gives the other result.'}],
  info:'<p>The whole swipe is judged. A mostly <b>vertical</b> swipe gives one result, a mostly <b>horizontal</b> swipe gives the other.</p>'},
 {k:'d',name:'Tap zones after the first toss',sub:'Tap a zone during / after the celebration',
  opts:[{k:'axis',label:'Tap zones',ch:AX,def:'lr'},{k:'first',s:'First zone',label:'LEFT / TOP zone =',ch:HT,def:'H',note:'The other zone gives the other result. No tap = random.'}],
  info:'<p>The <b>first toss</b> can not be controlled, it is random.</p><p>After that, during the celebration or any time before your next swipe, <b>tap</b> the screen. Left half (or top half) gives your chosen result, the other half gives the other one. Then swipe to toss. If you do not tap, the toss is random.</p>'},
 {k:'e',name:'Tap or no tap',sub:'Tap before swiping, or swipe straight away',
  opts:[{k:'tap',s:'Tap',label:'Tap during celebration / before swiping =',ch:HT,def:'H',note:'Swiping without any tap gives the other result.'}],
  info:'<p>After a toss, <b>tap anywhere</b> (during the celebration or before swiping) and the next toss is your chosen result.</p><p>If you <b>swipe straight away</b> without tapping, the next toss is the other result.</p>'},
 {k:'f',name:'Start of swipe',sub:'Where the swipe starts decides the result',
  opts:[{k:'axis',label:'Start zones',ch:AX,def:'lr'},{k:'first',s:'Start left/top',label:'Start on LEFT / TOP half =',ch:HT,def:'H',note:'Starting on the other half gives the other result.'}],
  info:'<p>Like mode a, but it looks at where the swipe <b>starts</b>, not where it ends. Start on the left half (or top half) for one result, the other half for the other.</p>'},
 {k:'g',name:'Phone tilt (motion sensor)',sub:'Tilt a corner of the phone down after swiping',calib:true,
  opts:[{k:'TL',s:'',label:'Top-left corner down =',ch:HTR,def:'H'},{k:'TR',label:'Top-right corner down =',ch:HTR,def:'T'},{k:'BL',label:'Bottom-left corner down =',ch:HTR,def:'H'},{k:'BR',label:'Bottom-right corner down =',ch:HTR,def:'T'},{k:'flat',label:'Phone held still / flat =',ch:HTR,def:'T',note:'Used when no corner is tilted. "Random" picks a fair random result.'}],
  info:'<p>Uses the phone\'s motion sensors. <b>After you swipe</b>, tilt one corner of the phone downward and hold it for about a second.</p><p>Each corner can be Heads, Tails or Random. If nothing is tilted the "held still" option is used (set it to Tails to make Tails the default).</p><p>Hold the phone the way you normally do and press <b>Calibrate</b>. Portrait mode only.</p>'},
 {k:'h',name:'Celebration colour hint',sub:'Shows what the NEXT toss will be',toggle:true,
  opts:[{k:'pair',label:'Colour pair',ch:[['rand','Random'],['bw','B/W'],['rg','R/G'],['by','B/Y'],['pb','P/B']],def:'rand'},{k:'light',s:'Light stays',label:'LIGHT colour stays lit longer =',ch:HT,def:'H',note:'The dark colour staying longer means the other result.'},{k:'force',label:'Tap a side during celebration to set the next toss',ch:OO,def:'0',note:'Tap the light side for your light result, the dark side for the other.'}],
  info:'<p>A secret hint during the celebration. The screen splits into a <b>light</b> and a <b>dark</b> colour on opposite sides (black / white, red / green, blue / yellow, purple / brown).</p><p>The side that stays <b>lit longer</b> shows the <b>next</b> result. Light longer = your chosen result, dark longer = the other. If the next result is not decided yet, both sides are lit equally.</p><p>This works together with any other mode.</p>'},
 {k:'i',name:'Fingerprint sensor taps',sub:'Needs native service (not active yet)',soon:true,
  opts:[{k:'odd',s:'Odd taps',label:'ODD number of sensor taps =',ch:HT,def:'H',note:'Even or no taps gives the other result.'}],
  info:'<p>Counts presses on the fingerprint sensor on the side or back of the phone. An <b>odd</b> number of presses gives your chosen result, <b>even or none</b> gives the other.</p><p><b>Not active yet:</b> web apps can not read the fingerprint sensor. It needs a small native Android service with special permission (ADB / accessibility). The logic is ready and waits for that service to call <code>window.rhtFingerTap()</code>.</p>'}
];
MODES.forEach(m=>{m.def={};m.opts.forEach(o=>m.def[o.k]=o.def)});
const modeOf=k=>MODES.find(m=>m.k===k);

/* result for a mode: 'H' | 'T' | null (null = random) */
function resolve(m,c,i){
  switch(m){
    case'a':{const v=Math.abs(i.hx||0)>3?i.hx:i.dx;return v<0?c.left:opp(c.left)}
    case'b':{const v=Math.abs(i.hy||0)>3?i.hy:i.dy;return v<0?c.up:opp(c.up)}
    case'c':return Math.abs(i.dy)>Math.abs(i.dx)?c.vert:opp(c.vert);
    case'd':{if(!i.tap)return null;const f=c.axis==='lr'?i.tap.x<.5:i.tap.y<.5;return f?c.first:opp(c.first)}
    case'e':return i.tapped?c.tap:opp(c.tap);
    case'f':{const f=c.axis==='lr'?i.sx<.5:i.sy<.5;return f?c.first:opp(c.first)}
    case'g':{const v=c[i.corner||'flat'];return v==='R'?null:v}
    case'i':return(i.fp||0)%2?c.odd:opp(c.odd);
  }
  return null;
}

/* ---- motion sensor (mode g) ---- */
const OR=[];
addEventListener('deviceorientation',e=>{if(e.beta==null)return;OR.push({t:performance.now(),b:e.beta,g:e.gamma});if(OR.length>150)OR.shift()});
async function enableTilt(){try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)await DeviceOrientationEvent.requestPermission()}catch(e){}}
function avgOr(ms){const n=performance.now(),s=OR.filter(o=>n-o.t<ms);if(!s.length)return null;return{b:s.reduce((a,o)=>a+o.b,0)/s.length,g:s.reduce((a,o)=>a+o.g,0)/s.length}}
function tiltCorner(){
  const o=avgOr(700);if(!o)return'flat';
  const cb=S.calib||{b:60,g:0},db=o.b-cb.b,dg=o.g-cb.g;
  if(Math.abs(db)<5||Math.abs(dg)<5)return'flat';
  return(db<0?'T':'B')+(dg<0?'L':'R');
}
