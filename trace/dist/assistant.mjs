import {extraction,transcription,visualEditor,imageInstruction} from './image-review.mjs'
import {modePanel,modes,restoredMode,recommendation,modeHint} from './modes.mjs'
import {reviewInstruction} from './second-read.mjs'
import {mixView,changeMix} from './mix-view.mjs'
import {runReading} from './reading.mjs'
import {shell} from './surface.mjs'
import {historyUI} from './history.mjs'
import {recognize} from './ocr.mjs'
import {analyseTurn,prepareReview,estimate,trialResult,trialText} from './guidance.mjs'
import {asTable,picture} from './context.mjs'
import {brief} from './brief.mjs'
const $=q=>document.querySelector(q)

export function createAssistant({studio,projectUI,track,t,lang,esc,bt,ic,sq,brow,modal,note,refresh,visible=()=>true,paste,toTable,hasTables,controls}){
  let draft='',attachments=[],thread=[],working=null,contextOn=true,issue='',ocr=null,live=null
  let fallback=null,cross=null,mode='auto',second=false,masked=false,deferred=false,hintTimer
  const journal=historyUI({t,lang,esc,bt,ic,sq,modal,note,clear:reset,current:()=>thread,blocked:busy,unfinished:()=>!!draft.trim()||!!attachments.length,
    open:items=>{
      thread=items;contextOn=true;mode=restoredMode(items.at(-1))
      refresh()
      if(items.length)$('#turn-'+(items.length-1)).scrollIntoView({block:'start'})
      else $('#prompt').focus()
    }})
  const examples=()=>[
    [t('Objectif atteint malgré des données manquantes ?','Did we reach our target with missing data?'),t('18 comptes au total. 12 actifs, 4 bloqués et 2 absents du fichier. Notre objectif est de 75 % de comptes actifs. Peut-on conclure ?','18 accounts in total. 12 active, 4 blocked and 2 missing. Our target is 75% active accounts. Can we conclude?')],
    [t('La qualité a-t-elle progressé ?','Did quality improve?'),t('La qualité progresse-t-elle ?\nDossiers simples : 38/40 puis 135/150\nDossiers complexes : 42/60 puis 30/50','Is quality improving?\nSimple cases: 38/40 then 135/150\nComplex cases: 42/60 then 30/50')],
    [t('Quand les 120 tickets seront-ils traités ?','When will we clear 120 tickets?'),t('Nous avons 120 tickets en attente. L’équipe en traite 30 par jour et en reçoit 20. Peut-on tout finir en 5 jours ?','We have 120 tickets pending. We handle 30 and receive 20 per day. Can we finish in 5 days?')],
    [t('Pourquoi les ventes ont-elles baissé ?','Why did sales fall?'),t('Notre chiffre d’affaires est passé de 120 000 € à 96 000 €. Comment expliquer cette baisse sans tirer de conclusion hâtive ?','Revenue fell from €120,000 to €96,000. What should I check before drawing conclusions?')],
    [t('Résumer les retards de livraison','Summarise late deliveries'),t('Sur 200 commandes, 18 sont en retard. Rédige un point pour mon équipe et propose deux actions pour demain.','Of 200 orders, 18 are late. Write a team update and suggest two actions for tomorrow.')]
  ]
  function renderReply(x){
    if(!x.dual||x.visualReview)return renderContent(x.answer)
    const parts=x.answer.split(/\n\n## (?:Première lecture|First assessment) · Gemma 4\n\n/)
    if(parts.length!==2)return renderContent(x.answer)
    return renderContent(parts[0])+`<details class="first18"><summary>${t('Voir la première lecture de Gemma 4','See the first assessment from Gemma 4')}</summary>${renderContent(parts[1])}</details>`
  }
  function remove(a){
    if(!a)return
    if(ocr?.item===a)ocr.control.abort()
    if(a.url)URL.revokeObjectURL(a.url)
    attachments=attachments.filter(x=>x!==a)
  }
  function reset(){
    journal.reset();fallback=null;cross=null;mode='auto';second=false;working?.abort();working=null
    attachments.slice().forEach(remove);draft='';issue='';thread=[];live=null;contextOn=true
  }
  const sources=()=>attachments.map(x=>(cross?.pic===x?cross.text:x.text).trim()).filter(Boolean).join('\n\n')
  const history=()=>contextOn?thread.filter(x=>x.online).slice(-2).map(x=>[x.q,x.src.slice(0,1600),x.answer.slice(0,1600)].join('\n')).join('\n\n').slice(-4000):''
  function busy(){return attachments.some(x=>x.pending)||!!working}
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
  function trial(s,i){
    if(!estimate(s,s?.processed)||i!==thread.length-1)return ''
    return `<div class="trial13">
      <label for="rate13">${t('Tester une autre cadence','Try a different pace')}</label>
      <div><input id="rate13" inputmode="numeric" type="number" min="0" max="1000000000" step="1" value="${s.processed}" aria-describedby="unit13"><span id="unit13">${t('traités par jour','processed daily')}</span>
      ${bt('trial13',t('Reprendre ces chiffres','Use these figures'),'','small')}</div>
      <output for="rate13" id="result13">${trialResult(s,s.processed,t)}</output>
      ${s.days<=365&&track?bt('to-pace',t('Suivre cette charge','Track this workload'),'trend','light'):''}</div>`
  }
  function answer(x,i){
    return `<article id="turn-${i}" class="response" tabindex="-1">
    <div class="asked">${esc(x.q||t('Analyser les éléments joints','Analyse the attachments'))}
    ${x.src?`<section class="dataReview"><h3>${t('Sources utilisées','Sources used')}</h3><p>${esc(x.src)}</p></section>`:''}
    ${x.restored?`<small>${t('Échange restauré · sans les pièces jointes','Restored chat · attachments excluded')}</small>`:''}${x.picture&&!x.restored?`<small>${t('Image incluse','Image included')}</small>`:''}</div>
    <div class="line">${brow(x.online?(x.visualReview?t('Gemma 4 · Capture relue par vous · GPT-OSS 120B','Gemma 4 · Transcript checked by you · GPT-OSS 120B'):x.dual?t('Double lecture','Double read'):x.review?t('Contre-analyse','Decision review')+' · GPT-OSS 120B':x.deep?'GPT-OSS 120B':'Gemma 4'):t('Analyse locale','On-device analysis'))}<time class="hint">${esc(new Date(x.at).toLocaleString(lang(),{dateStyle:'short',timeStyle:'short'}))}</time>${bt('copyreply:'+i,t('Copier','Copy'),'copy','small')}</div>
    ${mixView(x,i,lang(),esc)}
    ${x.proof?`<aside class="proof"><strong>${t('Calcul local','Local calculation')}</strong><p>${esc(x.proof)}</p></aside>`:''}
    <div class="prose">${renderReply(x)}</div>
    ${x.truncated?`<p class="issue">${t('Réponse écourtée. Demandez une version plus courte.','Shortened response. Request a more concise version.')}</p>`:''}
    ${trial(x.scenario,i)}
    <div class="replyTools">${bt('savereply:'+i,t('Enregistrer dans un projet','Save to a project'),'folder','light')}${bt('exportreply:'+i,t('Exporter la réponse','Export answer'),'download','light')}</div>
    <div class="quick13"><span>${t('Télécharger','Download')}</span>${[['pdf','PDF'],['xlsx','Excel'],['docx','Word'],['pptx','PowerPoint']].map(([key,name])=>bt('download13:'+i+':'+key,name,'','text')).join('')}<span role="status"></span></div>
    </article>`
  }
  function composer(){
    if(cross&&working)return `<section id="drop" class="composer prompt11"><div class="end"><span role="status">${t('Vérification du texte par GPT-OSS 120B…','GPT-OSS 120B is checking the text…')}</span>${bt('cancel-ai',t('Annuler','Cancel'),'close','light')}</div></section>`
    if(cross&&!working)return `<section id="drop" class="composer prompt11">
      ${visualEditor(cross,t,bt,esc)}
      <div id="assistIssue" class="issue" role="alert">${esc(issue)}</div>
      <section class="review13" id="review13" hidden aria-labelledby="reviewTitle13"></section>
    </section><div class="chatInfo minor11">${journal.section()}</div>`
    const dual=mode==='dual',label=modes(t).find(([key])=>key===mode)[1]
    return `<section id="drop" class="composer prompt11">
      <label class="sr" for="prompt">${thread.length?t('Poursuivre l’analyse','Continue the analysis'):t('Votre question','Your question')}</label>
      <textarea id="prompt" rows="2" maxlength="6000" placeholder="${thread.length?t('Posez une question de suivi…','Ask a follow-up question…'):t('Ex. On a 120 tickets en attente. On en traite 30 et on en reçoit 20 par jour. Peut-on finir en 5 jours ?','E.g. We have 120 tickets pending. We handle 30 and receive 20 per day. Can we finish in 5 days?')}">${esc(draft)}</textarea>
      ${!thread.length?`<p class="sourceHint12">${t('Fichier facultatif · Excel, CSV, PDF ou capture d’écran','Optional attachment · Excel, CSV, PDF or screenshot')}</p>`:''}
      <div id="attached">${cards()}</div>
      ${thread.some(x=>x.online)?`<label class="inline context-check"><input id="useContext" type="checkbox" ${contextOn?'checked':''}>${t('Inclure les derniers échanges en ligne','Include recent online exchanges')}</label>`:''}
      <div id="assistIssue" class="issue" role="alert">${esc(issue)}</div>
      ${fallback&&!working?`<aside class="proof fallback18"><strong>${t('Calcul disponible sur cet appareil','Calculation available on device')}</strong><p>${esc(fallback.data.proof)}</p>${bt('fallback18',t('Continuer avec le calcul','Continue with this calculation'),'lock','light')}</aside>`:''}
      <div class="entryBar11">
      <div class="inputs11">${bt('upload',t('Joindre','Attach'),'clip','attach11',`title="PDF, Excel, CSV, TSV, PNG, JPG, WebP · 12 ${t('Mo','MB')}"`)}${bt('paste',t('Coller un tableau','Paste a table'),'table','paste11')}</div>
      <div class="submit11">${working?`<span role="status" class="inline"><i class="spin"></i> ${dual?(second?t('2/2 · Vérification','2/2 · Reviewing'):t('1/2 · Analyse','1/2 · Analysing')):t('Analyse…','Analysing…')}</span>${bt('cancel-ai',t('Annuler','Cancel'),'close','light')}`:`<button id="mode11" type="button" data-act="toggle16" aria-expanded="false" aria-controls="modes16" aria-describedby="modeHint11">${ic('settings')}<span>${label}</span></button>${bt('analyse11',t('Analyser','Analyse'),'ai','primary',busy()?'disabled':'')}`}</div></div>
    ${working?'':modePanel(mode,t,ic)}
    <section class="review13" id="review13" hidden aria-labelledby="reviewTitle13"></section>
    </section>
    <div class="chatInfo minor11">${journal.section()}
    <span id="modeHint11" role="status">${ic('lock')}<span>${currentHint()}</span></span></div>
    ${hasTables()?bt('setup',t('Reprendre le contrôle de mes tableaux','Resume my table check'),'sheet','resume11'):''}`
  }
  function currentHint(){
    return modeHint(mode,t,{question:draft,transcript:sources(),history:history()},!masked&&attachments.some(a=>a.visual))
  }
  function updateHint(data,picture){
    clearTimeout(hintTimer)
    const el=$('#modeHint11 span')
    if(!el)return
    const hint=data?modeHint(mode,t,data,picture):currentHint()
    if(el.textContent!==hint)el.textContent=hint
  }
  function closeModes(focus=false){
    const panel=$('#modes16')
    if(!panel||panel.hidden)return
    panel.hidden=true
    const trigger=$('#mode11')
    trigger.setAttribute('aria-expanded','false')
    if(focus){
      trigger.focus({preventScroll:true})
      // Keep the action row visible when the mobile layout contracts.
      const bounds=trigger.getBoundingClientRect()
      if(bounds.top<135||bounds.bottom>innerHeight-110)trigger.scrollIntoView({block:'center',behavior:'instant'})
    }
  }
  function toggleModes(){
    const panel=$('#modes16')
    if(!panel||working)return
    if(!panel.hidden)return closeModes(true)
    clearReview()
    panel.hidden=false
    $('#mode11').setAttribute('aria-expanded','true')
    panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})
    panel.scrollIntoView({block:'nearest'})
  }
  function switchMode(value){
    const found=modes(t).find(([key])=>key===value)
    if(!found||working)return
    clearReview();mode=value
    const label=$('#mode11 span')
    if(label)label.textContent=found[1]
    document.querySelectorAll('#modes16 [data-act^="mode16:"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.act==='mode16:'+mode)))
    closeModes(true)
    if(!['auto','dual'].includes(mode)&&attachments.some(a=>a.visual)){
      attachments.forEach(a=>a.visual=false);redraw()
      note(t('Seul le texte de la capture sera analysé.','Only the screenshot text will be analysed.'))
    }
    updateHint()
    status('')
  }
  function submit(){
   if(busy()||cross)return
   if($('#paste')){$('#paste textarea').focus();note(t('Ajoutez ou annulez le tableau avant de continuer.','Add or cancel the table first.'));return}
   if(!thread.length&&!draft.trim()&&!attachments.length){
    status(t('Écrivez votre question ou choisissez un exemple.','Type your question or select an example.'))
    $('#prompt').focus()
    return
   }
   closeModes()
   mode==='local'?local():confirm()
  }

  function home(){
    live=null;deferred=false
    return thread.length?`<div class="wrap conversation"><div class="line"><h1>${t('Votre analyse','Your analysis')}</h1>${bt('log-new',t('Nouvelle analyse','New analysis'),'add','light')}</div>${thread.map(answer).join('')}${composer()}</div>`:
    shell({t,bt,ic,composer:composer()})
  }
  function status(msg){
    issue=msg
    if($('#assistIssue'))$('#assistIssue').textContent=msg
  }
  function resizePrompt(){
    const el=$('#prompt')
    if(!el)return
    el.style.height='auto'
    el.style.height=Math.min(el.scrollHeight+3,210)+'px'
  }
  function redraw(){
    clearReview()
    const area=$('#attached')
    if(!area)return
    area.innerHTML=cards();updateHint()
    for(const a of ['analyse11']){const el=$('[data-act="'+a+'"]');if(el)el.disabled=busy()}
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
  function attach(images=[],summary='',suggested='',label=''){
    if(cross)return note(t('Terminez la vérification de la capture.','Finish checking the screenshot first.'))
    if(working)return note(t('Attendez la fin de l’analyse.','Wait for the analysis to finish.'))
    let notices=[]
    for(const f of images){
      if(f.size>12582912||!f.size||attachments.filter(x=>x.file).length>=4){
        notices.push(t('Ajoutez jusqu’à 4 images de 12 Mo maximum.','Add up to 4 images of 12 MB each.'));continue
      }
      attachments.push({name:f.name,file:f,url:URL.createObjectURL(f),pending:true,text:'',p:0,visual:false})
    }
    if(summary){
      if(!label)attachments=attachments.filter(a=>a.file||a.label)
      attachments.push({label,name:label||t('Chiffres du tableau','Table figures'),text:summary.slice(0,14000)})
    }
    if(!draft.trim())draft=suggested
    fallback=null;issue=notices.join(' ');refresh()
    $('#drop').scrollIntoView({block:'center'});readNext()
  }
  function confirm(skipTemplate=false){
    clearReview()
    if(!skipTemplate&&!attachments.length&&studio.request(draft,()=>confirm(true)))return
    const q=draft.trim(),src=sources(),pic=!cross&&!masked&&attachments.find(a=>a.visual)
    if(cross&&!cross.text.trim()){status(t('Complétez le texte à retenir.','Enter the text to keep.'));$('#source18')?.focus();return}
    if(!q&&!src&&!pic&&!attachments.some(a=>a.visual)){status(t('Écrivez votre question ou ajoutez une source lisible.','Enter a question or a readable source.'));$('#prompt').focus();return}
    const previous=contextOn&&thread.at(-1)?.online?thread.at(-1):null
    const dual=mode==='dual'&&!cross,review=mode==='review'
    if(dual&&pic){
      const area=$('#review13')
      if(!area||!visible())return
      const data=extraction(lang())
      live={pic,data,area,extract:true}
      area.innerHTML=`<h2 tabindex="-1" id="reviewTitle13">${t('Lire la capture avec Gemma 4','Read the screenshot with Gemma 4')}</h2>
      <p>${t('Seules cette image réduite et la consigne de lecture partent sur Cloudflare. Vérifiez que l’image ne contient aucune donnée sensible. Vous pourrez corriger le texte et décider ensuite de le transmettre à GPT-OSS 120B.','Only this resized image and the reading instruction go to Cloudflare. Check that the image contains no sensitive information. You can edit the text before deciding whether to send it to GPT-OSS 120B.')}</p>
      <img src="${pic.url}" alt="${esc(pic.name)}">
      <details><summary>${t('Consigne de lecture','Reading instruction')}</summary><p>${esc(data.question)}</p></details>
      <div class="end">${bt('edit13',t('Modifier','Edit'),'edit','light')}${bt('confirm-ai',t('Lire la capture','Read screenshot'),'photo','primary')}</div>`
      area.hidden=false
      $('#reviewTitle13').focus({preventScroll:true});area.scrollIntoView({block:'nearest'})
      return
    }
    if(mode!=='auto'&&pic){status(t('Choisissez « IA auto » ou « Double lecture » pour inclure une image.','Choose Auto AI or Double read to include an image.'));return}
    const request=prepareReview({q,src,lang:lang(),deep:review,review,history:history(),masked,previous})
    if(cross){
      request.data.deep=true
      request.instruction=[request.instruction,imageInstruction(lang(),!!request.data.proof)].filter(Boolean).join(' ')
      request.data.question=[request.question,request.instruction].filter(Boolean).join('\n\n')
    }
    const {data,question,instruction}=request
    const route=mode==='auto'?recommendation(t,data,!!pic):null
    if(route)data.deep=route.deep
    const why=cross?t('Vérification du texte validé, sans image','Checking the approved text without the image'):route?.why||t('Examen des risques','Decision risks')
    updateHint(data,!!pic)
    if(dual&&new TextEncoder().encode(JSON.stringify(data)).length>12800){
      status(t('Pour une double lecture, réduisez le texte ou désactivez les derniers échanges.','For a double read, shorten the text or remove recent exchanges.'));return
    }
    if(new TextEncoder().encode(JSON.stringify(data)).length>17300){
      status(t('Texte trop long pour l’IA. Réduisez le texte ou désactivez les derniers échanges.','Too much text. Shorten it or turn off conversation history.'));return
    }
    const area=$('#review13')
    if(!area||!visible())return
    live={...request,pic,area,dual}
    const block=(name,body)=>body?`<section class="dataReview"><h3>${name}</h3><p>${esc(body)}</p></section>`:''
    area.innerHTML=`<h2 tabindex="-1" id="reviewTitle13">${t('Avant l’envoi','Before sending')}</h2>
      <p>${dual?t('Deux envois sur Cloudflare après votre accord. Gemma 4 analyse votre demande. GPT-OSS 120B reçoit ensuite les mêmes éléments et la première réponse pour la vérifier.','After approval, two requests go to Cloudflare. Gemma 4 analyses the request. GPT-OSS 120B then receives the same inputs and the first answer for review.'):(data.deep?'GPT-OSS 120B':'Gemma 4')+' · '+why+'. '+t('Cloudflare recevra votre demande et les éléments ci-dessous.','Cloudflare will receive your request and the items below.')} ${t('Retirez les informations confidentielles.','Remove confidential information.')}</p>
      <label class="inline"><input type="checkbox" id="mask-request" ${masked?'checked':''}>${t('Masquer les coordonnées et identifiants détectés','Mask detected contact details and IDs')}</label>
      ${masked?`<p class="hint">${t('Image retirée. Vérifiez le masquage, notamment les noms et les chiffres.','Image excluded. Check masking, especially names and numbers.')}</p>`:''}
      ${masked||cross?block(masked?t('Question masquée','Masked question'):t('Question','Question'),question):''}
      ${block(t('Texte joint','Attached text'),data.transcript)}${block(t('Calcul local','Local calculation'),data.proof)}${block(t('Contexte récent','Recent context'),data.history)}
      ${block(t('Consigne d’analyse','Analysis instruction'),instruction)}
      ${dual?block(t('Consigne de vérification','Second review instruction'),reviewInstruction(data.lang)):''}
      ${pic?`<p>${t('Visuel inclus','Visual included')}</p><img src="${pic.url}" alt="${esc(pic.name)}">`:''}
      <div class="end">${bt('edit13',t('Modifier','Edit'),'edit','light')}${data.proof&&!cross&&!masked?bt('keep-proof18',t('Garder le calcul sans envoi','Use calculation without sending'),'lock','light'):''}${bt('confirm-ai',dual?t('Lancer les deux lectures','Run both reads'):t('Envoyer et analyser','Send and analyse'),'ai','primary',!question&&!data.transcript&&!pic?'disabled':'')}</div>`
    area.hidden=false
    $('#reviewTitle13').focus({preventScroll:true})
    area.scrollIntoView({block:'nearest'})
  }
  function clearReview(){
    fallback=null;$('#drop .fallback18')?.remove()
    live=null
    const a=$('#review13')
    if(a){a.hidden=true;a.replaceChildren()}
  }
  function addTurn(item){
    item.at=Date.now();thread.push(item)
    try{journal.save(thread)}catch{note(t('Historique indisponible. Exportez cet échange.','Cannot save. Export this conversation.'))}
    cross=null;fallback=null;attachments.slice().forEach(remove);draft='';issue='';live=null;working=null
    if(!visible()){deferred=true;return}
    refresh();const turn=$('#turn-'+(thread.length-1))
    turn.focus({preventScroll:true});turn.scrollIntoView({block:'start'})
  }
  async function send(){
    if(!live||working||!visible()||live.area!==$('#review13')||live.area.hidden)return
    const {pic,data,question,scenario,guarded,review:isReview,dual:pair,extract}=live
    second=!!cross
    clearReview()
    const controller=new AbortController()
    working=controller
    issue='';refresh();$('#drop').scrollIntoView({block:'center'})
    let err
    try{
      if(pic){
        try{data.image=await picture(pic.file)}catch{throw Error('pic')}
      }
      const response=await runReading({data,review:isReview,guarded,dual:pair},controller.signal,()=>{
        if(controller!==working)return
        second=true
        const caption=$('#drop .submit11 [role=status]')
        if(caption)caption.textContent=t('2/2 · Vérification','2/2 · Reviewing')
      })
      if(controller!==working)return
      if(extract){
        const text=transcription(response)
        if(!text)throw Error('incomplete')
        cross={pic,original:text,text}
        return
      }
      addTurn({online:true,...response,...(cross?{dual:true,visualReview:true}:{}),review:isReview,scenario,q:question,src:data.transcript,picture:!!pic||!!cross,proof:data.proof})
    }catch(e){
      if(controller===working&&!cross&&!pic&&data.proof)fallback={data,scenario,question}
      err=({incomplete:t('Transcription incomplète. Recadrez la capture ou utilisez le texte local.','Incomplete transcript. Crop the screenshot or use local text.'),day:t('Quota quotidien atteint.','Daily quota reached.'),minute:t('Trop de demandes. Réessayez dans une minute.','Too many requests. Retry in a minute.'),pic:t('Image illisible. Recadrez-la.','Cannot read image. Try cropping it.'),'422':t('Réduisez le texte ou la taille de l’image.','Shorten the text or reduce the image size.')})[e.message]||t('IA en ligne indisponible. Réessayez ou choisissez l’analyse locale.','Online AI unavailable. Retry or use on-device analysis.')
    }finally{
      if(working===controller){working=null;issue=err||'';if(!visible()){deferred=true;return}refresh();if(cross){$('#heading18')?.focus({preventScroll:true});$(err?'#assistIssue':'.cross18')?.scrollIntoView({block:'start'})}else $('#drop').scrollIntoView({block:'center'})}
    }
  }
  function local(skipTemplate=false){
    if(!skipTemplate&&!attachments.length&&studio.request(draft,()=>local(true)))return
    const q=draft.trim(),src=sources()
    if(!q&&!src){status(t('Pour une analyse locale, saisissez une question ou du texte.','Enter a question or text for local analysis.'));$('#prompt').focus();return}
    const full=[q,src].join('\n')
    const previous=thread.length&&!thread.at(-1).online?thread.at(-1):null
    let {b,scenario}=analyseTurn(q,src,lang(),previous,false)
    if(thread.length&&!src&&['Préciser la demande','Clarify the request'].includes(b.title)&&!thread.at(-1).online)b=brief([thread.at(-1).q,thread.at(-1).src,full].join('\n'),lang())
    const msg=[b.summary,...b.facts,'## '+t('Prochaine étape','Next step'),...b.actions,...b.questions].join('\n')
    addTurn({q,src,online:false,answer:msg,scenario})
  }
  function dispatch(a,x,y){
    if(a==='back18'&&cross&&!working){
      cross=null;issue='';refresh();$('#drop')?.scrollIntoView({block:'center'});return true
    }
    if(cross&&working&&['trial13','example','toggle16','mode16','analyse11','local'].includes(a))return true
    if(cross&&!working){
      if(a==='zoom18'){modal(cross.pic.name,`<img class="enlarged" src="${cross.pic.url}" alt="${esc(cross.pic.name)}">`,true);return true}
      if(a==='ocr18'||a==='reset18'){
        clearReview();cross.text=a==='ocr18'?cross.pic.text:cross.original
        $('#source18').value=cross.text;$('#source18').focus();status('');return true
      }
      if(a==='local18'||a==='next18'){
        if(!cross.text.trim()){status(t('Complétez le texte à retenir.','Enter the text to keep.'));$('#source18').focus();return true}
        status('')
        if(a==='local18'){mode='local';local(true)}else confirm(true)
        return true
      }
      if(['trial13','example','toggle16','mode16','analyse11','local'].includes(a))return true
    }
    if(a==='download13'){
     const el=$('[data-act="download13:'+x+':'+y+'"]')
     if(el&&thread[+x])studio.quickExport([thread[+x]],y,el)
     return true
    }
    if(a==='to-pace'){
      const value=$('#rate13')?.valueAsNumber,s=thread.at(-1)?.scenario
      if(!estimate(s,value))note(t('Vérifiez la cadence de traitement.','Check your daily pace.'))
      else track(s,value)
      return true
    }
    if(a==='trial13'){
      if(busy())return true
      if(draft.trim()&&!$('#prompt').dataset.trial){$('#prompt').focus();note(t('Terminez votre question avant de reprendre ces chiffres.','Finish your current question first.'));return true}
      const q=trialText(thread.at(-1)?.scenario,$('#rate13').valueAsNumber,t)
      if(!q){$('#rate13').focus();return true}
      clearReview();draft=q;$('#prompt').value=q;$('#prompt').dataset.trial='1';$('#prompt').focus();status('');updateHint()
      return true
    }
    if(a==='savereply'){studio.saveChat([thread[+x]]);return true}
    if(a==='exportreply'){studio.chat([thread[+x]],false);return true}
    if(a==='exportchat'){studio.chat(thread,true);return true}
    if(journal.dispatch(a,x))return true
    const item=attachments[+x]
    switch(a){
      case 'toggle16':toggleModes();break
      case 'mode16':switchMode(x);break
      case 'analyse11':submit();break
      case 'fallback18':
        if(!busy()&&fallback&&visible()){
          const {data,scenario,question}=fallback
          mode='local'
          addTurn({q:question,src:data.transcript,online:false,answer:data.proof,scenario})
        }
        break
      case 'keep-proof18':
        if(!busy()&&live?.data?.proof&&!masked&&!cross&&visible()){
          const {data,scenario,question}=live
          mode='local'
          addTurn({q:question,src:data.transcript,online:false,answer:data.proof,scenario})
        }
        break
      case 'local':if(!busy())local();break
      case 'confirm-ai':send();break
      case 'edit13':clearReview();$(cross?'#source18':'#prompt')?.focus();break
      case 'cancel-ai':working?.abort();working=null;refresh();break
      case 'detach':remove(item);redraw();break
      case 'zoom':modal(item.name,`<img class="enlarged" src="${item.url}" alt="${esc(item.name)}">`,true);break
      case 'convert':paste(asTable(item.text)||item.text);break
      case 'example':
        if(busy())break
        clearReview()
        if(draft.trim()&&!examples().some(([,s])=>s===draft)){note(t('Videz le texte pour essayer un exemple.','Clear your text to try an example.'));break}
        $('#offer13')?.remove();draft=examples()[+x][1];$('#prompt').value=draft;$('#prompt').focus();resizePrompt();status('');updateHint();break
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
    if(f.id==='source18'&&cross){cross.text=f.value;clearReview();status('');return}
    if(f.id==='mask-request'){
      masked=f.checked
      confirm(true)
      $('#mask-request')?.focus()
      return
    }
    if(f.matches('#prompt,[data-content],#useContext,[data-visual]')){
      clearReview();closeModes()
      clearTimeout(hintTimer);hintTimer=setTimeout(()=>updateHint(),180)
    }
    if(f.matches('input[data-split15]'))changeMix(f,lang())
    if(f.id==='rate13'){
      $('#result13').textContent=trialResult(thread.at(-1)?.scenario,f.valueAsNumber,t)
      $('[data-act=trial13]').disabled=!estimate(thread.at(-1)?.scenario,f.valueAsNumber)
    }
    if(f.id==='prompt'){delete f.dataset.trial;draft=f.value;resizePrompt();status('')}
    if(f.dataset.content!=null){attachments[+f.dataset.content].text=f.value;status('')}
    if(f.id==='useContext')contextOn=f.checked
    if(f.dataset.visual!=null){
      if(f.checked&&masked){
        f.checked=false;note(t('Le masquage exclut les images. Décochez-le dans l’aperçu pour joindre un visuel.','Masking excludes images. Turn it off in the preview to attach a visual.'));return
      }
      if(f.checked&&!['auto','dual'].includes(mode)){switchMode('auto');note(t('Image jointe. Gemma 4 lira le visuel.','Image attached. Gemma 4 will read it.'))}
      attachments.forEach((v,i)=>v.visual=(i===+f.dataset.visual&&f.checked))
      document.querySelectorAll('[data-visual]').forEach(x=>x.checked=attachments[+x.dataset.visual].visual)
      updateHint()
      if(f.checked&&attachments.filter(a=>a.file).length>1)note(t('Un seul visuel à la fois. Le texte des autres images reste inclus.','One visual at a time. Text from other images stays included.'))
    }
  })
  document.addEventListener('click',e=>{
    if(!e.target.closest('#modes16,#mode11'))closeModes()
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&$('#modes16:not([hidden])')){e.preventDefault();closeModes(true);return}
    if(e.key==='Escape'&&live&&visible()){clearReview();$(cross?'#source18':'#prompt')?.focus()};if(e.target.id==='prompt'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit()}})
  function lock(){
    journal.status()
    if(!working){if(draft&&!cross)resizePrompt();return}
    document.querySelectorAll('#drop button:not([data-act=cancel-ai]), #drop textarea,#drop input,#drop select').forEach(x=>x.disabled=true)
  }
  return {home,lock,dispatch,attach,reset,clearReview,deferred:()=>deferred,inChat:()=>!!thread.length,draft:()=>draft,has:()=>!!(thread.length||attachments.length||draft),pending:()=>!!working}
}
