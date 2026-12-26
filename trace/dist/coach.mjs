import {options,routeFor} from './coach-routes.mjs'
import {observedStep} from './coach-progress.mjs'
import {guideRequest,guideResponse} from './coach-model.mjs'
const endpoint='https://trace-analysis.rayanbraccio.workers.dev/analyse'
const face=`<svg viewBox="0 0 32 32" width="27" height="27" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 22a9 9 0 0 1-2-6v-2a10 10 0 0 1 10-10h6a10 10 0 0 1 10 10v2a10 10 0 0 1-10 10h-6l-7 3z" stroke-linejoin="round"/><path d="M11 13v2m10-2v2m-8 4q3 3 6 0"/></svg>`

export function mountCoach({t,lang,esc,ic,open}){
 const host=document.createElement('aside')
 host.id='coach13'
 document.body.append(host)
 let expanded=false,id='',stage=0,draft='',last='',answer='',alert='',pending=null,done=false,locale=lang()
 // A refresh can restore the path, never the visitor's message or field values.
 const storageKey='trace.guide.path.v1'
 try{
   const saved=JSON.parse(sessionStorage.getItem(storageKey))
   if(options(lang()).some(o=>o.id===saved?.id)&&[0,1,2,3].includes(saved.stage)){id=saved.id;stage=saved.stage}
 }catch{}
 const current=()=>options(lang()).find(o=>o.id===id)
 const label=()=>t('Guide IA','AI guide')
 const find=s=>host.querySelector(s)
 const focus=s=>find(s)?.focus({preventScroll:true})
 const reset=()=>{
   pending?.abort();pending=null;stage=0;draft=last=id=answer=alert='';done=false
   render()
 }
 const offer=()=>{
   const prompt=document.querySelector('#prompt')
   if(!prompt||pending||id&&!done)return
   const goal=prompt.value.trim()
   const match=goal.length<160&&!/\d/.test(goal)&&!document.querySelector('#attached:not(:empty),#paste')?routeFor(goal,lang()):''
   const path=options(lang()).find(o=>o.id===match)
   const prev=document.querySelector('#offer13')
   if(prev&&prev.dataset.path!==match)prev.remove()
   if(!path||prev?.isConnected)return
   const link=document.createElement('button')
   link.type='button';link.id='offer13';link.dataset.path=match
   link.textContent=label()+' · '+path.title+' ↗'
   link.onclick=()=>{
    if(pending||id&&!done)return
    link.remove()
    done=false;answer=alert=draft=last='';expanded=true;assign(path.id);render();focus('.steps13 button')
   }
   prompt.insertAdjacentElement('afterend',link)
 }
 const action=(key,name,cls='')=>`<button type="button" class="${cls}" data-guide="${key}">${name}</button>`
 function render(){
   const item=current()
   try{
    if(item&&!done)sessionStorage.setItem(storageKey,JSON.stringify({id,stage}))
    else sessionStorage.removeItem(storageKey)
   }catch{}
   if(id&&!done||pending)document.querySelector('#offer13')?.remove()
   host.setAttribute('aria-label',label())
   host.classList.toggle('expanded13',expanded)
   document.body.classList.toggle('guided13',expanded)
   const status=done?t('Terminé','Done'):item&&stage?t('Étape ','Step ')+stage+'/3':label()
   if(!expanded){
     host.innerHTML=`<button type="button" class="launch13" data-guide="expand" aria-label="${label()}${item?' · '+esc(status):''}" aria-expanded="false">${face}<span>${status}</span></button>`
     return
   }
   const head=`<div class="top13">${face}<strong>${label()}</strong>
   <button type="button" data-guide="fold" aria-expanded="true" aria-label="${t('Réduire le guide','Minimise guide')}">${ic('close')}</button></div>`
   const goal=last?`<p class="user13">${esc(last)}</p>`:''
   const refine=item?.id==='process'&&!stage?
      `<div class="refine13">${action('errors',t('Réduire les erreurs','Reduce errors'))}${action('policy',t('Revoir les délais','Review deadlines'))}</div>`:''
   const after=stage===3?`<p class="after13">${id==='process'
     ? t('Comparez la capacité au volume à traiter. Si la marge est faible, augmentez les arrivées et relancez la simulation pour vérifier que le délai tient.','Compare capacity with workload. If the buffer is small, raise arrivals and run the simulation again to check the deadline.')
     : t('Vérifiez que le résultat répond à votre demande. Vous pouvez me poser une autre question.','Check whether the result meets your goal. You can ask me another question.')}</p>`:''
   const progress=item&&!done?`<div class="steps13"><h3>${esc(item.title)}</h3>
     ${!stage&&!answer?`<p>${esc(item.hint)}</p>`:''}
     <ol>${item.steps.map((step,i)=>`<li ${stage>i+1?'class="past13"':stage===i+1?'aria-current="step"':''}><span>${stage>i+1?'✓':i+1}</span>${esc(step).replaceAll('« ','« ').replaceAll(' »',' »')}</li>`).join('')}</ol>${after}
     ${!observedStep(item.action)?action('visit',t('Ouvrir l’outil','Open tool'),'primary'):action('fold',t('Continuer dans l’outil','Continue in tool'),'light')}
     ${refine}${stage?action('done',t('Mon problème est résolu','My problem is solved'),'finish13'):''}</div>`:''
   const starter=`<h2>${t('Que voulez-vous faire ?','What do you need to do?')}</h2><p>${t('Décrivez votre objectif. Je vous guiderai étape par étape.','Tell me your goal. I’ll guide you step by step.')}</p>
   ${action('example',t('Je veux optimiser un processus','I want to optimise a process'),'suggest13')}`
   const form=`<form id="coachForm13">
    <label class="sr" for="goal13">${t('Question au guide','Question for the guide')}</label>
    <textarea id="goal13" rows="2" maxlength="600" required placeholder="${item?t('Où bloquez-vous ?','What are you stuck on?'):t('Votre objectif ou votre question…','Your goal or question…')}" ${pending?'disabled':''}>${esc(draft)}</textarea>
    ${pending?`<div role="status">${t('Réflexion en cours…','Thinking…')} ${action('cancel',t('Annuler','Cancel'))}</div>`:`<div class="ask13"><button type="submit" class="primary">${t('Me guider','Guide me')}</button>${action('ask',t('Demander à l’IA','Ask AI'),'light')}</div>`}
    <p class="private13">${t('Guidage local. « Demander à l’IA » envoie votre question et l’étape du guide à Gemma 4 sur Cloudflare. Aucun fichier.','Local guidance. “Ask AI” sends your question and guide step to Gemma 4 on Cloudflare. No files.')}</p></form>`
   host.innerHTML=`<section class="panel13">${head}<div class="body13">
     ${!last&&!done&&!item?starter:''}
     <div aria-live="polite">${goal}${answer?`<p class="answer13">${esc(answer)}</p>`:''}${progress}
     ${alert?`<p class="warn13">${esc(alert)}</p>`:''}
     ${done?`<h2>${t('Objectif atteint','Goal achieved')}</h2><p>${esc(item?.title||'')}</p>`:''}</div>
     ${done?'':form}
     ${(last||item)&&!pending?action('reset',t('Nouvelle demande','New request'),'restart13'):''}
   </div></section>`
 }
 function track(){
   if(lang()!==locale){
     locale=lang();pending?.abort();pending=null;answer=alert='';render()
   }
   const item=current()
   if(!item||done||pending)return
   const next=observedStep(item.action)
   if(!next||stage===next)return
   stage=next
   const typing=find('#goal13')===document.activeElement
   const cursor=typing?find('#goal13').selectionStart:null
   render()
   if(typing){focus('#goal13');find('#goal13')?.setSelectionRange(cursor,cursor)}
 }
 function fold(){
   expanded=false;render();focus('.launch13')
 }
 function assign(next){
   if(next&&options(lang()).some(o=>o.id===next)){
     if(next!==id)stage=0
     id=next;stage=observedStep(current().action)||stage
   }
 }
 async function ask(ai=false){
   const q=draft.trim()
   if(!q||pending){if(!pending) find('#goal13')?.reportValidity();focus('#goal13');return}
   const hint=routeFor(q,lang(),id)
   answer=alert='';last=q;draft=''
   if(!ai){
     if(hint)assign(hint)
     else{
       alert=t('Précisez le résultat attendu, par exemple réduire un délai ou comparer deux tableaux. Pour une réponse personnalisée, choisissez « Demander à l’IA ».','Tell me the outcome, such as reducing delays or comparing two tables. For a tailored answer choose “Ask AI”.')
       draft=q
     }
     render();focus(hint?'[data-guide=visit], .steps13 button':'#goal13');return
   }
   const controller=new AbortController()
   pending=controller
   const body=guideRequest({question:q,lang:lang(),id:hint||id,stage:hint&&hint!==id?0:stage})
   render()
   const timer=setTimeout(()=>controller.abort(),45000)
   try{
     const r=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal})
     if(!r.ok)throw Error(String(r.status))
     const result=guideResponse((await r.json()).answer,lang())
     if(!result.message)throw Error('empty')
     if(pending!==controller)return
     assign(hint||result.id)
     answer=result.message
   }catch(e){
     if(pending!==controller)return
     assign(hint);draft=q
     alert=t('L’IA est indisponible. Le guidage local reste accessible.','AI is unavailable. You can still use the local guide.')
   }finally{
     clearTimeout(timer)
     if(pending===controller){pending=null;render();track()}
   }
 }
 host.addEventListener('input',e=>{if(e.target.id==='goal13')draft=e.target.value})
 host.addEventListener('submit',e=>{e.preventDefault();ask()})
 host.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fold()}
   else if(e.key==='Enter'&&e.target.id==='goal13'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask()}
 })
 host.addEventListener('click',e=>{
   const key=e.target.closest('button[data-guide]')?.dataset.guide
   if(key==='expand'){expanded=true;render();if(!id&&!matchMedia('(max-width:720px)').matches)focus('#goal13');else focus('.top13 button')}
   if(key==='fold')fold()
   if(key==='example'&&!pending){draft=t('Je veux optimiser un processus','I want to optimise a process');ask()}
   if((key==='errors'||key==='policy')&&!pending){
     assign(key);answer=alert='';render();focus('[data-guide=visit]')
   }
   if(key==='visit'&&current()){
     const action=current().action
     expanded=false;render()
     open(action);track()
     const target=document.querySelector('#dialog[open] h2,#main h1')
     if(target&&!document.querySelector('#dialog[open]')){target.tabIndex=-1;target.focus({preventScroll:true})}
   }
   if(key==='ask')ask(true)
   if(key==='cancel'){pending?.abort();pending=null;draft=last;render();focus('#goal13')}
   if(key==='done'&&stage&&!pending){done=true;answer=alert='';render();focus('[data-guide=reset]')}
   if(key==='reset'){reset();focus('#goal13')}
 })
 let frame
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;track()})}
 const observer=new MutationObserver(schedule)
 for(const node of document.querySelectorAll('#main,#dialog'))observer.observe(node,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','aria-pressed','disabled']})
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 document.addEventListener('input',e=>{if(e.target.id==='prompt')offer();if(!host.contains(e.target))schedule()})
 document.addEventListener('change',schedule)
 render()
 return {reset}
}
