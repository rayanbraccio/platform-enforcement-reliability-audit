import calendarIcon from './calendar-icon.mjs'
import {listProjects,getProject,persist,localDay,validDay,metrics} from './project-data.mjs'
import {reviewArt} from './sources-art.mjs'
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
 const {t,lang,esc,bt,opt,modal,note,show,ic}=ctx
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
 const bell=`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5.5 9.5a6.5 6.5 0 0 1 13 0c0 3 .3 4.5 2 6.8q1 1.7-.8 1.7H4.3q-1.8 0-.8-1.7c1.7-2.3 2-3.8 2-6.8ZM9.7 21q2.3 1.7 4.6 0M12 1.5V3"/></svg>`
 function resolution(r,s){
  if(s.rate==='off')return ''
  const c=s.counts
  const target=Number(r.threshold).toLocaleString(lang(),{maximumFractionDigits:2})+t(' %','%')
  const label=t('Objectif de clôture','Closure target')+' · '+target
  if(!c?.total)return `<div class="runEmptyRate"><strong>${label}</strong> · ${t('Ajoutez deux relevés, avec des dossiers ouverts dans le premier, pour mesurer la progression.','Add two snapshots with open cases in the first to measure progress.')}</div>`
  const result={ok:t('Objectif atteint','Target reached'),below:t('Sous le seuil','Below target'),uncertain:t('Statuts à confirmer','Check unknown statuses')}[s.rate]
  const segments=[['closed',t('Clôturés','Closed')],['unknown',t('À confirmer','Unknown')],['open',t('Ouverts','Open')]]
  return `<div class="runResolution rate-${s.rate}">
    <div class="rateHead"><strong>${label}</strong><b>${result}</b></div>
    <p>${t('Dossiers ouverts au premier relevé','Initially open cases')} · ${c.total.toLocaleString(lang())}</p>
    <div class="rateChart" aria-hidden="true">
     <div>${segments.map(([key])=>`<i class="segment-${key}" style="width:${100*c[key]/c.total}%"></i>`).join('')}</div>
     <i class="rateTarget" style="left:${Number(r.threshold)}%"></i>
    </div>
    <div class="rateLegend">${segments.map(([key,name])=>`<span><i class="segment-${key}" aria-hidden="true"></i>${name} <strong>${c[key].toLocaleString(lang())}</strong></span>`).join('')}</div>
   </div>`
 }
 function card({p,s},i){
  const r=p.review,scheduledNow=scheduled(r)
  const {time,zone}=reviewClock(r)
  const when=scheduledNow?`<span>${labels()[r.cadence]}</span><span class="runStamp">${s.due?t('Contrôle attendu le ','Review due '):t('Prochain contrôle le ','Next review ')}<strong>${date(r.next)} · ${esc(time)}</strong> <span>${esc(zone.replaceAll('_',' '))}</span></span>`:t('Aucun rappel programmé','No reminder scheduled')
  return `<article class="runCard${s.alert?' runDue':''}">
   <div class="runIdentity">
    <div class="runName"><h2>${esc(p.data.name)}</h2>${s.alert?`<span class="runBadge">${t('À vérifier','Needs review')}</span>`:''}</div>
    <div class="runTiming">${ic('calendar')}<div>${when}</div></div>
    ${r?.source?`<p>${t('Source à vérifier','Source to check')} · ${esc(r.source)}</p>`:''}
    ${s.late?`<p class="runLate">${t('Actions en retard','Overdue tasks')} · ${s.late}</p>`:''}
   </div>
   ${resolution(r,s)}
   <div class="runControls">
    ${s.due?bt('run-done:'+p.id,t('Contrôle effectué','Review complete'),'check','primary'):''}
    ${bt('run-setup:'+p.id,t('Régler le suivi','Edit review'),'edit',s.due?'light':'primary')}
    ${scheduledNow?bt('run-calendar:'+p.id,t('Ajouter au calendrier','Add to calendar'),'calendar','light'):''}
    ${bt('pj-open:'+p.id,t('Ouvrir le projet','Open project'),'folder','small')}
   </div>
   ${scheduledNow?'<div class="runPush" id="runPush'+i+'"></div>':''}
   </article>`
 }
 function firstReview(){
  return `<div class="runFirst"><div>
   <h2>${t('Votre premier rappel','Your first reminder')}</h2>
   <p>${t('Créez un projet, puis revenez ici pour choisir le jour et l’heure du contrôle. Vous pourrez aussi l’ajouter à votre calendrier.','Create a project, then return here to choose a review date and time. You can also add the review to your calendar.')}</p>
   ${bt('pj-new',t('Nouveau projet','New project'),'add','primary')}
  </div>${reviewArt()}</div>`
 }
 function alerts(){
  if(!('Notification' in window))return ''
  const on=enabled()
  return `<div class="runAlerts">
    <span class="runBell">${bell}</span>
    <div><h2>${t('Alertes de l’onglet','Tab alerts')}</h2>
    <p>${t('Elles fonctionnent quand Trace est ouvert. Pour recevoir un rappel une fois l’onglet fermé, activez-le sur le projet ou utilisez votre calendrier.','These work while Trace is open. To get reminders with the tab closed, enable them for a project or use your calendar.')}</p></div>
    ${bt('run-notify',on?t('Couper les alertes','Mute alerts'):t('Activer les alertes','Enable alerts'),'','light',`aria-pressed="${on}" aria-label="${on?t('Couper les alertes de l’onglet','Mute tab alerts'):t('Activer les alertes de l’onglet','Enable tab alerts')}"`)}
   </div>`
 }
 async function render(){
  $('#main').innerHTML=`<div class="hub runView"><div class="runHead"><h1>${t('Contrôles récurrents','Recurring reviews')}</h1></div>
   <p class="intro">${t('Planifiez vos rappels et repérez les retards ou les objectifs de clôture à vérifier.','Schedule reminders and check overdue tasks or closure targets that need attention.')}</p>
   <section id="runList" aria-live="polite"></section></div>`
  const el=$('#runList')
  try{
   const items=(await collect()).sort((a,b)=>Number(b.s.alert)-Number(a.s.alert))
   if(!el.isConnected)return
   if(items.length){
    const count=items.filter(({s})=>s.alert).length
    const action=`<div class="runSummary"><div><strong>${t('Projets à vérifier','Projects to review')}</strong> <b>${count}</b><span>${t('sur','of')} ${items.length}</span></div>${bt('pj-new',t('Nouveau projet','New project'),'add','light')}</div>`
    el.innerHTML=action+items.map(card).join('')+alerts()
   }else el.innerHTML=firstReview()+alerts()
   for(const [i,{p}] of items.entries()){
    const slot=el.querySelector('#runPush'+i)
    if(!slot)continue
    Promise.resolve().then(()=>ctx.mountPush?.(slot,p)).catch(()=>{
     if(slot.isConnected)slot.textContent=t('Rappel en arrière-plan indisponible. Le calendrier reste utilisable.','Background reminder unavailable. You can still use the calendar.')
    })
   }
   notify(items)
  }catch(e){if(el.isConnected){el.textContent=t('Projets inaccessibles. Vérifiez le stockage du navigateur.','Projects unavailable. Check your browser storage.');error(e)}}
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
   <div id="runSchedule"><div class="runWhen"><label>${t('Prochain contrôle','Next review')}<input type="date" name="next" value="${esc(r.next||localDay())}" required></label>
   <label>${t('Heure du rappel','Reminder time')}<input type="time" name="time" step="60" required value="${esc(time)}"></label></div>
   <label>${t('Fuseau horaire','Time zone')}<select name="zone">${Array.from(zones,z=>opt(z,z.replaceAll('_',' '),zone)).join('')}</select></label>
   <small id="runPreview" role="status"></small></div>
   <div class="runOptions">
   <label>${t('Objectif de clôture en % (facultatif)','Closure target in % (optional)')}<input type="number" step=".01" min="0" max="100" name="threshold" aria-describedby="rateHint" value="${esc(String(r.threshold||''))}"></label>
   <small id="rateHint">${t('Trace vérifie combien de dossiers ouverts au départ sont clôturés au dernier relevé. Les statuts manquants restent inconnus. Videz ce champ pour couper l’alerte.','Trace checks how many initially open cases have closed in the latest snapshot. Missing statuses stay unknown. Clear the field to turn off this alert.')}</small></div>
   <div class="runOptions">
   <label>${t('Nom de la source (facultatif)','Source name (optional)')}<input name="source" value="${esc(r.source||'')}" maxlength="200" placeholder="${t('Ex. Suivi qualité','e.g. Quality log')}" aria-describedby="sourceHint"></label>
   <small id="sourceHint">${t('Utilisez un nom sans lien. Pour actualiser les données, associez une source dans Connexions.','Use a name without a URL. To refresh data, link a source under Connections.')}</small></div>
   <small>${t('Ces réglages concernent ce projet. Trace signale toujours les actions en retard.','These settings apply to this project. Trace always flags overdue tasks.')}</small>
   <button type="submit" class="primary">${t('Enregistrer','Save')}</button></form>`)
  const form=$('#runSetup'),f=form.elements
  const sync=()=>{
   const off=f.cadence.value==='off'
   form.querySelector('#runSchedule').hidden=off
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
   <a id="runGoogle" class="primary" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"><img class="brandInline" width="25" height="25" alt="" src="${calendarIcon}">${t('Préparer dans Google Agenda','Open in Google Calendar')}</a>
   <small>${t('Google reçoit ces informations à l’ouverture du lien. Vérifiez la répétition et la notification, puis enregistrez l’événement dans votre agenda.','Opening this link shares those details with Google. Check repetition and notifications, then save the event in your calendar.')}</small>
   <button type="button" class="light" id="runDownload">${ic('download')}${t('Télécharger le fichier .ics','Download .ics file')}</button>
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
