(function(global){
'use strict';
const rules=Object.freeze({speed:134,strafe:179,rotate:1.92,halfLength:76,halfDepth:32,edge:207,penaltyMs:950,finish:1550,comboCount:3});
const mode=(global.arcadeSeed||1)%3;
const gates=Object.freeze([
 {id:'double',type:'double',name:'DOBBELTDØRA',z:392,x:42,width:180,depth:27},
 {id:'kink',type:'kink',name:'KNEKKEN',z:785,x:-55,width:115,depth:31},
 {id:'revolve',type:'revolve',name:'SVINGDØRA',z:1228,x:31,width:120,depth:33,sway:37}
].map((g,i)=>Object.freeze({...g,x:mode===0?-g.x:g.x+(mode===2?[-18,23,-20][i]:0)})));
const cap=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function aperture(g,t){return {x:g.x+(g.sway??0)*Math.sin(t*1.47),width:g.width};}
function corners(s){
 const c=Math.cos(s.angle),n=Math.sin(s.angle);
 return [[-76,-32],[76,-32],[76,32],[-76,32]].map(([x,z])=>[s.x+x*c-z*n,s.z+x*n+z*c]);
}
function clipX(poly,lo,hi){
 const points=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  if(a[1]>=lo&&a[1]<=hi)points.push(a[0]);
  if(a[1]===b[1])continue;
  for(const cut of [lo,hi]){
   const f=(cut-a[1])/(b[1]-a[1]);if(f>=0&&f<=1)points.push(a[0]+f*(b[0]-a[0]));
  }
 }
 return points.length?[Math.min(...points),Math.max(...points)]:null;
}
function create(){return {phase:'ready',time:0,z:0,x:0,angle:0,penalty:0,clean:0,combo:0,events:[],nextId:0,visits:gates.map(()=>({contact:false,hit:false,done:false}))};}
function launch(s){if(s.phase!=='ready')return false;s.phase='run';return true;}
function emit(s,kind,g,more={}){s.events.push({id:++s.nextId,kind,gate:g?.id,x:s.x,z:g?.z??s.z,...more});}
function tick(s,dt,control={}){
 if(s.phase!=='run')return;
 dt=cap(dt,0,.05);s.time+=dt;s.z+=rules.speed*dt;
 s.angle=(s.angle+cap(Number(control.rotate)||0,-1,1)*rules.rotate*dt+Math.PI*4)%(Math.PI*2);
 const reach=Math.abs(Math.cos(s.angle))*rules.halfLength+Math.abs(Math.sin(s.angle))*rules.halfDepth;
 s.x=cap(s.x+cap(Number(control.move)||0,-1,1)*rules.strafe*dt,-rules.edge+reach,rules.edge-reach);
 const poly=corners(s),rear=Math.min(...poly.map(p=>p[1]));
 gates.forEach((g,i)=>{
  const v=s.visits[i];if(v.done)return;
  const lo=g.z-g.depth*.5,hi=g.z+g.depth*.5,p=clipX(poly,lo,hi);
  if(p){
   if(!v.contact){v.contact=true;emit(s,'entry',g);}
   const f=aperture(g,s.time);
   if(!v.hit&&(p[0]<f.x-f.width/2-.1||p[1]>f.x+f.width/2+.1)){
    v.hit=true;s.penalty+=rules.penaltyMs;s.combo=0;emit(s,'hit',g,{penalty:rules.penaltyMs});
   }
  }
  if(rear>hi){
   v.done=true;if(!v.hit){s.combo++;s.clean++;emit(s,'pass',g,{combo:s.combo});if(s.combo===rules.comboCount)emit(s,'combo',g);}
  }
 });
 if(s.z>=rules.finish){s.phase='finish';emit(s,'finish',null,{scoreMs:Math.round(s.time*1000)+s.penalty});}
}
global.SofaCourse={rules,gates,aperture,corners,clipX,create,launch,tick};
})(typeof window==='undefined'?globalThis:window);
