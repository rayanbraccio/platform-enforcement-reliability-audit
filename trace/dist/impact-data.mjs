import {impact} from './impact.mjs'
import {make,action} from './reports.mjs'
import {parseFile} from './parse.mjs'
export const cleanRow=({name='',before='',totalBefore='',after='',totalAfter='' }={})=>({name,before,totalBefore,after,totalAfter})
export const nextRows=rows=>rows.map(r=>cleanRow({name:r.name,before:r.after,totalBefore:r.totalAfter}))
export const exampleRows=t=>[
 {name:t('Dossiers simples','Simple cases'),before:38,totalBefore:40,after:135,totalAfter:150},
 {name:t('Dossiers complexes','Complex cases'),before:42,totalBefore:60,after:30,totalAfter:50}
]
const key=s=>String(s).trim().normalize('NFKC').toLowerCase().replace(/\s+/gu,' ')
export function numbers(lang){
 const nf=new Intl.NumberFormat(lang,{maximumFractionDigits:2})
 const n=v=>v==null?'—':nf.format(v)
 const fmt=v=>Math.abs(v)>0&&Math.abs(v)<.01?'‹ '+n(.01):n(Math.abs(v))
 const pct=v=>v==null?'—':(v>0&&v<.01?'< '+n(.01):v>99.99&&v<100?'> '+n(99.99):n(v))+(lang==='fr'?' %':'%')
 const delta=v=>v==null?'—':(v<0?'−':v>0?'+':'')+fmt(v)+(lang==='fr'?' pt':' pp')
 return {n,pct,delta}
}
function reportHeaders(lang,higher){
 const fr=lang==='fr'
 const term=fr?(higher?'Réussites':'Erreurs'):(higher?'Successes':'Errors')
 return fr?['Groupe',term+' avant','Total avant',term+' après','Total après','Taux avant (%)','Taux après (%)','Contribution (pt)']
  :['Group',term+' before','Total before',term+' after','Total after','Before rate (%)','After rate (%)','Contribution (pp)']
}
export async function readCounts(file,lang,baseline=[]){
 const delimited=/\.(?:csv|tsv)$/i.test(file?.name)
 // Keep the first CSV record intact. parseFile normally treats that record
 // as titles and renames duplicates, which can silently lose a group.
 if(delimited&&file.size<=12*1024*1024){
  const bytes=new Uint8Array(await file.arrayBuffer())
  let raw
  if(bytes[0]===255&&bytes[1]===254)raw=new TextDecoder('utf-16le').decode(bytes)
  else if(bytes[0]===254&&bytes[1]===255)raw=new TextDecoder('utf-16be').decode(bytes)
  else try{raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
   catch{raw=new TextDecoder('windows-1252').decode(bytes)}
  raw=raw.replace(/^(?:[ \t]*\r?\n)+/,'')
  const directive=/^sep=([;,\t|])\r?\n/i.exec(raw)
  if(directive)raw=raw.slice(directive[0].length)
  let sep=directive?.[1]||(/\.tsv$/i.test(file.name)?'\t':'')
  if(!sep){
   const counts=new Map([['\t',0],[';',0],[',',0],['|',0]])
   let quoted=false
   for(const c of raw){
    if(c==='"')quoted=!quoted
    if(quoted)continue
    if(c==='\r'||c==='\n')break
    if(counts.has(c))counts.set(c,counts.get(c)+1)
   }
   sep=[...counts].sort((a,b)=>b[1]-a[1])[0][0]
  }
  file=new File(['sep='+sep+'\ntrace\n',raw],'input.csv')
 }
 return countsFromSheets(await parseFile(file,lang),lang,baseline,delimited)
}

// The parser removes Trace branding. An exact report layout identifies the
// metric, never the truth of saved formulas, summaries or suggested actions.
export function countsFromSheets(sheets,lang,baseline=[],delimited=false){
 const t=(a,b)=>lang==='fr'?a:b
 const error=(a,b)=>{throw Error(t(a,b))}
 const follow=!!baseline.length,width=follow?3:5
 let traceHigher,source
 if(!delimited&&!follow){
  for(const sheet of sheets){
   const locale=sheet.name==='Données'?'fr':sheet.name==='Data'?'en':null
   if(!locale||sheet.headers.length!==8)continue
   const metric=[true,false].find(higher=>reportHeaders(locale,higher).every((title,i)=>title===sheet.headers[i]))
   if(metric===undefined)continue
   if(source)error('Plusieurs bilans Trace détectés. Gardez un seul bilan.','Multiple Trace reports detected. Keep only one report.')
   traceHigher=metric
   source={headers:sheet.headers.slice(0,5),rows:sheet.rows.map(row=>row.slice(0,5))}
  }
 }
 if(!source&&sheets.length!==1)error('Utilisez une seule feuille non vide.','Use a single non-empty sheet.')
 const {headers,rows:input}=source||sheets[0]
 const rows=delimited?input.slice():input
 if(headers.length!==width)error(follow?'Trois colonnes attendues pour ce relevé.':'Cinq colonnes attendues. Utilisez l’ordre indiqué.',follow?'The new period needs three columns.':'Use five columns in the order shown.')
 const badHeaders=()=>error(
  'Titres ambigus. Utilisez '+(follow?'Groupe, Cas après, Total après.':'Groupe, Cas avant, Total avant, Cas après, Total après.'),
  'Ambiguous column headers. Use '+(follow?'Group, Count after, Total after.':'Group, Count before, Total before, Count after, Total after.'))
 const first=delimited?rows[0]:headers
 const labels=first.map(s=>key(s.replace(/([a-z])([A-Z])/g,'$1 $2')).normalize('NFD')
  .replace(/\p{M}/gu,'').replace(/([a-z])(\d)/g,'$1 $2').replace(/[^a-z0-9%]+/g,' ').trim())
 const group=/^(?:group|groupe|category|categorie|segment|name|nom|nom du groupe|type|equipe|team|service|canal|channel|files?|marche|market|zone|bucket|pays|country|region|site|groupe id|id)$/
 const indices=labels.map((_,i)=>i)
 let order=indices
 // A group itself can be called "Team". Only consume a header if the
 // count fields also look like titles. A bad first data row must surface.
 if(!delimited||first.slice(1).some(x=>/\p{L}/u.test(x))){
  const names=indices.filter(i=>group.test(labels[i]))
  if(names.length!==1)badHeaders()
  const measures=indices.filter(i=>i!==names[0])
  const meta=measures.map(i=>{
   const label=labels[i]
   if(!/[a-z]/.test(label)||/^(?:na|n a|n d|nd|null|none|nan)$|%|\b(?:pct|rate|percent|taux|pourcentage)\b/.test(label))badHeaders()
   const prior=/\b(?:avant|before|prior|baseline|initial|old|precedent|previous|pre|1)\b/.test(label)
   const next=/\b(?:apres|after|post|nouveau|current|new|now|2)\b/.test(label)
   if(prior&&(next||follow))badHeaders()
   const total=/\b(?:total|totals|effectifs?|volumes?|denominator|denominateur|sample|n)\b/.test(label)
   const count=/\b(?:cas|cases?|counts?|succes|success(?:es)?|reussites?|erreurs?|errors?|numerator|numerateur|resolus?|resolved)\b/.test(label)
   return {i,phase:prior?0:next?1:null,kind:total?1:count?0:null}
  })
  // Explicit before/after labels may be reordered. Without both period
  // labels accept only the documented order and reject conflicting clues.
  if(follow||meta.every(m=>m.phase!==null)){
   const pairs=follow?[meta]:[0,1].map(p=>meta.filter(m=>m.phase===p))
   order=[names[0],...pairs.flatMap(pair=>{
    if(pair.length!==2)badHeaders()
    const [a,b]=pair
    if(a.kind===b.kind)badHeaders()
    return a.kind===1||b.kind===0?[b.i,a.i]:[a.i,b.i]
   })]
  }else{
   if(!meta.some(m=>m.kind!==null)||meta.some((m,j)=>m.kind!==null&&m.kind!==j%2||m.phase!==null&&m.phase!==Math.floor(j/2)))badHeaders()
   order=[names[0],...measures]
  }
  if(delimited)rows.shift()
 }
 if(!rows.length||rows.length>100)error('Utilisez de 1 à 100 groupes.','Use 1 to 100 groups.')
 const seen=new Set(),ref=new Map(baseline.map(r=>[key(r.name),r]))
 if(ref.size!==baseline.length)error('Doublon dans les groupes de référence.','Duplicate baseline group.')
 const result=rows.map(values=>{
   const [name,a,b,c,d]=order.map(i=>values[i])
   const id=key(name)
   if(!id||seen.has(id)||name.length>100)error('Chaque groupe doit avoir un nom unique de 1 à 100 caractères.','Use unique group names between 1 and 100 characters.')
   seen.add(id)
   if(!follow)return cleanRow({name,before:a,totalBefore:b,after:c,totalAfter:d})
   const row=ref.get(id)
   if(!row)error('Groupe absent du relevé de référence. Vérifiez le nom ou ouvrez une nouvelle comparaison.','Group missing from the baseline. Check the name or start a new comparison.')
   return cleanRow({...row,after:a,totalAfter:b})
 })
 if(follow&&ref.size!==seen.size)error('Il manque un groupe. Entrez 0 et 0 pour un groupe sans observation.','A group is missing. Use 0 and 0 if no cases were observed.')
 const checked=impact(result,lang)
 if(!checked.ok)throw Error(checked.errors[0])
 const output=checked.rows.map(cleanRow)
 if(traceHigher!==undefined)Object.defineProperty(output,'traceHigher',{value:traceHigher})
 return output
}
export async function readPaste(text,lang,baseline=[]){
 return readCounts(new File([text],'input.csv'),lang,baseline)
}

export function priorityText(r,higher,lang){
 if(!r.priority)return r.action
 const {name,recoverable:k,after,totalAfter}=r.priority
 const {n}=numbers(lang),goal=higher?after+k:after-k
 return lang==='fr'
  ?`Pour retrouver le taux initial du groupe « ${name} », visez ${higher?'au moins':'au maximum'} ${n(goal)} sur ${n(totalAfter)}, soit ${n(k)} ${higher?'de plus':'de moins'} à volume constant.`
  :`To recover the original rate for “${name}”, aim for ${higher?'at least':'at most'} ${n(goal)} out of ${n(totalAfter)}. That is ${n(k)} ${higher?'more':'fewer'} at the same volume.`
}
export function impactReport(state,r,lang){
 const t=(a,b)=>lang==='fr'?a:b,{n,pct,delta}=numbers(lang)
 const title=state.title.trim()||t('Évolution des résultats','Performance review')
 const subtitle=[state.sample?t('Exemple fictif','Example data'):'',state.higher?t('Taux de réussite','Success rate'):t('Taux d’erreur','Error rate'),r.headline].filter(Boolean).join(' · ')
 const out=make(lang,'impact',title,subtitle)
 out.kpis=[{label:t('Avant','Before'),value:pct(r.rateBefore)},{label:t('Après','After'),value:pct(r.rateAfter)}]
 if(r.comparable)out.kpis.push({label:t('À répartition initiale','At the original mix'),value:pct(r.adjusted)},{label:t('Écart ajusté','Adjusted change'),value:delta(r.performance)})
 out.sections=[{heading:t('Lecture du résultat','Findings'),body:r.summary},{heading:t('Périmètre','Scope'),body:`${n(r.before)}/${n(r.totalBefore)} · ${n(r.after)}/${n(r.totalAfter)}. ${r.caveat}`}]
 if(r.sensitivity)out.sections.push({heading:t('Sensibilité','Sensitivity'),body:r.sensitivity.text})
 if(state.ai)out.sections.push({heading:t('Piste de vérification de l’IA','AI review suggestion'),body:state.ai})
 const priority=priorityText(r,state.higher,lang)
 out.sections.push({heading:t('Priorité','Priority'),body:priority})
 out.actions=[action(state.plan.trim()||priority,lang)]
 out.table={name:t('Détail des groupes','Group details'),headers:reportHeaders(lang,state.higher),
 rows:r.rows.map(x=>[x.name,x.before,x.totalBefore,x.after,x.totalAfter,...[x.rateBefore,x.rateAfter,x.performance].map(v=>v==null?'':+v.toFixed(5))])}
 out.bars=out.kpis.slice(0,3).map((k,i)=>({label:k.label,value:+[r.rateBefore,r.rateAfter,r.adjusted][i].toFixed(2)}))
 out.chartTitle=t('Taux (%)','Rates (%)')
 return out
}
export function analysisRequest(r,higher,lang){
 const t=(a,b)=>lang==='fr'?a:b
 const dir=higher?t('Réussites','Successes'):t('Erreurs','Errors')
 // Send no labels, row strings, history, file or free text. Produce an
 // independently anonymised calculation so names never enter model context.
 const rows=r.rows.map((v,i)=>({...cleanRow(v),name:'G'+(i+1)}))
 const a=impact(rows,lang,higher)
 const question=t('Comment tester si la variation de performance s’explique par une différence de traitement des dossiers ? Proposez un contrôle précis adapté à ces résultats et une action pour la prochaine revue. 80 mots maximum. Distinguez hypothèse et constat. Aucune causalité déduite, aucun chiffre ajouté.','How can the team check if handling differences explain the performance change? Give one specific check tailored to the findings and one action for the next review. Up to 80 words. Separate hypotheses and observations. No causal inference or additional figures.')
 return {lang,deep:true,question,proof:[dir,a.summary,a.caveat,...a.evidence,priorityText(a,higher,lang)].join('\n')}
}
