import {GAMES,ALL,MAX,byId,metric,score,medal,validList} from './catalog.js';
const $=id=>document.getElementById(id), app=$('app');
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('stengetid.v1.'+key))??fallback}catch{return fallback}};
const put=(key,v)=>{try{localStorage.setItem('stengetid.v1.'+key,JSON.stringify(v))}catch{}};
let draft=validList(get('draft',[])),savedNames=get('names',['Spiller 1','Spiller 2','Spiller 3','Spiller 4']),sound=get('sound',false)===true;
if(!Array.isArray(savedNames))savedNames=[];
let lan=null,lanTimer=null,lanAction='join',lanBusy=false;
let records=get('records',{}),mode='home',game=null,nonce=0,token='',frame=null,loadTimer=null,toastTimer=null,ready=false,resultSeen=false;
if(!records||typeof records!=='object')records={};
const fmt=(n)=>Number(n).toLocaleString('nb-NO');
const cleanName=(x,i)=>String(x??'').trim().replace(/[\x00-\x1f]/g,'').slice(0,22)||('Spiller '+(i+1));
const current=()=>byId[game.order[game.round]];
const entrant=()=>game.players[game.turn];
const send=(type,args={})=>frame?.contentWindow?.postMessage({token,type,...args},location.origin==='null'?'*':location.origin);
function view(id){mode=id;for(const s of ['home','builder','session','end','lanLobby'])$(s).hidden=s!==id;window.scrollTo(0,0);$('context').textContent=id==='end'?'SENTERET ER STENGT':id==='session'?'GAME PÅGÅR':'SENTERET ER ÅPENT';}
function msg(text){const e=$('toast');e.textContent=text;e.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,2300);}
function button(text,label,fn){const b=make('button',text);b.type='button';b.setAttribute('aria-label',label||text);b.onclick=fn;return b;}
function card(g,build){
 const b=button(undefined,(build?'Legg til ':'Spill ')+g.title,()=>build?add(g.id):startGame([g.id],['Du']));
 b.className='game-card';const im=make('img');im.alt='';im.loading='lazy';im.src='art/'+g.id+'.webp';
 b.append(im,make('small',g.id),make('strong',g.title));if(build)b.append(make('span','+','add'));return b;
}
for(const g of GAMES){$('catalog').append(card(g,false));$('options').append(card(g,true));}
function editQueue(){view('builder');renderQueue();renderNames();}
function add(i){if(draft.length>=MAX){msg('Maks '+MAX+' runder i ett game.');return;}draft.push(i);renderQueue();msg(byId[i].title+' lagt til som runde '+draft.length+'.');}
function renderQueue(focusIndex=-1,focusButton=1){
 put('draft',draft);$('queue').replaceChildren();
 draft.forEach((key,i)=>{
  const row=make('li',undefined,'queue-row'),ops=make('div');
  row.append(make('span',String(i+1).padStart(2,'0')),make('strong',byId[key].title),ops);
  for(const [which,symbol,word] of [[-1,'↑','Flytt opp'],[1,'↓','Flytt ned'],[0,'×','Fjern']]){
   const a=button(symbol,word+' runde '+(i+1),()=>{
    if(!which)draft.splice(i,1);else{[draft[i],draft[i+which]]=[draft[i+which],draft[i]]}
    renderQueue(Math.min(draft.length-1,i+which),which===0?2:which===-1?0:1);
   });a.disabled=which===-1&&i===0||which===1&&i===draft.length-1;ops.append(a);
  }
  $('queue').append(row);
  if(i===focusIndex)(ops.children[focusButton].disabled?ops.children[2]:ops.children[focusButton]).focus();
 });
 $('count').textContent=draft.length+' / '+MAX;
 $('empty').hidden=!!draft.length;$('play').disabled=!draft.length;
 $('lanCreate').disabled=!draft.length;
 $('shuffle').disabled=draft.length<2;$('clear').disabled=!draft.length;$('fill').disabled=draft.length>=MAX;
}
function renderNames(){
 const n=Number($('players').value);$('names').replaceChildren();$('names').hidden=n===1;
 for(let i=0;i<n&&n>1;i++){
  const l=make('label','Spiller '+(i+1)),e=make('input');e.maxLength=22;e.placeholder='Spiller '+(i+1);e.value=savedNames[i]||'';l.append(e);
  e.oninput=()=>{savedNames[i]=e.value;put('names',savedNames)};$('names').append(l);
 }
}
function audioUI(){
 const b=$('audio');b.setAttribute('aria-pressed',String(sound));b.querySelector('span').textContent=sound?'Lyd på':'Lyd av';b.setAttribute('aria-label',sound?'Lyd på':'Lyd av');b.title=b.getAttribute('aria-label');send('options',{sound});
}
$('audio').onclick=()=>{sound=!sound;put('sound',sound);audioUI()};
audioUI();
$('fullscreen').onclick=async()=>{
 try{
  if(document.fullscreenElement){await document.exitFullscreen();return}
  if(app.requestFullscreen){await app.requestFullscreen();return}
 }catch{}
 msg('Nettleseren støtter ikke fullskjerm her. Spillet fyller fortsatt vinduet.');
};
document.addEventListener('fullscreenchange',()=>{
 const is=!!document.fullscreenElement;$('fullscreen').setAttribute('aria-pressed',String(is));$('fullscreen').querySelector('span').textContent=is?'Avslutt fullskjerm':'Fullskjerm';
});
function startGame(order,people){
 order=validList(order);if(!order.length)return;
 if(lan)stopLan();
 game={order,players:people.map((n,i)=>({name:cleanName(n,i),total:0})),round:0,turn:0,history:[],seeds:order.map(()=>Math.floor(Math.random()*2147483645)+1)};
 prepare();
}
function cleanup(){
 clearTimeout(loadTimer);$('frameHost').replaceChildren();
 ready=false;resultSeen=false;frame=null;
}
function prepare(){
 cleanup();view('session');const g=current();
 $('roundLabel').textContent='RUNDE '+(game.round+1)+' / '+game.order.length;
 $('gameLabel').textContent=g.title;
 $('sessionScore').textContent=(game.players.length>1?entrant().name+' · ':'')+fmt(entrant().total)+' p';
 $('progress').replaceChildren(...game.order.map((_,i)=>make('i',undefined,i<game.round?'done':i===game.round?'current':'')));
 $('interstitial').style.setProperty('--game-art',`url("art/${g.id}.webp")`);
 $('interstitial').hidden=false;$('resultDock').hidden=true;$('frameError').hidden=true;
 $('interKicker').textContent='Spill '+g.id+' · '+(game.players.length>1?entrant().name:'Klar for runden');
 $('interTitle').textContent=g.title;$('interText').textContent=g.about;
 $('interKeys').replaceChildren(...g.keys.map(k=>make('kbd',k)));
 $('advance').disabled=true;$('advance').textContent='Laster …';$('skip').disabled=false;loadRound();
}
function loadRound(){
 if(frame)return;
 ready=false;resultSeen=false;const g=current();token=String(++nonce)+'-'+Math.random().toString(36).slice(2);
 frame=make('iframe');frame.title=g.title;frame.allow='autoplay';
 frame.src='games/'+g.id+'/index.html?token='+encodeURIComponent(token)+'&seed='+game.seeds[game.round];
 $('frameHost').replaceChildren(frame);
 $('advance').disabled=true;$('advance').textContent='Laster …';
 loadTimer=setTimeout(()=>fail('Det tok for lang tid å laste grafikken.'),12000);
}
function launch(){
 if(!ready||!frame)return;
 $('interstitial').hidden=true;
 const board=current().id==='01', role=current().id==='08';
 try{
  const d=frame.contentDocument;
  if(board||role){d.getElementById(board?'board':'role').focus({preventScroll:true});return}
  d.getElementById('start').click();
 }catch{send('begin',{automatic:!board&&!role})}
}
function fail(text){clearTimeout(loadTimer);$('interstitial').hidden=true;$('frameError').hidden=false;$('errorText').textContent=text;}
function finish(r,{skipped=false}={}){
 if(resultSeen||mode!=='session')return;resultSeen=true;
 const g=current(), p=entrant();
 const value=Number.isFinite(r?.value)?Math.max(0,r.value):null;
 const result={...r,value};const pts=skipped?0:score(g,result);
 p.total+=pts;
 const rec=!lan&&game.players.length===1&&!skipped&&value!==null&&(!records[g.id]||(g.low?value<records[g.id].value:value>records[g.id].value));
 if(rec){records[g.id]={value,pts};put('records',records);}
 game.history.push({id:g.id,name:p.name,result,pts,skipped,newRecord:rec,round:game.round});
 $('sessionScore').textContent=(game.players.length>1?p.name+' · ':'')+fmt(p.total)+' p';
 $('interstitial').hidden=true;$('frameError').hidden=true;$('resultDock').hidden=false;
 $('resultKicker').textContent=skipped?'Hoppet over':rec?'Ny personlig rekord':medal(pts);
 $('resultMain').textContent=skipped?'Runden ble hoppet over':metric(g,result);
 $('resultExtra').textContent='+'+fmt(pts)+' gamepoeng'+(r?.place?' · '+r.place+'. plass mot botene':'')+(r?.clean!==undefined?' · '+r.clean+'/3 porter rene':'')+(r?.combo!==undefined?' · beste kombo '+r.combo:'');
 $('next').textContent=game.turn+1<game.players.length?'Neste spiller →':game.round+1<game.order.length?'Neste runde →':'Se resultatet →';
 if(lan){
  $('next').disabled=true;$('next').textContent='Sender resultat …';
  (async()=>{
   for(let i=0;i<3&&lan;i++){try{const state=await roomPost('submit',{round:game.round,value,skipped});updateLan(state);return}catch(e){if(i===2){msg(e.message);$('next').textContent='Send på nytt';$('next').disabled=false;return}await new Promise(r=>setTimeout(r,700));}}
  })();
 }else $('next').disabled=false;
 $('next').focus({preventScroll:true});
}
function next(){
 if(!resultSeen)return;
 if(lan){
  if(lan.state.result){
   if(!lan.state.host)return;
   const force=!lan.state.ready;
   if(force&&!confirm('Noen spiller fortsatt. Gå videre og gi dem 0 poeng for runden?'))return;
   void actionLan('advance',{force});
  }else{
   const h=game.history.at(-1);void actionLan('submit',{round:game.round,value:h.result.value,skipped:h.skipped});
  }
  return;
 }
 if(++game.turn<game.players.length){prepare();return}
 game.turn=0;
 if(++game.round<game.order.length){prepare();return}
 cleanup();showEnd();
}
function row(order,text,metricText,sub){
 const l=make('div',undefined,'result-row'),mid=make('div',text);if(sub)mid.append(make('small',sub));
 l.append(make('span',order,'rank'),mid,make('strong',metricText,'metric'));return l;
}
function showEnd(){
 view('end');
 const order=[...game.players].sort((a,b)=>b.total-a.total);
 const ties=order.filter(p=>p.total===order[0].total);
 $('endTitle').textContent=order.length===1?'Takk for handelen!':ties.length>1?'Delt førsteplass!':order[0].name+' vinner!';
 const n=game.order.length;
 $('again').hidden=false;
 $('endSummary').textContent=n+' '+(n===1?'runde':'runder')+' · '+order.length+' '+(order.length===1?'spiller':'spillere')+' · maks '+fmt(n*1000)+' poeng per spiller';
 $('ladder').replaceChildren(...order.map(p=>row('#'+(order.findIndex(q=>q.total===p.total)+1),p.name,fmt(p.total)+' p')));
 $('recap').replaceChildren(...game.history.map(h=>row(String(h.round+1).padStart(2,'0'),byId[h.id].title,fmt(h.pts)+' p',(game.players.length>1?h.name+' · ':'')+(h.skipped?'Hoppet over':metric(byId[h.id],h.result))+(h.newRecord?' · Rekord':''))));
}
addEventListener('message',e=>{
 if(!frame||e.source!==frame.contentWindow||(location.origin!=='null'&&e.origin!==location.origin)||e.data?.arcade!==true||e.data.token!==token)return;
 const d=e.data;
 if(d.type==='ready'){if(ready)return;ready=true;clearTimeout(loadTimer);$('frameError').hidden=true;$('advance').disabled=false;$('advance').textContent=current().id==='01'?'Sikt på blinken →':current().id==='08'?'Velg instrument →':'Start runden →';send('options',{sound});}
 else if(d.type==='finish'&&d.result)finish(d.result);
 else if(d.type==='error'&&!ready)fail(d.message||'En ressurs kunne ikke lastes.');
 else if(d.type==='menu')askExit();
});
function askExit(){if(mode==='session'&&!$('exitDialog').open)$('exitDialog').showModal()}
$('exit').onclick=askExit;$('exitDialog').onclose=()=>{if($('exitDialog').returnValue==='exit'){if(lan)void leaveLan();else {cleanup();view('home');}}else send('focus');$('exitDialog').returnValue='';};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.fullscreenElement)askExit()});
$('brand').onclick=e=>{e.preventDefault();if(mode==='session')askExit();else if(lan&&mode==='lanLobby')void leaveLan();else view('home');};
$('all').onclick=()=>startGame(ALL,['Du']);$('custom').onclick=editQueue;
$('clear').onclick=()=>{draft=[];renderQueue()};
$('fill').onclick=()=>{draft=[...draft,...ALL].slice(0,MAX);renderQueue()};
$('shuffle').onclick=()=>{for(let i=draft.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[draft[i],draft[j]]=[draft[j],draft[i]]}renderQueue();};
$('players').onchange=renderNames;
$('play').onclick=()=>{const n=Number($('players').value);startGame(draft,n===1?['Du']:Array.from({length:n},(_,i)=>cleanName(savedNames[i],i)))};
$('advance').onclick=launch;
$('skip').onclick=$('errorSkip').onclick=()=>{cleanup();finish({value:null},{skipped:true})};
$('retry').onclick=()=>{cleanup();$('frameError').hidden=true;$('interstitial').hidden=false;loadRound();};
$('next').onclick=next;
$('again').onclick=()=>startGame(game.order,game.players.map(p=>p.name));
$('edit').onclick=()=>{draft=[...game.order];$('players').value=String(game.players.length);if(game.players.length>1)savedNames=game.players.map(p=>p.name);editQueue();};
$('homeButton').onclick=()=>view('home');
$('records').onclick=()=>{
 $('recordList').replaceChildren(...GAMES.map(g=>row(g.id,g.title,records[g.id]?metric(g,records[g.id]):'Ikke spilt',records[g.id]?medal(records[g.id].pts):'')));
 $('recordsDialog').showModal();
};

async function roomPost(action,extra={}){
 const r=await fetch(new URL('api/rooms',location.href),{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
 body:JSON.stringify({action,code:lan?.state?.code,token:lan?.token,...extra})});
 const data=await r.json();
 if(!r.ok)throw Error(data.error||'Kontakt med rommet feilet.');
 return data;
}
function openLan(action){
 lanAction=action;$('lanDialogTitle').textContent=action==='create'?'Start rom på nettverket':'Bli med med vennekode';
 $('lanSubmit').textContent=action==='create'?'Opprett rom':'Bli med';
 $('lanName').value=get('lanName','');$('lanCodeLabel').hidden=action==='create';$('lanCode').value='';$('lanStatus').textContent='';
 $('lanDialog').showModal();
}
function stopLan(){clearInterval(lanTimer);lanTimer=null;lan=null}
async function leaveLan(){
 try{if(lan)await roomPost('leave')}catch{}
 stopLan();cleanup();view('home');
}
function updateLan(s){
 if(!lan||s.code!==lan.state.code)return;
 // Do not regress if a poll started just before a newer submission.
 const rank={lobby:0,live:1,end:2};
 if(rank[s.phase]<rank[lan.state.phase]||s.round<lan.state.round)return;
 if(s.round===lan.state.round&&lan.state.result&&!s.result&&s.phase===lan.state.phase)return;
 lan.state=s;
 if(s.phase==='lobby'){
  if(mode!=='lanLobby')view('lanLobby');
  $('roomCode').textContent=s.code;
  $('roomMembers').replaceChildren(...s.players.map((p,i)=>row(String(i+1),p.name,p.id===s.self?'Deg':'Klar')));
  $('lanStart').hidden=!s.host;$('lanStart').disabled=s.players.length<2;
  $('lobbyStatus').textContent=s.host?'Minst to må være med før du starter.':'Venter på at verten starter.';
 }else if(s.phase==='live'){
  const me=s.players.find(p=>p.id===s.self);
  if(mode!=='session'||!game||game.round!==s.round){
   if(!game||mode!=='session')game={order:s.order,players:[{name:me.name,total:me.total}],turn:0,history:[],seeds:[]};
   game.round=s.round;game.seeds[s.round]=s.seed;
   game.players[0].total=me.total;
   prepare();
  }
  if(resultSeen){
   const pending=s.players.filter(p=>!p.done).length;
   $('sessionScore').textContent=fmt(me.total)+' p';
   $('next').disabled=!s.host||!s.result;
   $('next').textContent=!s.result?'Sender resultat …':s.host?(pending?'Gå videre ('+pending+' igjen) →':s.round+1===s.order.length?'Se resultat →':'Neste runde →'):'Venter på verten …';
  }
 }else if(s.phase==='end'&&mode!=='end'){
  cleanup();stopLan();
  game={order:s.order,players:s.players.map(p=>({name:p.name,total:p.total})),
  history:[...s.history].sort((a,b)=>a.round-b.round).map(h=>({...h,result:{value:h.value}}))};
  showEnd();$('again').hidden=true;
 }
}
async function actionLan(action,extras){
 if(lanBusy||!lan)return;
 lanBusy=true;try{updateLan(await roomPost(action,extras))}catch(e){msg(e.message)}finally{lanBusy=false}
}
$('lanJoin').onclick=()=>openLan('join');$('lanCreate').onclick=()=>openLan('create');$('lanCancel').onclick=()=>$('lanDialog').close();
$('lanSubmit').onclick=async()=>{
 const b=$('lanSubmit');b.disabled=true;
 try{
  const name=cleanName($('lanName').value,0);
  const data=await roomPost(lanAction,{name,order:draft,code:$('lanCode').value});
  put('lanName',name);stopLan();lan={token:data.token,state:data};$('lanDialog').close();updateLan(data);
  lanTimer=setInterval(()=>{if(!lanBusy&&lan)roomPost('state').then(updateLan).catch(()=>{})},650);
 }catch(e){$('lanStatus').textContent=e.message}finally{b.disabled=false}
};
$('lanStart').onclick=()=>actionLan('start');$('lanLeave').onclick=leaveLan;
