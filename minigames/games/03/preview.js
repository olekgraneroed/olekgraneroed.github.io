'use strict';
const $=id=>document.getElementById(id),board=$('board'),ctx=board.getContext('2d'),R=window.PantRound,L=window.PantLayout;
const cap=(x,l,h)=>Math.min(h,Math.max(l,x)),colors=['gold','pink','teal','violet'],ink=['#ffd966','#fa77a1','#83f3e2','#b8a8ff'],names=['DU','RAPPE RITA','PANT-PER','PÅL'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const files={bg:'arena/mall-empty.png',machine:'arena/machine-shell.png',dial:'ui/stress-dial-face.png',needle:'ui/stress-needle.png',cap:'ui/stress-cap.png',crate:'sprites/crate.png',receipt:'sprites/receipt.png',bottle:'sprites/bottle.png',can:'sprites/can.png',shadow:'sprites/shadow.png',panel:'ui/panel.png',timer:'ui/icon-timer.png',cash:'ui/cashout-idle.png',cashOff:'ui/cashout-disabled.png',cashOn:'ui/cashout-locked.png'};
for(const n of ['green','amber','red','off'])files[n]='ui/status-'+n+'.png';
for(const n of colors)for(const p of ['idle','feed','win'])files[n+p]='sprites/player-'+n+'-'+p+'.png';
for(const n of ['spark','alarm','paper-burst','feed-pop','smoke'])for(let i=0;i<6;i++)files[n+i]='fx/'+n+'-'+String(i).padStart(2,'0')+'.png';
const images={},sounds={};const ext=new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
for(const n of ['bottle-feed','coin-credit','print-cashout','stress-warning','overload','timer-tick','attempt-ready','attempt-result','game-win','button','alarm-loop','pant-pulse-loop']){const a=new Audio(gameAsset('assets/audio/'+n+'.'+ext));a.preload='none';sounds[n]=a;}
const music=sounds['pant-pulse-loop'];music.loop=true;music.volume=.21;
let s=R.game(4,window.arcadeRandom()),loaded=false,muted=true,musicOn=false,held=false,lastEvent=0,now=0,last=0,tickNum=-1,tallyKey='',shownStress=0,feedMotion=[0,0,0,0],effects=[],receipt=null,toast=null,shake=0,lastPrint=-1000,soundAt=new Map();
function tone(n,v=.50){
 if(muted||now-(soundAt.get(n)??-1000)<80)return;
 soundAt.set(n,now);const a=sounds[n].cloneNode();a.volume=v;a.play().catch(()=>{});
}
function status(t){$('hint').textContent=t}
function pop(n,x,y,start=now){effects.push({n,x,y,start});}
function begin(){
 if(!loaded||!['ready','final'].includes(s.phase))return;
 s=R.game(4,window.arcadeRandom());lastEvent=0;tickNum=-1;tallyKey='';feedMotion=[0,0,0,0];effects=[];receipt=null;toast=null;shake=0;shownStress=0;held=false;
 R.begin(s,now);board.focus({preventScroll:true});status('Pant flasker og ta lappen før automaten ryker.');
}
function print(){if(!loaded)return;const p=s.players[0];if(s.phase==='active'&&!p.pending&&p.state==='open'){status('Pant minst én flaske før du tar lappen.');return;}R.print(s,0,now);}
function stateSync(){
 board.dataset.phase=s.phase;
 $('start').disabled=!loaded||!['ready','final'].includes(s.phase);
 $('start').textContent=s.phase==='final'?'Spill igjen':'Start tre forsøk';
 const p=s.players[0],can=s.phase==='active'&&p.state==='open';
 $('feed').disabled=!can;$('cash').disabled=!can||p.pending===0;
 const key=s.players.map(p=>p.bank+':'+p.state).join('/');
 if(key!==tallyKey){
  tallyKey=key;const t=$('tally');t.replaceChildren();
  for(const p of s.players){
   const li=document.createElement('li'),dot=document.createElement('span'),b=document.createElement('b'),small=document.createElement('small');dot.className='dot';dot.style.setProperty('--color',ink[p.slot]);b.textContent=names[p.slot];small.textContent=p.bank+' kr sikret';li.append(dot,b,small);t.append(li);
  }
 }
}
function consume(){
 for(const e of s.events){
  if(e.id<=lastEvent)continue;lastEvent=e.id;
  if(e.t==='feed'){
   feedMotion[e.slot]=now+360;
   const [x,y]=L.ports[e.slot%L.ports.length];pop('feed-pop',x,y);
   if(!e.slot){tone('bottle-feed',.36);tone('coin-credit',.26);}
  }else if(e.t==='start'){
   tickNum=-1;receipt=null;toast=null;effects=[];feedMotion=[0,0,0,0];tone('attempt-ready',.46);
   status('Forsøk '+s.round+' av 3. Pant og ta lappen før stresset når 100 %.');
  }else if(e.t==='print'){
   lastPrint=now;receipt={slot:e.slot,amount:e.amount,at:now};toast={s:names[e.slot]+' tok lappen!',at:now};pop('paper-burst',L.printer[0],L.printer[1]+13);
   tone('print-cashout',.76);status(names[e.slot]+' tok lappen og sikret '+e.amount+' kr. Stresset gikk opp.');
  }else if(e.t==='warning'){
   tone('stress-warning',.51);pop('alarm',L.beacon[0],L.beacon[1]-20);
  }else if(e.t==='overload'){
   const delay=now-lastPrint<100?115:0;
   if(delay)setTimeout(()=>tone('overload',.66),delay);else tone('overload',.66);
   pop('smoke',L.beacon[0],L.beacon[1]-20,now+delay);pop('spark',L.printer[0],L.printer[1],now+delay);
   shake=reduce?0:1;toast={s:'AUTOMATEN RØK!',at:now};status('Automaten røk! Bare utbetalt pant er sikret.');
  }else if(e.t==='stop'){
   tone('attempt-result',.47);
   toast={s:e.reason==='all'?'ALLE TOK LAPPEN':'TIDEN UTE',at:now};
   status(e.reason==='all'?'Alle kom seg unna med lappen.':'Tiden er ute. Usikret pant går tapt.');
  }else if(e.t==='final'){
   tone('game-win',.61);
   const r=R.ranking(s),you=r.find(p=>p.slot===0);
   status('Tre forsøk ferdig. Du sikret '+you.bank+' kr. Plass '+you.place+'.');
  }
 }
}
function im(n,x,y,w,h){if(images[n])ctx.drawImage(images[n],Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function drawTilted(n,x,y,w,h,a){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);im(n,-w*.5,-h*.5,w,h);ctx.restore();
}
function box(x,y,w,h){
 const p=images.panel,Z=12,srcX=[0,Z,p.width-Z,p.width],srcY=[0,Z,p.height-Z,p.height],destX=[x,x+Z,x+w-Z,x+w],destY=[y,y+Z,y+h-Z,y+h];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)ctx.drawImage(p,srcX[i],srcY[j],srcX[i+1]-srcX[i],srcY[j+1]-srcY[j],destX[i],destY[j],destX[i+1]-destX[i],destY[j+1]-destY[j]);
}
function text(t,x,y,w=18,c='#fff0cc',align='left',outline=false){
 ctx.fillStyle=c;ctx.font='900 '+w+'px ui-monospace,monospace';ctx.textAlign=align;ctx.textBaseline='middle';
 if(outline){ctx.lineWidth=5;ctx.strokeStyle='#192038';ctx.strokeText(t,x,y);}
 ctx.fillText(t,x,y);
}
function gauge(dt){
 const [x,y,w,h]=L.dial,ss=w/512,cx=x+256*ss,cy=y+239*ss;
 shownStress+=(s.stress-shownStress)*cap(dt*.016,0,1);
 im('dial',x,y,w,h);
 const a=Math.PI+Math.PI*cap(shownStress,0,100)/100;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(a);im('needle',-20*ss,-27*ss,234*ss,54*ss);ctx.restore();
 im('cap',cx-31.5*ss,cy-31.5*ss,63*ss,63*ss);
}
function rider(p){
 const [x,y,sz,flip]=L.players[p.slot];im('shadow',x-49,y-17,98,35);
 const k=colors[p.slot],pose=now<feedMotion[p.slot]?'feed':p.state==='banked'?'win':'idle';
 ctx.save();ctx.translate(x,y);ctx.scale(flip?-1:1,1);im(k+pose,-sz/2,-sz*201/224,sz,sz);ctx.restore();
 if(p.state==='banked')im('paper-burst0',x-24,y-139,49,49);
}
function stage(dt){
 if(!loaded)return;
 shake=Math.max(0,shake-dt*.005);
 ctx.fillStyle='#243147';ctx.fillRect(0,0,1280,720);
 ctx.save();
 if(shake)ctx.translate(Math.sin(now*.1)*shake*6,Math.cos(now*.16)*shake*5);
 ctx.imageSmoothingEnabled=true;im('bg',0,0,1280,720);ctx.imageSmoothingEnabled=false;
 ctx.globalAlpha=.6;im('shadow',271,567,738,48);ctx.globalAlpha=1;
 im('machine',...L.machine);
 gauge(dt);
 const stress=s.stress>=72, beacon=L.beacon;
 if(stress||s.burned){
  ctx.save();ctx.globalAlpha=reduce?.75:(.60+Math.sin(now*.008)*.20);
  im('alarm1',beacon[0]-49,beacon[1]-70,98,98);ctx.restore();
 }
 for(const [i,[x,y]] of L.ports.entries()){
  const p=s.players[i%4],n=s.burned?'red':p.state==='banked'?'off':stress?'amber':'green';
  im(n,x-18,y+37,36,16);
  if(now<feedMotion[i]&&p.state==='open'){
   const f=cap((feedMotion[i]-now)/360,0,1);
   drawTilted(i%3===0?'can':'bottle',x+36*f*(i<2?-1:1),y+62*f,65*f+10,46*f+6,-.4*f);
  }
 }
 for(const [x,y,w,h] of L.crates)im('crate',x,y,w,h);
 drawTilted('bottle',142,627,63,45,-.22);drawTilted('can',1136,632,49,49,.25);
 for(const p of [...s.players].sort((a,b)=>L.players[a.slot][1]-L.players[b.slot][1]))rider(p);
 if(receipt&&now-receipt.at<1250){
  const [x,y]=L.printer, t=cap((now-receipt.at)/310,0,1),z=.52+t*.47;
  const yy=y+4+8*t, w=80*z,h=106*z;
  im('receipt',x-w/2,yy-h*.11,w,h);if(t>.45)text(receipt.amount+' kr',x,yy+h*.36,Math.round(19*z),'#151d2e','center');
 }
 for(const e of effects){
  const n=Math.floor((now-e.start)/(e.n==='smoke'?85:52));if(n>=0&&n<6)im(e.n+n,e.x-46,e.y-46,92,92);
 }
 effects=effects.filter(e=>now-e.start<540);
 ctx.restore();
 const p=s.players[0], secs=s.phase==='ready'?9:cap(Math.ceil((s.endAt-now)/1000),0,99);
 box(1076,15,185,58);im('timer',1092,30,28,28);text('00:'+String(s.phase==='final'?0:secs).padStart(2,'0'),1137,44,23);
 box(1014,89,247,57);text('FORSØK '+Math.max(1,s.round)+' / 3',1033,110,16);text('STRESS '+Math.round(s.stress)+' %',1033,131,15,s.stress>=72?'#ffa5a7':'#95efb2');
 box(19,644,247,59);text('USIKRET',36,669,17,'#ffd260');text(p.pending+' kr',249,676,30,'#fff0cc','right');text('Sikret: '+p.bank+' kr',37,689,12,'#acc1df');
 const n=p.state==='banked'?'cashOn':s.phase==='active'&&p.pending?'cash':'cashOff';
 im(n,471,643,337,61);text(p.state==='banked'?'LAPPEN ER SIKRET':'TA LAPPEN',640,675,23,n==='cashOff'?'#eff0f9':'#192334','center');
 if(toast&&now-toast.at<1600&&s.phase!=='final'){
  box(431,84,418,49);text(toast.s,640,108,21,s.burned?'#ffb6b6':'#ffdc82','center');
 }
 if(s.phase==='final'){
  box(410,229,460,239);text('RESULTAT ETTER TRE FORSØK',640,258,20,'#ffda77','center');
  R.ranking(s).forEach((r,i)=>{text(r.place+'.',443,296+i*38,20,'#ffd478');text(names[r.slot],486,296+i*38,19,ink[r.slot]);text(r.bank+' kr',832,296+i*38,23,'#fff0cc','right');});
 }
}
function loop(t){
 const dt=cap(t-last,0,90);last=t;now=t;
 R.tick(s,now,true);
 if(held)R.feed(s,0,now);
 if(s.phase!=='active'||s.players[0].state!=='open')held=false;
 const sec=Math.ceil((s.endAt-now)/1000);
 if(s.phase==='active'&&sec<=3&&sec>0&&sec!==tickNum){tickNum=sec;tone('timer-tick',.36);}
 consume();stateSync();stage(dt);requestAnimationFrame(loop);
}
$('start').onclick=begin;$('cash').onclick=print;
$('feed').onclick=()=>R.feed(s,0,now);
$('feed').addEventListener('pointerdown',e=>{if(e.button!==0)return;held=true;R.feed(s,0,now);try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}});
for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])$('feed').addEventListener(n,()=>held=false);
window.addEventListener('keydown',e=>{
 if(e.target?.closest?.('button,input,select'))return;
 if(e.code==='Space'){e.preventDefault();held=true;R.feed(s,0,now);}
 if(e.code==='Enter'&&!e.repeat){e.preventDefault();['ready','final'].includes(s.phase)?begin():print();}
});
window.addEventListener('keyup',e=>{if(e.code==='Space')held=false;});
window.addEventListener('blur',()=>held=false);
board.addEventListener('pointerdown',e=>{const r=board.getBoundingClientRect(),x=(e.clientX-r.left)*1280/r.width,y=(e.clientY-r.top)*720/r.height;if(x>471&&x<808&&y>643&&y<704)print();});
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Lyd av':'Lyd på';$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)tone('button',.5);};
$('music').onclick=()=>{musicOn=!musicOn;$('music').textContent=musicOn?'Musikk på':'Musikk av';$('music').setAttribute('aria-pressed',String(musicOn));if(musicOn)music.play().catch(()=>{});else music.pause();};
Promise.all(Object.entries(files).map(([k,path])=>new Promise((ok,no)=>{const a=new Image();a.onload=()=>{images[k]=a;ok()};a.onerror=()=>no(Error(path));a.src=gameAsset('assets/'+path);}))).then(()=>{loaded=true;status('Trykk start. Hold mellomrom for å pante, og trykk Enter for å ta lappen.');requestAnimationFrame(loop);}).catch(e=>status('Fikk ikke lastet '+e.message));

window.arcadeResult=()=>(s.phase==='final') && ({value:s.players[0].bank,place:1+s.players.filter(p=>p.bank>s.players[0].bank).length});
