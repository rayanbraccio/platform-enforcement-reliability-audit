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
 // Preserve enough precision to distinguish a near miss from hitting the target.
 const pct=x=>{
  const near=x!==target&&Number(x.toFixed(2))===target
  return x.toLocaleString(lang,{maximumFractionDigits:near?8:2})+t(' %','%')
 }
 const range=unknown?pct(low)+' – '+pct(high):pct(low)
 const margin=need-closed
 const status={
  met:t('Objectif atteint','Target met'),
  missed:t('Objectif non atteint','Target missed'),
  uncertain:t('Objectif à confirmer','Target unconfirmed')
 }[verdict]
 const action={
  met:t(`Le seuil de ${n(need)} clôture${need===1?'':'s'} est atteint avec les seules clôtures confirmées.`,`Confirmed resolutions meet the target (${n(closed)} of ${n(need)} required).`),
  missed:unknown?t(`Même en comptant tous les cas incertains comme résolus, il manque ${n(margin-unknown)} clôture${margin-unknown===1?'':'s'}.`,`Even if all uncertain cases were resolved, the shortfall would be ${n(margin-unknown)}.`):t(`Il manque ${n(margin)} clôture${margin===1?'':'s'} pour atteindre l’objectif.`,`The target requires ${n(margin)} more resolution${margin===1?'':'s'}.`),
  uncertain:t(`Il faut confirmer ${n(margin)} clôture${margin===1?'':'s'} de plus parmi les dossiers incertains pour atteindre le seuil de ${n(need)}.`,`Verify ${n(margin)} more resolution${margin===1?'':'s'} among uncertain cases to reach the threshold of ${n(need)}.`)
 }[verdict]
 const totals=t(`Dossiers ouverts au départ avec un identifiant unique · ${n(total)}. Résolus · ${n(closed)}. Encore ouverts · ${n(open)}. Incertains · ${n(unknown)} (absents · ${n(missing)}).`,`Initially open cases with unique IDs · ${n(total)}. Resolved · ${n(closed)}. Still open · ${n(open)}. Uncertain · ${n(unknown)} (missing · ${n(missing)}).`)
 const body=[status+' · '+pct(target)+'. '+t('Résolution','Resolution')+' · '+range+'.',totals,action,excluded].filter(Boolean).join(' ')
 return {verdict,need,range,status,action,excluded,section:{heading,body}}
}


export function assessmentPanel(counts,target,t,button){
 return `<section class="rcSummary">
  <div class="rcTop"><h3>${t('Résolution des dossiers ouverts au départ','Resolution of initially open cases')}</h3>
   ${counts.total?`<label class="rcTarget">${t('Objectif (%)','Target (%)')}<input type="number" step="0.01" min="0.01" max="100" required inputmode="decimal" id="rcTarget" value="${target}" aria-describedby="rcVerdict"></label>`:''}</div>
  <div id="rcVerdict" role="status" aria-atomic="true"></div>
  ${counts.pending.size?button('rcReview',t('Voir les dossiers à vérifier','Show uncertain cases'),'search','light'):''}
 </section><h3>${t('Tous les dossiers des deux relevés','All cases across both snapshots')}</h3>`
}

export function bindAssessment(counts,report,{$,t,esc,num,lang,setTarget}){
 // Put the same assessment first in every export, saved report and AI brief.
 const section={heading:'',body:''}
 report.sections.unshift(section)
 const input=$('#rcTarget'),verdict=$('#rcVerdict')
 const update=()=>{
  const valid=!input||input.validity.valid
  for(const id of ['output','keepReport','toAi'])$('#'+id).disabled=!valid
  if(!valid){
   verdict.textContent=t('Saisissez un objectif de 0,01 à 100 % avec deux décimales au maximum.','Enter a target between 0.01 and 100% with up to two decimals.')
   input.setAttribute('aria-invalid','true')
   return
  }
  const target=input?.valueAsNumber??80
  if(input){input.removeAttribute('aria-invalid');setTarget(target)}
  const summary=resolutionSummary(counts,target,lang)
  Object.assign(section,summary.section)
  verdict.dataset.result=summary.verdict
  if(!counts.total){verdict.textContent=summary.section.body;return}
  const {total,closed,open,unknown,missing}=counts
  verdict.innerHTML=`<div class="rcRate"><strong>${esc(summary.range)}</strong><span>${esc(summary.status)}</span></div>
    <div class="rcScale" aria-hidden="true"><i style="width:${100*closed/total}%"></i><i style="width:${100*unknown/total}%"></i><b style="left:${target}%"></b></div>
    <div class="rcLegend"><span>${t('Résolus','Resolved')} <b>${num(closed)} / ${num(total)}</b></span>
    <span>${t('Incertains','Uncertain')} <b>${num(unknown)}</b>${missing?' ('+t('absents','missing')+' · '+num(missing)+')':''}</span>
    <span>${t('Encore ouverts','Still open')} <b>${num(open)}</b></span></div>
    <p>${esc(summary.action)}</p>${summary.excluded?'<p class="hint">'+esc(summary.excluded)+'</p>':''}`
 }
 if(input)input.oninput=update
 update()
}
