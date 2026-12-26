import {cohort,outcome} from './review.mjs'

// The comparison table includes every ID. Only unique cases known to be
// open at baseline belong in the resolution rate, just as in Projects.
export function resolutionCounts(sides,maps,statuses){
 const labels=[['','unknown'],['','open'],['','closed']]
 const {rows,...counts}=cohort(sides.map((side,i)=>{
  const {id,status}=maps[i]
  return {labels,rows:side.rows.map((row,n)=>{
   const label=String(row[status]??'').trim(),state=label&&statuses.get(label)
   return [String(row[id]??'').trim(),state==='open'?1:state==='closed'?2:0,row.sourceRow??n+2]
  })}
 }))
 return {...counts,pending:new Set(rows.filter(r=>r.state!=='closed'&&r.state!=='open').map(r=>r.id))}
}

// Preserve enough precision to distinguish a near miss from hitting the target.
function percentage(value,target,lang){
 const near=value!==target&&Number(value.toFixed(2))===target
 return value.toLocaleString(lang,{maximumFractionDigits:near?8:2})+(lang==='fr'?' %':'%')
}

export function resolutionSummary(counts,target,lang){
 if(!Number.isFinite(target)||target<=0||target>100)throw new RangeError('Invalid resolution target')
 const t=(fr,en)=>lang==='fr'?fr:en
 const {total,closed,open,unknown,missing,skipped}=counts
 const n=x=>x.toLocaleString(lang)
 const result=outcome(counts,target)
 const heading=t('Résolution des dossiers ouverts au départ','Resolution of initially open cases')
 const excluded=skipped?t(`Lignes initiales exclues pour statut ou identifiant ambigu · ${n(skipped)}.`,`Initial rows excluded for unclear status or ID · ${n(skipped)}.`):''
 if(!result){
  const reason=t('Aucun dossier ouvert avec un identifiant unique dans le premier relevé. Vérifiez les colonnes et les statuts.','No uniquely identified open cases in the first snapshot. Check the columns and status labels.')
  return {section:{heading,body:[reason,excluded].filter(Boolean).join(' ')},verdict:'empty'}
 }
 const {low,high,need,verdict}=result
 const pct=x=>percentage(x,target,lang)
 const range=unknown?pct(low)+' – '+pct(high):pct(low)
 const margin=need-closed
 const status={
  met:t('Objectif atteint','Target met'),
  missed:t('Objectif non atteint','Target missed'),
  uncertain:t('Objectif à confirmer','Target unconfirmed')
 }[verdict]
 // If this many cases are still open, even closing all the others falls short.
 const openLimit=unknown-margin+1
 const action={
  met:t(`Le seuil de ${n(need)} clôture${need===1?'':'s'} est atteint avec les seules clôtures confirmées.`,`Confirmed resolutions meet the target (${n(closed)} of ${n(need)} required).`),
  missed:unknown?t(`Même en comptant tous les cas incertains comme résolus, il manque ${n(margin-unknown)} clôture${margin-unknown===1?'':'s'}.`,`Even if all uncertain cases were resolved, the shortfall would be ${n(margin-unknown)}.`):t(`Il manque ${n(margin)} clôture${margin===1?'':'s'} pour atteindre l’objectif.`,`The target requires ${n(margin)} more resolution${margin===1?'':'s'}.`),
  uncertain:unknown===1
   ?t('Si le dossier incertain est clos, l’objectif est atteint. S’il est encore ouvert, l’objectif est manqué.','The target is met if the uncertain case is resolved and missed if it is still open.')
   :t(`Il suffit de confirmer ${n(margin)} clôture${margin===1?'':'s'} parmi les ${n(unknown)} cas incertains pour atteindre l’objectif. ${openLimit===1?'Si un seul de ces dossiers est encore ouvert':`Si au moins ${n(openLimit)} sont encore ouverts`}, l’objectif est manqué.`,`Of the ${n(unknown)} uncertain cases, ${n(margin)} confirmed resolution${margin===1?' is':'s are'} enough to meet the target. If ${openLimit===1?'even one is':`at least ${n(openLimit)} are`} still open, the target is missed.`)
 }[verdict]
 const totals=t(`Dossiers ouverts au départ avec un identifiant unique · ${n(total)}. Résolus · ${n(closed)}. Encore ouverts · ${n(open)}. Incertains · ${n(unknown)} (absents · ${n(missing)}).`,`Initially open cases with unique IDs · ${n(total)}. Resolved · ${n(closed)}. Still open · ${n(open)}. Uncertain · ${n(unknown)} (missing · ${n(missing)}).`)
 const body=[status+' · '+pct(target)+'. '+t('Résolution','Resolution')+' · '+range+'.',totals,action,excluded].filter(Boolean).join(' ')
 return {verdict,need,range,status,action,excluded,section:{heading,body}}
}


export function assessmentPanel(counts,target,t,button){
 const {unknown}=counts
 return `<section class="rcSummary">
  <div class="rcTop"><h3>${t('Résolution des dossiers ouverts au départ','Resolution of initially open cases')}</h3>
   ${counts.total?`<label class="rcTarget">${t('Objectif (%)','Target (%)')}<input type="number" step="0.01" min="0.01" max="100" required inputmode="decimal" id="rcTarget" value="${target}" aria-describedby="rcVerdict"></label>`:''}</div>
  <div id="rcVerdict" role="status" aria-atomic="true"></div>
  ${counts.pending.size?button('rcReview',t('Voir les dossiers à vérifier','Show uncertain cases'),'search','light'):''}
  ${unknown?`<div id="rcTrial" role="group" aria-labelledby="rcTrialTitle" hidden>
   <strong id="rcTrialTitle">${t('Simulation · exclue du bilan','Simulation · excluded from the report')}</strong>
   <label id="rcTrialLabel" for="rcTrialCount">${unknown===1?t('Dossier incertain (0 = ouvert, 1 = clos)','Uncertain case (0 = open, 1 = resolved)'):t(`Parmi les ${unknown} cas incertains, combien seraient clos ?`,`How many of the ${unknown} uncertain cases would be resolved?`)}</label>
   <div class="rcTrialInputs">
    <input id="rcTrialRange" type="range" min="0" max="${unknown}" step="1" aria-labelledby="rcTrialLabel">
    <input id="rcTrialCount" type="number" min="0" max="${unknown}" step="1" required inputmode="numeric" aria-describedby="rcTrialResult">
   </div>
   <output id="rcTrialResult" for="rcTrialRange rcTrialCount" aria-live="polite" aria-atomic="true"></output>
  </div>`:''}
 </section><h3>${t('Tous les dossiers des deux relevés','All cases across both snapshots')}</h3>`
}

// Only the target/threshold flows into the simulation. No edits to source rows,
// the saved assessment or the brief passed to the assistant.
function bindTrial(counts,{$,t,num,lang}){
 const trial=$('#rcTrial')
 if(!trial)return
 const range=$('#rcTrialRange'),field=$('#rcTrialCount'),result=$('#rcTrialResult')
 const {unknown,closed,total}=counts
 let target,need,edited=false
 function render(){
  const resolved=field.valueAsNumber
  if(!Number.isInteger(resolved)||resolved<0||resolved>unknown){
   field.setAttribute('aria-invalid','true')
   result.textContent=t(`Indiquez un nombre entier entre 0 et ${num(unknown)}.`,`Enter a whole number between 0 and ${num(unknown)}.`)
   return
  }
  field.removeAttribute('aria-invalid')
  range.value=String(resolved)
  range.setAttribute('aria-valuetext',t(`${num(resolved)} sur ${num(unknown)}`,`${num(resolved)} of ${num(unknown)}`))
  const left=unknown-resolved,projected=closed+resolved
  const rate=percentage(projected/total*100,target,lang)
  const outcome=projected>=need?t('Objectif atteint','Target met'):t('Objectif manqué','Target missed')
  const split=t(`${num(resolved)} clos, ${num(left)} ouvert${left>1?'s':''}`,`${num(resolved)} resolved, ${num(left)} open`)
  result.textContent=[split,t(`Taux simulé ${rate}`,`Projected rate ${rate}`),outcome].join(' · ')
 }
 range.oninput=()=>{edited=true;field.value=range.value;render()}
 field.oninput=()=>{edited=true;render()}
 return (goal,threshold)=>{
  trial.hidden=goal==null
  if(trial.hidden)return
  target=goal
  need=threshold
  if(!edited)field.value=String(Math.min(unknown,Math.max(0,need-closed)))
  render()
 }
}

export function bindAssessment(counts,report,{$,t,esc,num,lang,setTarget}){
 // Put the same assessment first in every export, saved report and AI brief.
 const section={heading:'',body:''}
 report.sections.unshift(section)
 const input=$('#rcTarget'),verdict=$('#rcVerdict')
 const updateTrial=counts.unknown?bindTrial(counts,{$,t,num,lang}):null
 const update=()=>{
  const valid=!input||input.validity.valid
  for(const id of ['output','keepReport','toAi'])$('#'+id).disabled=!valid
  if(!valid){
   updateTrial?.()
   verdict.textContent=t('Saisissez un objectif de 0,01 à 100 % avec deux décimales au maximum.','Enter a target between 0.01 and 100% with up to two decimals.')
   input.setAttribute('aria-invalid','true')
   return
  }
  const target=input?.valueAsNumber??80
  if(input){input.removeAttribute('aria-invalid');setTarget(target)}
  const summary=resolutionSummary(counts,target,lang)
  updateTrial?.(target,summary.need)
  Object.assign(section,summary.section)
  verdict.dataset.result=summary.verdict
  if(!counts.total){verdict.textContent=summary.section.body;return}
  const {total,closed,open,unknown,missing}=counts
  verdict.innerHTML=`<div class="rcRate"><strong>${esc(summary.range)}</strong><span>${esc(summary.status)}</span></div>
    <div class="rcScale" aria-hidden="true"><i style="width:${100*closed/total}%"></i><i style="width:${100*unknown/total}%"></i><b style="left:${target}%"></b></div>
    <div class="rcLegend"><span>${t('Résolus','Resolved')} <b>${num(closed)} / ${num(total)}</b></span>
    <span>${t('Incertains','Uncertain')} <b>${num(unknown)}</b>${missing?' ('+t('absents','missing')+' · '+num(missing)+')':''}</span>
    <span>${t('Encore ouverts','Still open')} <b>${num(open)}</b></span></div>
    ${summary.verdict==='uncertain'?'<strong>'+t('Que faut-il vérifier en premier ?','What should you check first?')+'</strong>':''}
    <p>${esc(summary.action)}</p>${summary.excluded?'<p class="hint">'+esc(summary.excluded)+'</p>':''}`
 }
 if(input)input.oninput=update
 update()
}
