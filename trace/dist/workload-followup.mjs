// Daily flow model. Never extract inputs from a generated answer or a proof.
const units = 'tickets?|dossiers?|cas|cases?|demandes?|requests?|commandes?|orders?|appels?|calls?|requetes?|applications?|clients?|customers?|leads?|livraisons?|deliveries|delivery'
const daily = '(?:par jour|chaque jour|tous les jours|quotidiennement|per day|a day|each day|every day|daily|/ *jour|/ *day)'
const queue = new RegExp(String.raw`\b(?:\d+ (?:${units}) (?:en attente|ouverts?|ouvertes?|a traiter|pending|waiting|open|in (?:the )?backlog)|\d+ (?:open|pending|outstanding) (?:${units})|(?:backlog|stock initial|file d'attente) *(?:de |of |: *)?\d+(?: (?:${units}))?)\b`,'g')
const due = /\b(?:en|dans|sous|d'ici|sur|apres|in|within|over|after|by|for|delai de|deadline of|on a|nous avons|il reste|we have|we had) (\d+) (?:jours?|days?)\b|\b(\d+) (?:jours?|days?) (?:restants?|left|to go|pour|to)\b/g
const fields = {
  processed:['traite|traitons|traiter|traiterait|traitions|traitait|resout|resolvons|cloture|cloturons|termine|terminons|handles?|process(?:es)?|closes?|resolves?|clears?|completes?', '(?:(?:est|sont) )?(?:traite|resolu|cloture|termine)e?s?|(?:(?:is|are) )?(?:processed|closed|resolved|handled|cleared|completed)'],
  arrivals:['recoit|recevons|recois|recevoir|recevait|recevions|recevrait|receives?|gets?', 'arrive(?:nt|s)?|(?:(?:est|sont) )?recue?s?|(?:(?:is|are) )?(?:received|added)|come in']
}
const normalize = text=>text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('’',"'")
  .replace(/\s+/g,' ').trim().replace(/\b[1-9]\d{0,2}(?: \d{3})+\b/g,x=>x.replaceAll(' ',''))
const one = (s,re)=>{
  const found=[...s.matchAll(re)]
  return found.length===1 ? found[0] : null
}
const subject = match=>match[0].match(new RegExp(`\\b(?:${units})\\b`))?.[0].replace(/s$/,'')
const patterns = {}
for(const [key,[active,passive]] of Object.entries(fields)){
  const fresh=key==='arrivals'?'(?:(?:nouveaux|nouveau|nouvelles?|new|incoming) )?':''
  const item=`(?: ${fresh}(?:${units}))?`
  const inflow=key==='arrivals'?`|\\d+ (?:nouveaux|nouveau|nouvelles?|new|incoming) (?:${units})`:''
  patterns[key]=new RegExp(String.raw`\b(?:(?:${active}) \d+${item}|\d+${item} (?:${passive})${inflow})\b *(${daily}\b)?(?= *[,;.!?]| *$| +(?:and|et|mais|but|en|dans|in|within|over|after|apres) )`,'g')
}

function valid(input){
  if(input?.kind!=='workload')return false
  const {backlog,arrivals,processed,days}=input
  return [backlog,arrivals,processed].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9) &&
    backlog>0 && (days===null || Number.isSafeInteger(days)&&days>0&&days<=1e6)
}

// A daily rate may be shared across two explicitly joined clauses.
// Reject mixed units, uncertain scopes, alternate scenarios and extra quantities.
const uncertainNumbers = /[%€$£]|[+\-−–] *\d|\d[.,:/]\d|\d \d|\d+ *[-–]\s*\d|\b(?:entre|environ|presque|au moins|au plus|ou|alternativement|au lieu|between|around|about|at (?:least|most)|or|instead)\b/
const scope = /\b(?:sauf|sans|hors|exclu\w*|uniquement|seulement|deja inclus\w*|pas|jamais|chacun\w*|faut.il inclure|doit.on inclure|except|without|only|exclud\w*|already included|not|never|should (?:we |i )?include)\b/
const otherUnits = /\b(?:par (?!jour\b)\w+|semaine\w*|mois|heures?|ouvres?|ouvrables?|week.end\w*|a echeance|per (?!day\b)\w+|weeks?|weekly|months?|monthly|hours?|hourly|business|working|workdays?|each (?!day\b)\w+|due today|due tomorrow)\b/
const ambiguous = s=>uncertainNumbers.test(s)||scope.test(s)||otherUnits.test(s)
const value = match=>Number(match[0].match(/\d+/)[0])
function initial(text){
  if(typeof text!=='string'||text.length>24000||!/\d/.test(text))return null
  const s=normalize(text)
  const numbers=s.match(/\d+/g)
  if(!numbers||numbers.length<3||numbers.length>4||numbers.some(x=>x.length>10)||ambiguous(s))return null
  const stock=one(s,queue), end=one(s,due)
  if(!stock||numbers.length!==(end?4:3))return null
  const done=one(s,patterns.processed), added=one(s,patterns.arrivals)
  if(!done||!added)return null
  if(new Set([stock,done,added].map(subject).filter(Boolean)).size>1)return null
  const parts=[stock,done,added,end].filter(Boolean).sort((a,b)=>a.index-b.index)
  if(parts.some((m,i)=>i>0&&parts[i-1].index+parts[i-1][0].length>m.index))return null
  if(!done[1]||!added[1]){
    const [a,b]=done.index<added.index?[done,added]:[added,done]
    if(!a[1]&&!b[1]&&!/\b(?:chaque jour|tous les jours|daily|each day|every day)[,:]? (?:on |nous |l'equipe |we |the team )?(?:en )?$/.test(s.slice(0,a.index)))return null
    const bridge=s.slice(a.index+a[0].length,b.index).trim()
    if(!/^,? *(?:et|and|mais|but)(?: (?:on|nous|en|l'equipe|we|the|team)){0,3}$/.test(bridge))return null
  }
  const scenario={kind:'workload',backlog:value(stock),arrivals:value(added),processed:value(done),days:end?value(end):null}
  return valid(scenario)?scenario:null
}

// The older time-to-clear parser has no notion of exclusions or deadlines.
// If a daily query is unclear, prevent a simplified forecast being shown as proof.
const mentionsDaily = new RegExp(String.raw`(?:${daily}|\d+ (?:jours?|days?))\b`)
export function clarifyDaily(text,lang,b){
  if(!['Charge de travail','Workload'].includes(b.title)||!mentionsDaily.test(normalize(text)))return null
  const fr=lang.startsWith('fr'), t=(a,b)=>fr?a:b
  const title=t('File d’attente','Backlog')
  const summary=t('Je ne peux pas confirmer le délai avec ces données.','I cannot confirm the timeline from these figures.')
  const action=t('Utilisez une seule unité et les totaux de l’équipe par jour.','Use one unit and daily totals for the whole team.')
  const question=t('Quel est le stock initial, combien arrivent et combien sont traités chaque jour ? Précisez le nombre de jours disponibles et si les arrivées sont incluses.','How many are pending, how many arrive and how many can be processed per day? Specify the number of days available and whether to include new arrivals.')
  return {b:{title,summary,facts:[],actions:[action],questions:[question],draft:[summary,question,action].join('\n')},proof:''}
}

const followup = /^(?:et (?:si |sur |pour )?|what (?:if |about )|and )(.+?) *[?.!]*$/
function revise(text,previous){
  if(!previous||typeof text!=='string'||text.length>240)return null
  const change=normalize(text).match(followup)?.[1]?.trim()
  if(!change||change.match(/\d+/g)?.length!==1||ambiguous(change))return null
  const base=typeof previous==='string'?initial(previous):previous
  if(!valid(base))return null
  const {backlog,arrivals,processed,days}=base
  const next={kind:'workload',backlog,arrivals,processed,days}
  if(/^(?:(?:en|dans|sous|d'ici|in|within|over|after|for|we have|we had|on a|on avait|nous avons|nous avions|il reste|il restait) )?\d+ (?:jours?|days?)$/.test(change)){
    next.days=Number(change.match(/\d+/)[0])
  }else{
    const clause=change.replace(/^(?:on|nous|l'equipe|je|we|the team) (?:en )?/,'')
    const key=Object.keys(fields).find(k=>{
      const match=one(clause,patterns[k])
      if(!match?.[1]||match[0]!==clause)return false
      // Only a prior user message can establish that a named unit matches.
      return !subject(match)||typeof previous==='string'&&subject(match)===subject(one(normalize(previous),queue))
    })
    if(!key)return null
    next[key]=Number(change.match(/\d+/)[0])
  }
  return valid(next)?next:null
}

export function workload(text,lang,previous){
  const scenario=initial(text)||revise(text,previous)
  if(!scenario)return null
  const {backlog,arrivals,processed,days}=scenario
  const fr=lang.startsWith('fr'), t=(a,b)=>fr?a:b
  const n=x=>x.toLocaleString(fr?'fr-FR':'en-US')
  const span=x=>n(x)+' '+t('jour','day')+(x===1?'':'s')
  const net=processed-arrivals
  const clears=net>0?Math.ceil(backlog/net):null
  const pace=net>0?t(`À rythme constant, le stock serait écoulé en ${span(clears)}.`,`At steady rates, the backlog would clear in ${span(clears)}.`)
    :net<0?t(`Le stock augmenterait de ${n(-net)} par jour.`,`The backlog would grow by ${n(-net)} per day.`)
    :t('Le stock resterait stable.','The backlog would stay flat.')
  const facts=[t(`${n(backlog)} en attente au départ. Chaque jour, ${n(arrivals)} arrivée${arrivals>1?'s':''} et une capacité de traitement de ${n(processed)}.`,`${n(backlog)} pending initially. Each day, ${n(arrivals)} arrive${arrivals===1?'s':''} and up to ${n(processed)} can be processed.`)]
  const questions=[],actions=[]
  let summary=pace
  if(days!==null){
    const total=backlog+days*arrivals, capacity=days*processed
    const left=Math.max(0,total-capacity), minimum=Math.ceil(total/days)
    summary=left?t(`À ce rythme, le délai de ${span(days)} serait dépassé. Il en resterait ${n(left)} en attente.`,`At this pace, ${n(left)} would still be pending after ${span(days)}.`)
      :t(`Délai tenable. La file serait vide au bout de ${span(clears)}.`,`Deadline achievable. The backlog would clear in ${span(clears)}.`)
    facts.push(t(`Sur ${span(days)}, ${n(total)} à traiter (${n(backlog)} + ${n(arrivals)} × ${n(days)}) pour une capacité de ${n(capacity)} (${n(processed)} × ${n(days)}).`,`Over ${span(days)}, ${n(total)} need processing (${n(backlog)} + ${n(arrivals)} × ${n(days)}) against capacity of ${n(capacity)} (${n(processed)} × ${n(days)}).`))
    facts.push(t(`Il faut pouvoir en traiter au moins ${n(minimum)} par jour (${n(total)} ÷ ${n(days)}, arrondi au supérieur).`,`Minimum daily capacity is ${n(minimum)} per day (${n(total)} ÷ ${n(days)}, rounded up).`))
    if(left)facts.push(pace)
    actions.push(left?t(`Prévoyez une capacité supplémentaire de ${n(minimum-processed)} par jour pour tenir le délai.`,`Add capacity for ${n(minimum-processed)} more per day to meet the deadline.`)
      :t(`Confirmez que l’équipe peut maintenir cette cadence, arrivées du dernier jour comprises.`,`Confirm the team can maintain the pace and handle arrivals on the last day.`))
  }else{
    if(net>0)facts.push(t(`Le stock diminue de ${n(net)} par jour (${n(processed)} − ${n(arrivals)}).`,`The backlog falls by ${n(net)} per day (${n(processed)} − ${n(arrivals)}).`))
    actions.push(net>0?t('Traitez en priorité les éléments proches de leur échéance.','Prioritize items nearing their deadline.'):
      t(`Pour réduire le stock, prévoyez au moins ${n(arrivals+1)} traitement${arrivals>0?'s':''} par jour.`,`Process at least ${n(arrivals+1)} per day to reduce the backlog.`))
    questions.push(t('En combien de jours souhaitez-vous tout traiter ?','How many days do you have to clear it?'))
  }
  facts.push(t('Le calcul suppose des rythmes constants et inclut les nouvelles arrivées chaque jour.','This assumes steady rates and includes new arrivals each day.'))
  const b={title:t('Charge de travail','Workload'),summary,facts,actions,questions,verified:true,draft:[summary,...facts,...actions].join('\n')}
  return {b,proof:[summary,...facts,...actions].join(' '),scenario}
}
