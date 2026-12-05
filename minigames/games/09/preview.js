'use strict';
const $=id=>document.getElementById(id),board=$('board'),ctx=board.getContext('2d'),G=window.DessertPlatter;
const c=['pink','mint','gold','violet'],ink=['#ff99b7','#98f1ab','#ffde7b','#c4b3ff'],names=['DU','MINT-MONA','SOL-GELÉ','LILLA LUR'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,cap=(v,a,b)=>Math.min(b,Math.max(a,v)),hyp=Math.hypot;
const X=640,Y=366,SX=1.88,SY=.72;
const files={bg:'arena/mall-empty.png',plate:'arena/silver-platter.png',pedestal:'arena/silver-pedestal.png',cherry:'arena/cherry.png',cream:'arena/cream.png',panel:'ui/panel.png',timer:'ui/icon-timer.png',halo:'ui/cherry-zone.png',tilt:'ui/tilt-arrow.png',dash:'ui/dash-icon.png'};
for(const n of c){
 for(const f of ['idle','slide','squish','fall'])files[n+'-'+f]='sprites/jelly-'+n+'-'+f+'.png';
 files[n+'-shadow']='sprites/shadow-'+n+'.png';files[n+'-trail']='fx/trail-'+n+'.png';
}
for(const n of ['respawn','bump','cherry','danger',...c.map(k=>'splat-'+k)])for(let j=0;j<6;j++)files[n+j]='fx/'+n+'-'+String(j).padStart(2,'0')+'.png';
const art={},aud={},lastSound=new Map(),keys=new Set(),touch=new Map();
const ext=new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
for(const n of ['round-start','jelly-bump','jelly-dash','jelly-wobble','fall-splat','respawn-pop','cherry-point','last-seconds','dessert-win','menu','dessert-wobble-loop']){
 const a=new Audio(gameAsset('assets/audio/'+n+'.'+ext));a.preload='none';aud[n]=a;
}
aud['dessert-wobble-loop'].loop=true;aud['dessert-wobble-loop'].volume=.20;
let s=G.create(),ready=false,t=0,last=0,acc=0,holdDash=false,mute=true,music=false,cueMark=0,fx=[],announce=null,ticks=-1,traces=[],steep=false;
function status(x){$('hint').textContent=x;}
function sound(n,vol=.53){
 if(mute||t-(lastSound.get(n)??-1000)<72)return;
 lastSound.set(n,t);const a=aud[n].cloneNode();a.volume=vol;a.play().catch(()=>{});
}
const held=(...k)=>k.some(x=>keys.has(x)||[...touch.values()].includes(x));
function go(){
 if(!ready||!['ready','final'].includes(s.phase))return;
 s=G.create();G.start(s);cueMark=0;fx=[];announce=null;traces=[];ticks=-1;acc=0;holdDash=false;steep=false;
 board.focus({preventScroll:true});sound('round-start',.59);status('Hold deg nærmest kirsebæret. Pass på hvor de andre geléene får fatet til å tippe.');
}
function control(){
 const x=+held('d','right','arrowright')-+held('a','left','arrowleft');
 const y=+held('s','down','arrowdown')-+held('w','up','arrowup');
 return {x,y,dash:holdDash};
}
function effect(type,x,y,at=t){fx.push({type,x,y,at});}
function events(){
 for(const e of s.events){
  if(e.id<=cueMark)continue;cueMark=e.id;
  if(e.type==='bump'){effect('bump',e.x,e.y);if(e.player===0||e.other===0)sound('jelly-bump',.46);}
  else if(e.type==='dash'){effect('danger',e.x,e.y);if(!e.player)sound('jelly-dash',.52);}
  else if(e.type==='fall'){
   effect('splat-'+c[e.player],e.x,e.y);
   sound('fall-splat',e.player===0?.62:.29);
   if(!e.player){status('Du skled av! Tilbake om ett sekund.');announce={type:'fall',str:'SPLÆSJ!',when:t};}
  }
  else if(e.type==='respawn'){
   effect('respawn',e.x,e.y);if(!e.player){sound('respawn-pop',.59);status('Tilbake på fatet. Finn kirsebæret igjen.');}
  }
  else if(e.type==='cherry'&&!e.player){effect('cherry',0,0);sound('cherry-point',.44);}
  else if(e.type==='final'){
   const you=G.rank(s).find(p=>p.id===0);sound('dessert-win',.65);status('Du endte på plass '+you.place+' med '+you.points+' kirsebærpoeng.');
  }
 }
}
function floorMatrix(){
 const [u,v]=reduced?[0,0]:[s.tx,s.ty];return [1,.19*u,.095*v,1+.195*v,0,0];
}
function world(x,y){
 const [a,b,c,d]=floorMatrix(),u=x*SX,v=y*SY;
 return [X+a*u+c*v,Y+b*u+d*v];
}
function img(n,x,y,w,h){const a=art[n];if(a)ctx.drawImage(a,Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function panel(x,y,w,h){
 const f=art.panel,z=12,a=[0,z,f.width-z,f.width],b=[0,z,f.height-z,f.height],u=[x,x+z,x+w-z,x+w],v=[y,y+z,y+h-z,y+h];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)ctx.drawImage(f,a[i],b[j],a[i+1]-a[i],b[j+1]-b[j],u[i],v[j],u[i+1]-u[i],v[j+1]-v[j]);
}
function txt(str,x,y,n=18,col='#fff0cc',align='left',outline=false){
 ctx.font='900 '+n+'px ui-monospace, monospace';ctx.fillStyle=col;ctx.textAlign=align;ctx.textBaseline='middle';
 if(outline){ctx.lineWidth=5;ctx.strokeStyle='#172339';ctx.strokeText(str,x,y);}
 ctx.fillText(str,x,y);
}
function stand(){
 ctx.save();ctx.fillStyle='#26223236';ctx.beginPath();ctx.ellipse(X-24,609,230,43,-.10,0,Math.PI*2);ctx.fill();ctx.restore();
 img('pedestal',X-173,392,346,245);
 ctx.save();ctx.translate(X,Y);ctx.transform(...floorMatrix());img('plate',-474,-183,948,402);ctx.restore();
}
function drawJelly(p){
 const n=c[p.id],v=hyp(p.vx,p.vy),fall=p.fallAt===null?0:s.t-p.fallAt+.02;
 if(fall>.65)return;
 const xx=p.x+(fall?p.vx*fall*.36:0), yy=p.y+(fall?p.vy*fall*.36:0),[x,y0]=world(xx,yy), y=y0+(fall?135*fall*fall+34*fall:0);
 const pulse=reduced?0:p.wobble*Math.sin(t*.05),size=cap(139+p.y*.11,114,166),sy=size*(1-pulse*.40),sx=size*(1+pulse*.40);
 const pose=fall?'fall':p.wobble>.07?'squish':v>84?'slide':'idle';
 if(!fall){
  img(n+'-shadow',x-size*.35,y-11,size*.70,27);
  if(s.holder===p.id){ctx.strokeStyle=ink[p.id];ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y-2,32,12,0,0,Math.PI*2);ctx.stroke();}
 }
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=fall?cap(1-fall*.7,0,1):p.grace>0?.73:1;
 ctx.scale(p.face<0?-1:1,1);
 if(!reduced)ctx.rotate((fall?.5:cap(p.vx/730,-.17,.17)));
 img(n+'-'+pose,-sx*.5,-sy*.88,sx,sy);ctx.restore();
 if(!fall&&(p.id===0||s.holder===p.id))txt(p.id===0?'▼ DU':names[p.id],x,y-sy*.88-9,14,ink[p.id],'center',true);
}
function render(){
 if(!ready)return;
 ctx.imageSmoothingEnabled=true;img('bg',0,0,1280,720);ctx.imageSmoothingEnabled=false;
 stand();
 for(const e of traces){
  const age=t-e.at;if(age<310){
   const [x,y]=world(e.x,e.y);ctx.globalAlpha=(1-age/310)*.7;img(c[e.id]+'-trail',x-30,y-9,60,18);ctx.globalAlpha=1;
  }
 }
 traces=traces.filter(e=>t-e.at<310);
 if(s.phase==='play'&&!reduced)for(const p of s.players){
  if(p.fallAt!==null||hyp(p.vx,p.vy)<90||t-(p.trailAt??-1000)<64)continue;
  p.trailAt=t;traces.push({x:p.x-p.vx*.105,y:p.y-p.vy*.105,id:p.id,at:t});
 }
 const [cx,cy]=world(0,0);img('halo',cx-66,cy-26,132,62);
 const list=[...s.players,{id:99,x:0,y:0}].sort((a,b)=>world(a.x,a.y)[1]-world(b.x,b.y)[1]);
 for(const p of list){
  if(p.id===99){img('cherry',cx-49,cy-103,98,112);continue;}
  drawJelly(p);
 }
 for(const e of fx){
  const j=Math.floor((t-e.at)/61);
  if(j<6){const [x,y]=world(e.x,e.y);img(e.type+j,x-53,y-62,106,106);}
 }
 fx=fx.filter(e=>t-e.at<367);
 panel(1076,15,186,62);img('timer',1093,31,29,29);txt('00:'+String(Math.ceil(G.rules.duration-s.t)).padStart(2,'0'),1137,46,23);
 const [u,v]=[s.tx,s.ty],d=hyp(u,v);
 panel(1027,86,235,48);ctx.save();ctx.translate(1060,110);ctx.rotate(Math.atan2(v,u));img('tilt',-20,-12,40,24);ctx.restore();
 txt(d<.09?'FATET ER I BALANSE':'FATET TIPPER',1095,110,14,d>.52?'#ffb1bb':'#ffe08c');
 for(const p of s.players){const x=18+p.id*312;panel(x,648,306,55);txt(names[p.id],x+18,675,14,ink[p.id]);txt(String(Math.floor(p.score)),x+288,674,23,'#fff0cc','right');}
 if(s.phase==='ready'){
  panel(427,93,426,52);txt('NÆRMEST KIRSEBÆRET VINNER',640,119,19,'#ffe08a','center');
 }else if(s.phase==='final'){
  panel(423,213,434,225);txt('DESSERTKONGEN',640,244,24,'#ffe085','center');
  G.rank(s).forEach((p,i)=>{txt(p.place+'.',455,281+i*37,19,'#ffd56b');txt(names[p.id],510,281+i*37,17,ink[p.id]);txt(p.points+' p',819,281+i*37,21,'#fff0cc','right');});
 }else if(announce&&t-announce.when<940){
  panel(507,89,267,46);txt(announce.str,640,111,23,'#ffabd0','center');
 }
}
function frame(at){
 const dt=cap(at-last,0,95);last=at;t=at;acc+=dt/1000;
 while(acc+1e-8>=1/60){
  G.tick(s,1/60,[control()],true);
  if(holdDash)holdDash=false;
  acc-=1/60;
 }
 const n=Math.ceil(G.rules.duration-s.t);
 if(s.phase==='play'&&n>0&&n<=3&&n!==ticks){ticks=n;sound('last-seconds',.39);}
 const tip=hyp(s.tx,s.ty);
 if(s.phase==='play'&&tip>.61&&!steep){steep=true;sound('jelly-wobble',.43);}
 if(tip<.45)steep=false;
 events();render();
 board.dataset.phase=s.phase;$('start').disabled=!ready||s.phase==='play';$('start').textContent=s.phase==='final'?'Spill igjen':'Start dessertkaoset';
 $('dash').disabled=s.phase!=='play'||s.players[0].cooldown>.015||s.players[0].fallAt!==null;
 requestAnimationFrame(frame);
}
$('start').onclick=go;$('dash').onclick=()=>{if(s.phase==='play'){holdDash=true;board.focus({preventScroll:true});}};
for(const k of ['left','right','up','down']){
 const b=$(k);b.addEventListener('pointerdown',e=>{if(e.button!==0)return;b.setPointerCapture(e.pointerId);touch.set(e.pointerId,k);b.setAttribute('aria-pressed','true');});
 for(const e of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(e,j=>{touch.delete(j.pointerId);b.setAttribute('aria-pressed','false');});
 b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();keys.add(k);}});
 b.addEventListener('keyup',()=>keys.delete(k));b.addEventListener('blur',()=>keys.delete(k));
}
window.addEventListener('keydown',e=>{
 if(e.target?.closest?.('input,button,select'))return;
 const k=e.key.toLowerCase();
 if(['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){e.preventDefault();keys.add(k);}
 if(e.code==='Space'&&!e.repeat){e.preventDefault();if(s.phase==='play')holdDash=true;else go();}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();touch.clear();holdDash=false;});
$('sound').onclick=()=>{mute=!mute;$('sound').textContent=mute?'Lyd av':'Lyd på';$('sound').setAttribute('aria-pressed',String(!mute));if(!mute)sound('menu',.45);};
$('music').onclick=()=>{music=!music;$('music').textContent=music?'Musikk på':'Musikk av';$('music').setAttribute('aria-pressed',String(music));if(music)aud['dessert-wobble-loop'].play().catch(()=>{});else aud['dessert-wobble-loop'].pause();};
Promise.all(Object.entries(files).map(([k,n])=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{art[k]=i;ok()};i.onerror=()=>no(Error(n));i.src=gameAsset('assets/'+n);}))).then(()=>{
 ready=true;status('Start runden. Flytt geléen med piler/WASD, og dytt med mellomrom.');requestAnimationFrame(frame);
}).catch(e=>status('Kunne ikke laste '+e.message));

window.arcadeResult=()=>(s.phase==='final') && (rp=>({value:rp.points,place:rp.place}))(G.rank(s).find(p=>p.id===0));
