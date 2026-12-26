import {loadDevice,writeDevice,locked} from './alarm-store.mjs'
import {nextReviewTime,reviewClock,scheduled} from './calendar.mjs'
import {getSyncLink} from './sync.mjs'
import {listProjects,getProject} from './project-data.mjs'
const endpoint='https://trace-reminders.rayanbraccio.workers.dev/device'
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/').padEnd(Math.ceil(s.length/4)*4,'=')),ch=>ch.charCodeAt(0))
const deviceID=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
const fail=code=>{throw Error(code)}
const supports=()=>isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window
const config=r=>({cadence:r.cadence,next:r.next,...reviewClock(r)})
export function payload(device){
 return {device:device.id,op:'set',endpoint:device.endpoint,schedules:device.jobs.map(j=>config(j.review))}
}
async function remote(input){
 const r=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),headers:{'content-type':'application/json'},body:JSON.stringify(input)})
 const result=await r.json()
 if(!r.ok)fail(result.error||'network')
 return result
}
async function subscribe(){
 const reg=await navigator.serviceWorker.register('/service-worker.mjs',{scope:'/',type:'module',updateViaCache:'none'})
 const sw=reg.installing||reg.waiting||reg.active
 if(!sw)fail('install')
 if(sw.state!=='activated')await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('install')),14000)
  sw.addEventListener('statechange',()=>{
   if(!['activated','redundant'].includes(sw.state))return
   clearTimeout(timer)
   if(sw.state==='activated')resolve()
   else reject(Error('install'))
  })
 })
 return reg
}
async function newDevice(){
 const reg=await subscribe()
 const old=await reg.pushManager.getSubscription()
 if(old)await old.unsubscribe()
 const id=deviceID()
 const {key}=await remote({device:id,op:'start'})
 const s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key)})
 return {id,endpoint:s.endpoint,jobs:[],expires:0}
}
async function stop(device){
 // Disable reads locally even if the network is down.
 await writeDevice({...device,jobs:[],expires:0,stopping:true})
 let stopped=false
 try{
  const reg=await navigator.serviceWorker?.getRegistration('/')
  const sub=await reg?.pushManager.getSubscription()
  if(sub&&sub.endpoint===device.endpoint)stopped=await sub.unsubscribe()
 }catch{}
 try{await remote({op:'stop',device:device.id});await writeDevice(null)}
 catch{if(!stopped)fail('stop')}
}
async function upload(item){
 if(!item.jobs.length)return stop(item)
 const {expires}=await remote(payload(item))
 if(!Number.isFinite(expires))fail('network')
 await writeDevice({...item,expires,changed:Date.now(),dirty:false})
}
async function adjust(device,active){
 const jobs=[]
 let changed=false
 for(const job of device.jobs){
  const p=active.find(p=>p.id===job.project)
  if(!p||!scheduled(p.review)){changed=true;continue}
  const review=config(p.review)
  const edited=JSON.stringify(review)!==JSON.stringify(job.review)
  if(edited)changed=true
  jobs.push(edited?{...job,review,enabledAt:Date.now()}:job)
 }
 if(!jobs.length){await stop(device);return}
 if(changed||device.dirty||device.expires-Date.now()<15*86400000){
  const next={...device,jobs,dirty:true}
  await writeDevice(next)
  await upload(next)
 }
}
export function pushControls(ctx){
 const {t,esc,lang,modal,note}=ctx
 const enabled=new Set()
 const isPush=id=>enabled.has(id)
 const err=e=>{
  switch(e.message){
   case 'permissions':return t('Notifications non autorisées. Vérifiez les permissions du navigateur ou utilisez le calendrier.','Notifications are blocked. Check browser permissions or use the calendar.')
   case 'limit':return t('Réessayez dans une minute.','Try again in one minute.')
   case 'date':return t('Choisissez une première date dans les 90 jours.','Select a first date within 90 days.')
   case 'stop':return t('Lectures coupées. Reconnectez-vous pour arrêter les rappels.','Reads disabled. Reconnect to stop notifications.')
   case 'full':return t('Limite de 24 projets sur ce navigateur.','Limit of 24 projects on this browser.')
   case 'stale':return t('Le projet ou la source a changé. Rouvrez ce contrôle.','Project or source changed. Reopen this review.')
   default:return t('Rappel indisponible sur ce navigateur. Utilisez le calendrier ou réessayez.','Reminder unavailable on this browser. Use the calendar or try again.')
  }
 }
 async function refresh(){
  enabled.clear()
  const item=await loadDevice()
  if(item?.expires>Date.now()&&supports()&&Notification.permission==='granted'&&!item.dirty)for(const j of item.jobs)enabled.add(j.project)
 }
 async function reconcile(){
  await locked(async()=>{
   const device=await loadDevice()
   if(!device)return
   if(device.stopping||!device.jobs.length||device.expires<Date.now()||!supports()||Notification.permission!=='granted')return stop(device)
   const reg=await navigator.serviceWorker.getRegistration('/')
   const sub=await reg?.pushManager.getSubscription()
   if(!sub||sub.endpoint!==device.endpoint)return stop(device)
   await adjust(device,await listProjects())
  })
  await refresh()
 }
 async function activate(p,revision){
  const next=nextReviewTime(p.review)
  if(!next||next>=Date.now()+90*86400000)fail('date')
  if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')fail('permissions')
  await locked(async()=>{
   const current=await getProject(p.id)
   if(!current||current.version!==p.version||revision&&revision!==(await getSyncLink(p.id))?.rev)fail('stale')
   let item=await loadDevice()
   if(!item||item.expires<=Date.now()||item.stopping)item=await newDevice()
   const jobs=item.jobs.filter(j=>j.project!==p.id)
   if(jobs.length>=24)fail('full')
   jobs.push({project:p.id,review:config(p.review),enabledAt:Date.now(),revision})
   await upload({...item,lang:lang(),jobs})
  })
  await refresh()
 }
 async function deactivate(id){
  await locked(async()=>{
   const item=await loadDevice()
   if(!item)return
   const next={...item,jobs:item.jobs.filter(j=>j.project!==id),dirty:true}
   await writeDevice(next)
   await upload(next)
  })
  await refresh()
 }
 function consent(p,link,job){
  const canSync=link&&link.cadence!=='off'
  modal(t('Rappel hors de Trace','Background reminder'),`<div class="studio"><p>${esc(p.data.name)} · ${reviewClock(p.review).time} · ${esc(reviewClock(p.review).zone)}</p>
  <p>${t('Votre navigateur peut afficher un rappel générique même si l’onglet est fermé. Trace enregistre sur Cloudflare l’adresse de notification du navigateur et les horaires, sans nom de projet, contenu ni jeton de source.','Your browser can display a generic reminder even with the tab closed. Trace stores the browser notification endpoint and schedule on Cloudflare. Project names, records and source tokens stay out of this service.')}</p>
  ${canSync?`<label class="inline"><input id="wakeSource" type="checkbox" ${link.rev===job?.revision?'checked':''}>${t('À réception du rappel, actualiser aussi la source liée si un relevé est dû.','When the reminder arrives, also refresh the linked source if a snapshot is due.')}</label>`:`<p class="hint">${t('Pour recevoir aussi un relevé, activez un suivi automatique dans Connexions puis revenez régler ce rappel.','For snapshots too, enable automatic refresh in Connections then edit this reminder.')}</p>`}
  <p class="hint">${t('Cette option dépend du navigateur, du réseau et des réglages de l’appareil. Ouvrez Trace régulièrement. L’abonnement expire après 90 jours sans renouvellement.','Delivery depends on your browser, network and device settings. Reopen Trace regularly. The subscription expires after 90 days without renewal.')}</p>
  <span role="alert"></span><button type="button" class="primary" id="allowPush">${t('Activer sur cet appareil','Enable on this device')}</button></div>`)
  document.querySelector('#allowPush').onclick=async e=>{
   const button=e.currentTarget
   button.disabled=true
   try{
    await activate(p,document.querySelector('#wakeSource')?.checked?link.rev:null)
    ctx.show('routines',false)
    note(t('Rappel activé','Reminder enabled'))
   }catch(e){button.disabled=false;button.previousElementSibling.textContent=err(e)}
  }
 }
 async function mountPush(el,p){
  if(!supports()){
   el.textContent=t('Utilisez le calendrier pour recevoir un rappel quand Trace est fermé. Sur iPhone, ajoutez Trace à l’écran d’accueil pour accéder aux notifications.','Use your calendar for reminders outside Trace. On iPhone, add Trace to the Home Screen to access notifications.')
   return
  }
  const device=await loadDevice(),link=await getSyncLink(p.id)
  if(!el.isConnected)return
  const job=device?.jobs.find(x=>x.project===p.id)
  const live=job&&device.expires>Date.now()&&!device.dirty&&Notification.permission==='granted'
  if(live)enabled.add(p.id);else enabled.delete(p.id)
  const active=live&&(job.revision&&job.revision===link?.rev&&link.cadence!=='off'?t('Rappel et lecture automatique activés','Reminder and automatic reading enabled'):t('Rappel activé','Reminder enabled'))
  const next=nextReviewTime(p.review)
  const date=next&&new Date(next).toLocaleString(lang(),{dateStyle:'medium',timeStyle:'short',timeZone:reviewClock(p.review).zone})
  el.innerHTML=`<div class="pushBar"><span>${active?active+' · '+esc(date):t('Même après fermeture de l’onglet','Even after closing the tab')}</span>
  <button type="button" class="small" data-push="open">${live?t('Régler','Edit'):t('Activer un rappel','Enable reminder')}</button>
  ${live?`<button type="button" class="small" data-push="test">${t('Tester','Test')}</button>`:''}
  ${job?`<button type="button" class="small" data-push="off">${t('Désactiver','Disable')}</button>`:''}</div><span class="hint" role="status"></span>`
  el.onclick=async e=>{
   const btn=e.target.closest('button[data-push]')
   if(!btn||btn.disabled)return
   if(btn.dataset.push==='open')return consent(p,link,job)
   btn.disabled=true
   const info=el.querySelector('[role=status]')
   try{
    if(btn.dataset.push==='off'){await deactivate(p.id);ctx.show('routines',false)}
    else{await remote({op:'test',device:device.id});info.textContent=t('Test transmis au service de notifications. Vérifiez votre appareil.','Test sent to the notification service. Check your device.')}
   }catch(e){info.textContent=err(e)}
   finally{btn.disabled=false}
  }
 }
 return {mountPush,isPush,onReviewChange:reconcile,reconcile,refresh}
}
