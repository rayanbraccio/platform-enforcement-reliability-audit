import {optionPanel,waitText} from './pace-view.mjs'
import {checkpoint,alternativeText,readPace,fromScenario,normalPlan,records,persist,forecastChart} from './pace-data.mjs'
import {teamQuestion,teamAction,paceRequest} from './pace-advice.mjs'
import {paceReport} from './pace-report.mjs'
import {runReading} from './reading.mjs'
import {toolArt} from './vivid.mjs'

export function paceDesk(ctx){
 const {lang,t,esc,bt,ic,note,show}=ctx
 const n=v=>v.toLocaleString(lang()), day=v=>t('J','Day ')+v
 const $=s=>document.querySelector(s)
 const title=()=>t('Suivi de charge','Workload tracking')
 const sample=()=>({title:t('Tickets support','Support tickets'),backlog:120,processed:30,arrivals:20,days:5,rate:44,initialRate:44,actual:[{arrivals:26,processed:35}],sample:true})
 const fresh=()=>({title:'',backlog:'',arrivals:'',processed:'',days:'',rate:'',actual:[]})
 let plan=fresh(),revision=null,draft={},work={},editing=-1,ready=false,dirty=false,confirm=null,pending=null,controller=null,message=''
 const has=()=>ready||dirty
 const pendingDay=()=>Object.entries(work).some(([field,val])=>val.trim()!==String(plan.actual[editing]?.[field==='incoming'?'arrivals':'processed']??''))
 const button=(key,label,cls='light',icon='')=>`<button type="button" class="${cls}" data-p17="${key}">${icon?ic(icon):''}${label}</button>`
 const field=(key,label,value,placeholder='')=>`<label>${label}<input type="text" inputmode="numeric" name="${key}" maxlength="12" value="${esc(value)}" placeholder="${placeholder}" autocomplete="off"></label>`
 const name=()=>`<label>${t('Nom du suivi (facultatif)','Plan name (optional)')}<input name="title" maxlength="90" value="${esc(plan.title)}" placeholder="${t('Ex. Tickets support','e.g. Support tickets')}"></label>`
 const submit=label=>`<button type="submit" class="primary">${label}</button>`
 const error=()=>`<p role="alert" class="error17"></p>`
 function stop(){controller?.abort();controller=pending=null;message=''}
 function load(p,rev=null){
  stop();revision=rev;plan=p;dirty=false;ready=readPace(p).ok;confirm=null;draft={};editing=-1;work={}
 }
 const reset=()=>load(fresh())
 function recent(host){
  const [v]=records()
  if(!host||!v)return
  host.insertAdjacentHTML('beforeend',bt('pace:'+v.id,`<span>${t('Reprendre','Continue')} · ${day(v.actual.length)}/${v.days}</span> <b>${esc(v.title||title())}</b>`,'trend','resume14'))
 }
 function changeTo(next){
  if(dirty||pendingDay()||draft.pace!=null){
   confirm=next;show('pace');return
  }
  next()
 }
 function open(id){
  if(!id)return show('pace')
  if(id==='sample')return changeTo(()=>{load(sample());show('pace')})
  if(id==='blank')return changeTo(()=>{reset();show('pace')})
  const v=records().find(p=>p.id===id)
  if(!v)return note(t('Suivi introuvable.','Plan not found.'))
  changeTo(()=>{load(normalPlan(v),v);show('pace')})
 }
 function enter(s,rate){
  const p=fromScenario(s,rate)
  if(!p)return note(t('Vérifiez les volumes et la durée de 1 à 365 jours.','Check volumes and duration of 1 to 365 days.'))
  changeTo(()=>{load(normalPlan(p));dirty=true;show('pace')})
 }
 function problem(f,r){
  const e=f.querySelector('.error17')
  e.textContent=r.code==='impossible'?day(r.day)+t(' · Vous ne pouvez traiter que ',' · You can only process ')+n(r.available)+t(' dossiers au maximum, entrées incluses.',' cases at most, including arrivals.'):
   r.code==='days'?t('Choisissez une durée de 1 à 365 jours.','Choose between 1 and 365 days.'):
   t('Entrez des nombres entiers de 0 à 1 milliard. Le stock initial doit être positif.','Use whole numbers from 0 to one billion. The opening queue must be positive.')
  e.scrollIntoView({block:'nearest'})
 }
 function editor(){
  return `<form id="new17" class="panel17">
  <h2>${t('Quand la file sera-t-elle vide ?','When will the queue be clear?')}</h2>
  <p>${t('Définissez un plan puis ajoutez vos chiffres chaque jour travaillé. Trace recalcule le rythme nécessaire pour finir à temps.','Set a plan and enter actual counts each workday. Trace recalculates how many cases you need to close to finish on time.')}</p>
  ${name()}<div class="pair17">
  ${field('backlog',t('Dossiers en attente','Open cases'),plan.backlog,'120')}
  ${field('days',t('Jours travaillés prévus','Planned working days'),plan.days,'5')}
  ${field('arrivals',t('Arrivées prévues / jour','Expected arrivals / day'),plan.arrivals,'20')}
  ${field('processed',t('Traités habituellement / jour','Usually processed / day'),plan.processed,'30')}
  </div>${field('rate',t('Objectif de traitement / jour (facultatif)','Target throughput / day (optional)'),plan.rate,t('Calculé pour finir à temps','Calculated to meet the deadline'))}
  ${error()}<div class="line17">${submit(t('Calculer le plan','Calculate plan'))}${button('sample',t('Essayer un exemple','Try an example'))}</div></form>`
 }
 function overview(r){
  const left=r.remaining>0,delta=r.delta
  const heading=!left?(r.stock?t('Échéance passée, file ouverte','Deadline reached with open cases'):t('Objectif atteint','Target met')):
   r.forecast?t('Risque de retard','Some cases would remain at this pace'):
    r.buffer?t('Le rythme testé couvre la charge prévue','The proposed pace covers the forecast workload'):t('Délai tenable au rythme minimum','On target at the minimum pace')
  const kpi=(val,label)=>`<div><strong>${n(val)}</strong>${label}</div>`
  return `<section class="panel17 outlook17" aria-live="polite">
   <div class="meta17">${day(r.elapsed)} / ${day(r.days)} · ${left?t('PROJECTION','FORECAST'):t('BILAN FINAL','FINAL REVIEW')}</div>
   <h2>${heading}</h2>
   <div class="stats17">${kpi(r.stock,r.elapsed?t('En attente','Open cases'):t('Au départ','Start'))}
   ${left?kpi(r.forecast,t('Reste prévu à ','Forecast at ')+day(r.days))+kpi(r.needed,t('Minimum / jour','Minimum / day')):
   kpi(r.backlog,t('Au départ','Start'))+kpi(plan.actual.reduce((s,v)=>s+v.processed,0),t('Traités','Completed'))}</div>
   ${forecastChart(r,t,n)}
   <p>${r.elapsed?(delta?t(`À ${day(r.elapsed)}, il y a ${n(Math.abs(delta))} dossier${Math.abs(delta)===1?'':'s'} de ${delta>0?'plus':'moins'} que prévu.`,`On day ${r.elapsed}, the queue is ${n(Math.abs(delta))} ${delta>0?'above':'below'} the original plan.`):t('Le stock correspond au plan initial.','The queue matches the original plan.')):t('Le plan initial est fixé à ','The original target is ')+n(r.initialRate)+t(' par jour.',' per day.')}
   ${left?t(` Projection sur ${r.remaining} jour${r.remaining===1?'':'s'} avec ${n(r.arrivals)} arrivée${r.arrivals===1?'':'s'} par jour.`,` The forecast assumes ${n(r.arrivals)} daily arrivals for the remaining ${r.remaining} working day${r.remaining===1?'':'s'}.`):''}</p>
   ${left?`<form id="rate17">
    <div class="line17">${field('pace',t('Traités / jour','Processed / day'),draft.pace??r.rate)}${submit(t('Tester','Test pace'))}
    ${r.needed!==r.rate&&r.needed<=1e9?button('minimum',t('Tester ','Try ')+n(r.needed)+t(' / jour',' / day')):''}
    ${r.rate!==r.initialRate&&r.needed!==r.initialRate?button('original',t('Plan initial','Original pace'),'text'):''}${button('see-options',t('Comparer les délais','Compare timelines'),'text')}</div>${error()}
    <p>${r.buffer<0?t(`À ${n(r.rate)} par jour, il faudrait traiter ${n(-r.buffer)} dossier${r.buffer===-1?'':'s'} de plus par jour.`,`At ${n(r.rate)} a day, the shortfall is ${n(-r.buffer)} per day. Check team capacity before committing.`):t(`Cadence testée de ${n(r.rate)} par jour, contre ${n(r.processed)} habituellement. ${r.buffer?'Marge quotidienne de '+n(r.buffer)+' au-dessus du minimum.':'Aucune marge sur le minimum quotidien.'}`,`Testing ${n(r.rate)} per day, compared with the usual ${n(r.processed)}. Daily capacity above the minimum is ${n(r.buffer)}.`)}</p></form>`:''}
   ${r.alternate?`<div class="extra17"><b>${t('Et si le dernier volume se répète ?','What if the last intake repeats?')}</b><p>${alternativeText(r,lang())}</p>
   ${r.alternate.needed>r.rate&&r.alternate.needed<=1e9?button('alternate',t('Tester ','Try ')+n(r.alternate.needed)+t(' / jour',' / day'),'light'):''}</div>`:''}
  </section>`
 }
 function journal(r){
  const index=editing<0?r.elapsed:editing
  const row=plan.actual[index]||{}
  return `<section class="panel17" id="journal17">
  ${index<r.days?`<form id="day17">
   <h3>${editing>=0?t('Corriger ','Edit '):t('Saisir ','Record ')}${day(index+1)}</h3>
   <p>${editing>=0?t('Une correction met à jour les journées suivantes.','A correction also updates subsequent days.'):checkpoint(r,lang())}</p>
   <div class="pair17">${field('incoming',t('Reçus','Received'),work.incoming??row.arrivals)}${field('done',t('Traités','Completed'),work.done??row.processed)}</div>${error()}
   <div class="line17">${submit(editing>=0?t('Corriger le relevé','Update entry'):t('Ajouter le relevé','Add daily counts'))}${editing>=0?button('cancel-edit',t('Annuler','Cancel'),'text'):''}</div></form>`:`<h3>${t('Tous les jours sont renseignés','All working days recorded')}</h3>`}
   ${r.elapsed?`<h4>${t('Journal','Daily log')}</h4>${plan.actual.map((v,i)=>`<div class="log17"><span><b>${day(i+1)} · ${n(r.rows[i+1].actual)} ${t('en attente','open')}</b><br>${n(v.arrivals)} ${t('reçus','received')} · ${n(v.processed)} ${t('traités','completed')}</span>${button('edit:'+i,t('Corriger','Edit'),'text')}</div>`).reverse().join('')}
   ${button('undo',t('Retirer le dernier relevé','Remove last entry'),'text')}`:''}
  </section>`
 }
 function advice(r){
  return `<section id="opinion17" class="panel17">
  <h3>${t('Préparer le point d’équipe','Prepare a team check-in')}</h3>
  <p class="meta17">${t('Action proposée par Trace','Action suggested by Trace')}</p>
  <p class="advice17" id="teamAction18">${esc(teamAction(r,lang()))}</p>
  ${plan.advice?`<p class="meta17">GPT-OSS 120B · ${t('Avis à vérifier','Review this suggestion')}</p><p class="advice17">${esc(plan.advice)}</p>${button('remove-ai',t('Retirer l’avis','Remove review'),'text')}`:
  `<p>${t('Demandez à GPT-OSS 120B quelle question poser à l’équipe pour vérifier ce plan.','Ask GPT-OSS 120B for a question to help the team check this plan.')}</p>`}
  ${pending?`<p><b>GPT-OSS 120B · Cloudflare</b></p><p>${esc(pending.question)}</p><p class="proof17">${esc(pending.proof)}</p><p>${t('Seuls ces éléments, la langue et le choix du modèle seront transmis.','Only the above, language and model selection will be sent.')}</p>
   <div class="line17">${controller?`<span role="status">${t('Lecture en cours…','Review in progress…')}</span>`:button('send',t('Envoyer à l’IA','Send to AI'),'primary')}${button('stop',t('Annuler','Cancel'),'text')}</div>`:
   !plan.advice?button('preview',t('Voir avant envoi','Preview request'),'light','ai'):''}
   ${message?`<p role="status">${esc(message)}</p>`:''}
  </section>`
 }
 function savePanel(){
  return `<section class="panel17" id="save17"><h3>${t('Reprendre demain','Resume tomorrow')}</h3>
   <p>${t('Gardez ce plan, les relevés validés et l’avis éventuel dans ce navigateur. Enregistrez après chaque modification.','Keep the plan, confirmed entries and any review in this browser. Save after each change.')}</p>
   ${name()}<div class="line17">${button('save',revision?t('Mettre à jour','Update saved plan'):t('Enregistrer sur cet appareil','Save on this device'),'light','folder')}
   ${revision?button('erase',t('Supprimer','Delete'),'text'):''}</div>
   <small id="status17" role="status">${dirty?t('Modifications non enregistrées','Unsaved changes'):revision?t('Enregistré sur cet appareil','Saved on this device'):''}</small>
   </section>`
 }
 function saved(){
  const all=records()
  return all.length?`<section class="panel17"><h3>${t('Sur cet appareil','On this device')}</h3>
   ${all.map(v=>`<div class="log17"><span><b>${esc(v.title||title())}</b><br>${day(v.actual.length)} / ${v.days} · ${new Date(v.time).toLocaleDateString(lang())}</span>${button('load:'+v.id,t('Ouvrir','Open'))}</div>`).join('')}</section>`:''
 }
 function render(){
  const r=ready?readPace(plan):null
  $('#main').innerHTML=`<div class="hub pace17">
   <div class="top17"><div>${toolArt('pace')}<h1>${title()}</h1></div>
   ${ready?button('blank',t('Nouveau','New plan'),'light','add'):''}</div>
   ${confirm?`<div class="panel17 warn17" role="alert">${confirm==='erase'?t('Supprimer ce suivi sur cet appareil ?','Delete this saved plan?'):confirm==='undo'?t('Retirer le dernier relevé et recalculer la projection ?','Remove the last entry and recalculate?'):t('Quitter ce suivi et perdre les modifications non enregistrées ?','Leave this plan and discard unsaved changes?')}<div class="line17">${button('keep',t('Annuler','Cancel'))}${button('confirm',t('Confirmer','Confirm'),'primary')}</div></div>`:''}
   ${ready?`<div class="info17">${plan.sample?t('Exemple fictif · ','Example data · '):''}${esc(plan.title||t('Plan de travail','Work plan'))} · ${n(r.backlog)} ${t('en attente au départ','at start')} · ${t('plan initial de ','initial plan of ')}${n(r.initialRate)}${t(' par jour',' per day')}</div>
   <div class="grid17a"><div>${overview(r)}</div><div>${journal(r)}${savePanel()}</div></div>
   <div class="grid17a">${optionPanel(r,lang(),button)}${advice(r)}</div>
   <section class="panel17"><h3>${t('Partager le bilan','Share the review')}</h3><div class="line17">
    ${button('export',t('Exporter','Export'),'primary','download')}${button('document',t('Créer un document','Create document'),'light','notes')}${button('project',t('Ajouter à un projet','Add to a project'),'light','folder')}</div></section>`:editor()}
   ${saved()}</div>`
  const root=$('.pace17')
  root.onclick=click;root.onsubmit=submitForm;root.oninput=input
 }
 function refresh(target){
  render()
  if(target)$(target)?.scrollIntoView({block:'start'})
 }
 function update(p,target='.outlook17'){
  const clean=normalPlan(p)
  if(!clean)return
  stop();confirm=null;dirty=ready=true;draft={}
  plan={...clean,advice:'',sample:!!p.sample}
  refresh(target)
 }
 function input(e){
  if(e.target.id==='wait18'){
   const v=e.target.valueAsNumber,r=readPace(plan)
   if(!Number.isInteger(v)||v<0||v>r.remaining)return
   if(v!==r.wait){
    stop();plan={...plan,wait:v,advice:''};dirty=true
    aiRefresh()
    $('#status17').textContent=t('Modifications non enregistrées','Unsaved changes')
   }
   $('#days18').textContent=n(v)
   $('#estimate18').textContent=waitText(r,v,lang())
   return
  }
  const {name,value}=e.target
  if(!name)return
  if(name==='incoming'||name==='done'){work[name]=value;if(pending){stop();aiRefresh()}return}
  if(name==='pace'){
   draft.pace=value
   if(pending){stop();aiRefresh()}
   return
  }
  if(name==='title'||!ready){
   plan[name]=value;dirty=true
   if($('#status17'))$('#status17').textContent=t('Modifications non enregistrées','Unsaved changes')
  }
 }
 function submitForm(e){
  e.preventDefault()
  const f=e.target,v=Object.fromEntries(new FormData(f))
  let p
  if(f.id==='new17'){
   p={...v,actual:[]}
   if(!p.rate.trim())p.rate=Number(p.arrivals)+Math.ceil(Number(p.backlog)/Number(p.days))
  }else if(f.id==='rate17')p={...plan,rate:v.pace}
  else if(f.id==='day17'){
   p={...plan,actual:plan.actual.slice()}
   p.actual[editing<0?p.actual.length:editing]={arrivals:v.incoming,processed:v.done}
  }else return
  const r=readPace(p)
  if(!r.ok)return problem(f,r)
  if(f.id==='day17'){
   if(draft.pace!=null&&draft.pace.trim()!==String(plan.rate)){note(t('Validez la nouvelle cadence avec « Tester ».','Confirm the edited pace with Test pace.'));$('#rate17 input')?.focus();return}
   editing=-1;work={};delete p.wait
  }
  update(p)
 }
 function aiRefresh(){
  const el=$('#opinion17')
  if(el)el.outerHTML=advice(readPace(plan))
 }
 async function review(){
  if(!pending||controller)return
  const ctrl=controller=new AbortController()
  aiRefresh()
  try{
   const result=await runReading({data:pending},ctrl.signal)
   if(ctrl.signal.aborted)return
   const words=!result.truncated&&teamQuestion(result.answer,lang())
   if(words){plan.advice=words;dirty=true;message=''}
   else message=t('Avis écarté car incomplet ou non conforme. Le calcul reste disponible.','Review withheld because it was incomplete or did not meet the requirements. The calculation is still available.')
  }catch{
   if(ctrl.signal.aborted)return
   message=t('Avis indisponible. Réessayez plus tard. Le calcul reste disponible.','Review unavailable. Try again later. Your calculation is still available.')
  }finally{
   if(controller===ctrl){controller=pending=null;aiRefresh()
    if(dirty&&$('#status17'))$('#status17').textContent=t('Modifications non enregistrées','Unsaved changes')
   }
  }
 }
 function click(e){
  const b=e.target.closest('[data-p17]')
  if(!b)return
  const [key,id]=b.dataset.p17.split(':')
  const r=ready?readPace(plan):null,question=confirm
  confirm=null
  if(['sample','blank'].includes(key))return open(key)
  if(key==='load')return open(id)
  if(key==='keep')return refresh()
  if(key==='confirm'&&typeof question==='function')return question()
  if(['erase','undo'].includes(key)){confirm=key;return refresh('.warn17')}
  if(key==='confirm'&&question==='undo'){
   editing=-1;work={};return update({...plan,wait:undefined,actual:plan.actual.slice(0,-1)})
  }
  if(['save','preview','send','export','project','document','see-options','try-min'].includes(key)&&draft.pace!=null&&draft.pace.trim()!==String(r.rate)){
   note(t('Validez la nouvelle cadence avec « Tester ».','Confirm the edited pace with Test pace.'))
   $('#rate17 input')?.focus();return
  }
  if(['save','preview','send','export','project','document'].includes(key)&&pendingDay()){
   note(t('Validez le relevé en cours avant de continuer.','Confirm the pending entry before continuing.'))
   $('#day17 input')?.focus();return
  }
  if(key==='save'||(key==='confirm'&&question==='erase')){
   const v=persist(plan,revision,key==='confirm')
   if(v.error)return note(v.error==='stale'?t('Une autre version existe. Rouvrez le suivi avant de modifier.','Version changed. Reopen the plan before editing.'):t('Enregistrement impossible sur cet appareil.','Unable to save on this device.'))
   if(v.deleted){reset();refresh('.pace17');return}
   revision=v;dirty=false;refresh('#save17');note(t('Suivi enregistré.','Plan saved.'));return
  }
  if(!r?.ok)return
  if(key==='see-options'){$('#compare18')?.scrollIntoView({block:'start'});return}
  if(key==='try-min'&&r.needed<=1e9)return update({...plan,rate:r.needed},'#compare18')
  if(key==='alternate'&&r.alternate)return update({...plan,rate:r.alternate.needed})
  if(key==='minimum'||key==='original')return update({...plan,rate:key==='minimum'?r.needed:r.initialRate})
  if(key==='edit'&&pendingDay()){note(t('Terminez le relevé en cours avant de corriger un autre jour.','Finish the current entry before editing another day.'));return}
  if(key==='edit'||key==='cancel-edit'){editing=key==='edit'?Number(id):-1;work={};refresh('#journal17');$('#day17 input')?.focus({preventScroll:true});return}
  if(key==='preview'){message='';pending=paceRequest(r,lang());aiRefresh();$('#opinion17')?.scrollIntoView({block:'start'});return}
  if(key==='send')return review()
  if(key==='stop'||key==='remove-ai'){
   stop()
   if(key==='remove-ai'){plan.advice='';dirty=true;return refresh('#opinion17')}
   aiRefresh();return
  }
  const report=paceReport(plan,r,lang(),plan.advice)
  if(key==='export')return ctx.output(report)
  if(key==='document')return ctx.document(report)
  if(key==='project')return ctx.saveReport(report)
 }
 return {open,enter,recent,reset,has,render,stop}
}
