import {createGuest,listGuests,revokeGuest} from './team-transport.mjs'

// A label is a reminder for the owner on this device. The guest credential
// and URL are never persisted here or included in a project snapshot.
function labels(room){
  const key='trace.guest-labels.'+room
  const read=()=>{
    try{
      const data=JSON.parse(localStorage.getItem(key))
      if(data&&typeof data==='object'&&!Array.isArray(data))return data
    }catch{}
    return {}
  }
  return {
    get(id){
      const value=read()[id]
      return typeof value==='string'?value.slice(0,60):''
    },
    set(id,value){
      try{
        const items=read()
        if(value)items[id]=value
        else delete items[id]
        if(Object.keys(items).length)localStorage.setItem(key,JSON.stringify(items))
        else localStorage.removeItem(key)
        return true
      }catch{return false}
    }
  }
}

export function mountGuests({t,lang,esc,ic},p){
  const access=p?.remote?.access
  const target=document.querySelector('#dialog #copyResult')
  if(access?.role!=='owner'||!target||target.parentElement.querySelector('[data-guest-panel]'))return
  const local=labels(access.id)
  const panel=document.createElement('details')
  panel.className='actionPanel'
  panel.dataset.guestPanel=''
  target.after(panel)
  panel.innerHTML=`<summary>${t('Liens individuels révocables','Revocable individual links')}</summary>
    <div class="studio">
      <p class="hint">${t('Créez un lien par invité, valable jusqu’à la fin du partage. Toute personne qui le reçoit peut l’utiliser. Révoquer un lien coupe ses prochains accès. Les copies déjà enregistrées restent disponibles.','Create one link per guest. Each lasts until sharing ends. Anyone with the link can use it. Revoking a link blocks future access. Previously saved copies remain available.')}</p>
      <form class="studio">
        <label>${t('Repère privé sur cet appareil (facultatif)','Private label on this device (optional)')}
          <input name="label" maxlength="60" autocomplete="off" placeholder="${t('Équipe du matin','Morning shift')}"></label>
        <label>${t('Accès','Access')}<select name="role"><option value="viewer">${t('Lecture seule','View only')}</option><option value="editor">${t('Modification','Editor')}</option></select></label>
        <button type="submit" class="light">${ic('add')}${t('Créer un lien individuel','Create individual link')}</button>
      </form>
      <div data-link></div>
      <div role="status" aria-live="polite"></div>
      <div class="sectionTop"><strong>${t('Liens actifs','Active links')}</strong><button type="button" class="small" data-reload>${ic('reset')}${t('Actualiser','Refresh')}</button></div>
      <div data-list></div>
    </div>`
  const $=selector=>panel.querySelector(selector)
  const status=$('[role=status]'),form=$('form'),result=$('[data-link]'),list=$('[data-list]')
  const role=r=>r==='viewer'?t('Lecture seule','View only'):t('Modification','Editor')
  const label=id=>local.get(id)||t('Lien','Link')
  let rows=[],fresh=null,busy=false,loaded=false
  const button=(act,caption,cls='small')=>`<button type="button" class="${cls}" data-guest="${act}">${caption}</button>`
  function render(confirm=''){
    list.innerHTML=rows.length?[...rows].sort((a,b)=>b.created-a.created).map(r=>{
      const date=new Date(r.created).toLocaleString(lang(),{dateStyle:'short',timeStyle:'short'})
      const buttons=r.id===confirm?
        button('yes',t('Confirmer la révocation','Confirm revocation'),'danger-link')+button('no',t('Annuler','Cancel')):
        button('revoke',t('Révoquer','Revoke'),'danger-link')
      return `<div class="shareLine" data-id="${r.id}"><div><strong>${esc(label(r.id))} · ${r.id.slice(0,6)}</strong>
        <p class="hint">${role(r.role)} · ${date}</p></div><div>${buttons}</div></div>`
    }).join(''):`<p class="hint">${t('Aucun lien individuel actif.','No active individual links.')}</p>`
    if(fresh&&!rows.some(r=>r.id===fresh.id)){
      fresh=null
      result.replaceChildren()
    }
  }
  async function run(task){
    if(busy)return
    busy=true
    status.textContent=t('Mise à jour…','Updating…')
    panel.setAttribute('aria-busy','true')
    for(const el of panel.querySelectorAll('input,select,button'))el.disabled=true
    try{
      const message=await task()
      status.textContent=message||''
    }catch(e){
      status.textContent=({
        large:t('Limite de 40 liens actifs. Révoquez un lien avant d’en créer un autre.','Limit of 40 active links. Revoke a link to create another.'),
        denied:t('Seul le propriétaire peut gérer ces liens.','Only the owner can manage these links.'),
        missing:t('Lien expiré, révoqué ou service indisponible. Actualisez la liste.','Link expired, revoked or service unavailable. Refresh the list.'),
        limit:t('Trop de requêtes. Réessayez dans une minute.','Too many requests. Retry in a minute.')
      })[e.code]||t('Actualisez la liste pour vérifier les liens actifs.','Refresh the list to check active links.')
    }finally{
      busy=false
      panel.removeAttribute('aria-busy')
      for(const el of panel.querySelectorAll('input,select,button'))el.disabled=false
      form.querySelector('button').disabled=!!fresh||!loaded
    }
  }
  function load(){
    return run(async()=>{
      rows=await listGuests(access)
      loaded=true
      render()
    })
  }
  panel.ontoggle=()=>{if(panel.open&&!loaded)load()}
  $('[data-reload]').onclick=load
  form.onsubmit=e=>{
    e.preventDefault()
    if(fresh||busy||!loaded)return
    const name=form.elements.namedItem('label').value.trim()
    const value=form.elements.namedItem('role').value
    run(async()=>{
      fresh=await createGuest(access,value,lang())
      const stored=!name||local.set(fresh.id,name)
      rows.push(fresh)
      form.reset()
      render()
      result.innerHTML=`<div class="studio">
        <label>${role(fresh.role)} · ${fresh.id.slice(0,6)}<input readonly autocomplete="off" spellcheck="false" value="${esc(fresh.url)}"></label>
        <p class="hint">${t('Copiez ce lien maintenant. Il ne sera plus affiché après fermeture.','Copy the link now. It cannot be displayed again after closing.')}</p>
        <div class="line">${button('copy',t('Copier le lien','Copy link'),'primary')}${button('dismiss',t('Masquer le lien','Hide link'))}</div></div>`
      return stored?'':t('Lien créé. Le repère privé n’a pas pu être enregistré.','Link created. Your private label could not be saved.')
    })
  }
  result.onclick=async e=>{
    if(busy||!fresh)return
    const act=e.target.closest('button')?.dataset.guest
    if(act==='dismiss'){
      fresh=null
      result.replaceChildren()
      form.querySelector('button').disabled=false
      status.textContent=''
    }
    if(act==='copy'){
      try{
        await navigator.clipboard.writeText(fresh.url)
        status.textContent=t('Lien copié.','Link copied.')
      }catch{
        result.querySelector('input')?.select()
        status.textContent=t('Sélectionnez le lien pour le copier manuellement.','Select the link and copy it manually.')
      }
    }
  }
  list.onclick=e=>{
    const button=e.target.closest('button')
    const id=button?.closest('[data-id]')?.dataset.id
    if(!id||busy)return
    if(button.dataset.guest==='revoke')return render(id)
    if(button.dataset.guest==='no')return render()
    if(button.dataset.guest==='yes')run(async()=>{
      await revokeGuest(access,id)
      local.set(id,'')
      rows=rows.filter(r=>r.id!==id)
      render()
      return t('Lien révoqué. Les autres liens restent actifs.','Link revoked. Other links remain active.')
    })
  }
}
