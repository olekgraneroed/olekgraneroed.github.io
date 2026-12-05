'use strict';
(() => {
 const game=location.pathname.match(/\/games\/(\d+)\//)?.[1]||'00';
 const p=new URLSearchParams(location.search),token=p.get('token'),target=location.origin==='null'?'*':location.origin;
 document.body.dataset.arcadeGame=game;
 document.body.style.setProperty('--ambient',`url("${new URL('../../art/'+game+'.webp',location.href).href}")`);
 window.arcadeSeed=Number(p.get('seed'))>>>0||48297;
 window.arcadeRandom=()=>{
  let x=window.arcadeSeed;return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
 };
 const standalone=window.parent===window||!token;
 if(standalone)return;
 let finished=false,ready=false,phase='',latched=false;
 const start=document.querySelector('#start'),board=document.querySelector('#board');
 const out=(type,args={})=>parent.postMessage({arcade:true,token,type,...args},target);
 window.addEventListener('message', e=>{
  if(e.source!==parent||(location.origin!=='null'&&e.origin!==location.origin)||e.data?.token!==token)return;
  if(e.data.type==='focus')board.focus();
  if(e.data.type==='begin'){if(e.data.automatic)start.click();else board.focus();}
  if(e.data.type==='options'){
   const a=document.querySelector('#sound')||document.querySelector('#fx');
   if(a&&String(e.data.sound)!==a.getAttribute('aria-pressed'))a.click();
   if(game==='08'&&!e.data.sound){const b=document.querySelector('#music');if(b?.getAttribute('aria-pressed')==='true')b.click();}
  }
 });
 start.addEventListener('click',()=>{if(!finished&&!start.disabled){latched=true;out('played')}});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){out('menu');return}
  if(finished&&e.target===board&&[' ','Enter','r','R'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 function pulse(){
  const n=board.dataset.phase;
  if(!ready&&n&&n!=='load'){ready=true;out('ready')}
  if(n&&phase!==n){phase=n;out('phase',{phase});}
  if(!finished&&window.arcadeResult){
   const result=window.arcadeResult();
   if(result){
    finished=true;window.arcadeLocked=true;document.body.dataset.arcadeLocked='true';
    out('finish',{result});
   }
  }
  requestAnimationFrame(pulse);
 }
 requestAnimationFrame(pulse);
 addEventListener('error',e=>{if(e instanceof ErrorEvent)out('error',{message:String(e.message).slice(0,250)})});
})();
