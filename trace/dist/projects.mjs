import {projectArt} from './studio-art.mjs'
import {mountGuests} from './guests.mjs'
import {reviewUI} from './review.mjs'
import {cleanTeam,states,metrics,localDay,plan,toActions,newData,newRecord,reportBrief,appendReport,listProjects,getProject,getReport,persist} from './project-data.mjs'
import {createRoom,readRoom,writeRoom,deleteRoom,inviteURL,parseInvite} from './team-transport.mjs'
import {make} from './reports.mjs'
import {weekly} from './weekly.mjs'

const $=q=>document.querySelector(q)
const dia=()=>$('#dialog')
const role=p=>p.remote?.access.role||'local'
const isMine=p=>role(p)==='local'||role(p)==='owner'
const canEdit=p=>role(p)!=='viewer'
const tooBig=s=>new TextEncoder().encode(JSON.stringify(s)).length>256*1024

export function projects(ctx){
 const {t,lang,esc,bt,ic,sq,opt,modal,note,files,show,attach,output}=ctx
 const outcomes=reviewUI(ctx,()=>active,memo=>changeProject(active.data,{remoteWrite:false,privateMemo:memo}))
 let active=null,busy=false,checking=false,syncError='',lastSync=0
 const names=()=>t(['À faire','En cours','Bloqué','Terminé'],['To do','In progress','Blocked','Done'])
 const roleText=x=>({local:t('Sur cet appareil','On this device'),owner:t('Propriétaire','Owner'),viewer:t('Lecture seule','View only'),editor:t('Modification','Editor')})[x]
 const when=(n,detail=false)=>new Date(n).toLocaleString(lang(),{dateStyle:'medium',...(detail?{timeStyle:'short'}:{})})
 const day=s=>when(s+'T12:00:00')
 const byId=id=>$('#'+id)
 const now=()=>Date.now()
 const errorText=e=>({
  denied:t('Accès refusé. Vérifiez le lien auprès du propriétaire.','Access denied. Ask the owner for a new link.'),
  missing:t('Partage expiré ou révoqué.','The shared project has expired or been revoked.'),
  offline:t('Connexion au projet impossible. Vérifiez votre réseau puis réessayez.','Cannot reach the team service. Check your connection and retry.'),
  invalid:t('Vérifiez les données et le lien du projet.','Check the project data and link.'),
  conflict:t('Le projet a changé depuis votre dernière lecture.','The project changed since your last view.'),
  stale:t('Un autre onglet a modifié ce projet.','Another tab changed this project.'),
  large:t('Limite atteinte. Réduisez le texte ou le nombre d’actions et de commentaires (250 de chaque au maximum).','Limit reached. Reduce the text or the number of tasks and comments (up to 250 each).'),
  limit:t('Trop de requêtes. Réessayez dans une minute.','Too many requests. Retry in a minute.')
 })[e?.code]||t('Enregistrement impossible sur cet appareil. Vérifiez le stockage du navigateur.','Cannot save here. Check browser storage.')
 const warning=()=>'<div id="projectError" class="issue" role="alert"></div>'
 function alertUser(s){
  const target=dia().open&&byId('projectError')||byId('teamNotice')
  if(target){target.textContent=s;target.scrollIntoView({block:'nearest'})}
  else note(s)
 }
 function submitForm(id,fn){
  const el=byId(id)
  el.onsubmit=async e=>{
   e.preventDefault()
   if(busy||!el.reportValidity())return
   const c=el.querySelector('button[type=submit]')
   if(c.disabled)return
   const locked=dia().contains(el)
   const prevent=e=>e.preventDefault()
   const controls=locked?[...dia().querySelectorAll('button:enabled')]:[c]
   const label=c.innerHTML
   if(locked)dia().addEventListener('cancel',prevent)
   for(const button of controls)button.disabled=true
   c.setAttribute('aria-busy','true')
   c.textContent=t('En cours…','Working…')
   try{await fn(new FormData(el))}catch(e){alertUser(errorText(e))}
   finally{
    if(locked)dia().removeEventListener('cancel',prevent)
    for(const button of controls)button.disabled=false
    c.innerHTML=label;c.removeAttribute('aria-busy')
   }
  }
 }
 const submit=(label,icon='check')=>`<button type="submit" class="primary">${ic(icon)}${label}</button>`
 const field=(k,l,v='',max=100,req=false,type='text')=>`<label>${l}<input name="${k}" type="${type}" value="${esc(v)}" maxlength="${max}" ${req?'required pattern=".*\\S.*"':''}></label>`
 const area=(k,l,v='',max=1600,req=false,rows=3)=>`<label>${l}<textarea name="${k}" rows="${rows}" maxlength="${max}" ${req?'required':''}>${esc(v)}</textarea></label>`
 const showList=()=>show('projects')
 function display(p){
  active=p;syncError='';lastSync=0
  show('project')
  if(p.remote)refresh()
 }
 function actionsHeader(){
  return `<div class="projectBtns">${bt('pj-new',t('Nouveau projet','New project'),'add','primary')}${bt('pj-join',t('Rejoindre','Join project'),'join','light')}</div>`
 }
 function card(p){
  const {name,goal}=p.data
  const m=metrics(p.data)
  return bt('pj-open:'+p.id,`<div class="tileTop"><span class="projectIcon">${ic(p.remote?'team':'folder')}</span><span>${roleText(role(p))}</span></div>
    <strong>${esc(name)}</strong><span class="projectGoal">${esc(goal)||when(p.updated)}</span>
    <div class="projectBar"><i style="width:${m.pct}%"></i></div><div class="tileTop"><span>${m.done} / ${m.total} ${t('actions terminées','tasks done')}</span><span>${m.late?t(`${m.late} en retard`,`${m.late} late`):m.pct+' %'}</span></div>`,'','projectTile')
 }
 async function recent(el,compact){
  if(!el)return
  try{
   const all=await listProjects()
   if(!el.isConnected)return
   if(compact&&!all.length){el.innerHTML='';return}
   el.innerHTML=`${compact?`<div class="sectionTop"><h2>${t('Projets récents','Recent projects')}</h2>${bt('pj-list',t('Tous les projets','All projects'),'','text')}</div>`:''}
    ${all.length?`<div class="projectGrid">${(compact?all.slice(0,3):all).map(card).join('')}</div>`:`<div class="emptyProjects">${projectArt()}<h2>${t('Votre premier suivi','Your first project')}</h2><p>${t('Ajoutez un relevé chaque semaine, repérez les dossiers récurrents et répartissez les actions avec votre équipe.','Add weekly snapshots, spot recurring cases and assign actions with your team.')}</p>${bt('pj-new',t('Créer un projet','Create a project'),'add','primary')}</div>`}`
  }catch{el.textContent=errorText()}
 }
 function list(){
  $('#main').innerHTML=`<div class="hub pHub"><div class="sectionTop"><h1>${t('Mes projets','My projects')}</h1>${actionsHeader()}</div>
    <p class="intro">${t('Les projets sont enregistrés dans ce navigateur. Seul un partage explicite permet de travailler à plusieurs.','Projects are saved in this browser. You choose which projects to share.')}</p><div id="projectCards" aria-live="polite"></div></div>`
  recent(byId('projectCards'),false)
 }
 function create(seed='',report=null){
  modal(t('Nouveau projet','New project'),`<form id="newProject" class="studio">${field('name',t('Nom du projet','Project name'),seed,100,true)}
   ${area('goal',t('Objectif du suivi (facultatif)','Project goal (optional)'))}
   <p class="hint">${t('Ce projet sera enregistré sur cet appareil. Vous pourrez ensuite inviter des collègues.','The project will be saved here. You can invite colleagues afterwards.')}</p>
   ${warning()}${submit(t('Créer le projet','Create project'),'add')}</form>`)
  byId('newProject').elements.name.placeholder=t('Ex. Suivi des demandes clients','e.g. Customer support review')
  submitForm('newProject',async f=>{
   let p=newRecord(newData(f.get('name'),f.get('goal'))),entry
   if(report){
    p.data=cleanTeam({...p.data,actions:plan(report.actions)})
    const pack=appendReport(p,report);p=pack.record;entry=pack.entry
   }
   display(await persist(p,{entry}))
  })
 }
 async function saveReport(report){
  let items=[]
  try{items=(await listProjects()).filter(isMine)}catch{return alertUser(errorText())}
  const choice=items.find(p=>p.id===active?.id)?.id||''
  modal(t('Enregistrer dans un projet','Save to a project'),`<form id="saveReport" class="studio">
    <label>${t('Destination','Destination')}<select name="to">${opt('',t('Nouveau projet','New project'),choice)}${items.map(p=>opt(p.id,p.data.name,choice)).join('')}</select></label>
    <div id="newTitle">${field('name',t('Nom du projet','Project name'),report.title.slice(0,100))}</div>
    ${field('title',t('Titre du bilan','Report title'),report.title.slice(0,100),100,true)}
    <p class="hint">${t('Le bilan et son tableau restent dans ce navigateur. Le fichier d’origine est exclu. Les projets ne font pas partie de la sauvegarde des chats.','The report and its table stay in this browser. The original file is excluded. Chat backups do not include projects.')}</p>
    ${report.actions.length?`<label class="inline"><input name="include" type="checkbox" checked>${t('Ajouter les actions proposées','Add suggested actions')} (${report.actions.length})</label>`:''}
    ${warning()}${submit(t('Enregistrer le bilan','Save report'))}</form>`)
  const form=byId('saveReport')
  const change=()=>{
   const p=items.find(p=>p.id===form.elements.to.value)
   byId('newTitle').hidden=!!p;form.elements.name.required=!p
   if(form.elements.include){form.elements.include.disabled=!!p?.remote;form.elements.include.checked=!p?.remote}
  }
  form.elements.to.onchange=change;change()
  submitForm('saveReport',async f=>{
   let p=items.find(p=>p.id===f.get('to'))||newRecord(newData(f.get('name')))
   const title=f.get('title').trim()
   if(!title)return
   if(!p.remote&&f.has('include'))p.data=cleanTeam({...p.data,actions:[...p.data.actions,...plan(report.actions)]})
   const {record,entry}=appendReport(p,{...report,title})
   display(await persist(record,{entry}))
  })
 }
 function syncLabel(){
  const target=byId('syncLabel')
  if(!target||!active?.remote)return
  target.textContent=syncError|| (busy?t('Enregistrement…','Saving…'):lastSync?t('Synchronisé à ','Synced at ')+new Date(lastSync).toLocaleTimeString(lang(),{timeStyle:'short'}):t('Connexion…','Connecting…'))
  target.classList.toggle('syncProblem',!!syncError)
 }
 async function refresh(force=false){
  const p=active
  if(!p?.remote||busy||checking||!byId('projectView')||!force&&(document.hidden||dia().open))return
  checking=true
  try{
   const reply=await readRoom(p.remote.access,p.remote.revision)
   if(p!==active||busy||!byId('projectView')||dia().open||!force&&byId('newComment')?.value?.trim())return
   if(reply){
    const changed={...p,data:cleanTeam(reply.data),remote:{...p.remote,revision:reply.revision,expires:reply.expires}}
    const saved=await persist(changed)
    if(p===active&&byId('projectView')){
     const draft=byId('newComment')?.value,author=byId('commentName')?.value
     active=saved;render()
     if(byId('newComment')){byId('newComment').value=draft||'';byId('commentName').value=author||''}
     note(t('Projet actualisé','Project updated'))}
   }
   syncError='';lastSync=now()
  }catch(e){
   if(e?.code==='stale'&&p===active){const other=await getProject(p.id);if(other){active=other;render()}}
   else syncError=errorText(e)
  }finally{checking=false;syncLabel()}
 }
 setInterval(()=>refresh(),12000)
 window.addEventListener('focus',()=>refresh())
 async function changeProject(data,{remoteWrite=true,remote,entry,forget,history,reports,privateMemo}={}){
  if(busy)return false
  const p=active
  busy=true;syncLabel()
  const draft=byId('newComment')?.value,author=byId('commentName')?.value
  try{
   let safe=cleanTeam(data)
   let shared=remote===undefined?p.remote:remote
   if(shared&&remoteWrite){
    const updated=await writeRoom(shared.access,safe,shared.revision)
    shared={...shared,...updated}
    lastSync=now();syncError=''
   }
   const next=await persist({...p,memo:privateMemo??p.memo,data:safe,remote:shared,history:history??p.history,reports:reports??p.reports},{entry,forget})
   if(active===p){
    active=next
    if(dia().open)dia().close()
    if(byId('projectView')){
     render()
     if(byId('newComment')){byId('newComment').value=draft||'';byId('commentName').value=author||''}
    }
   }
   return true
  }catch(e){
   if(e?.code==='conflict'||e?.code==='stale'){
    const local=await getProject(p.id)
    if(local&&active===p)active=local
    const copy=data.notes.length>p.data.notes.length?data.notes.at(-1)?.text:
     data.actions.find(a=>!p.data.actions.some(b=>a.id===b.id&&JSON.stringify(a)===JSON.stringify(b)))?.task||data.summary
    modal(t('Modification simultanée','Concurrent update'),`<p>${errorText(e)} ${t('Pour préserver la dernière version, rechargez le projet avant de reprendre votre modification.','Reload before making your change to preserve the latest version.')}</p>${copy?`<div class="studio"><label>${t('Texte à conserver','Keep a copy')}<textarea rows="4" readonly>${esc(copy)}</textarea></label></div>`:''}<div class="end">${bt('pj-reload',t('Recharger','Reload'),'reset','primary')}</div>`)
   }else alertUser(errorText(e))
   return false
  }finally{busy=false;syncLabel()}
 }
 function taskRow(a,i){
  const late=a.status!=='done'&&a.due&&a.due<localDay()
  return `<div class="taskLine ${late?'pastDue':''}">
   <div><strong>${esc(a.task)}</strong><div class="taskMeta">${ic('person')}${esc(a.owner)||t('Non attribuée','Unassigned')} ${a.due?`<span>${ic('calendar')}${day(a.due)}${late?t(' · En retard',' · Overdue'):''}</span>`:''}</div></div>
   <div class="taskState ${a.status}">${canEdit(active)?`<select aria-label="${t('État','Status')} · ${esc(a.task)}" data-state="${i}">${states.map((s,i)=>opt(s,names()[i],a.status)).join('')}</select>`:esc(names()[states.indexOf(a.status)])}</div>
   ${canEdit(active)?sq('pj-task:'+i,'edit',t('Modifier','Edit')+' · '+a.task):''}</div>`
 }
 function render(){
  const p=active
  if(!p)return list()
  const {data:d,reports,history}=p,m=metrics(d),mine=isMine(p),edit=canEdit(p),shared=p.remote
  const stats=[[m.total,t('Actions','Actions')],[m.done,t('Terminées','Completed')],[m.blocked,t('Bloquées','Blocked')],[m.late,t('En retard','Overdue')]]
  $('#main').innerHTML=`<div class="hub pHub" id="projectView">
   <div class="crumbs">${bt('pj-list',t('Mes projets','My projects'),'folder','small')}<span>/</span><span>${roleText(role(p))}</span>
    ${shared?`<span id="syncLabel" role="status"></span>${sq('pj-refresh','reset',t('Actualiser','Refresh'))}`:''}</div>
   <div class="sectionTop"><h1>${esc(d.name)}</h1><div class="projectBtns">
    ${sq('pj-settings','settings',t('Options du projet','Project settings'))}${bt('pj-export',t('Exporter','Export'),'download','light')}
    ${mine?bt('pj-share',shared?t('Gérer les liens','Manage links'):t('Partager','Share'),'team','primary'):''}</div></div>
   ${d.goal?`<p class="projectGoal">${esc(d.goal)}</p>`:''}<div id="teamNotice" class="issue" role="alert"></div>
   ${mine?`<div class="projectBtns privateBar">${history.length>=2?bt('review',t('Contrôler les résultats','Review outcomes'),'trend','primary'):''}${bt('rv-memory',t('Règles et objectif','Rules and target'),'notes','light')}${bt('rv-ask',t('Interroger le projet','Ask about this project'),'ai','light')}${bt('run-setup:'+p.id,t('Planifier un contrôle','Schedule a review'),'calendar','light')}</div>`:''}
   <div class="progressHead">${stats.map(([v,l])=>`<div><span>${l}</span><b>${v}</b></div>`).join('')}
   <div class="progressRing"><svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="18"/><circle cx="21" cy="21" r="18" pathLength="100" stroke-dasharray="${m.pct} 100" transform="rotate(-90 21 21)"/></svg><strong>${m.pct}%</strong></div></div>
   <div class="pCols"><div class="pStack">
    ${mine?`<section class="pane weeklyBox" id="weeklyBox"><div class="sectionTop"><h2>${ic('trend')} ${t('Suivi périodique','Periodic review')}</h2>${bt('pj-week',t('Ajouter un relevé','Add snapshot'),'add','light')}</div>
    <div id="trendArea"><p class="hint">${history.length?esc(history.map(h=>h.date).at(-1)):t('Importez un premier relevé Excel ou CSV. Au suivant, Trace repère les dossiers en attente, les réouvertures et les absences.','Start with an Excel or CSV snapshot. The next one reveals persistent, reopened and missing cases.')}</p></div></section>`:''}
    <section class="pane"><div class="sectionTop"><h2>${ic('list')} ${t('Plan d’action','Action plan')}</h2>${edit?bt('pj-task',t('Ajouter','Add task'),'add','light'):''}</div>
    <div id="taskRows">${d.actions.map(taskRow).join('')||`<p class="hint">${t('Aucune action pour le moment.','No actions yet.')}</p>`}</div></section>
    ${mine?`<section class="pane"><div class="sectionTop"><h2>${ic('archive')} ${t('Bilans privés','Private reports')}</h2>${bt('dashboard',t('Tableau de bord','Dashboard'),'compare','small')}</div>
     <p class="hint">${t('Les tableaux détaillés restent sur cet appareil. Enregistrez une analyse ou un tableau de bord pour le retrouver ici.','Detailed tables stay on this device. Save an analysis or dashboard to find it here.')}</p>
     ${reports.map((r,i)=>bt('pj-report:'+i,`<span>${esc(r.title)}</span><time>${when(r.at)}</time>`,'notes','savedReport')).join('')}</section>`:''}
   </div><div class="pStack">
    <section class="pane teamMemo"><div class="sectionTop"><h2>${ic('notes')} ${t('Synthèse','Brief')}</h2>${edit?sq('pj-memo','edit',t('Modifier la synthèse','Edit brief')):''}</div>
    ${d.summary?`<p class="proseNote">${esc(d.summary)}</p>`:`<p class="hint">${t('Précisez les décisions à retenir et les prochaines étapes.','Record key decisions and next steps.')}</p>`}
    ${d.actions.length||d.summary?bt('pj-ai',t('Préparer un point d’équipe','Draft a team update'),'ai','small'):''}</section>
    <section class="pane"><div class="sectionTop"><h2>${ic('chat')} ${t('Commentaires','Comments')} · ${d.notes.length}</h2></div>
    ${shared?`<p class="hint">${t('Noms déclaratifs. Les commentaires sont visibles par les personnes qui ont le lien.','Names are self-reported. Comments are visible to link holders.')}</p>`:''}
    ${edit?`<form class="studio commentForm" id="commentForm"><label>${t('Votre prénom ou pseudo','Your name or alias')}<input type="text" name="by" id="commentName" maxlength="64" required></label>
    <label>${t('Commentaire','Comment')}<textarea required name="comment" id="newComment" rows="3" maxlength="2400"></textarea></label>${submit(t('Commenter','Comment'),'chat')}</form>`:''}
    <div class="comments">${[...d.notes].reverse().map(c=>`<article><b>${esc(c.name)}</b><time>${when(c.at,true)}</time><p>${esc(c.text)}</p></article>`).join('')}</div></section>
    ${shared?`<p class="hint">${t('Partage actif jusqu’au ','Shared until ')}${when(shared.expires,true)}. ${t('Chaque modification renouvelle le délai de 30 jours.','Each edit renews the 30-day period.')}</p>`:''}
   </div></div></div>`
  syncLabel()
  if(edit){
   submitForm('commentForm',async f=>{
    const name=f.get('by').trim(),text=f.get('comment').trim()
    if(!name||!text)return alertUser(t('Indiquez un nom et un commentaire.','Enter a name and a comment.'))
    if(await changeProject({...d,notes:[...d.notes,{id:crypto.randomUUID(),name,text,at:now()}]})){
     if(byId('newComment'))byId('newComment').value=''
    }
   })
   byId('taskRows').onchange=async e=>{
    const i=+e.target.dataset.state
    if(!states.includes(e.target.value)||!d.actions[i])return
    const actions=d.actions.map((a,j)=>j===i?{...a,status:e.target.value}:a)
    e.target.disabled=true
    if(!await changeProject({...d,actions})){e.target.value=d.actions[i].status;e.target.disabled=false}
   }
  }
  const i=reports.findIndex(r=>r.kind==='series')
  if(mine&&i>=0)trend(reports[i],i)
 }
 async function trend(item,i){
  const target=byId('trendArea'),r=await getReport(item.id)
  if(!target?.isConnected||!r)return
  const seq=(r.trend||[]).slice(-12)
  const max=Math.max(1,...seq.map(d=>d.open))
  target.innerHTML=`<div class="spark" role="img" aria-label="${t('Volume de dossiers ouverts','Open cases')}">${seq.map(d=>`<div title="${esc(d.date)}"><b>${esc(d.open)}</b><i style="height:${Math.max(d.open?3:1,72*d.open/max)}px"></i><span>${new Date(d.date+'T12:00:00').toLocaleDateString(lang(),{day:'2-digit',month:'2-digit'})}</span></div>`).join('')}</div>
   <div class="sectionTop"><span class="hint">${t('Dossiers ouverts par relevé','Open cases per snapshot')}</span>${bt('pj-report:'+i,t('Voir le bilan','View report'),'notes','text')}</div>`
 }


 function editTask(index){
  if(!canEdit(active))return
  const p=active,a=p.data.actions[index]
  modal(a?t('Modifier une action','Edit task'):t('Nouvelle action','New task'),`<form id="taskForm" class="studio">
    ${area('task',t('Action','Task'),a?.task,2000,true)}
    <div class="two">${field('owner',t('Responsable','Owner'),a?.owner,120)}${field('due',t('Échéance','Due date'),a?.due,10,false,'date')}</div>
    <label>${t('État','Status')}<select name="state">${states.map((s,i)=>opt(s,names()[i],a?.status||'todo')).join('')}</select></label>
    ${warning()}<div class="sectionTop">${a?bt('pj-rm:'+index,t('Supprimer','Delete'),'delete','danger-link'):''}${submit(t('Enregistrer','Save'))}</div></form>`)
  submitForm('taskForm',async f=>{
   const obj={id:a?.id||crypto.randomUUID(),task:f.get('task'),owner:f.get('owner'),due:f.get('due'),status:f.get('state')}
   const actions=[...p.data.actions]
   if(a)actions[index]=obj
   else actions.push(obj)
   await changeProject({...p.data,actions})
  })
 }
 function confirm(title,message,fn,label=t('Confirmer','Confirm')){
  modal(title,`<form class="studio" id="confirmProject"><p>${esc(message)}</p>${warning()}<div class="end">${bt('close',t('Annuler','Cancel'),'','light')}${submit(label)}</div></form>`)
  submitForm('confirmProject',fn)
 }
 function settings(){
  const p=active,owner=isMine(p)
  modal(t('Options du projet','Project options'),`<form class="studio" id="pSettings">
   ${owner?field('name',t('Nom du projet','Project name'),p.data.name,100,true)+area('goal',t('Objectif','Goal'),p.data.goal):''}
   <p class="hint">${p.remote&&owner?t('Désactivez le partage avant de supprimer la copie locale. Vous seul détenez les droits de gestion, sur ce navigateur.','Disable sharing before deleting your local copy. Only this browser holds management rights.'):t('Ce navigateur contient une copie du projet. Les exports déjà distribués sont indépendants.','This browser holds a project copy. Previously distributed exports are separate.')}</p>
   ${warning()}<div class="sectionTop">${owner&&p.remote?bt('pj-share',t('Gérer les liens','Manage links'),'team','small'):bt('pj-delete',owner?t('Supprimer le projet','Delete project'):t('Quitter le projet','Leave project'),'delete','danger-link')}${owner?submit(t('Enregistrer','Save')):''}</div></form>`)
  if(owner)submitForm('pSettings',async f=>changeProject({...p.data,name:f.get('name'),goal:f.get('goal')}))
 }
 function share(){
  const p=active
  if(!isMine(p))return
  if(!p.remote){
   const d=p.data
   modal(t('Partager avec votre équipe','Share with your team'),`<form class="studio" id="createShare">
    <p>${t('Trace synchronisera le contenu ci-dessous et ses prochaines modifications. Les fichiers, les relevés détaillés, les bilans privés et les conversations restent sur cet appareil.','Trace will sync the following content and future changes. Files, detailed snapshots, private reports and conversations stay on this device.')}</p>
    <details class="actionPanel" open><summary>${t('Contenu partagé','Shared content')}</summary>
    <div class="sharePreview"><strong>${esc(d.name)}</strong><p>${esc(d.goal)}</p><p>${esc(d.summary)}</p>
     ${d.actions.map((a,i)=>`<p>${i+1}. ${esc([a.task,a.owner,a.due,names()[states.indexOf(a.status)]].filter(Boolean).join(' · '))}</p>`).join('')}
     ${d.notes.map(c=>`<p>${esc(c.name)} · ${esc(c.text)}</p>`).join('')}</div></details>
    <p class="hint">${t('Le contenu est chiffré sur cet appareil avant son envoi à Cloudflare. Toute personne ayant le lien pourra le consulter ou le modifier selon le lien choisi. Gardez les liens privés. Le partage expire après 30 jours sans modification.','Content is encrypted on this device before upload to Cloudflare. Anyone with a link can view or edit as allowed by that link. Keep links private. Sharing expires after 30 days without edits.')}</p>
    <p class="hint">${t('Cet appareil conserve les droits de gestion. Désactivez le partage avant d’effacer les données du navigateur.','Management rights are stored in this browser. Turn off sharing before clearing browser data.')}</p>
    ${warning()}${submit(t('Activer le partage','Enable sharing'),'team')}</form>`)
   submitForm('createShare',async()=>{
    if(tooBig(d))throw {code:'large'}
    const remote=await createRoom(cleanTeam(d))
    const ok=active===p&&await changeProject(d,{remoteWrite:false,remote})
    if(ok&&active?.id===p.id&&byId('projectView'))share()
    else if(!ok)await deleteRoom(remote.access).catch(()=>{})
   })
   return
  }
  modal(t('Liens de partage','Sharing links'),`<div class="studio">
    <p>${t('Choisissez un lien et transmettez-le aux personnes concernées. Aucun message n’est envoyé automatiquement.','Choose a link and send it to the relevant people. No messages are sent automatically.')}</p>
    ${['viewer','editor'].map(r=>`<div class="shareLine"><div><strong>${roleText(r)}</strong>
     <p class="hint">${r==='viewer'?t('Voir le projet et exporter le bilan partagé.','Read the project and export its shared report.'):t('Modifier les actions, la synthèse et ajouter des commentaires.','Edit tasks and the brief, and add comments.')}</p></div>
     ${bt('pj-link:'+r,t('Copier le lien','Copy link'),'copy','light',`aria-label="${t('Copier le lien','Copy link')} · ${roleText(r)}"`)}</div>`).join('')}
    <div id="copyResult" role="status"></div>
    <p class="hint">${t('Toute personne détenant un lien peut l’utiliser. Sans modification, ces liens expirent le ','Anyone holding a link can use it. Without further edits, links expire on ')}${when(p.remote.expires,true)}.</p>
    <div class="end">${bt('pj-stop',t('Désactiver le partage','Turn off sharing'),'lock','danger-link')}</div></div>`)
  mountGuests(ctx,p)
 }
 async function copyLink(r){
  const href=inviteURL(active.remote.access,r,lang()),target=byId('copyResult')
  try{await navigator.clipboard.writeText(href);target.textContent=roleText(r)+' · '+t('Lien copié','Link copied')}
  catch{
   target.innerHTML=`<label>${t('Sélectionnez le lien pour le copier','Select the link to copy it')}<input type="text" readonly value="${esc(href)}"></label>`
   target.querySelector('input').select()
  }
 }
 function join(hash=''){
  const access=parseInvite(hash)
  modal(t('Rejoindre un projet','Join a project'),`<form id="joinForm" class="studio">
   ${access?`<h3>${roleText(access.role)}</h3>`:`<label>${t('Lien reçu','Invitation link')}<input name="url" type="url" maxlength="250" required autocomplete="off" spellcheck="false" placeholder="https://trace.…"></label>`}
   <p>${t('Vous ouvrirez le projet partagé et conserverez une copie dans ce navigateur pour le retrouver. Les noms sont déclaratifs. Ouvrez uniquement les invitations de personnes de confiance.','A copy of this shared project and its access link will be saved in this browser. Names are self-reported. Only open invitations from people you trust.')}</p>
   ${warning()}${submit(t('Rejoindre le projet','Join project'),'join')}</form>`)
  submitForm('joinForm',async f=>{
   let invite=access
   if(!invite){
    const u=new URL(f.get('url'))
    if(u.origin==='https://trace.nurturingravioli64.chatgpt.site')invite=parseInvite(u.hash)
    if(!invite)throw {code:'invalid'}
   }
   const state=await readRoom(invite)
   const all=await listProjects(),old=all.find(p=>p.remote?.access.id===invite.id&&role(p)===invite.role)
   const data=cleanTeam(state.data),remote={access:invite,revision:state.revision,expires:state.expires}
   const saved=await persist(old?{...old,data,remote}:newRecord(data,remote))
   display(saved)
  })
 }
 function memo(r){
  const p=active
  if(!canEdit(p))return
  const value=r?reportBrief(r):p.data.summary
  modal(t('Synthèse du projet','Project brief'),`<form id="briefForm" class="studio">
   <p>${p.remote?t('Cette synthèse remplacera le texte visible par l’équipe. Relisez-la et retirez les informations sensibles.','This replaces the team’s current brief. Review it and remove sensitive information.'):t('Conservez les conclusions importantes dans votre projet.','Keep key findings in your project.')}</p>
   ${area('text',t('Texte à retenir','Brief'),value.slice(0,9000),9000,false,7)}
   ${value.length>9000?`<p class="hint">${t('Aperçu limité aux 9 000 premiers caractères.','Preview limited to 9,000 characters.')}</p>`:''}
   ${r?.actions.length?`<details class="actionPanel"><summary>${t('Actions proposées','Suggested tasks')}</summary>${r.actions.slice(0,100).map((a,i)=>`<label class="inline"><input name="action" value="${i}" type="checkbox">${esc([a.task,a.owner,a.due,a.status].filter(Boolean).join(' · '))}</label>`).join('')}</details>`:''}
   ${warning()}${submit(p.remote?t('Publier dans le projet','Share in project'):t('Enregistrer','Save'))}</form>`,true)
  submitForm('briefForm',async f=>{
   const add=plan(f.getAll('action').map(i=>r.actions[+i]))
   await changeProject({...p.data,summary:f.get('text'),actions:[...p.data.actions,...add]})
  })
 }
 function teamReport(){
  const d=active.data,m=metrics(d)
  const r=make(lang(),'overview',d.name,d.goal)
  r.bars=states.map((s,i)=>({label:names()[i],value:d.actions.filter(a=>a.status===s).length}))
  r.chartTitle=t('État des actions','Task status')
  r.kpis=[{label:t('Actions','Tasks'),value:m.total},{label:t('Terminées','Completed'),value:m.done},{label:t('En retard','Overdue'),value:m.late},{label:t('Avancement','Progress'),value:m.pct+' %'}]
  if(d.summary)r.sections=[{heading:t('Synthèse','Brief'),body:d.summary}]
  r.actions=toActions(d,lang())
  r.sources=[t('Projet Trace · état à la date d’export','Trace project · status at export time')]
  return r
 }
 async function viewReport(i){
  const p=active,r=await getReport(p.reports[i].id)
  if(!r)return
  const max=Math.max(1,...r.bars.map(b=>Math.abs(b.value)))
  modal(r.title,`<div class="studio">
   ${p.history.length>=2&&p.reports[i].kind==='series'?bt('review',t('Contrôler les résultats depuis le début','Review outcomes from baseline'),'trend','primary'):''}
   <div class="sectionTop">${bt('pj-brief:'+i,t('Utiliser dans la synthèse','Use in project brief'),'notes','light')}${bt('pj-file:'+i,t('Exporter','Export'),'download','primary')}</div>
   <div class="toolKpis">${r.kpis.map(k=>`<div><span>${esc(k.label)}</span><b>${esc(k.value)}</b></div>`).join('')}</div>
   ${r.bars.length?`<h3>${esc(r.chartTitle)}</h3>${r.bars.map(b=>`<div class="toolBar"><span>${esc(b.label)}</span><i><u style="width:${Math.abs(b.value)/max*100}%"></u></i><b>${esc(b.value)}</b></div>`).join('')}`:''}
   ${r.sections.map(s=>`<div class="proseNote"><h3>${esc(s.heading)}</h3><p>${esc(s.body)}</p></div>`).join('')}
   ${r.table?`<details class="actionPanel"><summary>${t('Détail des résultats','Detailed results')} · ${r.table.rows.length}</summary><label>${t('Filtrer les lignes','Filter rows')}<input id="reportQuery" type="search"></label><div id="projectTable"></div></details>`:''}
   ${r.sources.map(s=>`<p class="hint">${esc(s)}</p>`).join('')}
   ${bt('pj-forget:'+i,t('Retirer le bilan','Remove report'),'delete','danger-link')}</div>`,true)
  if(r.table){
   const query=byId('reportQuery')
   query.oninput=()=>{
    const s=query.value.toLowerCase(),rows=s?r.table.rows.filter(row=>row.some(v=>String(v??'').toLowerCase().includes(s))):r.table.rows
    byId('projectTable').innerHTML=`<div class="scroll"><table><thead><tr>${r.table.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,75).map(row=>`<tr>${row.map(s=>`<td>${esc(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="hint">${t('Aperçu','Preview')} · ${Math.min(rows.length,75)} / ${rows.length} · ${t('Export complet en Excel','Export all in Excel')}</p>`
   }
   query.oninput()
  }
 }
 async function act(a,x){
  if(busy)return
  const p=active,i=Number(x)
  switch(a){
   case 'list':return showList()
   case 'open':{const v=await getProject(x);return v?display(v):showList()}
   case 'new':return create()
   case 'join':return join()
   case 'share':return share()
   case 'settings':return settings()
   case 'delete':return confirm(t('Retirer ce projet de l’appareil ?','Remove this project from this device?'),p.remote?t('Les autres membres garderont leur accès. Conservez votre invitation pour rejoindre le projet à nouveau.','Others keep access. Keep your invitation to join again.'):t('Les bilans, les actions et les relevés du projet seront aussi supprimés.','Reports, tasks and snapshots will also be deleted.'),async()=>{
    if(role(p)==='owner')return
    await persist(p,{remove:true});active=null;showList();ctx.reconcile?.().catch(()=>{})
   })
   case 'link':return copyLink(x)
   case 'stop':return confirm(t('Désactiver tous les liens ?','Disable all links?'),t('Le projet restera sur cet appareil. Les liens ne permettront plus d’ouvrir le projet ni de recevoir des mises à jour. Les copies déjà enregistrées par les invités ne seront pas effacées.','The local project will remain. Both links will stop working and updates will end. Copies already saved by guests are not erased.'),async()=>{
    let last=p.data
    try{
     const state=await readRoom(p.remote.access,p.remote.revision)
     if(state)last=cleanTeam(state.data)
     await deleteRoom(p.remote.access)
    }catch(e){if(e.code!=='missing')throw e}
    if(p===active)await changeProject(last,{remoteWrite:false,remote:null})
   },t('Désactiver','Disable'))
   case 'refresh':return refresh(true)
   case 'reload':dia().close();render();return refresh(true)
   case 'task':return editTask(i)
   case 'rm':return confirm(t('Supprimer cette action ?','Remove this task?'),p.data.actions[i].task,()=>changeProject({...p.data,actions:p.data.actions.filter((a,j)=>i!==j)}))
   case 'memo':return memo()
   case 'export':return output(teamReport())
   case 'ai':{
    const r=teamReport(),context=[r.title,r.subtitle,p.data.summary,...r.kpis.map(k=>k.label+' · '+k.value),...r.actions.map(a=>[a.task,a.owner,a.due,a.status].filter(Boolean).join(' · '))].filter(Boolean).join('\n')
    if(context.length>14000)return note(t('Sélection trop longue. Copiez plutôt les actions prioritaires dans le chat.','Too long. Copy the priority tasks to chat.'))
    return attach([],context,t('Prépare une synthèse pour l’équipe. Distingue les faits vérifiables des hypothèses et cite les actions concernées.','Draft a team update. Separate verifiable facts from hypotheses and reference the relevant tasks.'),r.title)
   }
   case 'report':return viewReport(i)
   case 'brief':return memo(await getReport(p.reports[i].id))
   case 'file':return output(await getReport(p.reports[i].id),()=>viewReport(i))
   case 'forget':return confirm(t('Retirer le bilan ?','Remove report?'),t('Seule cette copie du bilan sera retirée. Les relevés du suivi périodique restent disponibles pour le calcul des tendances.','Only this report is removed. Snapshots still count toward trends.'),async()=>{
    await changeProject(p.data,{remoteWrite:false,forget:p.reports[i].id,reports:p.reports.filter((r,j)=>i!==j)})
   })
   case 'week':return weekly({t,lang,esc,ic,opt,modal,files},p.history,async(history,report)=>{
    const {record,entry}=appendReport(p,report,history)
    if(!await changeProject(p.data,{remoteWrite:false,history,reports:record.reports,entry}))throw Error('storage')
    await viewReport(0)
   })
  }
 }
 function handleHash(){
  if(!location.hash.startsWith('#team='))return
  const hash=location.hash
  window.history.replaceState(null,'',location.pathname+location.search)
  join(hash)
 }
 window.addEventListener('hashchange',handleHash)
 return {handleHash,render,list,recent,saveReport,actionsHeader,current:()=>active,review:outcomes.render,dispatch(a,x){
  if(outcomes.dispatch(a,x))return true
  if(!a.startsWith('pj-'))return false
  act(a.slice(3),x).catch(e=>alertUser(errorText(e)));return true
 }}
}
