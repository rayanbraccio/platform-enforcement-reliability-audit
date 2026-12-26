import {impact} from './impact.mjs'
import {cleanRow,exampleRows,nextRows,readCounts,readPaste,priorityText,numbers,impactReport,analysisRequest} from './impact-data.mjs'
import {toolArt} from './vivid.mjs'
const key='trace.progress.v1'
const endpoint='https://trace-analysis.rayanbraccio.workers.dev/analyse'
const fresh=()=>({rows:[cleanRow(),cleanRow()],higher:true,title:'',plan:'',baseline:false,ai:'',sample:false})
const records=()=>{
 try{
  return JSON.parse(localStorage.getItem(key)||'[]').filter(x=>typeof x.id==='string'&&/^[a-z0-9-]+$/.test(x.id)&&Number.isSafeInteger(x.time)&&Number.isFinite(new Date(x.time).getTime())&&typeof x.title==='string'&&typeof x.plan==='string'&&Array.isArray(x.rows)&&x.rows.length<=100&&x.rows.every(r=>typeof r?.name==='string'&&r.name.length<=100)&&impact(x.rows).ok)
 }catch{return []}
}
function persist(list){
 try{localStorage.setItem(key,JSON.stringify(list));return true}catch{return false}
}
export function impactDesk(ctx){
 const {t,esc,ic,lang,bt,show,note,saveReport,output}=ctx
 let state=fresh(),result=null,example=false,personal=null,previousRows=null,request=null,undo=null,paste='',pending=null
 const $=q=>document.querySelector(q)
 const stop=()=>{request?.abort();request=null;pending=null}
 const reset=()=>{stop();example=false;personal=null;previousRows=null;result=null;state=fresh();paste='';undo=null}
 const click=(id,text,cls='light',icon='')=>`<button type="button" class="${cls}" data-measure="${id}">${icon?ic(icon):''}${text}</button>`
 const title=()=>t('Mesurer les progrès','Track progress')
 const name=()=>state.title.trim()||t('Évolution des résultats','Performance review')
 const day=d=>new Date(d).toLocaleString(lang(),{dateStyle:'short',timeStyle:'short'})
 const active=()=>state.rows.filter(row=>Object.values(row).some(x=>String(x).trim()))
 const error=message=>{const el=$('#impactError');if(el){el.textContent=message;el.scrollIntoView({block:'nearest'})}else note(message)}
 const goTo=q=>{const el=$(q);el?.focus({preventScroll:true});el?.scrollIntoView({block:'start'})}
 function recent(host){
   if(!host)return
   const x=records()[0]
   if(!x)return
   host.innerHTML=bt('impact-recent:'+x.id,`<span>${t('Reprendre le suivi','Resume tracking')}</span> <b>${esc(x.title)}</b> <time>${day(x.time)}</time>`,'impact','resume14')
 }
 function restore(x,next=false){
   stop();paste='';state={...fresh(),higher:x.higher!==false,title:x.title,plan:x.plan,ai:!next&&typeof x.ai==='string'?x.ai.slice(0,2400):'',rows:next?nextRows(x.rows):x.rows.map(cleanRow),baseline:next}
   result=!next;previousRows=null
 }
 function enter(a,x){
   stop()
   if(a==='impact-sample'){
     if(!example)personal={state,result,previousRows,paste}
     example=true;paste=''
     state={...fresh(),rows:exampleRows(t),sample:true,title:t('Qualité des dossiers','Case quality')}
     result=true;previousRows=null
   }else{
     if(example){example=false;({state,result,previousRows,paste}=personal);personal=null}
     if(a==='impact-recent'){
       const record=records().find(v=>v.id===x)
       if(record&&(!active().length||result))restore(record)
     }
   }
   show('impact')
 }
 function editor(){
   const event=state.higher?t('Réussites','Successes'):t('Erreurs','Errors')
   const group=(row,i)=>`<div class="group14">
     <label><span>${t('Groupe','Group')} ${i+1}</span><input maxlength="100" data-row="${i}" data-key="name" placeholder="${i===0?t('Ex. Standard','E.g. Standard'):t('Nom du groupe','Group name')}" value="${esc(row.name)}"></label>
     ${[false,true].map(after=>`<fieldset><legend>${after?t('Après','After'):t('Avant','Before')}</legend>
     ${[after?'after':'before',after?'totalAfter':'totalBefore'].map((k,j)=>`<label>${j?'Total':event}<input aria-label="${t('Groupe','Group')} ${i+1} · ${after?t('Après','After'):t('Avant','Before')} · ${j?'Total':event}" data-row="${i}" data-key="${k}" inputmode="numeric" maxlength="16" placeholder="—" value="${esc(row[k])}"></label>`).join('')}</fieldset>`).join('')}
     <button type="button" data-measure="remove" data-index="${i}" class="remove14" aria-label="${t('Retirer le groupe ','Remove group ')}${i+1}">${ic('delete')}</button></div>`
   const order=state.baseline?t('Groupe, cas après, total après','Group, count after, total after'):t('Groupe, cas avant, total avant, cas après, total après','Group, count before, total before, count after, total after')
   return `<form id="impactForm" class="paper14" autocomplete="off">
    <div class="heading14"><h2>${state.baseline?t('Nouveau relevé','New snapshot'):t('Vos deux périodes','Your two periods')}</h2>
      <div class="choice14" role="group" aria-label="${t('Mesure','Metric')}">${[t('Réussites','Successes'),t('Erreurs','Errors')].map((v,i)=>`<button type="button" data-measure="${i?'lower':'higher'}" aria-pressed="${state.higher===!i}">${v}</button>`).join('')}</div></div>
    <p>${state.baseline?t('Le dernier résultat sert de référence. Renseignez la nouvelle période pour évaluer la suite.','Your last result is now the baseline. Add this period’s figures to check progress.'):t('Pour chaque groupe, indiquez le nombre de '+(state.higher?'réussites':'dossiers en erreur')+' et le total de dossiers à chaque période. Un dossier ne compte qu’une fois.','For each group, enter the number of '+(state.higher?'successes':'cases with errors')+' and the total cases in each period. Count each case once.')}</p>
    <div class="load14">${click('file',t('Importer','Import'),'light','sheet')}${click('paste',t('Coller un tableau','Paste a table'),'light','copy')}
      <input type="file" id="impactFile" hidden accept=".xlsx,.csv,.tsv"><span>Excel · CSV · TSV</span></div>
    <p class="meta14">${t('Ordre des colonnes','Column order')} · ${order}. ${state.baseline?t('Titres requis pour Excel.','Headers required for Excel.'):t('Excel avec titres ou bilan Excel de Trace.','Excel with headers or a Trace Excel review.')}</p>
    <div id="importBox14" ${paste?'':'hidden'}><label>${order}<textarea rows="3" maxlength="50000" placeholder="${t('Copiez les cellules de votre tableur ici.','Paste cells from your spreadsheet here.')}">${esc(paste)}</textarea></label>
     ${click('parse',t('Lire les lignes','Read rows'),'light')} ${click('cancelpaste',t('Annuler','Cancel'),'text')}</div>
    ${previousRows?click('undo-import',t('Annuler l’import','Undo import'),'text'):''}
    <div id="rows14">${state.rows.map(group).join('')}</div>
    <div class="foot14">${click('add',t('Ajouter un groupe','Add group'),'text','add')}<button type="submit" class="primary">${t('Voir le bilan','Show results')}</button></div>
    <div class="issue" id="impactError" role="alert"></div>
    
   </form>`
 }
 function insight(r){
   const {pct,delta,n}=numbers(lang())
   const color=x=>x==null||x===0?'':(x>0)===state.higher?'positive14':'negative14'
   const metric=(label,rate,mod,detail)=>`<div class="rate14 ${mod}"><span>${label}</span><strong>${pct(rate)}</strong><div><i style="width:${rate}%"></i></div><small>${detail}</small></div>`
   const more=state.higher?t('réussites','successes'):t('erreurs','errors')
   const chart=`<div class="bars14">${metric(t('Avant','Before'),r.rateBefore,'base',n(r.before)+' / '+n(r.totalBefore))}${metric(t('Après','After'),r.rateAfter,'now',n(r.after)+' / '+n(r.totalAfter))}${r.comparable?metric(t('Avec la répartition initiale','After, fixed mix'),r.adjusted,'fixed',t('Même poids qu’avant','Original group weights')):''}</div>`
   const explain=r.comparable?`<div class="details14">
   <div><span>${t('Variation globale','Overall change')}</span><b class="${color(r.rawDelta)}">${delta(r.rawDelta)}</b></div>
   <div><span>${t('Effet de la répartition','Group mix effect')}</span><b>${delta(r.mix)}</b></div>
   <div><span>${t('Évolution à répartition constante','Fixed-mix change')}</span><b class="${color(r.performance)}">${delta(r.performance)}</b></div></div>`:''
   const recap=r.rows.map(x=>`<li><b>${esc(x.name)}</b><span>${pct(x.rateBefore)} ${t('puis','then')} ${pct(x.rateAfter)}</span><strong class="${color(x.delta)}">${delta(x.delta)}</strong></li>`).join('')
   const ready=r.comparable&&new TextEncoder().encode(JSON.stringify(analysisRequest(r,state.higher,lang()))).length<=17200
   return `<section class="summary14 paper14" id="impactResult" tabindex="-1">
    <div class="heading14"><span class="stamp14">${t('Taux de ','Rate of ')}${more} · ${n(r.totalAfter)} ${t('cas observés','cases reviewed')}</span>${click('edit',t('Modifier les chiffres','Edit figures'),'text','edit')}</div>
    <h2>${esc(r.headline)}</h2>${chart}
    <p>${esc(r.summary)}</p>${explain}
    <ul class="ledger14">${recap}</ul>
    ${r.warnings.map(x=>`<p class="warning14">${esc(x)}</p>`).join('')}
    <div class="focus14">${toolArt('sim-tab:target')}<div><h3>${t('Où agir en premier','Where to start')}</h3>
      ${r.priority?`<strong>${esc(r.priority.name)} · ${delta(r.priority.performance)} ${t('sur le taux ajusté','toward the adjusted change')}</strong>`:''}
      <p>${esc(priorityText(r,state.higher,lang()))}</p>
      ${r.sensitivity&&r.sensitivity.minimum>1?`<p>${esc(r.sensitivity.text)}</p>`:''}</div></div>
    <p class="meta14">${esc(r.caveat)}</p>
    <div class="op14" id="op14">${ready?click('review',t('Préparer une contre-analyse IA','Prepare an AI review'),'light','ai'):''}
      ${click('export',t('Exporter','Export'),'light','download')}${click('document',t('Créer un document','Create document'),'text','notes')}${click('project',t('Ajouter à un projet','Add to project'),'text','folder')}</div>
    <div id="ai14" aria-live="polite">${state.ai?`<h3>${t('Piste de vérification de l’IA','AI review suggestion')}</h3><p>${esc(state.ai)}</p>`:''}</div>
    </section>
    ${example?`<div class="end14">${click('own',t('Utiliser mes chiffres','Use my figures'),'primary')}</div>`:`<section class="paper14 record14">
    <h2>${t('Au prochain bilan','At the next review')}</h2>
    <p>${t('Conservez ces chiffres sur cet appareil. Au prochain relevé, Trace remplira la colonne « Avant » pour vous.','Keep these figures on this device. Trace will fill in the Before column for your next review.')}</p>
    <label>${t('Nom du suivi','Tracker name')}<input maxlength="80" id="measureTitle" value="${esc(state.title)}" placeholder="${t('Ex. Qualité du support','E.g. Support quality')}"></label>
    <label>${t('Action à évaluer','Action to review')}<input id="measurePlan" maxlength="300" value="${esc(state.plan)}" placeholder="${t('Ex. Relecture des dossiers complexes','E.g. Second review for complex cases')}"></label>
    <div class="foot14">${click('save',t('Garder ce relevé','Save snapshot'),'primary')}${click('next',t('Saisir la période suivante','Enter next period'),'light')}</div></section>`}`
 }
 function archive(){
   const list=records()
   if(!list.length&&!undo)return ''
   return `<section class="history14"><h2>${t('Suivis sur cet appareil','On this device')}</h2>
    ${undo?click('undo',t('Annuler la suppression','Undo removal'),'text'):''}
    ${list.map(x=>`<div class="historyRow14" data-item="${x.id}"><span><b>${esc(x.title)}</b><time>${day(x.time)}</time></span>
       ${click('restore',t('Revoir','View'),'text')}${click('continue',t('Nouveau relevé','New snapshot'),'light')}
       <button type="button" data-measure="delete" class="remove14" aria-label="${t('Retirer','Remove')} ${esc(x.title)}">${ic('delete')}</button></div>`).join('')}</section>`
 }
 function render(){
   stop()
   const r=result&&impact(active(),lang(),state.higher)
   if(r&&!r.ok)result=false
   const main=$('#main')
   main.innerHTML=`<div class="hub measure14">
    <div class="heading14 measureTop14"><div>${toolArt('impact')}<h1>${title()}</h1></div>
    ${example?click('own',t('Mes chiffres','My figures'),'light'):click('example',t('Voir un exemple','See an example'),'light')}</div>
    ${example?`<p class="sample14">${t('Exemple fictif · Contrôle qualité sur deux semaines','Example data · Two weekly quality reviews')}</p>`:''}
    ${!example&&state.title?`<p><b>${esc(state.title)}</b>${state.plan?' · '+esc(state.plan):''}</p>`:''}
    ${result?insight(r):editor()}
    ${!example&&(active().length||result||paste)?`<div class="new14">${click('fresh',t('Nouvelle comparaison','New comparison'),'text','add')}</div>`:''}
    ${example?'':archive()}</div>`
   const host=main.querySelector('.measure14')
   host.oninput=e=>{
     const f=e.target
     if(f.dataset.key){state.rows[+f.dataset.row][f.dataset.key]=f.value;$('#impactError').textContent=''}
     if(f.id==='measureTitle')state.title=f.value
     if(f.id==='measurePlan')state.plan=f.value
     if(f.matches('#importBox14 textarea'))paste=f.value
   }
   const form=$('#impactForm')
   if(form){
    form.onsubmit=e=>{
     e.preventDefault()
     if(paste.trim())return error(t('Lisez les lignes collées ou annulez le collage.','Read the pasted rows or cancel the paste first.'))
     const check=impact(active(),lang(),state.higher)
     if(!check.ok)return error(check.errors[0])
     previousRows=null;state.rows=check.rows.map(cleanRow);result=true;state.ai='';render();goTo('#impactResult')
    }
    $('#impactFile').onchange=e=>{const file=e.target.files[0];if(file)load(file)}
    form.ondrop=e=>{if(e.dataTransfer?.files.length){e.preventDefault();load(e.dataTransfer.files[0])}}
   }
   host.onclick=e=>{
    const button=e.target.closest('[data-measure]')
    if(!button)return
    const a=button.dataset.measure,x=records().find(r=>r.id===button.closest('[data-item]')?.dataset.item)
    if(a==='fresh'){
      if(button.dataset.confirm!=='yes'){
        button.textContent=t('Effacer la saisie et recommencer','Clear current entries and start again');button.dataset.confirm='yes';return
      }
      reset();render();scrollTo(0,0);return
    }
    if(a==='own')return enter('impact')
    if(a==='example')return enter('impact-sample')
    if(a==='file')return $('#impactFile').click()
    if(a==='paste'||a==='cancelpaste'){
     const box=$('#importBox14')
     if(a==='cancelpaste'){paste='';box.querySelector('textarea').value='';box.hidden=true}
     else{box.hidden=false;box.querySelector('textarea').focus()}
     return
    }
    if(a==='parse')return load()
    if(a==='undo-import'&&previousRows){state=previousRows;previousRows=null;render();return}
    if(a==='review')return preview(r)
    if(a==='cancel-ai'){stop();$('#ai14').replaceChildren();return}
    if(a==='send-ai')return send()
    if(a==='export')return output(impactReport(state,r,lang()))
    if(a==='document')return ctx.document(impactReport(state,r,lang()))
    if(a==='project')return saveReport(impactReport(state,r,lang()))
    if(a==='edit'){state.ai='';result=null;render();return goTo('#rows14 input')}
    if(a==='lower'||a==='higher'){state.higher=a==='higher';render();return $('[data-measure='+a+']').focus({preventScroll:true})}
    if(a==='add'){
      if(state.rows.length>=100)return error(t('100 groupes au maximum.','Up to 100 groups.'))
      state.rows.push(cleanRow());render();return $('#rows14 .group14:last-child input').focus()
    }
    if(a==='remove'){
      state.rows.splice(+button.dataset.index,1)
      if(!state.rows.length)state.rows=[cleanRow()]
      render();return
    }
    if(a==='next'){state.rows=nextRows(state.rows);state.baseline=true;result=null;state.ai='';render();return goTo('[data-key="after"]')}
    if(a==='save'){
      const list=records(),entry={id:crypto.randomUUID(),time:Date.now(),title:name(),higher:state.higher,rows:state.rows.map(cleanRow),plan:state.plan.trim(),ai:state.ai}
      if(!persist([entry,...list]))return note(t('Stockage local indisponible. Exportez le bilan.','Storage unavailable. Export the report.'))
      render();note(t('Relevé enregistré sur cet appareil.','Snapshot saved on this device.'));return
    }
    if(a==='delete'&&x){
     if(persist(records().filter(v=>v.id!==x.id))){undo=x;render()}else note(t('Suppression impossible.','Cannot remove.'))
     return
    }
    if(a==='undo'&&undo){if(persist([undo,...records()])){undo=null;render()}return}
    if((a==='restore'||a==='continue')&&x){
     if(!result&&(active().length||paste)&&button.dataset.confirm!=='yes'){
       button.textContent=t('Remplacer la saisie','Replace current entries')
       button.dataset.confirm='yes';return
     }
     restore(x,a==='continue');render();scrollTo(0,0)
    }
   }
 }
 async function load(file){
   const form=$('#impactForm')
   if(!form||form.ariaBusy==='true')return
   form.ariaBusy='true'
   try{
    const ref=state.baseline?state.rows:[]
    const rows=file?await readCounts(file,lang(),ref):await readPaste(paste,lang(),ref)
    if(!form.isConnected)return
    const existing=typeof rows.traceHigher==='boolean'
    previousRows=active().length?{...state}:null
    state=existing?{...fresh(),higher:rows.traceHigher,rows,sample:example}:{...state,rows}
    paste='';render()
    note(existing?t('Bilan reconnu. Seuls les groupes et les chiffres sont repris.','Review detected. Only group labels and counts were imported.'):t('Lignes importées. Vérifiez les colonnes avant de valider.','Imported. Check the columns before confirming.'))
   }catch(e){if(form.isConnected)error(e.message)}
   finally{form.ariaBusy='false';if(form.isConnected)$('#impactFile').value=''}
 }
 function preview(r){
   stop()
   pending=analysisRequest(r,state.higher,lang())
   const panel=$('#ai14')
   panel.innerHTML=`<h3>${t('Vérifier avant envoi','Review before sending')}</h3><p>${t('GPT-OSS 120B sur Cloudflare recevra uniquement ces chiffres et cette question. Les groupes sont renommés dans l’ordre du tableau.','GPT-OSS 120B on Cloudflare will receive just these figures and question. Groups are relabelled in table order.')}</p>
   <p>${esc(pending.question)}</p><p>${esc(pending.proof)}</p><div class="op14">${click('send-ai',t('Envoyer à l’IA','Send to AI'),'primary')}${click('cancel-ai',t('Annuler','Cancel'),'light')}</div>`
   panel.scrollIntoView({block:'nearest'})
 }
 async function send(){
  if(!pending||request)return
  const body=pending;pending=null
  const node=$('#ai14'),ctrl=request=new AbortController()
  node.innerHTML=`<div role="status">${t('Analyse en cours…','Analysing…')} ${click('cancel-ai',t('Annuler','Cancel'),'text')}</div>`
  const timer=setTimeout(()=>ctrl.abort(),75000)
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal,body:JSON.stringify(body)})
   const json=await response.json()
   if(!response.ok||!json.answer||json.truncated)throw Error('response')
   if(!node.isConnected||request!==ctrl)return
   const advice=json.answer.trim().slice(0,2000).replace(/\bG([1-9]\d{0,2})\b/g,(label,n)=>{
     const group=state.rows[Number(n)-1]?.name
     return group?'«\u00a0'+group+'\u00a0»':label
   }).slice(0,2400)
   state.ai=advice
   node.innerHTML=`<h3>${t('Piste de vérification de l’IA','AI review suggestion')}</h3><p>${esc(advice)}</p>`
  }catch{if(node.isConnected&&request===ctrl)node.textContent=t('IA indisponible. Vos calculs locaux sont conservés. Réessayez plus tard.','AI unavailable. Your local results are preserved. Try again later.')}
  finally{clearTimeout(timer);if(request===ctrl)request=null}
 }
 return {reset,recent,render,enter,stop,has:()=>!!(active().length||paste||personal)}
}
