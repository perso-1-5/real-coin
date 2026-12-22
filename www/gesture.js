'use strict';
/* Pure gesture maths. Points are {x,y,t} in screen pixels (y grows downward), t in ms.
   Works in the browser (global GS) and in Node (module.exports) so it can be unit-tested. */
const GS=(()=>{
  const D2R=Math.PI/180,MIN_LEN=40;
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const pathLen=p=>{let s=0;for(let i=1;i<p.length;i++)s+=dist(p[i-1],p[i]);return s};
  /* angle in degrees between a vector and the vertical axis (0 = straight up/down, 90 = sideways) */
  const angV=v=>Math.atan2(Math.abs(v.x),Math.abs(v.y))/D2R;
  const angBetween=(u,v)=>{const m=Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y);if(!m)return 0;return Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y)/m)))/D2R};

  /* measure everything a rule could need; returns {valid:false} for short or broken gestures */
  function analyze(p,W,H){
    const n=p?p.length:0,len=n>1?pathLen(p):0,r={valid:n>=2&&len>=MIN_LEN&&W>0&&H>0,len,W,H};
    if(!r.valid)return r;
    const a=p[0],z=p[n-1],L=Math.min(40,len*.4);
    let i=1;while(i<n-1&&dist(a,p[i])<L)i++;
    let j=n-2;while(j>0&&dist(z,p[j])<L)j--;
    r.p0=a;r.pn=z;r.chord={x:z.x-a.x,y:z.y-a.y};
    r.start={x:p[i].x-a.x,y:p[i].y-a.y};      /* first ~40px of the swipe */
    r.end={x:z.x-p[j].x,y:z.y-p[j].y};        /* last ~40px of the swipe */
    let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;
    p.forEach(q=>{mnx=Math.min(mnx,q.x);mxx=Math.max(mxx,q.x);mny=Math.min(mny,q.y);mxy=Math.max(mxy,q.y)});
    Object.assign(r,{minX:mnx,maxX:mxx,minY:mny,maxY:mxy});
    /* values used by the older rules (End Trail uses the last ~60px of path) */
    let acc=0,k=n-1;while(k>0&&acc<60){acc+=dist(p[k],p[k-1]);k--}
    r.hx=z.x-p[k].x;r.hy=z.y-p[k].y;r.dx=r.chord.x;r.dy=r.chord.y;r.sx=a.x/W;r.sy=a.y/H;
    /* sideways bulge of near-vertical strokes: negative = bulges left, positive = right */
    r.bulge=0;
    if(Math.abs(r.chord.y)>=Math.abs(r.chord.x)){
      let best=0;p.forEach(q=>{const cx=a.x+(q.y-a.y)*(r.chord.x/(r.chord.y||1)),o=q.x-cx;if(Math.abs(o)>Math.abs(best))best=o});
      r.bulge=best/len;
    }
    const d0=Math.max(30,.12*len);
    let ky=0,kz=0;p.forEach((q,ii)=>{if(q.y>p[ky].y)ky=ii;if(q.y<p[kz].y)kz=ii});
    r.downUp=p[ky].y-a.y>=d0&&p[ky].y-z.y>=d0;          /* goes down first, then up */
    r.upDown=a.y-p[kz].y>=d0&&z.y-p[kz].y>=d0;          /* goes up first, then down */
    r.up=r.chord.y<0&&-r.chord.y>=.85*len&&Math.abs(r.chord.x)<.4*-r.chord.y&&Math.abs(r.bulge)<.08;
    r.down=r.chord.y>0&&r.chord.y>=.85*len&&Math.abs(r.chord.x)<.4*r.chord.y&&Math.abs(r.bulge)<.08;
    r.hookStart=angBetween(r.start,r.chord)>60;
    r.hookEnd=angBetween(r.end,r.chord)>60;
    return r;
  }

  /* ---- direction box: which of top / right / bottom / left a direction points to ---- */
  function boxRegion(v,W,H,geom){
    const s=Math.min(W,H),wn=geom==='square'?s:W,hn=geom==='square'?s:H;
    const a=Math.abs(v.x)/wn,b=Math.abs(v.y)/hn;
    if(a+b<1e-6)return null;
    if(Math.abs(a-b)/Math.max(a,b)<.06)return null;      /* on a diagonal (within about 3 degrees) */
    if(b>a)return v.y<0?'T':'B';
    return v.x<0?'L':'R';
  }
  /* angle (degrees, measured from straight up, clockwise) where each diagonal sits, for the diagram */
  function boxEdgeAngle(W,H,geom){const s=Math.min(W,H),wn=geom==='square'?s:W,hn=geom==='square'?s:H;return Math.atan2(wn,hn)/D2R}

  /* ---- V / inverted-V at the start or the end of the swipe ---- */
  const V_DEPTH=[56,42,30,22,14];                 /* tolerance 1 (strict) ... 5 (loose) in pixels */
  function detectV(p,kind,where,tol){
    if(!p||p.length<4)return false;
    const L=pathLen(p);if(L<MIN_LEN*2)return false;
    const seg=where==='end'?subPath(p,.55,1):subPath(p,0,.45);
    if(seg.length<3)return false;
    const md=V_DEPTH[Math.max(0,Math.min(4,(tol|0)-1))],f=seg[0],l=seg[seg.length-1];
    let k=0;seg.forEach((q,i)=>{if(kind==='V'?q.y>seg[k].y:q.y<seg[k].y)k=i});
    if(k===0||k===seg.length-1)return false;
    const v=seg[k];
    return kind==='V'?(v.y-f.y>=md&&v.y-l.y>=md):(f.y-v.y>=md&&l.y-v.y>=md);
  }
  function subPath(p,from,to){
    const L=pathLen(p),out=[];let s=0;
    for(let i=0;i<p.length;i++){if(i)s+=dist(p[i-1],p[i]);const f=L?s/L:0;if(f>=from-1e-9&&f<=to+1e-9)out.push(p[i])}
    return out;
  }

  /* ---- reference lines: o = 'h' (horizontal) or 'v' (vertical), pos = 0..1 of the screen ---- */
  function reachesLine(an,line,tol){
    if(!an.valid)return false;
    if(line.o==='v'){const x=line.pos*an.W;return an.minX-tol<=x&&x<=an.maxX+tol}
    const y=line.pos*an.H;return an.minY-tol<=y&&y<=an.maxY+tol;
  }

  /* ---- hold time: value + unit -> milliseconds, or an error message ---- */
  function parseHold(text,unit){
    const s=String(text).trim().replace(',','.');
    if(!/^\d+(\.\d+)?$/.test(s))return{ok:false,msg:'Enter a number, for example 2.0'};
    const v=parseFloat(s);
    if(unit==='ms'){
      if(!Number.isInteger(v))return{ok:false,msg:'Milliseconds must be a whole number'};
      if(v%10!==0)return{ok:false,msg:'Use multiples of 10 ms (100, 110, 120 ...)'};
      if(v<100)return{ok:false,msg:'Minimum is 100 ms'};
      if(v>1000000)return{ok:false,msg:'Maximum is 1000 seconds'};
      return{ok:true,ms:v};
    }
    if(v<.1)return{ok:false,msg:'Minimum is 0.1 seconds (100 ms)'};
    if(v>1000)return{ok:false,msg:'Maximum is 1000 seconds'};
    const ms=Math.round(v*1000);
    if(Math.abs(v*100-Math.round(v*100))>1e-9)return{ok:false,msg:'Use steps of 0.01 seconds (10 ms)'};
    return{ok:true,ms};
  }
  const fmtHold=ms=>ms>=1000&&ms%1000===0?(ms/1000).toFixed(1)+' s':ms>=1000?(ms/1000)+' s':ms+' ms';

  return{dist,pathLen,angV,angBetween,analyze,boxRegion,boxEdgeAngle,detectV,subPath,reachesLine,parseHold,fmtHold,MIN_LEN};
})();
if(typeof module!=='undefined')module.exports=GS;
