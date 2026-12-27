import {teamAction} from './pace-advice.mjs'
import {optionText} from './pace-options.mjs'
import {waitText} from './pace-view.mjs'
import {checkpoint,alternativeText} from './pace-data.mjs'
import {make,action} from './reports.mjs'

// Keep the initial plan, observed work and revised forecast distinct in
// project briefs and documents, even when they omit the detailed table.
export function paceReport(plan,r,lang,advice=''){
 const t=(fr,en)=>lang==='fr'?fr:en
 const n=new Intl.NumberFormat(lang).format
 const day=d=>t('J','Day ')+d
 const initialRate=Number(plan.initialRate??r.rate)
 const closed=r.remaining===0
 const title=plan.title?.trim()||t('Suivi de charge','Workload tracking')
 const subtitle=[plan.sample?t('Exemple fictif','Example data'):'',
  closed?t('Bilan final','Final review'):t('Suivi de charge','Workload tracking'),
  day(r.elapsed)+' / '+day(r.days)].filter(v=>v&&v!==title).join(' · ')
 const out=make(lang,'simulation',title,subtitle)
 const total=key=>plan.actual.reduce((sum,row)=>sum+Number(row[key]),0)
 const arrivals=total('arrivals'),processed=total('processed')
 out.kpis=closed?[
  {label:t('Stock initial','Initial backlog'),value:r.backlog},
  {label:t('Entrées réelles','Actual arrivals'),value:arrivals},
  {label:t('Volume traité','Completed'),value:processed},
  {label:t('Stock final','Final backlog'),value:r.stock}
 ]:[
  {label:r.elapsed?t('Stock réel','Actual backlog'):t('Stock initial','Initial backlog'),value:r.stock},
  {label:t('Minimum / jour','Minimum / day'),value:r.needed},
  {label:t('Simulation / jour','Test rate / day'),value:r.rate},
  {label:t('Stock projeté à ','Forecast at ')+day(r.days),value:r.forecast}
 ]
 out.chartTitle=t('Cadences de traitement par jour','Daily processing rates')
 out.bars=[
  {label:t('Historique','Historical'),value:r.processed},
  {label:t('Plan initial','Original plan'),value:initialRate},
  {label:t('Minimum initial','Initial minimum'),value:r.initialNeeded}
 ]
 if(!closed){
  if(initialRate!==r.rate)out.bars.push({label:t('Simulation','Test rate'),value:r.rate})
  if(r.elapsed)out.bars.push({label:t('Minimum actuel','Current minimum'),value:r.needed})
 }
 if(r.elapsed){
  const delta=(r.delta>0?'+':'')+n(r.delta)
  out.sections.push({heading:closed?t('Bilan mesuré','Final results'):t('Relevés','Recorded work'),body:t(
   `Au bilan de J${r.elapsed}, le volume reçu depuis le départ est de ${n(arrivals)} et le volume traité de ${n(processed)}. Le stock réel est de ${n(r.stock)}, soit un écart de ${delta} par rapport au plan initial.`,
   `Through day ${r.elapsed}, the team received ${n(arrivals)} and completed ${n(processed)}. The actual backlog is ${n(r.stock)}, a difference of ${delta} from the original plan.`)})
 }
 if(!closed){
  const margin=r.buffer<0?t(`Pour tenir le délai, il faut augmenter la cadence de ${n(-r.buffer)} par jour.`,`Daily capacity falls short by ${n(-r.buffer)}.`)
   :r.buffer===0?t('La cadence atteint le minimum requis, sans marge pour des entrées supplémentaires chaque jour.','This meets the minimum with no daily headroom for extra arrivals.')
   :t(`Les entrées peuvent augmenter de ${n(r.buffer)} par jour sans décaler l’échéance.`,`This allows up to ${n(r.buffer)} additional ${r.buffer===1?'arrival':'arrivals'} per day.`)
  const period=r.remaining===1?t(`à J${r.days}`,`on day ${r.days}`):t(`de J${r.elapsed+1} à J${r.days}`,`from day ${r.elapsed+1} through day ${r.days}`)
  out.sections.push({heading:t('Projection à l’échéance','Deadline forecast'),body:t(
   `Avec ${n(r.arrivals)} ${r.arrivals===1?'entrée':'entrées'} et une capacité de ${n(r.rate)} par jour ${period}, le stock estimé à l’échéance est de ${n(r.forecast)}.`,
   `With ${n(r.arrivals)} ${r.arrivals===1?'arrival':'arrivals'} and capacity for ${n(r.rate)} per day ${period}, the projected final backlog is ${n(r.forecast)}.`)+' '+margin})
 }
 out.sections.push({heading:t('Hypothèses de départ','Original assumptions'),body:t(
  `Le stock de départ était de ${n(r.backlog)}. Le plan prévoyait ${n(r.arrivals)} ${r.arrivals===1?'entrée':'entrées'} par jour et une cadence de ${n(initialRate)} par jour. À la cadence historique de ${n(r.processed)} par jour, le stock estimé au départ pour J${r.days} était de ${n(r.baseline)}.`,
  `The starting backlog was ${n(r.backlog)}. The plan assumed ${n(r.arrivals)} ${r.arrivals===1?'arrival':'arrivals'} and capacity for ${n(initialRate)} per day. At the historical rate of ${n(r.processed)} per day, the initial forecast for day ${r.days} was ${n(r.baseline)} remaining.`)})
 if(!closed){
  out.sections.push({heading:t('Comparer les délais','Compare timelines'),body:optionText(r,lang)})
  if(r.wait!=null)out.sections.push({heading:t('Jours au rythme habituel · ','Days at the usual pace · ')+n(r.wait),body:waitText(r,r.wait,lang)})
 }
 if(!closed)out.sections.push({heading:t('Prochain relevé','Next check'),body:checkpoint(r,lang)})
 if(!closed&&r.alternate)out.sections.push({heading:t('Si le dernier volume se répète','If the last intake repeats'),body:alternativeText(r,lang)})
 if(!closed)out.sections.push({heading:t('Point d’équipe','Team check-in'),body:teamAction(r,lang)})
 if(typeof advice==='string'&&advice.trim())out.sections.push({heading:t('À vérifier','For review'),body:t('Suggestion de l’IA · ','AI suggestion · ')+advice.trim()})
 if(closed){
  out.actions=[action(r.stock?t(`Prioriser le stock restant (${n(r.stock)}) et fixer une nouvelle échéance.`,`Prioritize the remaining backlog (${n(r.stock)}) and set a new deadline.`)
   :t('Confirmer que le stock est nul dans le suivi source avant de clôturer.','Confirm the source tracker shows no backlog before closing.'),lang)]
 }else{
  out.actions=[action(r.buffer<0?t(`Vérifier si l’équipe peut traiter ${n(r.needed)} par jour dès J${r.elapsed+1}. Sinon, revoir l’échéance.`,`Check if the team can process ${n(r.needed)} per day starting on day ${r.elapsed+1}. If it cannot, revisit the deadline.`)
   :t(`Confirmer une capacité d’au moins ${n(r.needed)} par jour jusqu’à J${r.days}.`,`Confirm capacity for at least ${n(r.needed)} per day through day ${r.days}.`),lang),
   action(t(`Saisir les entrées et les traitements de J${r.elapsed+1} pour actualiser le bilan.`,`Record arrivals and completions for day ${r.elapsed+1} to update the review.`),lang)]
 }
 // Keep both flow columns together in export formats limited to five columns.
 out.table={name:t('Suivi quotidien','Daily tracking'),
  headers:t(['Jour','Stock réel','Entrées réelles','Volume traité','Stock projeté','Stock du plan initial'],
   ['Day','Actual backlog','Actual arrivals','Completed','Forecast backlog','Original plan backlog']),
  rows:r.rows.map(row=>{
   const observed=row.day>0&&row.day<=r.elapsed?plan.actual[row.day-1]:null
   return [row.day,row.actual??'',observed?Number(observed.arrivals):'',observed?Number(observed.processed):'',
    row.day>r.elapsed?row.projected:'',row.planned]
  })}
 out.sources=[t('Paramètres et relevés saisis dans Trace. Les cellules vides indiquent une donnée non applicable ou sans relevé.','Plan inputs and daily records entered in Trace. Blank cells indicate missing or inapplicable observations.')]
 return out
}
