(function(root){
'use strict';
const rules=Object.freeze({perfectMs:42,goodMs:95,perfectP:100,goodP:65,comboStep:6,maxBonus:30,cooldownMs:78});
function player(chart){return {chart,done:new Map(),score:0,combo:0,best:0,hit:0,perfect:0,good:0,miss:0,lastTap:-Infinity};}
function award(s,n,ms){
 const d=ms-n.atMs,perfect=Math.abs(d)<=rules.perfectMs;
 s.combo++;s.best=Math.max(s.best,s.combo);s.hit++;
 if(perfect)s.perfect++;else s.good++;
 const bonus=Math.min(rules.maxBonus,Math.floor((s.combo-1)/rules.comboStep)*5);
 const pts=(perfect?rules.perfectP:rules.goodP)+bonus;
 s.score+=pts;
 const r={kind:perfect?'perfect':'good',offset:d,points:pts,note:n.id,combo:s.combo};
 s.done.set(n.id,r);return r;
}
function tap(s,at,delay=0){
 if(!Number.isFinite(at)||at<0||at>s.chart.durationMs||at-s.lastTap<rules.cooldownMs)return null;
 s.lastTap=at;
 const normalized=at-(Number.isFinite(delay)?Math.max(-200,Math.min(200,delay)):0);
 let best=null;
 for(const n of s.chart.notes){
  const d=Math.abs(n.atMs-normalized);
  if(d>rules.goodMs||s.done.has(n.id))continue;
  if(!best||d<best.d||d===best.d&&n.atMs<best.n.atMs)best={d,n};
 }
 if(best)return award(s,best.n,normalized);
 s.combo=0;return {kind:'air',points:0,combo:0};
}
function expire(s,at,delay=0){
 let out=[];
 for(const n of s.chart.notes){
  if(!s.done.has(n.id)&&n.atMs+rules.goodMs+Math.max(0,Math.min(200,delay))<at){
   s.combo=0;s.miss++;const r={kind:'miss',points:0,note:n.id,combo:0};s.done.set(n.id,r);out.push(r);
  }
 }
 return out;
}
function bot(chart,skill,seed){
 const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 return chart.notes.flatMap(n=>r()>.96-skill*.0012?[]:[Math.round(n.atMs+(2*r()-1)*(skill+(n.break?25:0)))]).sort((a,b)=>a-b);
}
function rank(players){
 const a=players.map((p,i)=>({id:i,score:p.score,best:p.best})).sort((a,b)=>b.score-a.score||a.id-b.id);
 return a.map(p=>({...p,place:1+a.filter(q=>q.score>p.score).length,seriesPoints:a.filter(q=>q.score<p.score).length}));
}
root.DJRhythm={rules,player,tap,expire,bot,rank};
})(typeof window==='undefined'?globalThis:window);
