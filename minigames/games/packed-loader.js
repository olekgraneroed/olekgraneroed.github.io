/* Static Pages build: pack graphics/sounds together per game for fewer requests. */
(() => {
 const scripts=JSON.parse(document.currentScript.dataset.scripts);
 const load=async url=>{
  const r=await fetch(url);
  if(!r.ok)throw Error('Fikk ikke lastet '+url);
  return r;
 };
 async function start(){
  // Seed and cross-frame bridge must run first, before game rule modules.
  const m=await (await load('pack.json')).json();
  const pieces=await Promise.all(m.parts.map(async name=>(await load(name)).arrayBuffer()));
  const data=new Blob(pieces),urls=new Map();
  window.gameAsset=path=>{
   if(urls.has(path))return urls.get(path);
   const def=m.assets[path];if(!def)return path;
   const [offset,length,mime]=def;
   const url=URL.createObjectURL(data.slice(offset,offset+length,mime));urls.set(path,url);return url;
  };
  for(const path of scripts)await new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src=path;s.onload=resolve;s.onerror=reject;document.head.append(s);
  });
  addEventListener('pagehide',()=>{for(const u of urls.values())URL.revokeObjectURL(u)},{once:true});
 }
 start().catch(e=>{
  const token=new URLSearchParams(location.search).get('token');
  parent.postMessage({arcade:true,type:'error',token,message:e.message||'Kunne ikke laste spillet.'},location.origin==='null'?'*':location.origin);
 });
})();
