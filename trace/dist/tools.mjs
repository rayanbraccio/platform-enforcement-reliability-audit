import {officeLogos} from './office-logos.mjs'
import {make,comparison,dashboard,briefText,action,chatReport,defaultStatus,templateRequest,url} from './reports.mjs'
import {guess} from './data.mjs'
import {parseFile} from './parse.mjs'
import {resolutionCounts,assessmentPanel,bindAssessment} from './reconcile.mjs'
const $=q=>document.querySelector('#dialog '+q)
const saveFile=(blob,name)=>{
 const a=document.createElement('a')
 a.download=name;a.href=URL.createObjectURL(blob)
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
export function tools({document:editDocument,saveReport,t,lang,esc,ic,bt,opt,modal,note,files,attach}){
 const num=x=>typeof x==='number'?x.toLocaleString(lang(),{maximumFractionDigits:2}):x
 const button=(id,label,icon='',cls='light')=>`<button type="button" class="${cls}" id="${id}">${icon?ic(icon):''}${label}</button>`
 const field=(id,label,value,max=100,type='text')=>`<label>${label}<input type="${type}" id="${id}" maxlength="${max}" value="${esc(value)}"></label>`
 const select=(id,label,arr,v)=>`<label>${label}<select id="${id}">${arr.map(([k,a])=>opt(k,a,v)).join('')}</select></label>`
 const err=()=>'<div id="toolError" class="issue" role="alert"></div>'
 const error=s=>{const el=$('#toolError');if(el){el.textContent=s;el.scrollIntoView({block:'nearest'})}}
 const brand=()=>`<a href="${url(lang())}" rel="noopener noreferrer" target="_blank" style="color:var(--blue);font-weight:700">${t('Exporté avec Trace','Exported with Trace')} ↗</a>`
 async function reportFile(format,r,options){
  let blob
  switch(format){
   case 'pdf':blob=await (await import('./report-pdf.mjs')).pdf(r);break
   case 'xlsx':blob=await (await import('./excel.mjs')).excel(r,options);break
   case 'docx':blob=new Blob([(await import('./word.mjs')).buildWord(r)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});break
   case 'pptx':blob=await (await import('./slides.mjs')).slides(r);break
   default:throw Error('format')
  }
  if(!blob?.size)throw Error('empty')
  const title=r.title.replace(/[^\p{L}\d-]+/gu,'-').replace(/^-|-$/g,'').slice(0,65)
  return {blob,name:'Trace-'+title+'-'+r.created.slice(0,10)+'.'+format}
 }
 async function quickExport(items,format,buttonEl){
  if(!buttonEl?.isConnected||buttonEl.disabled)return
  const area=buttonEl.closest('.quick13'),status=area?.querySelector('[role=status]')
  if(!status||area.ariaBusy==='true')return
  const current=()=>area.isConnected&&buttonEl.closest('.quick13')===area&&status.isConnected
  area.ariaBusy='true';buttonEl.disabled=true
  status.textContent=t('Préparation…','Preparing…')
  try{
   if(!items?.length)throw Error('empty')
   const {blob,name}=await reportFile(format,chatReport(items,lang()))
   if(!current())return
   saveFile(blob,name)
   status.textContent=t('Fichier prêt. Consultez vos téléchargements.','File ready. Check your downloads.')
  }catch{
   if(current())status.textContent=t('Création du fichier impossible. Réessayez ou choisissez un autre format.','Could not create the file. Try again or choose another format.')
  }finally{buttonEl.disabled=false;area.ariaBusy='false'}
 }
 async function download(el,format,r,options){
  const area=el.closest('.studio')
  if(area.ariaBusy==='true')return
  const label=el.innerHTML
  area.ariaBusy='true';el.disabled=true;el.innerHTML='<i class="spin"></i> '+t('Préparation…','Preparing…')
  $('#toolError').textContent=''
  try{
   const {blob,name}=await reportFile(format,r,options)
   if(area.isConnected&&document.getElementById('dialog').open){
    saveFile(blob,name)
    area.querySelector('[role=status]').textContent=t('Fichier prêt. Consultez vos téléchargements.','File ready. Check your downloads.')
   }
  }catch(e){if(area.isConnected)error(t('Création impossible. Réduisez la sélection ou réessayez avec un navigateur récent.','Unable to generate. Reduce the selection or retry in a current browser.')+' '+String(e.message).slice(0,140))}
  finally{el.innerHTML=label;el.disabled=false;area.ariaBusy='false'}
 }
 function templates(initial={},continueRequest=null){
  const names={budget:t('Budget et dépenses','Budget and expenses'),schedule:t('Planning','Schedule'),recruitment:t('Suivi des candidatures','Recruitment tracker'),kpi:t('Indicateurs de performance','Performance indicators'),actions:t('Plan d’action','Action plan'),custom:t('Tableau personnalisé','Custom table')}
  const descriptions={budget:t('Comparez le budget prévu et les dépenses réelles.','Compare planned and actual spending.'),schedule:t('Planifiez les tâches, les dates et l’avancement.','Plan tasks, dates and project progress.'),recruitment:t('Suivez les candidats à chaque étape du recrutement.','Track candidates throughout hiring.'),kpi:t('Comparez les résultats à vos objectifs.','Compare results to targets.'),actions:t('Attribuez les actions et suivez leur avancement.','Assign actions and track progress.'),custom:t('Choisissez les colonnes de votre classeur.','Choose your workbook fields.')}
  const key=initial.template||'budget'
  modal(t('Créer un fichier Excel','Create an Excel file'),`<div class="studio">
   ${select('template',t('Modèle','Template'),Object.entries(names),key)}<p class="hint" id="tplDesc"></p>
   <div class="two">${field('workTitle',t('Titre du classeur','Workbook title'),names[key])}<label>${t('Lignes à remplir','Rows to fill')}<input type="number" id="rowCount" min="5" max="500" step="1" value="${Math.max(5,Math.min(initial.count||30,500))}"></label></div>
   <div id="columns">${field('headers',t('Colonnes séparées par une virgule','Comma-separated columns'),initial.headers?.join(', ')||t('Dossier, Responsable, Date, Statut, Notes','Case, Owner, Date, Status, Notes'),500)}</div>
   <p class="hint">${t('Classeur modifiable, créé sur cet appareil sans envoyer votre demande à l’IA.','Editable workbook generated on this device without sending your request to AI.')}</p>
   ${err()}<span role="status"></span>${button('create',t('Télécharger le classeur .xlsx','Download workbook .xlsx'),'download','primary')}${continueRequest?button('continueRequest',t('Analyser ma demande dans le chat','Analyse my request in chat'),'chat','small'):''}</div>`)
  if(continueRequest)$('#continueRequest').onclick=()=>{document.getElementById('dialog').close();continueRequest()}
  const update=()=>{const v=$('#template').value;$('#workTitle').value=names[v];$('#tplDesc').textContent=descriptions[v];$('#columns').hidden=v!=='custom'}
  $('#template').onchange=update;update()
  $('#create').onclick=e=>{
   const template=$('#template').value,count=+$('#rowCount').value,headers=$('#headers').value.split(/[,;|]/).map(s=>s.trim()).filter(Boolean)
   if(template==='custom'&&(headers.length<1||headers.length>20||new Set(headers).size!==headers.length))return error(t('Choisissez de 1 à 20 en-têtes distincts.','Use 1 to 20 unique column names.'))
   if(!Number.isInteger(count)||count<5||count>500)return error(t('Choisissez entre 5 et 500 lignes.','Choose 5 to 500 rows.'))
   download(e.currentTarget,'xlsx',make(lang(),'template',$('#workTitle').value.trim()||names[template],descriptions[template]),{template,count,headers})
  }
 }
 function exportReport(report,back=null,whole=false){
  const r={...report,actions:report.actions.map(a=>({...a}))}
  const actions=r.actions
  const status=t(['À faire','En cours','Bloqué','Terminé'],['To do','In progress','Blocked','Done'])
  const formats=[['pdf','PDF',t('Rapport','Report')],['xlsx','Excel',t('Classeur .xlsx','Workbook .xlsx')],['docx','Word',t('Document .docx','Document .docx')],['pptx','PowerPoint',t('Diapositives .pptx','Slides .pptx')]]
  modal(t('Exporter','Export'),`<div class="studio">
   ${field('title',t('Titre du document','Document title'),r.title)}
   <p class="hint">${esc(r.subtitle)}${r.table?' · '+num(r.table.rows.length)+' '+t('lignes. Excel inclut toute la sélection. PDF et PowerPoint présentent un aperçu du tableau.','rows. Excel includes all selected rows. PDF and PowerPoint preview the table.'):t(' · PowerPoint peut résumer les échanges longs.',' · PowerPoint may shorten long exchanges.')}</p>
   <details class="actionPanel"><summary>${t('Plan d’action','Action plan')} <span id="actCount"></span></summary>
   <p class="hint">${t('Validez ou modifiez les propositions avant de les partager. Les changements restent dans cet export.','Review proposed actions before sharing. Changes apply to this export.')}</p>
   <div id="editActions"></div>${button('addTask',t('Ajouter une action','Add action'),'add','small')}</details>
   <div class="fileTypes">${formats.map(([k,a,b])=>button(k,(officeLogos[k]?'<img class="brandInline" width="32" height="32" src="'+officeLogos[k]+'" alt="">':'<i class="pdfMark" aria-hidden="true">PDF</i>')+`<b>${a}</b><span>${b}</span>`,'','fileType')).join('')}</div>
   <div class="line">${button('editDoc',t('Créer un document','Create document'),'edit','small')}${button('saveWork',t('Enregistrer dans un projet','Save to a project'),'folder','small')}${button('copyBrief',t('Copier le bilan','Copy update'),'copy','small')}${whole?bt('log-text',t('Texte brut .txt','Plain text .txt'),'','small'):''}${back?button('back',t('Retour','Back'),'','small'):''}</div>
   ${err()}<span role="status"></span><footer>${brand()}<span class="hint">${t('Lien inclus dans les quatre formats','Link included in all four formats')}</span></footer></div>`,true)
  const redraw=()=>{
   $('#actCount').textContent='('+actions.length+')'
   $('#editActions').innerHTML=actions.map((a,i)=>`<div class="editTask">
    <label>${t('Action','Task')} ${i+1}<textarea rows="2" data-k="task" data-i="${i}">${esc(a.task)}</textarea></label>
    <div>${[['owner',t('Responsable','Owner'),'text'],['due',t('Échéance','Due'),'date']].map(([k,l,y])=>`<label>${l}<input type="${y}" data-k="${k}" data-i="${i}" value="${esc(a[k])}"></label>`).join('')}
     <label>${t('État','Status')}<select data-i="${i}" data-k="status">${status.map(s=>opt(s,s,a.status)).join('')}</select></label>
     <button type="button" class="square" data-rm="${i}" aria-label="${t('Retirer','Remove')} ${i+1}">${ic('delete')}</button></div></div>`).join('')
  }
  redraw()
  $('#editActions').oninput=e=>{const {i,k}=e.target.dataset;if(k)actions[i][k]=e.target.value}
  $('#editActions').onclick=e=>{const b=e.target.closest('[data-rm]');if(b){actions.splice(+b.dataset.rm,1);redraw()}}
  $('#addTask').onclick=()=>{if(actions.length>=100)return;actions.push(action('',lang()));redraw();$('#editActions .editTask:last-child textarea').focus()}
  const current=()=>({...r,title:$('#title').value.trim()||r.title,actions:actions.filter(a=>a.task.trim()).map(a=>({...a}))})
  for(const [format] of formats)$('#'+format).onclick=e=>download(e.currentTarget,format,current())
  $('#editDoc').onclick=()=>editDocument(current())
  $('#saveWork').onclick=()=>saveReport(current())
  $('#copyBrief').onclick=async()=>{
   const value=briefText(current())
   try{await navigator.clipboard.writeText(value);$('.studio [role=status]').textContent=t('Bilan copié','Update copied')}
   catch{const box=document.createElement('textarea');box.value=value;box.rows=8;box.readOnly=true;$('#copyBrief').after(box);box.select()}
  }
  if(back)$('#back').onclick=back
 }
 function dashboardUI(compare=false){
  const title=compare?t('Comparer deux suivis','Compare snapshots'):t('Tableau de bord','Dashboard')
  const sources=[...files()]
  let maps=[],classes=new Map(),values=[],report,mode='sum',busy=false,target=80
  const sideLabels=compare?[t('Avant','Before'),t('Après','After')]:[t('Tableau','Table')]
  modal(title,`<div class="studio rcTool">
    <p>${compare?t('Choisissez deux relevés, du plus ancien au plus récent. Chacun doit contenir un identifiant et un statut par dossier.','Select two snapshots, oldest first. Each needs a case ID and a status for each case.'):t('Choisissez un tableau. Trace regroupe les lignes par catégorie et calcule les résultats sur votre appareil.','Choose a table. Trace groups rows by category and calculates the results on this device.')}</p>
    <div class="rcImport">
     <label class="light filepick">${ic('upload')}<span id="rcPick"></span><input type="file" id="toolFiles" multiple accept=".csv,.tsv,.xlsx"></label>
     ${button('rcPaste',t('Coller un tableau','Paste a table'),'copy')}
     <span class="hint">Excel, CSV, TSV · ${t('Lecture locale','On device')}</span>
    </div>
    <div id="rcPasteBox" hidden>
      <label>${t('Collez les lignes avec les titres de colonnes','Paste rows including column headers')}
       <textarea id="rcText" rows="4" spellcheck="false" placeholder="${compare?t('ID ; Statut','ID ; Status'):t('Équipe ; Volume','Team ; Volume')}"></textarea>
      </label>
      <div class="actions">${button('rcAdd',t('Ajouter le tableau','Add table'),'add','primary')}${button('rcCancel',t('Annuler','Cancel'),'','text')}</div>
    </div>
    <div id="controls"></div>${err()}<div id="insights" tabindex="-1"></div>
  </div>`,true)
  const area=$('.studio')
  const ready=()=>sources.length>=sideLabels.length
  const match=(i,s)=>{
   const m=guess(s.headers),id=m.id??0
   return {index:i,id,status:m.status??(id===0?1:0),amount:-1,group:m.market??m.status??0}
  }
  function controls(){
   if(!ready()){
    $('#rcPick').textContent=compare?(sources.length?t('Ajouter le deuxième relevé','Add second snapshot'):t('Choisir mes relevés','Choose snapshots')):t('Choisir un fichier','Choose a file')
    $('#controls').innerHTML=!compare?'':sources.length?`<p class="rcSelected">${ic('check')}${t('Premier relevé','First snapshot')} · ${esc(sources[0].source)}</p>`:`<div class="rcSample">${bt('decision',t('Essayer avec des données fictives','Try sample data'),'','text')}</div>`
    return
   }
   $('#rcPick').textContent=t('Ajouter un fichier','Add a file')
   const choices=sources.map((s,i)=>[i,(i+1)+' · '+s.source])
   $('#controls').innerHTML=`<div class="${compare?'two':''}">${sideLabels.map((label,i)=>{
    const m=maps[i]??=match(i,sources[i])
    const cols=sources[m.index].headers.map((h,n)=>[n,h])
    return `<section class="toolSource">${select('source'+i,label,choices,m.index)}
    ${compare?'<div class="rcPair">'+select('id'+i,t('Identifiant','Case ID'),cols,m.id)+select('status'+i,t('Statut','Status'),cols,m.status)+'</div>':select('group'+i,t('Regrouper par','Group by'),cols,m.group)}
    ${select('amount'+i,compare?t('Mesure à comparer (facultatif)','Metric to compare (optional)'):t('Indicateur','Metric'),[[-1,compare?t('Aucune','None'):t('Nombre de lignes','Row count')],...cols],m.amount)}
    ${!compare&&m.amount>=0?select('mode',t('Calcul','Calculation'),[['sum',t('Somme','Sum')],['avg',t('Moyenne','Mean')]],mode):''}</section>`
   }).join('')}</div><div id="statusBox"></div>${compare?button('runCompare',t('Comparer les dossiers','Compare cases'),'compare','primary'):''}`
   for(const [i,m] of maps.entries()){
    const update=e=>{const id=e.target.id;controls();$('#'+id)?.focus({preventScroll:true})}
    $('#source'+i).onchange=e=>{maps[i]=match(+e.target.value,sources[+e.target.value]);update(e)}
    for(const k of compare?['id','status','amount']:['group','amount'])$('#'+k+i).onchange=e=>{m[k]=+e.target.value;update(e)}
   }
   if($('#mode'))$('#mode').onchange=e=>{mode=e.target.value;controls()}
   $('#insights').innerHTML='';$('#toolError').textContent=''
   const sides=maps.map(m=>sources[m.index])
   if(!compare){report=dashboard(sides[0],maps[0].group,maps[0].amount,mode,lang());renderReport();return}
   if(maps[0].index===maps[1].index||maps.some((m,i)=>m.id===m.status||!sides[i].headers[m.status])){
    $('#runCompare').disabled=true;error(t('Choisissez deux tableaux et des colonnes distinctes pour le statut et l’identifiant.','Choose two tables and separate status and ID columns.'));return
   }
   const seen=new Set()
   for(const [i,s] of sides.entries())for(const row of s.rows){const key=row[maps[i].status].trim();if(key)seen.add(key);if(seen.size>100)break}
   if(seen.size>100){$('#runCompare').disabled=true;error(t('Plus de 100 statuts distincts. Vérifiez la colonne de statut.','More than 100 statuses. Check the status column.'));return}
   values=[...seen]
   const opts=[['unknown',t('À vérifier','Review')],['open',t('Ouvert','Open')],['closed',t('Clos','Closed')]]
   $('#statusBox').innerHTML=`<h3>${t('Vérifiez le sens des statuts','Confirm status meanings')}</h3><div class="statusGrid">${values.map((s,i)=>{if(!classes.has(s))classes.set(s,defaultStatus(s));return select('state'+i,esc(s),opts,classes.get(s))}).join('')}</div><p class="hint">${t('Sans statut clair, aucune résolution n’est déduite. Pour un écart chiffré, choisissez deux mesures de même unité.','No resolution is inferred from unclear statuses. To calculate differences, use measures in the same unit.')}</p>`
   $('#statusBox').onchange=e=>{classes.set(values[+e.target.id.slice(5)],e.target.value);$('#insights').innerHTML=''}
   $('#runCompare').onclick=()=>{
    if((maps[0].amount>=0)!==(maps[1].amount>=0))return error(t('Sélectionnez une mesure dans les deux tableaux ou dans aucun.','Choose a metric for both tables or neither.'))
    $('#toolError').textContent=''
    report=comparison(sides,maps,classes,lang())
    renderReport(resolutionCounts(sides,maps,classes))
    $('#insights').focus({preventScroll:true})
    $('#insights').scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   }
  }
  function renderReport(counts){
   const r=report,{headers,rows}=r.table,max=Math.max(1e-8,...r.bars.map(b=>Math.abs(b.value)))
   const filters=r.bars.map((b,i)=>[i,b.label+' ('+b.value+')'])
   const pending=counts?.pending
   if(pending?.size)filters.unshift(['pending',t('Clôtures à vérifier','Uncertain outcomes')+' ('+pending.size+')'])
   const review=counts?assessmentPanel(counts,target,t,button):''
   $('#insights').innerHTML=`${review}<div class="toolKpis">${r.kpis.map(k=>`<div><span>${esc(k.label)}</span><b>${esc(num(k.value))}</b></div>`).join('')}</div>
    <div class="line">${button('output',t('Exporter et planifier','Export and plan'),'download','primary')}${button('keepReport',t('Enregistrer','Save'),'folder','light')}${button('toAi',t('Préparer une synthèse IA','Prepare AI summary'),'ai','light')}</div>
    <p>${esc(r.sections[0].body)}</p>${compare?`<p class="hint">${esc(r.sections[1].body)}</p>`:''}
    <h3>${esc(r.chartTitle)}${!compare&&rows.length>8?' · Top 8':''}</h3>
    ${r.bars.map((x,i)=>`<button class="toolBar" type="button" data-bar="${i}"><span>${esc(x.label)}</span><i><u style="width:${Math.abs(x.value)*100/max}%;background:var(--${x.value<0?'muted':'blue'})"></u></i><b>${num(x.value)}</b></button>`).join('')}
    <div class="two">${compare?select('change',t('Évolution','Change'),[['',t('Toutes','All')],...filters],''):''}${field('find',compare?t('Rechercher un ID','Find an ID'):t('Rechercher un groupe','Find a group'),'',100,'search')}</div>
    <div id="slice"></div><p class="hint">${t('Les filtres ci-dessus servent à explorer le détail. Le rapport couvre tous les résultats.','These filters help explore the details. Reports cover all results.')}</p>`
   if(counts)bindAssessment(counts,r,{$,t,esc,num,lang:lang(),setTarget:n=>target=n})
   let start=0
   function slice(){
    const val=$('#find').value.trim().toLowerCase(),k=$('#change')?.value
    const list=rows.filter(row=>(k==='pending'?pending.has(row[0]):!k||r.bars[+k].label===row[1])&&String(row[0]).toLowerCase().includes(val))
    $('#slice').innerHTML=`<div class="scroll"><table><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${list.slice(start,start+10).map(row=>`<tr>${row.map(s=>`<td>${esc(num(s)??'—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
     <div class="line">${button('previous',t('Précédent','Previous'),'','small')}<span>${list.length?start+1:0}–${Math.min(start+10,list.length)} / ${num(list.length)}</span>${button('nextPage',t('Suivant','Next'),'','small')}</div>`
    $('#previous').disabled=!start;$('#nextPage').disabled=start+10>=list.length
    $('#previous').onclick=()=>{start-=10;slice()}
    $('#nextPage').onclick=()=>{start+=10;slice()}
   }
   const filter=()=>{start=0;slice()}
   $('#find').oninput=filter
   if(compare)$('#change').onchange=filter
   if($('#rcReview'))$('#rcReview').onclick=()=>{
    $('#find').value='';$('#change').value='pending';filter()
    $('#change').focus({preventScroll:true})
    $('#change').closest('.two').scrollIntoView({block:'start'})
   }
   $('#insights').querySelectorAll('[data-bar]').forEach((el,i)=>el.onclick=()=>{
    if(compare)$('#change').value=String(i)
    else $('#find').value=r.bars[i].label
    filter();$('#slice').scrollIntoView({block:'nearest'})
   })
   slice()
   $('#output').onclick=()=>{
    const old=window.scrollY
    exportReport(r,()=>{modal(title,'',true);document.getElementById('dialog').append(area);window.scrollTo(0,old);$('#output').focus({preventScroll:true})})
   }
   $('#keepReport').onclick=()=>saveReport(r)
   $('#toAi').onclick=()=>{
    const value=[...r.sections.map(s=>s.body),r.chartTitle,...r.bars.map(b=>b.label+' · '+num(b.value))].join('\n')
    attach([],value,t('Rédige un bilan pour mon équipe et recommande deux actions sans supposer les causes.','Write an update for my team with two recommended actions. Do not assume causes.'),r.title)
   }
  }
  const uploadControl=$('#toolFiles'),box=$('#rcPasteBox'),toggle=$('#rcPaste'),input=$('#rcText'),add=$('#rcAdd'),cancel=$('#rcCancel')
  toggle.setAttribute('aria-controls',box.id)
  toggle.setAttribute('aria-expanded','false')
  function showPaste(open){
   box.hidden=!open; toggle.setAttribute('aria-expanded',String(open))
   $('#toolError').textContent=''
   if(open)input.focus()
   else toggle.focus({preventScroll:true})
  }
  toggle.onclick=()=>showPaste(box.hidden)
  cancel.onclick=()=>{input.value='';showPaste(false)}
  add.onclick=()=>{
   if(!input.value.trim()){input.focus();return error(t('Collez les lignes de votre tableau.','Paste your table rows.'))}
   return loadSources([new File([input.value],t('Tableau','Table')+'-'+(sources.length+1)+'.csv')],true)
  }
  uploadControl.onchange=()=>loadSources(Array.from(uploadControl.files))
  async function loadSources(incoming,pasted=false){
   if(busy||!incoming.length)return
   busy=true
   for(const el of [uploadControl,toggle,input,add,cancel])el.disabled=true
   try{
    const added=[]
    let count=sources.reduce((n,s)=>n+s.rows.length,0)
    for(const f of incoming)for(const s of await parseFile(f,lang())){
     count+=s.rows.length
     if(count>100000||sources.length+added.length>=12)throw Error(t('Maximum de 100 000 lignes et 12 tableaux.','Limit of 100,000 rows and 12 tables.'))
     added.push({...s,source:f.name+(/\.xlsx$/i.test(f.name)?' · '+s.name:'')})
    }
    if(!area.isConnected)return
    $('#toolError').textContent=''
    if(pasted){input.value='';box.hidden=true;toggle.setAttribute('aria-expanded','false')}
    sources.push(...added)
    if(added.length&&ready())for(let j=0;j<Math.min(added.length,sideLabels.length);j++)maps[sideLabels.length-1-j]=match(sources.length-1-j,sources.at(-1-j))
    controls()
   }catch(e){if(area.isConnected)error(e.message)}
   finally{
    busy=false;uploadControl.value=''
    for(const el of [uploadControl,toggle,input,add,cancel])el.disabled=false
    if(pasted&&area.isConnected)(!box.hidden?input:ready()?$('#source0'):toggle)?.focus({preventScroll:true})
   }
  }
  controls()
 }
 return {templates,brand,quickExport,exportReport,dashboardUI,saveChat:items=>saveReport(chatReport(items,lang())),chat:(items,whole)=>exportReport(chatReport(items,lang()),null,whole),
  request:(text,proceed)=>{const spec=templateRequest(text,lang());if(!spec)return false;templates(spec,proceed);return true}}
}
