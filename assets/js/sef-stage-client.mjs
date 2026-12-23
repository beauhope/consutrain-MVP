// Import into an isolated SEF staging page, not the public learning bundle.
export function createSefClient({identityOrigin,webOrigin,timeout=45000}){
 if(location.origin!==webOrigin||new URL(identityOrigin).origin!==identityOrigin||!identityOrigin.startsWith('https://')||identityOrigin===webOrigin)throw Error('wrong SEF origin');
 const frame=document.createElement('iframe');frame.hidden=true;frame.title='SEF identity bridge';
 const pending=new Map();let readyResolve,readyReject,closed=false;
 const ready=new Promise((res,rej)=>{readyResolve=res;readyReject=rej;});
 ready.catch(()=>{}); // prevent unhandled rejection if no RPC was requested
 const readyTimer=setTimeout(()=>readyReject(Error('unavailable')),timeout);
 function receive(e){
  if(e.origin!==identityOrigin||e.source!==frame.contentWindow||!e.data)return;
  if(e.data.type==='sef-production-ready-v1'){clearTimeout(readyTimer);readyResolve();return;}
  if(e.data.type!=='sef-production-result-v1')return;
  const p=pending.get(e.data.id);if(!p)return;
  pending.delete(e.data.id);clearTimeout(p.timer);
  if(e.data.ok===true)p.resolve(e.data.result);else p.reject(Error(['unauthenticated','attempt_rejected','invalid_submission','conflict','expired','sef_access_unavailable','sef_timeout','name_changed','identity_required','ineligible'].includes(e.data.error)?e.data.error:'unavailable'));
 }
 window.addEventListener('message',receive);
 frame.src=identityOrigin+'/sef-production-frame?parent='+encodeURIComponent(webOrigin);document.body.append(frame);
 async function call(action,data={}){

  if(closed)throw Error('unavailable');await ready;if(closed)throw Error('unavailable');
  const id=crypto.randomUUID();
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{pending.delete(id);reject(Error('sef_timeout'));},timeout);
   pending.set(id,{resolve,reject,timer});
   frame.contentWindow.postMessage({type:'sef-production-rpc-v1',id,action,data},identityOrigin);
  });
 }
 function loginTarget(lesson='pilot'){
  if(!/^(?:pilot|d02|d03|s01exam|s(?:0[2-9]|1[0-9]|20)(?:d0[1-6]|exam))$/.test(lesson))throw Error('invalid lesson');
  const fr=document.documentElement.lang==='fr',path=(fr?'/fr':'')+'/learn/startup-engineering/';
  const ret=webOrigin+path+'?lesson='+lesson+'#lesson';
  const u=new URL(identityOrigin+(fr?'/fr':'')+'/account/');u.searchParams.set('return',ret);
  return u.href;
 }
 async function enterLesson(lesson='pilot'){
  // On a second failed check after return, do not trap the learner in a redirect loop.
  try {const r=await call('session');if(r?.authenticated!==true)throw Error('unavailable');sessionStorage.removeItem('sef-production-login');return true;}
  catch(e){
   if(e.message!=='unauthenticated')throw e;
   const key='sef-production-login',previous=Number(sessionStorage.getItem(key)||0);
   if(Date.now()-previous<120000)throw Error('session_not_available_in_frame');
   sessionStorage.setItem(key,String(Date.now()));location.assign(loginTarget(lesson));return false;
  }
 }
 function close(){closed=true;clearTimeout(readyTimer);readyReject(Error('unavailable'));window.removeEventListener('message',receive);for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('unavailable'));}pending.clear();frame.remove();}
 return {call,loginTarget,enterLesson,close};
}
