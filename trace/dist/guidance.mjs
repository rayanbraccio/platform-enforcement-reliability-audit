import {riskInstruction,limits} from './decision-guard.mjs'
import {calc,maskRequest} from './context.mjs'

// A new source or a change between local and online analysis starts a fresh calculation.
export function analyseTurn(q,src,lang,previous,online){
 const prev=previous && previous.online===online && !src
   ? previous.scenario || [previous.q,previous.src||''].join('\n') : ''
 const full=[q,src].join('\n')
 const result=calc(full,lang,prev)
 // Named units must agree with the user's own source. A numeric scenario alone
 // can't prove that “tickets” and “orders” refer to the same population.
 if(!result.scenario&&prev?.kind==='workload'&&previous.q){
   const named=calc(full,lang,[previous.q,previous.src||''].join('\n'))
   if(named.scenario)return named
 }
 return result
}
export function prepareReview({q,src,lang,history,deep,review,masked,previous}){
 const {b,proof,scenario,cohort}=analyseTurn(q,src,lang,previous,true)
 const guarded=!!estimate(scenario,scenario?.processed)
 const original={lang,deep:deep||review,question:q,transcript:src,history,
   proof:guarded?[proof,limits(scenario,lang)].join('\n\n'):proof}
 const data=masked?maskRequest(original):original
 const question=data.question
 const conditions=cohort?(lang==='fr'
  ? 'Les chiffres seuls ne permettent de confirmer ni la stabilité des critères ni l’absence de doublons entre groupes. Présentez ces deux points comme des vérifications à faire. Ne déduisez aucune cause ni compétence individuelle. Le calcul est déjà affiché. Proposez un contrôle concret à mener avant de conclure, sans répéter les chiffres. En 80 mots maximum.'
  : 'The counts alone cannot confirm unchanged criteria or non-overlapping groups. Explicitly flag both as checks still needed. Do not infer causes or individual skills. The figures are already shown. Give a concrete check to run before drawing conclusions, without repeating numbers. Use up to 80 words.'):''
 const modeInstruction=review&&guarded?riskInstruction(lang):review?(lang==='fr'
  ? 'Contre-analyse en 150 mots maximum. Distinguez les faits vérifiables des hypothèses. Donnez le meilleur argument contre la décision et dites quelle preuve changerait la conclusion. Terminez par une action mesurable ou une question précise si une donnée décisive manque. Une corrélation ne prouve pas une cause. N’inventez ni cause ni durée d’étude.'
  : 'Review the decision in up to 150 words. Separate verifiable facts from assumptions. State the strongest objection and the evidence that would change the conclusion. End with a measurable action or one precise question if a key input is missing. Correlation does not prove causation. Do not invent causes or study durations.'):''
 const missing=!!proof&&['Objectif et données manquantes','Target and missing data'].includes(b.title)
 const protection=cohort?'groups':missing?'missing':guarded
 const checkMissing=missing?(lang==='fr'
  ? 'Les bornes et le seuil sont calculés localement. Ne reprenez aucun chiffre. Proposez un moyen de retrouver les statuts inconnus et de vérifier la population sans attribuer de résultat aux absents.'
  : 'The bounds and threshold are calculated locally. Do not repeat any numbers. Explain how to recover missing statuses and check the population without assigning outcomes to absent records.'):''
 const instruction=[modeInstruction,conditions,checkMissing].filter(Boolean).join(' ')
 if(instruction)data.question=[question,instruction].filter(Boolean).join('\n\n')
 return {data,question,review,instruction,guarded:protection,scenario:masked?undefined:scenario}
}

// Preview is speculative, never attached to an existing turn, report or model request.
export function estimate(s,rate){
 if(!s||s.kind!=='workload'||![s.backlog,s.arrivals,rate,s.days].every(Number.isSafeInteger)||
    s.days<1||s.days>1e6||s.backlog<1||s.backlog>1e9||s.arrivals<0||s.arrivals>1e9||rate<0||rate>1e9)return null
 const total=s.backlog+s.arrivals*s.days,minimum=Math.ceil(total/s.days)
 return {left:Math.max(0,total-rate*s.days),minimum,margin:rate-minimum,limit:rate-Math.ceil(s.backlog/s.days)}
}
export function trialText(s,rate,t){
 if(!estimate(s,rate))return ''
 return t(`Nous avons ${s.backlog} dossiers en attente. L’équipe en traite ${rate} par jour et en reçoit ${s.arrivals}. Peut-on tout finir en ${s.days} jours ?`,
          `We have ${s.backlog} cases pending. We handle ${rate} per day and receive ${s.arrivals}. Can we finish in ${s.days} days?`)
}
export function trialResult(s,rate,t){
 const x=estimate(s,rate)
 if(!x)return t('Indiquez un nombre entier positif ou nul.','Enter a whole number of zero or more.')
 const n=i=>i.toLocaleString(t('fr-FR','en-US'))
 if(x.left>0)return t(`Il en resterait ${n(x.left)} à l’échéance. Visez ${n(x.minimum)} par jour.`,`${n(x.left)} would still be pending at the deadline. Aim for ${n(x.minimum)} per day.`)
 return t(`Délai tenu jusqu’à ${n(x.limit)} arrivées par jour. Marge de ${n(x.margin)} par jour.`,`On time with up to ${n(x.limit)} arrivals per day. Daily buffer of ${n(x.margin)}.`)
}
