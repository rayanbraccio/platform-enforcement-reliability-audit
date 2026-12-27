import {catalogue,matches} from './toolbox.mjs'

const synonyms={
 pace:'quotidien suivi journal objectif cadence écarts throughput projection rythme tickets daily progress',
 impact:'effet progres avant apres performance qualité quality amélioration semaine KPI mix progression',upload:'joindre fichier fichiers files image photo screenshot capture excel',dashboard:'kpi indicateurs reporting graphique pivot',checks:'délai doublon retard remboursement SLA retards audit ticket',
 'sim-tab:capacity':'charge équipe effectif tickets planning postes backlog staffing staff dimensionnement file', 'sim-tab:policy':'sla délai limite règle procédure',
 'sim-tab:target':'objectif taux succès manquant cible target', 'sim-tab:mix':'mix répartition pondérée',
 'log-open':'historique chat échanges history',connections:'notion airtable sheets sync import trello',
 documents:'documents rapports reports rédiger bilan compte rendu procédure rapport export powerpoint word pdf', template:'xlsx excel', 'vault-open':'connexion login compte sauvegarde account', 'pj-new':'collaborer équipe collaboration partager', 'compare-files':'écart évolution delta fichier'
}
export function lookup(items,query){
 const q=query.trim()
 return items.map((item,index)=>{
   const [key,,title,hint]=item
   const words=title+' '+(hint||'')+' '+(synonyms[key]||'')
   return {item,score:matches(title,q)?0:matches(words,q)?1:2,index}
 }).filter(r=>r.score<2).sort((a,b)=>a.score-b.score||a.index-b.index).map(r=>r.item)
}

export function launcher({t,bt,ic,esc,run,extras,current,theme}){
 let trigger=null,focusIndex=-1,items=[]
 const element=()=>document.getElementById('portal15')
 const field=()=>document.getElementById('search15')
 const shortcuts=()=>[
   ['home','home',t('Accueil','Home')],['impact','impact',t('Mesurer les progrès','Track progress')],
   ['simulation','simulation',t('Simulations','Simulations')],['documents','notes',t('Documents','Documents')],
   ['projects','folder',t('Projets','Projects')],['pj-new','add',t('Nouveau projet','New project')],
   ['connections','plugs',t('Connexions','Connections')],['routines','paths9',t('Automatisations','Automations')],['log-open','history',t('Historique','History')],
   ['menu','grid9',t('Tous les outils','All tools')]]
 const footer=()=>[
   ['reels','scenes',t('Tutoriels','Tutorials')],['learn','info',t('Aide','Help')],
   ['privacy','shield',t('Confidentialité','Privacy')],['vault-open','user',t('Compte','Account')],
   ['lang','globe',t('English','Français')],['theme',theme()==='dark'?'sun':'moon',t('Thème','Theme')]]
 function close(refocus=false){
   const el=element()
   if(!el||el.hidden)return
   el.hidden=true;el.replaceChildren()
   document.querySelectorAll('[data-act=launch15]').forEach(x=>x.setAttribute('aria-expanded','false'))
   if(refocus&&trigger?.isConnected)trigger.focus({preventScroll:true})
   trigger=null;focusIndex=-1
 }
 function render(){
   const query=field().value.trim(),extra=extras(),links=shortcuts(),foot=footer()
   const all=[...links,...extra,...catalogue(t).flatMap(g=>g[1]),...foot]
   const unique=new Map(all.map(item=>[item[0],item]))
   const selected=current()
   const line=([key,icon,title,hint])=>`<button type="button" class="jump15" data-nav="${key}" ${(selected===key||key==='menu'&&selected==='toolbox')?'aria-current="page"':''}>${ic(icon)}<span>${esc(title)}${query&&hint?`<small>${esc(hint)}</small>`:''}</span></button>`
   const shown=query?lookup(Array.from(unique.values()),query):[...extra,...links]
   const group=(title,rows)=>rows.length?`<section><h2>${title}</h2><div class="picks15">${rows.map(line).join('')}</div></section>`:''
   document.getElementById('paths15').innerHTML=query?
      (group(t('Résultats','Results'),shown)||`<p role="status">${t('Aucun outil trouvé. Essayez « délai » ou « Excel ».','No tools found. Try “deadline” or “Excel”.')}</p>`):
      group(t('Vos données','Your data'),extra)+group(t('Espace de travail','Workspace'),links)+`<div class="utility15">${foot.map(line).join('')}</div>`
   items=Array.from(element().querySelectorAll('[data-nav]'))
   focusIndex=-1
   if(query&&items.length)highlight(0,false)
 }
 function highlight(i,scroll=true){
   if(!items.length)return
   focusIndex=(i+items.length)%items.length
   items.forEach((el,k)=>el.classList.toggle('picked15',k===focusIndex))
   if(scroll)items[focusIndex].scrollIntoView({block:'nearest'})
 }
 function open(){
   const el=element()
   if(!el)return
   if(!el.hidden)return close(true)
   trigger=document.activeElement
   document.querySelectorAll('[data-act=launch15]').forEach(x=>x.setAttribute('aria-expanded','true'))
   el.innerHTML=`<div class="lookup15">${ic('search')}<input id="search15" type="search" autocapitalize="off" autocomplete="off" aria-label="${t('Rechercher une action','Find an action')}" placeholder="${t('Outil, action ou connexion…','Tool, action or integration…')}" aria-controls="paths15"><button type="button" class="exit15" aria-label="${t('Fermer la recherche','Close search')}">${ic('close')}</button></div><div id="paths15"></div>`
   el.hidden=false;render()
   field().oninput=render
   field().onkeydown=e=>{
     if(e.isComposing)return
     if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();highlight(e.key==='ArrowDown'?focusIndex+1:focusIndex<0?items.length-1:focusIndex-1)}
     if(e.key==='Enter'&&focusIndex>=0){e.preventDefault();items[focusIndex]?.click()}
   }
   el.onclick=e=>{
     if(e.target.closest('.exit15'))return close(true)
     const btn=e.target.closest('button[data-nav]')
     if(!btn)return
     close(true)
     document.querySelector('#dialog[open]')?.close()
     run(...btn.dataset.nav.split(':'))
   }
   if(!matchMedia('(pointer:coarse)').matches)field().focus({preventScroll:true})
   else el.querySelector('.exit15').focus({preventScroll:true})
 }
 document.addEventListener('keydown',e=>{
   if(e.isComposing)return
   if(e.key==='Escape'&&element()&&!element().hidden){e.preventDefault();e.stopImmediatePropagation();close(true)}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!e.altKey&&!document.querySelector('#dialog[open]')){
     e.preventDefault();open()
   }
 },true)
 const outside=e=>{if(!e.target.closest?.('#portal15,[data-act=launch15]'))close()}
 document.addEventListener('pointerdown',outside)
 document.addEventListener('focusin',outside)
 return {open,close}
}
