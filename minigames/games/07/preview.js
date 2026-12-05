'use strict';
const $=v=>document.getElementById(v),board=$('board'),ctx=board.getContext('2d'),G=window.LapskausChain;
const P=[{x:23,y:229,w:605,h:412,skin:'teal',name:'DU'},{x:652,y:229,w:605,h:412,skin:'pink',name:'BOT BØRRE'}],X=1.11,Y=1.055;
const sprites={},audio={},lastSound=new Map();
const files={bg:'arena/mall-empty.png',tile:'arena/board-tile.png',stand:'sprites/shelf-upright.png',fall:'sprites/shelf-fallen.png',can:'sprites/can-upright.png',lying:'sprites/can-side.png',teal:'sprites/player-teal.png',pink:'sprites/player-pink.png',gold:'sprites/player-gold.png',violet:'sprites/player-violet.png',shadow:'sprites/soft-shadow.png',panel:'ui/panel.png',timer:'ui/icon-timer.png',arrow:'ui/arrow-direction.png',warning:'ui/arrow-danger.png'};
for(const n of ['teal','pink','ready']){files['frame-'+n]='ui/arena-frame-'+n+'.png';files['score-'+n]='ui/score-badge-'+n+'.png';}
for(const n of ['impact','metal','chain','dust'])for(let i=0;i<6;i++)files[n+i]='fx/'+n+'-'+String(i).padStart(2,'0')+'.png';
const ext=new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
for(const n of ['select','rotate','timer','push','rack-hit','can-clatter','chain-pop','score','menu','tinned-chaos-loop']){const a=new Audio(gameAsset('assets/audio/'+n+'.'+ext));a.preload='none';audio[n]=a;}
audio['tinned-chaos-loop'].loop=true;audio['tinned-chaos-loop'].volume=.20;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
let plan=G.plan(),opponent=G.plan(),result=[],point=[],mark=[],round=0,phase='ready',now=0,startAt=0,due=0,tock=-1,ready=false,muted=true,music=false,burst=[],banner=null;
function cue(n,v=.50){
 if(muted||now-(lastSound.get(n)??-1000)<75)return;lastSound.set(n,now);
 const a=audio[n].cloneNode();a.volume=v;a.play().catch(()=>{});
}
function status(x){$('hint').textContent=x;}
function start(){
 if(!ready||!['ready','final'].includes(phase))return;
 round++;plan=G.plan();opponent=G.plan();result=[];point=[0,0];mark=[0,0];burst=[];banner=null;tock=-1;
 phase='plan';due=now+G.rules.planMs;$('shelf').value='0';board.focus({preventScroll:true});cue('menu',.48);
 status('Du har åtte sekunder. Velg hvor du vil dytte, og vri opptil to hyller.');
}
function select(i){
 if(phase!=='plan'||!G.select(plan,i))return;
 $('shelf').value=String(i);cue('select',.40);status('Hylle '+(i+1)+' valgt. Vri for å endre fallretning, eller dytt.');
}
function spin(n){
 if(phase!=='plan')return;
 if(!G.rotate(plan,n)){status('Du har brukt begge hyllevalgene. Du kan fortsatt vri de samme hyllene.');return;}
 cue('rotate',.46);status(plan.touched.size+' av 2 hyller vridd. Hylle '+(plan.selected+1)+' peker '+plan.racks[plan.selected].angle+'°.');
}
function push(){
 if(phase!=='plan')return;
 result=[G.simulate(plan),G.bot((window.arcadeSeed??9635)+(round-1)*1239)];startAt=now;phase='run';point=[0,0];mark=[0,0];
 opponent.racks=result[1].racks;cue('push',.59);status('Hyllene faller. Flest veltede bokser vinner.');
}
function process(){
 if(phase!=='run')return;
 const t=(now-startAt)/1000;
 for(let i=0;i<2;i++){
  const e=result[i].events;
  while(mark[i]<e.length&&e[mark[i]].at<=t){
   const f=e[mark[i]++];
   point[i]+=f.count;burst.push({x:f.x,y:f.y,i,age:t-f.at,start:now,kind:mark[i]>=5?'chain':'impact'});
   cue('rack-hit',.53);cue('can-clatter',.46);
   if(mark[i]===5)cue('chain-pop',.53);
  }
 }
 if(result.every(q=>t>=q.duration)){
  phase='final';const [a,b]=point;
  banner=a===b?'UAVGJORT!':a>b?'DU VANT BOKSRASET!':'BØRRE VANT!';
  cue('score',.60);status('Ferdig. Du veltet '+a+' bokser. Børre veltet '+b+'.');
 }
}
function draw(k,x,y,w,h){const i=sprites[k];if(i)ctx.drawImage(i,Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function plate(k,x,y,w,h,z=13){
 const p=sprites[k],a=[0,z,p.width-z,p.width],b=[0,z,p.height-z,p.height],u=[x,x+z,x+w-z,x+w],v=[y,y+z,y+h-z,y+h];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)ctx.drawImage(p,a[i],b[j],a[i+1]-a[i],b[j+1]-b[j],u[i],v[j],u[i+1]-u[i],v[j+1]-v[j]);
}
function txt(s,x,y,sz=18,c='#fff0cc',align='left',outline=false){
 ctx.fillStyle=c;ctx.font='900 '+sz+'px ui-monospace, monospace';ctx.textAlign=align;ctx.textBaseline='middle';
 if(outline){ctx.strokeStyle='#18243c';ctx.lineWidth=5;ctx.strokeText(s,x,y);}
 ctx.fillText(s,x,y);
}
function turn(n,x,y,w,h,a){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);draw(n,-w*.5,-h*.5,w,h);ctx.restore();
}
function rack(r,e,t,i){
 let θ=(r.angle-90)*Math.PI/180;
 const age=e?(t-e.at):-1,tip=age>=0;
 const moved=tip?Math.min(1,age/.34):0, u=Math.cos(r.angle*Math.PI/180),v=Math.sin(r.angle*Math.PI/180);
 if(tip)θ+=moved*.105;
 const x=r.x+u*moved*22,y=r.y+v*moved*22;
 draw('shadow',x-r.span*.38,y-4,r.span*.76,21);
 turn(tip&&moved>.53?'fall':'stand',x,y,r.span+7,tip?41:35,θ);
 if(!tip||age<=.035){
  for(let k=0;k<r.count;k++){
   const d=((k+.5)/r.count-.5)*r.span*.90;
   turn('can',r.x+Math.cos(θ)*d,r.y+Math.sin(θ)*d-11,22,28,θ*.28);
  }
 }else{
  for(let k=0;k<r.count;k++){
   const a=G.canMotion(r,k,age);
   turn(a.side?'lying':'can',a.x,a.y,23,22,reduced?0:a.spin);
  }
 }
 if(i===0&&phase==='plan'){
  const on=r.id===plan.selected;
  if(on){ctx.strokeStyle='#fff37f';ctx.lineWidth=2.5;ctx.setLineDash([5,4]);ctx.beginPath();ctx.ellipse(r.x,r.y,r.span*.53,24,θ,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
  txt(String(r.id+1),r.x,r.y+25,on?19:15,on?'#fff4a1':'#d6eafa','center',true);
 }
}
function arena(k){
 const B=P[k],t=phase==='run'||phase==='final'?(now-startAt)/1000:0,T=result[k],S=T?.racks??(k?opponent.racks:plan.racks);
 ctx.save();ctx.beginPath();ctx.roundRect(B.x+10,B.y+10,B.w-20,B.h-20,12);ctx.clip();
 ctx.fillStyle='#f2d1ad';ctx.fillRect(B.x,B.y,B.w,B.h);
 ctx.globalAlpha=.8;for(let x=0;x<B.w;x+=128)for(let y=0;y<B.h;y+=128)draw('tile',B.x+x,B.y+y,128,128);ctx.globalAlpha=1;
 ctx.translate(B.x+4,B.y+2);ctx.scale(X,Y);
 for(const r of [...S].sort((a,b)=>a.y-b.y)){
  const e=T?.events.find(e=>e.id===r.id&&e.at<=t);
  rack(r,e,t,k);
 }
 if(k===0&&phase==='plan'){
  const s=plan.racks.find(x=>x.id===plan.selected),a=s.angle*Math.PI/180;
  const q=G.contacts(s,plan.racks).slice(0,G.rules.maxBranch);
  for(const c of q){
   const r=plan.racks[c.id],x=r.x,y=r.y;ctx.strokeStyle='#3a786abf';ctx.lineWidth=3;ctx.setLineDash([6,7]);ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);
  }
  turn(q.length?'arrow':'warning',s.x+Math.cos(a)*49,s.y+Math.sin(a)*49,82,26,a);
 }
 for(const e of burst.filter(x=>x.i===k)){
  const f=Math.floor((now-e.start)/62);if(f<6)draw(e.kind+f,e.x-42,e.y-53,84,84);
 }
 ctx.restore();
 plate('frame-'+B.skin,B.x,B.y,B.w,B.h,25);
 draw('score-'+B.skin,B.x+B.w*.5-99,B.y-48,198,57);txt(B.name,B.x+B.w*.5-75,B.y-20,16);txt(String(point[k]??0),B.x+B.w*.5+76,B.y-19,29,'#fff2bf','right');
}
function paint(){
 if(!ready)return;
 ctx.imageSmoothingEnabled=true;draw('bg',0,0,1280,720);ctx.imageSmoothingEnabled=false;
 arena(0);arena(1);
 draw('teal',33,175,135,130);ctx.save();ctx.translate(1226,0);ctx.scale(-1,1);draw('pink',-26,175,137,130);ctx.restore();
 draw('gold',169,592,149,138);draw('violet',978,596,137,132);
 plate('panel',1067,15,194,61);draw('timer',1087,31,29,29);
 txt('00:'+String(phase==='plan'?Math.max(0,Math.ceil((due-now)/1000)):0).padStart(2,'0'),1133,45,23);
 plate('panel',485,650,310,55);
 if(phase==='plan')txt('VRIDD '+plan.touched.size+'/2  ·  DYTT!',640,678,18,'#ffe189','center');
 else txt(phase==='run'?'BOKSENE RASER':phase==='final'?'FLERE BOKSER VINNER':'KLAR FOR ET BOKSRAS?',640,678,17,'#b9f2e1','center');
 if(phase==='ready'||phase==='final'){
  plate('panel',398,89,484,61);
  txt(phase==='ready'?'VELG HYLLA SOM DYTTER FØRST':banner,640,120,20,'#ffe68c','center');
 }
 burst=burst.filter(b=>now-b.start<375);
}
function frame(t){
 now=t;
 if(phase==='plan'&&t>=due)push();
 else if(phase==='plan'){
  const sec=Math.ceil((due-t)/1000);if(sec>0&&sec<4&&sec!==tock){tock=sec;cue('timer',.41);}
 }
 process();paint();
 board.dataset.phase=phase;
 $('start').disabled=!ready||!['ready','final'].includes(phase);$('start').textContent=phase==='final'?'Spill igjen':'Start åtte sekunder';
 for(const b of ['shelf','ccw','cw','push'])$(b).disabled=phase!=='plan';
 requestAnimationFrame(frame);
}
$('start').onclick=start;$('push').onclick=push;$('shelf').onchange=()=>select(Number($('shelf').value));$('ccw').onclick=()=>spin(-1);$('cw').onclick=()=>spin(1);
board.addEventListener('pointerdown',e=>{
 if(phase!=='plan')return;
 const u=board.getBoundingClientRect(),x=((e.clientX-u.left)*1280/u.width-P[0].x-4)/X,y=((e.clientY-u.top)*720/u.height-P[0].y-2)/Y;
 if(x<0||x>540||y<0||y>380)return;
 let d=Infinity,hit=null;
 for(const r of plan.racks){const dist=Math.hypot((x-r.x)*.56,y-r.y);if(dist<d){d=dist;hit=r;}}
 if(hit&&d<69)select(hit.id);
});
window.addEventListener('keydown',e=>{
 if(e.repeat||e.target?.closest?.('input,select,button'))return;
 if(/^[1-9]$/.test(e.key)&&phase==='plan'){e.preventDefault();select(Number(e.key)-1);}
 if(e.key.toLowerCase()==='q'){e.preventDefault();spin(-1);}
 if(e.key.toLowerCase()==='e'){e.preventDefault();spin(1);}
 if(e.code==='Space'){e.preventDefault();if(phase==='plan')push();else start();}
});
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Lyd av':'Lyd på';$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)cue('menu',.46);};
$('music').onclick=()=>{music=!music;$('music').textContent=music?'Musikk på':'Musikk av';$('music').setAttribute('aria-pressed',String(music));if(music)audio['tinned-chaos-loop'].play().catch(()=>{});else audio['tinned-chaos-loop'].pause();};
Promise.all(Object.entries(files).map(([k,f])=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{sprites[k]=i;ok();};i.onerror=()=>no(Error(f));i.src=gameAsset('assets/'+f);}))).then(()=>{ready=true;status('Start runden. Velg hylle med 1–9 eller trykk på venstre bane.');requestAnimationFrame(frame);}).catch(e=>status('Kunne ikke laste '+e.message));

window.arcadeResult=()=>(phase==='final') && ({value:point[0],place:point[0]<point[1]?2:1});
