'use strict';
(() => {
 const E=window.Kvelde, $=id=>document.getElementById(id), cn=$('board'),ctx=cn.getContext('2d');
 const assets=window.KVELDE_ASSETS||{}, path=p=>assets[p]||p, arts={}, sound={};const fmt=n=>n.toLocaleString('nb-NO');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let g=E.create(),mode='menu',isDaily=false,paused=false,muted=read('mute',false),frame=0,acc=0,last=0,lastEvent=0,burst=false,pointerY=null,presses={},flares=[],note=null,wake=[],lastWake=0,rec=read('record',0);
 const keys=new Set(), names=['sack','salmon','coin','boat','log','rock'];
 const data=[['cover','assets/art/cover.webp'],['bank','assets/art/bank.webp'],['ferry','assets/art/ferry.webp'],['rapids','assets/art/rapids.webp'],...names.map(n=>[n,'assets/sprites/'+n+'.webp'])];
 function grab(k,p){return new Promise(resolve=>{const i=new Image();i.onload=()=>{arts[k]=i;resolve()};i.onerror=()=>resolve();i.src=path(p)});}
 for(const a of ['start','go','burst','sack','salmon','coin','hit','pier','end','near']){
  const p='assets/audio/'+a+'.wav';sound[a]=new Audio(path(p));sound[a].preload='none';
 }
 function read(k,def){try{return JSON.parse(localStorage.getItem('laagen.'+k))??def}catch{return def}}
 function save(k,v){try{localStorage.setItem('laagen.'+k,JSON.stringify(v))}catch{}}
 function cue(k,v=.5){if(muted||!sound[k])return;try{const a=sound[k].cloneNode();a.volume=v;a.play().catch(()=>{})}catch{}}
 function soundUI(){$('sound').setAttribute('aria-pressed',String(!muted));$('sound').querySelector('span').textContent=muted?'Lyd av':'Lyd på';}
 function record(){const daily=read('daily.'+date(),0);$('bestLabel').textContent=(rec?'PERSONLIG REKORD  '+fmt(rec)+' P  ·  ':'')+'DAGENS ELV '+(daily?fmt(daily)+' P':'· NY RUTE HVER DAG');}
 function date(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
 function seed(){return Number(date().replace(/-/g,''))*103+3282;}
 function screen(s){mode=s;for(const v of ['menu','game','story'])$(v).hidden=v!==s;if(s==='menu')record();if(s!=='game')keys.clear();}
 function play(daily){g=E.create(daily?seed():3282);isDaily=daily;lastEvent=0;acc=0;flares=[];wake=[];note=null;lastWake=0;pointerY=null;presses={};keys.clear();paused=false;$('pause').textContent='Pause';burst=false;screen('game');$('overlay').hidden=true;E.launch(g);cn.focus({preventScroll:true});}
 function next(){
  if(g.phase==='end'){play(isDaily);return;}
  if(g.phase!=='pier')return;
  E.launch(g);$('overlay').hidden=true;
  if(g.phase!=='end'){wake=[];flares=[];note=null;lastWake=0;}
  cn.focus({preventScroll:true});
 }
 function showStats(){
  const isEnd=g.phase==='end', l=E.legs[g.leg],f=window.kveldeFacts[isEnd?4:g.leg+1];
  if(isEnd){if(g.score>rec){rec=g.score;save('record',rec);}if(isDaily&&g.score>read('daily.'+date(),0))save('daily.'+date(),g.score);}
  $('interTag').textContent=isEnd?(isDaily?'DAGENS ELV • ':'')+E.rank(g):'ETAPPE '+l.tag+' · LASTA ER I LAND';
  $('interTitle').textContent=isEnd?(g.delivered>=E.GOAL?'Boller til bygda!':g.delivered===0?'Bare smuler igjen.':'Det ble få boller.'):'+'+g.banked+' sekker i land';
  $('summary').textContent=isEnd?g.delivered+' sekker levert · '+fmt(g.score)+' poeng · lengste kombo '+g.peak+' · '+g.bumps+' støt':g.delivered+' av '+E.GOAL+' sekker levert. De er trygt i land, selv om du kræsjer på neste etappe.';
  $('interFact').textContent=f.body;$('interSource').href=f.url;$('interSource').textContent=f.source+' ↗';
  $('next').textContent=isEnd?'Ro igjen ↺':l.end;
  $('overlay').hidden=false;$('next').focus({preventScroll:true});
 }
 function events(){
  for(const e of g.events){if(e.id<=lastEvent)continue;lastEvent=e.id;
   switch(e.kind){
    case 'pier':case 'end':cue(e.kind,.55);showStats();break;
    case 'go':cue('go',.52);break;
    case 'start':cue('start',.42);break;
    case 'burst':cue('burst',.38);break;
    case 'hit':cue('hit',.61);flares.push({x:E.X,y:g.y-6,title:e.loss?'-'+e.loss+' SEKK':'PLASK!',ink:'#ffb4a3',at:frame});break;
    case 'shield':flares.push({x:E.X+35,y:g.y-8,title:'I LAKSESTRØMMEN!',ink:'#b7f8dd',at:frame});break;
    case 'near':cue('near',.22);flares.push({x:E.X+25,y:g.y-10,title:'NÆRE PÅ +45',ink:'#b4f6d3',at:frame});break;
    default: cue(e.kind,.53);flares.push({x:e.p.x+25,y:e.p.y-17,title:e.kind==='salmon'?'LAKSESKYSS +2':('+'+e.gain),ink:e.kind==='coin'?'#d7f2ff':'#ffdc8b',at:frame});
   }
  }
 }
 function txt(t,x,y,size=18,ink='#fff4d9',align='left'){
  ctx.font='850 '+size+'px ui-monospace, monospace';ctx.textBaseline='middle';ctx.textAlign=align;ctx.strokeStyle='#133a37';ctx.lineWidth=4;ctx.strokeText(t,x,y);ctx.fillStyle=ink;ctx.fillText(t,x,y);
 }
 function draw(id,x,y,w){
  const i=arts[id];if(!i?.naturalWidth)return;
  const h=w*i.height/i.width;ctx.drawImage(i,x-w/2,y-h*.73,w,h);
 }
 function ellipse(x,y,r,q,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,r,q,0,0,Math.PI*2);ctx.fill();}
 function wave(x,y,len,alpha=0.32){ctx.strokeStyle='rgba(196,238,221,'+alpha+')';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len*.28,y-2);ctx.lineTo(x+len*.83,y-2);ctx.lineTo(x+len,y);ctx.stroke()}
 function render(){
  const w=E.W,h=E.H, l=E.legs[g.leg];
  ctx.fillStyle='#276357';ctx.fillRect(0,0,w,h);
  const scene=arts[['ferry','bank','rapids'][g.leg]]||arts.bank;
  if(scene)ctx.drawImage(scene,0,0,w,h);
  ctx.fillStyle=g.leg===2?'#092c3d66':g.leg===1?'#f5a45622':'#195c5030';ctx.fillRect(0,0,w,h);
  const grd=ctx.createLinearGradient(0,258,0,630);grd.addColorStop(0,'#103c4233');grd.addColorStop(1,'#092d3d79');ctx.fillStyle=grd;ctx.fillRect(0,265,w,365);
  const t=reduced?0:g.t,vel=l.speed;
  // Broad ripples convey speed; no prominent grid on top of the scenery.
  for(let i=0;i<(g.leg===2?51:34);i++){const x=((i*197-t*(g.leg===2?109:67))%1230+1230)%1230-80;const y=287+(i*39)%322;wave(x,y,(26+(i%7)*13)*(y/550),g.leg===2?.35:.19)}
  for(const y of E.lanes){
   if(g.phase==='count'||g.phase==='menu'){ctx.strokeStyle='#d9edcc38';ctx.setLineDash([8,18]);ctx.beginPath();ctx.moveTo(0,y+21);ctx.lineTo(w,y+21);ctx.stroke();ctx.setLineDash([]);}
   ellipse(E.X-13,y,4,4,y===E.lanes.reduce((a,b)=>Math.abs(a-g.target)<Math.abs(b-g.target)?a:b)?'#ffe199b5':'#ead9a24b');
  }
  if(l.sec-g.t<3.45){const xx=E.X+(l.sec-g.t)*vel;ctx.fillStyle='#dfba7ca3';ctx.fillRect(xx,294,23,300);
    for(let j=0;j<8;j++){ctx.fillStyle='#533c30';ctx.fillRect(xx-4,298+j*40,31,4);}txt('BRYGGA',Math.min(xx+13,w-60),281,17,'#ffe49e','center');}
  const objects=[];
  for(const o of g.out){
   if(o.passed)continue;const q=E.coords(g,o);if(q.x< -70||q.x>w+95)continue;objects.push({...q,kind:o.kind});
  }
  objects.push({x:E.X,y:g.y,kind:'boat'});
  if(g.phase==='run'&&!reduced&&frame-lastWake>61){lastWake=frame;wake.push({y:g.y,x:E.X-49,at:frame,burst:g.burst>0});}
  wake=wake.filter(v=>frame-v.at<800);if(!reduced)for(const z of wake){const f=(frame-z.at)/800;wave(z.x-f*(z.burst?152:90),z.y+18+f*10,20+f*22,(1-f)*.55);wave(z.x-f*77,z.y+15-f*14,18+f*14,(1-f)*.35);}
  for(const {kind,x,y} of objects.sort((a,b)=>a.y-b.y)){
   const bob=reduced?0:Math.sin(g.t*6+x*.025)*2;
   const scale=.91+(y-343)*.0007;
   if(kind==='boat'){
    if(g.guard>0){ellipse(x,y+13,64,26,'#a8ffd15c');wave(x-63,y+24,130,.61);}
    if(g.burst>0){wave(x-135,y+13,91,.61);wave(x-150,y+25,111,.48);}
    ellipse(x,y+16,47,12,'#0827329f');
    const rr=g.stun>0&&!reduced?Math.sin(frame/35)*.17:0;
    ctx.save();ctx.translate(x,y);ctx.rotate(rr);draw('boat',0,bob-8,132*scale);ctx.restore();
    txt('DU',x,y-62,14,'#ffdf92','center');
   }else{
    const widths={sack:57,coin:39,salmon:86,rock:67,log:102};
    if(kind==='coin'||kind==='sack')ellipse(x,y+9,17,7,'#fbd98751');
    if(kind==='salmon')ellipse(x,y+7,40,13,'#98e3d14d');
    wave(x-38,y+12,76,.37);draw(kind,x,y+bob,widths[kind]*scale);
   }
  }
  const left=Math.max(0,l.sec-g.t);
  if(g.phase==='run'){
   txt(left.toFixed(1).replace('.',',')+' s',w-27,29,22,'#fff6d6','right');
   if(g.chain>=3)txt('KOMBO ×'+Math.min(4,1+Math.floor((g.chain-1)/3))+' · '+g.chain,25,29,20,'#ffda85');
   if(g.t<2.0&&g.leg===0&&!reduced)txt('STYR MOT SEKKENE',w*.48,281,22,'#defbec','center');
  }
  flares=flares.filter(a=>frame-a.at<840);for(const e of flares){const v=(frame-e.at)/840;ctx.globalAlpha=1-v;txt(e.title,e.x+v*24,e.y-v*35-20,20,e.ink,'center');}ctx.globalAlpha=1;
  if(g.phase==='count'||paused){
   ctx.fillStyle='#0b2a24c0';ctx.fillRect(w*.28,h*.15,w*.44,128);
   txt(paused?'PAUSE':l.title.toUpperCase(),w/2,h*.15+39,25,l.ink,'center');
   txt(paused?'P / pauseknappen for å fortsette':String(Math.max(1,Math.ceil(g.count))),w/2,h*.15+86,paused?20:38,'#fff4d9','center');
  }
 }
 function hud(){
  const l=E.legs[g.leg];$('no').textContent=l.tag+' / 03';$('leg').textContent=l.title;$('cargo').textContent=g.phase==='pier'||g.phase==='end'?0:g.cargo;
  $('delivered').textContent=g.delivered+' / '+E.GOAL;$('score').textContent=fmt(g.score);
  $('progress').style.width=(100*g.t/l.sec)+'%';$('charge').style.width=(100*g.boost)+'%';$('meter').setAttribute('aria-valuenow',Math.round(g.boost*100));$('burst').disabled=g.boost<.72||g.phase!=='run';
 }
 function loop(ts){
  frame=ts;const dt=last?Math.min(.10,(ts-last)/1000):0;last=ts;
  if(mode==='game'){
   if(!paused){acc+=dt;
    const dir=Number(keys.has('arrowdown')||keys.has('s')||Object.values(presses).includes(1))-Number(keys.has('arrowup')||keys.has('w')||Object.values(presses).includes(-1));
    while(acc>=1/60){acc-=1/60;E.tick(g,1/60,{dir,y:pointerY??undefined,burst});burst=false;}
    events();
   }
   render();hud();
  }
  requestAnimationFrame(loop);
 }
 const factList=$('facts');
 for(const f of window.kveldeFacts){
  const a=document.createElement('article'),t=document.createElement('div'),h=document.createElement('h2'),p=document.createElement('p'),link=document.createElement('a');
  t.className='edition';t.textContent=f.tag;h.textContent=f.title;p.textContent=f.body;link.href=f.url;link.textContent=f.source+' ↗';link.target='_blank';link.rel='noopener noreferrer';a.append(t,h,p,link);factList.append(a);
 }
 function pause(){if(mode==='game'&&['run','count'].includes(g.phase)){paused=!paused;$('pause').textContent=paused?'Fortsett':'Pause';if(!paused)cn.focus({preventScroll:true});}}
 $('start').onclick=()=>play(false);$('daily').onclick=()=>play(true);$('next').onclick=next;
 $('home').onclick=$('interHome').onclick=$('back').onclick=()=>screen('menu');$('storyBtn').onclick=()=>screen('story');$('pause').onclick=pause;
 $('sound').onclick=()=>{muted=!muted;save('mute',muted);soundUI();if(!muted)cue('sack',.36);};
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('app').requestFullscreen();}catch{$('full').querySelector('span').textContent='Fullskjerm ikke tilgjengelig';}};
 addEventListener('keydown',e=>{if(mode!=='game'||/^(BUTTON|A)$/.test(e.target?.tagName||''))return;const k=e.key.toLowerCase();if(['arrowdown','arrowup','w','s',' ','p'].includes(k))e.preventDefault();
   keys.add(k);if(k===' '&&!e.repeat)burst=true;if(k==='p'&&!e.repeat)pause();});
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 addEventListener('blur',()=>{presses={};keys.clear();pointerY=null;if(mode==='game'&&g.phase==='run'&&!paused)pause();});
 for(const [id,d] of [['up',-1],['down',1]]){
  const el=$(id);el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);presses[e.pointerId]=d;e.preventDefault()});
  for(const k of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,e=>delete presses[e.pointerId]);
 }
 $('burst').onclick=()=>{burst=true;cn.focus({preventScroll:true});};
 let pointerID=null;
 function point(e){const r=cn.getBoundingClientRect(),size=Math.min(r.width/E.W,r.height/E.H),top=r.top+(r.height-E.H*size)/2;pointerY=(e.clientY-top)/size;}
 cn.addEventListener('pointerdown',e=>{if(mode!=='game'||paused)return;pointerID=e.pointerId;cn.setPointerCapture(e.pointerId);point(e);cn.focus({preventScroll:true});});
 cn.addEventListener('pointermove',e=>{if(e.pointerId===pointerID)point(e)});
 for(const k of ['pointerup','pointercancel','lostpointercapture'])cn.addEventListener(k,e=>{if(e.pointerId===pointerID){pointerID=null;pointerY=null;}});
 soundUI();record();$('start').disabled=true;$('daily').disabled=true;
 Promise.all(data.map(([k,p])=>grab(k,p))).then(()=>{$('start').disabled=false;$('daily').disabled=false;requestAnimationFrame(loop);});
})();
