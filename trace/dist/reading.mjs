import {secondRequest} from './second-read.mjs'
import {checkedReply} from './decision-guard.mjs'

const endpoint='https://trace-analysis.rayanbraccio.workers.dev/analyse'
async function infer(data,signal){
  const timeout=new AbortController()
  const cancel=()=>timeout.abort()
  const timer=setTimeout(cancel,data.deep?75000:55000)
  signal.addEventListener('abort',cancel,{once:true})
  try{
    signal.throwIfAborted()
    const result=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:timeout.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'})
    const json=await result.json()
    if(!result.ok)throw Error(json.error||String(result.status))
    if(typeof json.answer!=='string'||!json.answer.trim())throw Error('empty')
    return json
  }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
}

// Only an explicit dual request can enter the second pass. Reuse the exact
// reviewed payload, never revisit attachments or history in the meantime.
export async function runReading({data,review,guarded,dual},signal,stage,ask=infer){
 const {lang}=data
 const t=(fr,en)=>lang==='fr'?fr:en
 if(dual&&(data.image||data.deep||review))throw Error('incompatible')
 signal.throwIfAborted()
 const first=await ask(data,signal)
 signal.throwIfAborted()
 const primary=checkedReply(first.answer,{guarded,review,lang})
 const fallback={answer:primary,deep:!!data.deep,truncated:!!first.truncated}
 if(!dual)return fallback
 const failed=msg=>({...fallback,answer:primary+'\n\n'+t('Seule la réponse de Gemma 4 est affichée. ','Showing only the Gemma 4 reply. ')+msg})
 if(first.truncated)return failed(t('Le texte incomplet n’a pas été soumis à la seconde IA.','The first reply was incomplete. No second request was sent.'))
 const next=secondRequest(data,first.answer)
 if(!next)return failed(t('Le texte dépasse la limite de la seconde lecture.','The text is too long for a second read.'))
 stage()
 try{
   signal.throwIfAborted()
   const second=await ask(next,signal)
   signal.throwIfAborted()
   if(second.truncated)return failed(t('La seconde lecture était incomplète.','The second read was incomplete.'))
   const checked=checkedReply(second.answer,{guarded,review:false,lang})
   if(checked!==second.answer)return failed(t('Le second avis ne respecte pas les limites du calcul local.','The second review did not respect the local calculation constraints.'))
   // Never present two copies of the same output as an independent assessment.
   if(first.answer.trim()===second.answer.trim())return failed(t('La seconde lecture n’apporte aucun élément nouveau.','The second read did not add anything new.'))
   return {deep:true,dual:true,truncated:false,answer:[
    '## '+t('Avis après vérification · GPT-OSS 120B','Second assessment · GPT-OSS 120B'),checked,
    '## '+t('Première lecture · Gemma 4','First assessment · Gemma 4'),primary
   ].join('\n\n')}
 }catch(e){
   if(signal.aborted)throw e
   return failed(t('Seconde lecture indisponible.','Second read unavailable.'))
 }
}
