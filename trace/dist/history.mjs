import {listChats,putChat,deleteChat,importChats,restoreText,archiveText,toText,searchRecords,snapshot} from './archive.mjs'
const $=q=>document.querySelector(q)
function download(value,name){
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([value],{type:name.endsWith('json')?'application/json':'text/plain;charset=utf-8'}))
  link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
export function historyUI({t,lang,esc,bt,ic,sq,modal,note,open,clear,current,blocked,unfinished}){
  let active=null,rows=[],pending=Promise.resolve(),incoming=[],term='',error='',record=true
  try{record=localStorage.getItem('trace.record')!=='no'}catch{record=false}
  const when=dt=>new Date(dt).toLocaleString(lang(),{dateStyle:'medium',timeStyle:'short'})
  const msg=()=>t('Historique indisponible. Exportez votre conversation avant de quitter la page.','History unavailable. Export your conversation before leaving.')
  const title=()=>t('Historique','History')
  function status(){
    const el=$('#savedStatus')
    if(el){el.textContent=error||(active?.rev?t('Enregistré sur cet appareil','Saved on this device'):record?t('Enregistrement…','Saving…'):t('Conversation temporaire','Temporary conversation'));el.classList.toggle('issue',!!error)}
  }
  function section(){
    return `<div class="historyStrip">${current().length?`<span id="savedStatus" role="status"></span>${bt('exportchat',t('Exporter la conversation','Export conversation'),'download','small')}`:`<label class="inline"><input type="checkbox" id="keepChat" ${record?'checked':''}>${t('Enregistrer sur cet appareil','Keep this chat on this device')}</label>${bt('log-open',title(),'clock','small')}`}</div>`
  }
  function save(turns){
    if(!record)return
    if(!active)active={id:crypto.randomUUID(),title:(turns[0].q.trim().replace(/\s+/g,' ')||t('Analyse de pièce jointe','Attachment analysis')).slice(0,95),rev:0}
    const doc=active
    const list=turns.map(snapshot)
    pending=pending.then(async()=>{
      if(doc.failed)return
      try{
        const saved=await putChat({...doc,turns:list,updated:list.at(-1).at})
        doc.rev=saved.rev;document.dispatchEvent(new Event('trace:history'))
      }catch(e){
        doc.failed=true
        if(doc===active)error=e.message==='conflict'?t('Historique modifié dans un autre onglet. Exportez cet échange.','Changed in another tab. Export this conversation.'):msg()
      }
      if(doc===active)status()
    })
  }
  function reset(){
    active=null;error=''
    try{record=localStorage.getItem('trace.record')!=='no'}catch{record=false}
  }
  function renderList(){
    const area=$('#historyRows')
    if(!area)return
    const list=searchRecords(rows,term)
    area.innerHTML=list.map(r=>`<div class="savedLine"><button data-act="log-read:${r.id}" type="button" class="readChat"><b>${esc(r.title)}</b><span>${esc(when(r.updated))} · ${r.turns.length} ${(r.turns.length===1?t('réponse','reply'):t('réponses','replies'))}</span></button>${sq('log-name:'+r.id,'edit',t('Renommer','Rename'))}${sq('log-trash:'+r.id,'delete',t('Supprimer','Delete'))}</div>`).join('')||
      `<p class="empty">${rows.length?t('Aucun échange ne correspond.','No matching conversations.'):t('Aucun échange enregistré sur cet appareil.','No saved conversations on this device.')}</p>`
  }
  async function show(){
    rows=await listChats()
    const backup=t('Sauvegarder tout','Back up all')
    modal(title(),`<div class="logBox"><p>${t('Les questions, calculs et réponses restent dans ce navigateur. Les pièces jointes et leur transcription brute sont exclues. Les réponses peuvent reprendre des données sensibles.','Questions, calculations and replies stay in this browser. Original files and raw transcripts are excluded. Replies may contain sensitive details.')}</p>
    <div class="actions">${bt('log-new',t('Nouvelle conversation','New conversation'),'add','primary')}${bt('log-file',t('Restaurer','Restore'),'upload','text')}${rows.length?bt('log-all',backup,'download','text'):''}</div>
    <input type="file" id="restoreTrace" hidden accept=".json,application/json">
    <input type="search" autocomplete="off" id="historyQuery" aria-label="${t('Rechercher','Search')}" value="${esc(term)}" placeholder="${t('Rechercher dans les questions et réponses','Search questions and answers')}">
    <div id="historyRows"></div>
    <p class="hint">${t('Une suppression des données du navigateur efface cet historique. Gardez une copie JSON en lieu sûr pour changer d’appareil.','Clearing browser data removes this history. Keep a JSON backup somewhere safe to move devices.')}</p>
    ${rows.length?bt('log-wipe',t('Effacer tout l’historique','Clear all history'),'delete','danger-link'):''}</div>`,true)
    renderList()
    $('#historyQuery').oninput=e=>{term=e.target.value;renderList()}
    $('#restoreTrace').onchange=async e=>{
      const f=e.target.files[0];if(!f)return
      try{
        if(f.size>64*1024*1024)throw Error('limit')
        incoming=restoreText(await f.text())
        confirm(t('Restaurer la sauvegarde ?','Restore backup?'),incoming.length+' '+t('conversations dans le fichier. Les conversations déjà présentes seront ignorées.','conversations in this file. Existing conversations will be skipped.'),'log-import',t('Restaurer','Restore'))
      }catch{modal(title(),`<p>${t('Sauvegarde Trace invalide ou supérieure à 64 Mo.','Invalid Trace backup or file larger than 64 MB.')}</p>${bt('log-open',title(),'clock','link')}`)}
    }
  }
  function confirm(label,body,act,yes){
    modal(label,`<p>${esc(body)}</p><div class="end">${bt('log-back',t('Annuler','Cancel'),'','light')}${bt(act,yes,'','primary')}</div>`)
  }
  async function act(a,id){
    if(a==='log-text'){download(toText(current(),lang()),'Trace-'+new Date().toISOString().slice(0,10)+'.txt');return}
    if(blocked())return note(t('Terminez ou annulez l’analyse en cours.','Finish or cancel the current analysis.'))
    await pending
    const r=rows.find(x=>x.id===id)
    const del=t('Supprimer','Delete')
    if(a==='log-open'){term='';return show()}
    if(a==='log-back')return show()
    if(a==='log-file')return $('#restoreTrace').click()
    if(a==='log-import'){const n=await importChats(incoming);document.dispatchEvent(new Event('trace:history'));incoming=[];await show();note(n+' '+t('conversations ajoutées','chats added'));return}
    if(a==='log-all'){download(archiveText(rows),'Trace-historique-'+new Date().toISOString().slice(0,10)+'.json');return}
    if(a==='log-name'&&r){
      modal(t('Renommer la conversation','Rename chat'),`<form id="renameTrace"><label>${t('Titre','Title')}<input required maxlength="120" value="${esc(r.title)}"></label><button class="primary">${t('Enregistrer','Save')}</button></form>`)
      $('#renameTrace').onsubmit=async e=>{
        e.preventDefault();const title=$('#renameTrace input').value.trim();if(!title)return
        try{const item=await putChat({...r,title});document.dispatchEvent(new Event('trace:history'));if(active?.id===id)active=item;await show()}catch{note(msg())}
      };return
    }
    if(a==='log-trash'&&r)return confirm(t('Supprimer cette conversation ?','Delete this chat?'),r.title,'log-delete:'+id,del)
    if(a==='log-wipe')return confirm(t('Effacer tout l’historique ?','Clear all history?'),t('Toutes les conversations enregistrées dans ce navigateur seront supprimées définitivement.','All conversations saved in this browser will be permanently deleted.'),'log-delete',del)
    if(a==='log-delete'){
      await deleteChat(id);document.dispatchEvent(new Event('trace:history'));if(active&&(!id||id===active.id))clear()
      term='';return show()
    }
    if(a==='log-new'||a==='log-read'||a==='log-go'){
      if(a!=='log-go'&&(unfinished()||current().length&&(!record||error)))return confirm(t('Changer de conversation ?','Switch conversations?'),t('Les éléments non enregistrés seront perdus.','Unsaved content will be lost.'),'log-go'+(id?':'+id:''),t('Continuer','Continue'))
      const target=id?(await listChats()).find(x=>x.id===id):null
      if(id&&!target)return show()
      if(target){
        clear();active=target;record=true;open(target.turns.map(x=>({...x,src:'',restored:true})))
      }else{clear();open([])}
      rows=[];term='';return
    }
  }
  document.addEventListener('change',e=>{
    if(e.target.id!=='keepChat')return
    record=e.target.checked
    try{localStorage.setItem('trace.record',record?'yes':'no')}catch{note(msg())}
  })
  return {save,section,status,reset,dispatch(a,x){
    if(!a.startsWith('log-'))return false
    act(a,x).catch(()=>{note(msg());error=msg();status()});return true
  }}
}
