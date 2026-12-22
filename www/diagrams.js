'use strict';
/* Small SVG diagrams for the secret panel. They are drawn from the CURRENT settings. */
const CLR={H:'#ffd60a',T:'#5ac8fa',R:'#a0a0b8'},CNAME={H:'Heads',T:'Tails',R:'Random'};
const aspect=()=>Math.max(.55,Math.min(2.3,innerHeight/Math.max(1,innerWidth)));
function phoneBox(w){const h=w*aspect();return{w,h}}
const svg=(vb,body,cls)=>'<svg class="dg '+(cls||'')+'" viewBox="'+vb+'" role="img" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
const T_=(x,y,t,o)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+((o&&o.s)||9)+'" font-weight="700" fill="'+((o&&o.c)||'#fff')+'">'+t+'</text>';

function dgDirbox(c){
  const {w,h}=phoneBox(90),cx=100,cy=100,X=cx-w/2,Y=cy-h/2,sq=c.geom==='square',s=Math.min(w,h);
  const bw=sq?s:w,bh=sq?s:h,x0=cx-bw/2,y0=cy-bh/2,x1=cx+bw/2,y1=cy+bh/2,tb=c.tb,lr=opp(c.tb);
  const poly=(pts,col)=>'<polygon points="'+pts+'" fill="'+col+'" fill-opacity=".38" stroke="'+col+'" stroke-width="1"/>';
  let b='<rect x="'+X+'" y="'+Y+'" width="'+w+'" height="'+h+'" rx="8" fill="#0e0a26" stroke="#4a4a6a" stroke-width="2"/>';
  b+=poly(x0+','+y0+' '+x1+','+y0+' '+cx+','+cy,CLR[tb])+poly(x0+','+y1+' '+x1+','+y1+' '+cx+','+cy,CLR[tb]);
  b+=poly(x0+','+y0+' '+x0+','+y1+' '+cx+','+cy,CLR[lr])+poly(x1+','+y0+' '+x1+','+y1+' '+cx+','+cy,CLR[lr]);
  b+='<rect x="'+x0+'" y="'+y0+'" width="'+bw+'" height="'+bh+'" fill="none" stroke="#fff" stroke-width="1.5" '+(sq?'':'stroke-dasharray="3 3"')+'/>';
  b+=T_(cx,y0+bh*.2,'TOP '+CNAME[tb][0])+T_(cx,y1-bh*.2+6,'BOTTOM '+CNAME[tb][0])+T_(x0+bw*.2,cy+3,'L '+CNAME[lr][0])+T_(x1-bw*.2,cy+3,'R '+CNAME[lr][0]);
  return svg('0 0 200 '+Math.max(200,Y*2+h+10),b);
}
function dgStart(){
  const {w,h}=phoneBox(80),cx=100,top=14,X=cx-w/2,Y=top,sy=Y+h*.78;
  let b='<rect x="'+X+'" y="'+Y+'" width="'+w+'" height="'+h+'" rx="8" fill="#0e0a26" stroke="#4a4a6a" stroke-width="2"/>';
  const L=h*.5,a=10*Math.PI/180,tx=Math.sin(a)*L,ty=Math.cos(a)*L;
  b+='<polygon points="'+cx+','+sy+' '+(cx-tx)+','+(sy-ty)+' '+(cx+tx)+','+(sy-ty)+'" fill="#a0a0b8" fill-opacity=".3"/>';
  b+='<line x1="'+cx+'" y1="'+Y+'" x2="'+cx+'" y2="'+(Y+h)+'" stroke="#ff8a00" stroke-width="1.5" stroke-dasharray="4 3"/>';
  const a2=28*Math.PI/180,ex=cx-Math.sin(a2)*L,ey=sy-Math.cos(a2)*L;
  b+='<line x1="'+cx+'" y1="'+sy+'" x2="'+ex+'" y2="'+ey+'" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 3"/>';
  b+='<path d="M'+cx+','+sy+' L'+(cx-Math.sin(a2)*40)+','+(sy-Math.cos(a2)*40)+' Q'+(cx-Math.sin(a2)*55)+','+(sy-Math.cos(a2)*75)+' '+(cx-Math.sin(a2)*30)+','+(sy-Math.cos(a2)*115)+'" fill="none" stroke="#ffd60a" stroke-width="3" stroke-linecap="round"/>';
  b+='<circle cx="'+cx+'" cy="'+sy+'" r="4" fill="#fff"/>'+T_(cx,sy+16,'swipe starts here')+T_(cx,Y+h*.28,'under 10\u00b0',{c:'#d0d0e0',s:8})+T_(cx,Y+h*.28+10,'= Random',{c:'#d0d0e0',s:8});
  b+=T_(X+16,Y+10,'angle from',{s:7,c:'#ff8a00'})+T_(X+16,Y+18,'vertical',{s:7,c:'#ff8a00'});
  return svg('0 0 200 '+(Y+h+24),b);
}
function dgV(c){
  const inv=c.pattern==='A',st=c.where==='start';
  const base='<rect x="60" y="8" width="80" height="150" rx="8" fill="#0e0a26" stroke="#4a4a6a" stroke-width="2"/>';
  let d;
  if(!inv&&!st)d='M100,140 L100,70 L92,46 L100,64 L108,40';            /* swipe up, ends with a small V */
  else if(!inv&&st)d='M92,124 L100,142 L106,120 L100,60 L100,30';
  else if(inv&&!st)d='M100,140 L100,80 L92,60 L100,80 L108,58';
  else d='M92,140 L100,118 L108,140 L100,100 L100,30';
  return svg('0 0 200 168',base+'<path d="'+d+'" fill="none" stroke="#ffd60a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+T_(100,166,(inv?'inverted V':'V')+' at the '+c.where,{s:8,c:'#d0d0e0'}));
}
function dgLines(){
  const {w,h}=phoneBox(80),cx=100,X=cx-w/2,Y=10;
  let b='<rect x="'+X+'" y="'+Y+'" width="'+w+'" height="'+h+'" rx="8" fill="#0e0a26" stroke="#4a4a6a" stroke-width="2"/>';
  (S.lines||[]).forEach((l,i)=>{
    const col=['#ff4f9a','#30d158','#5ac8fa','#ffd60a'][i%4];
    if(l.o==='h'){const y=Y+h*l.pos;b+='<line x1="'+X+'" x2="'+(X+w)+'" y1="'+y+'" y2="'+y+'" stroke="'+col+'" stroke-width="2"/>'+T_(X+w-8,y-3,(i+1),{c:col,s:9})}
    else{const x=X+w*l.pos;b+='<line y1="'+Y+'" y2="'+(Y+h)+'" x1="'+x+'" x2="'+x+'" stroke="'+col+'" stroke-width="2"/>'+T_(x+7,Y+12,(i+1),{c:col,s:9})}
  });
  b+='<path d="M'+cx+','+(Y+h-8)+' L'+cx+','+(Y+h*.45)+'" stroke="#fff" stroke-width="2" stroke-dasharray="3 3" fill="none"/>';
  return svg('0 0 200 '+(Y+h+8),b);
}
function dgBulbs(c,pick){
  const W=200,H=190,cx=100,cy=84,R=30;
  let b='<rect x="40" y="6" width="120" height="176" rx="12" fill="#0e0a26" stroke="#4a4a6a" stroke-width="2"/>';
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="#c9a227" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>'+T_(cx,cy+5,'coin',{c:'#5a3d00',s:11});
  const pos={c1:[56,22],c2:[144,22],c3:[56,166],c4:[144,166]};
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2-Math.PI/2;pos['o'+(i+1)]=[cx+46*Math.cos(a),cy+R+22+12*Math.sin(a)]}
  b+='<ellipse cx="'+cx+'" cy="'+(cy+R+22)+'" rx="46" ry="12" fill="none" stroke="#fff" stroke-opacity=".18" stroke-dasharray="3 3"/>';
  BULBS.forEach(id=>{const p=pos[id],sel=c.bulb===id;
    b+='<g class="bulb'+(sel?' sel':'')+'" data-bulb="'+id+'" tabindex="0" role="button" aria-label="'+BULB_NAMES[id]+'"><circle cx="'+p[0]+'" cy="'+p[1]+'" r="14" fill="transparent"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(id[0]==='c'?7:5)+'" fill="'+(sel?'#ffd60a':'#fff')+'" fill-opacity="'+(sel?1:.55)+'" stroke="'+(sel?'#ff8a00':'none')+'" stroke-width="2"/></g>'});
  return svg('0 0 '+W+' '+H,b,'pick');
}
function dgHold(){
  const ms=S.hold.ms,t=GS.fmtHold(ms);
  const b='<line x1="20" y1="40" x2="180" y2="40" stroke="#4a4a6a" stroke-width="4" stroke-linecap="round"/>'+
   '<rect x="20" y="36" width="80" height="8" rx="4" fill="'+CLR[S.cfg.hold.within==='O'?'R':S.cfg.hold.within]+'"/>'+
   '<rect x="100" y="36" width="80" height="8" rx="4" fill="'+CLR[S.cfg.hold.after]+'"/>'+
   '<line x1="100" y1="22" x2="100" y2="58" stroke="#fff" stroke-width="2"/>'+
   T_(100,16,t,{s:10})+T_(60,62,'within = '+CNAME[S.cfg.hold.within],{s:8})+T_(140,62,'after = '+CNAME[S.cfg.hold.after],{s:8})+
   T_(20,32,'touch',{s:7,c:'#d0d0e0'})+T_(180,32,'swipe starts \u2192',{s:7,c:'#d0d0e0'});
  return svg('0 0 200 72',b);
}
