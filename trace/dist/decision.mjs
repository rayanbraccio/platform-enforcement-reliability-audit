import {cohort,outcome} from './review.mjs'
import {make} from './reports.mjs'

// Two fictional exports, with headers on row 1. Never append a guessed source row.
const target=80
const snapshot=(count,resolved)=>({
 labels:[['open','open'],['closed','closed']],
 rows:Array.from({length:count},(_,i)=>['DOS-'+String(i+1).padStart(3,'0'),Number(i<resolved),i+2])
})
const baseline=cohort([snapshot(100,0),snapshot(95,78)])
const absent=baseline.rows.filter(row=>row.state==='missing')

export function decisionResult(choices={}){
 const changes=absent.map(row=>{
  const selected=choices[row.id]
  return {id:row.id,line:row.start.lines[0],state:selected==='closed'||selected==='open'?selected:'missing'}
 })
 // Keep the observed rows distinct from the visitor's hypothetical changes.
 const counts={closed:baseline.closed,open:baseline.open,unknown:0,total:baseline.total}
 for(const {state} of changes)counts[state==='missing'?'unknown':state]++
 const result=outcome(counts,target)
 return {...counts,...result,changes,apparent:100*baseline.closed/(baseline.total-baseline.missing)}
}

function text(t,r){
 const pct=n=>Number(n).toLocaleString(t('fr','en'),{maximumFractionDigits:1})+t(' %','%')
 const rate=r.unknown?pct(r.low)+' – '+pct(r.high):pct(r.low)
 const verdict={
  uncertain:t('À confirmer','Unconfirmed'),
  met:t('Objectif atteint','Target met'),
  missed:t('Objectif manqué','Target missed')
 }[r.verdict]
 const gap=r.need-r.closed
 const guidance=r.verdict==='met'
  ?t('Au moins 80 dossiers sont résolus. L’objectif tient même si les autres restent ouverts.','At least 80 cases are resolved. The target holds even if the others stay open.')
  :r.verdict==='missed'
   ?t('Au maximum, '+r.high+' dossiers sont résolus. Il en faut 80 pour atteindre l’objectif.','At most '+r.high+' cases are resolved. The target requires 80.')
   :gap===1?t('Il reste une résolution à confirmer pour atteindre l’objectif.','One more confirmed resolution would meet the target.')
   :t('Pour atteindre l’objectif, il faut confirmer deux résolutions parmi les dossiers absents.','Confirm two resolutions among the missing cases to meet the target.')
 const observed=t(
  'Le bilan de vendredi affiche '+pct(r.apparent)+' de résolution (78 dossiers sur 95). Il manque 5 des 100 dossiers ouverts lundi.',
  'On Friday, 78 of the 95 listed cases are resolved ('+pct(r.apparent)+'). But 5 of Monday’s 100 open cases are missing from the list.'
 )
 return {rate,verdict,guidance,observed,
  states:{missing:t('Inconnu','Unknown'),closed:t('Résolu','Resolved'),open:t('Ouvert','Open')},
  labels:{closed:t('Résolus','Resolved'),open:t('Ouverts','Open'),unknown:t('À vérifier','To verify')}}
}

export function decisionReport(t,r){
 const {rate,verdict,guidance,observed,labels,states}=text(t,r)
 const report=make(t('fr','en'),'review',t('Résolution · Données fictives','Resolution · Fictional data'),t('Simulation sur 100 dossiers · Objectif de 80 %','Simulation with 100 cases · 80% target'))
 report.kpis=Object.entries(labels).map(([key,label])=>({label,value:r[key]}))
 report.sections=[
  {heading:t('Relevés fictifs','Fictional snapshots'),body:observed},
  {heading:rate+' · '+verdict,body:guidance+' '+t('Le taux tient compte des statuts simulés. Chaque dossier inconnu peut encore être ouvert ou résolu.','The rate includes simulated statuses. Each unknown case could be open or resolved.')}
 ]
 report.table={
  name:t('Dossiers absents le vendredi','Missing from Friday’s snapshot'),
  headers:[t('Dossier','Case'),t('Ligne du lundi','Monday row'),t('Vendredi','Friday'),t('Statut simulé','Simulated status')],
  rows:r.changes.map(x=>[x.id,x.line,t('Absent','Missing'),states[x.state]])
 }
 report.sources=[t('Exemple fictif · Lundi, 100 dossiers ouverts','Fictional example · Monday, 100 open cases'),t('Vendredi, 95 dossiers · 78 résolus et 17 ouverts','Friday, 95 cases · 78 resolved and 17 open')]
 return report
}

export function decision({t,bt,ic,output}){
 const main=document.querySelector('#main')
 const initial=decisionResult()
 const {states,labels,observed}=text(t,initial)
 const source=t('Lundi, ligne ','Monday, row ')
 const options=item=>Object.entries(states).map(([key,label])=>
  `<label><input type="radio" name="${item.id}" value="${key}" ${key==='missing'?'checked':''}><span>${label}</span></label>`
 ).join('')
 main.innerHTML=`<div class="hub dcPage">
  <div class="dcTop">${bt('jump:home',t('Accueil','Home'),'home')}<span>${t('Exemple sur données fictives','Example with fictional data')}</span></div>
  <h1>${t('Objectif de résolution de 80 %','80% resolution target')}</h1>
  <p class="dcIntro">${observed}</p>
  <div class="dcLayout">
   <div class="dcSummary">
    <div class="dcStatus" role="status" aria-atomic="true"></div>
    <div class="dcVisual">
     <div class="dcGrid" aria-hidden="true">${baseline.rows.map(row=>`<i data-state="${row.state}"${row.state==='missing'?' data-case="'+row.id+'"':''}></i>`).join('')}</div>
     <div class="dcKey">${Object.entries(labels).map(([key,label])=>`<span><i data-state="${key==='unknown'?'missing':key}"></i><b data-count="${key}"></b> ${label}</span>`).join('')}</div>
    </div>
   </div>
   <div class="dcCases">
    <div class="dcHeading"><h2>${t('5 dossiers absents','5 missing cases')}</h2><button type="button" class="dcReset">${ic('reset')}${t('Réinitialiser','Reset')}</button></div>
    <p>${t('Modifiez les statuts pour voir le taux évoluer.','Change a status to see the rate update.')}</p>
    <div class="dcRows">${initial.changes.map(item=>`<div class="dcRow" role="radiogroup" aria-labelledby="dc-${item.id}">
     <div id="dc-${item.id}"><b>${item.id}</b><small>${source}${item.line}</small></div>
     <div class="dcOptions">${options(item)}</div>
    </div>`).join('')}</div>
   </div>
  </div>
  <div class="dcFoot">
   <button type="button" class="light dcReport">${ic('download')}${t('Exporter cet exemple','Export this example')}</button>
   ${bt('compare-files',t('Comparer mes fichiers','Compare my files'),'split','primary')}
  </div>
 </div>`
 const root=main.querySelector('.dcPage')
 const status=root.querySelector('.dcStatus')
 const rows=root.querySelector('.dcRows')
 let result=initial
 function update(){
  const choices=Object.fromEntries(Array.from(rows.querySelectorAll('input:checked'),input=>[input.name,input.value]))
  result=decisionResult(choices)
  const {rate,verdict,guidance}=text(t,result)
  status.dataset.verdict=result.verdict
  status.innerHTML=`<div><strong>${rate}</strong><b>${verdict}</b></div><p>${guidance}</p>`
  for(const key of Object.keys(labels))root.querySelector('[data-count="'+key+'"]').textContent=result[key]
  for(const item of result.changes)root.querySelector('[data-case="'+item.id+'"]').dataset.state=item.state
 }
 rows.onchange=update
 root.querySelector('.dcReset').onclick=()=>{
  for(const input of rows.querySelectorAll('input[value="missing"]'))input.checked=true
  update()
 }
 root.querySelector('.dcReport').onclick=()=>output(decisionReport(t,result))
 update()
}
