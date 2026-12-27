import {toolArt} from './vivid.mjs'
import {policyFigure,targetFigure,mixFigure,workloadFigure} from './insights.mjs'
import {bounds,mix} from './assurance.mjs'
import {capacity} from './capacity.mjs'
import {fromScenario} from './pace-data.mjs'
import {threshold} from './nlp.mjs'
import {guess} from './data.mjs'
import {parseFile} from './parse.mjs'
import {make,action} from './reports.mjs'

const value=x=>String(x??'').trim()
const decimal=x=>/^\d+(?:[.,]\d+)?$/.test(value(x))?Number(value(x).replace(',','.')):NaN
const positive=x=>Number.isSafeInteger(x)&&x>0&&x<=1e9
const tr=lang=>(fr,en)=>lang==='fr'?fr:en

// A proposal can be an hour count or a rule in plain language. The original
// sentence stays local, including when a numeric summary is sent to the chat.
export function proposedHours(raw){
 const s=value(raw)
 if(!s||s.length>4096)return null
 const numeric=decimal(s)
 if(Number.isFinite(numeric))return numeric>0&&numeric<=87600?numeric:null
 const normalized=s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 const ambiguous=/\b(?:until|by|before|avant|apres|after|under|less than|more than|between|entre|depending|selon|uniquement|only|or|ou|hors|excluding|approximately|about|environ|sinon|demie?s?|half|weeks? ends?|months?|mois|annees?|ans?|years?|secondes?|seconds?)\b|(?:plus|moins) (?:de\b|d['’])|\d\s*[:/–—-]\s*\d|[<>≤≥±%½¼¾]/
 if(ambiguous.test(normalized))return null
 // A compound hour/minute duration is the only supported numeric pair.
 // Reject grouped numbers, dates and decimal fragments rather than guessing.
 const parts=normalized.match(/\d+(?:[.,]\d+)?/g)||[]
 if(parts.length>1&&(parts.length!==2||parts.some(x=>/[.,]/.test(x))||
    !/\b\d+\s*(?:h|heures?|hours?|hrs?)\s*(?:(?:et|and)\s*)?\d{1,2}\s*(?:mins?(?:utes?)?)?\b(?!\s*(?:h|d|j|m)\b)/.test(normalized)))return null
 const hours=threshold(s)
 if(hours===null)return null
 // Avoid comparing representations that differ by an ulp, e.g. 31 / 60 vs 31 × (1 / 60).
 const minutes=hours*60,nearest=Math.round(minutes)
 return Math.abs(minutes-nearest)<=2*Number.EPSILON*minutes?nearest/60:hours
}
function hourLabel(hours,lang){
 const n=x=>x.toLocaleString(lang,{maximumFractionDigits:20})
 const m=Math.round(hours*60)
 if(m>0&&m%60&&Math.abs(hours*60-m)<=2*Number.EPSILON*m){
  return (m>=60?n(Math.floor(m/60))+' h ':'')+n(m%60)+' min'
 }
 return n(hours)+' h'
}

// Sorted durations form an empirical boundary for a strictly greater than
// policy. Tied rows at the boundary are all within time, never split by rank.
export function alertLimit(sorted,maxAlerts){
 const count=sorted.length
 if(!count||!Number.isSafeInteger(maxAlerts)||maxAlerts<0||maxAlerts>count)return null
 const hours=sorted[count-1-maxAlerts]??0
 if(hours>87600)return {possible:false}
 let low=0,high=count
 while(low<high){
  const mid=(low+high)>>>1
  if(sorted[mid]<=hours)low=mid+1
  else high=mid
 }
 return {possible:true,hours,alerts:count-low}
}

// Times are elapsed hours or minutes, never time-of-day or business hours.
// Reject ambiguous clocks, missing durations, and every occurrence of duplicate IDs.
export function comparePolicy(rows,before,after,unit='h',lang='fr'){
 if(!rows.length||![before,after].every(x=>x>0&&x<=87600)||!['h','min'].includes(unit))return null
 const t=tr(lang),counts=new Map(),table=[],durations=[],stats={before:0,after:0,changed:0,excluded:0}
 for(const [id] of rows)counts.set(value(id),(counts.get(value(id))||0)+1)
 const status=v=>v?t('Hors délai','Overdue'):t('Dans le délai','Within limit')
 for(const [raw,time,line] of rows){
  const id=value(raw),duration=decimal(time)/(unit==='min'?60:1)
  let reason
  if(!id)reason=t('ID manquant','Missing ID')
  else if(counts.get(id)>1)reason=t('ID en double','Duplicate ID')
  else if(!Number.isFinite(duration))reason=t('Durée invalide','Invalid duration')
  if(reason){stats.excluded++;table.push([id||'—',value(time),'—','—',reason,line]);continue}
  durations.push(duration)
  const a=duration>before,b=duration>after
  stats.before+=Number(a);stats.after+=Number(b);stats.changed+=Number(a!==b)
  table.push([id,value(time),status(a),status(b),a===b?t('Stable','Unchanged'):b?t('À relancer','New alert'):t('Alerte levée','Cleared'),line])
 }
 table.sort((a,b)=>rank(a)-rank(b))
 function rank(row){return row[2]===row[3]?row[2]==='—'?1:2:0}
 return {...stats,eligible:rows.length-stats.excluded,rows:table,durations:durations.sort((a,b)=>a-b)}
}

export function staffing(q,r,p,d,per,lang='fr'){
 if(![q,p,d].every(positive)||!(positive(r)||r===0)||per!=null&&!positive(per)||!Number.isSafeInteger((per||1)*d*p))return null
 const result=capacity(`${p} agents, ${q} dossiers en attente, ${r} nouvelles demandes par jour pendant ${d} jours ouvrés, nouveaux dossiers inclus.`,lang)
 if(!result||result.questions.length)return null
 if(per!=null){
  const t=tr(lang),n=x=>x.toLocaleString(lang)
  const available=per*d*p,gap=q+r*d-available
  result.facts.push(t(`Capacité de ${n(per)} dossiers par personne et par jour, soit ${n(available)} sur la période.`,`Capacity of ${n(per)} cases per person per day, totalling ${n(available)} over the period.`))
  result.facts.push(gap>0?t(`Il resterait ${n(gap)} dossiers. Il faudrait ${n(Math.ceil(gap/(per*d)))} personne${gap>per*d?'s':''} de plus à ce rythme sur toute la période.`,`${n(gap)} cases would remain. You would need ${n(Math.ceil(gap/(per*d)))} more ${gap>per*d?'people':'person'} at that rate over the full period.`):t(`Marge théorique de ${n(-gap)} dossiers.`,`Theoretical spare capacity of ${n(-gap)} cases.`))
 }
 return result
}

export function simulation(ctx){
 const {t,lang,esc,bt,ic,opt,note,files,show,output,attach}=ctx
 const $=s=>document.querySelector(s)
 const labels=()=>({policy:t('Changer un délai','Change a deadline'),mix:t('Comparer un indicateur','Compare a KPI'),target:t('Tester un objectif','Check a target'),capacity:t('Planifier une charge','Plan workload')})
 const help=()=>({
  policy:t('Quels dossiers changeraient de statut ?','Which cases would change status?'),
  mix:t('Le taux évolue-t-il à répartition constante ?','Does the rate still change if the group weights stay constant?'),
  target:t('Peut-on conclure malgré les résultats manquants ?','Can we reach a conclusion despite missing results?'),
  capacity:t('Quel rythme faut-il pour traiter toute la file ?','How quickly must the team work to clear the queue by the deadline?')
 })
 let tab='policy',panels={},generation=0
 const panel=()=>panels[tab]??={v:{},tables:[],which:0}
 function reset(){generation++;tab='policy';panels={}}
 const has=()=>Object.values(panels).some(p=>p.tables.length||Object.keys(p.v).length||p.report)
 function field(key,label,hint='',decimal=true){
  return `<label>${label}<input name="${key}" ${decimal?'inputmode="decimal"':'maxlength="128"'} value="${esc(panel().v[key]??'')}" placeholder="${esc(hint)}" autocomplete="off"></label>`
 }
 const area=(key,label,hint,rows=3)=>`<label>${label}<textarea name="${key}" rows="${rows}" maxlength="${key==='manual'?100000:4096}" placeholder="${esc(hint)}">${esc(panel().v[key]||'')}</textarea></label>`
 const select=(key,label,options)=>`<label>${label}<select name="${key}">${options.map(([k,l])=>opt(k,l,panel().v[key])).join('')}</select></label>`
 const grid=(content,cls='')=>'<div class="simGrid '+cls+'">'+content+'</div>'
 const hint=s=>'<p class="simHint">'+s+'</p>'
 const row=s=>'<div class="simRow">'+s+'</div>'
 const mixLabels=()=>[t('Groupe','Group'),t('Succès 1','Successes 1'),t('Total 1','Total 1'),t('Succès 2','Successes 2'),t('Total 2','Total 2')]
 function mapFields(table){
  const fields=tab==='mix'?mixLabels():[t('Identifiant','ID'),tab==='target'?t('Statut','Status'):t('Durée','Duration')]
  return grid(fields.map((label,i)=>select('col'+i,label,[['',t('Choisir','Select')],...table.headers.map((h,j)=>[j,h])])).join(''),tab==='mix'?'simColumns':'')
 }
 function source(){
  const p=panel(),table=p.tables[p.which],available=files().map((f,i)=>[i,f.source||f.name])
  return `<div class="simSource">${row(bt('sim-load',t('Importer un tableau','Import table'),'upload','light')+(table?bt('sim-manual',t('Saisie manuelle','Manual input'),'edit','small'):'')+'<input type="file" id="sim-file" hidden accept=".xlsx,.csv,.tsv">')}
   ${tab==='policy'&&!table&&!p.example?bt('sim-example',t('Essayer avec 4 dossiers','Try 4 sample cases'),'','small',`id="example14" ${value(p.v.manual)?'hidden':''}`):''}
   ${available.length?select('existing',t('Tableaux de la session','Session tables'),[['',t('Choisir un tableau','Select a table')],...available]):hint('CSV · TSV · XLSX')}
   ${table?(p.tables.length>1?select('which',t('Feuille','Sheet'),p.tables.map((f,i)=>[i,f.name])):'')+hint(esc(table.source||table.name)+' · '+table.rows.length+t(' lignes. Vérifiez les colonnes.',' rows. Check the columns.'))+mapFields(table):''}</div>`
 }
 const split=(a,b)=>`<div class="simSplit"><div class="simPart">${a}</div><div class="simPart">${b}</div></div>`
 function policyControls(table){
  const p=panel(),unit=p.v.unit||'h'
  const units=`<fieldset class="simUnits14"><legend>${t('Unité des durées observées','Observed duration unit')}</legend>
   <div>${[['h',t('Heures','Hours')],['min',t('Minutes','Minutes')]].map(([key,label])=>`<label><input type="radio" name="unit" value="${key}" ${unit===key?'checked':''}><span>${label}</span></label>`).join('')}</div></fieldset>`
  const proposed=`<div class="simProposal14">
   <label for="proposed14">${t('Délai proposé (h)','Proposed limit (h)')}</label>
   <textarea name="after" id="proposed14" rows="2" maxlength="4096" aria-describedby="ruleTip14 ruleRead14" placeholder="${t('Ex. 24 ou « Répondre sous 24 heures »','E.g. 24 or “Reply within 24 hours”')}">${esc(p.v.after||'')}</textarea>
   <p class="simHint" id="ruleTip14">${t('Saisissez les heures ou collez une phrase de votre procédure.','Type the hours or paste a sentence from your procedure.')}</p>
   <output id="ruleRead14" for="proposed14"></output></div>`
  return split(
   source()+(table?'':area('manual',t('Identifiant et durée, une ligne par dossier','ID and duration, one case per line'),'RC-001 ; 36\nRC-002 ; 24')+hint(t('Séparez les valeurs par un point-virgule ou une tabulation, sans en-tête.','Use a semicolon or a tab between values, without a header.')))+units,
   field('before',t('Délai actuel (h)','Current limit (h)'),t('Ex. 48','E.g. 48'))+proposed+
   hint(t('Une durée égale au délai reste dans les temps. Tous les jours comptent.','Cases exactly at the limit are on time. All calendar days count.'))
  )+`<label class="simApproval"><input type="checkbox" name="approved" ${p.v.approved?'checked':''}><span>${t('Je confirme les délais et les unités.','I confirm the limits and units.')}</span></label>`
 }
 function showRule(){
  const output=$('#ruleRead14')
  if(!output)return
  const input=value(panel().v.after),hours=proposedHours(input)
  output.classList.toggle('uncertain14',hours==null&&!!input)
  output.textContent=!input?'':hours==null
    ?t('Précisez une durée unique, sans condition ni jours ouvrés.','Enter a single duration with no conditions or business days.')
    :t('Délai retenu · ','Detected limit · ')+hourLabel(hours,lang())
 }
 function limitControl(p){
  const max=p.durations.length
  return `<section class="simLimit14" aria-labelledby="limitHeading14">
    <div><h3 id="limitHeading14">${t('Quel est le délai le plus court possible ?','What is the shortest possible deadline?')}</h3>
    <p>${t('Testez une limite d’alertes sur ces dossiers. Le bilan reste inchangé.','Test an alert limit on these cases. The original report stays unchanged.')}</p></div>
    <label for="limitCount14">${t('Maximum d’alertes','Maximum alerts')}<input type="number" id="limitCount14" min="0" max="${max}" step="1" inputmode="numeric" value="${esc(p.cap)}"></label>
    <output id="limitRead14" for="limitCount14"></output>
   </section>`
 }
 function showLimit(p){
  const field=$('#limitCount14'),output=$('#limitRead14')
  if(!field||!output)return
  p.cap=field.value
  const limit=alertLimit(p.durations,field.valueAsNumber)
  if(!limit)output.textContent=t('Indiquez un entier de 0 à ','Enter an integer from 0 to ')+p.durations.length+'.'
  else if(!limit.possible)output.textContent=t('Il faudrait un délai supérieur à 87 600 h. Vérifiez les durées.','This would require a deadline above 87,600 h. Check the durations.')
  else if(!limit.hours)output.textContent=t('Tout délai positif convient.','Any positive deadline works.')
  else{
   const hours=hourLabel(limit.hours,lang()),count=limit.alerts.toLocaleString(lang())
   output.innerHTML=`<b>${esc(hours)}</b>${t(' au minimum',' minimum')} · ${count} ${t(limit.alerts>1?'alertes':'alerte',limit.alerts===1?'alert':'alerts')}`
  }
  field.oninput=()=>showLimit(p)
 }
 function controls(){
  const p=panel(),table=p.tables[p.which]
  if(tab==='capacity')return split(
   grid(field('q',t('Dossiers en attente','Backlog'))+field('r',t('Arrivées par jour','Daily arrivals')))+hint(t('Comptez une journée d’arrivées par jour travaillé. Entrez 0 pour traiter uniquement les dossiers en attente.','Allow one day of arrivals per workday. Enter 0 to clear only the initial backlog.')),
   grid(field('people',t('Personnes','People'))+field('days',t('Jours travaillés','Workdays')))+field('per',t('Capacité par personne et par jour (facultatif)','Daily capacity per person (optional)'))+
   hint(t('Indiquez un nombre de dossiers pour estimer ce qu’il resterait à traiter.','Enter a case count to estimate the remaining backlog.'))
  )
  if(tab==='target')return split(
   source()+(table?'':grid(field('total',t('Population totale','Total population'))+field('yes',t('Cas favorables','Confirmed positive')))+field('unknown',t('Résultats inconnus','Unknown results'))),
   (table?grid(field('positive',t('Statut favorable','Positive status'),t('Actif','Active'),false)+field('negative',t('Statut défavorable','Negative status'),t('Bloqué','Blocked'),false)):'')+
   field('goal',t('Objectif minimum (%)','Minimum target (%)'))+
   hint(table?t('Utilisez un identifiant unique par ligne. Les autres statuts et les cellules vides comptent comme inconnus. Le tableau doit couvrir toute la population.','Use one unique ID per row. All other statuses and blanks count as unknown. The table must cover the whole population.'):t('Incluez les résultats inconnus dans la population totale. Trace calcule le taux minimum et le taux maximum possibles.','Include unknown results in the total. Trace calculates the lowest and highest possible rates.'))
  )
  if(tab==='mix')return source()+hint(t('1 et 2 désignent les deux périodes. Utilisez les mêmes groupes, sans chevauchement, et saisissez des effectifs.','1 and 2 mark the two periods. Use the same non-overlapping groups and enter counts.'))+(table?'':Array.from({length:p.n||2},(_,i)=>`<div class="simGroup">${mixLabels().map((label,j)=>field('g'+i+'-'+j,label,j?'':String.fromCharCode(65+i),j!==0)).join('')}</div>`).join('')+row((p.n>=20?'':bt('sim-add',t('Ajouter un groupe','Add group'),'add','small'))+(p.n>2?bt('sim-remove',t('Retirer le dernier','Remove last'),'close','small'):'')))
  return policyControls(table)
 }
 function choose(p,tables,index=0){
  p.tables=tables;p.which=index;p.v.which=index
  const table=tables[index],map=guess(table.headers)
  const choices=tab==='mix'?[0,1,2,3,4]:[map.id,map[tab==='target'?'status':'duration']]
  choices.forEach((v,i)=>p.v['col'+i]=v==null||v>=table.headers.length?'':String(v))
  p.report=null;p.v.approved=false
  render()
 }
 function fail(msg){const el=$('#simIssue');if(el){el.textContent=msg;el.focus()}else note(msg)}
 function build(scroll=true){
  const p=panel(),v=p.v,table=p.tables[p.which],num=k=>decimal(v[k]),l=lang()
  let raw=[],report,b,chart
  if(table){
   const cols=Array.from({length:tab==='mix'?5:2},(_,i)=>v['col'+i])
   if(cols.includes('')||new Set(cols).size!==cols.length)return fail(t('Associez une colonne distincte à chaque champ.','Assign a different column to each field.'))
   raw=table.rows.map((r,j)=>[...cols.map(c=>value(r[c])),r.sourceRow||j+2])
  }
  if(tab==='policy'){
   if(!table&&!value(v.manual))return fail(t('Collez les identifiants et les durées ou importez un tableau.','Paste IDs and durations or import a table.'))
   if(!(num('before')>0&&num('before')<=87600))return fail(t('Précisez le délai actuel en heures, au-dessus de 0 et jusqu’à 87 600.','Enter the current limit in hours, above 0 and up to 87,600.'))
   if(!proposedHours(v.after))return fail(t('Indiquez le nouveau délai en heures ou collez une règle avec une durée unique.','Enter hours or paste a rule with one clear duration.'))
   if(!v.approved)return fail(t('Vérifiez puis validez les seuils et les unités.','Check and approve the limits and units.'))
   if(!table){
    raw=value(v.manual).split(/\r?\n/).map((s,i)=>[s.split(/[;\t]/),i+1]).filter(([a])=>a.length>1||value(a[0]))
    if(raw.some(([a])=>a.length!==2))return fail(t('Utilisez deux colonnes sans en-tête.','Use two columns without a header.'))
    raw=raw.map(([a,line])=>[...a,line])
   }
   const before=num('before'),after=proposedHours(v.after),unit=v.unit||'h'
   const c=comparePolicy(raw,before,after,unit,l)
   if(!c||!c.eligible)return fail(t('Vérifiez les deux seuils (0 à 87 600 h), les identifiants uniques et les durées numériques.','Check both limits (above 0 up to 87,600 h), unique IDs and numeric durations.'))
   chart=policyFigure(c,before,after,l)
   p.durations=c.durations;p.cap=c.before
   const oldLimit=hourLabel(before,l),newLimit=hourLabel(after,l)
   const facts=[t(`Sur ${c.eligible} ${c.eligible===1?'dossier évalué':'dossiers évalués'}, ${c.before} ${c.before>1?'alertes':'alerte'} à ${oldLimit}, contre ${c.after} à ${newLimit}.`,`Across ${c.eligible} eligible ${c.eligible===1?'case':'cases'}, moving from ${oldLimit} to ${newLimit} changes the alert count from ${c.before} to ${c.after}.`),
    c.excluded?t(`${c.excluded} ${c.excluded===1?'ligne exclue':'lignes exclues'} pour durée invalide, identifiant manquant ou en double.`,`${c.excluded} ${c.excluded===1?'row':'rows'} excluded for invalid duration, missing or duplicate ID.`):t('Toutes les lignes ont été évaluées.','All rows were evaluated.')]
   const impact=!c.changed?t('Aucun changement de statut','No changes in status'):c.after>c.before
     ?t(c.changed===1?'1 nouvelle alerte':c.changed+' nouvelles alertes',c.changed===1?'1 new alert':c.changed+' new alerts')
     :t(c.changed===1?'1 alerte levée':c.changed+' alertes levées',c.changed===1?'1 alert cleared':c.changed+' alerts cleared')
   b={title:t('Impact du délai','Deadline impact'),summary:impact,facts,actions:[t('Contrôlez les changements et les exclusions avant d’appliquer la nouvelle règle.','Review changes and exclusions before applying the new rule.')]}
   report=make(l,'simulation',b.title)
   report.kpis=[{label:t('Avant','Before'),value:c.before},{label:t('Après','After'),value:c.after},{label:t('Changements','Changes'),value:c.changed},{label:t('Exclusions','Excluded'),value:c.excluded}]
   report.table={name:t('Dossiers','Cases'),headers:['ID',t('Durée','Duration')+' ('+unit+')',oldLimit,newLimit,t('Impact','Impact'),t('Ligne','Row')],rows:c.rows}
  }else if(tab==='target'){
   let total=num('total'),yes=num('yes'),unknown=num('unknown')
   if(table){
    const norm=s=>value(s).toLowerCase(),a=norm(v.positive),z=norm(v.negative)
    if(!a||!z||a===z||raw.some(([id])=>!id)||new Set(raw.map(([id])=>id)).size!==raw.length)return fail(t('Deux statuts différents et un identifiant unique non vide par dossier sont requis.','Enter two different statuses and a unique non-empty ID per case.'))
    total=raw.length;yes=raw.filter(([,s])=>norm(s)===a).length;unknown=total-yes-raw.filter(([,s])=>norm(s)===z).length
   }
   b=bounds(total,yes,unknown,num('goal'),l)
   if(!b)return fail(t('Vérifiez les effectifs entiers et la cible de 0 à 100 % (4 décimales au plus). Le nombre de cas favorables et inconnus ne peut excéder le total.','Check integer counts and a target of 0–100% (up to 4 decimal places). Positive plus unknown cases cannot exceed the total.'))
   chart=targetFigure(total,yes,unknown,num('goal'),l)
   if(table)b.facts.push(t('Statuts favorable et défavorable','Positive and negative statuses')+' · '+v.positive+' / '+v.negative)
  }else if(tab==='mix'){
   const groups=table?raw.map(([k,...arr])=>[k,...arr.slice(0,4).map(decimal)]):Array.from({length:p.n||2},(_,i)=>[value(v['g'+i+'-0'])||String.fromCharCode(65+i),...[1,2,3,4].map(j=>num('g'+i+'-'+j))])
   b=mix(groups,l)
   if(!b)return fail(t('Utilisez 2 à 100 groupes distincts, des effectifs entiers et des totaux positifs au moins égaux aux succès.','Use 2 to 100 unique groups, integer counts and positive totals at least as large as successes.'))
   chart=mixFigure(groups,l)
   report=make(l,'simulation',b.title);report.table={name:t('Groupes','Groups'),headers:mixLabels(),rows:groups}
  }else{
   const backlog=num('q'),arrivals=num('r'),people=num('people'),days=num('days'),per=value(v.per)?num('per'):null
   b=staffing(backlog,arrivals,people,days,per,l)
   if(!b)return fail(t('Indiquez les effectifs et les jours en nombres entiers positifs. Les arrivées peuvent être nulles.','Enter positive whole counts and workdays. Arrivals may be zero.'))
   chart=workloadFigure(backlog,arrivals,people,days,per,l)
   const scenario=per==null?null:{kind:'workload',backlog,arrivals,processed:people*per,days}
   p.scenario=scenario&&fromScenario(scenario,scenario.processed)?scenario:null
  }
  report??=make(l,'simulation',b.title)
  report.subtitle=!table&&p.example?t('Simulation sur données fictives','Simulation using sample data'):table?t('Simulation locale sur ','Local simulation on ')+(table.source||table.name):t('Simulation sur valeurs saisies','Simulation using entered values')
  report.sections=[{heading:t('Résultat','Result'),body:b.summary},{heading:t('Détail du calcul','Calculation details'),body:b.facts.join('\n')}]
  report.actions=b.actions.map(s=>action(s,l))
  p.report=report;p.chart=chart;p.offset=0;update(scroll)
 }
 function update(scroll=false){
  const p=panel(),r=p.report,el=$('#simResult')
  if(!el)return
  if(!r||r.lang!==lang()){el.innerHTML='';return}
  const table=r.table,start=p.offset,end=Math.min(start+20,table?.rows.length||0)
  const facts=r.sections[1].body.split('\n')
  const detail=s=>'<p>'+esc(s)+'</p>'
  const warning=tab==='mix'&&/^(Paradoxe de Simpson|Simpson’s paradox)\./.test(facts[0])?detail(facts.shift()):''
  // Per-group counts in a mix are shown in the table immediately below.
  const summaryFacts=tab==='mix'&&facts.length>5?facts.slice(-1):facts
  const tracking=tab==='capacity'&&ctx.track
  const track=tracking&&p.scenario?bt('sim-track',t('Suivre cette charge','Track this workload'),'chart','primary'):''
  el.innerHTML=`<div class="simPanel">${p.chart}<div class="simSummary"><span>${t('Résultat','Result')}</span><h2>${esc(r.sections[0].body)}</h2>
  ${warning}${summaryFacts.map(detail).join('')}<p class="simTakeaway">${ic('lamp')}${esc(r.actions[0].task)}</p></div></div>
  ${tab==='policy'?limitControl(p):''}
  ${tracking&&!value(p.v.per)?hint(t('Pour suivre la charge jour après jour, indiquez la capacité par personne et par jour, puis relancez la simulation.','To track this workload day by day, enter the daily capacity per person and run the simulation again.')):''}
  ${row(track+bt('sim-export',t('Exporter','Export'),'download',track?'light':'primary')+(ctx.document?bt('sim-document',t('Créer un document','Create document'),'notes','light'):'')+bt('sim-discuss',t('Préparer une question','Prepare a question'),'ai','small'))}
  ${table?`<div class="simOverflow" tabindex="0" role="region" aria-label="${esc(table.name)}"><table><thead><tr>${table.headers.map(h=>'<th>'+esc(h)+'</th>').join('')}</tr></thead><tbody>${table.rows.slice(start,end).map(cells=>'<tr>'+cells.map((c,i)=>'<td data-label="'+esc(table.headers[i])+'">'+esc(String(c))+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
  ${row((start?bt('sim-prev',t('Précédent','Previous'),'','light'):'')+(start+1)+'–'+end+' / '+table.rows.length+(end<table.rows.length?bt('sim-next',t('Suivant','Next'),'','light'):''))}`:''}`
  if(tab==='policy')showLimit(p)
  if(scroll){el.focus({preventScroll:true});el.scrollIntoView({block:'start'})}
 }
 function render(){
  const p=panel()
  const tiles=Object.entries(labels()).map(([k,label])=>bt('sim-tab:'+k,'<span class="simArt14" aria-hidden="true">'+toolArt('sim-tab:'+k)+'</span><span class="simLabel14">'+label+'</span>'+ic('check'),'','simCard sc-'+k,`aria-controls="simForm" aria-pressed="${tab===k}"`)).join('')
  $('#main').innerHTML=`<div class="wrap simView sim14" data-simulation="${tab}">
  <h1>${t('Simulations','Simulations')}</h1>
  <p class="intro">${t('Mesurez l’effet d’une décision avant de l’appliquer.','See how a decision would affect your work before you act.')}</p>
  <div class="simNav" role="group" aria-label="${t('Type de simulation','Simulation type')}">${tiles}</div>
  <form id="simForm" aria-labelledby="simQuestion">
  <div class="simHead"><h2 id="simQuestion">${help()[tab]}</h2><span class="simOver">${ic('lock')}${t('Calcul sur cet appareil','On-device calculation')}</span></div>
  ${tab==='policy'&&p.example&&!p.tables.length?`<span class="sample14">${t('Exemple · Données fictives','Example · Sample data')}</span>`:''}
  ${controls()}<div id="simIssue" class="issue" role="alert" tabindex="-1"></div>
  ${row('<button type="submit" class="primary">'+ic('chart')+t('Simuler','Run simulation')+'</button>'+bt('sim-clear',t('Réinitialiser','Reset'),'reset','small'))}</form>
  <section id="simResult" tabindex="-1" aria-live="polite"></section></div>`
  const form=$('#simForm')
  if(tab==='policy')showRule()
  form.onsubmit=e=>{e.preventDefault();build()}
  form.oninput=e=>{
   const f=e.target
   if(!f.name)return
   p.v[f.name]=f.type==='checkbox'?f.checked:f.value
   p.report=null;$('#simIssue').textContent='';update()
   if(tab==='policy'&&f.name!=='approved'){
    form.elements.approved.checked=p.v.approved=false
    if(f.name==='after')showRule()
    if(f.name==='manual'){
     if(p.example){p.example=false;$('.sim14 .sample14')?.remove()}
     if($('#example14'))$('#example14').hidden=!!value(f.value)
    }
   }
  }
  form.onchange=async e=>{
   const f=e.target
   if(f.id==='sim-file'&&f.files[0]){
    const ticket=++generation
    try{
     const tables=await parseFile(f.files[0],lang())
     if(ticket===generation&&form.isConnected){p.v.existing='';choose(p,tables)}
    }catch(error){if(ticket===generation&&form.isConnected)fail(error.message)}
   }
   if(f.name==='which')choose(p,p.tables,+f.value)
   if(f.name==='existing'){
    if(f.value!=='')choose(p,[files()[+f.value]])
    else{p.tables=[];p.v.approved=false;p.report=null;render()}
   }
  }
  if(p.report&&p.report.lang!==lang())build(false)
  else update()
 }
 function dispatch(a,x){
  if(!a.startsWith('sim-'))return false
  if(a==='sim-tab'&&Object.hasOwn(labels(),x)){
   const here=!!$('#simForm')
   tab=x;show('simulation',!here)
   if(here)$('#simForm').parentNode.querySelector('.simCard[aria-pressed=true]').focus({preventScroll:true})
   return true
  }
  if(!$('#simForm'))return false
  const p=panel(),r=p.report
  switch(a){
   case 'sim-load':$('#sim-file').click();break
   case 'sim-clear':delete panels[tab];render();$('#simQuestion').scrollIntoView({block:'nearest'});break
   case 'sim-manual':p.tables=[];p.v.existing='';p.v.approved=false;p.report=null;render();break
   case 'sim-add':case 'sim-remove':{
    p.n=Math.max(2,Math.min(20,(p.n||2)+(a==='sim-add'?1:-1)))
    p.report=null;render()
    $('#simForm').elements['g'+(p.n-1)+'-0'].focus()
    break
   }
   case 'sim-example':{
    if(tab!=='policy'||p.tables.length||value(p.v.manual))break
    p.example=true
    const manual=[18,24,36,52].map((h,i)=>'RC-00'+(i+1)+' ; '+h*(p.v.unit==='min'?60:1)).join('\n')
    p.v={...p.v,manual,approved:false}
    p.v.before=value(p.v.before)||'48'
    p.v.after=value(p.v.after)||t('Répondre sous 24 heures.','Reply within 24 hours.')
    p.report=null;render()
    $('#simForm').elements.manual.focus({preventScroll:true})
    $('#simForm').elements.manual.scrollIntoView({block:'nearest'})
    break
   }
   case 'sim-prev':case 'sim-next':if(r?.table){p.offset=Math.max(0,Math.min(Math.floor((r.table.rows.length-1)/20)*20,p.offset+(a==='sim-next'?20:-20)));update(true)}break
   case 'sim-track':if(tab==='capacity'&&r&&p.scenario)ctx.track?.(p.scenario,p.scenario.processed);break
   case 'sim-export':if(r)output(r);break
   case 'sim-document':if(r)ctx.document(r);break
   case 'sim-discuss':if(r)attach([],r.sections.map(s=>s.body).join('\n'),t('Quelles décisions peut-on prendre et que faut-il encore vérifier ?','What can we decide and what still needs checking?'),r.title);break
   default:return false
  }
  return true
 }
 return {render,dispatch,reset,has}
}
