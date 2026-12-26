import {listProjects,persist} from './project-data.mjs'
import {parseFile} from './parse.mjs'
const endpoint='https://trace-connect.rayanbraccio.workers.dev/read'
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
export const asFile=(res,name)=>new File([res.csv??[res.headers,...res.rows].map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n')],name+'.csv',{type:'text/csv'})
export function trelloTable(obj){
 if(!Array.isArray(obj?.lists)||!Array.isArray(obj?.cards)||!obj.cards.length)bad()
 const lists=new Map(obj.lists.map(l=>[l.id,l.name]))
 const names=new Map((obj.members||[]).map(u=>[u.id,u.fullName||u.username]))
 return {headers:['Trello ID','Card','List','Due','Completed','Archived','Labels','Members','URL'],rows:obj.cards.map(c=>[c.id,c.name,lists.get(c.idList)||'',c.due||'',c.dueComplete===true?'yes':'no',c.closed?'yes':'no',(c.labels||[]).map(l=>l.name).join(', '),(c.idMembers||[]).map(id=>names.get(id)||id).join(', '),c.shortUrl||''])}
}
export function connections(ctx){
 const {t,esc,bt,modal,attach,loadTables,lang,note}=ctx
 const $=q=>document.querySelector(q)
 const providers=()=>[
  ['notion','Notion',t('Analyser une page ou suivre les dossiers d’une base de données.','Analyse a page or track cases from a database.'),'N'],
  ['airtable','Airtable',t('Contrôler les enregistrements d’une table et comparer les statuts.','Review records in a table and compare statuses.'),'A'],
  ['sheets','Google Sheets',t('Lire une feuille déjà publiée sur le Web au format CSV.','Read a spreadsheet already published to the web as CSV.'),'G'],
  ['trello','Trello',t('Ouvrir un export JSON local et retrouver cartes, listes et échéances.','Open a local JSON export to recover cards, lists and due dates.'),'T']]
 function render(){
  $('#main').innerHTML=`<div class="hub startConnect"><div class="overline">${t('Sources de données','Data sources')}</div>
  <h1>${t('Connexions','Connections')}</h1><p class="intro">${t('Choisissez une source, vérifiez l’aperçu puis ajoutez les données à votre session.','Choose a source, review the preview and add the data to this session.')}</p>
  <div class="providerGrid">${providers().map(([key,title,desc,letter])=>`<article><div class="line"><i class="provider provider-${key}">${letter}</i><span class="overline">${key==='trello'?t('Fichier local','Local file'):t('Lecture ponctuelle','One-time read')}</span></div><h2>${title}</h2><p>${desc}</p>${bt('connect-source:'+key,key==='trello'?t('Choisir un fichier','Choose file'):t('Lire depuis ','Read from ')+title,'arrow','light')}</article>`).join('')}</div>
  <div class="connNote">${bt('upload',t('Importer un fichier privé','Import a private file'),'upload','light')} ${t('Gardez vos données confidentielles hors du Web public. Les exports CSV et Excel fonctionnent aussi.','Keep confidential data off the public web. CSV and Excel exports work too.')}</div>
  <p class="hint">${t('Les connexions sont en lecture seule. Trace ne conserve aucun jeton. Pour arrêter un accès, révoquez le jeton chez le fournisseur. Les tableaux ouverts restent dans cet onglet jusqu’à leur retrait. Les documents s’exportent aussi en Markdown pour Notion.','Connections are read-only. Trace stores no tokens. To end access, revoke the token with the provider. Open tables stay in this tab until removed. Documents also export to Markdown for Notion.')}</p></div>`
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
 function open(key){
  const [,title]=providers().find(x=>x[0]===(key==='markdown'?'notion':key))
  const local=key==='trello'||key==='markdown',secret=key==='notion'||key==='airtable'
  const hint=key==='markdown'?t('Dans Notion, exportez en Markdown et CSV. Décompressez l’archive, puis sélectionnez un fichier .md, .txt ou .csv. La lecture se fait sur cet appareil.','Export from Notion as Markdown and CSV. Unzip the archive and select one .md, .txt or .csv file. This is read on your device.'):key==='notion'?t('Dans Notion, créez une intégration interne avec le seul droit de lecture. Dans le menu de la page ou de la base, ajoutez cette connexion, puis copiez le lien de la source. Une vue filtrée lit la base complète.','Create an internal integration with read access only. Add it to the page or database in Notion, then copy the source link. Filtered views import the whole database.'):
  key==='airtable'?t('Créez un jeton limité à cette base avec data.records:read. Copiez le lien de la table. Toutes les lignes de la table seront lues, même si la vue est filtrée.','Create a data.records:read token limited to this base. Copy the table URL. All table records will be read, even if a view is filtered.'):
  local?t('Exportez votre tableau Trello en JSON. Le fichier sera traité sur cet appareil.','Export your Trello board as JSON. This file is processed on this device.'):
  t('Réservé aux données publiques. Utilisez le lien de publication de la feuille, avec /d/e/ et /pub. Pour les feuilles privées, importez un fichier Excel ou CSV.','Public data only. Use a published sheet URL with /d/e/ and /pub. For private sheets, import an Excel or CSV file.')
  modal(title,`<form class="studio sourceForm" id="linkForm" autocomplete="off"><p>${hint}</p>${key==='notion'?bt('connect-source:markdown',t('Sans jeton · ouvrir un export Notion','No token · open a Notion export'),'upload','light'):''}
   ${key==='notion'?`<label>${t('Contenu','Content')}<select id="kind"><option value="page">Page</option><option value="database">${t('Base de données','Database')}</option><option value="source">${t('Identifiant de source de données','Data source ID')}</option></select></label>`:''}
   ${local?'<input type="file" id="board" accept="'+(key==='markdown'?'.md,.txt,.csv':'.json,application/json')+'" required>':`<label>${t('Lien de la source','Source URL')}<input id="address" maxlength="1800" autocomplete="off" placeholder="https://…" required></label>`}
   ${secret?`<a href="${key==='notion'?'https://www.notion.so/my-integrations':'https://airtable.com/create/tokens'}" rel="noopener noreferrer" target="_blank">${t('Gérer les accès sur ','Manage access in ')+title} ↗</a><label>${t('Jeton de lecture à usage ponctuel','Read token for this import')}<input id="access" type="password" maxlength="500" required autocomplete="off" spellcheck="false"></label><p class="hint">${t('Le service de connexion de Trace sur Cloudflare transmet ce jeton à ','Trace’s Cloudflare connector forwards this token to ')}${title}${t(' pour cette lecture uniquement. Aucun enregistrement du jeton ni envoi à l’IA. Limite de 1 000 lignes par import.',' only for this request. No token storage or AI submission. Maximum 1,000 records per import.')}</p>`:''}
   <div id="sources"></div><span class="issue" role="alert"></span><button type="submit" class="primary">${t('Afficher l’aperçu','Show preview')}</button></form>`)
  const f=$('#linkForm'), d=$('#dialog'), abort=new AbortController()
  d.addEventListener('close',()=>{if(!d.open||!f.isConnected){abort.abort();f.reset()}},{once:true})
  const clear=()=>{$('#sources').innerHTML=''}
  for(const node of f.querySelectorAll('#address,#kind'))node.oninput=clear
  f.onsubmit=async e=>{
   e.preventDefault()
   const button=f.querySelector('button'),status=f.querySelector('[role=alert]')
   status.textContent=t('Lecture…','Reading…');button.disabled=true
   try{
    let res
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
     const input={provider,...resource(provider,$('#address').value),token:$('#access')?.value.trim(),source:$('#subsource')?.value}
     if(secret)$('#access').value=''
     const response=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:abort.signal,headers:{'content-type':'application/json'},body:JSON.stringify(input)})
     if(!response.ok)throw Error(String(response.status))
     res=await response.json()
     if(!f.isConnected||!d.open)return
     if(res.sources){
      $('#sources').innerHTML=`<label>${t('Choisissez une source puis ressaisissez le jeton.','Choose a source and re-enter the token.')}<select id="subsource">${res.sources.map(s=>`<option value="${esc(s.id)}">${esc(s.name||s.id)}</option>`).join('')}</select></label>`
      status.textContent='';return
     }
    }
    const file=res.text?null:asFile(res,title)
    const sheet=file?(await parseFile(file,lang()))[0]:null
    if(!f.isConnected||!d.open)return
    modal(title+' · '+t('Aperçu','Preview'),`<div class="studio">${res.text?`<label>${t('Extrait modifiable pour l’assistant','Editable excerpt for the assistant')}<textarea id="excerpt" rows="12" maxlength="14000">${esc(res.text.slice(0,14000))}</textarea></label>`:
     `<p>${sheet.rows.length} ${t('lignes','rows')} · ${sheet.headers.length} ${t('colonnes','columns')}</p><div class="scroll"><table>${[sheet.headers,...sheet.rows.slice(0,5)].map(row=>'<tr>'+row.map(v=>'<td>'+esc(v.slice(0,100))+'</td>').join('')+'</tr>').join('')}</table></div>`}
     ${res.partial||res.incomplete||res.text?.length>14000?`<p role="alert">${t('Contenu partiel. Certains blocs, relations ou champs longs peuvent manquer. Vérifiez la source.','Partial content. Some blocks, relations or long fields may be missing. Check the source.')}</p>`:''}
     ${res.text?'<div id="saveProcedure"></div>':''}
     <button id="acceptSource" type="button" class="primary">${res.text?t('Joindre au chat','Attach to chat'):t('Ajouter le tableau','Add table')}</button></div>`,true)
    if(res.text)procedure($('#saveProcedure'))
    $('#acceptSource').onclick=()=>res.text?attach([],$('#excerpt').value,t('Résume cette page et relève les décisions à confirmer.','Summarise this page and identify decisions to confirm.'),'Notion'):loadTables([file])
   }catch(err){
    status.textContent=({401:t('Jeton refusé.','Token declined.'),403:t('Vérifiez les droits de lecture sur la source.','Check read permissions for this source.'),404:t('Source introuvable ou non partagée.','Source missing or not shared.'),413:t('Source trop volumineuse. Importez plutôt le fichier CSV ou Excel.','Source too large. Import CSV or Excel instead.'),422:t('Aucun contenu exploitable.','No readable content.'),429:t('Trop de requêtes. Réessayez dans une minute.','Too many requests. Retry in a minute.')})[err.message]||t('Lecture impossible. Vérifiez la source, son format et la connexion.','Could not read. Check the source, format and network.')
   }finally{button.disabled=false}
  }
 }
 return {render,dispatch(a,x){if(a!=='connect-source')return false;open(x);return true}}
}
