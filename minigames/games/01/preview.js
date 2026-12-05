'use strict';
const canvas=document.querySelector('#board'), ctx=canvas.getContext('2d'), $=id=>document.getElementById(id);
const assets='assets/', W=1280,H=720, ox=640,oy=470,depth=.532;
const side=144, ax=108/224,ay=201/224;
const cl=(x,l,h)=>Math.max(l,Math.min(h,x)), len=Math.hypot, T=Math.PI*2;
const pos=(x,y)=>[ox+x,oy+y*depth], colors=['teal','pink','gold','violet'];
const palette=['#16b9ad','#ed497e','#ffc134','#817af5'], names=['DU','P2','P3','P4'];
const art={}, sound={}, plays=new Map(), box=canvas;
let players=[],fx=[],plant=false,phase='load',clock=0,angle=0,power=.54,down=false,lastT=0,time=0,roundLast=0,shown=0,champion=0,muted=true,music=false,init=false,currentPointer=null;
function preload(k,path){return new Promise((res,rej)=>{const a=new Image();a.onload=()=>{art[k]=a;res()};a.onerror=()=>rej(new Error(path));a.src=gameAsset(assets+path)})}
const ap=[
 ['bg','arena/mall-furniture-background.png'],['target','arena/target-floor.png'],['shadow','sprites/chair-shadow.png'],
 ['upright','sprites/plant-upright.png'],['fallen','sprites/plant-fallen.png'],['panel','ui/panel.png'],['icon','ui/icon-timer.png'],
 ['empty','ui/power-empty.png'],['full','ui/power-fill.png'],['digits','ui/countdown.png']
];
for(const n of colors){
 for(const pose of ['idle','aim','glide-0','glide-1','bump','win-0','win-1']) ap.push([n+pose,'sprites/rider-'+n+'-'+pose+'.png']);
 for(const e of ['aim','trail']) ap.push([e+n,'fx/'+e+'-'+n+'.png']);
 ap.push(['pip'+n,'ui/player-pip-'+n+'.png']);
}
for(let i=0;i<6;i++){ap.push(['dust'+i,'fx/wheel-dust-0'+i+'.png']);if(i<5) ap.push(['hit'+i,'fx/impact-star-0'+i+'.png']);}
const probe=new Audio(), ext=probe.canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
function audio(name,vol){
 const a=new Audio(gameAsset(assets+'audio/'+name+'.'+ext));a.preload='auto';a.volume=vol;return a;
}
for(const k of ['ui-click','aim-lock','countdown','go','launch','chair-hit-soft','chair-hit-hard','plant-crash','rail-tap','wheel-skid','bullseye','round-won']) sound[k]=audio(k,.55);
sound.track=audio('mall-loop',.22);sound.track.loop=true;
function play(n,volume=.56){
 if(muted||!sound[n]||time-(plays.get(n)||-1)<.07)return;
 plays.set(n,time);const a=sound[n].cloneNode();a.volume=volume;a.play().catch(()=>{});
}
function status(t){$('hint').textContent=t}
function setPhase(p){
 phase=p;canvas.dataset.phase=p;
 $('start').disabled=(p!=='aim'&&p!=='result');
 $('start').textContent=p==='result'?'Nytt kast':'Lås kast';
}
function reset(){
 init=true; down=false;currentPointer=null;fx=[];plant=false;clock=0;power=.54;champion=0;
 const start=Math.PI*.79;
 players=colors.map((color,i)=>{const q=start+i*T/4; return {x:Math.cos(q)*265,y:Math.sin(q)*265,vx:0,vy:0,dir:Math.cos(q)>0?-1:1,i,color,trace:[],bump:0};});
 angle=Math.atan2(-players[0].y,-players[0].x);
 setPhase('aim');status('Dra bakover på banen og slipp for å låse. Eller bruk piltastene og Enter.');
}
function lock(){
 if(phase==='result'){if(!window.arcadeLocked)reset();return}
 if(phase!=='aim')return;
 clock=3.03;shown=4;play('aim-lock');
 setPhase('countdown');status('Låst. Stolene slippes samtidig.');
}
function launch(){
 const dev=[0,.11,-.085,.18], strengths=[power,.57,.54,.64];for(const p of players){
  const q=p.i===0?angle:Math.atan2(-p.y,-p.x)+dev[p.i];
  const v=100+strengths[p.i]*420;p.vx=Math.cos(q)*v;p.vy=Math.sin(q)*v;p.dir=p.vx>0?1:-1;
  fx.push({x:p.x,y:p.y,age:0,key:'dust'});
 }
 clock=0;roundLast=0;setPhase('roll');play('go',.65);play('launch',.42);status('Nærmest midten når stolene stopper, vinner.');
}
function hit(x,y,m,k='hit'){fx.push({x,y,age:0,key:k});if(k==='hit')play(m>180?'chair-hit-hard':'chair-hit-soft',cl(m/450,.18,.73))}
function tick(dt){
 if(phase==='countdown'){
  clock-=dt;if(clock<=0)launch();
  else{const n=cl(Math.ceil(clock),1,3);if(n!==shown){shown=n;play('countdown',.45)}}
 }
 if(phase!=='roll')return;
 clock+=dt;roundLast+=dt;
 for(const p of players){
  let s=len(p.vx,p.vy);
  if(s>7){const f=Math.max(0,1-162*dt/s);p.vx*=f;p.vy*=f;}else{p.vx=0;p.vy=0;if(s>0&&clock>.8)play('wheel-skid',.2);}
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.bump=Math.max(0,p.bump-dt);
  if(s>7&&Math.abs(p.vx)>9)p.dir=p.vx>0?1:-1;
  for(const [k,v,lo,hi] of [['x','vx',-493,493],['y','vy',-259,368]]){
   if(p[k]<lo||p[k]>hi){p[k]=cl(p[k],lo,hi);p[v]*=-.48;play('rail-tap',.24);}
  }
  if(!plant&&len(p.x-265,p.y+228)<56&&s>60){
   plant=true;p.vx*=.65;p.vy*=.65;p.bump=.11;fx.push({x:265,y:-228,age:0,key:'dust'});play('plant-crash',.62);
  }
  if(roundLast>.034&&s>45){p.trace.push({x:p.x,y:p.y,t:clock});if(p.trace.length>32)p.trace.shift();}
 }
 if(roundLast>.034) roundLast=0;
 for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
  const a=players[i],b=players[j],dx=b.x-a.x,dy=b.y-a.y;let d=len(dx,dy);
  if(d>=54)continue;
  const nx=d<.01?1:dx/d,ny=d<.01?0:dy/d,n=(54-d)*.50;a.x-=nx*n;a.y-=ny*n;b.x+=nx*n;b.y+=ny*n;
  const dot=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
  if(dot<0){
   const imp=-(1+.70)*dot*.5;a.vx-=imp*nx;a.vy-=imp*ny;b.vx+=imp*nx;b.vy+=imp*ny;
   if(-dot>32){a.bump=b.bump=.12;hit((a.x+b.x)/2,(a.y+b.y)/2,-dot);}
  }
 }
 if(clock>=8||players.every(p=>len(p.vx,p.vy)<7)){
  const rank=[...players].sort((a,b)=>len(a.x,a.y)-len(b.x,b.y));champion=rank[0].i;setPhase('result');
  const tie=len(rank[1].x,rank[1].y)-len(rank[0].x,rank[0].y)<.5;
  if(len(rank[0].x,rank[0].y)<77)play('bullseye',.72);else play('round-won',.66);
  status(tie?'Delt førsteplass i kastet.':(champion===0?'Du vant kastet!':names[champion]+' vant kastet.'));
 }
}
function img(k,x,y,w,h){if(art[k])ctx.drawImage(art[k],x,y,w,h)}
function scale9(k,x,y,w,h,p=12){
 const a=art[k], aX=[0,p,a.width-p,a.width], aY=[0,p,a.height-p,a.height], bX=[x,x+p,x+w-p,x+w],bY=[y,y+p,y+h-p,y+h];
 for(let j=0;j<3;j++)for(let i=0;i<3;i++)ctx.drawImage(a,aX[i],aY[j],aX[i+1]-aX[i],aY[j+1]-aY[j],bX[i],bY[j],bX[i+1]-bX[i],bY[j+1]-bY[j]);
}
function txt(t,x,y,s=16,color='#fff0cc',align='left'){
 ctx.font='900 '+s+'px ui-monospace, monospace';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y);
}
function draw(dt){
 if(!init){ctx.fillStyle='#17223e';ctx.fillRect(0,0,W,H);return}
 ctx.imageSmoothingEnabled=true;img('bg',0,0,W,H);
 ctx.imageSmoothingEnabled=false;img('target',ox-350,oy-350*depth,700,700*depth);
 for(const p of players){
   if(p.trace.length>1)for(let i=1;i<p.trace.length;i++){
    const a=p.trace[i-1],b=p.trace[i], [x,y]=pos(a.x,a.y),[ex,ey]=pos(b.x,b.y),f=cl(1-(clock-b.t)/.56,0,1);if(f<=0)continue;
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(ey-y,ex-x));ctx.globalAlpha=f*.85;img('trail'+p.color,0,-5,len(ex-x,ey-y)+4,10);ctx.restore();
   }
 }
 const self=players[0];
 if(phase==='aim'||phase==='countdown'){
  const [x,y]=pos(self.x,self.y), a=Math.atan2(Math.sin(angle)*depth,Math.cos(angle));
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);img('aimteal',15,-11,Math.round(70+power*75),22);ctx.restore();
 }
 for(const p of players){const [x,y]=pos(p.x,p.y);img('shadow',x-45,y-20,90,37)}
 const order=[...players,{x:265,y:-228,i:4}].sort((a,b)=>a.y-b.y);
 for(const p of order){
  const [x,y]=pos(p.x,p.y);
  if(p.i===4){const w=118,h=128;img(plant?'fallen':'upright',x-w*(plant?.58:.5),y-h*.94,w,h);continue;}
  const moving=len(p.vx,p.vy)>10;
  let frame=phase==='result'&&p.i===champion?'win-'+(Math.floor(time*7)%2):p.bump>0?'bump':phase==='roll'&&moving?'glide-'+(Math.floor(time*12)%2):(p.i===0&&(down||phase==='countdown')?'aim':'idle');
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(p.dir,1);img(p.color+frame,-side*ax,-side*ay,side,side);ctx.restore();
  if(phase!=='roll'||p.i===0){
   ctx.lineWidth=4;ctx.strokeStyle='#111a30';ctx.font='900 16px ui-monospace,monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(names[p.i],x,y+16);txt(names[p.i],x,y+16,16,palette[p.i],'center');
  }
 }
 for(const f of fx){const [x,y]=pos(f.x,f.y);img(f.key+Math.floor(f.age*(f.key==='hit'?24:15)),x-46,y-(f.key==='hit'?62:43),92,92);f.age+=dt}
 fx=fx.filter(f=>f.age<(f.key==='hit'?5/24:6/15));
 scale9('panel',1082,14,182,63);img('icon',1098,31,28,28);
 txt(phase==='roll'?('00:0'+cl(Math.ceil(8-clock),0,8)):'00:08',1141,46,23);
 const bottom=phase==='result'?('VINNER: '+names[champion]):phase==='roll'?'STOLENE RULLER':phase==='countdown'?'ALLE STOLER KLARE':'DRA BAKOVER FOR Å SIKTE';
 scale9('panel',16,643,402,61);txt(bottom,34,666,18);
 if(phase==='aim'||phase==='countdown'){img('empty',32,678,123,20);ctx.save();ctx.beginPath();ctx.rect(32,678,123*power,20);ctx.clip();img('full',32,678,123,20);ctx.restore();txt(Math.round(power*100)+'%',169,687,13,'#ffce59')}
 else txt(phase==='result'?'ENTER · Nytt kast':'Nærmest sentrum vinner',34,688,13,'#aebbd1');
 scale9('panel',1038,650,226,54);for(let i=0;i<4;i++){img('pip'+colors[i],1050+i*54,661,24,24);txt(i===0?'1':String(i+1),1077+i*54,674,13,palette[i]);}
 if(phase==='countdown'||(phase==='roll'&&clock<.38)){
  const n=phase==='countdown'?3-cl(Math.ceil(clock),1,3):3;scale9('panel',596,218,88,98);ctx.drawImage(art.digits,n*64,0,64,72,606,226,68,77);
 }
}
let backlog=0;
function loop(ts){
 const dt=(Math.min(.08,(ts-lastT)/1000)||0);lastT=ts;time+=dt;backlog+=dt;
 while(backlog>1/60){tick(1/60);backlog-=1/60;}
 draw(dt);requestAnimationFrame(loop);
}
function aim(e){
 const rect=canvas.getBoundingClientRect(), bx=(e.clientX-rect.left)*W/rect.width,by=(e.clientY-rect.top)*H/rect.height;
 const a=players[0], dx=a.x-(bx-ox),dy=a.y-(by-oy)/depth;
 if(len(dx,dy)<9)return;angle=Math.atan2(dy,dx);power=cl(len(dx,dy)/240,.10,1);if(Math.abs(dx)>4)a.dir=dx>0?1:-1;
}
box.addEventListener('pointerdown',e=>{
 if(phase!=='aim'||down||(e.pointerType==='mouse'&&e.button!==0))return;
 e.preventDefault();box.focus();box.setPointerCapture(e.pointerId);currentPointer=e.pointerId;down=true;aim(e);
});
box.addEventListener('pointermove',e=>{if(down&&phase==='aim'&&e.pointerId===currentPointer)aim(e)});
box.addEventListener('pointerup',e=>{if(down&&e.pointerId===currentPointer){down=false;currentPointer=null;if(phase==='aim')lock()}});
box.addEventListener('pointercancel',()=>{down=false;currentPointer=null});
box.addEventListener('keydown',e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();lock();return}
 if(phase!=='aim'||!e.key.startsWith('Arrow'))return;e.preventDefault();
 if(e.key==='ArrowLeft')angle-=.10;if(e.key==='ArrowRight')angle+=.10;
 if(e.key==='ArrowUp')power=cl(power+.04,.1,1);if(e.key==='ArrowDown')power=cl(power-.04,.1,1);
 players[0].dir=Math.cos(angle)>=0?1:-1;
});
$('start').onclick=lock;$('reset').onclick=()=>{if(init){play('ui-click');reset()}};
$('sound').onclick=()=>{muted=!muted;$('sound').textContent='Lyd: '+(muted?'av':'på');$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)play('ui-click');};
$('music').onclick=()=>{music=!music;$('music').textContent='Musikk: '+(music?'på':'av');$('music').setAttribute('aria-pressed',String(music));if(music)sound.track.play().catch(()=>{});else sound.track.pause();};
Promise.all(ap.map(e=>preload(...e))).then(()=>{reset();requestAnimationFrame(loop)}).catch(e=>{status('Kunne ikke laste en ressurs: '+e.message)});

window.arcadeResult=()=>(phase==='result') && ({value:Math.round(Math.hypot(players[0].x,players[0].y)),place:1+players.slice(1).filter(p=>Math.hypot(p.x,p.y)<Math.hypot(players[0].x,players[0].y)-.5).length});
