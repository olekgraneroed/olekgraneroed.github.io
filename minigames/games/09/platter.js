(function(global){
'use strict';
const rules=Object.freeze({hz:60,duration:24,radius:235,bodyRadius:25,respawn:1,grace:.28,pointsPerSecond:8,accel:615,slopeAccel:300,friction:3.05,maxSpeed:213,dashSpeed:166,dashCooldown:1.10,weightTiltGain:1.8,tiltResponse:3.65,tieDistance:.8});
const palette=['pink','mint','gold','violet','blue','lime','orange','rose'];
const cap=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),h=Math.hypot;
function create(n=4){
 if(!Number.isInteger(n)||n<2||n>8)throw RangeError('2–8 spillere');
 const a=-2.47;return {phase:'ready',t:0,tx:0,ty:0,holder:-1,events:[],eid:0,hitAt:new Map(),players:Array.from({length:n},(_,id)=>{
  const angle=a+id*Math.PI*2/n;return {id,color:palette[id],x:Math.cos(angle)*154,y:Math.sin(angle)*154,vx:0,vy:0,face:1,score:0,cooldown:0,fallAt:null,grace:0,wobble:0,falls:0};
 })};
}
function start(s){if(s.phase!=='ready')return false;s.phase='play';return true;}
function event(s,type,p,more={}){
 s.events.push({id:++s.eid,type,player:p?.id,x:p?.x??0,y:p?.y??0,t:s.t,...more});
 if(s.events.length>65)s.events.shift();
}
function unit(x,y){const n=h(x,y);return n>1?[x/n,y/n]:[x,y];}
function respawn(s,p){
 // Opposite side to the current downhill tilt, centered away from immediate collisions.
 const d=h(s.tx,s.ty),a=d>.10?Math.atan2(-s.ty,-s.tx):(p.id*1.61+s.t*.13);
 let best=null;
 for(let i=0;i<8;i++){
  const q=a+i*Math.PI/4,x=Math.cos(q)*151,y=Math.sin(q)*151;
  const k=s.players.filter(o=>o.id!==p.id&&o.fallAt===null).reduce((z,o)=>Math.min(z,h(x-o.x,y-o.y)),1000);
  const value=k+Math.cos(i*Math.PI/4)*19;
  if(!best||value>best.value)best={x,y,value};
 }
 p.x=best.x;p.y=best.y;p.vx=p.vy=0;p.fallAt=null;p.grace=rules.grace;p.wobble=.26;
 event(s,'respawn',p);
}
function bot(s,p){
 const at=s.t+p.id*.52;
 const spot=[Math.cos(at*1.7+p.id)*24,Math.sin(at*1.7+p.id)*19];
 const [x,y]=unit((spot[0]-p.x)/59,(spot[1]-p.y)/59);
 const dash=h(p.x,p.y)>72&&h(p.x,p.y)<176&&Math.sin(at*2.31)>0.88;
 return {x:x*.84,y:y*.84,dash};
}
function tick(s,dt,commands=[],bots=false){
 if(s.phase!=='play')return;
 const step=cap(dt,0,1/24);s.t+=step;
 if(s.t>=rules.duration){s.t=rules.duration;s.phase='final';event(s,'final');return;}
 const awake=s.players.filter(p=>p.fallAt===null);
 const tx=cap(awake.reduce((v,p)=>v+p.x,0)/Math.max(1,awake.length)/rules.radius*rules.weightTiltGain,-.95,.95);
 const ty=cap(awake.reduce((v,p)=>v+p.y,0)/Math.max(1,awake.length)/rules.radius*rules.weightTiltGain,-.95,.95);
 const f=1-Math.exp(-rules.tiltResponse*step);s.tx+=(tx-s.tx)*f;s.ty+=(ty-s.ty)*f;
 for(const p of s.players){
  if(p.fallAt!==null){if(s.t-p.fallAt+1e-8>=rules.respawn)respawn(s,p);continue;}
  const c=commands[p.id]??(bots&&p.id>0?bot(s,p):{x:0,y:0});
  let [x,y]=unit(cap(Number(c.x)||0,-1,1),cap(Number(c.y)||0,-1,1));
  p.cooldown=Math.max(0,p.cooldown-step);p.grace=Math.max(0,p.grace-step);p.wobble=Math.max(0,p.wobble-step);
  if(Math.abs(x)>.12)p.face=x<0?-1:1;
  if(c.dash&&p.cooldown<=1e-8){
   const d=h(x,y);if(d<.1){x=p.face;y=0;}else{x/=d;y/=d;}
   p.vx+=x*rules.dashSpeed;p.vy+=y*rules.dashSpeed;p.cooldown=rules.dashCooldown;p.wobble=.21;event(s,'dash',p);
  }
  p.vx=(p.vx+(x*rules.accel+s.tx*rules.slopeAccel)*step)*Math.exp(-rules.friction*step);
  p.vy=(p.vy+(y*rules.accel+s.ty*rules.slopeAccel)*step)*Math.exp(-rules.friction*step);
  const speed=h(p.vx,p.vy),limit=p.cooldown>rules.dashCooldown-.28?rules.maxSpeed+100:rules.maxSpeed;
  if(speed>limit){p.vx*=limit/speed;p.vy*=limit/speed;}
  p.x+=p.vx*step;p.y+=p.vy*step;
 }
 for(let i=0;i<s.players.length;i++)for(let j=i+1;j<s.players.length;j++){
  const a=s.players[i],b=s.players[j];if(a.fallAt!==null||b.fallAt!==null||a.grace>0||b.grace>0)continue;
  const dx=b.x-a.x,dy=b.y-a.y,d=h(dx,dy),min=rules.bodyRadius*2;if(d>=min)continue;
  const nx=d>0.0001?dx/d:1,ny=d>0.0001?dy/d:0,sep=(min-d)*.5;
  a.x-=nx*sep;a.y-=ny*sep;b.x+=nx*sep;b.y+=ny*sep;
  const impact=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  if(impact>0){
   const grip=.83*impact;a.vx-=grip*nx;a.vy-=grip*ny;b.vx+=grip*nx;b.vy+=grip*ny;
   if(impact>32&&s.t-(s.hitAt.get(i+':'+j)??-1)>.16){
    s.hitAt.set(i+':'+j,s.t);a.wobble=b.wobble=.27;
    event(s,'bump',a,{other:j,x:(a.x+b.x)/2,y:(a.y+b.y)/2,strength:impact});
   }
  }
 }
 for(const p of s.players)if(p.fallAt===null&&h(p.x,p.y)>rules.radius+10){p.fallAt=s.t;p.falls++;p.grace=0;event(s,'fall',p);}
 const eligible=s.players.filter(p=>p.fallAt===null&&p.grace<=0).map(p=>({p,d:h(p.x,p.y)})).sort((a,b)=>a.d-b.d||a.p.id-b.p.id);
 const first=eligible[0],leaders=first?eligible.filter(a=>a.d<=first.d+rules.tieDistance):[];
 for(const a of leaders)a.p.score+=step*rules.pointsPerSecond/leaders.length;
 if((first?.p.id??-1)!==s.holder){s.holder=first?.p.id??-1;if(first)event(s,'cherry',first.p);}
}
function rank(s){
 const r=s.players.map(p=>({id:p.id,points:Math.floor(p.score+1e-6),falls:p.falls})).sort((a,b)=>b.points-a.points||a.id-b.id);
 return r.map(x=>({...x,place:1+r.filter(y=>y.points>x.points).length,seriesPoints:r.filter(y=>y.points<x.points).length}));
}
global.DessertPlatter={rules,palette,create,start,tick,rank,bot};
})(typeof window==='undefined'?globalThis:window);
