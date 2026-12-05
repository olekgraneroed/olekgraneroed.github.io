'use strict';
const $=s=>document.querySelector(s), screen=$('#screen'), notice=$('#notice');
const origin=location.hostname==='olekgraneroed.github.io'?'https://ekstra-joker-nord-studio.lonecaramel2.chatgpt.site':'';
const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initial=screen.innerHTML, norm=s=>String(s??'').toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,'').slice(0,5);
let ses=null,state=null,offset=0,signature='',selectedRisk=false,last=null,sending=false,requesting=false,epoch=0,networkErrors=0;
let sound=true, audio;
try{ses=JSON.parse(sessionStorage.getItem('studio-session')||'null');sound=localStorage.getItem('studio-sound')!=='off';}catch{}
const serverNow=()=>Date.now()+offset, clicked=(act,text,cls='secondary',disabled=false)=>'<button type="button" class="'+cls+'" data-act="'+act+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
function displaySound(){const b=$('#sound');b.textContent=sound?'Lyd på':'Lyd av';b.setAttribute('aria-pressed',String(sound));}
function power(){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
function sting(kind){if(!sound||!audio||audio.state!=='running')return;const notes=({lock:[330,520],on:[260,389,520],win:[392,493,587,784],bad:[310,242,162],final:[440,554,659,880,1046]})[kind]||[];
notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.095;o.type=kind==='bad'?'triangle':'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.13,t+.013);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.202);});}
displaySound();
$('#sound').onclick=()=>{sound=!sound;try{localStorage.setItem('studio-sound',sound?'on':'off');}catch{}displaySound();power();if(sound)sting('lock');};
const fb=$('#full');if(!document.documentElement.requestFullscreen)fb.hidden=true;else fb.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{msg('Fullskjerm er ikke tilgjengelig i denne nettleseren.');}};
document.addEventListener('fullscreenchange',()=>{fb.textContent=document.fullscreenElement?'Avslutt':'Fullskjerm';});
function msg(s=''){if(notice.textContent!==s)notice.textContent=s;}
function persist(){try{if(ses)sessionStorage.setItem('studio-session',JSON.stringify(ses));else sessionStorage.removeItem('studio-session');}catch{}}
function launch(remember=''){const code=norm(new URL(location.href).searchParams.get('rom'));$('#code').value=code;$('#nick').value=remember;$('#entry').onsubmit=e=>{
 e.preventDefault();power();const act=e.submitter?.value||(norm($('#code').value)?'join':'create');const name=$('#nick').value.trim(),room=norm($('#code').value);
 if(!name){msg('Skriv inn et spillernavn.');return;}
 if(act==='join'&&room.length!==5){msg('Skriv den fem tegn lange romkoden.');return;}
 actNow(act,{name,code:room});
};}
function setState(s,started){if(state&&s.now<state.now)return;
 offset=s.now-(started+Date.now())/2;
 if(!last||s.phase!==last.phase||s.index!==last.index||s.match!==last.match){
  selectedRisk=false;
  if(s.phase==='play')sting('on');
  if(s.phase==='reveal')sting((s.results?.[s.who]?.delta??0)>0?'win':'bad');
  if(s.phase==='done')sting('final');
  last={phase:s.phase,index:s.index,match:s.match};
 }
 state=s;render();}
async function api(action,data){
 const started=Date.now(), e=epoch;
 const payload={code:ses?.code,token:ses?.token,index:state?.index,match:state?.match,...data,action};
 const res=await fetch(origin+'/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(7000)});
 let out;try{out=await res.json();}catch{throw new Error('Studioet svarer ikke. Prøv igjen.');}
 if(e!==epoch)return;
 if(!res.ok)throw Object.assign(new Error(out.error||'Studioet svarer ikke.'),{status:res.status});
 if(out.token){ses={code:out.state.code,token:out.token};persist();signature='';}
 if(out.state)setState(out.state,started);
}
async function actNow(act,data={}){
 if(sending)return;sending=true;msg('');
 if(!ses&&$('#entry'))for(const b of $('#entry').querySelectorAll('button'))b.disabled=true;
 try{await api(act,data);if(act==='vote')sting('lock');}
 catch(e){msg(e.message||'Mistet kontakten med studioet. Prøv igjen.');}
 finally{sending=false;if($('#entry'))for(const b of $('#entry').querySelectorAll('button'))b.disabled=false;}
}
async function poll(){if(!ses||sending||requesting)return;requesting=true;
 try{await api('state',{});if(networkErrors){networkErrors=0;msg('');}}
 catch(e){if(e.status===403||e.status===404){exit(false);msg('Rommet er ikke lenger tilgjengelig. Opprett et nytt eller be om en ny kode.');}
 else if(++networkErrors>=3)msg('Mistet kontakten med studioet. Kobler til igjen …');}
 finally{requesting=false;}}
function exit(useName=true){const name=useName&&state?state.players[state.who]?.name:'';epoch++;state=null;last=null;ses=null;signature='';persist();screen.innerHTML=initial;launch(name);msg('');}
function ranked(s){return s.players.map((p,i)=>({...p,slot:i})).sort((a,b)=>b.score-a.score||a.slot-b.slot);}
function scores(s){
 const over=s.phase==='reveal'||s.phase==='done';
 const rows=ranked(s).map(p=>{
 const mine=p.slot===s.who, d=s.results?.[p.slot], status=over?d?.flag:(s.phase==='play'?(p.locked?'Har låst':'Tenker …'):(p.slot===0?'Vert':p.bot?'Robot':'Klar'));
 return '<li><span class="avatar" aria-hidden="true">'+safe([...p.name][0])+'</span><span class="who">'+safe(p.name)+(mine?' (du)':'')+'<small>'+safe(status||'')+'</small></span><span class="value">'+p.score+(over&&d?.delta?'<small class="'+(d.delta<0?'loss':'')+'">'+(d.delta>0?'+':'')+d.delta+'</small>':'')+'</span></li>';
 }).join('');
 return '<aside class="panel score"><p class="kicker">STUDIO '+safe(s.code)+'</p><h2>'+(s.phase==='lobby'?'På gjestelista':'Poengtavla')+'</h2><ul class="scores">'+rows+'</ul>'+clicked('exit','Forlat studio','mini exit')+'</aside>';
}
function frame(html){const f=document.activeElement, had=screen.contains(f), act=f?.dataset?.act;screen.innerHTML=html;if(had&&act)screen.querySelector('[data-act="'+act+'"]:not(:disabled)')?.focus({preventScroll:true});}
function render(){
 const s=state;if(!s)return;
 const r=s.round, now=serverNow(), waiting=s.phase==='play'&&now<s.opened, canRisk=s.index===5&&r?.doubleUntil>now, stop=s.phase==='play'&&r?.goAt!=null&&now<r.goAt;
 const expired=s.phase==='play'&&now>=s.until;
 const over=s.phase==='reveal', me=s.players[s.who], locked=me?.locked;
 const stamp=JSON.stringify([s.phase,s.match,s.index,s.players,s.pick,r?.props,waiting,expired,canRisk,stop]);
 if(stamp!==signature){
 signature=stamp;
 let content='';
 if(s.phase==='lobby'){
 const invited=clicked('copy','Kopier invitasjonslenke','secondary');
 content='<p class="kicker">VENTER PÅ SENDING</p><h2>Studioet er åpent</h2><p class="stage-txt">Be vennene åpne spillet og skrive inn koden, eller send dem lenken.</p><p class="lobby-code">'+safe(s.code)+'</p><div class="row-actions">'+invited+(s.host?clicked('bot','Legg til robot','secondary',s.players.length>=8):'')+'</div><div class="row-actions">'+(s.host?clicked('start','Gå på lufta','primary',s.players.length<2):'<span class="badge">Verten starter sendinga</span>')+'</div>';
 }else if(s.phase==='done'){
 const list=ranked(s), best=list[0].score, names=list.filter(x=>x.score===best).map(x=>safe(x.name));
 content='<p class="kicker">SENDINGA ER OVER</p><h2>'+(names.length>1?'Delt seier!':'Og kveldens Joker er …')+'</h2><p class="winner">'+names.join(' · ')+'</p><p class="stage-txt">'+best+' poeng og en imaginær termos uten lokk.</p><div class="row-actions">'+(s.host?clicked('again','Spill igjen','primary'):'<span class="badge">Verten kan starte på nytt</span>')+'</div>';
 }else{
 const dots='<div class="dots" aria-label="Runde '+(s.index+1)+' av '+s.total+'">'+Array.from({length:s.total},(_,i)=>'<span class="'+(i===s.index?'now':i<s.index?'past':'')+'"></span>').join('')+'</div>';
 const props=r.props.map(p=>'<span class="prop">'+safe(p)+'</span>').join('');
 const buttons=r.options.map((opt,i)=>{
 const correct=over&&(i===r.answer||s.minority?.includes(i));
 const c='pick'+(i===s.pick?' selected':'')+(correct?' correct':'')+(!over&&r.goAt!=null?(stop?' wait':' go'):'');
 const label=r.goAt!=null&&!over?(waiting?'Snart …':stop?'VENT …':'TRYKK!'):safe(opt);
 return clicked('pick'+i,label+(over&&s.index===2?'<small> · '+s.counts[i]+'</small>':''),c,over||locked||waiting||expired);
 }).join('');
 const toggle=s.index===5&&!over&&canRisk&&!locked?'<div class="risk"><input id="risk" type="checkbox" '+(selectedRisk?'checked':'')+'><label for="risk">Dobbel sjanse (+250 / −120)</label></div>':'';
 const next=over?(s.host?'<div class="row-actions">'+clicked('next',s.index===s.total-1?'Vis vinner':'Neste runde','primary')+'</div>':'<p class="note">Vent på at verten går videre.</p>'):'';
 const detail=over?'<p class="note">'+safe(r.detail)+'</p>':(locked?'<p class="note">Valget ditt er låst.</p>':'');
 content=(over?'':'<div class="timer" aria-hidden="true"><i id="bar"></i></div>')+'<p class="kicker">RUNDE '+(s.index+1)+' / '+s.total+' · '+safe(r.tag)+'</p>'+dots+'<h2>'+safe(r.title)+'</h2><p class="stage-txt">'+safe(r.intro)+'</p>'+(props?'<div class="props">'+props+'</div>':'')+'<div class="answers" style="--cols:'+r.options.length+'">'+buttons+'</div>'+toggle+detail+next+(over?'':'<p class="timer-read" id="timer"></p>');
 }
 frame('<div class="screen-grid"><section class="panel stage">'+content+'</section>'+scores(s)+'</div>');
 const box=$('#risk');if(box)box.onchange=()=>{selectedRisk=box.checked;};else if(!canRisk)selectedRisk=false;
 }
 if(s.phase==='play'){
 const remaining=Math.max(0,s.until-now), timer=$('#timer'), bar=$('#bar');
 if(bar)bar.style.transform='scaleX('+Math.min(1,remaining/(s.until-s.opened))+')';
 if(timer)timer.textContent=waiting?'Går på lufta om '+Math.ceil((s.opened-now)/1000)+' …':expired?'Regner ut poeng …':Math.ceil(remaining/1000)+' s igjen';
 }
}
screen.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled||!state)return;
 power();const act=b.dataset.act;
 if(act==='copy'){
  const u=new URL(location.href);u.search='';u.searchParams.set('rom',state.code);
  try{await navigator.clipboard.writeText(u.href);msg('Invitasjonslenka er kopiert.');}
  catch{msg('Del lenka: '+u.href);}
 }else if(act==='exit'){exit();}else if(act.startsWith('pick')){await actNow('vote',{choice:Number(act.slice(4)),risk:selectedRisk});}else await actNow(act);
});
document.addEventListener('keydown',e=>{
 if(!state||state.phase!=='play'||e.repeat||/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)||!/^[123]$/.test(e.key))return;
 const b=screen.querySelector('[data-act="pick'+(Number(e.key)-1)+'"]');if(b&&!b.disabled){e.preventDefault();b.click();}
});
const invite=norm(new URL(location.href).searchParams.get('rom'));if(invite&&ses?.code!==invite){ses=null;persist();}
launch();poll();setInterval(poll,680);setInterval(()=>{if(state?.phase==='play')render();},90);
