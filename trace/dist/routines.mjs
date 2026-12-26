import {listProjects,getProject,persist,localDay,validDay,metrics} from './project-data.mjs'
import {cohort,outcome} from './review.mjs'

const scheduled=r=>['daily','weekly'].includes(r?.cadence)&&validDay(r.next)
const pref='trace.review.notifications.v1',seen='trace.review.last.v1'
const todayUTC=day=>Date.parse(day+'T00:00:00Z')
export function advance(r,today=localDay()){
 if(!scheduled(r)||!validDay(today)||today<r.next)return null
 const step=86400000*(r.cadence==='daily'?1:7),start=todayUTC(r.next)
 const next=new Date(start+(1+Math.floor((todayUTC(today)-start)/step))*step).toISOString().slice(0,10)
 return validDay(next)?next:null
}
export function status(p,today=localDay(),getCounts=cohort){
 const r=p.review,due=!!(scheduled(r)&&r.next<=today),late=metrics(p.data,today).late
 const counts=r?.threshold>0&&r.threshold<=100&&p.history?.length>=2?getCounts(p.history):null
 let rate='off'
 if(r?.threshold>0){
  if(!counts?.total)rate='empty'
  else rate=({met:'ok',missed:'below',uncertain:'uncertain'})[outcome(counts,r.threshold).verdict]
 }
 return {due,late,rate,counts,alert:!!(due||late||rate==='below'||rate==='uncertain')}
}

const text=s=>String(s).replace(/[\x00-\x1f\x7f]/g,' ').replace(/[\\,;]/g,c=>'\\'+c)
function fold(line){
 let bytes=0,out=''
 const encoder=new TextEncoder()
 for(const char of line){
  const n=encoder.encode(char).length
  if(bytes+n>75){out+='\r\n ';bytes=1}
  out+=char;bytes+=n
 }
 return out
}
export function calendar(p,lang='fr',now=new Date()){
 if(!scheduled(p.review)||!/^[a-zA-Z0-9_-]{8,80}$/.test(p.id))return null
 const title=lang==='fr'?'Contrôle Trace':'Trace review'
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Trace//Reviews//EN','CALSCALE:GREGORIAN',
  'BEGIN:VEVENT','UID:review-'+p.id+'@trace.nurturingravioli64.chatgpt.site',
  'DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',
  'DTSTART;VALUE=DATE:'+p.review.next.replaceAll('-',''),
  'RRULE:FREQ='+p.review.cadence.toUpperCase(),'TRANSP:TRANSPARENT',
  'SUMMARY:'+title+' · '+text(p.data.name),
  'URL:https://trace.nurturingravioli64.chatgpt.site/','BEGIN:VALARM','ACTION:DISPLAY',
  'DESCRIPTION:'+title,'TRIGGER:PT9H','END:VALARM','END:VEVENT','END:VCALENDAR',''
 ].map(fold).join('\r\n')
}
export function routines({t,lang,esc,bt,opt,modal,note,show}){
 const $=s=>document.querySelector(s)
 const labels=()=>({off:t('Désactivé','Off'),daily:t('Chaque jour','Daily'),weekly:t('Chaque semaine','Weekly')})
 const date=s=>new Date(s+'T00:00:00Z').toLocaleDateString(lang(),{dateStyle:'medium',timeZone:'UTC'})
 const error=e=>note(e?.code==='stale'?t('Projet modifié. Rouvrez-le avant de réessayer.','Project changed. Reopen it and try again.'):t('Projet local inaccessible. Vérifiez le stockage du navigateur.','Local project unavailable. Check your browser storage.'))
 const enabled=()=>{try{return 'Notification' in window&&Notification.permission==='granted'&&localStorage.getItem(pref)==='yes'}catch{return false}}
 function notify(n){
  if(!n||!enabled())return
  try{
   const key=localDay()+'-'+n
   if(localStorage.getItem(seen)===key)return
   new Notification('Trace',{body:t('Projets à vérifier aujourd’hui','Projects to review today')+' · '+n,tag:'trace-reviews'})
   localStorage.setItem(seen,key)
  }catch{/* The page alert stays available if system notifications are unsupported. */}
 }
 async function scan(){
  const target=$('#dueReviews')
  if(!target&&!enabled())return
  try{
   const n=(await listProjects()).filter(p=>status(p).alert).length
   if(target?.isConnected){
    target.hidden=!n
    target.innerHTML=n?bt('run-list',t('Projets à vérifier','Projects to review')+' · '+n,'list','light'):''
   }
   notify(n)
  }catch{if(target)target.hidden=true}
 }
 const rateLabels=()=>({empty:t('Deux relevés avec des dossiers ouverts au départ sont nécessaires','Two snapshots with initially open cases needed'),ok:t('Seuil atteint','Target reached'),below:t('Sous le seuil','Below target'),uncertain:t('Statuts à confirmer','Check unknown statuses')})
 function card({p,s}){
  const r=p.review,scheduledNow=scheduled(r),c=s.counts
  const lines=[
   scheduledNow?labels()[r.cadence]+' · '+(s.due?t('Contrôle attendu le ','Review due '):t('Prochain contrôle le ','Next review '))+date(r.next):t('Aucun rappel programmé','No reminder scheduled'),
   r?.source&&t('Source à vérifier','Source to check')+' · '+esc(r.source),
   s.late?t('Actions en retard','Overdue tasks')+' · '+s.late:'',
   s.rate!=='off'&&rateLabels()[s.rate]+' · '+r.threshold+' %'+(c?.total?t(` de clôture visés. ${c.closed}/${c.total} confirmés, ${c.unknown} inconnus.`,` closure target. ${c.closed}/${c.total} confirmed, ${c.unknown} unknown.`):'')
  ].filter(Boolean)
  return `<article class="runCard ${s.alert?'runDue':''}"><div><h2>${esc(p.data.name)}</h2>${lines.map(s=>'<p>'+s+'</p>').join('')}</div>
  <div class="runControls">${bt('pj-open:'+p.id,t('Ouvrir le projet','Open project'),'folder','light')}
  ${bt('run-setup:'+p.id,t('Régler le suivi','Edit review'),'edit','small')}
  ${scheduledNow?bt('run-calendar:'+p.id,t('Calendrier .ics','Calendar .ics'),'download','small'):''}
  ${s.due?bt('run-done:'+p.id,t('Contrôle effectué','Review complete'),'check','primary'):''}</div></article>`
 }
 async function render(){
  $('#main').innerHTML=`<div class="wrap runView"><div class="runHead"><h1>${t('Contrôles récurrents','Recurring reviews')}</h1>${bt('pj-new',t('Nouveau projet','New project'),'add','light')}</div>
   <p>${t('Trace vérifie les échéances et les derniers relevés enregistrés dans ce navigateur. Importez chaque nouveau relevé dans le projet. Aucun accès automatique à une source externe.','Trace checks deadlines and latest snapshots saved in this browser. Import each new snapshot in the project. No automatic external access.')}</p>
   <div class="runControls">${'Notification' in window?bt('run-notify',enabled()?t('Désactiver les notifications','Disable notifications'):t('Activer les notifications','Enable notifications'),'','light'):''}
   <small>${t('Les alertes fonctionnent lorsque Trace est ouvert. Pour un rappel hors ligne, importez le fichier .ics dans votre calendrier. Il contient le nom du projet et le planning. Les modifications restent indépendantes.','Alerts work while Trace is open. To get reminders elsewhere, import the .ics file into your calendar. It contains the project name and schedule. Changes do not sync.')}</small></div>
   <section id="runList" aria-live="polite"></section></div>`
  const el=$('#runList')
  try{
   const items=(await listProjects()).map(p=>({p,s:status(p)})).sort((a,b)=>Number(b.s.alert)-Number(a.s.alert))
   if(!el.isConnected)return
   el.innerHTML=items.map(card).join('')||'<p>'+t('Créez un projet pour planifier son premier contrôle.','Create a project to schedule its first review.')+'</p>'
   notify(items.filter(i=>i.s.alert).length)
  }catch(e){error(e)}
 }
 async function save(p,review){
  await persist({...p,review})
  show('routines')
 }
 function setup(p){
  const r=p.review||{}
  modal(t('Suivi de ','Review for ')+p.data.name,`<form id="runSetup">
   <label>${t('Fréquence','Frequency')}<select name="cadence">${Object.entries(labels()).map(([k,l])=>opt(k,l,r.cadence||'off')).join('')}</select></label>
   <label>${t('Prochain contrôle','Next review')}<input type="date" name="next" value="${esc(r.next||localDay())}" required></label>
   <label>${t('Clôture minimale en %, facultative','Minimum closure rate in %, optional')}<input type="number" step=".01" min="0" max="100" name="threshold" value="${esc(String(r.threshold||''))}"></label>
   <small>${t('Le seuil compare les dossiers ouverts du premier relevé au plus récent. Un statut manquant reste inconnu. Videz le champ pour couper cette alerte.','The target checks initially open cases against the latest snapshot. Missing statuses stay unknown. Clear the field to turn off this alert.')}</small>
   <label>${t('Libellé de la source, facultatif','Source label, optional')}<input name="source" value="${esc(r.source||'')}" maxlength="200" placeholder="${t('Ex. Suivi qualité','E.g. Quality log')}"></label>
   <small>${t('Paramètres privés sur cet appareil. Les actions en retard restent signalées.','Private settings on this device. Overdue tasks will still be flagged.')}</small>
   <button type="submit" class="primary">${t('Enregistrer','Save')}</button></form>`)
  const form=$('#runSetup'),f=form.elements
  const sync=()=>f.next.disabled=f.cadence.value==='off'
  f.cadence.onchange=sync;sync()
  f.source.oninput=()=>f.source.setCustomValidity('')
  form.onsubmit=async e=>{
   e.preventDefault()
   const cadence=f.cadence.value,next=f.next.disabled?'':f.next.value,threshold=Number(f.threshold.value),source=f.source.value.trim()
   if(/(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(source)){f.source.setCustomValidity(t('Saisissez un libellé sans URL.','Enter a label without a URL.'));return f.source.reportValidity()}
   if(next&&!validDay(next))return f.next.focus()
   const submit=e.submitter||form.querySelector('[type=submit]')
   submit.disabled=true
   try{await save(p,{cadence,next,threshold,source})}catch(err){submit.disabled=false;error(err)}
  }
 }
 async function handle(a,id){
  if(a==='run-list')return show('routines')
  if(a==='run-notify'){
   if(enabled())localStorage.removeItem(pref)
   else{
    let allowed=false
    try{allowed=(await Notification.requestPermission())==='granted'}catch{}
    if(!allowed)return note(t('Notifications indisponibles. Le calendrier reste utilisable.','Notifications unavailable. You can still use the calendar.'))
    localStorage.setItem(pref,'yes')
   }
   return render()
  }
  const p=await getProject(id)
  if(!p)throw Error('missing')
  if(a==='run-setup')return setup(p)
  if(a==='run-done'){
   const next=advance(p.review)
   if(next)return save(p,{...p.review,next})
   return show('routines')
  }
  if(a==='run-calendar'){
   const content=calendar(p,lang())
   if(!content)return show('routines')
   const el=document.createElement('a')
   el.href=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}))
   el.download='Trace-'+p.review.next+'.ics';el.click()
   setTimeout(()=>URL.revokeObjectURL(el.href),30000)
  }
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)scan()})
 let day=localDay()
 setInterval(()=>{if(day!==localDay()){day=localDay();scan();if($('#runList'))render()}},60000)
 return {render,scan,dispatch(a,x){
  if(!a.startsWith('run-'))return false
  handle(a,x).catch(error)
  return true
 }}
}
