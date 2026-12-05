(function(global){
'use strict';
const rules=Object.freeze({tries:3,attemptMs:9000,recapMs:1750,firstStress:6,red:72,max:100,feedMs:345,settleMs:80});
const cap=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const choose=(i)=>i%5===4?3:2;
function game(count=4,random=Math.random){
 if(!Number.isInteger(count)||count<2||count>8)throw RangeError('2–8 spillere');
 return {phase:'ready',round:0,phaseAt:0,endAt:0,stress:0,burned:false,reason:'',last:0,events:[],id:0,rounds:[],players:Array.from({length:count},(_,slot)=>({slot,bank:0,pending:0,feeds:0,won:0,state:'open',feedAt:0})),random};
}
function event(s,t,now,more={}){s.events.push({id:++s.id,t,now,...more});if(s.events.length>75)s.events.shift();}
function begin(s,now){
 s.round++;s.phase='active';s.phaseAt=now;s.endAt=now+rules.attemptMs;s.stress=rules.firstStress;s.burned=false;s.reason='';s.warned=false;s.last=now;
 for(const p of s.players)Object.assign(p,{pending:0,feeds:0,won:0,state:'open',feedAt:now,botAt:now+350+s.random()*600,botNerve:47+s.random()*49,botWait:.22+s.random()*.68});
 event(s,'start',now,{round:s.round});
}
function end(s,now,reason){
 if(s.phase!=='active')return;
 s.phase='recap';s.phaseAt=now;s.endAt=now+rules.recapMs;s.reason=reason;s.burned=reason==='break';
 for(const p of s.players)if(p.state==='open'){p.pending=0;p.state='lost';}
 s.rounds.push(s.players.map(p=>p.won));
 event(s,reason==='break'?'overload':'stop',now,{reason});
}
function increase(s,delta,now){
 s.stress=cap(s.stress+delta,0,rules.max);
 if(s.stress>=rules.max)end(s,now,'break');
 else if(!s.warned&&s.stress>=rules.red){s.warned=true;event(s,'warning',now);}
}
function feed(s,slot,now){
 const p=s.players[slot];if(s.phase!=='active'||now>=s.endAt||!p||p.state!=='open'||now<p.feedAt)return false;
 p.feedAt=now+rules.feedMs;const n=choose(p.feeds++);p.pending+=n;
 event(s,'feed',now,{slot,amount:n});
 increase(s,1.10*Math.pow(4/s.players.length,.82),now);
 return true;
}
function print(s,slot,now){
 const p=s.players[slot];if(s.phase!=='active'||now>=s.endAt||!p||p.state!=='open'||!p.pending)return false;
 const n=p.pending;p.pending=0;p.bank+=n;p.won=n;p.state='banked';
 event(s,'print',now,{slot,amount:n});
 increase(s,19*Math.pow(4/s.players.length,.66),now);
 if(s.phase==='active'&&s.players.every(x=>x.state==='banked'))end(s,now,'all');
 return true;
}
function tick(s,now,localBots=false){
 if(s.phase==='recap'&&now>=s.endAt){
  if(s.round===rules.tries){s.phase='final';s.phaseAt=now;s.endAt=0;event(s,'final',now);}
  else begin(s,now);
  return;
 }
 if(s.phase!=='active')return;
 if(now>=s.endAt){end(s,now,'timeout');return;}
 const elapsed=cap(now-s.last,0,250)/1000;s.last=now;
 increase(s,elapsed*(4.8+(s.round-1)*.52),now);
 if(!localBots||s.phase!=='active')return;
 const progress=(now-s.phaseAt)/rules.attemptMs;
 for(const p of s.players.slice(1)){
  if(s.phase!=='active'||p.state!=='open'||now<p.botAt)continue;
  if(p.pending>=4&&(s.stress>p.botNerve||(progress>p.botWait&&s.random()<.37)))print(s,p.slot,now);
  else{feed(s,p.slot,now);p.botAt=now+520+s.random()*570;}
 }
}
function ranking(s){
 const rows=s.players.map(p=>({slot:p.slot,bank:p.bank})).sort((a,b)=>b.bank-a.bank||a.slot-b.slot);
 for(const p of rows){p.place=1+rows.filter(q=>q.bank>p.bank).length;p.seriesPoints=rows.filter(q=>q.bank<p.bank).length;}
 return rows;
}
global.PantRound={rules,game,begin,feed,print,tick,ranking};
})(typeof window==='undefined'?globalThis:window);
