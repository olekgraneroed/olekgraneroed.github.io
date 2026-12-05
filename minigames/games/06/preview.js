'use strict';
const $=id=>document.getElementById(id),board=$('board'),ctx=board.getContext('2d');
const R=window.LiftRound,L=window.LiftLayout,types=R.RULES.types;
const colors=['pink','gold','teal','violet'],names=['DU','LUR-LARS','TINA','SNEAK-SIMEN'],ink=['#f986a8','#ffdc73','#94f3da','#c2b9ff'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const files={bg:'arena/mall-empty.png',cabin:'arena/cabin.png',carpet:'arena/gold-carpet.png',topiary:'arena/topiary.png',shadow:'sprites/soft-shadow.png',panel:'ui/panel.png',timer:'ui/icon-timer.png',lock:'ui/private-lock.png'};
for(const type of types){files['frame-'+type]='arena/frame-'+type+'.png';files['sign-'+type]='ui/sign-'+type+'.png';files['people-'+type]='ui/occupancy-'+type+'.png';for(const side of ['left','right'])files['door-'+type+'-'+side]='arena/door-'+type+'-'+side+'.png';}
for(const c of colors)for(const p of ['idle','walk','win'])files[c+'-'+p]='sprites/player-'+c+'-'+p+'.png';
for(const n of ['ok','blocked','gold-spark','step-dust'])for(let i=0;i<5;i++)files[n+i]='fx/'+n+'-'+String(i).padStart(2,'0')+'.png';
const sprites={},aud={},played=new Map();
const ext=new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
for(const k of ['bluff-step','private-choice','doors-close','doors-open','floor-ding','gold-jump','cargo-jump','capacity-fail','last-second','final-floor','start-round','lift-lobby-loop']){const a=new Audio(gameAsset('assets/audio/'+k+'.'+ext));a.preload='none';aud[k]=a;}
aud['lift-lobby-loop'].loop=true;aud['lift-lobby-loop'].volume=.2;
let s=R.create(4,window.arcadeRandom()),ready=false,now=0,last=0,phaseKey='',ticks=-1,muted=true,music=false,fx=[],positions=[],playedReveal=false;
const cap=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const easing=x=>{const n=cap(x,0,1);return n*n*(3-2*n);};
function sound(k,v=.53){
 if(muted||now-(played.get(k)??-1000)<75)return;
 played.set(k,now);const a=aud[k].cloneNode();a.volume=v;a.play().catch(()=>{});
}
function status(x){$('hint').textContent=x;}
function go(){
 if(!ready||!['ready','final'].includes(s.phase))return;
 s=R.create(4,window.arcadeRandom());R.begin(s,now);phaseKey='';ticks=-1;fx=[];positions=[];board.focus({preventScroll:true});
}
function choice(i){
 if(s.phase==='public'){
  if(R.bluff(s,0,i,now)){sound('bluff-step',.31);status('Du står synlig ved '+L.names[i]+'. Det er ikke det endelige valget.');}
 }else if(s.phase==='private'&&R.lock(s,0,i,now)){
  sound('private-choice',.60);status('Du har låst '+L.names[i]+'. De andre får ikke se valget før avsløringen.');
 }
}
function enterPhase(state){
 const key=state.round+':'+state.phase;
 if(key===phaseKey)return;phaseKey=key;ticks=-1;playedReveal=false;
 if(state.phase==='public'){sound('start-round',.45);status('Avgang '+state.round+'. Still deg der du vil at de andre skal tro du går.');}
 if(state.phase==='private'){sound('doors-close',.52);status('Velg den faktiske heisen din i skjul. Ingen andre ser valget.');}
 if(state.phase==='reveal'){
  sound('doors-open',.52);
  const you=state.result.players[0];status('Du tok '+L.names[you.pick]+'. '+(you.gain?'Du går opp '+you.gain+' etasjer.':'Heisen går ikke. Du får 0 etasjer.'));
 }
 if(state.phase==='final'){sound('final-floor',.61);status('Fire avganger ferdig. Du endte i etasje '+state.players[0].floor+'.');}
}
function visualMove(state,dt){
 const actual=state.result?.players??null;
 const groups=[0,0,0];
 for(const p of state.players){
  const i=state.phase==='reveal'||state.phase==='final'?actual?.find(v=>v.id===p.id)?.pick:p.bluff;
  if(i!==null&&i!==undefined)groups[i]++;
 }
 const used=[0,0,0];
 for(const p of state.players){
  const i=state.phase==='reveal'||state.phase==='final'?actual?.find(v=>v.id===p.id)?.pick:p.bluff;
  const row=i===null||i===undefined;
  const position=row?[408+p.id*152,628]:[L.centers[i]+(used[i]++-(groups[i]-1)*.5)*77,607+5*(p.id%2)];
  const b=positions[p.id]??(positions[p.id]={x:408+p.id*152,y:630,walk:false,face:1});
  const dx=position[0]-b.x;b.walk=Math.abs(dx)>4;
  if(Math.abs(dx)>5)b.face=dx<0?-1:1;
  const f=reduced?1:cap(dt*.012,0,1); b.x+=dx*f;b.y+=(position[1]-b.y)*f;
 }
}
function image(k,x,y,w,h){const i=sprites[k];if(i)ctx.drawImage(i,Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function panel(x,y,w,h){
 const p=sprites.panel,Q=12,fx=[0,Q,p.width-Q,p.width],fy=[0,Q,p.height-Q,p.height],u=[x,x+Q,x+w-Q,x+w],v=[y,y+Q,y+h-Q,y+h];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)ctx.drawImage(p,fx[i],fy[j],fx[i+1]-fx[i],fy[j+1]-fy[j],u[i],v[j],u[i+1]-u[i],v[j+1]-v[j]);
}
function txt(word,x,y,sz=18,ink='#fff0cc',align='left',outline=false){
 ctx.font='900 '+sz+'px ui-monospace, monospace';ctx.fillStyle=ink;ctx.textAlign=align;ctx.textBaseline='middle';
 if(outline){ctx.lineWidth=5;ctx.strokeStyle='#172237';ctx.strokeText(word,x,y);}
 ctx.fillText(word,x,y);
}
function elevator(i,state){
 const k=types[i],x0=L.centers[i], f=L.frames[i], rect=L.openings[i],r=state.phase==='reveal'&&state.result;
 const [x,y,w,h]=rect;
 image('frame-'+k,...f);
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 const elapsed=now-state.at;
 const open=r?easing(elapsed/490)*(1-easing((elapsed-1990)/560)):state.phase==='final'?.42:0;
 image('cabin',x,y,w,h);
 const w2=w*.5+1.5;
 image('door-'+k+'-left',x-w2*open,y,w2,h);
 image('door-'+k+'-right',x+w*.5+w2*open,y,w2,h);
 ctx.restore();
 image('sign-'+k,x0-115,144,230,64);image('people-'+k,x0-103,155,90,45);
 txt('+'+[2,6,4][i],x0+28,174,28,'#172039','center');
 const text=['UANSETT','KUN ALENE','NØYAKTIG TO'][i];txt(text,x0+23,195,11,'#293349','center');
 if(r){
  const c=state.result.counts[i],gain=state.result.gains[i], line=!c?'TOM':c+' pers. · '+(gain?'+'+gain:'0');
  panel(x0-100,211,200,37);txt(line,x0,229,17,gain?'#a7f4d5':c?'#ffc0bd':'#d8e7ee','center');
 }
}
function drawActors(state){
 for(const p of state.players){
  const b=positions[p.id];if(!b)continue;
  const c=colors[p.id],r=state.result?.players.find(x=>x.id===p.id);
  const pose=b.walk&&!reduced?'walk':r?.gain>0?'win':'idle';
  image('shadow',b.x-40,b.y-13,80,29);
  ctx.save();ctx.translate(b.x,b.y);ctx.scale(b.face,1);
  const swing=b.walk&&!reduced?Math.sin(now*.025+p.id)*.052:0;if(swing)ctx.rotate(swing);
  image(c+'-'+pose,-81,-143,162,160);ctx.restore();
  const labelW=Math.max(54,names[p.id].length*7+24);
  panel(b.x-labelW/2,b.y+8,labelW,32);txt(names[p.id],b.x,b.y+24,12,ink[p.id],'center');
 }
}
function render(state,dt){
 if(!ready)return;
 ctx.imageSmoothingEnabled=true;image('bg',0,0,1280,720);ctx.imageSmoothingEnabled=false;
 image('carpet',523,505,246,91);
 for(let i=0;i<3;i++)elevator(i,state);
 image('topiary',496,407,66,121);image('topiary',746,407,66,121);
 visualMove(state,dt);drawActors(state);
 const reveal=state.phase==='reveal',elapsed=now-state.at;
 if(reveal&&elapsed>530&&!playedReveal){
  playedReveal=true;const mine=state.result.players[0];
  sound(mine.gain===0?'capacity-fail':mine.pick===1?'gold-jump':mine.pick===2?'cargo-jump':'floor-ding',.61);
  for(let j=0;j<3;j++)if(state.result.counts[j])fx.push({n:state.result.gains[j]?(j===1?'gold-spark':'ok'):'blocked',x:L.centers[j],y:298,t:now});
 }
 for(const e of fx){const n=Math.floor((now-e.t)/62);if(n<5)image(e.n+n,e.x-52,e.y-52,104,104);}
 fx=fx.filter(e=>now-e.t<310);
 panel(1072,15,190,60);image('timer',1090,30,30,30);txt('00:'+String(Math.max(0,Math.ceil((state.due-now)/1000))).padStart(2,'0'),1135,45,22);
 panel(19,668,267,43);txt('AVGANG '+Math.max(1,state.round)+'/4',38,691,17);
 panel(996,667,264,44);txt('DIN ETASJE',1014,687,15,'#ffdd80');txt(String(state.players[0].floor),1234,691,23,'#a9f6d6','right');
 const kind=state.phase;
 if(kind==='public'||kind==='ready'){
  panel(428,78,425,49);txt('STILL DEG DER DU VIL BLØFFE',640,104,18,'#ffe383','center');
 }else if(kind==='private'){
  panel(415,78,451,49);image('lock',437,89,25,29);
  txt(state.yourChoice===null?'HEMMELIG VALG':'LÅST: '+L.short[state.yourChoice],653,101,20,'#a8f4da','center');
 }else if(kind==='reveal'){
  const me=state.result.players[0];panel(416,78,449,49);
  txt(L.short[me.pick]+' · '+(me.gain?'+'+me.gain+' ETASJER':'0 ETASJER'),640,102,19,me.gain?'#a9f4d8':'#ffb2b5','center');
 }else if(kind==='final'){
  panel(415,204,450,229);txt('SLUTTRESULTAT',640,235,24,'#ffda71','center');
  R.rank(s).forEach((row,i)=>{
   txt(row.place+'.',449,276+i*39,19,'#ffd36d');txt(names[row.id],496,276+i*39,19,ink[row.id]);txt(row.floor+' etg.',826,276+i*39,21,'#fff0cc','right');
  });
 }
}
function frame(ts){
 const dt=cap(ts-last,0,80);now=ts;last=ts;R.tick(s,now,true);
 const v=R.snapshot(s,0);enterPhase(v);
 board.dataset.phase=v.phase;
 $('start').disabled=!ready||!['ready','final'].includes(v.phase);$('start').textContent=v.phase==='final'?'Spill igjen':'Start fire avganger';
 for(let i=0;i<3;i++){
  const b=$('lift'+i);b.disabled=!(v.phase==='public'||v.phase==='private'&&v.yourChoice===null);b.dataset.selected=String(v.phase==='public'?v.players[0].bluff===i:v.phase==='private'&&v.yourChoice===i);
 }
 if(v.phase==='private'){
  const x=Math.ceil((v.due-now)/1000);if(x>0&&x<4&&x!==ticks){ticks=x;sound('last-second',.37);}
 }
 render(v,dt);requestAnimationFrame(frame);
}
for(let i=0;i<3;i++)$('lift'+i).onclick=()=>choice(i);
$('start').onclick=go;
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Lyd av':'Lyd på';$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)sound('floor-ding',.45);};
$('music').onclick=()=>{music=!music;$('music').textContent=music?'Musikk på':'Musikk av';$('music').setAttribute('aria-pressed',String(music));if(music)aud['lift-lobby-loop'].play().catch(()=>{});else aud['lift-lobby-loop'].pause();};
window.addEventListener('keydown',e=>{
 if(e.repeat||e.target?.closest?.('button,input,select'))return;
 if(['1','2','3'].includes(e.key)){e.preventDefault();choice(Number(e.key)-1);}
 if(e.key==='Enter'&&['ready','final'].includes(s.phase)){e.preventDefault();go();}
});
Promise.all(Object.entries(files).map(([k,file])=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{sprites[k]=im;ok();};im.onerror=()=>no(Error(file));im.src=gameAsset('assets/'+file);})))
 .then(()=>{ready=true;status('Start fire avganger. Bruk knappene eller tast 1, 2 eller 3.');requestAnimationFrame(frame);}).catch(e=>status('Kunne ikke laste '+e.message));

window.arcadeResult=()=>(s.phase==='final') && (rp=>({value:rp.floor,place:rp.place}))(R.rank(s).find(p=>p.id===0));
