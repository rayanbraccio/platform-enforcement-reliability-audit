import {numeric,normalize} from './data.mjs'
export const url=lang=>'https://trace.nurturingravioli64.chatgpt.site/?lang='+(lang==='fr'?'fr':'en')
const tr=lang=>(a,b)=>lang==='fr'?a:b
const clean=s=>String(s??'').trim()
const plain=s=>clean(s).replace(/^#{1,6}\s+/gm,'').replaceAll('**','').replace(/^\s*[-*] /gm,'• ')
export const make=(lang,kind,title,subtitle='')=>({lang,kind,title,subtitle,created:new Date().toISOString(),kpis:[],bars:[],chartTitle:'',sections:[],table:null,actions:[],sources:[]})
export const action=(task,lang)=>({task,owner:'',due:'',status:tr(lang)('À faire','To do')})
export function chatReport(turns,lang){
 const t=tr(lang)
 const report=make(lang,'chat',t('Compte rendu','Analysis report'),t('Questions et réponses · pièces jointes exclues','Questions and answers · attachments excluded'))
 for(const x of turns){
  const at=new Date(x.at).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short'})
  const via=x.online?(x.visualReview?t('Gemma 4 · transcription relue puis GPT-OSS 120B','Gemma 4 · reviewed transcript then GPT-OSS 120B'):x.dual?'Gemma 4 + GPT-OSS 120B':x.deep?'GPT-OSS 120B':'Gemma 4'):t('Analyse locale','On-device analysis')
  report.sections.push({heading:at+' · '+via,body:[x.q||t('Analyse de pièce jointe','Attachment analysis'),plain(x.proof),plain(x.answer),x.truncated?t('Réponse écourtée','Truncated answer'):''].filter(Boolean).join('\n\n')})
 }
 const last=plain(turns.at(-1)?.answer)
 const steps=last.split(/(?:Prochaines? étapes?|Next steps?|Plan d.actions?|Actions?(?: recommandées| recommandée| items)?|Action plan)\s*[:\n]/i)[1]?.split('\n\n')[0]
 const lines=(steps||'').split('\n').filter(s=>s.trim())
 report.actions=lines.map(s=>s.replace(/^(?:•|\d+[.)])\s*/,'').trim()).filter(s=>s.length>4&&!s.endsWith('?')).slice(0,6).map(s=>action(s,lang))
 return report
}
export function templateRequest(text,lang){
 const q=normalize(text)
 if(!/\b(excel|xlsx|classeur|workbook|spreadsheet)\b/.test(q)||!/\b(cree|creer|genere|generer|faire|fais|prepare|preparer|veux|voudrais|besoin|modele|create|build|make|need|generate|template|give|produce)\b/.test(q))return null
 if(/\b(comprendre|comment|pourquoi|why|explain|how to|apprendre|analyser|analyse|analyze)\b/.test(q)&&!/\b(cree|genere|fais|build|create|generate)\b/.test(q))return null
 const headers=text.match(/(?:colonnes?|columns?)\s*[:=]?\s*([^\n]+)/i)?.[1]?.replace(/\s+(?:and|et|avec|with)\s+\d+\s+(?:lignes?|rows?)\.?$/i,'').replace(/\.$/,'').split(/\s*[,;|]\s*/).filter(Boolean)
 const template=headers?.length>1?'custom':/budget|depense|expense/.test(q)?'budget':/recrut|hiring|recruit|candidat/.test(q)?'recruitment':/kpi|performance|indicateur/.test(q)?'kpi':/planning|horaire|calendrier|schedule|shift/.test(q)?'schedule':/action|tache|task/.test(q)?'actions':'custom'
 return {template,headers:headers?.length>1?headers:undefined,count:+(q.match(/\b(\d+)\s+(?:lignes?|rows?)\b/)?.[1]||30)}
}
export function defaultStatus(value){
 const s=normalize(value)
 return /^(clos|close|closed|done|resolved|paid|solved|complete[d]?|terminee?|cloturee?|fermee?|resolu[e]?|paye[e]?|livre[e]?)$/.test(s)?'closed':/^(active|en cours|ouvert[e]?|pending|nouveau|nouvelle|en attente|en retard|reouvert[e]?|rouvert[e]?|open|reopened|new|in progress|on hold|late|overdue|to do|a faire|bloque[e]?|blocked)$/.test(s)?'open':'unknown'
}
function indexSide(sheet,map,side){
 const items=new Map()
 sheet.rows.forEach((row,i)=>{
  const id=clean(row[map.id]), key=id||Symbol()
  if(!items.has(key))items.set(key,{id,refs:[],values:new Set()})
  const entry=items.get(key)
  entry.refs.push(row.sourceRow??i+2)
  entry.values.add(clean(row[map.status]))
  entry.amount=numeric(row[map.amount])
 })
 return items
}
export function comparison(sides,maps,statuses,lang){
 const t=tr(lang)
 const [before,after]=sides.map((s,i)=>indexSide(s,maps[i],i))
 const measured=maps.every(m=>m.amount>=0)
 const labels={reopened:t('Rouverts','Reopened'),open:t('Toujours ouverts','Still open'),added:t('Nouveaux ouverts','New open'),resolved:t('Résolus','Resolved'),absent:t('Absents','Missing'),uncertain:t('À vérifier','Check data'),closed:t('Déjà clos','Still closed'),addedClosed:t('Nouveaux clos','New closed')}
 const options=Object.keys(labels),counts=Object.fromEntries(options.map(k=>[k,0]))
 const state=x=>x?.id&&x.refs.length===1?(statuses.get([...x.values][0])||'unknown'):'unknown'
 const out=[]
 for(const key of new Set([...before.keys(),...after.keys()])){
  const a=before.get(key),b=after.get(key),old=state(a),now=state(b)
  const id=(a||b).id, duplicate=a?.refs.length>1||b?.refs.length>1
  let kind,reason=''
  if(!id||duplicate){kind='uncertain';reason=!id?t('Identifiant manquant','Missing ID'):t('Identifiant en double','Duplicate ID')}
  else if(!b){kind='absent';reason=t('Vérifier le périmètre du fichier','Check file scope')}
  else if(now==='unknown'||a&&old==='unknown'){kind='uncertain';reason=t('Statut à préciser','Unclassified status')}
  else if(!a)kind=now==='closed'?'addedClosed':'added'
  else if(old==='closed')kind=now==='open'?'reopened':'closed'
  else kind=now==='closed'?'resolved':'open'
  counts[kind]++
  const states=x=>x?[...x.values].join(' / '):''
  const row=[id,labels[kind],states(a),states(b),a?.refs.join(', ')||'',b?.refs.join(', ')||'',reason]
  if(measured){
   const v=a?.refs.length===1?a.amount:null,w=b?.refs.length===1?b.amount:null
   row.push(v,w,v==null||w==null?null:+(w-v).toPrecision(14))
  }
  out.push({kind,row})
 }
 out.sort((a,b)=>options.indexOf(a.kind)-options.indexOf(b.kind))
 const report=make(lang,'compare',t('Suivi des dossiers','Case follow-up'),t('Évolution entre deux relevés','Changes across two snapshots'))
 report.kpis=['reopened','open','resolved','absent'].map(k=>({label:labels[k],value:counts[k]}))
 report.chartTitle=t('Évolution par identifiant','Changes by ID')
 report.bars=options.filter(k=>counts[k]).map(k=>({label:labels[k],value:counts[k]}))
 const backlog=counts.open+counts.reopened+counts.added
 const summary=t(`Dossiers ouverts confirmés sur le dernier relevé · ${backlog}. Parmi eux, on compte ${counts.reopened} réouverture${counts.reopened===1?'':'s'} et ${counts.added} nouveau${counts.added===1?' dossier':'x dossiers'}. Passages du statut ouvert au statut clos · ${counts.resolved}.`,`Confirmed open cases in the latest snapshot · ${backlog}. This includes ${counts.reopened} reopened and ${counts.added} new. Cases that went from open to closed · ${counts.resolved}.`)
 const caveat=t(`Dossiers absents du dernier relevé · ${counts.absent}. Une disparition ne prouve pas une résolution. Entrées à vérifier pour statut ou identifiant ambigu · ${counts.uncertain}.`,`Missing from the latest snapshot · ${counts.absent}. A missing case is not evidence of resolution. Check ${counts.uncertain} entries with unclear IDs or statuses.`)
 report.sections=[{heading:t('Point de situation','Team update'),body:summary},{heading:t('Points de vigilance','Data checks'),body:caveat}]
 const names=[t('Avant','Before'),t('Après','After')]
 report.sources=sides.map((s,i)=>names[i]+' · '+s.source+' · '+s.rows.length+' '+t('lignes','rows')+' · '+[maps[i].id,maps[i].status,...(measured?[maps[i].amount]:[])].map(j=>s.headers[j]).join(' / '))
 const headers=['ID',t('Évolution','Change'),...names,...names.map(a=>t('Ligne · ','Row · ')+a),t('Contrôle','Check')]
 if(measured)headers.push(...sides.map((s,i)=>s.headers[maps[i].amount]+' · '+names[i]),t('Écart','Change in value'))
 report.table={name:t('Suivi','Changes'),headers,rows:out.map(x=>x.row)}
 const tasks={reopened:t('Reprendre les dossiers rouverts','Revisit reopened cases'),open:t('Vérifier les échéances des dossiers encore ouverts','Check due dates on persistent cases'),added:t('Attribuer les nouveaux dossiers ouverts','Assign newly opened cases'),absent:t('Retrouver les dossiers absents du dernier relevé','Locate missing cases'),uncertain:t('Lever les ambiguïtés de statut ou d’identifiant','Resolve status or ID issues')}
 report.actions=Object.entries(tasks).filter(([k])=>counts[k]).map(([k,s])=>action(s+' ('+counts[k]+')',lang))
 return report
}
export function dashboard(sheet,group,measure,mode,lang){
 const t=tr(lang),has=measure>=0,avg=has&&mode==='avg'
 const groups=new Map()
 let total=0,n=0
 for(const row of sheet.rows){
  const label=clean(row[group])||null
  if(!groups.has(label))groups.set(label,{sum:0,count:0,valid:0})
  const g=groups.get(label)
  g.count++
  const value=has?numeric(row[measure]):1
  if(value!==null){g.valid++;g.sum+=value;n++;total+=value}
 }
 const metric=!has?t('Lignes','Rows'):(avg?t('Moyenne','Mean'):t('Somme','Sum'))+' · '+sheet.headers[measure]
 const rows=Array.from(groups,([key,g])=>[key??t('(vide)','(empty)'),g.valid?+(g.sum/(avg?g.valid:1)).toPrecision(14):null,g.count,g.count-g.valid])
 rows.sort((a,b)=>b[1]==null?(a[1]==null?0:-1):a[1]==null?1:b[1]-a[1])
 const report=make(lang,'overview',t('Tableau de bord','Dashboard'),metric+' · '+sheet.headers[group])
 const value=n?total/(avg?n:1):null
 const fmt=v=>v==null?'—':v.toLocaleString(lang,{maximumFractionDigits:2})
 report.kpis=[{label:!has?metric:avg?t('Moyenne','Mean'):t('Total','Total'),value:fmt(value)},{label:t('Groupes','Groups'),value:groups.size},{label:t('Valeurs exclues','Excluded values'),value:sheet.rows.length-n}]
 report.chartTitle=report.subtitle
 report.bars=rows.filter(r=>r[1]!=null).slice(0,8).map(([label,value])=>({label,value}))
 report.table={name:t('Groupes','Groups'),headers:[sheet.headers[group],metric,t('Lignes sources','Source rows'),t('Exclues','Excluded')],rows}
 report.sections=[{heading:t('Synthèse','Summary'),body:t(`${metric} par ${sheet.headers[group]} sur ${n} lignes exploitables. Résultat global de ${fmt(value)}. Les ${sheet.rows.length-n} valeurs manquantes ou non numériques sont exclues du calcul.`,`${metric} by ${sheet.headers[group]} across ${n} usable rows. Overall result of ${fmt(value)}. The ${sheet.rows.length-n} blank or non-numeric entries are excluded.`)}]
 if(report.bars[0])report.sections.push({heading:t('Valeur la plus élevée','Highest value'),body:report.bars[0].label+' · '+fmt(report.bars[0].value)})
 report.sources=[sheet.source+' · '+sheet.rows.length+' '+t('lignes','rows')]
 return report
}
export function briefText(r){
 return [r.title,r.kpis.map(k=>k.label+' · '+k.value).join('   '),...r.sections.map(s=>s.body),...r.actions.map(a=>'• '+[a.task,a.owner,a.due,a.status].filter(Boolean).join(' · ')),tr(r.lang)('Exporté avec Trace','Exported with Trace')+' · '+url(r.lang)].filter(Boolean).join('\n\n')
}
