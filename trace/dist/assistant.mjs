import {recognize} from './ocr.mjs'
import {calc,asTable,picture} from './context.mjs'
import {brief} from './brief.mjs'
const endpoint='https://trace-analysis.rayanbraccio.workers.dev/analyse'
const $=q=>document.querySelector(q)

export function createAssistant({t,lang,esc,bt,ic,sq,brow,modal,note,refresh,paste,toTable,hasTables,controls}){
  let draft='',attachments=[],thread=[],working=null,contextOn=true,issue='',ocr=null,live=null
  const examples=()=>[
    [t('Prioriser','Prioritise'),t('J’ai 120 tickets en attente. L’équipe en traite 30 par jour et en reçoit 20. Que prioriser ?','We have 120 tickets pending. We handle 30 per day and receive 20. What should we prioritise?')],
    [t('Comparer','Compare'),t('Notre chiffre d’affaires est passé de 120 000 € à 96 000 €. Comment expliquer cette baisse sans tirer de conclusion hâtive ?','Revenue fell from €120,000 to €96,000. What should I check before drawing conclusions?')],
    [t('Rédiger un bilan','Draft an update'),t('Sur 200 commandes, 18 sont en retard. Rédige un point pour mon équipe et propose deux actions pour demain.','Of 200 orders, 18 are late. Write a team update and suggest two actions for tomorrow.')]
  ]
  function remove(a){
    if(!a)return
    if(ocr?.item===a)ocr.control.abort()
    if(a.url)URL.revokeObjectURL(a.url)
    attachments=attachments.filter(x=>x!==a)
  }
  function reset(){
    working?.abort();working=null
    attachments.slice().forEach(remove);draft='';issue='';thread=[];live=null;contextOn=true
  }
  const sources=()=>attachments.map(x=>x.text.trim()).filter(Boolean).join('\n\n')
  const history=()=>contextOn?thread.filter(x=>x.online).slice(-2).map(x=>[x.q,x.src.slice(0,1600),x.answer.slice(0,1600)].join('\n')).join('\n\n').slice(-4000):''
  const busy=()=>attachments.some(x=>x.pending)||!!working
  function cards(){
    return attachments.map((a,i)=>`<article class="attachment">
      <div class="line"><strong>${ic(a.file?'photo':'other')}${esc(a.name)}</strong>${sq('detach:'+i,'close',t('Retirer','Remove'))}</div>
      <div class="scan ${!a.url?'no-img':''}">${a.url?bt('zoom:'+i,`<img src="${a.url}" alt="${esc(a.name)}">`,'','thumb',`aria-label="${t('Agrandir l’image','Enlarge image')}"`):''}
      <div>${a.pending?`<span class="hint" role="status">${t('Lecture sur cet appareil…','Reading on this device…')}</span><progress max="1" value="${a.p}" data-progress="${i}"></progress>`:`<label class="ocr-label">${a.file?t('Texte détecté · vérifiez les chiffres','Detected text · verify numbers'):t('Synthèse modifiable','Editable summary')}
      <textarea data-content="${i}" maxlength="14000" rows="4" placeholder="${t('Ajoutez ou corrigez le texte ici','Add or correct text here')}">${esc(a.text)}</textarea></label>
      ${a.warning?`<div class="issue">${esc(a.warning)}</div>`:''}`}</div></div>
      ${a.file&&!a.pending?`<div class="line pic-options"><label class="inline"><input type="checkbox" data-visual="${i}" ${a.visual?'checked':''}>${t('Joindre aussi le visuel à l’IA','Also send the visual to AI')}</label>${bt('convert:'+i,t('Créer un tableau','Create a table'),'','text')}</div>`:''}
      </article>`).join('')
  }
  function renderContent(text){
    const inline=x=>esc(x).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>')
    return text.split(/\n/).map(x=>x.trim()).filter(Boolean).map(x=>{
      if(/^#{1,4} /.test(x))return '<h3>'+inline(x.replace(/^#+ /,''))+'</h3>'
      if(/^[-*•] /.test(x))return '<p class="item">'+inline(x.slice(2))+'</p>'
      return '<p>'+inline(x)+'</p>'
    }).join('')
  }
  function answer(x,i){
    return `<article id="turn-${i}" class="response" tabindex="-1">
    <div class="asked">${esc(x.q||t('Analyser les éléments joints','Analyse the attachments'))}
    ${x.src?`<details><summary>${t('Sources utilisées','Sources used')}</summary><p>${esc(x.src)}</p></details>`:''}
    ${x.picture?`<small>${t('Image incluse','Image included')}</small>`:''}</div>
    <div class="line">${brow(x.online?'Gemma 4 · Cloudflare AI':t('Analyse locale','On-device analysis'))}${bt('copyreply:'+i,t('Copier','Copy'),'copy','small')}</div>
    ${x.proof?`<aside class="proof"><strong>${t('Calcul local','Local calculation')}</strong><p>${esc(x.proof)}</p></aside>`:''}
    <div class="prose">${renderContent(x.answer)}</div>
    ${x.truncated?`<p class="issue">${t('Réponse écourtée. Demandez une version plus courte.','Shortened response. Request a more concise version.')}</p>`:''}
    </article>`
  }
  function composer(){
    return `<section id="drop" class="composer">
      <label for="prompt">${thread.length?t('Poursuivre l’analyse','Continue the analysis'):t('Votre question','Your question')}</label>
      <textarea id="prompt" rows="3" maxlength="6000" placeholder="${t('Ex. Mon équipe a 120 tickets en attente, en traite 30 par jour et en reçoit 20. Quand aura-t-on rattrapé le retard ?','E.g. 120 tickets pending, 30 closed per day, 20 new per day. When will we catch up?')}">${esc(draft)}</textarea>
      <div id="attached">${cards()}</div>
      <div class="line attachrow">${bt('upload',t('Joindre un fichier','Attach file'),'clip','attach')}${bt('paste',t('Coller un tableau','Paste a table'),'copy','small')}</div>
      <div class="hint formats">${t('Excel, CSV, TSV, PNG, JPG ou WebP · 12 Mo max.','Excel, CSV, TSV, PNG, JPG or WebP · 12 MB max.')}</div>
      ${thread.some(x=>x.online)?`<label class="inline context-check"><input id="useContext" type="checkbox" ${contextOn?'checked':''}>${t('Inclure les derniers échanges en ligne','Include recent online exchanges')}</label>`:''}
      <div id="assistIssue" class="issue" role="alert">${esc(issue)}</div>
      <div class="line sendrow">${working?`<span role="status" class="inline"><i class="spin"></i> ${t('Analyse en cours…','Analysing…')}</span>${bt('cancel-ai',t('Annuler','Cancel'),'close','light')}`:`${bt('send',t('Analyser avec l’IA','Analyse with AI'),'ai','primary',busy()?'disabled':'')}${bt('local',t('Analyse locale','On-device analysis'),'lock','local-btn',busy()?'disabled':'')}`}</div>
    </section>
    ${hasTables()?bt('setup',t('Reprendre l’enquête sur mes tableaux','Resume my table investigation'),'search','link'):''}
    ${!thread.length?`<div class="examples"><span>${t('Exemples','Examples')}</span>${examples().map(([l],i)=>bt('example:'+i,l,'','ex')).join('')}</div>`:''}
    ${bt('privacy',t('Envoi à Cloudflare uniquement après confirmation.','Sent to Cloudflare only after confirmation.'),'lock','small safe')}`
  }
  function home(){
    return thread.length?`<div class="wrap conversation"><div class="line"><h1>${t('Votre <em>analyse.</em>','Your <em>analysis.</em>')}</h1>${bt('newchat',t('Nouvelle question','New question'),'add','light')}</div>${thread.map(answer).join('')}${composer()}</div>`:
    `<div class="hero"><div class="wrap"><div class="intro">${brow(t('Assistant d’analyse','Analysis assistant'))}
    <h1>${t('On fait <em>le point ?</em>','What’s <em>next?</em>')}</h1>
    <p class="lead">${t('Décrivez une situation, avec ou sans fichier. Trace vous aide à vérifier les chiffres et à choisir la prochaine action.','Describe a situation, with or without a file. Trace helps you check the numbers and decide what to do next.')}</p>
    ${composer()}</div><div class="art" aria-hidden="true"><div class="dots"></div><canvas id="globe"></canvas></div></div></div>${controls()}`
  }
  function status(msg){
    issue=msg
    if($('#assistIssue'))$('#assistIssue').textContent=msg
  }
  function redraw(){
    const area=$('#attached')
    if(!area)return
    area.innerHTML=cards()
    for(const a of ['send','local']){const el=$('[data-act="'+a+'"]');if(el)el.disabled=busy()}
  }
  async function readNext(){
    if(ocr)return
    const a=attachments.find(a=>a.pending)
    if(!a)return
    const control=new AbortController()
    ocr={item:a,control}
    try{
      const data=await recognize(a.file,lang(),p=>{
        a.p=p
        const progress=$('[data-progress="'+attachments.indexOf(a)+'"]')
        if(progress)progress.value=p
      },control.signal)
      a.text=data.text.slice(0,14000)
      if(!a.text)a.warning=t('Aucun texte lisible. Vous pouvez joindre le visuel à l’IA.','No text found. You can send the visual to AI.')
      else if(data.text.length>14000)a.warning=t('Texte limité à 14 000 caractères. Recadrez la capture.','Text limited to 14,000 characters. Crop the screenshot.')
      else if(data.confidence<65)a.warning=t('Lecture incertaine. Corrigez le texte avant de continuer.','Low confidence. Check the text before continuing.')
    }catch(e){if(!control.signal.aborted)a.warning=e.message||t('Lecture impossible.','Cannot read image.')}
    finally{a.pending=false;ocr=null;redraw();readNext()}
  }
  function attach(images=[],summary='',suggested=''){
    if(working)return note(t('Attendez la fin de l’analyse.','Wait for the analysis to finish.'))
    let notices=[]
    for(const f of images){
      if(f.size>12582912||!f.size||attachments.filter(x=>x.file).length>=4){
        notices.push(t('Ajoutez jusqu’à 4 images de 12 Mo maximum.','Add up to 4 images of 12 MB each.'));continue
      }
      attachments.push({name:f.name,file:f,url:URL.createObjectURL(f),pending:true,text:'',p:0,visual:false})
    }
    if(summary){
      attachments=attachments.filter(a=>a.file)
      attachments.push({name:t('Chiffres du tableau','Table figures'),text:summary.slice(0,14000)})
    }
    if(!draft.trim())draft=suggested
    issue=notices.join(' ');refresh()
    $('#drop').scrollIntoView({block:'center'});readNext()
  }
  function confirm(){
    const q=draft.trim(),src=sources(),pic=attachments.find(a=>a.visual)
    if(!q&&!src&&!pic){status(t('Écrivez votre question ou ajoutez une source lisible.','Enter a question or a readable source.'));$('#prompt').focus();return}
    const {proof}=calc([q,src].join('\n'),lang())
    const data={lang:lang(),question:q,transcript:src,history:history(),proof}
    if(new TextEncoder().encode(JSON.stringify(data)).length>17300){
      status(t('Texte trop long pour l’IA. Réduisez le texte ou désactivez les derniers échanges.','Too much text. Shorten it or turn off conversation history.'));return
    }
    live={data,pic}
    const block=(name,body)=>body?`<details><summary>${name}</summary><p>${esc(body)}</p></details>`:''
    modal(t('Envoyer à l’IA ?','Send to AI?'),`<div class="explain confirm"><p>${t('Gemma 4 sur Cloudflare recevra uniquement les éléments ci-dessous. Retirez les informations confidentielles avant l’envoi.','Gemma 4 on Cloudflare will receive only the items below. Remove confidential information before sending.')}</p>
      ${block(t('Votre question','Your question'),q)}${block(t('Texte joint','Attached text'),src)}${block(t('Calcul local','Local calculation'),proof)}${block(t('Contexte récent','Recent context'),data.history)}
      ${pic?`<p>${t('Visuel inclus','Visual included')}</p><img src="${pic.url}" alt="${esc(pic.name)}">`:`<p class="hint">${t('Aucune image ni aucun classeur ne sera envoyé.','No image or workbook will be sent.')}</p>`}
      <div class="end">${bt('close',t('Modifier','Edit'),'edit','light')}${bt('confirm-ai',t('Envoyer et analyser','Send and analyse'),'ai','primary')}</div></div>`)
  }
  function addTurn(item){
    thread.push(item)
    if(thread.length>10)thread.shift()
    attachments.slice().forEach(remove);draft='';issue='';live=null;working=null
    refresh();const turn=$('#turn-'+(thread.length-1))
    turn.focus({preventScroll:true});turn.scrollIntoView({block:'start'})
  }
  async function send(){
    if(!live||working)return
    const {pic,data}=live
    live=null
    const controller=new AbortController()
    working=controller
    issue='';refresh();$('#drop').scrollIntoView({block:'center'})
    const timeout=setTimeout(()=>controller.abort(),45000)
    let err
    try{
      if(pic){
        try{data.image=await picture(pic.file)}catch{throw Error('pic')}
      }
      const result=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'})
      const json=await result.json()
      if(!result.ok)throw Error(json.error||String(result.status))
      if(!json.answer||typeof json.answer!=='string')throw Error('empty')
      if(controller===working)addTurn({online:true,q:data.question,src:data.transcript,picture:!!pic,proof:data.proof,answer:json.answer,truncated:json.truncated})
    }catch(e){
      err=({day:t('Quota quotidien atteint.','Daily quota reached.'),minute:t('Trop de demandes. Réessayez dans une minute.','Too many requests. Retry in a minute.'),pic:t('Image illisible. Recadrez-la.','Cannot read image. Try cropping it.'),'422':t('Réduisez le texte ou la taille de l’image.','Shorten the text or reduce the image size.')})[e.message]||t('IA en ligne indisponible. Réessayez ou choisissez l’analyse locale.','Online AI unavailable. Retry or use on-device analysis.')
    }finally{
      clearTimeout(timeout)
      if(working===controller){working=null;issue=err||'';refresh();$('#drop').scrollIntoView({block:'center'})}
    }
  }
  function local(){
    const q=draft.trim(),src=sources()
    if(!q&&!src){status(t('Pour une analyse locale, saisissez une question ou du texte.','Enter a question or text for local analysis.'));$('#prompt').focus();return}
    const full=[q,src].join('\n')
    let b=brief(full,lang())
    if(thread.length&&!src&&['Préciser la demande','Clarify the request'].includes(b.title)&&!thread.at(-1).online)b=brief([thread.at(-1).q,thread.at(-1).src,full].join('\n'),lang())
    const msg=[b.summary,...b.facts,'## '+t('Prochaine étape','Next step'),...b.actions,...b.questions].join('\n')
    addTurn({q,src,online:false,answer:msg})
  }
  function dispatch(a,x){
    const item=attachments[+x]
    switch(a){
      case 'send':if(!busy())confirm();break
      case 'local':if(!busy())local();break
      case 'confirm-ai':send();break
      case 'cancel-ai':working?.abort();working=null;refresh();break
      case 'newchat':reset();refresh();$('#prompt').focus();break
      case 'detach':remove(item);redraw();break
      case 'zoom':modal(item.name,`<img class="enlarged" src="${item.url}" alt="${esc(item.name)}">`,true);break
      case 'convert':paste(asTable(item.text)||item.text);break
      case 'example':
        if(draft.trim()&&!examples().some(([,s])=>s===draft)){note(t('Videz le texte pour essayer un exemple.','Clear your text to try an example.'));break}
        draft=examples()[+x][1];$('#prompt').value=draft;$('#prompt').focus();status('');break
      case 'copyreply':{
        const r=thread[+x],v=[r.proof,r.answer].filter(Boolean).join('\n\n').replace(/^#{1,4} /gm,'').replaceAll('**','')
        ;(async()=>{try{await navigator.clipboard.writeText(v);note(t('Réponse copiée','Answer copied'))}catch{modal(t('Copier le texte','Copy text'),`<div class="paste"><textarea readonly rows="10">${esc(v)}</textarea></div>`);$('#dialog textarea').select()}})()
        break
      }
      default:return false
    }
    return true
  }
  document.addEventListener('input',e=>{
    const f=e.target
    if(f.id==='prompt'){draft=f.value;status('')}
    if(f.dataset.content!=null){attachments[+f.dataset.content].text=f.value;status('')}
    if(f.id==='useContext')contextOn=f.checked
    if(f.dataset.visual!=null){
      attachments.forEach((v,i)=>v.visual=(i===+f.dataset.visual&&f.checked))
      document.querySelectorAll('[data-visual]').forEach(x=>x.checked=attachments[+x.dataset.visual].visual)
      if(f.checked&&attachments.filter(a=>a.file).length>1)note(t('Un seul visuel à la fois. Le texte des autres images reste inclus.','One visual at a time. Text from other images stays included.'))
    }
  })
  document.addEventListener('keydown',e=>{if(e.target.id==='prompt'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(!busy())confirm()}})
  function lock(){
    if(!working)return
    document.querySelectorAll('#drop button:not([data-act=cancel-ai]), #drop textarea,#drop input').forEach(x=>x.disabled=true)
  }
  return {home,lock,dispatch,attach,reset,draft:()=>draft,has:()=>!!(thread.length||attachments.length||draft),pending:()=>!!working}
}
