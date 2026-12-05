(function(root,factory){
 const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;else root.Kvelde=value;
})(globalThis,()=>{
 const W=1120,H=630, startY=449, lanes=[346,414,482,550], X=188, GOAL=12;
 const legs=[
  {tag:'01',title:'Håra ferjeleie',sub:'Transporten',sec:18,speed:260,ink:'#91e7c9',end:'Til Nes →'},
  {tag:'02',title:'Kvelde-svingen og Nes',sub:'Sølv og store slynger',sec:19,speed:295,ink:'#ffcf7a',end:'Til Holmfoss →'},
  {tag:'03',title:'Holmfoss',sub:'Siste stryk',sec:20,speed:325,ink:'#faa69b',end:'Til bygdefesten →'}
 ];
 const limits=[lanes[0]-13,lanes.at(-1)+13], n=(v,a,b)=>Math.max(a,Math.min(b,v));
 function rng(seed){let x=seed>>>0||3;return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);}
 function schedule(idx,seed){
  const r=rng(seed+idx*7919),leg=legs[idx],out=[];let prev=1;
  const row=(t,lane,kind)=>out.push({id:out.length,t,lane,kind,passed:false,checked:false});
  // Wave times are arrival at bow, not spawn time. Different lanes are never occupied by an obstacle and a prize in the same wave.
  for(let i=0;i<Math.floor((leg.sec-2)/.98);i++){
   const t=2.05+i*.98, lane=n(prev+(r()<.65?(r()<.5?-1:1):0),0,3);prev=lane;
   const danger=(lane+1+Math.floor(r()*3))%4, other=[0,1,2,3].filter(k=>k!==lane&&k!==danger);
   row(t,lane,i%8===5?'salmon':i%7===3&&idx>0?'coin':'sack');
   if(i!==0)row(t+.04,danger,(i+idx)%3===0?'rock':'log');
   if(idx>0&&i%3===1)row(t+.34,other[Math.floor(r()*other.length)],idx===2?'rock':'coin');
   if(idx===2&&i%7===0)row(t+.6,(lane+2)%4,'sack');
  }
  return out.sort((a,b)=>a.t-b.t);
 }
 function create(seed=3282){
   return {seed,phase:'menu',leg:0,t:0,time:0,count:3,y:startY,target:startY,boost:1,burst:0,chain:0,peak:0,stun:0,guard:0,
     delivered:0,cargo:0,score:0,banked:0,coins:0,bumps:0,salmon:0,near:0,stage:null,out:[],events:[],serial:0};
 }
 function ev(g,kind,o={}){g.events.push({id:++g.serial,kind,...o});if(g.events.length>80)g.events.shift();}
 function start(g){g.phase='count';g.count=2.6;g.t=0;g.out=schedule(g.leg,g.seed);g.y=g.target=startY;g.boost=1;g.burst=0;g.guard=0;g.stun=0;g.cargo=0;g.chain=0;ev(g,'start');}
 function launch(g){if(g.phase==='menu')start(g);else if(g.phase==='pier'){
  if(g.leg+1===legs.length){g.phase='end';ev(g,'end');}
  else {g.leg++;start(g);}
 }}
 function finishLeg(g){
  g.delivered+=g.cargo;g.banked=g.cargo;g.score+=g.cargo*35;
  g.stage={cargo:g.cargo,score:g.score,delivered:g.delivered,leg:g.leg};g.phase='pier';ev(g,'pier',{count:g.cargo});
 }
 function coords(g,o){
  const r=legs[g.leg], sway=g.leg===2?Math.sin(g.t*3+o.id*.74)*7:g.leg===1?Math.sin(g.t*2+o.id)*3:0;
  return {x:X+(o.t-g.t)*r.speed,y:lanes[o.lane]+sway};
 }
 function tick(g,dt,input={}){
  dt=n(dt,0,.05);
  if(g.phase==='count'){g.count-=dt;if(g.count<=0){g.phase='run';ev(g,'go');}return}
  if(g.phase!=='run')return;
  g.t+=dt;g.time+=dt;g.stun=Math.max(0,g.stun-dt);g.burst=Math.max(0,g.burst-dt);g.guard=Math.max(0,g.guard-dt);
  if(Number.isFinite(input.y))g.target=n(input.y,...limits);
  if(Number.isFinite(input.dir)&&input.dir!==0)g.target=n(g.target+input.dir*dt*300,...limits);
  if(input.burst&&g.boost>=.72&&g.burst<=0){g.burst=.72;g.boost-=.72;ev(g,'burst');}
  g.boost=Math.min(1,g.boost+dt*.22);
  const current=g.leg===2?Math.sin(g.t*2.35)*36:g.leg===1?Math.sin(g.t*1.31)*16:0;
  g.y=n(g.y+(g.target-g.y)*Math.min(1,dt*(g.stun?3.3:g.burst?14:8))+dt*current,...limits);
  for(const o of g.out){
   if(o.passed)continue;const p=coords(g,o), dx=p.x-X,dy=Math.abs(p.y-g.y),hazard=o.kind==='rock'||o.kind==='log';
   const contact=Math.abs(dx)<(hazard?32:38)&&dy<(hazard?27:g.burst>0?49:33);
   if(contact){
    o.passed=true;
    if(hazard){
     if(g.guard>0){g.score+=25;ev(g,'shield',{p});}
     else if(g.stun===0){g.bumps++;g.stun=.58;g.chain=0;const loss=Math.min(g.cargo,o.kind==='rock'?2:1);g.cargo-=loss;g.boost=Math.max(0,g.boost-.19);ev(g,'hit',{loss,p});}
    }else{
     g.chain++;g.peak=Math.max(g.peak,g.chain);let mult=Math.min(4,1+Math.floor((g.chain-1)/3));
     if(o.kind==='salmon'){g.salmon++;g.cargo+=2;g.guard=1.4;g.boost=1;g.score+=150*mult;ev(g,'salmon',{p,gain:150*mult});}
     if(o.kind==='coin'){g.coins++;g.score+=180*mult;ev(g,'coin',{p,gain:180*mult});}
     if(o.kind==='sack'){g.cargo++;g.score+=100*mult;ev(g,'sack',{p,gain:100*mult});}
    }
   }else if(dx< -40){
    o.passed=true;
    if(hazard&&dy<49){g.near++;g.score+=45;g.boost=Math.min(1,g.boost+.12);ev(g,'near',{p,gain:45});}
   }
  }
  if(g.t>=legs[g.leg].sec)finishLeg(g);
 }
 function rank(g){return g.delivered>=25?'ELVEHELT':g.delivered>=18?'FERJEESS':g.delivered>=GOAL?'BYGDEFESTA ER REDDA':'TØRR BOLLE';}
 return {W,H,lanes,X,GOAL,legs,limits,create,schedule,coords,launch,tick,rank};
});
