'use strict';
const $=id=>document.getElementById(id), board=$('board'),ctx=board.getContext('2d');
const R=window.DJRhythm,chart=window.DJBeatmap,bytes=window.DJPreviewAudio;
const kinds=['washer','microwave','scanner','duck'],names=['VASKEMASKIN','MIKRO','SKANNER','BADEAND'],ink=['#79efff','#ff9fce','#99e9ff','#ffe279'];
const slots=[227,506,785,1062],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const files={bg:'arena/mall-empty.png',panel:'ui/panel.png',timer:'ui/icon-timer.png'};
for(const k of kinds){files[k]='sprites/appliance-'+k+'.png';files['dj-'+k]='sprites/dj-'+k+'.png';files['podium-'+k]='arena/podium-'+k+'.png';}
for(const k of ['cyan','pink','gold','purple'])files['beam-'+k]='fx/beam-'+k+'.png';
for(const k of ['quarter','off-beat','accent','silent'])files['note-'+k]='ui/note-'+k+'.png';
for(const k of ['normal','perfect','good','miss'])files['target-'+k]='ui/target-'+k+'.png';
for(const k of ['hit','miss','combo','sound-wave'])for(let i=0;i<6;i++)files[k+i]='fx/'+k+'-'+String(i).padStart(2,'0')+'.png';
const images={},buffers={};
let ready=false,phase='ready',frameAt=0,origin=0,ctxAudio=null,fxGain=null,mixGain=null,source=null,audioAt=null,
  playing=[],botTimes=[],botPos=[],pulseAt=[],sparks=[],feedback=null,user=0,tick=-1,wasBreak=false,fxOn=true,musicOn=true,busy=false,round=0;
function status(s){$('hint').textContent=s}
async function soundSetup(){
 const API=window.AudioContext||window.webkitAudioContext;if(!API)return;
 if(!ctxAudio){ctxAudio=new API();fxGain=ctxAudio.createGain();mixGain=ctxAudio.createGain();fxGain.connect(ctxAudio.destination);mixGain.connect(ctxAudio.destination);}
 await ctxAudio.resume();
 fxGain.gain.value=fxOn?.66:0;mixGain.gain.value=musicOn?.54:0;
 if(!buffers['dj-120-master']){
  await Promise.all(Object.entries(bytes).map(async ([k,text])=>{
   const canOgg=new Audio().canPlayType('audio/ogg; codecs="vorbis"');
   const url=gameAsset(canOgg?text:text.replace(/\.ogg$/,'.mp3'));
   buffers[k]=await ctxAudio.decodeAudioData(await (await fetch(url)).arrayBuffer());
  }));
 }
}
function shot(n,vol=.60){
 if(!ctxAudio||ctxAudio.state!=='running'||!buffers[n]||!fxOn)return;
 const a=ctxAudio.createBufferSource(),g=ctxAudio.createGain();a.buffer=buffers[n];g.gain.value=vol;a.connect(g);g.connect(fxGain);
 a.start();a.onended=()=>{a.disconnect();g.disconnect();};
}
function scheduleBacking(){
 if(source){try{source.stop()}catch{}source.disconnect();source=null;}
 if(!ctxAudio||ctxAudio.state!=='running'||!buffers['dj-120-master']){audioAt=null;return;}
 const a=ctxAudio.createBufferSource();a.buffer=buffers['dj-120-master'];a.connect(mixGain);
 audioAt=ctxAudio.currentTime+1.24;a.start(audioAt);source=a;
}
function clock(){
 if(audioAt===null||!ctxAudio)return performance.now()-origin;
 const ts=ctxAudio.getOutputTimestamp?.();
 const out=ts&&ts.contextTime>0&&ts.performanceTime>0?ts.contextTime+(performance.now()-ts.performanceTime)/1000:ctxAudio.currentTime-(ctxAudio.baseLatency||0);
 return (out-audioAt)*1000;
}
async function go(){
 if(!ready||busy||!['ready','final'].includes(phase))return;
 busy=true;phase='loading';status('Klargjør lydsporet …');
 try{await soundSetup();}catch{status('Lyden kunne ikke lastes. Du kan fortsatt spille på notene.');}
 user=Number($('role').value)||0;round++;
 playing=Array.from({length:4},()=>R.player(chart));
 botTimes=slots.map((_,i)=>i===user?[]:R.bot(chart,67+i*4,4121+i*791+round*91));
 botPos=[0,0,0,0];pulseAt=[-1000,-1000,-1000,-1000];sparks=[];feedback=null;tick=-1;wasBreak=false;
 origin=performance.now()+1240;scheduleBacking();
 phase='count';busy=false;board.focus({preventScroll:true});status('Klar! Treff streken på venstre side av rytmeskinna.');
}
function press(){
 if(phase!=='play')return;
 const ms=clock(),d=Number($('delay').value)||0;
 const rs=R.tap(playing[user],ms,d);if(!rs)return;
 shot('role-'+kinds[user],.76);pulseAt[user]=ms;
 if(rs.kind==='air'){
  feedback={kind:'miss',text:'BOM',born:ms};sparks.push({kind:'miss',x:303,y:629,at:ms});
 }else{
  const text=rs.kind==='perfect'?'PERFEKT!':rs.offset<0?'LITT TIDLIG':'LITT SENT';
  feedback={kind:rs.kind,text,born:ms};
  sparks.push({kind:rs.combo%8===0?'combo':'hit',x:303,y:629,at:ms});
  if(rs.combo%8===0)shot('combo-sting',.58);
 }
}
function update(ms){
 const isBreak=ms>=chart.break.fromMs&&ms<chart.break.toMs;
 if(isBreak!==wasBreak){
  wasBreak=isBreak;status(isBreak?'Komppause: behold rytmen. Notene og poengene går videre.':'Kompet er tilbake.');
 }
 const d=Number($('delay').value)||0;
 const missed=R.expire(playing[user],ms,d);
 if(missed.length){
  feedback={kind:'miss',text:'FOR SENT!',born:ms};
  if(missed.length===1)shot('timing-miss',.25);
 }
 for(let i=0;i<4;i++)if(i!==user){
  while(botPos[i]<botTimes[i].length&&botTimes[i][botPos[i]]<=ms){
   const a=botTimes[i][botPos[i]++];if(R.tap(playing[i],a)){pulseAt[i]=a;if(ms-a<39)shot('role-'+kinds[i],.15);}
  }
  R.expire(playing[i],ms);
 }
 if(ms>=chart.durationMs+280){
  phase='final';shot('result-sting',.67);status('Resultat: '+playing[user].score+' poeng og '+playing[user].best+' på rad.');
 }
}
function im(k,x,y,w,h){const i=images[k];if(i)ctx.drawImage(i,Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function box(x,y,w,h){
 const p=images.panel,z=12,a=[0,z,p.width-z,p.width],b=[0,z,p.height-z,p.height],u=[x,x+z,x+w-z,x+w],v=[y,y+z,y+h-z,y+h];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)ctx.drawImage(p,a[i],b[j],a[i+1]-a[i],b[j+1]-b[j],u[i],v[j],u[i+1]-u[i],v[j+1]-v[j]);
}
function txt(s,x,y,n=18,c='#fff0cc',align='left',outline=false){
 ctx.font='900 '+n+'px ui-monospace, monospace';ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';
 if(outline){ctx.lineWidth=5;ctx.strokeStyle='#12233b';ctx.strokeText(s,x,y);}
 ctx.fillText(s,x,y);
}
function party(ms){
 const lights=['cyan','pink','pink','purple'],lamp=[419,530,739,856],size=[[171,170],[172,135],[151,131],[119,122]];
 for(let i=0;i<4;i++){
  const x=slots[i],k=kinds[i],active=pulseAt[i]!==undefined&&ms-pulseAt[i]<145&&ms>=pulseAt[i],bright=ms>=chart.break.fromMs&&ms<chart.break.toMs?.35:.82;
  ctx.save();ctx.globalAlpha=bright;ctx.translate(lamp[i],137);ctx.rotate(Math.atan2(lamp[i]-x,315));im('beam-'+lights[i],-94,0,188,365);ctx.restore();
  const bop=active&&!reduced?-7:0;
  im('dj-'+k,x-114,211+bop,228,275);
  im('podium-'+k,x-130,473,260,92);
  const [w,h]=size[i];im(k,x-w/2,497-h,w,h);
  if(active)im('sound-wave'+Math.floor(Math.min(5,(ms-pulseAt[i])/26)),x+36,360,90,90);
  box(x-112,521,224,38);
  txt(names[i],x-96,541,i===0?12:14,ink[i]);txt(i===user?'DU':String(playing[i]?.score??0),x+97,541,14,i===user?'#9dffd6':'#fff0cc','right');
 }
}
function rail(ms){
 const mine=playing[user];box(18,571,1244,132);
 const hitX=303,Y=630,pixelsPerMs=.415;
 ctx.strokeStyle='#8397be';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(146,Y);ctx.lineTo(1102,Y);ctx.stroke();
 ctx.save();ctx.beginPath();ctx.rect(146,578,956,114);ctx.clip();
 const beat=chart.samplesPerBeat*1000/chart.sampleRate;
 for(let b=Math.floor((ms-480)/beat);b<Math.ceil((ms+2100)/beat);b++){
  const x=hitX+(b*beat-ms)*pixelsPerMs;ctx.strokeStyle=b%4===0?'#6079aa':'#43577d';ctx.lineWidth=b%4===0?3:1.5;ctx.beginPath();ctx.moveTo(x,598);ctx.lineTo(x,660);ctx.stroke();
 }
 if(phase==='play'||phase==='count'||phase==='ready'){
  for(const n of chart.notes){
   const x=hitX+(n.atMs-ms)*pixelsPerMs;if(x<116||x>1139||mine?.done.has(n.id))continue;
   const id=n.break?'silent':n.accent?'accent':n.beat%1?'off-beat':'quarter';
   im('note-'+id,x-24,Y-24,48,48);
  }
 }
 im('target-'+(feedback&&ms-feedback.born<200?feedback.kind:'normal'),hitX-32,575,64,127);
 for(const p of sparks){
  const i=Math.floor((ms-p.at)/47);if(i>=0&&i<6)im(p.kind+i,p.x-51,p.y-51,102,102);
 }
 ctx.restore();sparks=sparks.filter(p=>ms-p.at<305);
 if(feedback&&ms-feedback.born<680){
  box(hitX-92,566,184,38);
  txt(feedback.text,hitX,586,15,feedback.kind==='perfect'?'#adffe0':feedback.kind==='miss'?'#ffb5c7':'#ffe389','center');
 }
 txt('TRYKK',81,619,15,'#ffdb73','center');txt('SPACE',81,643,14,'#c3d8f4','center');
 txt('KOMBO',1172,600,14,'#d6def2','center');txt('×'+(mine?.combo??0),1170,635,34,'#ffe279','center');txt((mine?.score??0)+' p',1170,672,17,'#fff0cc','center');
}
function draw(ms){
 if(!ready)return;
 ctx.imageSmoothingEnabled=true;im('bg',0,0,1280,720);ctx.imageSmoothingEnabled=false;
 party(ms);
 box(1073,15,188,61);im('timer',1089,31,30,30);txt('00:'+String(phase==='ready'?28:Math.max(0,Math.ceil((chart.durationMs-ms)/1000))).padStart(2,'0'),1135,45,23);
 rail(ms);
 if(ms>=chart.break.fromMs&&ms<chart.break.toMs&&phase==='play'){
  box(463,88,354,50);txt('KOMPPAUSE · HOLD TAKTEN',640,113,19,'#efc8ff','center');
 }
 if(phase==='ready'||phase==='loading'||phase==='count'){
  box(400,89,480,54);
  txt(phase==='ready'?'TREFF NOTA PÅ LYSSTREKEN':phase==='loading'?'KLARGJØR LYDEN':ms<-650?'2 …':'1 …',640,116,22,'#ffe497','center');
 }
 if(phase==='final'){
  box(425,173,430,253);txt('HVITEVARETOPPEN',640,205,24,'#ffdb70','center');
  R.rank(playing).forEach((p,i)=>{txt(p.place+'.',457,249+i*37,19,'#ffdb70');txt(names[p.id]+(p.id===user?' (du)':''),503,249+i*37,16,ink[p.id]);txt(p.score+' p',826,249+i*37,21,'#fff0cc','right');});
  txt('Beste kombo: '+playing[user].best,640,409,15,'#b7efd7','center');
 }
}
function frame(t){
 frameAt=t;const ms=['ready','loading'].includes(phase)?-300:clock();
 if(phase==='count'){const n=ms<-650?2:1;if(tick!==n){tick=n;shot('count-in',.48);}if(ms>=0){phase='play';shot('start-beep',.45);}}
 if(phase==='play')update(ms);
 board.dataset.phase=phase;draw(ms);
 $('start').disabled=!ready||!['ready','final'].includes(phase);
 $('start').textContent=phase==='final'?'Spill igjen':'Start låta';
 $('role').disabled=!['ready','final'].includes(phase);
 $('tap').disabled=phase!=='play';
 requestAnimationFrame(frame);
}
$('start').onclick=go;
$('tap').onclick=press;
$('role').onchange=()=>{if(phase==='ready'||phase==='final')user=Number($('role').value)||0;};
$('fx').onclick=()=>{fxOn=!fxOn;$('fx').textContent=fxOn?'Effekter på':'Effekter av';$('fx').setAttribute('aria-pressed',String(fxOn));if(fxGain)fxGain.gain.value=fxOn?.66:0;};
$('music').onclick=()=>{musicOn=!musicOn;$('music').textContent=musicOn?'Komp på':'Komp av';$('music').setAttribute('aria-pressed',String(musicOn));if(mixGain)mixGain.gain.value=musicOn?.54:0;};
window.addEventListener('keydown',e=>{
 if(e.repeat||e.target?.closest?.('select,input,button'))return;
 if(e.code==='Space'){e.preventDefault();if(['final','ready'].includes(phase))go();else press();}
});
board.addEventListener('pointerdown',e=>{if(phase==='play'&&e.button===0)press();});
Promise.all(Object.entries(files).map(([k,p])=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{images[k]=i;ok()};i.onerror=()=>no(Error(p));i.src=gameAsset('assets/'+p);}))).then(()=>{ready=true;status('Velg instrument og start. Bruk mellomrom, knappen eller trykk på banen.');requestAnimationFrame(frame);}).catch(e=>status('Kunne ikke laste '+e.message));

window.arcadeResult=()=>(phase==='final') && (rp=>({value:rp.score,place:rp.place,combo:playing[user].best}))(R.rank(playing).find(p=>p.id===user));
