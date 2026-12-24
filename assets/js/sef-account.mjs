import {config} from './staging-config.mjs'
import {createSefClient} from './sef-stage-client.mjs'
const recoveryKey='sef:final:passed:v1'
export function remember(binding,ref){
  try {sessionStorage.setItem(recoveryKey,JSON.stringify({binding,...ref}))}catch{}
}
function forget(){try{sessionStorage.removeItem(recoveryKey)}catch{}}
export async function recover(binding,status){
  let saved
  try{saved=JSON.parse(sessionStorage.getItem(recoveryKey))}catch{return}
  if(!saved)return
  const {attemptId,language,version}=saved
  if(!binding||binding!==saved.binding||version!=='0.2'||!['ar','fr'].includes(language)||
    typeof attemptId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(attemptId)){
    forget();return
  }
  const ref={attemptId,language,version}
  const r=await status(ref)
  if(r.state==='submitted'&&r.passed===true&&r.certificateEligible===true)return ref
  forget()
}
// Server-backed recovery works across devices, even when sessionStorage is unavailable.
export async function recoverPassed(call){
  const r=await call('final/recover',{})
  if(r?.state==='absent'&&Object.keys(r).length===1)return null
  if(!r||Object.keys(r).length!==8||r.state!=='submitted'||r.passed!==true||
    r.certificateEligible!==true||!Number.isInteger(r.score)||r.score<23||r.score>30||
    r.total!==30||r.version!=='0.2'||!['ar','fr'].includes(r.language)||
    typeof r.attemptId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(r.attemptId))throw Error('invalid_recovery')
  return {ref:{attemptId:r.attemptId,language:r.language,version:r.version},
    result:{state:'submitted',score:r.score,total:r.total,passed:true,certificateEligible:true}}
}
export function previewAllowed(loc,lang){
  return ['https://consutrain.com','https://www.consutrain.com'].includes(loc.origin) && ['ar','fr'].includes(lang) &&
    ['','index.html'].some(end=>loc.pathname===(lang==='fr'?'/fr':'')+'/learn/startup-engineering/'+end)
}
const bytes = s => new TextEncoder().encode(s)
const encode = b => btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
export async function digest(name) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(name))),x=>x.toString(16).padStart(2,'0')).join('')
}
function device(value) {
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('consutrain-device',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('keys')
    open.onerror=open.onblocked=()=>reject(Error('storage'))
    open.onsuccess=()=>{
      const db=open.result
      const tx=db.transaction('keys',value?'readwrite':'readonly')
      const keys=tx.objectStore('keys')
      const req=value?keys.put(value,'active'):keys.get('active')
      tx.oncomplete=()=>{db.close();resolve(req.result)}
      tx.onabort=()=>{db.close();reject(Error('storage'))}
    }
  })
}
export async function api(path,data={},key) {
  const method=['/v1/account/profile','/v1/auth/config','/v1/auth/session'].includes(path)?'GET':'POST'
  const headers={'X-CT08':'1','Content-Type':'application/json'}
  if(!['/v1/auth/login','/v1/auth/verify','/v1/auth/config','/v1/auth/register'].includes(path)){
    if(!key?.privateKey) throw Error('session')
    const time=String(Math.floor(Date.now()/1000)), nonce=crypto.randomUUID()
    const msg=JSON.stringify([key.binding,method+' '+path,time,nonce,data])
    const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key.privateKey,bytes(msg))
    headers['X-CT08-Proof']=[time,nonce,encode(sig)].join('.')
  }
  const response=await fetch(path,{method,headers,body:method==='POST'?JSON.stringify(data):undefined,
    credentials:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(45000)})
  const result=await response.json()
  if(!response.ok) throw Error(response.status===401?'session':result.error)
  return result
}
export function eligible(p) {
  return p.eligible===true && p.passed.length===20 && new Set(p.passed).size===20 &&
    p.passed.every(x=>/^s(0[1-9]|1\d|20)exam$/.test(x))
}
export function stagePolicy(stage){
  return stage==='s10exam'?[20,16]:stage==='s11exam'?[12,10]:[10,8]
}
export function mount(loadDevice=device,bridge=null){
  const language=document.documentElement.lang==='fr'?'fr':'ar'
  const t=(ar,fr)=>language==='ar'?ar:fr
  const stage=new URLSearchParams(location.search).get('lesson')
  const isStage=/^s(0[1-9]|1\d|20)exam$/.test(stage)
  const quiz=null // Existing V2 gate remains sole owner of formative quiz.
  let waiting=false
  const marker='sef:pilot:return:'+language
  let validated=false
  quiz?.addEventListener('submit',async event=>{
    if(validated)return
    event.preventDefault()
    event.stopImmediatePropagation()
    if(quiz.hidden||busy||!key)return
    const gen=epoch
    busy=true
    try{
      if(bridge)await previewSession()
      else if(!(await auth('session'))?.verified_at)throw Error('session')
      if(gen!==epoch||quiz.hidden)return
      validated=true
      quiz.requestSubmit()
    }catch{
      if(gen===epoch){reset();message.textContent=t('تحقق من الجلسة مجدداً','Vérifiez à nouveau la session')}
    }finally{validated=false;busy=false}
  },true)
  function lock(){
    if(!quiz)return
    quiz.hidden=quiz.inert=true
    quiz.style.display='none'
  }
  function unlock(){
    if(!quiz||!waiting)return
    waiting=false
    try{sessionStorage.removeItem(marker)}catch{}
    quiz.hidden=quiz.inert=false
    quiz.style.display=''
    gate.hidden=true
    quiz.tabIndex=-1
    quiz.focus()
    quiz.scrollIntoView({block:'start'})
  }
  function accountUrl(register){
    const url=new URL(bridge.loginTarget('pilot'))
    if(register)url.searchParams.set('mode','register')
    return url.href
  }
  async function previewSession(){
    const r=await currentRequest(bridge.call('session'))
    if(r?.authenticated!==true ||
       typeof r.subject!=='string' ||
       !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(r.subject))
      throw Error('unauthenticated')
    if(key?.binding && key.binding!==r.subject){
      forget()
      reset()
      throw Error('session')
    }
    return r
  }
  const panel=document.createElement('section')
  panel.style.cssText='border:1px solid #a6b8ca;border-radius:12px;padding:1rem;margin-block:1rem;overflow-wrap:anywhere;min-width:0'
  document.querySelector('#sef-dynamic').before(panel)
  function add(parent,tag,text=''){
    const el=document.createElement(tag)
    el.textContent=text
    if(['button','input','fieldset'].includes(tag)) el.style.cssText='font:inherit;box-sizing:border-box;max-width:100%;min-width:0;margin-block:.35rem;padding:.45rem'
    parent.append(el)
    return el
  }
  add(panel,'h2',t('حسابي والتقييم الرسمي','Mon compte et évaluations officielles'))
  const message=add(panel,'p')
  message.role='status'
  const body=add(panel,'div')
  let key,ref,timer,busy=false,epoch=0
  async function currentRequest(promise){
    const generation=epoch
    const response=await promise
    if(generation!==epoch)throw Error('stale')
    return response
  }
  const auth=(path,data)=>currentRequest(api('/v1/auth/'+path,data,key))
  const sef=async(path,data={})=>{
    if(!bridge)
      return currentRequest(api('/v1/account/sef/'+path,data,key))
    await previewSession()
    return currentRequest(bridge.call(path,data))
  }
  const profile=async()=>{
    if(!bridge)
      return currentRequest(api('/v1/account/profile',{},key))
    await previewSession()
    return currentRequest(bridge.call('profile',{}))
  }
  function clear(){
    clearInterval(timer)
    body.replaceChildren()
  }
  let gate
  function reset(){
    epoch++
    clear()
    lock()
    key=ref=null
    message.textContent=''
    button(t('فتح حسابي','Accéder à mon compte'),connect)
    if(quiz){
      const b=button(t('دخول اختبار الدرس الأول','Accéder au quiz de la première leçon'),async()=>{
        waiting=true
        await connect()
      })
      quiz.before(b)
      if(gate)gate.remove()
      gate=b
    }
  }
  function button(label,fn){
    const b=add(body,'button',label)
    b.type='button'
    b.onclick=async()=>{
      if(busy)return
      busy=true
      b.disabled=true
      const current=epoch
      message.textContent=t('جار التحقق…','Vérification…')
      try{
        await fn()
        if(current===epoch)message.textContent=''
      }catch(e){
        if(current!==epoch)return
        if(['session','unauthenticated','sef_access_unavailable'].includes(e.message)){forget();reset();login()}
        if(e.message==='name_changed'){clear();button(t('مراجعة الاسم','Revoir le nom'),confirmName)}
        message.textContent=({
          consent:t('يلزم قبول الشروط والخصوصية','Acceptez les conditions et la confidentialité'),
          registration_unavailable:t('التسجيل مغلق حالياً','Inscriptions fermées'),
          session:t('يرجى تسجيل الدخول','Veuillez vous connecter'),
          name_changed:t('تغير الاسم. أكده مجددا','Nom modifié. Confirmez à nouveau.'),
          identity_required:t('أكمل ملف الحساب','Complétez votre profil'),
          conflict:t('تحقق من لغة المحاولة النشطة','Vérifiez la langue de la tentative active'),
          expired:t('انتهى الوقت','Temps écoulé'),
          attempt_rejected:t('رفض الخادم المحاولة. تحقق من الحد والأهلية','Tentative refusée. Vérifiez le plafond et les conditions.')
        })[e.message]||t('تعذر إتمام العملية. تحقق ثم أعد المحاولة','Opération impossible. Vérifiez puis réessayez.')
      }finally{
        busy=false
        b.disabled=false
        if(current!==epoch && !document.hidden && key)reset()
      }
    }
    return b
  }
  function login(register=false,version){
    if(bridge){
      clear()
      const go=register=>{
        if(isStage){
          const target=new URL(bridge.loginTarget(stage))
          if(register)target.searchParams.set('mode','register')
          location.assign(target.href)
        }else if(waiting){
          try{sessionStorage.setItem(marker,'1')}catch{}
          location.assign(accountUrl(register))
        }else{
          const url=new URL(config.identityOrigin+(language==='fr'?'/fr':'')+'/account/')
          if(register)url.searchParams.set('mode','register')
          location.assign(url.href)
        }
      }
      button(t('تسجيل الدخول','Connexion'),()=>go(false))
      button(t('إنشاء حساب','Créer un compte'),()=>go(true))
      panel.scrollIntoView({block:'start'})
      return
    }
    clear()
    const email=add(add(body,'label',t('بريد الحساب ','Adresse du compte ')),'input')
    email.type='email'
    email.required=true
    let consent
    if(register){
      for(const [text,hash] of [[t('شروط الحساب','Conditions du compte'),''],[t('سياسة الخصوصية','Politique de confidentialité'),'#privacy']]){
        const a=add(body,'a',text)
        a.href=(language==='fr'?'/fr':'')+'/account/terms.html'+hash
        a.target='_blank';a.rel='noopener noreferrer'
      }
      consent=add(add(body,'label',t('أوافق على شروط الحساب وسياسة الخصوصية','J’accepte les conditions du compte et la politique de confidentialité')),'input')
      consent.type='checkbox'
    }else button(t('إنشاء حساب','Créer un compte'),async()=>{
      const cfg=await currentRequest(api('/v1/auth/config'))
      if(!cfg.registration||!cfg.legalVersion)throw Error('registration_unavailable')
      login(true,cfg.legalVersion)
    })
    if(waiting)panel.scrollIntoView({block:'start'})
    button(t('إرسال رمز الدخول','Envoyer le code'),async()=>{
      if(!email.reportValidity())return
      if(register&&!consent.checked)throw Error('consent')
      const {challengeId}=await auth(register?'register':'login',{language,email:email.value.trim(),...(register?{accepted:true,version,purpose:'register'}:{})})
      clear()
      const code=add(add(body,'label',t('رمز الدخول ','Code reçu ')),'input')
      code.inputMode='numeric'
      code.autocomplete='one-time-code'
      button(t('تسجيل الدخول','Connexion'),async()=>{
        const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify'])
        const binding=crypto.randomUUID()
        const deviceKey=encode(await crypto.subtle.exportKey('spki',pair.publicKey))
        const r=await auth('verify',{challengeId,code:code.value.trim(),deviceBinding:binding,deviceKey})
        if(r.authenticated!==true)throw Error()
        await currentRequest(loadDevice({binding,privateKey:pair.privateKey}))
        await connect()
      })
      button(t('البدء مجددا','Recommencer'),login)
    })
  }
  async function connect(){
    if(bridge){
      let session
      try{session=await previewSession()}catch(e){
        if(e.message==='unauthenticated')return login()
        throw e
      }
      key={binding:session.subject}
      unlock()
      return home()
    }
    key=await currentRequest(loadDevice())
    if(!key)return login()
    if(waiting){
      const user=await auth('session')
      if(!user?.verified_at)throw Error('session')
      unlock()
    }
    await home()
  }
  const back=()=>button(t('العودة إلى حسابي','Retour au compte'),home)
  async function stageCall(action,data){
    return sef(action,data)
  }
  async function home(){
    const p=await stageCall('progress',{})
    clear()
    if(bridge)add(body,'a',t('حسابي','Mon compte')).href=config.identityOrigin+(language==='fr'?'/fr':'')+'/account/'
    else button(t('خروج','Déconnexion'),async()=>{await auth('logout');forget();reset()})
    add(body,'p',t('المراحل المجتازة ','Étapes validées ')+p.passed.length+'/20 · '+p.passed.map(x=>x.slice(1,3)).sort().join(', '))
    const next=Array.from({length:20},(_,i)=>'s'+String(i+1).padStart(2,'0')+'exam').find(x=>!p.passed.includes(x))
    if(next)add(body,'a',t('أول مرحلة غير مجتازة','Première étape à valider')).href='?lesson='+next+'#lesson'
    if(isStage){
      const [count,min]=stagePolicy(stage)
      button(t('بدء أو استئناف اختبار المرحلة','Commencer ou reprendre l’épreuve')+' · '+min+'/'+count+' · 45 min',async()=>{
        const template=document.querySelector('#sef-stage-items')
        if(template?.dataset.stage!==stage)throw Error('missing_stage')
        const items=Array.from(template.content.children,row=>{
          const [stem,...labels]=row.children
          if(!stem?.textContent.trim()||labels.length!==3||labels.some(l=>!l.textContent.trim()))throw Error('bad_stage')
          return {text:stem.textContent,options:labels.map((l,id)=>({id,text:l.textContent}))}
        })
        if(items.length!==count)throw Error('bad_stage')
        const {attemptId}=await stageCall('issue',{stage,language})
        if(typeof attemptId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(attemptId))throw Error('invalid_attempt')
        exam(items,{attemptId})
      })
    }


    let recovered=null, recoveryReady=false
    if(eligible(p)){
      try{
        recovered=await currentRequest(recoverPassed(sef))
        recoveryReady=true
        if(recovered)ref=recovered.ref
      }catch(e){
        if(['session','stale','unauthenticated','sef_access_unavailable'].includes(e.message))throw e
        ref=null
        add(body,'p',t('تعذر استرجاع نتيجة النهائي. أعد المحاولة دون بدء اختبار جديد.','Résultat du final indisponible. Réessayez sans démarrer une nouvelle tentative.'))
        button(t('إعادة التحقق','Réessayer la vérification'),home)
      }
    }else ref=null
    add(body,'p',t('النهائي بعد اجتياز 20 مرحلة · ساعة · خمس محاولات شاملة المنتهية عبر اللغتين','Final après 20 étapes validées · 1 heure · 5 tentatives, expirations comprises, toutes langues confondues'))
    if(eligible(p)&&recoveryReady&&!recovered)button(t('بدء أو استئناف النهائي ','Commencer ou reprendre le final ')+'23/30',async()=>{
      const {attemptId,version,expiresAt}=await sef('final/issue',{language})
      ref={attemptId,version,language}
      const items=[]
      for(let page=1;page<=6;page++)items.push(...(await sef('final/questions',{...ref,page})).items)
      exam(items,ref,expiresAt)
    })
    if(recovered){
      add(body,'p',(t('ناجح','Réussi'))+' · '+recovered.result.score+'/'+recovered.result.total)
      button(t('نتيجة النهائي','Résultat du final'),async()=>result(await sef('final/status',ref),true))
      button(t('مراجعة الاسم','Vérifier le nom'),confirmName)
    }else if(ref&&recoveryReady)button(t('نتيجة النهائي','Résultat du final'),async()=>result(await sef('final/status',ref),true))
    statusButton()
  }
  function exam(items,attempt,expiry){
    const final=!!attempt.version
    if(items.length!==(final?30:stagePolicy(stage)[0])||items.some(q=>q.options.length!==3))throw Error()
    clear()
    add(body,'h3',t('تقييم رسمي','Évaluation officielle'))
    const clock=add(body,'strong')
    const selections=items.map((q,i)=>{
      const field=add(body,'fieldset')
      add(field,'legend',q.text)
      const inputs=q.options.map(o=>{
        const label=add(field,'label')
        label.style.display='block'
        const input=add(label,'input')
        input.type='radio'
        input.name='official-'+i
        label.append(o.text)
        return input
      })
      return ()=>q.options[inputs.findIndex(el=>el.checked)]?.id
    })
    button(t('إرسال الإجابات','Valider les réponses'),async()=>{
      if(selections.some(get=>get()==null))throw Error()
      const answers=selections.map((get,i)=>final?{id:items[i].id,optionId:get()}:get())
      if(final)return result(await sef('final/submit',{...attempt,answers}),true)
      const r=await stageCall('submit',{attemptId:attempt.attemptId,answers})
      if(r.total!==items.length||!Number.isInteger(r.score)||r.score<0||r.score>r.total||typeof r.passed!=='boolean')throw Error()
      result(r,false)
    })
    back()
    if(final){
      const tick=()=>{
        const seconds=Math.max(0,Math.ceil((expiry-Date.now())/1000))
        clock.textContent=t('الثواني المتبقية ','Secondes restantes ')+seconds
        if(!seconds&&!busy){clear();button(t('التحقق من النتيجة','Vérifier le résultat'),async()=>result(await sef('final/status',attempt),true));back()}
      }
      timer=setInterval(tick,1000)
      tick()
    }
  }
  function result(r,final){
    clear()
    back()
    if(final && r.state!=='submitted'){
      add(body,'p',r.state==='expired'?t('انتهت المحاولة','Tentative expirée'):t('محاولة نشطة','Tentative active'))
      return
    }
    add(body,'p',(r.passed?t('ناجح','Réussi'):t('غير ناجح','Non validé'))+' · '+r.score+'/'+r.total)
    if(final && r.passed && r.certificateEligible)remember(key.binding,ref)
    if(final && r.passed && r.certificateEligible)button(t('مراجعة الاسم','Vérifier le nom'),confirmName)
  }
  function statusButton(){
    button(t('حالة الشهادة','Suivi du certificat'),async()=>{
      const p=await stageCall('progress',{})
      if(!eligible(p)){
        clear()
        add(body,'p',t('يجب اجتياز اختبارات المراحل العشرين والاختبار النهائي للحصول على الشهادة.','Vous devez réussir les évaluations des 20 étapes ainsi que l’examen final pour obtenir votre certificat.'))
        back()
        return
      }
      const r=await sef('certificate/status')
      if(r.state==='absent'){
        clear()
        add(body,'p',t('يجب اجتياز الاختبار النهائي ثم طلب الشهادة. إذا كنت قد اجتزته، تحقق من نتيجته واطلب الشهادة.','Vous devez réussir l’examen final puis demander votre certificat. Si vous l’avez déjà réussi, consultez votre résultat et demandez le certificat.'))
        back()
        return
      }
      status(r)
    })
  }
  function status(r){
    clear()
    const states={absent:t('لا يوجد طلب','Aucune demande'),queued:t('قيد المعالجة','En traitement'),issued:t('صدرت','Émis'),
      accepted:t('قُبل الإرسال','Envoi accepté'),delivered:t('تم التسليم','Livré'),review:t('قيد المراجعة','En vérification')}
    add(body,'p',states[r.state]+(r.delivery?' · '+states[r.delivery]:''))
    statusButton()
    back()
  }
  async function confirmName(){
    const {name}=await profile()
    clear()
    back()
    if(!name)return add(body,'p',t('أكمل الاسم في ملف الحساب','Complétez votre nom dans le profil'))
    add(body,'bdi',name).style.whiteSpace='pre-wrap'
    function check(text){
      const label=add(body,'label')
      label.style.display='block'
      const input=add(label,'input')
      input.type='checkbox'
      label.append(text)
      return input
    }
    const confirmed=check(t('أؤكد الاسم المسجل للشهادة','Je confirme le nom inscrit pour le certificat'))
    const legal=check(t('أقر بأن الاسم مصرح به ولا يثبت هويتي قانونيا','Je reconnais que ce nom déclaré ne prouve pas mon identité légale'))
    button(t('طلب الشهادة','Demander le certificat'),async()=>{
      if(!confirmed.checked||!legal.checked)throw Error()
      status(await sef('certificate/request',{...ref,nameConfirmed:true,legalAcknowledgment:true,nameDigest:await digest(name)}))
    })
    statusButton()
  }
  window.addEventListener('pagehide',reset)
  window.addEventListener('focus',async()=>{
    if(!key||busy)return
    const generation=epoch
    try{
      if(bridge)await previewSession();else await auth('session')
    }catch{
      if(generation===epoch)reset()
    }
  })
  window.addEventListener('pageshow',e=>{if(e.persisted)reset()})
  reset()
  if(bridge&&quiz){
    try{
      if(sessionStorage.getItem(marker)==='1'){
        sessionStorage.removeItem(marker)
        gate.onclick()
      }
    }catch{}
  }
}
import officialItems from './sef-official-items.mjs';
if(previewAllowed(location,document.documentElement.lang)&&window.top===window&&window.isSecureContext){
 const lang=document.documentElement.lang;
 const stage=new URLSearchParams(location.search).get('lesson');
 const html=officialItems[lang]?.[stage];
 if(html){const doc=new DOMParser().parseFromString(html,'text/html');const tpl=doc.querySelector('#sef-stage-items');if(tpl)document.querySelector('#sef-dynamic').append(document.importNode(tpl,true));}
 mount(device,createSefClient({...config,webOrigin:location.origin}));
}
