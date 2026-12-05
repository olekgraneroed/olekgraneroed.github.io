'use strict';
const $=id=>document.getElementById(id), cn=$('board'), ctx=cn.getContext('2d'), W=1200,H=675;
const E=Parkering,{rules:R}=E;
const media={
 deck:'assets/stage/garage.png',shelter:'assets/stage/cart-shelter.png',sofa:'assets/sprites/sofa-orange.png',
 can:'assets/sprites/can-side.png', empty:'assets/sprites/cart-empty.png',
 teal:'assets/sprites/cart-teal.png',pink:'assets/sprites/cart-pink.png',gold:'assets/sprites/cart-gold.png',violet:'assets/sprites/cart-violet.png',
 puff:'assets/fx/brake-dust.png',impact:'assets/fx/impact-stars.png',check:'assets/fx/parking-sparkle.png', finish:'assets/ui/finish-banner.png'
};
const audio={},imgs={};
let muted=true,g=E.fresh(),prior=0,acc=0,fx=[],tracks=[],now=0,braking=false,touch={},keys=new Set(),best=Infinity,first=true;
const path=[[0,190,289,.56],[.21,212,340,.67],[.39,330,409,.81],[.58,533,470,.98],[.788,767,489,1.07],[.90,929,483,1.12],[.945,993,484,1.14],[1.02,1068,569,1.17]];
for(const k of ['teal','pink','gold','violet'])for(const pose of ['brake','lean'])media[k+'-'+pose]='assets/sprites/cart-'+k+'-'+pose+'.png';
function point(s,l=0){
 let ia=1;while(ia<path.length-1&&s>path[ia][0])ia++;
 const [s0,x0,y0,q0]=path[ia-1],[s1,x1,y1,q1]=path[ia];
 const h=(s-s0)/(s1-s0),q=q0+(q1-q0)*h;
 return {x:x0+(x1-x0)*h-l*15*q,y:y0+(y1-y0)*h-l*55*q,q};
}
function img(id,x,y,w){const a=imgs[id];if(a&&a.naturalWidth)ctx.drawImage(a,x,y,w,w*a.naturalHeight/a.naturalWidth)}
function anchor(id,x,y,w){const a=imgs[id];if(a?.naturalWidth)img(id,x-w/2,y-w*a.naturalHeight/a.naturalWidth,w)}
function shadow(x,y,w,h){ctx.fillStyle='#140f1b77';ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fill()}
function polygon(p,fill,stroke,width=1){ctx.beginPath();p.forEach((a,i)=>i?ctx.lineTo(a.x,a.y):ctx.moveTo(a.x,a.y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}}
function txt(x,y,t,size=17,col='#fff0cf',align='left'){ctx.fillStyle=col;ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y)}
function panel(x,y,w,h){ctx.fillStyle='#191c2fee';ctx.fillRect(x,y,w,h);ctx.lineWidth=2;ctx.strokeStyle='#efd2a2';ctx.strokeRect(x+2,y+2,w-4,h-4);ctx.strokeStyle='#6e5664';ctx.strokeRect(x+6,y+6,w-12,h-12)}
function pad(){
 const a=R.bayStart,b=R.bayEnd,l=R.bayLane-R.bayWidth,h=R.bayLane+R.bayWidth;
 polygon([point(a,l),point(a,h),point(b,h),point(b,l)],g.phase==='parked'?'#35bd9b9e':'#76d4be43','#99f0cf',3);
 const p=point(.885,.34);txt(p.x,p.y+7,'P',21,'#e6fff0','center');
}
function line(){
 for(let j=0;j<10;j++)for(let i=0;i<2;i++){const s=R.finish+i*.006,l=-.93+j*.187;polygon([point(s,l),point(s+.006,l),point(s+.006,l+.187),point(s,l+.187)],(i+j)%2?'#eee0c6':'#342d3b');}
}
function guide(){
 for(let i=0;i<=12;i++){const s=i*.063,p=point(s,0),z=point(s+.015,0);ctx.strokeStyle='#fff0c771';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(z.x,z.y);ctx.stroke()}
 for(const [s,t] of [[.69,'BREMS'],[.81,'↗']]){const p=point(s,-.86);txt(p.x,p.y+18,t,16,'#ffe090','center')}
}
function render(){
 ctx.fillStyle='#2b2930';ctx.fillRect(0,0,W,H);
 if(imgs.deck?.naturalWidth)ctx.drawImage(imgs.deck,0,0,W,H);
 img('shelter',786,296,249);
 txt(1121,292,'BUSS',24,'#f6ddad','center');
 guide();pad();line();
 const finish=point(R.finish,1.04);anchor('finish',finish.x-32,finish.y-20,106);
 const list=[];
 const sofa=point(E.sofa.s,E.sofa.lane);list.push({id:'sofa',p:sofa,w:158*sofa.q,shadow:38});
 for(let i=0;i<E.cans.length;i++){const p=point(E.cans[i].s,E.canLane(i,g.time));list.push({id:'can',p,w:33*p.q,shadow:11,rot:g.time*5+i});}
 const rider=point(g.s,g.lane);
 const color=$('rider').value||'teal',pose=braking?'-brake':Math.abs(g.lateral)>.64?'-lean':'';
 list.push({id:color+pose,p:rider,w:107*rider.q,shadow:27,rot:g.impact>0?Math.sin(now/32)*g.impact*.12:0});
 for(const t of tracks){ctx.globalAlpha=Math.max(0,1-(now-t.at)/1950);shadow(t.x,t.y,6,2)}ctx.globalAlpha=1;
 for(const {id,p,w,rot=0,shadow:sw} of list.sort((a,b)=>a.p.y-b.p.y)){
  shadow(p.x,p.y-1,sw,sw*.19);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(rot);anchor(id,0,0,w);ctx.restore();
 }
 for(const a of fx){const t=(now-a.at)/a.life;if(t>=1)continue;ctx.globalAlpha=1-t;anchor(a.id,a.x+(a.dx||0)*t,a.y-14*t,a.w*(.75+t*.5))}ctx.globalAlpha=1;
 panel(947,14,237,74);txt(964,37,'TID',16,'#89ddd6');txt(1168,55,g.time.toFixed(2).replace('.',',')+' s',32,'#fff0cf','right');
 panel(16,573,240,86);txt(34,595,'FART',15,'#89ddd6');txt(235,597,Math.round(Math.abs(g.v)*155)+' km/t',24,'#fff0cf','right');
 for(let i=0;i<12;i++){ctx.fillStyle=i<Math.ceil(Math.abs(g.v)/.31*12)?(i>8?'#ff9560':i>5?'#ffda83':'#8fe8c5'):'#3d4053';ctx.fillRect(34+i*17,617,13,12)}
 txt(35,643,braking?'BREMSER':g.v<0?'RYGGER':'TRILLER',12,braking?'#ffad77':'#b0d9dd');
 const subtitle=g.phase==='parked'?'PARKERT!':g.phase==='closed'?'PARKERINGEN STENGTE':g.phase==='overshot'?'DU TOK BUSSEN!':g.crossed?'MÅL PASSERT · PARKÉR!':'STOPP HELT I VOGNSKURET';
 panel(742,573,442,86);txt(963,602,subtitle,22,g.phase==='parked'?'#90edbf':g.phase==='overshot'?'#ff9f7b':'#fff0cf','center');
 if(g.hold){ctx.fillStyle='#91e5bd';ctx.fillRect(783,625,361*Math.min(1,g.hold/R.hold),8)}
 else txt(963,636,g.phase==='parked'?'Tiden er låst':g.phase==='overshot'?'R for nytt forsøk':'Målstreken alene teller ikke',15,'#d2c8cb','center');
}
function tune(id){
 if(muted)return;
 try{let a=audio[id].cloneNode();a.volume=.51;a.play().catch(()=>{});}catch{}
}
const keyMap={'a':'left','arrowleft':'left','d':'right','arrowright':'right',' ':'brake','s':'reverse','arrowdown':'reverse'};
function pressed(k){return keys.has(k)||Object.values(touch).includes(k)}
function hint(t){if($('hint').textContent!==t)$('hint').textContent=t}
function start(){g=E.fresh();g.phase='running';fx=[];tracks=[];keys.clear();touch={};braking=false;$('start').textContent='Nytt forsøk';hint('Vogna triller selv. Brems tidlig, og styr opp i skuret.');tune('go');cn.focus();}
$('start').onclick=start;
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Lyd av':'Lyd på';$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)tune('go');};
addEventListener('keydown',e=>{if(/^(BUTTON|SELECT|INPUT)$/.test(e.target?.tagName||''))return;const k=e.key.toLowerCase();if(k==='r'){e.preventDefault();if(!window.arcadeLocked)start()}else if(keyMap[k]){e.preventDefault();keys.add(keyMap[k])}});
addEventListener('keyup',e=>{keys.delete(keyMap[e.key.toLowerCase()])});
addEventListener('blur',()=>{keys.clear();touch={};});
for(const k of ['left','right','brake','reverse']){
 const b=$(k);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch[e.pointerId]=k});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,e=>{delete touch[e.pointerId]});
}
function tick(ms){
 now=ms;if(!prior)prior=ms;acc=Math.min(.2,acc+Math.max(0,(ms-prior)/1000));prior=ms;
 while(acc>=1/60){
  acc-=1/60;const p=point(g.s,g.lane),b=pressed('brake'),moving=g.phase==='running'&&g.v>.06;
  if(b&&!braking&&moving)tune('skid');braking=b&&g.phase==='running';
  E.step(g,{steer:+pressed('right')-+pressed('left'),brake:b,reverse:pressed('reverse')});
  if(moving&&b&&(!tracks.length||tracks.at(-1).at!==ms)){fx.push({id:'puff',x:p.x-18,y:p.y,w:40,at:ms,life:360,dx:-44});tracks.push({x:p.x-9,y:p.y-3,at:ms});}
  if(g.phase==='running'&&g.time>=22){g.phase='closed';g.v=0;hint('Parkeringsvakta stengte. Ingen gyldig tid.');}
  if(g.event==='impact'){tune('impact');fx.push({id:'impact',x:p.x+12,y:p.y-14,w:66,at:ms,life:440});}
  if(g.event==='line'){tune('line');hint('Målstreken er passert. Tida går til vogna står stille inne i skuret.');}
  if(g.event==='overshot'){tune('overshot');hint('Du rullet helt til bussholdeplassen. Prøv å bremse tidligere!');}
  if(g.event==='parked'){
   tune('parked');fx.push({id:'check',x:p.x,y:p.y-10,w:110,at:ms,life:780});best=Math.min(best,g.time);
   hint('Parkert på '+g.time.toFixed(2).replace('.',',')+' s. Best i denne økta: '+best.toFixed(2).replace('.',',')+' s.');
  }
 }
 fx=fx.filter(a=>ms-a.at<a.life);tracks=tracks.filter(a=>ms-a.at<1950);cn.dataset.phase=g.phase;render();requestAnimationFrame(tick);
}
let pending=Object.entries(media).map(([id,src])=>new Promise(resolve=>{
 const a=new Image();a.onload=resolve;a.onerror=()=>{console.warn('Mangler',src);resolve()};imgs[id]=a;a.src=gameAsset(src);
}));
for(const id of ['go','skid','impact','line','parked','overshot']){
 const a=new Audio(gameAsset('assets/audio/'+id+'.mp3'));audio[id]=a;
}
Promise.all(pending).then(()=>requestAnimationFrame(tick));

window.arcadeResult=()=>(['parked','overshot','closed'].includes(g.phase)) && ({value:g.phase==='parked'?Math.round(g.time*1000):null,hits:g.hits});
