(function(root){
'use strict';
const RULES=Object.freeze({departures:4,publicMs:3900,privateMs:4600,revealMs:2600,types:['normal','gold','cargo']});
function create(count=4,rng=Math.random){
 if(!Number.isInteger(count)||count<2||count>8)throw RangeError('2–8 spillere');
 return {phase:'ready',round:0,at:0,due:0,players:Array.from({length:count},(_,id)=>({id,floor:0,bluff:null,pick:null})),last:null,history:[],rng};
}
function set(s,p,at,delay){s.phase=p;s.at=at;s.due=delay?at+delay:0;}
function valid(i){return Number.isInteger(i)&&i>=0&&i<=2;}
function begin(s,at){
 if(s.phase==='public'||s.phase==='private')return false;
 if(s.round===RULES.departures){set(s,'final',at,0);return false;}
 s.round++;s.last=null;
 for(const p of s.players){p.bluff=null;p.pick=null;p.plan=null;p.wanderAt=at+570+s.rng()*1550;}
 set(s,'public',at,RULES.publicMs);return true;
}
function bluff(s,id,i,at){
 const p=s.players[id];
 if(s.phase!=='public'||at>=s.due||!p||!valid(i))return false;
 p.bluff=i;return true;
}
function lock(s,id,i,at){
 const p=s.players[id];
 if(s.phase!=='private'||at>=s.due||!p||p.pick!==null||!valid(i))return false;
 p.pick=i;return true;
}
function payoff(i,count){return i===0?2:i===1&&count===1?6:i===2&&count===2?4:0;}
function reveal(s,at){
 const rows=s.players.map(p=>({id:p.id,pick:valid(p.pick)?p.pick:0}));
 const counts=[0,0,0];for(const p of rows)counts[p.pick]++;
 const gains=counts.map((n,i)=>n?payoff(i,n):0);
 for(const p of rows){p.gain=gains[p.pick];s.players[p.id].floor+=p.gain;p.floor=s.players[p.id].floor;}
 s.last={round:s.round,counts,gains,players:rows};
 s.history.push(s.last);
 set(s,'reveal',at,RULES.revealMs);
}
function chooseBot(s,p,at){
 // The bot hears the public declarations, not anyone's private ticket.
 const announced=[0,0,0];
 for(const q of s.players)if(q.id!==p.id&&valid(q.bluff))announced[q.bluff]++;
 const neutral=[.4,.28,.32],wanted=neutral.map((w,i)=>w+s.rng()*.42+(p.bluff===i?.02:0));
 wanted[1]+=announced[1]===0?.28:announced[1]>=2?-.36:-.10;
 wanted[2]+=announced[2]===1?.26:announced[2]>=2?-.30:0;
 let best=0;for(let i=1;i<3;i++)if(wanted[i]>wanted[best])best=i;
 lock(s,p.id,best,at);
}
function tick(s,at,bots=false){
 if(s.phase==='public'){
  if(at>=s.due){set(s,'private',at,RULES.privateMs);for(const p of s.players)p.botPickAt=at+540+s.rng()*2600;}
  else if(bots)for(const p of s.players.slice(1))if(at>=p.wanderAt){
   p.wanderAt=at+740+s.rng()*1520;bluff(s,p.id,Math.floor(s.rng()*3),at);
  }
 }else if(s.phase==='private'){
  if(at>=s.due){reveal(s,at);return;}
  if(bots)for(const p of s.players.slice(1))if(p.pick===null&&at>=p.botPickAt)chooseBot(s,p,at);
 }else if(s.phase==='reveal'&&at>=s.due)begin(s,at);
}
function snapshot(s,id){
 const result=s.phase==='reveal'||s.phase==='final'?s.last:null;
 return {phase:s.phase,round:s.round,at:s.at,due:s.due,players:s.players.map(p=>({id:p.id,floor:p.floor,bluff:p.bluff})),yourChoice:s.players[id]?.pick??null,result};
}
function rank(s){
 const rows=s.players.map(({id,floor})=>({id,floor})).sort((a,b)=>b.floor-a.floor||a.id-b.id);
 return rows.map(x=>({...x,place:1+rows.filter(y=>y.floor>x.floor).length,seriesPoints:rows.filter(y=>y.floor<x.floor).length}));
}
root.LiftRound={RULES,create,begin,bluff,lock,tick,payoff,snapshot,rank};
})(typeof window==='undefined'?globalThis:window);
