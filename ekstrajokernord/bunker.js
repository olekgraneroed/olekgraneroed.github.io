'use strict';
const $=s=>document.querySelector(s), screen=$('#screen'), notice=$('#notice');
const remote=location.hostname==='olekgraneroed.github.io';
const origin=remote?'https://ekstra-joker-nord-studio.lonecaramel2.chatgpt.site':'';
if(remote)$('#classic').href='klassisk.html';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initial=screen.innerHTML, norm=s=>String(s??'').toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,'').slice(0,5);
const icons=['telefon','sokk','bucket','joker','vott','tran'];
const iconNames=['Telefon','Sokk','Bøtte','Joker','Vott','Tran'];
const moves=['Vri','Dytt','Vreng bøtta','Brekk'];
const money=new Intl.NumberFormat('nb-NO',{maximumFractionDigits:0});
const amt=n=>money.format(n)+' kr';
const delta=n=>(n>0?'+':'')+amt(n);
const iconsvg=(id,label='')=>'<svg class="icon" '+(label?'aria-label="'+esc(label)+'" role="img"':'aria-hidden="true"')+'><use href="bunker-props.svg#'+id+'"/></svg>';
const button=(act,label,style='neutral',disabled=false,extra='')=>'<button class="'+style+'" data-act="'+act+'" type="button" '+(disabled?'disabled ':'')+extra+'>'+label+'</button>';
let session=null, state=null, signature='', offset=0, busy=false, fetching=false, stamp=0, errors=0;
let avatar=0, opts={}, phaseKey='', sound=true,audio;
try{session=JSON.parse(sessionStorage.getItem('bunker-v2')||'null');sound=localStorage.getItem('bunker-sound')!=='off';avatar=Number(localStorage.getItem('bunker-avatar'))||0;}catch{}
function noticeMe(s=''){if(notice.textContent!==s)notice.textContent=s;}
function pers(){try{if(session)sessionStorage.setItem('bunker-v2',JSON.stringify(session));else sessionStorage.removeItem('bunker-v2');}catch{}}
function audioStart(){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
function tone(key){if(!sound||audio?.state!=='running')return;const seq={
 phone:[[0,380,.12],[0,520,.12],[.19,380,.12],[.19,520,.12],[.59,380,.12],[.59,520,.12],[.78,380,.12],[.78,520,.12]],
 draw:[[0,217,.07],[.11,277,.07],[.22,346,.07],[.33,465,.07]],
 result:[[0,392,.16],[.12,493,.16],[.23,660,.33]],flip:[[0,240,.16],[.11,183,.19],[.26,93,.33]],
 done:[[0,260,.18],[.13,392,.18],[.26,523,.19],[.39,660,.32]],click:[[0,440,.07],[.065,610,.085]]
 }[key]||[];
 for(const [at,hz,len]of seq){
 const t=audio.currentTime+at,o=audio.createOscillator(),g=audio.createGain();o.type=key==='phone'?'triangle':'sine';o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.07,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+len+.015);
 }}
function soundText(){const b=$('#sound');b.textContent=sound?'Lyd på':'Lyd av';b.setAttribute('aria-pressed',String(sound));}
soundText();
$('#sound').onclick=()=>{sound=!sound;try{localStorage.setItem('bunker-sound',sound?'on':'off');}catch{}soundText();audioStart();tone('click');};
const full=$('#full');if(!document.documentElement.requestFullscreen)full.hidden=true;else full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{noticeMe('Fullskjerm er ikke tilgjengelig her.');}};
document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement?'Avslutt':'Fullskjerm';});
function figures(){const box=$('#figurines');if(!box)return;box.innerHTML=icons.map((x,i)=>button('avatar'+i,iconsvg(x),'figure',false,'aria-label="'+iconNames[i]+'" aria-pressed="'+(avatar===i)+'"')).join('');}
function launch(n=''){const room=norm(new URL(location.href).searchParams.get('rom'));$('#code').value=room;$('#nick').value=n;figures();
 $('#entry').onsubmit=e=>{e.preventDefault();audioStart();const act=e.submitter?.value||(norm($('#code').value)?'join':'create'),code=norm($('#code').value),name=$('#nick').value.trim();
 if(!name){noticeMe('Skriv et spillernavn.');return;}if(act==='join'&&code.length!==5){noticeMe('Skriv inn hele romkoden.');return;}
 actNow(act,{name,avatar,code});};}
function receive(s,sent){if(state&&s.now<state.now)return;offset=s.now-(sent+Date.now())/2;
 const k=[s.phase,s.turn,s.match].join('|');if(phaseKey!==k){
  const old=state?.phase;phaseKey=k;opts={rule:0,signal:0,move:null,stake:1,line:0};signature='';
  if(old&&['phone','draw','result','done'].includes(s.phase))tone(s.phase==='result'&&s.round.flip?'flip':s.phase);
  }
 state=s;render();}
async function request(action,data={}){
 const sent=Date.now(), generation=stamp;
 const res=await fetch(origin+'/api/bunker',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:session?.code,token:session?.token,turn:state?.turn,match:state?.match,...data,action}),signal:AbortSignal.timeout(7800)});
 let v;try{v=await res.json();}catch{throw new Error('Studioet svarer ikke. Prøv igjen.');}
 if(generation!==stamp)return;
 if(!res.ok)throw Object.assign(new Error(v.error||'Prøv igjen.'),{status:res.status});
 if(v.token){session={code:v.state.code,token:v.token};pers();signature='';}
 receive(v.state,sent);}
async function actNow(action,data={}){
 if(busy)return;busy=true;noticeMe('');
 if($('#entry'))$('#entry').querySelectorAll('button').forEach(b=>b.disabled=true);
 try{await request(action,data);if(['rule','bet','loan'].includes(action))tone('click');}
 catch(e){noticeMe(e.name==='TimeoutError'?'Studioet svarte ikke. Prøv igjen.':e.message);}
 finally{busy=false;$('#entry')?.querySelectorAll('button').forEach(b=>b.disabled=false);}
}
async function poll(){if(!session||busy||fetching)return;fetching=true;
 try{await request('state');if(errors){errors=0;noticeMe('');}}
 catch(e){if(e.status===404||e.status===403){exit(false);noticeMe('Dette rommet er ikke tilgjengelig lenger.');}
 else if(++errors===3)noticeMe('Finner ikke studioet. Prøver å koble til igjen …');}
 finally{fetching=false;}}
function exit(remember=true){const who=remember?state?.players[state?.who]?.name:'';stamp++;session=null;state=null;signature='';phaseKey='';pers();screen.innerHTML=initial;launch(who);noticeMe('');}
function tray(round,hidden=false){return '<div class="draw" aria-label="Trekningen">'+round.luker.map((x,i)=>'<div class="tile'+(hidden?' mystery':'')+'" '+(hidden?'data-tile="'+i+'" aria-hidden="true"':'')+'>'+iconsvg(x.prop==='bøtte'?'bucket':x.prop)+'<b>'+x.num+'</b><small>'+esc(x.prop)+'</small></div>').join('')+'</div>';}
function para(c,reveal=false){
 return '<div class="rule"><b>§ '+c.no+'</b> '+esc(c.a)+' '+(reveal?'<span class="reveal-word">'+esc(c.b)+'</span>':'<span class="redact" role="img" aria-label="sladdet ord">'+'█'.repeat(c.blank)+'</span>')+'. '+(reveal?'<small>✓ '+esc(moves[c.condition?c.ifTrue:c.ifFalse])+' utløste toppgevinst.</small> ':'<small>Ledetråd: '+esc(c.hint)+'</small><small>Treffer: '+esc(moves[c.ifTrue])+' gir toppgevinst. Bommer: '+esc(moves[c.ifFalse])+' gir toppgevinst.</small>')+'</div>';}
function rank(s){return s.players.map((p,i)=>({...p,slot:i})).sort((a,b)=>b.net-a.net||a.slot-b.slot);}
function side(s){
 return '<aside class="panel side"><p class="eyebrow">ROM '+s.code+'</p><h2>'+(s.phase==='lobby'?'Gjestelista':'Studiokonto')+'</h2><ul class="scores">'+rank(s).map(p=>'<li>'+iconsvg(icons[p.avatar])+'<span class="pname">'+esc(p.name)+(p.slot===s.who?' (du)':'')+'<small>'+((s.round?.lead===p.slot&&s.phase!=='done')?'Programleder':p.bot?'Robot':p.slot===0?'Romvert':'Deltaker')+'</small></span><span class="money '+(p.net<0?'down':'')+'">'+amt(p.net)+(p.debt?'<small>etter kreditt</small>':'')+'</span></li>').join('')+'</ul>'+button('exit','Forlat studio','mini exit')+'</aside>';}
function reveal(s){const r=s.round;
 return '<h2>Sånn var reglementet!</h2>'+tray(r)+para(r.card,true)+'<div class="stamp '+(r.flip?'flip':'')+'">'+(r.flip?'BØTTA VRENGTE SEG! Gevinster ble doble tap.':r.card.condition?'STEMPEL: VILKÅRET TRAFF':'STEMPEL: VILKÅRET BOMMET')+'</div><ul class="result-list">'+r.out.map(x=>'<li><span class="pname">'+esc(x.name)+'<span class="detail">'+(x.dealer?'Programlederhonorar':x.move==null?'Rakk ikke å velge':esc(moves[x.move])+' ×'+x.stake+(x.line?' · «'+esc(x.line)+'»':''))+'</span></span><span class="money '+(x.delta<0?'down':'up')+'">'+delta(x.delta)+'</span></li>').join('')+'</ul>';
}
function finish(s){
 const list=rank(s), high=list[0].net, winners=list.filter(p=>p.net===high);
 const top=which=>[...list].sort((a,b)=>b[which]-a[which])[0];
 return '<p class="eyebrow">SENDINGEN ER SLUTT</p><h2>'+(winners.length>1?'Delt seier: ':'Kveldens Joker er ') + winners.map(p=>esc(p.name)).join(' og ')+'!</h2><p class="prompt">'+amt(high)+' i fiktiv nettoformue.</p><div class="award"><div>Årets Krøvel: <strong>'+esc(list.at(-1).name)+'</strong></div><div>Bunkerens beste venn: <strong>'+esc(top('lead').name)+'</strong></div><div>Bøttevrengeren: <strong>'+esc(top('vreng').name)+'</strong></div><div>Høflighetsprisen: <strong>'+esc(top('nice').name)+'</strong></div></div><div class="row">'+(s.host?button('again','Ny sending','primary'):'<span class="pill">Verten kan starte på nytt.</span>')+'</div>';}
function content(s){
 const r=s.round, lead=r&&s.who===r.lead, dealer=r&&esc(s.players[r.lead]?.name);
 if(s.phase==='lobby')return '<p class="eyebrow">KONTROLLROMMET</p><h2>Studioet er åpent</h2><p class="prompt">Send invitasjonslenka, eller be vennene taste romkoden. Alle får være programleder.</p><p class="bigcode">'+s.code+'</p><div class="row">'+button('share','Kopier invitasjon')+(s.host?button('bot','Legg til robot','neutral',s.players.length>=10):'')+'</div><div class="row">'+(s.host?button('laps',s.laps===1?'1 omgang per spiller':'2 omganger per spiller')+button('start','Start sendinga','primary',s.players.length<2):'<span class="pill">Verten starter sendinga</span><span class="soft">'+s.laps+' omgang(er) hver.</span>')+'</div>';
 if(s.phase==='done')return finish(s);
 if(s.phase==='phone')return '<div class="phone">'+iconsvg('telefon')+'<h2>'+(lead?'Du er programleder.':'Telefonen ringer!')+'</h2><p class="prompt">'+(lead?'Gjør deg klar til å rote med reglementet.':dealer+' har allerede meldt deg på. Grunninnsats: '+(s.turn>=s.players.length?'150 000':'100 000')+' studiokroner.')+'</p>'+(lead?'':button('hang','Prøv å legge på','neutral'))+'</div>';
 if(s.phase==='draw')return '<h2>Fem luker, null garantier.</h2><p class="prompt">Trommelen har begynt å gå.</p>'+tray(r,true);
 if(s.phase==='bunker'){
 if(!lead)return '<h2>Nede i bunkeren …</h2>'+tray(r)+'<p class="prompt">'+dealer+' velger en hemmelig paragraf. Se på tallene mens du venter.</p><span class="pill">BARE PROGRAMLEDEREN FÅR LESE HELE REGELEN</span>';
 const c=r.cards[opts.rule??0];
 return '<h2>Velg en paragraf</h2>'+tray(r)+'<div class="cards">'+r.cards.map((x,i)=>button('rule'+i,'<strong>§ '+x.no+'</strong>'+esc(x.a)+' '+esc(x.b)+'.<small>'+(x.condition?'Oppfylt':'Ikke oppfylt')+' · '+x.mult.map((m,k)=>esc(moves[k])+' '+(m>0?'+':'')+m+'×').join(' · ')+'</small>','card'+(i===opts.rule?' is':''))).join('')+'</div><p class="soft">Deltakerne får se: '+esc(c.a)+' <span class="redact" aria-label="sladdet">████</span>. '+esc(c.hint)+'</p><label>Formaning til deltakerne<select id="signal">'+r.signals.map((x,i)=>'<option value="'+i+'" '+(opts.signal===i?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><div class="row">'+button('rule-lock','Send formaningen','primary',!!s.pausedAt)+'</div>';
 }
 if(s.phase==='bet'){
 const locked=!!r.vote, off=lead||locked||!!s.pausedAt;
 let html='<h2>'+(lead?'Nå gjelder det å se uskyldig ut.':'Hva skal du gjøre?')+'</h2>'+tray(r)+para(r.card)+'<div class="letter">'+esc(r.signal)+'</div>';
 if(lead||locked)return html+'<p class="lock-note">'+(lead?'Du styrer reglementet, ikke innsatsen.': 'Du valgte '+esc(moves[r.vote.move])+' ×'+r.vote.stake+'.')+' '+r.locked+'/'+r.eligible+' har låst.</p>';
 return html+'<div class="pick-grid">'+moves.map((x,i)=>button('move'+i,esc(x),'pick'+(opts.move===i?' is':''),off)).join('')+'</div><div class="playform"><label>Innsats<select id="stake" '+(off?'disabled':'')+'>'+['×1 · Kaffekassa','×2 · Firmasykkelen','×3 · Hytta med fuktskade'].map((x,i)=>'<option value="'+(i+1)+'" '+(opts.stake===i+1?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><label>Høflig svar<select id="line" '+(off?'disabled':'')+'>'+r.lines.map((x,i)=>'<option value="'+i+'" '+(opts.line===i?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label></div><div class="row">'+button('bet-lock','Lås valget','primary',off||opts.move==null)+' <span class="soft">'+r.locked+'/'+r.eligible+' har låst.</span></div>';
 }
 if(s.phase==='result')return reveal(s);
 const p=s.players[s.who], own=r.out.find(x=>x.slot===s.who);
 let html='<h2>Status i studio</h2><p class="prompt">Du har '+amt(p.net)+' etter denne runden'+(own?' ('+delta(own.delta)+')':'')+'.</p>';
 if(r.loan&&r.loan.choice==null){html+='<div class="letter"><strong>NORD TV KREDITT</strong><br>180 000 på studiokontoen nå. Vi trekker 220 000 ved oppgjøret. Helt fiktivt og fryktelig dårlig.</div><div class="row">'+button('loan-yes','Ta studiolånet','danger',!!s.pausedAt)+button('loan-no','Nei, takk','neutral',!!s.pausedAt)+'</div>';}
 else if(r.loan?.choice==='yes'){html+='<p class="lock-note">Lånet er ført. Regnskapsavdelingen jubler.</p>';}
 else{html+='<p class="soft">'+(s.turn+1>=s.total?'Nå skal vi kåre kveldens Joker.':'Nå går programlederrollen videre.')+'</p>';}
 return html;
}
function render(force=false){const s=state;if(!s)return;
 const k=JSON.stringify([s.phase,s.turn,s.match,s.players,s.round,s.pausedAt,s.laps]);
 if(k!==signature||force){
  const focus=document.activeElement, held=screen.contains(focus), control=focus?.dataset?.act, fid=focus?.id;signature=k;
  const inGame=s.total>0&&!['lobby','done'].includes(s.phase);
  const phase={phone:'TELEFONEN RINGER',draw:'TREKNING',bunker:'BUNKEREN',bet:'SATSING',result:'AVSLØRING',status:'STATUS'}[s.phase];
  const tops=inGame?'<div class="progress" aria-hidden="true"><b id="meter"></b></div><div class="stage-top"><p class="eyebrow">RUNDE '+(s.turn+1)+' / '+s.total+' · '+phase+'</p><span class="clock" id="clock"></span></div><div class="bars" aria-hidden="true">'+Array.from({length:s.total},(_,i)=>'<i class="'+(i===s.turn?'current':i<s.turn?'past':'')+'"></i>').join('')+'</div>':'';
  screen.innerHTML='<div class="desk"><section class="panel stage">'+tops+(s.pausedAt?'<p class="pause">Sendinga er satt på pause.</p>':'')+content(s)+(inGame&&s.host?'<div class="row">'+button('pause',s.pausedAt?'Fortsett sendinga':'Sett på pause','mini')+'</div>':'')+'</section>'+side(s)+'</div>';
  if(held){const el=control?screen.querySelector('[data-act="'+control+'"]:not(:disabled)'):fid?document.getElementById(fid):null;el?.focus({preventScroll:true});}
 }
 paint();
}
function paint(){
 const s=state;if(!s?.due||!$('#clock'))return;
 const now=s.pausedAt||Date.now()+offset, left=Math.max(0,s.due-now), whole=Math.max(1,s.due-s.open), elapsed=whole-left;
 $('#clock').textContent=s.pausedAt?'PAUSE':Math.ceil(left/1000)+' s';
 $('#meter').style.transform='scaleX('+Math.min(1,left/whole)+')';
 if(s.phase==='draw')for(const t of document.querySelectorAll('[data-tile]')){
 const hidden=elapsed<Number(t.dataset.tile)*650+350;
 if(t.classList.contains('mystery')!==hidden){t.classList.toggle('mystery',hidden);t.setAttribute('aria-hidden',String(hidden));}
 }
}
screen.addEventListener('change',e=>{if(['stake','line','signal'].includes(e.target.id))opts[e.target.id]=Number(e.target.value);});
screen.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return;audioStart();
 const a=b.dataset.act;
 if(/^avatar[0-5]$/.test(a)){avatar=Number(a.slice(6));try{localStorage.setItem('bunker-avatar',String(avatar));}catch{}for(const x of $('#figurines').children)x.setAttribute('aria-pressed',String(x===b));return;}
 if(!state)return;
 if(a==='share'){const url=new URL(location.href);url.search='';url.searchParams.set('rom',state.code);try{await navigator.clipboard.writeText(url.href);noticeMe('Invitasjonslenka er kopiert.');}catch{noticeMe('Del lenka: '+url.href);}return;}
 if(a==='exit'){exit();return;}
 if(a==='hang'){noticeMe('Sentralbordet sier at du fortsatt er på lufta.');return;}
 if(/^rule[0-2]$/.test(a)){opts.rule=Number(a.slice(4));tone('click');render(true);return;}
 if(/^move[0-3]$/.test(a)){opts.move=Number(a.slice(4));tone('click');render(true);return;}
 if(a==='rule-lock'){await actNow('rule',{rule:opts.rule,signal:opts.signal});return;}
 if(a==='bet-lock'){await actNow('bet',{move:opts.move,stake:opts.stake,line:opts.line});return;}
 if(a.startsWith('loan-')){await actNow('loan',{choice:a.slice(5)});return;}
 if(a==='laps'){await actNow('laps',{laps:state.laps===1?2:1});return;}
 await actNow(a);
});
document.addEventListener('keydown',e=>{if(e.repeat||!/^[1-4]$/.test(e.key)||/INPUT|SELECT|BUTTON|TEXTAREA/.test(e.target.tagName))return;const b=screen.querySelector('[data-act="move'+(Number(e.key)-1)+'"]:not(:disabled)');if(b){e.preventDefault();b.click();}});
const invite=norm(new URL(location.href).searchParams.get('rom'));
if(invite&&session?.code!==invite){session=null;pers();}
launch();poll();setInterval(poll,720);setInterval(paint,110);
