import {options,delayOption} from './pace-options.mjs'
// The model receives only a fixed set of verified aggregates. Never serialise
// the plan, daily rows, a user-supplied title or an earlier conversation.
export function paceRequest(r,lang='fr'){
 if(!r?.ok||!['fr','en'].includes(lang))return null
 const t=(fr,en)=>lang==='fr'?fr:en
 const active=r.remaining>0
 const fields=[
  [t('Jours observés','Days observed'),r.elapsed],
  [t('Jours restants','Days remaining'),r.remaining],
  [t('File initiale','Starting queue'),r.backlog],
  [t('File constatée','Observed queue'),r.stock],
  [t('Cadence historique par jour','Historical daily throughput'),r.processed],
  [t('Cadence prévue au départ par jour','Original daily target'),r.initialRate??r.rate],
  [t('File constatée moins file prévue à ce stade','Observed minus planned queue to date'),r.delta]
 ]
 if(active)fields.push(
  [t('Arrivées prévues par jour','Expected daily arrivals'),r.arrivals],
  [t('Cadence testée par jour','Proposed daily throughput'),r.rate],
  [t('Cadence minimale par jour','Minimum daily throughput'),r.needed],
  [t('Reste prévu à l’échéance','Projected queue at the deadline'),r.forecast]
 )
 if(active&&Number.isSafeInteger(r.ceiling))fields.push(
  [t('Maximum en attente au prochain relevé pour finir ensuite au rythme testé avec les arrivées prévues','Maximum open at next update to finish thereafter at the proposed pace with expected intake'),r.ceiling])
 const o=options(r)
 if(o){
  fields.push([t('Stock final au rythme habituel','Final queue at the usual pace'),o.usual.left])
  if(o.usual.extra!==null)fields.push([t('Jours supplémentaires au rythme habituel, arrivées maintenues','Additional days at usual pace with continued intake'),o.usual.extra])
  if(o.latestDay!==null)fields.push([t('Dernier jour pour adopter le rythme testé, dès le début de la journée','Latest day to switch to proposed pace at the start of the day'),o.latestDay])
  if(r.wait!=null){
   const delayed=delayOption(r,r.wait)
   if(!delayed)return null
   fields.push([t('Simulation, jours au rythme habituel avant de changer','Simulation, days at usual pace before switching'),r.wait])
   if(delayed.needed!==null)fields.push([t('Minimum par jour après cette attente','Minimum per day after that wait'),delayed.needed])
   fields.push([t('Stock final après cette attente puis au rythme testé','Final queue after waiting then switching to the proposed pace'),delayed.left])
  }
 }
 if(active&&r.alternate)fields.push(
  [t('Scénario alternatif si le dernier volume reçu se répète chaque jour, stock final','Alternative if the last intake repeats each day, final queue'),r.alternate.forecast],
  [t('Minimum par jour dans ce scénario alternatif','Minimum per day in this alternative'),r.alternate.needed]
 )
 if(!fields.every(([,n])=>Number.isSafeInteger(n)))return null
 const proof=fields.map(([name,n])=>name+' · '+n.toLocaleString(lang)).join('\n')
 const task=!active
   ?t('La période est terminée. Interrogez l’équipe sur le rapprochement du solde avec le suivi source.','The period is over. Ask how to reconcile the final queue with the source tracker.')
   :r.forecast>0
   ?t('La capacité testée est insuffisante. Demandez comment confirmer la disponibilité effective de moyens supplémentaires.','The proposed capacity falls short. Ask how to confirm actual availability of extra capacity.')
   :r.alternate?.forecast>0
   ?t('Si le pic se répète, la cadence testée ne suffit plus. Demandez comment vérifier si ce pic est ponctuel.','If the spike repeats, the proposed pace falls short. Ask how to check if the spike was temporary.')
   :t('La projection tient au rythme testé. Demandez comment confirmer que l’équipe peut le maintenir.','The proposed pace meets the deadline. Ask how to verify that the team can sustain it.')
 const timing=o?.latestDay!=null&&r.wait>o.maxWait
   ?t('Le report simulé ferait manquer le délai. Tenez compte de la disponibilité du renfort sans en présumer.','The proposed delay would miss the deadline. Consider when help might be available without assuming that it is.')
   :o?.usual.extra===null?t('Le rythme habituel ne résorbe pas la file.','The usual pace cannot clear the queue.'):''
 const format=t('Écrivez uniquement une question concrète en français pour le point d’équipe. Terminez par un point d’interrogation. Aucun chiffre, titre, conseil ou calcul.','Write only one practical question for a team check-in, in English. End with a question mark. No numbers, heading, advice or calculation.')
 return {question:[task,timing,format].filter(Boolean).join(' '),proof,lang,deep:true}
}

// The calculation stays authoritative. Reject an unusable reply as a whole
// instead of cutting off caveats or corrections.
export function paceAdvice(raw,lang='fr'){
 if(typeof raw!=='string'||raw.length>1000||!['fr','en'].includes(lang))return ''
 const text=raw.normalize('NFKC').replace(/\r\n?/g,'\n').replace(/\*\*/g,'')
  .split('\n').map(line=>line.trim().replace(/^(?:[1-3][.)]|[-•*])\s+/u,'')).filter(Boolean).join('\n')
 if(text.length<15||text.length>700||text.split(/\s+/u).length>90||!text.includes('?'))return ''
 if(/[\p{N}\p{Cf}%=±<>`{}|#$@\\\[\]]|[\x00-\x09\x0b-\x1f]|https?:|www\.|=>|\b(?:function|eval|alert|fetch)\s*\(/iu.test(text))return ''
 if(/cible d[’']absence|indicateur de conformité|absence target|compliance indicator/i.test(text))return ''
 const words=lang==='fr'?/\b(?:le|la|les|du|un|une|des|pour|votre|vous|que|quel|quelle|quels|quelles|comment|quand|qui|pouvons|nous)\b/i:/\b(?:the|a|an|you|to|is|will|can|what|which|your)\b/i
 return words.test(text)?text:''
}

// Do not let a generated instruction decide when to change the daily rate.
export function teamQuestion(raw,lang='fr'){
 const text=paceAdvice(raw,lang)
 if(!text||text.length>300||!text.endsWith('?')||/[.?!:;]/u.test(text.slice(0,-1)))return ''
 return text.replace(/\s+/gu,' ')
}

export function teamAction(r,lang='fr'){
 if(!r?.ok)return ''
 const t=(a,b)=>lang==='fr'?a:b
 const n=new Intl.NumberFormat(lang).format
 if(!r.remaining)return r.stock
  ?t(`Rapprochez les ${n(r.stock)} dossiers restants du registre et fixez une nouvelle échéance.`,`Reconcile the ${n(r.stock)} remaining cases with the tracker and set a new deadline.`)
  :t('Confirmez que la file est vide dans le registre avant de clôturer.','Confirm that the source tracker is clear before closing.')
 const o=options(r)
 if(!o)return ''
 if(!r.needed)return t('Confirmez que la file est vide et qu’aucune arrivée n’est attendue.','Confirm that the queue is empty and no further arrivals are expected.')
 const base=t(`Vérifiez que l’équipe peut traiter au moins ${n(r.needed)} dossier${r.needed===1?'':'s'} par jour dès J${r.elapsed+1} si les arrivées restent à ${n(r.arrivals)} par jour.`,`Confirm capacity for at least ${n(r.needed)} per day from day ${r.elapsed+1}, assuming ${n(r.arrivals)} daily arrivals.`)
 const delayed=delayOption(r,r.wait)
 if(delayed&&r.wait>0&&delayed.left>0){
   if(delayed.needed===null)return base+' '+t(`En gardant le rythme habituel jusqu’à J${r.days}, il resterait ${n(delayed.left)} dossier${delayed.left===1?'':'s'}. Revoyez la capacité ou le délai.`,`Keeping the usual pace through day ${r.days} leaves ${n(delayed.left)} open. Review capacity or timing.`)
   return base+' '+t(`Si le changement attend J${r.elapsed+r.wait+1}, confirmez une capacité de ${n(delayed.needed)} par jour à partir de ce jour ou revoyez le délai.`,`If the change waits until day ${r.elapsed+r.wait+1}, confirm capacity for ${n(delayed.needed)} per day from then or review the deadline.`)
 }
 if(r.alternate?.forecast>0)return base+' '+t(`Si le dernier volume se répète, vérifiez la possibilité de passer à ${n(r.alternate.needed)} par jour.`,`If the latest intake repeats, check whether you can increase capacity to ${n(r.alternate.needed)} per day.`)
 return base
}
