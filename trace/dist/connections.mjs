import {providerArt,providerMark} from './sources-art.mjs'
import {listProjects,persist} from './project-data.mjs'
import {parseFile} from './parse.mjs'
import {asFile,listSources,requestSource,saveSource,removeSource,getConnection,oauthStatus,oauthRequest} from './source-store.mjs'
export {asFile} from './source-store.mjs'
const bad=()=>{throw Error('link')}
export function resource(provider,raw){
 const value=raw.trim()
 const link=value.startsWith('https://')?new URL(value):null
 if(provider==='sheets'){
  const id=link?.pathname.match(/^\/spreadsheets\/d\/e\/(2PACX-[\w-]{25,256})\/pub(?:html)?\/?$/)?.[1]
  if(!id||link.hostname!=='docs.google.com')bad()
  return {id,gid:link.searchParams.get('gid')||new URLSearchParams(link.hash.slice(1)).get('gid')||''}
 }
 if(provider==='airtable'){
  const [id,table]=link?.pathname.split('/').slice(1,3)||[]
  if(link?.hostname!=='airtable.com'||!/^app[a-zA-Z0-9]{10,30}$/.test(id)||!/^tbl[a-zA-Z0-9]{10,30}$/.test(table))bad()
  return {id,table}
 }
 if(link&&!/(^|\.)notion\.(so|site|com)$/.test(link.hostname))bad()
 const id=(link?.pathname||value).replace(/\/$/,'').replaceAll('-','').match(/[a-fA-F0-9]{32}$/)?.[0]
 if(!id)bad()
 return {id}
}
export function trelloTable(obj){
 if(!Array.isArray(obj?.lists)||!Array.isArray(obj?.cards)||!obj.cards.length)bad()
 const lists=new Map(obj.lists.map(l=>[l.id,l.name]))
 const names=new Map((obj.members||[]).map(u=>[u.id,u.fullName||u.username]))
 return {headers:['Trello ID','Card','List','Due','Completed','Archived','Labels','Members','URL'],rows:obj.cards.map(c=>[c.id,c.name,lists.get(c.idList)||'',c.due||'',c.dueComplete===true?'yes':'no',c.closed?'yes':'no',(c.labels||[]).map(l=>l.name).join(', '),(c.idMembers||[]).map(id=>names.get(id)||id).join(', '),c.shortUrl||''])}
}
export function connections(ctx){
 const {t,esc,bt,modal,attach,loadTables,lang,note,sync,show,ic}=ctx
 let credentials=null
 const $=q=>document.querySelector(q)
 const providers=()=>[
  ['notion','Notion',t('Résumez une page ou suivez les dossiers d’une base de données.','Summarise a page or track cases in a database.')],
  ['airtable','Airtable',t('Comparez les statuts des dossiers d’une même table.','Compare the status of records in a table.')],
  ['sheets','Google Sheets',t('Ouvrez une feuille déjà publiée sur le Web au format CSV.','Open a sheet already published on the web as a CSV.')],
  ['trello','Trello',t('Retrouvez les cartes et les échéances d’un export JSON.','Review cards and due dates from a JSON export.')]]
 function render(){
  $('#main').innerHTML=`<div class="hub startConnect">
  <h1>${t('Connexions','Connections')}</h1>
  <section id="traceAccess"></section>
  <div class="sourcesHeading"><h2>${t('Importer mes données','Import my data')}</h2><p>${t('Vérifiez l’aperçu avant l’import. Trace ne modifie aucune source.','Check the preview before importing. Trace leaves the source unchanged.')}</p></div>
  <section id="savedSources" hidden></section><div id="oauthNotice" role="status"></div>
  <section class="providerGrid" aria-label="${t('Sources disponibles','Available sources')}">${providers().map(([key,title,desc])=>`<article class="sourceCard source-${key}">
   ${providerArt(key)}
   <div class="srcBody"><h2>${title}</h2><p>${desc}</p>
   <div class="sourceLinks" data-provider="${key}"></div>
   ${bt('connect-source:'+key,key==='trello'?t('Choisir un fichier JSON','Choose JSON file'):key==='sheets'?t('Coller un lien publié','Paste a published link'):t('Lire depuis ','Read from ')+title,key==='trello'?'folder':'plugs','light')}</div></article>`).join('')}</section>
  <div class="connNote"><span class="privateGlyph">${ic('lock')}</span><div>
   <h2>${t('Tableau confidentiel ?','Working with private data?')}</h2>
   <p>${t('Analysez un fichier Excel ou CSV sur cet appareil sans le publier sur le Web.','Analyse an Excel or CSV file on this device without publishing it on the web.')}</p></div>
   ${bt('upload',t('Importer un fichier privé','Import a private file'),'upload','light')}</div>
  <section class="sourceSafety"><h3>${t('Où sont conservés mes accès ?','Where are my credentials stored?')}</h3>
   <p>${t('Par défaut, un jeton de lecture est temporaire. Si vous mémorisez une source, Trace conserve sa référence et chiffre le jeton saisi dans ce navigateur. Ces accès sont exclus des sauvegardes.','Read tokens are temporary by default. If you save a source, Trace keeps its reference and encrypts the token you entered in this browser. Backups exclude these credentials.')}</p>
   <p>${t('Évitez les profils partagés. Pour couper l’accès, retirez la source ici, puis révoquez l’autorisation chez le fournisseur. Les relevés déjà enregistrés restent dans vos projets.','Avoid shared browser profiles. To end access, remove the source here and revoke permission with your provider. Your existing snapshots stay in your projects.')}</p>
  </section></div>`
  ctx.access?.($('#traceAccess'));refreshSaved();providersUI()
 }
 async function providersUI(){
  const main=$('.startConnect')
  const url=new URL(location.href),state=url.searchParams.get('oauth')
  if(['airtable','notion','cancelled','error'].includes(state)){
   const success=state==='airtable'||state==='notion'
   $('#oauthNotice').textContent=success?t('Autorisation reçue. Vérification du compte…','Authorisation received. Checking account…'):state==='cancelled'?t('Connexion annulée.','Connection cancelled.'):t('Connexion impossible. Réessayez depuis la source.','Connection failed. Retry from the provider card.')
   url.searchParams.delete('oauth')
   history.replaceState(null,'',url)
  }
  credentials=null
  const o=await oauthStatus().catch(()=>null)
  if(!o||!main?.isConnected)return
  credentials=o
  if(['notion','airtable'].includes(state))$('#oauthNotice').textContent=o[state]?.connected?t('Compte connecté. Choisissez maintenant une source.','Account connected. Choose a source now.'):t('Vérifiez le compte et recommencez.','Check account and try again.')
  for(const name of ['notion','airtable']){
   const item=o[name],el=main.querySelector('[data-provider="'+name+'"]')
   if(!item?.configured)continue
   el.innerHTML=!o.signedIn?`<a class="light" href="/signin-with-chatgpt?return_to=${encodeURIComponent('/?lang='+lang()+'&view=connections')}" target="_top">${t('Se connecter à Trace','Sign in to Trace')}</a>`:item.connected?`<span>${t('Compte connecté','Account connected')}</span>${bt('connect-off:'+name,t('Déconnecter','Disconnect'),'','small')}`:bt('connect-oauth:'+name,t('Autoriser l’accès','Authorise access'),'plugs','primary')
  }
 }
 function problem(e){
  const code=String(e.code||e.message)
  if(['401','account','login','reconnect','access','403'].includes(code))return t('Accès refusé ou expiré. Vérifiez le compte et les droits, puis reconnectez la source.','Access expired or denied. Check account and permissions and reconnect the source.')
  if(code==='link')return t('Vérifiez le format du lien ou de l’identifiant.','Check the URL or ID format.')
  if(['404','source'].includes(code))return t('Source introuvable ou non partagée.','Source missing or not shared.')
  if(['413','large'].includes(code))return t('Source trop volumineuse. Importez un fichier local.','Source too large. Import a local file.')
  if(['422','empty'].includes(code))return t('Aucun contenu exploitable.','No readable content.')
  if(['429','limit','busy'].includes(code))return t('Trop de requêtes. Réessayez dans une minute.','Too many requests. Retry in a minute.')
  return t('Lecture impossible. Vérifiez la source, son format et la connexion.','Could not read. Check the source, format and network.')
 }
 function sourceName(provider){return provider==='sheets'?'Google Sheets':provider==='airtable'?'Airtable':'Notion'}
 async function refreshSaved(){
  const root=$('#savedSources')
  if(!root)return
  let all
  try{all=await listSources()}catch{return}
  if(!root.isConnected)return
  root.hidden=!all.length
  root.innerHTML=`<h2>${t('Sur cet appareil','On this device')}</h2>${all.map((item,i)=>`<article class="storedSource"><div class="storedTop"><div class="storedMeta">${providerMark(item.provider)}<div><span class="savedAccess">${sourceName(item.provider)} · ${item.auth==='oauth'?t('Compte connecté','Connected account'):item.auth==='local'?t('Accès local','Local access'):t('Feuille publique','Public sheet')}</span><h3>${esc(item.title)}</h3></div></div><div class="projectBtns">${bt('connect-read:'+item.id,t('Voir l’aperçu','Preview'),'reset','primary')}${bt('connect-remove:'+item.id,t('Retirer','Remove'),'','small')}</div></div><div id="syncArea${i}"></div></article>`).join('')}`
  all.forEach((item,i)=>{if(item.provider!=='page')Promise.resolve(sync.mount($('#syncArea'+i),item)).catch(()=>{})})
 }
 async function forget(id){
  const item=(await listSources()).find(x=>x.id===id)
  if(!item)return
  modal(t('Retirer cette source ?','Remove this source?'),`<div class="studio"><p>${esc(item.title)}</p><p>${t('Le suivi automatique associé s’arrêtera. Les relevés existants seront conservés. Révoquez aussi l’accès chez le fournisseur si nécessaire.','Automatic imports will stop. Existing snapshots are kept. Revoke access with the provider if needed.')}</p><button class="primary" type="button" id="forgetAccess">${t('Retirer de cet appareil','Remove from this device')}</button></div>`)
  $('#forgetAccess').onclick=async e=>{
   e.currentTarget.disabled=true
   try{await sync.unlink(id);await removeSource(id)}
   catch{e.target.disabled=false;note(t('Suppression impossible. Vérifiez le stockage.','Could not remove. Check browser storage.'));return}
   show('connections',false)
  }
 }
 async function reopen(id){
  modal(t('Actualisation','Refreshing'),'<progress></progress>')
  const marker=$('dialog progress'),abort=new AbortController()
  $('#dialog').addEventListener('close',()=>{if(!marker.isConnected||!$('#dialog').open)abort.abort()},{once:true})
  const request=await getConnection(id)
  const res=await requestSource(request,abort.signal)
  if(abort.signal.aborted||!marker.isConnected||!$('#dialog').open)return
  if(res.sources)throw Error('source')
  await preview(res,sourceName(request.provider),null,marker)
 }
 async function authorise(key,disconnect){
  if(!credentials?.signedIn||!credentials[key]?.configured)return
  const account=credentials.account
  if(!disconnect){
   const {url}=await oauthRequest(key,'start',account,{lang:lang()})
   const to=new URL(url)
   if(to.protocol!=='https:'||!['api.notion.com','www.notion.so','airtable.com'].includes(to.hostname))throw Error('link')
   location.assign(to.href);return
  }
  modal(t('Déconnecter le compte ?','Disconnect account?'),`<div class="studio"><p>${t('Les sources liées à ce compte cesseront de fonctionner. Les relevés et les autres modes de connexion restent disponibles.','Sources using this account will stop updating. Existing snapshots and other access methods remain available.')}</p><button class="primary" id="oauthConfirm" type="button">${t('Déconnecter','Disconnect')}</button></div>`)
  $('#oauthConfirm').onclick=async e=>{
   e.currentTarget.disabled=true
   try{
    const result=await oauthRequest(key,'disconnect',account)
    show('connections')
    if(!result.revoked)modal(t('Compte déconnecté','Account disconnected'),`<p>${t('L’accès a été retiré de Trace. Révoquez également l’autorisation dans les paramètres du fournisseur.','Access was removed from Trace. Revoke the grant in your provider settings too.')}</p>`)
   }catch(e){modal('Trace',esc(problem(e)))}
  }
 }
 async function procedure(root){
  const all=await listProjects().catch(()=>[])
  const options=all.filter(x=>!x.remote||x.remote.access?.role==='owner')
  if(!options.length||!root?.isConnected)return
  root.innerHTML=`<details class="actionPanel"><summary>${t('Ajouter à la procédure privée d’un projet','Append to a project’s private procedure')}</summary>
    <p class="hint">${t('Le texte ci-dessus sera ajouté à la procédure sur cet appareil. Aucun envoi à l’équipe ou à l’IA.','This excerpt will be appended to the procedure on this device. Nothing goes to the team or AI.')}</p>
    <label>${t('Projet','Project')}<select id="procProject">${options.map((p,i)=>'<option value="'+i+'">'+esc(p.data.name)+'</option>').join('')}</select></label>
    <button id="appendProc" type="button" class="light">${t('Ajouter cet extrait','Append excerpt')}</button><p role="alert"></p></details>`
  root.querySelector('#appendProc').onclick=async e=>{
   const p=options[+root.querySelector('select').value],m=p.memo||{},excerpt=$('#excerpt').value.trim(),status=root.querySelector('[role=alert]')
   const text=[m.procedure,'Notion · '+new Date().toLocaleDateString(lang()),excerpt].filter(Boolean).join('\n\n')
   if(!excerpt||text.length>24000){status.textContent=t('Vérifiez l’extrait et la limite de 24 000 caractères par procédure.','Check the excerpt and the 24,000 character limit for the full procedure.');return}
   const btn=e.currentTarget
   btn.disabled=true
   try{
    await persist({...p,memo:{...m,procedure:text,events:[...(m.events||[]),{at:Date.now(),text:t('Extrait Notion ajouté à la procédure.','Notion excerpt appended to procedure.')}].slice(-100)}})
    if(root.isConnected){status.textContent=t('Enregistré dans ','Saved to ')+p.data.name;btn.textContent=t('Extrait ajouté','Excerpt added')}
   }catch{btn.disabled=false;status.textContent=t('Le projet a changé ou le stockage est indisponible. Rouvrez l’aperçu.','The project changed or storage is unavailable. Reopen the preview.')}
  }
 }
 async function preview(res,title,input,f){
    const file=res.text?null:asFile(res,title)
    const sheet=file?(await parseFile(file,lang()))[0]:null
    if(!f.isConnected||!$('#dialog').open)return
    modal(title+' · '+t('Aperçu','Preview'),`<div class="studio sourcePreview">${res.text?`<label>${t('Extrait modifiable pour l’assistant','Editable excerpt for the assistant')}<textarea id="excerpt" rows="12" maxlength="14000">${esc(res.text.slice(0,14000))}</textarea></label>`:
     `<p class="srcSummary">${ic('table')} <strong>${sheet.rows.length.toLocaleString(lang())} ${sheet.rows.length===1?t('ligne','row'):t('lignes','rows')}</strong> · ${sheet.headers.length} ${sheet.headers.length===1?t('colonne','column'):t('colonnes','columns')}${sheet.rows.length>5?' · '+t('Aperçu des 5 premières lignes','First 5 rows shown'):''}</p><div class="scroll" tabindex="0" role="region" aria-label="${t('Aperçu du tableau','Table preview')}"><table><thead><tr>${sheet.headers.map(v=>'<th scope="col">'+esc(v.slice(0,100))+'</th>').join('')}</tr></thead><tbody>${sheet.rows.slice(0,5).map(row=>'<tr>'+row.map(v=>'<td>'+esc(v.slice(0,100))+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`}
     ${res.partial||res.incomplete||res.text?.length>14000?`<p role="alert">${t('Contenu partiel. Certains blocs, relations ou champs longs peuvent manquer. Vérifiez la source.','Partial content. Some blocks, relations or long fields may be missing. Check the source.')}</p>`:''}
     ${res.text?'<div id="saveProcedure"></div>':''}
     ${input?`<details class="actionPanel" id="rememberPanel"><summary>${t('Mémoriser cette source sur l’appareil','Remember this source on this device')}</summary><p>${input.token?t('Le jeton sera chiffré et conservé dans ce navigateur pour les prochaines lectures. Toute personne utilisant ce profil pourra accéder à la source. Évitez les appareils partagés.','The token will be encrypted and stored in this browser for later reads. Anyone using this profile can access this source. Avoid shared devices.'):t('Cette référence restera dans ce navigateur. Les prochains imports se feront en un clic.','This reference will stay in this browser. Refresh it in one click.')}</p>
     <label>${t('Nom de la source','Source name')}<input id="sourceTitle" maxlength="90" value="${esc(title+' · '+(input.table||input.id).slice(-6))}"></label>
     <button id="storeSource" type="button" class="light">${t('Mémoriser sur cet appareil','Save on this device')}</button><span role="alert"></span></details>`:''}
     <button id="acceptSource" type="button" class="primary">${res.text?t('Joindre au chat','Attach to chat'):t('Ajouter le tableau','Add table')}</button></div>`,true)
    if(input){
     const btn=$('#storeSource')
     const release=()=>{btn.onclick=null;input=null}
     const cleanup=()=>{if(!btn.isConnected||!$('#dialog').open){release();$('#dialog').removeEventListener('close',cleanup)}}
     $('#dialog').addEventListener('close',cleanup)
     btn.onclick=async()=>{
      const name=$('#sourceTitle').value.trim()
      if(!name)return $('#sourceTitle').focus()
      btn.disabled=true
      try{await saveSource(input,name)}
      catch{btn.disabled=false;btn.nextElementSibling.textContent=t('Stockage local indisponible.','Local storage unavailable.');return}
      release()
      if(!btn.isConnected||!$('#dialog').open)return
      show('connections');note(t('Source mémorisée.','Source saved.'))
     }
    }
    if(res.text)procedure($('#saveProcedure'))
    $('#acceptSource').onclick=()=>res.text?attach([],$('#excerpt').value,t('Résume cette page et relève les décisions à confirmer.','Summarise this page and identify decisions to confirm.'),'Notion'):loadTables([file])
 }
 function open(key){
  const [,title]=providers().find(x=>x[0]===(key==='markdown'?'notion':key))
  const local=key==='trello'||key==='markdown',secret=key==='notion'||key==='airtable'
  const oauth=secret&&credentials?.[key]?.connected&&credentials?.account
  const hint=oauth?t('Accès du compte connecté. Vérifiez la source. Les filtres de la vue ne restreignent pas la lecture.','Using your connected account. Check the source. View filters do not limit reads.'):key==='markdown'?t('Dans Notion, exportez en Markdown et CSV. Décompressez l’archive, puis sélectionnez un fichier .md, .txt ou .csv. La lecture se fait sur cet appareil.','Export from Notion as Markdown and CSV. Unzip the archive and select one .md, .txt or .csv file. This is read on your device.'):key==='notion'?t('Dans Notion, créez une intégration interne avec le seul droit de lecture. Dans le menu de la page ou de la base, ajoutez cette connexion, puis copiez le lien de la source. Une vue filtrée lit la base complète.','Create an internal integration with read access only. Add it to the page or database in Notion, then copy the source link. Filtered views import the whole database.'):
  key==='airtable'?t('Créez un jeton limité à cette base avec data.records:read. Copiez le lien de la table. Toutes les lignes de la table seront lues, même si la vue est filtrée.','Create a data.records:read token limited to this base. Copy the table URL. All table records will be read, even if a view is filtered.'):
  local?t('Exportez votre tableau Trello en JSON. Le fichier sera traité sur cet appareil.','Export your Trello board as JSON. This file is processed on this device.'):
  t('Réservé aux données publiques. Utilisez le lien de publication de la feuille, avec /d/e/ et /pub. Pour les feuilles privées, importez un fichier Excel ou CSV.','Public data only. Use a published sheet URL with /d/e/ and /pub. For private sheets, import an Excel or CSV file.')
  modal(title,`<form class="studio sourceForm" id="linkForm" autocomplete="off"><div class="formTip">${providerMark(key==='markdown'?'notion':key)}<p>${hint}</p></div>${key==='notion'?bt('connect-source:markdown',t('Ouvrir un export Notion sans jeton','Open a Notion export without a token'),'upload','light'):''}
   ${key==='notion'?`<label>${t('Contenu','Content')}<select id="kind"><option value="page">Page</option><option value="database">${t('Base de données','Database')}</option><option value="source">${t('Identifiant de source de données','Data source ID')}</option></select></label>`:''}
   ${local?'<label>'+t('Fichier exporté','Exported file')+'<input type="file" id="board" accept="'+(key==='markdown'?'.md,.txt,.csv':'.json,application/json')+'" required></label>':`<label>${t('Lien de la source','Source URL')}<input id="address" maxlength="1800" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="https://…" required></label>`}
   ${secret&&!oauth?`<div class="keyField"><div><label for="access">${t('Jeton de lecture','Read token')}</label><a href="${key==='notion'?'https://app.notion.com/developers/connections':'https://airtable.com/create/tokens'}" rel="noopener noreferrer" target="_blank">${t('Gérer les accès sur ','Manage access in ')+title}</a></div><input id="access" type="password" maxlength="500" required autocomplete="off" spellcheck="false" aria-describedby="tokenInfo"></div><p class="hint" id="tokenInfo">${t('Le service de connexion de Trace sur Cloudflare transmet ce jeton à ','Trace’s Cloudflare connector forwards this token to ')}${title}${t(' pour lire la source. Il reste temporaire sauf si vous mémorisez la source. Aucun envoi à l’IA. Limite de 1 000 lignes par import.',' to read the source. It stays temporary unless you choose to remember the source. No AI submission. Maximum 1,000 records per import.')}</p>`:''}
   <div id="sources"></div><span class="issue" role="alert"></span><button type="submit" class="primary">${t('Afficher l’aperçu','Show preview')}</button></form>`)
  const f=$('#linkForm'), d=$('#dialog'), abort=new AbortController()
  d.addEventListener('close',()=>{if(!d.open||!f.isConnected){abort.abort();f.reset()}},{once:true})
  const clear=()=>{$('#sources').innerHTML=''}
  for(const node of f.querySelectorAll('#address,#kind'))node.oninput=clear
  f.onsubmit=async e=>{
   e.preventDefault()
   const button=f.querySelector('button[type=submit]'),status=f.querySelector('[role=alert]')
   status.textContent=t('Lecture…','Reading…');button.disabled=true
   try{
    let res,input=null
    if(local){
     const file=$('#board').files[0]
     if(file.size>12582912)throw Error('413')
     if(key==='markdown'){
      const value=await file.text()
      if(!value.trim())throw Error('422')
      res=/\.csv$/i.test(file.name)?{csv:value}:{text:value.slice(0,14000),partial:value.length>14000}
     }else res=trelloTable(JSON.parse(await file.text()))
    }else{
     const provider=$('#kind')?.value||key
     input={provider,...resource(provider,$('#address').value),...(oauth?{account:oauth}:{token:$('#access')?.value.trim()}),source:$('#subsource')?.value}
     if(secret&&!oauth)$('#access').value=''
     res=await requestSource(input,abort.signal)
     if(!f.isConnected||!d.open)return
     if(res.sources){
      $('#sources').innerHTML=`<label>${oauth?t('Choisissez une source','Choose a source'):t('Choisissez une source puis ressaisissez le jeton.','Choose a source and re-enter the token.')}<select id="subsource">${res.sources.map(s=>`<option value="${esc(s.id)}">${esc(s.name||s.id)}</option>`).join('')}</select></label>`
      status.textContent='';return
     }
    }
    await preview(res,title,input,f)
   }catch(err){
    status.textContent=problem(err)
   }finally{button.disabled=false}
  }
 }
 return {render,refreshSaved,dispatch(a,x){
   if(!a.startsWith('connect-'))return false
   if(a==='connect-source')open(x)
   else (a==='connect-remove'?forget(x):a==='connect-read'?reopen(x):authorise(x,a==='connect-off')).catch(e=>{if(e.name!=='AbortError')modal('Trace',esc(problem(e)))})
   return true
 }}
}
