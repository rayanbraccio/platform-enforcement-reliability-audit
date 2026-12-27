import {chooseModel} from './second-read.mjs'

// A mode describes a task. A saved model name records the last answer,
// never the choice of engine for a different question.
export function restoredMode(last){
  if(last?.online===false)return 'local'
  if(last?.dual)return 'dual'
  if(last?.review)return 'review'
  return 'auto'
}
export function modes(t){
  return [
    ['auto',t('IA auto','Auto AI'),'ai',t('Choix recommandé','Recommended'),
     t('Gemma 4 pour les résumés et images. GPT-OSS 120B pour les chiffres et décisions.','Gemma 4 for summaries or images. GPT-OSS 120B for figures and decisions.')],
    ['dual',t('Double lecture','Double read'),'simulation','Gemma 4 + GPT-OSS 120B',
     t('Vérifier une réponse ou relire une capture avant l’analyse.','Check a reply or review a screenshot before analysis.')],
    ['review',t('Contre-analyse','Decision review'),'shield','GPT-OSS 120B',
     t('Tester les risques d’une décision. Texte seul.','Find a weak assumption or an objection before committing. Text only.')],
    ['local',t('En local','On device'),'lock',t('Sans IA en ligne','No online AI'),
     t('Calculer un taux ou un délai simple, sans envoi.','Calculate a rate or a simple timeline on this device. Nothing is sent.')]
  ]
}
export function modePanel(mode,t,ic){
  const items=modes(t)
  return `<section id="modes16" role="group" aria-labelledby="modesTitle16" hidden>
    <div class="topMode16"><h3 id="modesTitle16">${t('Comment analyser ?','How should Trace analyse this?')}</h3>
    <button type="button" class="exitMode16" data-act="toggle16" aria-label="${t('Fermer les options','Close options')}">${ic('close')}</button></div>
    <div class="choices16">${items.map(([id,title,icon,model,help])=>`<button type="button" class="choice16" data-act="mode16:${id}" aria-pressed="${id===mode}">
      <span class="symbol16">${ic(icon)}</span>
      <span class="word16"><strong>${title}</strong><span>${model}</span></span>
      <span class="check16">${ic('check')}</span>
      <span class="why16">${help}</span>
    </button>`).join('')}</div>
  </section>`
}
export function recommendation(t,{question='',transcript='',history='',proof=''},hasImage){
  const route=chooseModel({q:question,src:transcript,history,proof,hasImage})
  let why=t('Rédaction et synthèse','Writing and summaries')
  if(hasImage)why=t('Lecture de l’image jointe','Reading the attached image')
  else if(route.deep){
    if(proof)why=t('Vérification des calculs','Checking calculations')
    else if(history.trim())why=t('Suivi de la conversation','Following up on the conversation')
    else if(question.length+transcript.length+1>=1100)why=t('Analyse d’un texte long','Long text analysis')
    else why=t('Chiffres et prise de décision','Figures and decisions')
  }
  return {...route,model:route.deep?'GPT-OSS 120B':'Gemma 4',why}
}
export function modeHint(mode,t,data,picture){
  if(mode==='local')return t('Calcul sur cet appareil. Rien n’est envoyé.','On-device calculation. Nothing is sent.')
  if(mode==='review')return t('GPT-OSS 120B examine les risques de votre décision.','GPT-OSS 120B reviews the risks behind your decision.')
  if(mode==='dual'&&picture)return t('Gemma 4 lit l’image. Vous corrigez le texte avant l’envoi à GPT-OSS 120B.','Gemma 4 reads the image. Check the text before sending it to GPT-OSS 120B.')
  if(mode==='dual')return t('Gemma 4 répond, GPT-OSS 120B vérifie. Deux envois après accord.','Gemma 4 answers, GPT-OSS 120B checks. Two requests on approval.')
  if(!picture&&!data.question?.trim()&&!data.transcript?.trim()&&!data.history?.trim())
    return t('Trace choisit le modèle. Vous validez avant l’envoi.','Trace picks the model. You approve before sending.')
  const {model,why}=recommendation(t,data,picture)
  return model+' · '+why
}
