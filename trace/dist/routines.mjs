import {listProjects,getProject,persist,localDay,validDay,metrics} from './project-data.mjs'
import {cohort,outcome} from './review.mjs'
import {advance,calendar,dueNow,googleCalendar,localZone,nextReviewTime,reviewClock,scheduled,validTime,validZone,zonedClock} from './calendar.mjs'
export {advance,calendar}

const pref='trace.review.notifications.v1',seen='trace.review.last.v1'
export function status(p,today=new Date(),getCounts=cohort){
 const r=p.review,atDate=typeof today==='string'
 const due=atDate?!!(scheduled(r)&&r.next<=today):dueNow(r,today)
 const late=metrics(p.data,atDate?today:localDay(today)).late
 const counts=r?.threshold>0&&r.threshold<=100&&p.history?.length>=2?getCounts(p.history):null
 let rate='off'
 if(r?.threshold>0){
  if(!counts?.total)rate='empty'
  else rate=({met:'ok',missed:'below',uncertain:'uncertain'})[outcome(counts,r.threshold).verdict]
 }
 return {due,late,rate,counts,alert:!!(due||late||rate==='below'||rate==='uncertain')}
}

export function routines(ctx){
 const {t,lang,esc,bt,opt,modal,note,show}=ctx
 const $=s=>document.querySelector(s)
 const labels=()=>({off:t('Désactivé','Off'),daily:t('Chaque jour','Daily'),weekly:t('Chaque semaine','Weekly')})
 const date=s=>new Date(s+'T00:00:00Z').toLocaleDateString(lang(),{dateStyle:'medium',timeZone:'UTC'})
 const error=e=>note(e?.code==='stale'?t('Projet modifié. Rouvrez-le avant de réessayer.','Project changed. Reopen it and try again.'):t('Projet local inaccessible. Vérifiez le stockage du navigateur.','Local project unavailable. Check your browser storage.'))
 const enabled=()=>{try{return 'Notification' in window&&Notification.permission==='granted'&&localStorage.getItem(pref)==='yes'}catch{return false}}
 let watch=[],day=localDay()
 function notify(items){
  if(!enabled())return
  // Keep the on-page count for all projects. A project subscribed to
  // background notifications should not trigger a second browser toast.
  const alerts=items.filter(({p,s})=>s.alert&&!ctx.isPush?.(p.id))
  if(!alerts.length)return
  try{
   const key=localDay()+'-'+alerts.map(({p,s})=>p.id+(s.due?'!':'')).sort().join(',')
   if(localStorage.getItem(seen)===key)return
   new Notification('Trace',{body:t('Projets à vérifier aujourd’hui','Projects to review today')+' · '+alerts.length,tag:'trace-reviews'})
   localStorage.setItem(seen,key)
  }catch{/* The page alert stays available if system notifications are unsupported. */}
 }
 async function collect(){
  const now=new Date()
  const items=(await listProjects()).map(p=>({p,s:status(p,now)}))
  watch=items.filter(({p})=>scheduled(p.review)).map(({p,s})=>({review:p.review,due:s.due}))
  day=localDay(now)
  return items
 }
 async function scan(){
  const target=$('#dueReviews')
  if(!target&&!enabled())return
  try{
   const items=await collect()
   const n=items.filter(i=>i.s.alert).length
   if(target?.isConnected){
    target.hidden=!n
    target.innerHTML=n?bt('run-list',t('Projets à vérifier','Projects to review')+' · '+n,'list','light'):''
   }
   notify(items)
  }catch{if(target)target.hidden=true}
 }
 const rateLabels=()=>({empty:t('Deux relevés avec des dossiers ouverts au départ sont nécessaires','Two snapshots with initially open cases needed'),ok:t('Seuil atteint','Target reached'),below:t('Sous le seuil','Below target'),uncertain:t('Statuts à confirmer','Check unknown statuses')})
 function card({p,s},i){
  const r=p.review,scheduledNow=scheduled(r),c=s.counts
  const {time,zone}=reviewClock(r)
  const lines=[
   scheduledNow?labels()[r.cadence]+' · '+(s.due?t('Contrôle attendu le ','Review due '):t('Prochain contrôle le ','Next review '))+date(r.next)+' · '+esc(time)+' ('+esc(zone)+')':t('Aucun rappel programmé','No reminder scheduled'),
   r?.source&&t('Source à vérifier','Source to check')+' · '+esc(r.source),
   s.late?t('Actions en retard','Overdue tasks')+' · '+s.late:'',
   s.rate!=='off'&&rateLabels()[s.rate]+' · '+r.threshold+' %'+(c?.total?t(` de clôture visés. ${c.closed}/${c.total} confirmés, ${c.unknown} inconnus.`,` closure target. ${c.closed}/${c.total} confirmed, ${c.unknown} unknown.`):'')
  ].filter(Boolean)
  return `<article class="runCard ${s.alert?'runDue':''}"><div><h2>${esc(p.data.name)}</h2>${lines.map(s=>'<p>'+s+'</p>').join('')}</div>
  <div class="runControls">${bt('pj-open:'+p.id,t('Ouvrir le projet','Open project'),'folder','light')}
  ${bt('run-setup:'+p.id,t('Régler le suivi','Edit review'),'edit','small')}
  ${scheduledNow?bt('run-calendar:'+p.id,t('Ajouter au calendrier','Add to calendar'),'calendar','small'):''}
  ${s.due?bt('run-done:'+p.id,t('Contrôle effectué','Review complete'),'check','primary'):''}</div>
  ${scheduledNow?'<div class="runPush" id="runPush'+i+'"></div>':''}</article>`
 }
 async function render(){
  $('#main').innerHTML=`<div class="wrap runView"><div class="runHead"><h1>${t('Contrôles récurrents','Recurring reviews')}</h1>${bt('pj-new',t('Nouveau projet','New project'),'add','light')}</div>
   <p>${t('Planifiez chaque contrôle à l’heure de votre choix. Trace vérifie les échéances et le taux de résolution à partir des relevés du projet.','Schedule each review at your preferred time. Trace checks deadlines and the resolution rate using project snapshots.')}</p>
   <div class="runControls">${'Notification' in window?bt('run-notify',enabled()?t('Couper les alertes de l’onglet','Mute tab alerts'):t('Activer les alertes de l’onglet','Enable tab alerts'),'','light'):''}
   <small>${t('Les alertes de l’onglet fonctionnent lorsque Trace est ouvert. Pour un rappel après fermeture, activez les notifications en arrière-plan sur le projet ou ajoutez le contrôle à votre calendrier.','Tab alerts work while Trace is open. Enable background reminders for a project or add a calendar event for alerts when Trace is closed.')}</small></div>
   <section id="runList" aria-live="polite"></section></div>`
  const el=$('#runList')
  try{
   const items=(await collect()).sort((a,b)=>Number(b.s.alert)-Number(a.s.alert))
   if(!el.isConnected)return
   el.innerHTML=items.map(card).join('')||'<p>'+t('Créez un projet pour planifier son premier contrôle.','Create a project to schedule its first review.')+'</p>'
   for(const [i,{p}] of items.entries()){
    const slot=el.querySelector('#runPush'+i)
    if(!slot)continue
    Promise.resolve().then(()=>ctx.mountPush?.(slot,p)).catch(()=>{
     if(slot.isConnected)slot.textContent=t('Rappel en arrière-plan indisponible. Le calendrier reste utilisable.','Background reminder unavailable. You can still use the calendar.')
    })
   }
   notify(items)
  }catch(e){error(e)}
 }
 async function save(p,review){
  const saved=await persist({...p,review})
  try{await ctx.onReviewChange?.(saved,p.review)}catch{
   note(t('Suivi enregistré. Vérifiez le rappel en arrière-plan.','Review saved. Check your background reminder.'))
  }
  show('routines')
 }
 function setup(p){
  const r=p.review||{}
  const {time,zone}=reviewClock(r)
  const zones=new Set([localZone(),zone,'UTC',...(Intl.supportedValuesOf?.('timeZone')||['Europe/Paris','Europe/Lisbon','Europe/London','America/New_York','Asia/Tokyo'])])
  modal(t('Suivi de ','Review for ')+p.data.name,`<form id="runSetup">
   <label>${t('Fréquence','Frequency')}<select name="cadence">${Object.entries(labels()).map(([k,l])=>opt(k,l,r.cadence||'off')).join('')}</select></label>
   <div class="runWhen"><label>${t('Prochain contrôle','Next review')}<input type="date" name="next" value="${esc(r.next||localDay())}" required></label>
   <label>${t('Heure du rappel','Reminder time')}<input type="time" name="time" step="60" required value="${esc(time)}"></label></div>
   <label>${t('Fuseau horaire','Time zone')}<select name="zone">${Array.from(zones,z=>opt(z,z.replaceAll('_',' '),zone)).join('')}</select></label>
   <small id="runPreview" role="status"></small>
   <label>${t('Clôture minimale en %, facultative','Minimum closure rate in %, optional')}<input type="number" step=".01" min="0" max="100" name="threshold" value="${esc(String(r.threshold||''))}"></label>
   <small>${t('Le seuil compare les dossiers ouverts du premier relevé au plus récent. Un statut manquant reste inconnu. Videz le champ pour couper cette alerte.','The target checks initially open cases against the latest snapshot. Missing statuses stay unknown. Clear the field to turn off this alert.')}</small>
   <label>${t('Libellé de la source, facultatif','Source label, optional')}<input name="source" value="${esc(r.source||'')}" maxlength="200" placeholder="${t('Ex. Suivi qualité','E.g. Quality log')}"></label>
   <small>${t('Réglages propres à ce projet. Les actions en retard restent signalées.','Settings apply to this project. Overdue tasks will still be flagged.')}</small>
   <button type="submit" class="primary">${t('Enregistrer','Save')}</button></form>`)
  const form=$('#runSetup'),f=form.elements
  const sync=()=>{
   const off=f.cadence.value==='off'
   for(const input of [f.next,f.time,f.zone])input.disabled=off
   const ref={cadence:f.cadence.value,next:f.next.value,time:f.time.value.slice(0,5),zone:f.zone.value}
   const at=nextReviewTime(ref)
   const output=form.querySelector('#runPreview')
   output.hidden=at===null
   if(at===null)return
   const local=new Date(at).toLocaleString(lang(),{dateStyle:'medium',timeStyle:'short'})
   output.textContent=t('Prochain rappel, heure de cet appareil · ','Next reminder in device time · ')+local+
    (zonedClock(at,ref.zone).day!==ref.next?t('. La première date est passée ou cette heure n’existe pas ce jour-là. Le calendrier commencera à la prochaine occurrence.','. The first date has passed or that time does not exist on that day. Calendar reminders start with the next occurrence.'):'')
  }
  for(const field of [f.cadence,f.next,f.time,f.zone])field.onchange=sync
  sync()
  f.source.oninput=()=>f.source.setCustomValidity('')
  form.onsubmit=async e=>{
   e.preventDefault()
   const cadence=f.cadence.value,next=f.next.disabled?'':f.next.value,threshold=Number(f.threshold.value),source=f.source.value.trim()
   if(/(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(source)){f.source.setCustomValidity(t('Saisissez un libellé sans URL.','Enter a label without a URL.'));return f.source.reportValidity()}
   if(next&&!validDay(next))return f.next.focus()
   const time=f.time.value.slice(0,5)||(cadence==='off'?'09:00':''),zone=f.zone.value
   if(!validTime(time)||!validZone(zone))return note(t('Vérifiez l’heure et le fuseau.','Check the time and time zone.'))
   const submit=e.submitter||form.querySelector('[type=submit]')
   submit.disabled=true
   try{await save(p,{cadence,next,threshold,source,time,zone})}catch(err){submit.disabled=false;error(err)}
  }
 }
 function calendarDialog(p){
  const now=new Date(),at=nextReviewTime(p.review,now)
  if(at===null)return note(t('Vérifiez la date, l’heure et le fuseau du contrôle.','Check the review date, time and time zone.'))
  const {zone}=reviewClock(p.review),from=zonedClock(at,zone)
  modal(t('Ajouter au calendrier','Add to calendar'),`<div class="runCalendar">
   <div><h3>${esc(p.data.name)}</h3><p>${labels()[p.review.cadence]} · ${date(from.day)} · ${from.time} (${esc(zone)})</p>
   ${from.day!==p.review.next?`<p>${t('Le calendrier commence à la prochaine occurrence. Le contrôle initial reste à vérifier dans Trace.','The calendar starts with the next occurrence. The original review remains in Trace.')}</p>`:''}</div>
   <label class="inline"><input id="runInclude" type="checkbox">${t('Inclure le nom du projet dans le titre','Include the project name in the title')}</label>
   <small>${t('Le titre, les horaires et le lien vers Trace figureront dans l’événement. Les dossiers, les participants et les sources sont exclus.','The event includes the title, schedule and Trace link. Cases, people and sources are excluded.')}</small>
   <a id="runGoogle" class="primary" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${t('Préparer dans Google Agenda','Open in Google Calendar')} ↗</a>
   <small>${t('Google reçoit ces informations à l’ouverture du lien. Vérifiez la répétition et la notification, puis enregistrez l’événement dans votre agenda.','Opening this link shares those details with Google. Check repetition and notifications, then save the event in your calendar.')}</small>
   <button type="button" class="light" id="runDownload">${t('Télécharger le fichier .ics','Download .ics file')}</button>
   <small>${t('Ouvrez le fichier dans Apple Calendrier, Outlook ou un agenda compatible et confirmez l’import. Une alerte est prévue au début de chaque contrôle. Vérifiez que votre agenda la conserve.','Open the file in Apple Calendar, Outlook or a compatible calendar and confirm import. Each review includes an alert at its start. Check that your calendar retains it.')}</small>
   <small>${t('Choisissez une seule méthode pour éviter les doublons. Si vous modifiez ou arrêtez le suivi, mettez aussi à jour votre agenda.','Choose one method to avoid duplicates. Update your calendar separately if you change or stop this review.')}</small>
  </div>`)
  const checkbox=$('#runInclude'),google=$('#runGoogle')
  const sync=()=>{google.href=googleCalendar(p,lang(),now,checkbox.checked)}
  google.onclick=e=>{if(Date.now()>=at){e.preventDefault();calendarDialog(p)}}
  checkbox.onchange=sync;sync()
  $('#runDownload').onclick=()=>{
   if(Date.now()>=at)return calendarDialog(p)
   const content=calendar(p,lang(),now,checkbox.checked)
   if(!content)return note(t('Export impossible. Vérifiez la date du contrôle.','Could not export. Check the review date.'))
   const el=document.createElement('a')
   el.href=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}))
   el.download='Trace-'+from.day+'.ics';document.body.append(el);el.click();el.remove()
   setTimeout(()=>URL.revokeObjectURL(el.href),30000)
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
  if(a==='run-calendar')return calendarDialog(p)
 }
 const updated=()=>$('#runList')?render():scan()
 if(enabled())queueMicrotask(()=>{if(!$('#runList')&&!$('#dueReviews'))scan()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updated()})
 setInterval(()=>{
  const now=new Date()
  if(day!==localDay(now)||watch.some(item=>item.due!==dueNow(item.review,now)))updated()
 },30000)
 return {render,scan,updated,dispatch(a,x){
  if(!a.startsWith('run-'))return false
  handle(a,x).catch(error)
  return true
 }}
}
