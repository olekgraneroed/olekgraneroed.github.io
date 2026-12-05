'use strict';
const $=id=>document.getElementById(id),board=$('board'),ctx=board.getContext('2d'),G=window.SofaCourse,config=G.rules;
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)),D=.86,CX=640,CY=516;
const images={},audio={},keys=new Set(),presses=new Map();
const prefers=matchMedia('(prefers-reduced-motion: reduce)').matches;
const files={bg:'arena/mall-empty.png',tile:'arena/floor-tile.png',wall:'arena/wall-straight.png',jamb:'arena/door-jamb.png',corner:'arena/corner-post.png',hub:'arena/revolve-hub.png',glass:'arena/revolve-glass.png',cone:'arena/traffic-cone.png',boxes:'arena/moving-boxes.png',finish:'arena/finish-tape.png',sofa:'sprites/sofa-orange.png',shadow:'sprites/contact-shadow.png',spectator:'sprites/spectator-teal.png',panel:'ui/panel.png',timer:'ui/icon-timer.png',turn:'ui/rotate-arrow.png'};
for(const c of ['pink','gold'])for(const f of ['idle','step-1','step-2'])files[c+f]='sprites/mover-'+c+'-'+f+'.png';
for(const n of ['scrape','perfect','dust','combo','whoosh'])for(let i=0;i<5;i++)files[n+i]='fx/'+n+'-'+String(i).padStart(2,'0')+'.png';
const ext=new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
for(const n of ['start','footstep','rotate','scrape','clean-pass','combo-der-ja','revolve','finish','menu-click','moving-day-loop']){const a=new Audio(gameAsset('assets/audio/'+n+'.'+ext));a.preload='none';audio[n]=a;}
audio['moving-day-loop'].loop=true;audio['moving-day-loop'].volume=.19;
let s=G.create(),ready=false,now=0,last=0,acc=0,mark=0,best=0,muted=true,music=false,noiseAt={},dustAt=0,shake=0,announcement=null,fx=[];
function status(text){$('hint').textContent=text;}
function cue(n,v=.48){
 if(muted||now-(noiseAt[n]??-1000)<85)return;noiseAt[n]=now;
 const a=audio[n].cloneNode();a.volume=v;a.play().catch(()=>{});
}
function go(){
 if(!ready||s.phase==='run')return;
 s=G.create();G.launch(s);mark=0;shake=0;announcement=null;fx=[];dustAt=0;acc=0;
 board.focus({preventScroll:true});cue('start',.56);status('Flytt sideveis og vri sofaen. Du skal gjennom tre åpninger.');
}
function input(){
 const down=(...k)=>k.some(x=>keys.has(x)||[...presses.values()].includes(x));
 return {move:Number(down('d','arrowright','right'))-Number(down('a','arrowleft','left')),rotate:Number(down('e','cw'))-Number(down('q','ccw'))};
}
const Y=z=>CY-(z-s.z)*D;
const fmt=ms=>(ms/1000).toFixed(2).replace('.',',')+' s';
function eventText(text,color,ms=1400){announcement={text,color,end:now+ms};}
function events(){
 for(const e of s.events){
  if(e.id<=mark)continue;mark=e.id;
  if(e.kind==='hit'){shake=prefers?0:1;fx.push({type:'scrape',x:e.x,z:e.z,start:now});eventText('KARM! +0,95 s','#ffaea4');cue('scrape',.66);status('Karmtreff. 0,95 sekunder i tillegg.');}
  if(e.kind==='pass'){fx.push({type:'perfect',x:e.x,z:e.z,start:now});eventText('REN PASSERING · '+e.combo+' PÅ RAD','#9af5cf');cue('clean-pass',.54);status('Ren passering. '+s.clean+' av tre.');}
  if(e.kind==='entry'&&e.gate==='revolve')cue('revolve',.42);
  if(e.kind==='combo'){fx.push({type:'combo',x:e.x,z:e.z,start:now});eventText('DER, JA! · 3 RENE PASSERINGER','#ffde71',2000);cue('combo-der-ja',.67);}
  if(e.kind==='finish'){const ms=e.scoreMs;cue('finish',.65);if(!best||ms<best)best=ms;$('record').textContent='Beste: '+fmt(best);status('I mål på '+fmt(ms)+' inkludert karmtillegg. '+s.clean+' av tre dører uten treff.');}
 }
}
function image(n,x,y,w,h){if(images[n])ctx.drawImage(images[n],Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function rot(n,x,y,w,h,a){ctx.save();ctx.translate(x,y);ctx.rotate(a);image(n,-w/2,-h/2,w,h);ctx.restore();}
function box(x,y,w,h){
 const p=images.panel,z=12,a=[0,z,p.width-z,p.width],b=[0,z,p.height-z,p.height],u=[x,x+z,x+w-z,x+w],v=[y,y+z,y+h-z,y+h];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)ctx.drawImage(p,a[i],b[j],a[i+1]-a[i],b[j+1]-b[j],u[i],v[j],u[i+1]-u[i],v[j+1]-v[j]);
}
function text(t,x,y,sz=18,c='#fff0cc',align='left',outline=false){ctx.fillStyle=c;ctx.font='900 '+sz+'px ui-monospace, monospace';ctx.textAlign=align;ctx.textBaseline='middle';if(outline){ctx.lineWidth=5;ctx.strokeStyle='#24304a';ctx.strokeText(t,x,y);}ctx.fillText(t,x,y);}
function lane(){
 const left=CX-213,w=426;ctx.save();ctx.beginPath();ctx.rect(left,105,w,525);ctx.clip();
 const y0=100+(s.z*D)%107-107;
 for(let x=left;x<left+w;x+=128)for(let y=y0;y<630;y+=107)image('tile',x,y,128,107);
 ctx.fillStyle='#17223b25';ctx.fillRect(left,105,8,525);ctx.fillRect(left+w-8,105,8,525);
 for(let k=0;k<18;k++){const y=108+k*7;ctx.fillStyle='rgba(35,38,60,'+(.26*(1-k/18))+')';ctx.fillRect(left,y,w,7);}
 ctx.restore();
 for(let y=105;y<625;y+=73){image('wall',left-26,y,48,18);image('wall',left+w-21,y,48,18);}
}
function gate(g){
 const y=Y(g.z), {x,width}=G.aperture(g,s.time);
 if(y<115||y>635)return;
 const l=CX+x-width/2,r=CX+x+width/2;
 ctx.fillStyle=g.type==='revolve'?'#73bdcd48':'#eed28b4a';ctx.fillRect(l,y-12,r-l,24);
 ctx.setLineDash([9,4]);ctx.strokeStyle=g.type==='revolve'?'#e2fbfa':'#fff1c6';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(l,y);ctx.lineTo(r,y);ctx.stroke();ctx.setLineDash([]);
 const edgeL=CX-config.edge,edgeR=CX+config.edge;
 image('wall',edgeL,y-32,Math.max(2,l-edgeL),43);image('wall',r,y-32,Math.max(2,edgeR-r),43);
 const part=g.type==='kink'?'corner':'jamb';
 image(part,l-34,y-53,34,61);image(part,r,y-53,34,61);
 if(g.type==='revolve'){
  image('hub',edgeL-48,y-55,47,47);image('hub',edgeR+1,y-55,47,47);
  rot('glass',edgeL-19,y-7,50,14,s.time*1.1);rot('glass',edgeR+19,y-7,50,14,-s.time*1.1);
 }
 text(g.name,(l+r)/2,y-68,16,'#fff0cc','center',true);
}
function party(){
 const z=s.z,x=CX+s.x,a=s.angle,dir=s.angle-.01,c=Math.cos(a),n=Math.sin(a);
 image('shadow',x-94,CY-11,188,44);
 // Draw sprites in world depth order. Carrier hands stay beside the ends when the sofa turns.
 const left={x:x-c*83,y:CY-n*83*D,role:'pink',face:1},right={x:x+c*83,y:CY+n*83*D,role:'gold',face:-1};
 const pack=[left,right,{x,y:CY,role:'sofa'}].sort((a,b)=>a.y-b.y);
 for(const p of pack){
  if(p.role==='sofa'){ctx.save();ctx.translate(x,CY);ctx.scale(1,D);ctx.rotate(dir);image('sofa',-92,-55.5,184,111);ctx.restore();continue;}
  const idx=s.phase==='run'&&!prefers?'step-'+(Math.floor(s.time*8)%2+1):'idle';
  image('shadow',p.x-26,p.y+7,53,17);
  ctx.save();ctx.translate(p.x,p.y+8);ctx.scale(p.face,1);image(p.role+idx,-49,-91,98,102);ctx.restore();
 }
}
function paint(dt){
 if(!ready)return;
 shake=Math.max(0,shake-dt*.006);ctx.fillStyle='#18253d';ctx.fillRect(0,0,1280,720);
 ctx.save();if(shake)ctx.translate(Math.sin(now*.14)*shake*4,Math.cos(now*.28)*shake*4);
 ctx.imageSmoothingEnabled=true;image('bg',0,0,1280,720);ctx.imageSmoothingEnabled=false;
 lane();
 image('spectator',273,532,117,113);image('shadow',296,625,75,21);
 image('boxes',180,534,123,92);image('cone',378,581,50,71);image('cone',854,585,46,65);
 const fin=Y(config.finish);if(fin>107&&fin<624){image('finish',CX-206,fin-6,411,24);text('MÅL',CX,fin-29,20,'#fff0cc','center',true);}
 for(const g of G.gates)gate(g);
 party();
 for(const p of fx){const i=Math.floor((now-p.start)/(p.type==='combo'?80:54));if(i>=0&&i<5)image(p.type+i,CX+p.x-43,Y(p.z)-62,86,86);}
 fx=fx.filter(p=>now-p.start<460);
 ctx.restore();
 box(1032,16,230,58);image('timer',1048,30,29,29);text(fmt(Math.round(s.time*1000)+s.penalty),1101,45,23);
 box(18,651,223,54);text('TILLEGG',35,679,14,'#ffd068');text('+'+fmt(s.penalty),224,679,21,'#fff0cc','right');
 box(492,651,296,54);text('PORTER '+s.visits.filter(v=>v.done).length+'/3',511,679,17);text('RENE '+s.clean,768,679,16,'#99f4cd','right');
 box(1037,651,225,54);image('turn',1052,660,37,37);text('Q/E · VRI',1101,679,16,'#e6d7f3');
 if(announcement&&now<announcement.end&&s.phase!=='finish'){box(361,83,558,51);text(announcement.text,640,108,21,announcement.color,'center');}
 if(s.phase==='ready'){box(418,224,444,104);text('DEN GÅR FINT, DEN!',640,251,22,'#ffe088','center');text('← → flytt  ·  Q/E vri',640,287,18,'#bdeadc','center');}
 if(s.phase==='finish'){box(412,237,456,143);text('SOFAEN ER FRAMME!',640,266,22,'#ffd56b','center');text(fmt(Math.round(s.time*1000)+s.penalty),640,312,36,'#a8f4d4','center');text(s.clean+' / 3 rene passeringer',640,350,16,'#e0e6ff','center');}
}
function frame(t){
 const dt=cap(t-last,0,110);now=t;last=t;acc+=dt/1000;
 const c=input();while(acc+1e-8>=1/60){G.tick(s,1/60,c);acc-=1/60;}
 if(s.phase==='run'&&now-dustAt>530){dustAt=now;fx.push({type:'dust',x:s.x,z:s.z-23,start:now});cue('footstep',.20);}
 events();board.dataset.phase=s.phase;
 $('start').disabled=!ready||s.phase==='run';$('start').textContent=s.phase==='finish'?'Spill igjen':'Start sofaløpet';
 paint(dt);requestAnimationFrame(frame);
}
$('start').onclick=go;
for(const k of ['left','right','ccw','cw']){
 const b=$(k);
 b.addEventListener('pointerdown',e=>{if(e.button!==0)return;b.setPointerCapture(e.pointerId);presses.set(e.pointerId,k);b.setAttribute('aria-pressed','true');});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,e=>{presses.delete(e.pointerId);b.setAttribute('aria-pressed','false');});
 b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();keys.add(k);}});b.addEventListener('keyup',()=>keys.delete(k));b.addEventListener('blur',()=>keys.delete(k));
}
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(e.target?.closest?.('button,input,select'))return;
 if(['arrowright','arrowleft','a','d','q','e'].includes(k)){e.preventDefault();keys.add(k);}
 if(k==='enter'&&!e.repeat){e.preventDefault();go();}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();presses.clear();});
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Lyd av':'Lyd på';$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)cue('menu-click',.46);};
$('music').onclick=()=>{music=!music;$('music').textContent=music?'Musikk på':'Musikk av';$('music').setAttribute('aria-pressed',String(music));if(music)audio['moving-day-loop'].play().catch(()=>{});else audio['moving-day-loop'].pause();};
Promise.all(Object.entries(files).map(([k,p])=>new Promise((ok,fail)=>{const i=new Image();i.onload=()=>{images[k]=i;ok()};i.onerror=()=>fail(Error(p));i.src=gameAsset('assets/'+p);}))).then(()=>{ready=true;status('Start løpet. Bruk A/D eller piler til å flytte, Q/E til å vri.');requestAnimationFrame(frame);}).catch(e=>status('Kunne ikke laste '+e.message));

window.arcadeResult=()=>(s.phase==='finish') && ({value:Math.round(s.time*1000)+s.penalty,clean:s.clean});
