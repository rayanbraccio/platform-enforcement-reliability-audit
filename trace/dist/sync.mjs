// Connections to projects are local, readable by the browser and its service worker.
// This store contains no provider credentials, URLs, source data or free-form errors.
import {newData,newRecord,listProjects,getProject,appendReport,persist,localDay,validDay} from './project-data.mjs'
import {weeklySnapshot,weeklyReport,weekly} from './weekly.mjs'

const fail=code=>{throw Object.assign(Error(code),{code})}
const isId=x=>typeof x==='string'&&/^[\w-]{8,100}$/.test(x)
const cadenceOK=k=>['daily','weekly','off'].includes(k)
const eligible=p=>p&&(!p.remote||p.remote.access?.role==='owner')&&p.history?.length>0
const present=x=>typeof x==='string'&&x.trim().length>0
const sameSchema=(a,b)=>a?.length===b?.length&&a.every((x,i)=>x===b[i])
const validLink=r=>r&&isId(r.id)&&isId(r.project)&&isId(r.rev)&&cadenceOK(r.cadence)&&validDay(r.anchor)
const sourceName=l=>l==='fr'?'Source connectée':'Connected source'

export function nextSync(last,cadence){
 if(!validDay(last)||!['daily','weekly'].includes(cadence))return null
 const day=new Date(Date.parse(last)+(cadence==='weekly'?7:1)*86400000).toISOString().slice(0,10)
 return validDay(day)?day:null
}

function identifiers(snapshot){
 const ids=new Set()
 for(const [id,,line] of snapshot.rows){
  if(!present(id)||ids.has(id)||!Number.isSafeInteger(line)||line<1)fail('keys')
  ids.add(id)
 }
 return ids
}
function mapping(p,anchor){
 const i=p.history.findIndex(x=>x.date===anchor)
 if(i<0)fail('baseline')
 const columns=p.history[i].columns
 if(![2,3].includes(columns.length)||new Set(columns).size!==columns.length||!columns.every(present))fail('columns')
 const classes=new Map()
 for(const x of p.history.slice(i)){
  if(!sameSchema(x.columns,columns))fail('columns')
  for(const [label,meaning] of x.labels){
   if(!present(label)||!['open','closed'].includes(meaning)||(classes.has(label)&&classes.get(label)!==meaning))fail('status')
   classes.set(label,meaning)
  }
 }
 return {columns,classes}
}
function verify(sheet){
 if(!sheet||sheet.incomplete||sheet.partial||sheet.truncated)fail('partial')
 if(!Array.isArray(sheet.headers)||!Array.isArray(sheet.rows)||!sheet.rows.length||sheet.rows.length>100000)fail('size')
}
export function checkedSnapshot(p,anchor,sheet,day=localDay(),lang='fr'){
 if(!eligible(p))fail('baseline')
 if(p.history.length>=52)fail('full')
 const last=p.history.at(-1)
 if(!validDay(day)||!validDay(last.date)||last.date>=day)fail('date')
 verify(sheet)
 const {columns,classes}=mapping(p,anchor)
 const [id,status,due=-1]=columns.map(name=>{
  // The parser adds numbered suffixes to duplicate headers.
  if(/^(?:column|colonne) \d+$/i.test(name)||/ \(\d+\)$/.test(name)||
    sheet.headers.filter(h=>h===name).length!==1||
    sheet.headers.some(h=>typeof h==='string'&&h.startsWith(name+' (')&&/ \(\d+\)$/.test(h)))fail('columns')
  return sheet.headers.indexOf(name)
 })
 const previous=identifiers(last)
 for(const [,code] of last.rows)if(!last.labels[code])fail('status')
 // Never guess a status. Common names also need an explicit manual mapping first.
 for(const row of sheet.rows){
  if(!Array.isArray(row)||!classes.has(String(row[status]??'').trim()))fail('status')
 }
 const next=weeklySnapshot({...sheet,source:sourceName(lang)},{date:day,id,status,due,classes})
 const ids=identifiers(next)
 for(const key of previous)if(!ids.has(key))fail('drop')
 if(due>=0&&next.rows.some(([,code,,d])=>d==='?'||(!d&&next.labels[code]?.[1]==='open')))fail('deadline')
 return next
}

let opening
async function open(){
 if(opening)return opening
 opening=new Promise((resolve,reject)=>{
  const req=indexedDB.open('trace-sync',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('links',{keyPath:'id'}).createIndex('project','project',{unique:true})
  req.onsuccess=()=>{
   const value=req.result
   value.onversionchange=()=>{value.close();opening=null}
   resolve(value)
  }
  req.onblocked=req.onerror=()=>reject(Error('storage'))
 }).catch(e=>{opening=null;throw e})
 return opening
}
async function transact(fn,mode='readonly'){
 const db=await open()
 return new Promise((ok,no)=>{
  const tx=db.transaction('links',mode)
  let result,reason
  tx.oncomplete=()=>ok(result)
  tx.onabort=()=>no(reason||Error(tx.error?.name==='ConstraintError'?'linked':'storage'))
  try{
   fn(tx.objectStore('links'),x=>{result=x},error=>{reason=error;tx.abort()})
  }catch(e){reason=e;tx.abort()}
 })
}
const read=(method,id)=>transact((store,done)=>{
 const req=method==='project'?store.index('project').get(id):method==='all'?store.getAll():store.get(id)
 req.onsuccess=()=>done(req.result)
})
export async function getSyncLink(projectId){
 if(!isId(projectId))return null
 const row=await read('project',projectId)
 if(!validLink(row))return null
 const {id,project,cadence,rev}=row
 return {id,project,cadence,rev}
}
function change(id,rev,transform){
 if(!isId(id))fail('invalid')
 return transact((store,done,abort)=>{
  const req=store.get(id)
  req.onsuccess=()=>{
   try{
    if(rev!==undefined&&(req.result?.rev??null)!==rev)fail('stale')
    const row=transform(req.result)
    if(row===null)store.delete(id)
    else if(row!==undefined){
     if(!validLink(row)||row.id!==id)fail('invalid')
     store.put(row)
    }
    done(row)
   }catch(e){abort(e)}
  }
 },'readwrite')
}
function locked(id,work){
 const locks=globalThis.navigator?.locks
 return locks?locks.request('trace.sync.'+id,work):work()
}
function reason(e){
 const code=String(e?.code??e?.message??'')
 if(['401','403','404','denied','missing','locked','login','auth','revoked','access','account','reconnect','removed','source','link'].includes(code))return 'access'
 if(['partial','incomplete','truncated'].includes(code))return 'partial'
 if(['413','422','size','empty','length','large'].includes(code))return 'size'
 if(['keys','status','baseline','full','columns','deadline','linked','date','drop','stale','storage','invalid','busy'].includes(code))return code
 return 'network'
}
async function readComplete(readSource,id,lang){
 const result=await readSource(id)
 if(result?.partial||result?.incomplete||result?.truncated)fail('partial')
 verify(result?.sheet)
 return {headers:result.sheet.headers,rows:result.sheet.rows,name:sourceName(lang),source:sourceName(lang)}
}
function saveSnapshot(r,p,history,report,busyProject,manual=false){
 return locked(r.id,async()=>{
  const latest=await read('get',r.id)
  if(latest?.rev!==r.rev||latest.project!==p.id||latest.anchor!==r.anchor)fail('stale')
  if(busyProject?.()===p.id)fail('busy')
  if(history.at(-1).date!==localDay()||history.length!==p.history.length+1||history.at(-1).date<=p.history.at(-1).date)fail('date')
  // Project version comparison and both writes happen in one transaction.
  const {record,entry}=appendReport(p,report,history)
  await persist(record,{entry})
  // If metadata cannot be updated, the project's last date still prevents duplicates.
  await change(r.id,r.rev,x=>({...x,checked:Date.now(),saved:Date.now(),error:'',anchor:manual?history.at(-1).date:x.anchor})).catch(()=>{})
 })
}
async function refresh(r,ctx){
 const {busyProject,lang,readSource}=ctx
 if(!validLink(r)||r.cadence==='off'||busyProject?.()===r.project)return 'skipped'
 const day=localDay(),now=Date.now()
 if(r.error&&r.error!=='network'&&r.error!=='stale')return 'skipped'
 if(r.checked&&now>=r.checked&&localDay(new Date(r.checked))===day&&now-r.checked<(r.error==='network'?3600000:120000))return 'skipped'
 let claim
 try{
  const p=await getProject(r.project)
  if(!eligible(p))fail('baseline')
  if(p.history.length>=52)fail('full')
  const due=nextSync(p.history.at(-1).date,r.cadence)
  if(!due||day<due)return 'skipped'
  claim=await change(r.id,r.rev,x=>x.checked===r.checked&&x.anchor===r.anchor?{...x,checked:now}:undefined)
  if(!claim||busyProject?.()===p.id)return 'skipped'
  const l=lang()
  const sheet=await readComplete(readSource,r.id,l)
  const next=checkedSnapshot(p,r.anchor,sheet,day,l)
  const history=[...p.history,next]
  await saveSnapshot(r,p,history,weeklyReport(history,l),busyProject)
  return 'saved'
 }catch(e){
  const code=reason(e)
  if(code==='busy')return 'skipped'
  await change(r.id,r.rev,x=>x.checked===(claim?.checked??r.checked)?{...x,checked:now,error:code}:undefined).catch(()=>{})
  return 'failed'
 }
}
async function run(ctx,allowed){
 const result={saved:0,failed:0,skipped:0}
 try{
  for(const r of await read('all')){
   if(!validLink(r)||!allowed(r))continue
   const state=await refresh(r,ctx)
   result[state]++
  }
 }catch{result.failed++}
 return result
}
export function scanBackground({readSource,lang,projectIds,revisions}={}){
 const ids=new Set(Array.isArray(projectIds)?projectIds.filter(isId):[])
 if(!ids.size)return Promise.resolve({saved:0,failed:0,skipped:0})
 return run({readSource,lang},r=>ids.has(r.project)&&(!revisions||revisions[r.project]===r.rev))
}
function message(t,code){
 const messages={
  storage:t('Stockage local indisponible. Vérifiez l’espace et les permissions du navigateur.','Browser storage unavailable. Check available space and permissions.'),
  linked:t('Ce projet a déjà une source. Détachez-la avant d’en choisir une autre.','This project already has a source. Unlink it before choosing another.'),
  baseline:t('Commencez par enregistrer un relevé dans un projet que vous gérez.','Start by saving a snapshot in a project you own.'),
  access:t('Accès à la source indisponible. Vérifiez vos autorisations puis actualisez.','Source access unavailable. Check permissions and refresh.'),
  columns:t('Les colonnes ne correspondent plus. Vérifiez les noms et la sélection.','Columns no longer match. Check names and mapping.'),
  keys:t('Des identifiants sont vides ou en double. Vérifiez les lignes concernées.','Some IDs are blank or duplicated. Check the affected rows.'),
  status:t('Statut nouveau, ambigu ou modifié. Confirmez le sens des statuts.','A status is new, unclear or changed. Confirm the status meanings.'),
  drop:t('Certains dossiers du dernier relevé ont disparu. Vérifiez la couverture de la source.','Some cases disappeared since the last snapshot. Check source coverage.'),
  deadline:t('Échéance absente ou illisible. Vérifiez les dates.','Missing or unreadable deadline. Check dates.'),
  partial:t('La source est incomplète. Vérifiez l’accès et la taille de l’import.','The source is incomplete. Check your access and the import size.'),
  size:t('Tableau vide, trop volumineux ou non reconnu. Vérifiez la source.','Empty, oversized or unrecognised table. Check the source.'),
  full:t('Limite de 52 relevés atteinte. Choisissez un autre projet.','52 snapshots reached. Choose another project.'),
  date:t('Un relevé existe déjà pour aujourd’hui ou une date ultérieure. Aucun remplacement.','A snapshot already exists today or at a later date. Nothing was replaced.'),
  stale:t('Le projet ou la connexion a changé. Rechargez la page avant de réessayer.','Project or connection changed. Reload the page before trying again.'),
  busy:t('Quittez le projet avant d’actualiser.','Leave the project before refreshing.'),
  invalid:t('Vérifiez la source et le projet choisis.','Check the selected source and project.'),
  network:t('Lecture impossible. Vérifiez la connexion et réessayez.','Unable to read. Check the connection and try again.')
 }
 return messages[code]||messages.network
}
export function syncManager(ctx){
 const {t,esc,ic,lang,modal,note,readSource,busyProject}=ctx
 const cards=new Map()
 const when=d=>new Date(d+'T12:00:00').toLocaleDateString(lang(),{dateStyle:'medium'})
 const choices=()=>({off:t('Manuellement','Manual only'),daily:t('Chaque jour','Daily'),weekly:t('Tous les 7 jours','Every 7 days')})
 const btn=(name,label,icon='')=>`<button type="button" class="small" data-sync="${name}">${icon?ic(icon):''}${label}</button>`
 function validProject(p){return eligible(p)&&isId(p.id)&&p.history.length<52}
 async function unlink(id,rev){
  await locked(id,()=>change(id,rev,()=>null))
  await draw(id)
 }
 async function initial(c,root){
  const sheet=await readComplete(readSource,c.id,lang())
  if(!root.isConnected||document.querySelector('#dialog')?.open)return
  weekly({...ctx,files:()=>[sheet]},[],async(history,report)=>{
   const name=document.querySelector('#firstProjectName')?.value.trim()
   if(!name)throw Error('invalid')
   if(!root.isConnected||await read('get',c.id))throw Error('stale')
   const plan=appendReport(newRecord(newData(name)),report,history)
   const p=await persist(plan.record,{entry:plan.entry})
   const row={id:c.id,project:p.id,rev:crypto.randomUUID(),cadence:'off',anchor:history[0].date,checked:0,saved:Date.now(),error:''}
   try{await locked(c.id,()=>change(c.id,null,()=>row))}
   catch{modal(t('Projet enregistré','Project saved'),'<p>'+t('Le premier relevé est dans le projet. Liez cette source manuellement pour continuer.','Your first snapshot is in the new project. Link the source manually to continue.')+'</p>');return}
   await draw(c.id)
   await setup(c,row)
  })
  const box=document.querySelector('#dialog .wk')
  if(box){
   box.querySelector('.wk-file').hidden=true
   box.querySelector('.wk-file').style.display='none'
   const l=document.createElement('label')
   l.textContent=t('Nom du nouveau projet','New project name')
   const field=document.createElement('input')
   field.maxLength=100;field.required=true;field.id='firstProjectName';field.value=c.title
   l.append(field);box.prepend(l)
   const save=box.querySelector('#wkSave')
   save.addEventListener('click',event=>{if(!field.value.trim()){event.stopImmediatePropagation();field.focus()}},true)
  }
 }
 async function setup(c,r){
  const [all,bound]=await Promise.all([listProjects(),read('all')])
  const taken=new Set(bound.filter(b=>b.id!==c.id).map(b=>b.project))
  const options=all.filter(p=>validProject(p)&&!taken.has(p.id))
  const title=t('Relevés du projet','Project snapshots')
  if(!options.length){
   const why=all.some(validProject)?'linked':all.some(eligible)?'full':'baseline'
   modal(title,`<div class="studio"><p>${message(t,why)}</p><p class="hint">${t('Ajoutez la source à vos tableaux, ouvrez Projets puis choisissez « Ajouter un relevé » pour valider les colonnes et les statuts.','Add the source to your tables, open Projects and choose “Add snapshot” to verify columns and statuses.')}</p>${ctx.bt('projects',t('Voir les projets','View projects'),'folder','light')}</div>`)
   return
  }
  modal(title,`<form class="studio traceSyncForm"><b>${esc(c.title)}</b>
    <label>${t('Projet à suivre','Project to track')}<select name="project">${options.map((p,i)=>`<option value="${i}" ${r?.project===p.id?'selected':''}>${esc(p.data.name)} · ${when(p.history.at(-1).date)}</option>`).join('')}</select></label>
    <div class="syncColumns"></div>
    <label>${t('Mise à jour des relevés','Update snapshots')}<select name="frequency">${Object.entries(choices()).map(([k,label])=>`<option value="${k}" ${r?.cadence===k?'selected':''}>${label}</option>`).join('')}</select></label>
    <p class="hint">${t('Trace ajoute au projet local les identifiants, les statuts, les numéros de ligne et les échéances choisies. Aucun envoi à l’équipe ou à l’IA. Vous pouvez détacher la source sans perdre les relevés.','Trace appends IDs, statuses, row numbers and selected deadlines to your local project. No sharing with your team or AI. Unlinking preserves saved snapshots.')}</p>
    <div class="syncAutomatic" hidden>
      <p class="hint syncDue"></p>
      <label class="inline"><input name="consent" type="checkbox">${t('J’autorise la lecture automatique de cette source et l’ajout de relevés sur cet appareil.','I allow this device to read this source and append snapshots automatically.')}</label>
    </div>
    <p class="issue" role="alert"></p><button class="primary" type="submit">${t('Enregistrer le suivi','Save tracking')}</button>
  </form>`)
  const form=document.querySelector('#dialog .traceSyncForm')
  const {project,frequency,consent}=form.elements
  const error=form.querySelector('[role=alert]')
  const chosen=()=>options[+project.value]
  function update(){
   const p=chosen(),last=p.history.at(-1)
   const meanings={open:t('ouvert','open'),closed:t('clos','closed'),unknown:t('à vérifier','review')}
   form.querySelector('.syncColumns').innerHTML=`<p>${last.columns.map(esc).join(' · ')}</p><details><summary>${t('Statuts du dernier relevé','Latest status mappings')}</summary>${last.labels.map(([label,cls])=>`<div>${esc(label)} → ${meanings[cls]||meanings.unknown}</div>`).join('')}</details>`
   const next=nextSync(last.date,frequency.value)
   form.querySelector('.syncAutomatic').hidden=!next
   if(next){
    const time=next<=localDay()?t('dès l’enregistrement','when saved'):t('à partir du ','on or after ')+when(next)
    form.querySelector('.syncDue').textContent=t(`Prochaine lecture ${time}. Trace vérifie la source à l’ouverture puis tant que l’application est ouverte. Une autorisation distincte est requise en arrière-plan. Au maximum un relevé par jour local. En cas d’écart de structure ou de dossier manquant, vous devrez vérifier le relevé.`,`Next read ${time}. Trace checks the source on opening and while the app stays open. Background access requires separate consent. At most one snapshot per local day. Changes in structure or missing cases require review.`)
   }
   consent.checked=false;consent.required=!!next
   error.textContent=''
  }
  project.onchange=frequency.onchange=update
  update()
  form.onsubmit=async e=>{
   e.preventDefault()
   const p=chosen(),cadence=frequency.value,auto=cadence!=='off'
   if(auto&&!consent.checked)return
   const submit=form.querySelector('button[type=submit]')
   submit.disabled=project.disabled=frequency.disabled=consent.disabled=true
   try{
    const current=await getProject(p.id)
    if(!validProject(current)||current.version!==p.version)fail('stale')
    if(!form.isConnected||!form.closest('dialog')?.open)return
    const row={id:c.id,project:p.id,rev:crypto.randomUUID(),cadence,anchor:p.history.at(-1).date,checked:0,saved:0,error:''}
    await locked(c.id,()=>change(c.id,r?.rev??null,()=>row))
    form.closest('dialog')?.close()
    await draw(c.id)
    if(auto)await scan()
   }catch(e){error.textContent=message(t,reason(e))}
   finally{submit.disabled=project.disabled=frequency.disabled=consent.disabled=false}
  }
 }
 async function manual(r,root){
  const p=await getProject(r.project)
  if(!eligible(p))fail('baseline')
  if(p.history.length>=52)fail('full')
  if(busyProject?.()===p.id)fail('busy')
  const day=localDay()
  if(day<=p.history.at(-1).date)fail('date')
  const sheet=await readComplete(readSource,r.id,lang())
  if((await read('get',r.id))?.rev!==r.rev)fail('stale')
  if(!root.isConnected||document.querySelector('#dialog')?.open)return
  let warning=''
  try{checkedSnapshot(p,r.anchor,sheet,day,lang())}
  catch(e){warning=message(t,reason(e))}
  weekly({...ctx,files:()=>[sheet]},p.history,async(history,report)=>{
   try{
    await saveSnapshot(r,p,history,report,busyProject,true)
    note(t('Relevé enregistré','Snapshot saved'))
    await draw(r.id)
   }catch(e){throw Error(message(t,reason(e)))}
  })
  const form=document.querySelector('#dialog .wk')
  if(!form)return
  // The reviewer can correct mappings but cannot substitute a different file.
  form.querySelector('.wk-file')?.remove()
  const date=form.querySelector('#wkDate')
  date.value=day;date.readOnly=true;date.onchange()
  const info=document.createElement('p')
  info.className=warning?'issue':'hint'
  info.textContent=p.data.name+' · '+(warning||t('Vérifiez les colonnes et les statuts avant l’ajout.','Review the columns and statuses before adding.'))
  form.prepend(info)
 }
 async function draw(id){
  const card=cards.get(id)
  if(!card)return
  const {root,c}=card
  if(!root.isConnected){cards.delete(id);return}
  const serial=card.serial=Symbol()
  try{
   const r=await read('get',id)
   const p=r&&await getProject(r.project)
   if(serial!==card.serial||!root.isConnected||cards.get(id)!==card)return
   const last=p?.history.at(-1)?.date
   const next=nextSync(last,r?.cadence)
   const issue=r&&(!eligible(p)?'baseline':p.history.length>=52?'full':r.error)
   const due=next&&next<=localDay()?t('aujourd’hui','today'):next?when(next):''
   root.innerHTML=`<section class="traceSync">
    ${r?`<div class="syncTitle">${ic('folder')}<strong>${esc(p?.data?.name||t('Projet indisponible','Project unavailable'))}</strong></div>
    <span>${choices()[r.cadence]}${last?t(' · Dernier relevé le ',' · Latest snapshot ')+when(last):''}</span>
    ${issue?`<span class="syncWarn" role="status">${r.cadence!=='off'&&issue!=='network'&&issue!=='stale'?t('En pause. ','Paused. '):''}${message(t,issue)}</span>`:
     next?`<span>${t('Prochaine lecture · ','Next read · ')+due}</span>`:''}`:''}
    <div>${!r?btn('initial',t('Créer un suivi','Start tracking'),'add'):''}${r&&validProject(p)?btn('read',t('Actualiser','Refresh'),'reset'):''}${btn('setup',r?t('Régler','Settings'):t('Lier à un projet','Link to project'),r?'settings':'folder')}${r?btn('detach',t('Détacher','Unlink')):''}</div>
    <span class="syncFeedback" role="status"></span>
   </section>`
   root.onclick=async event=>{
    const button=event.target.closest('button[data-sync]')
    if(!button||button.disabled)return
    event.preventDefault();event.stopPropagation()
    const command=button.dataset.sync,feedback=root.querySelector('.syncFeedback')
    button.disabled=true
    feedback.textContent=command==='read'?t('Lecture en cours…','Reading…'):''
    try{
     if(command==='initial'){feedback.textContent=t('Lecture de la source…','Reading source…');await initial(c,root)}
     if(command==='setup')await setup(c,r)
     if(command==='read')await manual(r,root)
     if(command==='detach'){await unlink(id,r.rev);note(t('Source détachée. Les relevés sont conservés.','Source unlinked. Snapshots preserved.'))}
     feedback.textContent=''
    }catch(e){feedback.textContent=message(t,reason(e))}
    finally{button.disabled=false}
   }
  }catch{root.textContent=message(t,'storage')}
 }
 async function mount(root,c){
  for(const [id,card] of cards)if(!card.root.isConnected)cards.delete(id)
  if(!root||!isId(c?.id)||!['database','source','airtable','sheets'].includes(c.provider))return
  cards.set(c.id,{root,c:{id:c.id,title:c.title}})
  await draw(c.id)
 }
 let scanning
 function scan(){
  if(!scanning)scanning=run(ctx,()=>globalThis.document?.visibilityState!=='hidden').then(async result=>{
   if(result.saved||result.failed)await Promise.all(Array.from(cards.keys(),draw))
   return result
  }).finally(()=>{scanning=null})
  return scanning
 }
 return {mount,scan,unlink:id=>unlink(id)}
}
