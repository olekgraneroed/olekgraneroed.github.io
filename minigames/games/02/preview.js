'use strict';
const $=id=>document.getElementById(id), board=$('board'),ctx=board.getContext('2d');
const W=1280,H=720,AS='assets/',FLOOR=[[115,343],[470,249],[765,321],[1070,321],[1193,371],[1197,525],[1040,627],[889,650],[171,650],[103,575]];
const cl=(x,lo,hi)=>Math.max(lo,Math.min(hi,x)),lerp=(a,b,k)=>a+(b-a)*k,len=Math.hypot;
const files={bg:'arena/polsekiosk-empty.png',shadow:'sprites/soft-shadow.png',panel:'ui/panel.png',timer:'ui/icon-timer.png',digits:'ui/countdown.png',lens:'ui/magnifier.png',self:'ui/private-self.png'};
for(const n of ['idle','walk-1','walk-2','peck','sprint','startled','food-fry','food-fries','food-hotdog'])files[n]='sprites/'+(n.startsWith('food')?'':'gull-')+n+'.png';
for(const n of ['open','focus','locked','correct','wrong'])files['target-'+n]='ui/target-'+n+'.png';
const effects={glint:[6,12],'burst-teal':[6,20],'burst-rose':[6,20],alarm:[6,16],'stride-dust':[5,16]};
for(const [n,[count]] of Object.entries(effects))for(let i=0;i<count;i++)files[n+i]='fx/'+n+'-'+String(i).padStart(2,'0')+'.png';
const images={},samples={},plays=new Map(), keys=new Set();
const ext=new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
for(const n of ['round-tick','round-go','peck-fry','peck-hotdog','spawn-hotdog','sprint','guess-lock','guess-correct','guess-wrong','gull-chatter','round-result','polsekiosk-loop']){
 const a=new Audio(gameAsset(AS+'audio/'+n+'.'+ext));a.preload='none';samples[n]=a;
}
const track=samples['polsekiosk-loop'];track.loop=true;track.volume=.22;
let birds=[],food=[],effectsNow=[],hot=false,phase='load',phaseTime=0,elapsed=0,now=0;
let muted=true,music=false,selfMark=true,guesses=2,known=new Set(),previewTarget=-1,pointerHover=null,feedback=null,touch=null;
let last=0,acc=0,lastTick=4,seed=1337,rank=[],chatterAt=6;
function status(str){$('hint').textContent=str}
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function fx(n,x,y,text){effectsNow.push({n,x,y,text,t:0})}
function sfx(n,v=.52){
 if(muted||now-(plays.get(n)??-1)<.085)return;
 plays.set(n,now);const a=samples[n].cloneNode();a.volume=v;a.play().catch(()=>{});
}
function floor(x,y){
 let inside=false;
 for(let i=0,j=FLOOR.length-1;i<FLOOR.length;j=i++){
  const [a,b]=FLOOR[i],[c,d]=FLOOR[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
function randomFloor(){
 for(let i=0;i<80;i++){const x=140+rnd()*1010,y=308+rnd()*322;if(floor(x,y))return [x,y]}
 return [640,480];
}
function set(p){
 phase=p;board.dataset.phase=p;phaseTime=0;
 $('start').disabled=p==='intro'||p==='active';
 $('start').textContent=p==='result'?'Spill igjen':p==='intro'||p==='active'?'Runden pågår':'Start runden';
 $('sprint').disabled=p!=='active';
}
function reset(){
 seed=(window.arcadeSeed??(1337+Math.floor(now*1000)))>>>0; birds=[];food=[];effectsNow=[];hot=false;elapsed=0;guesses=2;known=new Set();feedback=null;previewTarget=-1;touch=null;pointerHover=null;rank=[];lastTick=4;chatterAt=6;
 const points=[[317,506],[1006,440],[837,402],[278,353],[435,364],[589,321],[690,387],[903,352],[1056,363],[1120,432],[978,487],[1089,531],[918,570],[807,549],[697,611],[549,604],[403,582],[304,614],[207,550],[191,441],[440,473],[521,523],[638,554]];
 for(let i=0;i<23;i++){const [x,y]=points[i];birds.push({i,x,y,dir:i%3?1:-1,score:0,move:false,peck:0,startle:0,dash:0,cd:0,dx:0,dy:0,ai:1+rnd()*2,hasIntent:false,offset:rnd()*2,walk:rnd()*1.6,ox:0,oy:0,dust:0});}
 for(const [x,y,k] of [[543,434,1],[485,498,2],[741,493,1],[837,518,1],[554,554,1],[973,395,2],[371,420,1],[694,566,2],[472,346,1],[930,593,1]])food.push({x,y,k,on:true,resp:0});
}
function start(){
 if(phase!=='ready'&&phase!=='result')return;
 reset();set('intro');board.focus();status('Gjør deg klar. Finn din egen måke med den turkise markøren.');
}
function playerVec(){
 let x=+keys.has('arrowright')+ +keys.has('d')- +keys.has('arrowleft')- +keys.has('a');
 let y=+keys.has('arrowdown')+ +keys.has('s')- +keys.has('arrowup')- +keys.has('w');
 if(touch&&x===0&&y===0){const p=birds[0];x=touch.x-p.x;y=touch.y-p.y;if(len(x,y)<12)x=y=0;}
 return [x,y];
}
function dash(p){
 if(phase!=='active'||p.cd>0||p.peck>.08)return;
 p.cd=1.7;p.dash=.52;p.dust=0;
 if(!p.i)sfx('sprint',.46);
}
function nearestBird(x,y){
 let best=-1,dist=1.01;
 for(const p of birds){
  if(p.i===0)continue;
  const size=cl(.72+(p.y-250)*.5/410,.69,1.24);
  const d=len((x-p.x)/(32*size),(y-(p.y-25*size))/(33*size));
  if(d<dist){dist=d;best=p.i}
 }
 return best;
}
function guess(i){
 if(phase!=='active'||i<=0||!birds[i]||guesses<1)return;
 if(known.has(i)){status('Den måka har du allerede gjettet på.');return;}
 const p=birds[i],hit=i<3;known.add(i);guesses--;
 if(hit)birds[0].score+=3;
 sfx('guess-lock',.32);sfx(hit?'guess-correct':'guess-wrong',.52);
 feedback={i,hit,t:1.0};fx(hit?'burst-teal':'burst-rose',p.x,p.y-30,hit?'+3':null);
 status(hit?'Riktig! Det var en motspiller. +3 poeng.':'Det var en helt vanlig måke.');
}
function move(p,dx,dy,s,dt){
 const l=len(dx,dy);p.move=l>.01&&p.peck<.14;
 if(!p.move)return;
 const x=p.x+dx/l*s*dt, y=p.y+dy/l*s*dt;
 if(floor(x,y)){p.x=x;p.y=y}
 else if(floor(x,p.y))p.x=x;
 else if(floor(p.x,y))p.y=y;
 if(Math.abs(dx/l)>.18)p.dir=dx>0?1:-1;
 p.walk+=dt*(p.dash>0?10:6);
}
function tick(dt){
 phaseTime+=dt;
 if(phase==='intro'){
  const n=Math.ceil(3-phaseTime);
  if(n>0&&n!==lastTick){lastTick=n;sfx('round-tick',.43)}
  if(phaseTime>=3){set('active');status('Spis fries. Gjett på to mistenkelige måker.');sfx('round-go',.56)}
 }
 if(phase!=='active')return;
 elapsed+=dt;
 if(elapsed>=14&&!hot){hot=true;food.push({x:650,y:463,k:5,on:true,resp:999});fx('glint',650,438,'GRILLPØLSE!');sfx('spawn-hotdog',.56);status('Grillpølsa er ute! +5 poeng til første måke.');}
 if(elapsed>chatterAt){chatterAt=elapsed+5+rnd()*3;sfx('gull-chatter',.18)}
 if(feedback){feedback.t-=dt;if(feedback.t<=0)feedback=null}
 for(const f of food)if(!f.on&&f.k!==5){f.resp-=dt;if(f.resp<=0){[f.x,f.y]=randomFloor();f.on=true}}
 for(const p of birds){
  p.peck=Math.max(0,p.peck-dt);p.startle=Math.max(0,p.startle-dt);
  p.dash=Math.max(0,p.dash-dt);p.cd=Math.max(0,p.cd-dt);p.dust-=dt;
  let dx,dy;
  if(p.i===0){[dx,dy]=playerVec();if(p.dash>0&&len(dx,dy)<.1){dx=p.dir;dy=0;}}
  else {
   p.ai-=dt;
   if(p.ai<=0){
    const idleChance=p.i<3?.38:.55;
    p.ai=.50+rnd()*1.5;p.hasIntent=rnd()>idleChance;
    const angle=rnd()*Math.PI*2;p.dx=Math.cos(angle);p.dy=Math.sin(angle);
    if(!p.hasIntent&&rnd()<.50)p.peck=.25;
    if(p.hasIntent&&rnd()<(p.i<3?.24:.12))dash(p);
    if(p.i<3&&rnd()<.54){
     const found=food.filter(f=>f.on).sort((a,b)=>len(a.x-p.x,a.y-p.y)-len(b.x-p.x,b.y-p.y))[0];
     if(found){p.dx=found.x-p.x;p.dy=found.y-p.y;p.hasIntent=true;p.ai=.3+rnd()*.4}
    }
   }
   dx=p.hasIntent?p.dx:0;dy=p.hasIntent?p.dy:0;
  }
  move(p,dx,dy,p.dash>0?184:p.i===0?90:76+Math.sin(p.offset)*14,dt);
  if(p.dash>0&&p.move&&p.dust<=0){p.dust=.115;fx('stride-dust',p.x-p.dir*15,p.y+1)}
 }
 for(const f of food)if(f.on){
  const candidates=birds.slice(0,3).filter(p=>p.peck<.11).map(p=>[p,len(f.x-p.x,f.y-p.y)]).filter(o=>o[1]<22).sort((a,b)=>a[1]-b[1]||a[0].i-b[0].i);
  if(!candidates.length)continue;
  const p=candidates[0][0];f.on=false;f.resp=2.4;p.score+=f.k;p.peck=.32;
  if(!p.i){fx('glint',f.x,f.y-19,'+'+f.k);sfx(f.k===5?'peck-hotdog':'peck-fry');}
  if(f.k===5){fx('alarm',p.x,p.y-69);for(const q of birds)if(q!==p&&len(q.x-p.x,q.y-p.y)<97)q.startle=.31;status(!p.i?'Du tok grillpølsa! +5 poeng.':'En rival tok grillpølsa. Det er fortsatt fries igjen.')}
 }
 if(elapsed>=30){
  rank=birds.slice(0,3).sort((a,b)=>b.score-a.score||a.i-b.i);set('result');touch=null;
  sfx('round-result',.6);status('Runden er ferdig. Du fikk '+birds[0].score+' poeng.');
 }
}
function img(n,x,y,w,h){
 if(images[n])ctx.drawImage(images[n],Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function panel(x,y,w,h){
 const i=images.panel,a=[0,12,i.width-12,i.width],b=[0,12,i.height-12,i.height],c=[x,x+12,x+w-12,x+w],d=[y,y+12,y+h-12,y+h];
 for(let u=0;u<3;u++)for(let v=0;v<3;v++)ctx.drawImage(i,a[u],b[v],a[u+1]-a[u],b[v+1]-b[v],c[u],d[v],c[u+1]-c[u],d[v+1]-d[v]);
}
function txt(s,x,y,size=16,color='#fff0cc',align='left',outline=false){
 ctx.font='900 '+size+'px ui-monospace, monospace';ctx.textBaseline='middle';ctx.textAlign=align;
 if(outline){ctx.lineWidth=4;ctx.strokeStyle='#17223e';ctx.strokeText(s,x,y);}
 ctx.fillStyle=color;ctx.fillText(s,x,y);
}
function render(dt){
 if(!images.bg||!birds.length)return;
 ctx.imageSmoothingEnabled=true;img('bg',0,0,W,H);ctx.imageSmoothingEnabled=false;
 const order=[];
 for(const f of food)if(f.on){
  if(phase==='ready'&&f.k===5)continue;
  const [n,w,h]=f.k===5?['hotdog',158,83]:f.k===2?['fries',60,40]:['fry',47,31];
  img('shadow',f.x-w*.38,f.y+2,w*.76,f.k===5?15:7);order.push({y:f.y+10,fn:()=>img('food-'+n,f.x-w*.5,f.y-h*.5,w,h)});
 }
 for(const p of birds){
  const k=cl(.72+(p.y-250)*.5/410,.69,1.24),w=94*k,h=88*k;
  img('shadow',p.x-24*k,p.y-5*k,48*k,15*k);
  const f=p.startle>0?'startled':p.peck>0?'peck':p.dash>0&&p.move?((Math.floor(p.walk)%2)?'sprint':'walk-2'):p.move?'walk-'+(1+Math.floor(p.walk)%2):'idle';
  order.push({y:p.y,fn:()=>{
   ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.scale(p.dir,1);img(f,-w*.5,-h*94/112,w,h);ctx.restore();
  }});
 }
 order.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());
 for(const e of effectsNow){
  const [count,fps]=effects[e.n],f=Math.floor(e.t*fps);if(f<count)img(e.n+f,e.x-46,e.y-46,92,92);
  if(e.text&&e.t<.85)txt(e.text,e.x,e.y-39-e.t*18,18,'#ffdb71','center',true);
  e.t+=dt;
 }
 effectsNow=effectsNow.filter(e=>e.t<Math.max(e.text?.85:0,effects[e.n][0]/effects[e.n][1]));
 if((phase==='intro'||phase==='active'||phase==='ready')&&selfMark){const p=birds[0];img('self',p.x-13,p.y-77,26,19)}
 let sel=feedback?.i??(pointerHover??previewTarget);
 if(phase==='active'&&sel>0&&(guesses>0||feedback)){
  const p=birds[sel],k=cl(.72+(p.y-250)*.5/410,.69,1.24);
  let n='focus';
  if(feedback)n=feedback.t>.91?'locked':feedback.hit?'correct':'wrong';
  else if(known.has(sel))n='open';
  img('target-'+n,p.x-39*k,p.y-65*k,78*k,70*k);
 }
 if(phase==='result')for(const p of birds.slice(0,3))txt(p.i===0?'DU':'RIVAL '+p.i,p.x,p.y-72,15,'#ffe07e','center',true);
 panel(1086,15,176,60);img('timer',1102,31,28,28);
 txt('00:'+String(cl(Math.ceil(30-elapsed),0,30)).padStart(2,'0'),1143,46,23);
 panel(505,651,270,53);
 for(let i=0;i<2;i++){ctx.globalAlpha=i<guesses?1:.28;img('lens',519+i*37,661,35,34);}
 ctx.globalAlpha=1;txt('GJETNINGER '+guesses+'/2',605,678,14);
 panel(18,651,194,53);txt('POENG',34,678,18,'#ffcf58');txt(String(birds[0].score),181,678,23,'#fff0cc','right');
 if(phase==='intro'){
  const f=3-cl(Math.ceil(3-phaseTime),1,3);panel(596,222,88,94);ctx.drawImage(images.digits,f*64,0,64,72,607,232,66,74);
 }
 if(phase==='result'){
  panel(442,205,396,144);txt('RUNDA ER OVER',640,237,23,'#ffcf58','center');
  rank.forEach((p,i)=>txt((rank.filter(q=>q.score>p.score).length+1)+'. '+(p.i===0?'DU':'RIVAL '+p.i)+'  '+p.score+' P',640,270+i*26,17,p.i===0?'#8cf5dd':'#fff0cc','center'));
 }
 if(phase==='active'){$('sprint').disabled=birds[0].cd>.02;}
}
function loop(t){
 const dt=cl((t-last)/1000||0,0,.09);last=t;now+=dt;acc+=dt;
 while(acc>=1/60){tick(1/60);acc-=1/60}
 render(dt);requestAnimationFrame(loop)
}
function point(e){const r=board.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]}
board.addEventListener('pointermove',e=>{
 if(phase!=='active')return;
 const [x,y]=point(e);
 if(touch?.id===e.pointerId){touch={id:e.pointerId,x,y};return;}
 pointerHover=e.pointerType==='mouse'?nearestBird(x,y):null;
});
board.addEventListener('pointerdown',e=>{
 if(phase!=='active'||(e.pointerType==='mouse'&&e.button!==0))return;
 board.focus();const [x,y]=point(e),p=nearestBird(x,y);
 if(p>0)guess(p);
 else{touch={id:e.pointerId,x,y};board.setPointerCapture(e.pointerId);}
 e.preventDefault();
});
for(const k of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(k,e=>{if(touch?.id===e.pointerId)touch=null});
board.addEventListener('pointerleave',()=>pointerHover=null);
board.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(['arrowup','arrowdown','arrowleft','arrowright',' ','enter','w','a','s','d','e','q'].includes(k))e.preventDefault();
 keys.add(k);
 if(!e.repeat){
  if(k===' '&&phase==='active')dash(birds[0]);
  if(k==='q')mark();
  if(k==='e'&&phase==='active'){
   const ids=birds.slice(1).filter(p=>!known.has(p.i)).map(p=>p.i);
   previewTarget=ids[(ids.indexOf(previewTarget)+1)%ids.length]??-1;pointerHover=null;
  }
  if(k==='enter'){
   if(phase==='ready'||phase==='result')start();
   else if(phase==='active')guess(previewTarget);
  }
 }
});
board.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));board.addEventListener('blur',()=>keys.clear());
function mark(){selfMark=!selfMark;$('mark').textContent='Egen markør: '+(selfMark?'på':'av');$('mark').setAttribute('aria-pressed',String(selfMark));}
$('mark').onclick=mark;$('start').onclick=start;
$('sprint').onclick=()=>{if(phase==='active'){dash(birds[0]);board.focus();}};
$('sound').onclick=()=>{muted=!muted;$('sound').textContent='Lyd: '+(muted?'av':'på');$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)sfx('guess-lock',.23);};
$('music').onclick=()=>{music=!music;$('music').textContent='Musikk: '+(music?'på':'av');$('music').setAttribute('aria-pressed',String(music));if(music)track.play().catch(()=>{});else track.pause();};
Promise.all(Object.entries(files).map(([k,f])=>new Promise((ok,err)=>{const i=new Image();i.onload=()=>{images[k]=i;ok()};i.onerror=()=>err(Error(f));i.src=gameAsset(AS+f);}))).then(()=>{reset();set('ready');status('Trykk Start runden. WASD/piler, mellomrom for sprint, klikk eller E + Enter for å gjette.');requestAnimationFrame(loop);}).catch(e=>status('Kunne ikke laste: '+e.message));

window.arcadeResult=()=>(phase==='result') && ({value:birds[0].score,place:1+rank.filter(p=>p.score>birds[0].score).length});
