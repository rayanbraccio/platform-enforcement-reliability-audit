import {options} from './coach-routes.mjs'

// The guide only handles text explicitly entered in its own composer. Never use DOM
// content, attached files, account data, transcripts or the user's other analyses.
export function guideRequest({lang,question,id,stage}){
 const choices=options(lang)
 const current=choices.find(o=>o.id===id)
 const t=(fr,en)=>lang==='fr'?fr:en
 const catalogue=choices.map(o=>o.id+' = '+o.title).join('\n')
 const step=current&&Number.isInteger(stage)&&stage>=0&&stage<=3
    ? current.title+' · '+stage+'/3\n'+current.steps.join(' · ') : ''
 const task=t('Tu es le guide de Trace. Aide la personne à utiliser les outils de la liste. Choisis au plus un code ou none si la demande est ambiguë. Première ligne uniquement le code entre crochets, par exemple [process]. Puis une réponse pratique en français en 45 mots maximum. Si nécessaire demande une seule précision. Ne prétends jamais voir des données ou effectuer une action. Aucun lien.',
  'You guide people through Trace. Choose at most one listed tool code or none if unclear. First line only the code in brackets, e.g. [process]. Then give practical help in English in at most 45 words. If needed, ask one clarifying question. Never pretend to see data or to perform an action. No links.')
 return {lang,deep:false,question:[task,catalogue,step,t('Question du visiteur','Visitor question')+'\n'+question.trim().slice(0,600)].filter(Boolean).join('\n\n')}
}
export function guideResponse(answer,lang){
 if(typeof answer!=='string')return {id:'',message:''}
 const s=answer.trim().replaceAll('**','')
 const tag=s.match(/^\[([a-z-]+)\]\s*/i)
 const id=options(lang).find(o=>o.id===tag?.[1].toLowerCase())?.id||''
 const message=s.slice(tag?.[0].length||0).trim().replace(/(?:https?:\/\/|www\.|mailto:)\S+/gi,'').trim()
 return {id,message:message.length>680?message.slice(0,677)+'…':message}
}
