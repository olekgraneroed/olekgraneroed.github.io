(function(root){
'use strict';
const rules=Object.freeze({planMs:8000,maxRotated:2,rotationDeg:45,reach:155,travelSpeed:324,tipDelay:.24,maxBranch:2,canFlySec:1.08,boardWidth:540,boardHeight:380});
const mode=(root.arcadeSeed||1)%3;
const layout=Object.freeze([
 [92,56,132,7,90], [386,55,152,8,90], [122,143,158,9,90],
 [363,150,146,8,90], [196,229,164,9,90], [420,237,148,8,90],
 [108,319,160,8,90], [352,320,178,10,90], [253,81,108,6,90]
].map(([x,y,span,count,angle],id)=>Object.freeze({id,x:mode===0?540-x:x+(mode===2?(id%3-1)*8:0),y,span,count,angle})));
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=d=>((d%360)+360)%360;
const rad=d=>d*Math.PI/180;
function plan(source=layout){return {racks:source.map(r=>({...r})),selected:source[0].id,touched:new Set(),locked:false};}
function select(p,id){if(p.locked||!Number.isInteger(id)||!p.racks.some(x=>x.id===id))return false;p.selected=id;return true;}
function rotate(p,dir){
 if(p.locked||![-1,1].includes(dir))return false;
 const r=p.racks.find(q=>q.id===p.selected);
 if(!r||!p.touched.has(r.id)&&p.touched.size>=rules.maxRotated)return false;
 p.touched.add(r.id);r.angle=wrap(r.angle+dir*rules.rotationDeg);return true;
}
function contacts(r,racks){
 const q=rad(r.angle),ux=Math.cos(q),uy=Math.sin(q);
 return racks.filter(t=>t.id!==r.id).map(t=>{
  const dx=t.x-r.x,dy=t.y-r.y,forward=dx*ux+dy*uy,side=Math.abs(-dx*uy+dy*ux);
  const sideLimit=r.span*.31+t.span*.19*(.55+.45*Math.abs(Math.cos(rad(t.angle-r.angle))));
  return {id:t.id,forward,side,sideLimit,priority:forward+.44*side};
 }).filter(c=>c.forward>=35&&c.forward<=rules.reach&&c.side<=c.sideLimit).sort((a,b)=>a.priority-b.priority||a.id-b.id);
}
function canSeed(shelf,i){return ((shelf+13)*83492791+ (i+6)*297121507)>>>0;}
function canMotion(shelf,idx,age){
 const k=canSeed(shelf.id,idx),n=(k%173)/173,m=((k>>>8)%149)/149;const a=rad(shelf.angle),ax=Math.sin(a),ay=-Math.cos(a);
 const off=((idx+.5)/shelf.count-.5)*shelf.span*.88,f=age<=0?0:1-Math.pow(1-cap(age/rules.canFlySec,0,1),2);
 const fly=(44+n*61)*f,sway=(m-.5)*113*f,bounce=Math.max(0,Math.sin(Math.PI*cap(age/(.70+n*.29),0,1))*(12+n*29));
 return {x:cap(shelf.x+ax*(off+sway)+Math.cos(a)*fly,10,rules.boardWidth-10),y:cap(shelf.y+ay*(off+sway)+Math.sin(a)*fly,10,rules.boardHeight-10)-bounce,spin:age<0?0:f*(1.1+m*4.8),side:age>0.16};
}
function simulate(p){
 const racks=p.racks.map(r=>({...r}));p.locked=true;
 const queue=[{id:p.selected,at:0,from:null}],fall=new Set(),events=[];
 while(queue.length){
  queue.sort((a,b)=>a.at-b.at||a.id-b.id||((a.from??-1)-(b.from??-1)));
  const e=queue.shift();if(fall.has(e.id))continue;
  const r=racks.find(q=>q.id===e.id);if(!r)continue;
  fall.add(e.id);events.push({...e,count:r.count,angle:r.angle,x:r.x,y:r.y});
  for(const c of contacts(r,racks).filter(c=>!fall.has(c.id)).slice(0,rules.maxBranch)){
   queue.push({id:c.id,at:e.at+rules.tipDelay+c.forward/rules.travelSpeed,from:r.id});
  }
 }
 return {racks,events,total:events.reduce((a,b)=>a+b.count,0),duration:(events.at(-1)?.at??0)+rules.canFlySec+.18};
}
function bot(seed=9635){
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const tries=[];
 for(let n=0;n<20;n++){
  const q=plan();
  for(let i=0;i<2;i++){select(q,Math.floor(rnd()*layout.length));const d=rnd()<.5?-1:1;for(let j=0,t=Math.floor(rnd()*3);j<=t;j++)rotate(q,d);}
  select(q,Math.floor(rnd()*layout.length));tries.push(simulate(q));
 }
 tries.sort((a,b)=>b.total-a.total);return tries[3];
}
root.LapskausChain={rules,layout,plan,select,rotate,contacts,simulate,canMotion,bot};
})(typeof window==='undefined'?globalThis:window);
