// Classic script loaded immediately before </body> in the existing calendar.
// Requires existing qaRequest, qaSync, activeProfile; does not touch scoring or sync.
(()=>{
 'use strict';
 const cutoff=Date.parse('2026-12-30T10:00:00+03:00');
 const doors=document.querySelector('.doors');
 if(!doors||typeof qaRequest!=='function')return;
 const cta=document.createElement('button');cta.type='button';cta.className='mf-wrapped-cta';cta.hidden=true;
 cta.textContent='✦ Твои мандариновые итоги';
 doors.after(cta);
 const style=document.createElement('style');
 style.textContent='.mf-wrapped-cta{display:block;width:100%;margin-top:16px;padding:12px 16px;border:1px solid #bba0f5;border-radius:999px;background:linear-gradient(155deg,#9b76ed,#7950d9 55%,#6840c3);color:#fff;font:inherit;font-weight:750;box-shadow:inset 0 1px 3px #ffffff80,inset 0 -2px 5px #4f259b40,0 3px 9px #5935a744;cursor:pointer}.mf-wrapped-cta[hidden]{display:none!important}body dialog.mf-wrapped-dialog[open]{position:fixed!important;inset:0!important;display:grid!important;grid-template-rows:max-content minmax(0,1fr)!important;grid-template-columns:minmax(0,1fr)!important;align-items:stretch!important;justify-items:stretch!important;align-self:stretch!important;justify-self:stretch!important;width:100%!important;height:100%!important;height:100dvh!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:#eee2fa!important;overflow:hidden!important;color:#583e7c;box-sizing:border-box!important;gap:0!important}body dialog.mf-wrapped-dialog::backdrop{background:#e5daf8!important;backdrop-filter:none!important}.mf-wrapped-close{justify-self:end!important;align-self:center!important;width:auto!important;height:auto!important;min-height:0!important;max-width:100%!important;margin:max(6px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 4px 10px!important;border:1px solid #d6c7eb;border-radius:999px;padding:8px 15px;background:#fffc;color:#654197;font:inherit;font-weight:700;cursor:pointer}body dialog.mf-wrapped-dialog[open]>iframe{display:block!important;align-self:stretch!important;justify-self:stretch!important;min-height:0!important;min-width:0!important;width:100%!important;height:100%!important;max-height:none!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important;background:#eee2fa;box-sizing:border-box!important}';
 document.head.append(style);
 let context=null,payload=null,busy=false,nextCheck=0,epoch=0,dialog=null,frame=null;
 const active=()=>typeof qaSync!=='undefined'&&qaSync&&typeof activeProfile!=='undefined'&&activeProfile===qaSync.id?qaSync:null;
 function close(){if(dialog){const d=dialog;dialog=null;frame=null;d.close();d.remove();if(!cta.hidden)cta.focus({preventScroll:true});}}
 function reset(c){close();context=c;payload=null;busy=false;nextCheck=0;epoch++;cta.hidden=true;}
 async function refresh(){
  const c=active();if(c!==context)reset(c);
  if(!c||Date.now()<cutoff||busy||payload||Date.now()<nextCheck||!navigator.onLine||document.visibilityState==='hidden')return;
  // Only fetch after the deadline. Server enforces its own cutoff and release switch.
  const seq=epoch;busy=true;nextCheck=Date.now()+120000;
  try{
   const res=await qaRequest({action:'getWrapped',token:c.token});
   if(seq!==epoch||c!==active())return;
   if(res.wrapped?.version!==1)return;
   payload=res.wrapped;cta.hidden=false;
  }catch{/* Not released or no eligible snapshot; no CTA, retry quietly. */}
  finally{if(seq===epoch)busy=false;}
 }
 window.addEventListener('message',e=>{
  if(!frame||!dialog||e.source!==frame.contentWindow||e.origin!=='null'||e.data?.type!=='MF_WRAPPED_READY_V1'||!payload||active()!==context)return;
  // A sandboxed child has an opaque origin; send only to this exact WindowProxy.
  frame.contentWindow.postMessage({type:'MF_WRAPPED_PAYLOAD_V1',payload},'*');
 });
 cta.addEventListener('click',async()=>{
  const c=active();if(!c||c!==context||!payload||dialog)return;
  // Revalidate the flag and session on every opening (also honors the kill switch).
  cta.disabled=true;const seq=epoch;
  try{
   const res=await qaRequest({action:'getWrapped',token:c.token});
   if(seq!==epoch||c!==active()||res.wrapped?.version!==1)return;
   payload=res.wrapped;
   dialog=document.createElement('dialog');dialog.className='mf-wrapped-dialog';dialog.setAttribute('aria-label','Твой мандариновый декабрь');
   const back=document.createElement('button');back.type='button';back.className='mf-wrapped-close';back.textContent='В календарь ×';back.onclick=close;
   frame=document.createElement('iframe');frame.title='Твои итоги адвента';frame.setAttribute('sandbox','allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox');frame.src=new URL('wrapped.html?v=20261229.8',location.href).href;
   dialog.append(back,frame);document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.showModal();
  }catch{if(dialog){const d=dialog;dialog=null;frame=null;d.remove();}payload=null;cta.hidden=true;nextCheck=Date.now()+120000;}
  finally{cta.disabled=false;}
 });
 setInterval(()=>{const c=active();if(c!==context)reset(c);if(c&&!payload)refresh();},1000);
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('online',refresh);
 refresh();
})();
