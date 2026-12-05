(function(global){
'use strict';
const rules=Object.freeze({takeCount:4,takeMs:6150,revealMs:2300,pauseMs:950,move:238,depthSpeed:125,jump:496,gravity:1070,faceMax:100,centerMax:30});
const frames=Object.freeze([
 {x:173,y:207,w:516,h:343},
 {x:617,y:187,w:472,h:348},
 {x:312,y:173,w:650,h:381},
 {x:438,y:157,w:401,h:367}
]);
const platforms=Object.freeze([
 {id:'washer-1',art:'washer',x:274,y:421,w:145,h:148,depth:568,top:434,minX:294,maxX:399,minY:496,maxY:564},
 {id:'washer-2',art:'washer',x:579,y:397,w:143,h:178,depth:574,top:414,minX:597,maxX:702,minY:501,maxY:574},
 {id:'podium',art:'podium',x:826,y:485,w:151,h:91,depth:580,top:502,minX:842,maxX:966,minY:513,maxY:581}
]);
const cap=(v,a,b)=>Math.min(b,Math.max(a,v));
function create(){return {phase:'ready',shot:0,start:0,due:0,last:0,pictures:[],event:0,best:null};}
function begin(s,at){s.phase='aim';s.start=at;s.due=at+rules.takeMs;}
function next(s,at){
 if(s.shot===rules.takeCount){s.phase='final';s.due=0;}else begin(s,at);
}
function roomPosition(p,move,depth,jump,dt){
 p.x=cap(p.x+cap(move,-1,1)*rules.move*dt,120,1160);
 p.y=cap(p.y+cap(depth,-1,1)*rules.depthSpeed*dt,478,584);
 let floor=0;
 for(const f of platforms)if(p.x>=f.minX&&p.x<=f.maxX&&p.y>=f.minY&&p.y<=f.maxY)floor=Math.max(floor,Math.max(0,p.y-f.top));
 const grounded=p.v<=0&&(p.lift<=.4||Math.abs(p.lift-floor)<1.4&&floor>0||p.stand&&floor>0&&floor>p.lift);
 let landed=false;
 if(jump&&grounded){p.v=rules.jump;p.stand=false;}
 const before=p.lift;p.v-=rules.gravity*dt;p.lift+=p.v*dt;
 if(p.v<=0&&p.lift<=floor&&before>=floor-.8){landed=!grounded;p.lift=floor;p.v=0;p.stand=true;}
 else if(p.lift<=0){landed=!grounded;p.lift=0;p.v=0;p.stand=true;}
 else p.stand=false;
 return landed;
}
const inside=(f,x,y)=>x>=f.x&&y>=f.y&&x<f.x+f.w&&y<f.y+f.h;
function samplePoints(f){
 const p=[];
 for(let y=-4;y<=4;y++)for(let x=-5;x<=5;x++){
  const dx=x/5,dy=y/4;
  if(dx*dx+dy*dy<=1)p.push([f.cx+dx*f.rx,f.cy+dy*f.ry]);
 }
 return p;
}
function score(frame,layer,sampleAlpha){
 function value(a,x,y){
  if(!inside(a,x,y))return false;
  return sampleAlpha?sampleAlpha(a,x,y):true;
 }
 return layer.flatMap((a,i)=>{
  if(!a.face||a.slot===undefined)return [];
  const points=samplePoints(a.face), seen=points.filter(([x,y])=>inside(frame,x,y)&&value(a,x,y)&&!layer.slice(i+1).some(b=>value(b,x,y)));
  const ratio=seen.length/points.length;
  const nx=(a.face.cx-(frame.x+frame.w/2))/(frame.w/2),ny=(a.face.cy-(frame.y+frame.h/2))/(frame.h/2);
  const base=Math.round(rules.faceMax*ratio),center=Math.round(rules.centerMax*ratio*cap(1-Math.hypot(nx,ny),0,1));
  return [{slot:a.slot,visible:Math.round(ratio*100),base,center,points:base+center}];
 }).sort((a,b)=>a.slot-b.slot);
}
function record(s,at,points,frame){
 if(s.phase!=='aim'||at<s.due)return null;
 const pic={id:++s.event,slot:s.shot,points,frame,quality:points.reduce((sum,p)=>sum+p.points,0)};
 s.pictures.push(pic);if(!s.best||pic.quality>s.best.quality)s.best=pic;
 s.phase='review';s.shot++;s.due=at+rules.pauseMs;
 return pic;
}
function rank(s,slots){
 const out=Array.from({length:slots},(_,slot)=>({slot,points:s.pictures.reduce((a,p)=>a+(p.points.find(x=>x.slot===slot)?.points??0),0)}));
 out.sort((a,b)=>b.points-a.points||a.slot-b.slot);
 return out.map(x=>({...x,place:1+out.filter(y=>y.points>x.points).length,seriesPoints:out.filter(y=>y.points<x.points).length}));
}
global.PhotoRound={rules,frames,platforms,create,begin,next,record,rank,roomPosition,samplePoints,score};
})(typeof window==='undefined'?globalThis:window);
