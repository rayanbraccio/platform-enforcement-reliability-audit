// Fixed-deadline workload, not time-to-clear with a known throughput.
// Resolve only explicit counts. A weekday alone never determines workdays.
const staff = /\b(\d+) (?:personnes?|agents?|collaborateurs?|conseillers?|operateurs?|employes?|analystes?|people|staff|employees?|operators?|analysts?|team members?)\b|\b(?:team of|nous sommes|we are) (\d+)\b/
const units = '(?:dossiers?|tickets?|demandes?|requetes?|cases?|requests?|applications?)'
const daily = '(?:par jour|chaque jour|quotidien(?:ne)?s?|a day|per day|each day|daily|/ *day|/ *jour)'
const flow = new RegExp('(?:\\b(\\d+) (?:nouvelles? |nouveaux? |nouveau |new |incoming )'+units+' *'+daily+'|\\b(?:recevons|recoit|recois|receive[s]?|gets?) (?:en )?(\\d+) (?:'+units+' )?'+daily+')\\b')
const initial = new RegExp('\\b(\\d+) '+units+'\\b(?! *(?:'+daily+'|par semaine|per week|/|chacun|each))')
const period = /\b(\d+) (?:jours?(?: ouvres?| ouvrables?| de travail)?|(?:working |work |business )?days?|workdays?)\b/
function value(s,re){
  const found=[...s.matchAll(new RegExp(re,'g'))]
  return found.length===1 ? Number(found[0][1]||found[0][2]) : null
}
export function capacity(text,lang='fr'){
  const s=String(text??'').slice(0,24000).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ')
  if(/\d[.,]\d|[-−]\d|\d \d|\d+ *(?:a|to|ou|or|[-–]) *\d/.test(s))return null
  const p=value(s,staff),d=value(s,period),r=value(s,flow),q=value(s.replace(flow,' '),initial)
  if(!p||!q||!Number.isSafeInteger(q*p)||!Number.isSafeInteger(r)||r<0||d===0)return null
  if(s.match(new RegExp(period,'g'))?.length>1)return null
  if(!d&&!/\b(avant|vendredi|echeance|delai|rythme|repartir|organiser|by|deadline|until|plan|pace|target)\b/.test(s))return null
  if(new RegExp('\\d+ (?:\\w+ ){0,3}'+daily+' (?:par personne|per person|chacun|each agent)\\b').test(s))return null
  if(/\b(traite|traitons|cloture|resout|handles?|process(?:es)?|closes?|resolves?) (?:chacun )?\d+ (?:\w+ )?(?:par jour|per day|daily|a day)|\b\d+ (?:\w+ ){0,3}(?:par personne|per person|chacun|each agent) (?:et )?(?:par jour|per day)|\d+ (?:heures?|hours?|absents?)\b/.test(s))return null
  const plus=/\b(?:y compris|en incluant|inclure|including|include|incluses?|inclus) (?:les |all )?(?:nouvell|nouve|entrees|arriv|new|incoming|arrivals)|\b(?:nouveaux dossiers|nouvelles demandes|nouveaux tickets|nouveaux|entrees|arrivees|new requests|new cases|new tickets|arrivals) (?:inclus\w*|included)\b/.test(s)
  const minus=/\b(?:hors|sans|exclure|excluding|exclude|without) (?:les |all )?(?:nouvell|nouve|entrees|arriv|new|incoming|arrivals)|\b(?:stock initial uniquement|uniquement le stock initial|nouveaux dossiers exclus|nouvelles demandes exclues|backlog only|existing cases only|initial backlog only|deja inclus\w*|already included)\b/.test(s)
  const fr=lang.startsWith('fr'),t=(a,b)=>fr?a:b
  const n=x=>x.toLocaleString(fr?'fr-FR':'en-US',{maximumFractionDigits:2})
  const questions=[],facts=[],actions=[]
  if(!d)questions.push(t('Combien de jours de travail restent réellement avant l’échéance ?','How many working days are actually left before the deadline?'))
  if(r>0&&(plus===minus||/\b(?:faut.il|dois.je|should(?: we| i)?|shall(?: we| i)?|do we) (?:aussi )?(?:inclure|include|exclude|exclure)\b|\b(?:ne pas|pas|not) (?:inclure|include|exclure|exclude|inclus|included)\b/.test(s))){
    questions.push(t('Les nouvelles demandes sont-elles à traiter en plus du volume annoncé ?','Do new requests need to be handled in addition to the stated workload?'))
  }
  let summary
  if(questions.length){
    summary=t('Le rythme nécessaire dépend du calendrier et du périmètre à couvrir.','The required pace depends on the work schedule and scope.')
    facts.push(t(`${n(p)} personnes, ${n(q)} dossiers annoncés et ${n(r)} arrivées par jour.`,`${n(p)} people, ${n(q)} stated cases and ${n(r)} arrivals per day.`))
    actions.push(t('Vérifiez aussi la capacité quotidienne de chaque personne pour juger si le délai est réaliste.','Check individual daily capacity to assess whether the deadline is realistic.'))
  }else{
    const total=q+(plus?d*r:0)
    if(!Number.isSafeInteger(total)||!Number.isSafeInteger(p*d))return null
    const each=total/(p*d),rate=total/d
    summary=t(`${n(total)} dossiers à traiter en ${n(d)} jour${d>1?'s':''}, soit en moyenne ${n(rate)} par jour et ${n(each)} par personne et par jour.`,`${n(total)} cases over ${n(d)} day${d>1?'s':''}, averaging ${n(rate)} per day and ${n(each)} per person per day.`)
    facts.push(plus?`${n(q)} + ${n(r)} × ${n(d)} = ${n(total)}.`:t('Aucune arrivée ajoutée au volume annoncé.','No arrivals added to the stated volume.'))
    facts.push(t(`Ce calcul suppose que les ${n(p)} personnes sont disponibles chaque jour${plus?', avec un jour d’arrivées par jour travaillé':''}.`,`Assumes ${n(p)} people available each day${plus?', with one day of arrivals per workday':''}.`))
    actions.push(t('Comparez ce rythme à la capacité réelle de l’équipe, en tenant compte des absences et de la complexité.','Compare this pace to actual team capacity, adjusting for absences and complexity.'))
  }
  return {title:t('Rythme nécessaire','Required pace'),summary,facts,actions,questions,draft:[summary,...facts,...questions,...actions].join('\n')}
}
