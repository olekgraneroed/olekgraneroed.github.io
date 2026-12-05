'use strict';
const $=id=>document.getElementById(id),board=$('board'),ctx=board.getContext('2d');
const R=window.PhotoRound,M=window.PhotoPreviewAssets,map=window.PhotoSpriteMeta;
const colors=['pink','violet','teal','gold'], names=['DU','BRILLE-BJØRN','TURKISE TINA','GULLE'],ink=['#ff88b0','#b8abff','#8deeda','#ffdc70'];
const imgs={},audios={},alpha={},keys=new Set(),pressed=new Map(),played=new Map();
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));const hold=(...ks)=>ks.some(k=>keys.has(k)||[...pressed.values()].includes(k));
const ext=new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
for(const a of ['camera-shutter','frame-ready','camera-tick','jump','land','photo-score','center-bonus','final-photo','menu-click','photo-rush-loop']){
 const aud=new Audio(gameAsset('assets/audio/'+a+'.'+ext));aud.preload='none';audios[a]=aud;
}
const track=audios['photo-rush-loop'];track.loop=true;track.volume=.20;
const W=1280,H=720,stage=document.createElement('canvas');stage.width=W;stage.height=H;
const scene=stage.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let s=R.create(),actors=[],ready=false,t=0,last=0,clock=-1,announced=false,flash=0,snaps=[],fx=[],wantJump=false,muted=true,music=false;
function actorState(){
 return [461,214,704,1045].map((x,i)=>({slot:i,x,y:523+i*6,lift:0,v:0,stand:true,step:0,zapAt:0,walking:false,takeOffset:(i-1.7)*84}));
}
function status(text){$('hint').textContent=text;}
function audio(n,v=.5){
 if(muted||t-(played.get(n)??-1000)<75)return;
 played.set(n,t);const a=audios[n].cloneNode();a.volume=v;a.play().catch(()=>{});
}
function go(){
 if(!ready||!['ready','final'].includes(s.phase))return;
 s=R.create();actors=actorState();R.begin(s,t);snaps=[];fx=[];flash=0;clock=-1;announced=false;wantJump=false;board.focus({preventScroll:true});
 status('Fire bilder. Flytt deg og hopp. Ramma vises rett før knipset.');
}
function movement(dt){
 const F=R.frames[s.shot]??R.frames[0];
 for(const p of actors){
  let m=0,d=0,j=false;
  if(!p.slot){
   m=+hold('right','d','arrowright')-+hold('left','a','arrowleft');d=+hold('forward','s','arrowdown')-+hold('back','w','arrowup');j=wantJump;wantJump=false;
  }else{
   const dx=F.x+F.w*.5+p.takeOffset+Math.sin(t*.003+p.slot)*39-p.x;
   const yy=529+Math.sin(t*.00145+p.slot*1.1)*39+p.slot*4;
   m=clamp(dx/125,-.88,.88);d=clamp((yy-p.y)/78,-.74,.74);
   if(t>p.zapAt&&p.stand&&(s.due-t<1760||Math.sin(t*.0013+p.slot)>.78)){p.zapAt=t+1040+p.slot*215;j=true;}
  }
  p.walking=Math.abs(m)+Math.abs(d)>.22;p.step+=dt*8;
  const old=p.v,land=R.roomPosition(p,m,d,j,dt);
  if(j&&p.v>old+100){if(!p.slot)audio('jump',.44);fx.push({name:'jump-dust',x:p.x,y:p.y-p.lift+8,start:t});}
  if(land&&!p.slot)audio('land',.38);
 }
}
function buildLayers(){
 const arr=R.platforms.map(o=>({...o,key:o.art}));
 arr.push({key:'microwave',x:1006,y:505,w:127,h:90,depth:597},{key:'camera',x:86,y:511,w:103,h:132,depth:644});
 for(const p of actors){
  const pose=p.lift>20&&!p.stand?'jump':p.walking?'walk-'+(Math.floor(p.step)%2+1):'idle',key='player-'+colors[p.slot]+'-'+pose,m=map[key];
  const w=167,h=177, x=p.x-w*.5,y=p.y-p.lift-h*m.anchor.y;
  const [u,v,rx,ry]=m.face;
  arr.push({key,slot:p.slot,x,y,w,h,depth:p.y+.1+p.slot*.0003,face:{cx:x+u*w,cy:y+v*h,rx:rx*w,ry:ry*h}});
 }
 return arr.sort((a,b)=>a.depth-b.depth);
}
function readAlpha(o,x,y){
 const a=alpha[o.key];if(!a)return true;
 const u=Math.floor((x-o.x)*a.w/o.w),v=Math.floor((y-o.y)*a.h/o.h);
 return u>=0&&v>=0&&u<a.w&&v<a.h&&a.data[(u+v*a.w)*4+3]>=112;
}
function draw(c,name,x,y,w,h){if(imgs[name])c.drawImage(imgs[name],Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function drawRoom(layers){
 scene.imageSmoothingEnabled=true;draw(scene,'bg',0,0,W,H);scene.imageSmoothingEnabled=false;
 for(const p of actors)draw(scene,'shadow',p.x-42,p.y-11,84,29);
 for(const o of layers)draw(scene,o.key,o.x,o.y,o.w,o.h);
}
function take(layers){
 const f=R.frames[s.shot],points=R.score(f,layers,readAlpha);
 const item=R.record(s,t,points,f);if(!item)return;
 const can=document.createElement('canvas');can.width=640;can.height=480;const c=can.getContext('2d');
 const ratio=Math.min(640/f.w,480/f.h),w=f.w*ratio,h=f.h*ratio;
 c.imageSmoothingEnabled=false;c.fillStyle='#202736';c.fillRect(0,0,640,480);c.drawImage(stage,f.x,f.y,f.w,f.h,(640-w)/2,(480-h)/2,w,h);
 snaps[item.slot]=can;flash=reduced?.11:.87;clock=-1;announced=false;
 audio('camera-shutter',.72);
 const me=points.find(p=>p.slot===0);
 if(me?.center>12)audio('center-bonus',.46);else if(me?.points)audio('photo-score',.40);
 status('Bilde '+s.shot+': '+(me?.visible??0)+' % av ansiktet synlig, '+(me?.points??0)+' poeng.');
 const hit=layers.find(x=>x.slot===0)?.face;
 if(hit)fx.push({name:'pose-stars',x:hit.cx,y:hit.cy,start:t});
}
function text(word,x,y,sz=18,col='#fff0cc',where='left',OUT=false){
 ctx.fillStyle=col;ctx.font='900 '+sz+'px ui-monospace, monospace';ctx.textAlign=where;ctx.textBaseline='middle';
 if(OUT){ctx.strokeStyle='#142033';ctx.lineWidth=5;ctx.strokeText(word,x,y);}
 ctx.fillText(word,x,y);
}
function panel(x,y,w,h){
 const p=imgs.panel,z=12,a=[0,z,p.width-z,p.width],b=[0,z,p.height-z,p.height],X=[x,x+z,x+w-z,x+w],Y=[y,y+z,y+h-z,y+h];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)ctx.drawImage(p,a[i],b[j],a[i+1]-a[i],b[j+1]-b[j],X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j]);
}
function focus(f,locked=false){
 const {x,y,w,h}=f;ctx.fillStyle='#18223450';
 ctx.fillRect(0,82,W,y-82);ctx.fillRect(0,y,x,h);ctx.fillRect(x+w,y,W-x-w,h);ctx.fillRect(0,y+h,W,634-y-h);
 ctx.strokeStyle=locked?'#fff6cd':'#ffd869';ctx.lineWidth=locked?5:3;
 ctx.strokeRect(x,y,w,h);
 for(const [xx,yy,sx,sy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){
  ctx.save();ctx.translate(xx,yy);ctx.scale(sx,sy);draw(ctx,locked?'corner-locked':'corner-normal',-6,-6,58,58);ctx.restore();
 }
 ctx.strokeStyle='#fff0c5aa';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+w/2-9,y+h/2);ctx.lineTo(x+w/2+9,y+h/2);ctx.moveTo(x+w/2,y+h/2-9);ctx.lineTo(x+w/2,y+h/2+9);ctx.stroke();
}
function cards(){
 for(let i=0;i<4;i++){
  const x=401+i*120,y=610,w=116,h=99,photo=snaps[i],best=s.best?.slot===i&&s.phase==='final';
  if(photo)ctx.drawImage(photo,x+11,y+9,94,67);
  draw(ctx,!photo?'card-empty':best?'card-best':'card-filled',x,y,w,h);
  text(best?'BESTE':'BILDE '+(i+1),x+w/2,y+85,12,'#24304b','center');
 }
}
function render(dt){
 const layers=buildLayers();drawRoom(layers);
 if(s.phase==='aim'&&t>=s.due)take(layers);
 ctx.imageSmoothingEnabled=false;ctx.drawImage(stage,0,0);
 const left=s.due-t,F=R.frames[s.shot]??R.frames[0],show=s.phase==='aim'&&left<=R.rules.revealMs;
 if(show)focus(F,left<650);
 if(s.phase==='review'&&s.pictures.length)focus(s.pictures.at(-1).frame,true);
 if(s.phase!=='final'){
  const p=layers.find(l=>l.slot===0);
  if(p)text('▼ DU',p.face.cx,p.face.cy-47,14,ink[0],'center',true);
 }
 for(const e of fx){
  const n=Math.floor((t-e.start)/58);if(n<5)draw(ctx,e.name+n,e.x-41,e.y-41,82,82);
 }
 fx=fx.filter(x=>t-x.start<290);
 if(flash>.01){ctx.fillStyle='rgba(255,248,217,'+flash+')';ctx.fillRect(0,0,W,H);flash=Math.max(0,flash-dt*.005);}
 panel(1060,15,201,58);draw(ctx,'timer',1078,30,27,27);
 text('00:'+String(s.phase==='aim'?Math.max(0,Math.ceil(left/1000)):0).padStart(2,'0'),1118,44,23);
 panel(18,654,265,48);text('SUM',39,679,16,'#ffd76b');text(R.rank(s,4).find(p=>p.slot===0).points+' p',259,679,21,'#fff0cc','right');
 panel(994,654,267,48);text('BILDE '+Math.min(s.shot+1,4)+'/4',1028,679,17);draw(ctx,'camera-icon',1210,663,34,27);
 cards();
 if(show){
  panel(585,85,110,53);draw(ctx,'camera-icon',603,96,34,28);text(String(Math.max(1,Math.ceil(left/1000))),659,112,25,'#ffda75','center');
 }
 if(s.phase==='review'){
  const you=s.pictures.at(-1).points.find(q=>q.slot===0);
  panel(445,85,390,51);text(you.visible+' % SYNLIG  ·  +'+you.points+' P',640,110,21,'#a7f7da','center');
 }
 if(s.phase==='ready'){panel(408,228,464,108);text('KLAR FOR KLASSEBILDE?',640,260,25,'#ffdb77','center');text('Gå med piltaster · hopp med mellomrom',640,303,15,'#b4dce9','center');}
 if(s.phase==='final'){
  panel(409,191,462,233);text('ÅRETS ANSIKT',640,222,24,'#ffdc74','center');
  R.rank(s,4).forEach((q,i)=>{text(q.place+'.',440,259+i*35,19,'#ffd476');text(names[q.slot],492,259+i*35,19,ink[q.slot]);text(q.points+' p',836,259+i*35,21,'#fff0cc','right');});
  text('Lagre beste bilde med knappen under.',640,402,13,'#b6c9de','center');
 }
}
function loop(at){
 const dt=clamp(at-last,0,80);last=at;t=at;
 if(s.phase==='aim'){
  if(t<s.due)movement(dt/1000);
  const sec=Math.ceil((s.due-t)/1000);
  if(s.due-t<=R.rules.revealMs&&!announced){announced=true;audio('frame-ready',.45);status('Ramma er synlig! Finn plass før kameraet knipser.');}
  if(s.due-t<=R.rules.revealMs&&sec>0&&sec!==clock){clock=sec;audio('camera-tick',.38);}
 }else if(s.phase==='review'&&t>=s.due){
  R.next(s,t);
  if(s.phase==='final'){audio('final-photo',.59);status('Fire bilder ferdig. Du kan lagre det beste bildet.');}
 }
 render(dt);
 board.dataset.phase=s.phase;
 $('start').disabled=!ready||!['ready','final'].includes(s.phase);$('start').textContent=s.phase==='final'?'Ta nye bilder':'Start fotoserien';
 $('download').disabled=s.phase!=='final'||!s.best;
 requestAnimationFrame(loop);
}
$('start').onclick=go;
$('download').onclick=()=>{
 const p=s.best&&snaps[s.best.slot];if(!p)return;
 try{const a=document.createElement('a');a.href=p.toDataURL('image/png');a.download='Aarets-ansatt-beste-bilde.png';a.click();}
 catch{status('Bildet kunne ikke lagres i denne nettleseren.');}
};
for(const k of ['left','right','back','forward','jump']){
 const b=$(k);
 b.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;b.setPointerCapture(e.pointerId);b.setAttribute('aria-pressed','true');
  if(k==='jump')wantJump=true;else pressed.set(e.pointerId,k);
 });
 for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,e=>{pressed.delete(e.pointerId);b.setAttribute('aria-pressed','false');});
 b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(k==='jump')wantJump=true;else keys.add(k);}});
 b.addEventListener('keyup',()=>keys.delete(k));b.addEventListener('blur',()=>keys.delete(k));
}
window.addEventListener('keydown',e=>{
 if(e.target?.closest?.('button,input,select'))return;
 const k=e.key.toLowerCase();
 if(['w','s','a','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k);}
 if(e.code==='Space'&&!e.repeat){e.preventDefault();wantJump=true;}
 if(k==='enter'&&!e.repeat){e.preventDefault();go();}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();pressed.clear();});
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Lyd av':'Lyd på';$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)audio('menu-click',.45);};
$('music').onclick=()=>{music=!music;$('music').textContent=music?'Musikk på':'Musikk av';$('music').setAttribute('aria-pressed',String(music));if(music)track.play().catch(()=>{});else track.pause();};
Promise.all(Object.entries(M).map(([key,src])=>new Promise((ok,failed)=>{
 const i=new Image();i.onload=()=>{imgs[key]=i;ok();};i.onerror=()=>failed(Error(key));i.src=gameAsset(src);
}))).then(()=>{
 const buffer=document.createElement('canvas');
 const bc=buffer.getContext('2d',{willReadFrequently:true});
 for(const key of Object.keys(M).filter(k=>k.startsWith('player-')||['washer','podium','microwave','camera'].includes(k))){
  const pic=imgs[key];buffer.width=pic.width;buffer.height=pic.height;
  bc.clearRect(0,0,pic.width,pic.height);bc.drawImage(pic,0,0);
  const p=bc.getImageData(0,0,pic.width,pic.height);alpha[key]={w:pic.width,h:pic.height,data:p.data};
 }
 actors=actorState();ready=true;status('Start fotoserien. Flytt med WASD/piler. Hopp med mellomrom.');requestAnimationFrame(loop);
}).catch(e=>status('Klarte ikke å laste bilde: '+e.message));

window.arcadeResult=()=>(s.phase==='final') && (rp=>({value:rp.points,place:rp.place}))(R.rank(s,4).find(p=>p.slot===0));
