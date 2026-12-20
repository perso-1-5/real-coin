'use strict';
/* ---------- coin picker ---------- */
function renderCoins(){
  const l=$('coinList');l.innerHTML='';
  COINS.forEach(c=>{
    const t=document.createElement('div');t.className='tile'+(c.id===S.coin?' sel':'');
    t.innerHTML='<div class="thumb"><img alt=""></div><div></div>';t.querySelector('img').src=c.front;t.lastChild.textContent=c.name;
    t.onclick=()=>{setCoin(c.id);closeModal('mCoins')};
    if(c.custom){const d=document.createElement('button');d.className='del';d.textContent='\u00D7';d.onclick=async ev=>{ev.stopPropagation();if(!confirm('Delete "'+c.name+'"?'))return;try{await idb.del(c.id)}catch(e){}COINS=COINS.filter(x=>x.id!==c.id);if(S.coin===c.id)setCoin(COINS[0].id);renderCoins()};t.appendChild(d)}
    l.appendChild(t);
  });
  const add=document.createElement('div');add.className='tile';add.innerHTML='<div class="thumb">+</div><div>Add coin</div>';
  add.onclick=()=>{closeModal('mCoins');openUpload()};l.appendChild(add);
}

/* ---------- upload + crop ---------- */
const up={front:null,back:null};
function paintSlots(){
  [['front','thFront','H'],['back','thBack','T']].forEach(([k,id,ph])=>{const el=$(id);el.innerHTML='';if(up[k]){const i=new Image();i.src=up[k];el.appendChild(i)}else el.textContent=ph});
  $('btnSaveCoin').disabled=!up.front;
}
function openUpload(){up.front=up.back=null;$('coinName').value='';paintSlots();openModal('mUpload')}
$('btnUpload').onclick=openUpload;
document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const i=b.dataset.cam==='1'?$('fileCam'):$('fileGal');i.dataset.side=b.dataset.pick;i.value='';i.click()});
[$('fileGal'),$('fileCam')].forEach(i=>i.onchange=()=>{const f=i.files&&i.files[0];if(f)openCrop(f,i.dataset.side)});
const crop={img:null,side:null,s:1,min:1,cx:150,cy:150,V:300,C:250};
const cc=$('cropCv'),cg=cc.getContext('2d');
function openCrop(file,side){
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
    const d=window.devicePixelRatio||1;cc.width=crop.V*d;cc.height=crop.V*d;cg.setTransform(d,0,0,d,0,0);
    crop.img=img;crop.side=side;crop.min=crop.C/Math.min(img.naturalWidth,img.naturalHeight);crop.s=crop.min;crop.cx=crop.cy=crop.V/2;
    $('zoom').value=1;drawCrop();openModal('mCrop');
  };
  img.onerror=()=>alert('Could not read that image. Try a JPG or PNG.');
  img.src=url;
}
function clampCrop(){
  const w=crop.img.naturalWidth*crop.s,h=crop.img.naturalHeight*crop.s,m=crop.V/2,lx=Math.max(0,w/2-crop.C/2),ly=Math.max(0,h/2-crop.C/2);
  crop.cx=Math.min(m+lx,Math.max(m-lx,crop.cx));crop.cy=Math.min(m+ly,Math.max(m-ly,crop.cy));
}
function drawCrop(){
  clampCrop();const{V,C,img,s}=crop,w=img.naturalWidth*s,h=img.naturalHeight*s;
  cg.fillStyle='#000';cg.fillRect(0,0,V,V);cg.drawImage(img,crop.cx-w/2,crop.cy-h/2,w,h);
  cg.save();cg.fillStyle='rgba(0,0,0,.6)';cg.beginPath();cg.rect(0,0,V,V);cg.arc(V/2,V/2,C/2,0,Math.PI*2,true);cg.fill('evenodd');cg.restore();
  cg.strokeStyle='#fff';cg.lineWidth=2;cg.beginPath();cg.arc(V/2,V/2,C/2,0,Math.PI*2);cg.stroke();
}
function zoomBy(k){crop.s=Math.min(crop.min*5,Math.max(crop.min,crop.s*k));$('zoom').value=crop.s/crop.min}
$('zoom').oninput=e=>{crop.s=crop.min*parseFloat(e.target.value);drawCrop()};
const cp=new Map();
cc.addEventListener('pointerdown',e=>{cc.setPointerCapture(e.pointerId);cp.set(e.pointerId,{x:e.clientX,y:e.clientY})});
cc.addEventListener('pointermove',e=>{
  const o=cp.get(e.pointerId);if(!o)return;const n={x:e.clientX,y:e.clientY};
  if(cp.size===1){crop.cx+=n.x-o.x;crop.cy+=n.y-o.y}
  else if(cp.size===2){const other=[...cp.entries()].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(o.x-other.x,o.y-other.y),d1=Math.hypot(n.x-other.x,n.y-other.y);if(d0>0)zoomBy(d1/d0)}
  cp.set(e.pointerId,n);drawCrop();
});
['pointerup','pointercancel'].forEach(t=>cc.addEventListener(t,e=>cp.delete(e.pointerId)));
cc.addEventListener('wheel',e=>{e.preventDefault();zoomBy(e.deltaY<0?1.08:.93);drawCrop()},{passive:false});
$('cropCancel').onclick=()=>closeModal('mCrop');
$('cropOk').onclick=()=>{
  const{img,s,C,V}=crop,o=document.createElement('canvas');o.width=o.height=512;const g=o.getContext('2d');
  const sx=((V/2-C/2)-(crop.cx-img.naturalWidth*s/2))/s,sy=((V/2-C/2)-(crop.cy-img.naturalHeight*s/2))/s,sw=C/s;
  g.fillStyle='#000';g.fillRect(0,0,512,512);
  g.save();g.beginPath();g.arc(256,256,256,0,Math.PI*2);g.clip();g.drawImage(img,sx,sy,sw,sw,0,0,512,512);g.restore();
  g.lineWidth=18;g.strokeStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(256,256,247,0,Math.PI*2);g.stroke();
  g.lineWidth=4;g.strokeStyle='rgba(255,255,255,.45)';g.beginPath();g.arc(256,256,232,0,Math.PI*2);g.stroke();
  up[crop.side]=o.toDataURL('image/jpeg',.9);paintSlots();closeModal('mCrop');
};
function avgColor(url){return new Promise(res=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');g.drawImage(i,0,0,8,8);const d=g.getImageData(0,0,8,8).data;let r=0,gg=0,b=0,n=0;for(let k=0;k<d.length;k+=4){r+=d[k];gg+=d[k+1];b+=d[k+2];n++}res([r/n|0,gg/n|0,b/n|0])};i.onerror=()=>res([120,120,140]);i.src=url})}
$('btnSaveCoin').onclick=async()=>{
  if(!up.front)return;
  const[r,g,b]=await avgColor(up.front),k=f=>'rgb('+(r*f|0)+','+(g*f|0)+','+(b*f|0)+')';
  const back=up.back||faceCanvas({hi:'#ffffff',mid:'#c5ccd6',lo:'#7b8594',em:'#58626f'},'diamond','TAILS').toDataURL();
  const c={id:'u'+Date.now(),name:$('coinName').value.trim()||'My coin',front:up.front,back,edge:k(.95),bg:[k(.12),k(.45),k(.85)],custom:true};
  try{await idb.put(c)}catch(e){alert('Could not store the coin on this device, it will be lost on reload.')}
  COINS.push(c);setCoin(c.id);closeModal('mUpload');
};
