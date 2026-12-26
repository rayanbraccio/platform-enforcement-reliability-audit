import googleIcon from './google-icon.mjs'
import {getBackupToken,endBackupLogin,mountBackupLogin} from './backup-login.mjs'
import chatIcon from './chatgpt-icon.mjs'
import {validTime,validZone} from './calendar.mjs'
import {cleanTeam,validDay,readVaultProjects,addVaultProjects} from './project-data.mjs'
import {listChats,restoreText,importChats} from './archive.mjs'

// Binary format 1. The authenticated header includes the format, salt and IV.
// Passwords and plaintext never enter the transport layer.
export const vaultLimit=10*1024*1024
const magic=Uint8Array.of(84,82,65,67,69,55,0,1)
const encoder=new TextEncoder()
const fail=(code='invalid')=>{throw Error(code)}
const requireValue=(ok,v)=>ok?v:fail()
const str=(v,max=512)=>requireValue(typeof v==='string'&&v.length<=max,v)
const arr=(v,max,fn,min=0)=>requireValue(Array.isArray(v)&&v.length<=max&&v.length>=min,v).map(fn)
const option=(v,values)=>requireValue(values.includes(v),v)
const stamp=v=>requireValue(Number.isSafeInteger(v)&&v>0&&v<8640000000000000,v)
const day=v=>requireValue(validDay(v),v)
const number=v=>requireValue(Number.isFinite(v),v)
const cell=v=>v==null?null:typeof v==='string'?str(v,2000000):number(v)
const field=v=>str(v,100000)
const kinds=['overview','compare','audit','template','chat','document','simulation','review']
function cleanTable(table){
 if(table===null)return null
 const headers=arr(table.headers,256,field,1)
 return {name:field(table.name),headers,rows:arr(table.rows,250000,row=>arr(row,headers.length,cell,headers.length))}
}
function cleanReport(r){
 const created=str(r.created,50)
 if(!Number.isFinite(Date.parse(created)))fail()
 const out={lang:option(r.lang,['fr','en']),kind:option(r.kind,kinds),created,title:field(r.title),subtitle:field(r.subtitle),
  chartTitle:field(r.chartTitle),kpis:arr(r.kpis,100,x=>({label:field(x.label),value:cell(x.value)})),
  bars:arr(r.bars,256,x=>({label:field(x.label),value:number(x.value)})),
  table:cleanTable(r.table),sources:arr(r.sources,5000,field),
  sections:arr(r.sections,20000,x=>({heading:field(x.heading),body:str(x.body,2000000)})),
  actions:arr(r.actions,5000,x=>({task:field(x.task),owner:field(x.owner),due:field(x.due),status:field(x.status)}))}
 if(r.trend)out.trend=arr(r.trend,52,x=>{
  const result={date:day(x.date)}
  for(const key of ['open','closed','added','reopened','resolved','missing','persistent','uncertain','overdue','noDue','returned','unclassified','repeat']){
   result[key]=x[key]===null?null:requireValue(Number.isSafeInteger(x[key])&&x[key]>=0,x[key])
  }
  return result
 })
 return out
}
function cleanHistory(history){
 let previous=''
 return arr(history,52,h=>{
  if(day(h.date)<=previous)fail()
  previous=h.date
  const labels=arr(h.labels,100,pair=>{
   if(!Array.isArray(pair)||pair.length!==2)fail()
   return [str(pair[0],256),option(pair[1],['open','closed','unknown'])]
  })
  const rows=arr(h.rows,100000,row=>{
   if(!Array.isArray(row)||row.length!==4)fail()
   const [id,c,n,due]=row
   if(!Number.isInteger(c)||c< -1||c>=labels.length||!Number.isSafeInteger(n)||n<1)fail()
   return [str(id,256),c,n,due===''||due==='?'?due:day(due)]
  },1)
  return {date:h.date,source:str(h.source),columns:arr(h.columns,3,x=>str(x,256),2),labels,rows}
 })
}
function cleanProject(p){
 const out={updated:stamp(p.updated),data:cleanTeam(p.data),history:cleanHistory(p.history),
  reports:arr(p.reports,10000,x=>({at:stamp(x.at),title:field(x.title),kind:option(x.kind,[...kinds,'series']),report:cleanReport(x.report)}))}
 if(p.memo){
  const m=p.memo,target=number(m.target??0)
  if(target<0||target>100)fail()
  out.memo={rules:str(m.rules??'',12000),definitions:str(m.definitions??'',4000),procedure:str(m.procedure??'',24000),target,
   events:arr(m.events??[],100,x=>({at:stamp(x.at),text:str(x.text,2000)}))}
 }
 if(p.review){
  const r=p.review
  if(r.threshold<0||r.threshold>100)fail()
  out.review={cadence:option(r.cadence,['off','daily','weekly']),next:r.next===''?'':day(r.next),threshold:number(r.threshold)}
  if(r.time!=null){if(!validTime(r.time))fail();out.review.time=r.time}
  if(r.zone!=null){if(!validZone(r.zone))fail();out.review.zone=r.zone}
  if(r.source&&!/(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(str(r.source,200)))out.review.source=r.source
 }
 return out
}
export async function cleanVault(raw){
 try{
  if(raw.format!=='trace-vault-1'||!Array.isArray(raw.chats)||!Array.isArray(raw.drafts))fail()
  const projects=arr(raw.projects,5000,cleanProject)
  const chats=raw.chats.length?restoreText(JSON.stringify({format:'trace-conversations-v1',conversations:raw.chats})):[]
  const drafts=raw.drafts.length?arr(raw.drafts,5000,(await import('./documents.mjs')).cleanVaultDraft):[]
  const data={format:'trace-vault-1',at:stamp(raw.at),projects,chats,drafts}
  if(!projects.length&&!chats.length&&!drafts.length)fail('empty')
  return data
 }catch(e){fail(e.message==='empty'?'empty':'invalid')}
}
function encodeBackup(snapshot){
 // Redact invitation fragments pasted into otherwise valid free text as well.
 const text=JSON.stringify(snapshot,(_,v)=>typeof v==='string'?v
  .replace(/#team=v1\.[\w.-]+/gi,'#team=…')
  .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi,'Bearer …'):v)
 if(text.length>vaultLimit-52)fail('large')
 const bytes=encoder.encode(text)
 if(bytes.length>vaultLimit-52)fail('large')
 return bytes
}
async function derive(password,header){
 if(typeof password!=='string'||password.trim().length<12||password.length>512)fail('password')
 if(!globalThis.crypto?.subtle)fail('crypto')
 const base=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:header.subarray(8,24),iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
const params=header=>({name:'AES-GCM',iv:header.subarray(24),additionalData:header,tagLength:128})
export async function sealBackup(raw,password){
 const input=encodeBackup(await cleanVault(raw))
 const header=crypto.getRandomValues(new Uint8Array(36))
 header.set(magic)
 const key=await derive(password,header)
 const ciphertext=await crypto.subtle.encrypt(params(header),key,input)
 const output=new Uint8Array(36+ciphertext.byteLength)
 output.set(header);output.set(new Uint8Array(ciphertext),36)
 return output
}
export async function unlockBackup(bytes,password){
 if(bytes.byteLength>vaultLimit)fail('large')
 const data=new Uint8Array(bytes),header=data.subarray(0,36)
 if(data.byteLength<=52||magic.some((b,i)=>header[i]!==b))fail('invalid')
 const key=await derive(password,header)
 let raw
 try{
  const plain=await crypto.subtle.decrypt(params(header),key,data.subarray(36))
  raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain))
 }catch{fail('unlock')}
 return cleanVault(raw)
}
export async function readBackup(){
 const docs=await import('./documents.mjs')
 const [projects,chats,drafts]=await Promise.all([readVaultProjects(),listChats(),docs.exportVaultDrafts()])
 return {format:'trace-vault-1',at:Date.now(),projects,chats,drafts}
}
async function fingerprint(object){
 const hash=await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify(object)))
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
export async function restoreBackup(raw){
 const data=await cleanVault(raw)
 const projects=await Promise.all(data.projects.map(async p=>({...p,fingerprint:await fingerprint(p)})))
 // A changed chat with an existing ID gets a separate copy. Identical replies
 // are skipped, even when the previous restore already had to assign a new ID.
 const chatKey=({title,updated,turns})=>JSON.stringify([title,updated,turns])
 const current=await listChats(),seen=new Set(current.map(chatKey))
 const incoming=[]
 for(const chat of data.chats){
  const key=chatKey(chat)
  if(seen.has(key))continue
  incoming.push({...chat,id:crypto.randomUUID()})
  seen.add(key)
 }
 const added={projects:0,chats:0,drafts:0}
 try{
  added.projects=await addVaultProjects(projects)
  if(incoming.length)added.chats=await importChats(incoming)
  if(data.drafts.length){
   const {cleanVaultDraft,exportVaultDrafts,importVaultDrafts}=await import('./documents.mjs')
   const key=d=>JSON.stringify({...cleanVaultDraft(d),id:null})
   const present=new Set((await exportVaultDrafts()).map(key))
   const drafts=data.drafts.filter(d=>{
    const value=key(d)
    if(present.has(value))return false
    present.add(value);return true
   })
   if(drafts.length)added.drafts=await importVaultDrafts(drafts)
  }
 }catch{fail(added.projects||added.chats?'partial':'storage')}
 return added
}

async function accountRequest(method='GET',account=null,bytes){
 const headers=new Headers()
 const token=getBackupToken()
 if(token)headers.set('x-trace-access',token)
 if(account){
  headers.set('X-Trace-Account',account.account)
  if(account.revision)headers.set('If-Match',account.revision)
  else if(method==='PUT')headers.set('If-None-Match','*')
  else fail('stale')
 }
 if(bytes)headers.set('Content-Type','application/octet-stream')
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),45000)
 try{
  const res=await fetch(account?'/api/vault':'/api/me',{method,headers,body:bytes,credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'strict-origin',signal:abort.signal})
  if(!res.ok)fail(({401:'login',404:'stale',409:'stale',412:'stale',413:'large',428:'stale'})[res.status]||'offline')
  if(account&&method==='GET'){
   if(!res.headers.get('Content-Type')?.startsWith('application/octet-stream')||Number(res.headers.get('Content-Length'))>vaultLimit)fail('invalid')
   return new Uint8Array(await res.arrayBuffer())
  }
  if(!res.headers.get('Content-Type')?.includes('application/json'))fail('offline')
  const result=await res.json()
  if(!account&&typeof result?.signedIn!=='boolean')fail('offline')
  return result
 }catch(e){if(['login','stale','large','invalid'].includes(e.message))throw e;fail('offline')}
 finally{clearTimeout(timer)}
}
function download(bytes){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
 a.href=url
 a.download='Trace-'+new Date().toISOString().slice(0,10)+'.trace'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function vault(ctx){
 const {t,esc,ic,bt,sq,lang,note,show}=ctx
 const byId=id=>document.getElementById(id)
 let remote=null,rendered=null,refreshId=0
 const when=n=>new Date(n).toLocaleString(lang(),{dateStyle:'medium',timeStyle:'short'})
 const size=n=>Math.ceil(n/1024).toLocaleString(lang())+t(' Ko',' KB')
 function errorText(error){
  return ({
   invalid:t('Le format des données est invalide ou incompatible. Utilisez un fichier .trace créé avec cette version.','Invalid or incompatible data. Use a .trace file created with this version.'),
   large:t('La sauvegarde dépasse la limite de 10 Mo.','This backup exceeds the 10 MB limit.'),
   password:t('Choisissez au moins 12 caractères, hors espaces au début et à la fin.','Use at least 12 characters, excluding leading and trailing spaces.'),
   mismatch:t('Les deux phrases ne correspondent pas.','The passphrases do not match.'),
   empty:t('Enregistrez d’abord un projet, une conversation ou un document.','Save a project, conversation or document first.'),
   crypto:t('Le chiffrement nécessite un navigateur récent et une connexion HTTPS.','Encryption requires a modern browser and HTTPS.'),
   unlock:t('Phrase secrète incorrecte ou sauvegarde endommagée. Aucune donnée ajoutée.','Incorrect passphrase or damaged backup. Nothing was added.'),
   stale:t('Le compte ou la sauvegarde a changé. Revenez aux sauvegardes pour vérifier la version actuelle.','Account or backup changed. Return to backups and check the current version.'),
   login:t('Reconnectez-vous au compte pour continuer.','Please sign in again to continue.'),
   offline:t('Compte inaccessible. Vérifiez votre connexion ou utilisez un fichier local.','Account unavailable. Check your connection or use a local file.'),
   partial:t('Restauration partielle. Vérifiez le stockage du navigateur et les éléments déjà ajoutés avant de réessayer.','Partial restore. Check browser storage and the items already added before retrying.')
  })[error?.message]||t('Lecture ou écriture impossible. Vérifiez le stockage du navigateur.','Cannot read or write data. Check browser storage.')
 }
 const stats=data=>'<dl class="vault-stats">'+[
  [data.projects.length,t('Projets','Projects')],
  [data.projects.reduce((sum,p)=>sum+p.reports.length,0),t('Bilans','Reports')],
  [data.chats.length,t('Conversations','Chats')],
  [data.drafts.length,t('Documents','Documents')]
 ].map(([n,label])=>'<div><dt>'+label+'</dt><dd>'+n.toLocaleString(lang())+'</dd></div>').join('')+'</dl>'
 function accountView(o,compact){
  const copy=o.size?esc(when(o.savedAt))+' · '+esc(size(o.size)):t('Aucune sauvegarde sur ce compte.','No backup on this account.')
  const session=o.via==='supabase'?t('La session se termine si vous rechargez cet onglet.','Reloading this tab ends the session.'):''
  return `<div class="vault-profile"><span class="vault-id">${ic('check')}<b>${esc(o.email)}</b></span>${o.via==='supabase'?bt('vault-end',t('Déconnexion','Sign out'),'','text'):`<a href="/signout-with-chatgpt" target="_top">${t('Déconnexion','Sign out')}</a>`}</div>
   ${session?'<p>'+session+'</p>':''}
   ${compact?'':`<div class="vault-saved"><p>${copy}</p>
   <div class="vault-buttons">${bt('vault-push',o.size?t('Remplacer','Replace'):t('Sauvegarder','Back up'),'upload','primary')}${o.size?bt('vault-pull',t('Restaurer','Restore'),'download','light')+sq('vault-delete','delete',t('Supprimer la sauvegarde du compte','Delete account backup')):''}</div></div>`}`
 }
 // Reuse the same login controls and source of truth on Connections and Backups.
 // Prevent requests from a previous view from replacing a newer login.
 async function access(root,compact=true){
  if(!root?.isConnected)return
  rendered={root:new WeakRef(root),compact}
  const run=++refreshId
  remote=null
  root.innerHTML=`<div class="vault-access${compact?' vault-short':''}">
   <div class="vault-heading"><h2>${t('Accès aux sauvegardes','Backup access')}</h2>
   ${compact?bt('vault-open',t('Gérer mes sauvegardes','Manage backups'),'arrow','vault-manage'):''}</div>
   ${compact?'<p>'+t('Les analyses et les fichiers locaux restent accessibles sans compte.','Local files and analysis work without an account.')+'</p>':''}
   <div class="vault-now"><p role="status">${t('Vérification du compte…','Checking account…')}</p></div>
   <div class="vault-choices"></div>
  </div>`
  const panel=root.querySelector('.vault-now'),methods=root.querySelector('.vault-choices')
  let o=null,offline=false
  try{o=await accountRequest()}catch{offline=true}
  if(!root.isConnected||run!==refreshId)return
  if(o&&!o.signedIn&&getBackupToken())void endBackupLogin()
  remote=o
  if(offline)panel.innerHTML=`<div class="vault-alert"><p>${errorText(Error('offline'))}</p>${bt('vault-refresh',t('Réessayer','Retry'),'reset','small')}</div>`
  else panel.innerHTML=o.signedIn?accountView(o,compact):''
  await mountBackupLogin(methods,{t,esc,ic,googleIcon,chatIcon,compact,account:o,offline},refresh)
 }
 function refresh(){
  const root=rendered?.root.deref()
  if(root?.isConnected)return access(root,rendered.compact)
 }
 function render(){
  byId('main').innerHTML=`<div class="hub vault-hub">
   <h1>${t('Compte et sauvegardes','Account and backups')}</h1>
   <p class="vault-lead">${t('Créez une copie chiffrée pour changer d’appareil ou garder une trace de votre travail. La sauvegarde est manuelle.','Create an encrypted copy to move devices or keep a record of your work. Backups are manual.')}</p>
   <section id="vaultAccount"></section>
   <p role="status" id="vaultResult"></p>
   <div class="vault-grid">
    <section class="vault-card"><h2>${ic('archive')}${t('Fichier chiffré','Encrypted file')}</h2>
     <p>${t('Sans compte. Téléchargez un fichier .trace puis ouvrez-le sur l’appareil de votre choix.','No account needed. Download a .trace file and open it on another device.')}</p>
     <div class="vault-buttons">${bt('vault-export',t('Télécharger','Download'),'download','primary')}${bt('vault-import',t('Restaurer un fichier','Restore file'),'upload','light')}</div></section>
    <section class="vault-card"><h2>${ic('folder')}${t('Dans ce navigateur','In this browser')}</h2><div id="vaultStats" role="status">…</div>
     <p>${t('Les copies incluent les relevés, les actions et les notes. Les pièces jointes, les liens de partage et les accès aux sources sont exclus.','Copies include snapshots, tasks and notes. Attachments, sharing links and source credentials are excluded.')}</p></section>
   </div>
   <div class="vault-foot">${ic('lock')}<div><b>${t('Gardez votre phrase secrète en lieu sûr.','Keep your passphrase safe.')}</b>
    <p>${t('Trace ne peut pas la récupérer. Une sauvegarde de 10 Mo maximum par compte. La déconnexion conserve les données locales.','Trace cannot recover it. Each account holds one backup of up to 10 MB. Signing out leaves your local data in place.')}</p>
   </div></div>
  </div>`
  const target=byId('vaultStats')
  readBackup().then(data=>{if(target.isConnected)target.innerHTML=stats(data)}).catch(e=>{if(target.isConnected)target.textContent=errorText(e)})
  return access(byId('vaultAccount'),false)
 }
 function finished(message,form){
  if(form.isConnected){
   render()
   byId('vaultResult').textContent=message
   byId('main').focus()
  }
  note(message)
 }
 // The backup form lives in the workspace. Its secret fields exist only
 // while that step is open. Navigating away must not revive the form.
 function prompt(title,content,submit,run,danger=false){
  byId('main').innerHTML=`<div class="hub vault-hub vault-step">
    <h1>${title}</h1>
    <form id="vaultForm" class="vault-form">${content}
     <p role="alert"></p>
     <div class="vault-buttons"><button class="${danger?'vault-danger':'primary'}" type="submit">${submit}</button>
     <button class="light" type="button">${t('Annuler','Cancel')}</button></div>
    </form></div>`
  const form=byId('vaultForm'),alert=form.querySelector('[role=alert]')
  const submitButton=form.querySelector('[type=submit]'),cancel=form.querySelector('[type=button]')
  const clear=()=>{form.reset();form.onsubmit=null;cancel.onclick=null}
  cancel.onclick=()=>{clear();render();byId('main').focus()}
  form.onsubmit=async e=>{
   e.preventDefault()
   if(submitButton.disabled||!form.isConnected)return
   const inputs=new FormData(form),controls=form.querySelectorAll('button,input')
   controls.forEach(x=>x.disabled=true)
   alert.textContent=''
   submitButton.textContent=t('Traitement…','Working…')
   try{
    const next=await run(inputs,form)
    const active=form.isConnected
    clear()
    if(active&&next)next()
   }catch(error){
    alert.textContent=errorText(error)
    if(['stale','login','offline'].includes(error.message)){
     form.reset()
     submitButton.hidden=true
     form.onsubmit=event=>event.preventDefault()
     cancel.textContent=t('Revenir aux sauvegardes','Back to backups')
    }
   }finally{
    submitButton.textContent=submit
    controls.forEach(x=>x.disabled=false)
   }
  }
  window.scrollTo(0,0)
  const first=form.querySelector('input')||cancel
  first.focus()
 }
 function preview(data){
  prompt(t('Vérifier la sauvegarde','Review backup'),
   `<p>${esc(when(data.at))}</p>${stats(data)}<p>${t('Les éléments seront ajoutés sur cet appareil sans écraser les données existantes. Les projets restaurés seront privés et indépendants.','Items will be added to this device without overwriting existing data. Restored projects will be private, independent copies.')}</p>`,
   t('Ajouter sur cet appareil','Add to this device'),async(_,form)=>{
    const result=await restoreBackup(data)
    document.dispatchEvent(new Event('trace:history'))
    const n=result.projects+result.chats+result.drafts
    finished(n?t(`Éléments ajoutés · ${n}`,`Items added · ${n}`):t('Ces éléments sont déjà présents.','These items are already here.'),form)
   })
 }
 function operation(action){
  const cloud=['push','pull','delete'].includes(action),account=remote
  if(cloud&&!account?.signedIn)return
  if(action==='delete'){
   return prompt(t('Supprimer la sauvegarde ?','Delete backup?'),
    `<p>${esc(account.email)} · ${esc(when(account.savedAt))}</p><p>${t('La copie du compte sera supprimée définitivement. Les fichiers et les données de cet appareil seront conservés.','The account copy will be permanently deleted. Files and data on this device will remain.')}</p>`,
    t('Supprimer définitivement','Delete permanently'),async(_,form)=>{
     await accountRequest('DELETE',account)
     finished(t('Sauvegarde du compte supprimée.','Account backup deleted.'),form)
    },true)
  }
  const save=action==='push'||action==='export'
  const password=`<label>${t('Phrase secrète','Passphrase')}<input type="password" name="password" required minlength="12" maxlength="512" autocomplete="${save?'new':'current'}-password"></label>`
  const fields=save?`<p>${t('Utilisez une phrase unique d’au moins 12 caractères. Si vous la perdez, Trace ne pourra pas déchiffrer cette sauvegarde.','Choose a unique passphrase of at least 12 characters. If you lose it, Trace cannot recover this backup.')}</p>
    ${password}<label>${t('Confirmer la phrase','Confirm passphrase')}<input type="password" name="confirm" required minlength="12" maxlength="512" autocomplete="new-password"></label>`:
    (cloud?'':`<label>${t('Fichier .trace','Trace file (.trace)')}<input type="file" name="backup" required accept=".trace,application/octet-stream"></label>`)+password
  const destination=cloud?`<p><b>${esc(account.email)}</b>${account.size?' · '+esc(when(account.savedAt)):''}</p>`:''
  const warning=cloud&&save&&account.size?`<p class="vault-warning">${t('Vous remplacerez la copie du compte par les données de cet appareil. Cette action est irréversible.','This device’s data will replace your account backup. This cannot be undone.')}</p>`:''
  prompt(save?t('Créer une sauvegarde','Create backup'):t('Ouvrir une sauvegarde','Open backup'),
   destination+warning+fields,
   save?(cloud?(account.size?t('Chiffrer et remplacer','Encrypt and replace'):t('Chiffrer et sauvegarder','Encrypt and back up')):t('Chiffrer et télécharger','Encrypt and download')):t('Déchiffrer et vérifier','Decrypt and review'),
   async (fields,form)=>{
    const password=fields.get('password')
    if(save){
     if(password!==fields.get('confirm'))fail('mismatch')
     const bytes=await sealBackup(await readBackup(),password)
     if(!form.isConnected)return
     if(cloud)await accountRequest('PUT',account,bytes)
     else download(bytes)
     finished((cloud?t('Copie sauvegardée sur le compte','Account backed up'):t('Téléchargement lancé','Download started'))+' · '+size(bytes.length),form)
    }else{
     const file=fields.get('backup')
     if(file&&file.size>vaultLimit)fail('large')
     const data=await unlockBackup(cloud?await accountRequest('GET',account):await file.arrayBuffer(),password)
     return ()=>preview(data)
    }
   })
 }
 return {render,access,dispatch(a){
  if(!a.startsWith('vault-'))return false
  if(a==='vault-open')show('vault')
  else if(a==='vault-refresh')refresh()
  else if(a==='vault-end'){remote=null;void endBackupLogin();refresh()}
  else if(['vault-push','vault-pull','vault-import','vault-export','vault-delete'].includes(a))operation(a.slice(6))
  return true
 }}
}
