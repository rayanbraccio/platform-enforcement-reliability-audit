import {vivid} from './vivid.mjs'
import {impactDesk} from './impact-desk.mjs'
import {syncManager} from './sync.mjs'
import {readSource} from './source-store.mjs'
import {pushControls} from './push.mjs'
import {mark as wordmark} from './surface.mjs'
import {simulation} from './simulation.mjs'
import {startBackupLogin} from './backup-login.mjs'
import {vault} from './vault.mjs'
import {connections} from './connections.mjs'
import {documents} from './documents.mjs'
import {routines} from './routines.mjs'
import {projects} from './projects.mjs'
const paths={
 arrow:'M4 12h16m-7-7 7 7-7 7',user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21q0-7 8-7t8 7',
 plugs:'M9 15l6-6M6 13l-2 2a4 4 0 0 0 5 5l3-3m0-10 3-3a4 4 0 0 1 5 5l-3 3',
  add:'M12 5v14M5 12h14', moon:'M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
  globe:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M2.5 12h19M12 2.5c-5.5 4-5.5 15 0 19 5.5-4 5.5-15 0-19Z',
  job:'M8 7V4h8v3M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM3 12q9 4 18 0M12 12v3',
  service:'M3 13v-2a9 9 0 0 1 18 0v5q0 5-6 5h-3M3 11h4v7H5a2 2 0 0 1-2-2ZM21 11h-4v7h3',
  refund:'M3 7h18v13H3ZM3 7l14-4v4M21 11h-7v5h7M17 13.5h.3',
  other:'M4 5h16q1 0 1 1v12q0 1-1 1H4q-1 0-1-1V6q0-1 1-1ZM3 6l9 7 9-7',
  check:'M4 12l5 5L20 6', close:'M6 6l12 12M18 6 6 18',
  edit:'M4 16 16.3 3.7a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1ZM14 6l4 4',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 15h2m4 0h2',
  copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM4 15q-1 0-1-2V5q0-2 2-2h8q2 0 2 1',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  info:'M21.5 12A9.5 9.5 0 1 1 2.5 12a9.5 9.5 0 1 1 19 0M12 11v5M12 7.5h.01',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
  delete:'M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7',
  reset:'M4 5v5h5m-5 0a8.5 8.5 0 1 1 1 7',
  menu:'M3 7h18M3 12h18M3 17h18'
};
function ic(name){return vivid(name)||'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'}
import {tools} from './tools.mjs'
import {make,action,url} from './reports.mjs'
import {parseFile} from './parse.mjs';
import {interpret} from './nlp.mjs';
import {guess,combine,numeric} from './data.mjs';
import {intents,missingFields,hasTime,suggested,prepare,analyze,scenario,lookForMarkets,csvLine} from './engine.mjs';
import {listChats} from './archive.mjs'
Object.assign(paths,{upload:'M12 16V3m-6 6 6-6 6 6M3 15v5h18v-5',appeal:'M12 2 3 6v5q1 7 9 11 8-4 9-11V6ZM8 12l3 3 5-6',ticket:'M3 4h18v13H9l-5 4v-4H3ZM7 9h10M7 12h5',outlier:'M3 3v18h18M7 12l3 3 3-5 3 3 5-9M5 7h1m9 10h1',delay:paths.clock,duplicate:paths.copy,search:'M18 10A8 8 0 1 1 2 10a8 8 0 1 1 16 0M16 16l6 6',download:'M12 3v13m-5-5 5 5 5-5M3 16v5h18v-5',ai:'M10 3Q10 12 2 13q8 1 8 9 1-8 9-9-8-1-9-10ZM19 2v6m-3-3h6'})
const $=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q)),main=$('#main'),dia=$('#dialog');
const get=k=>{try{return localStorage.getItem('trace.'+k)}catch{}},save=(k,v)=>{try{localStorage.setItem('trace.'+k,v)}catch{}};
const param=new URL(location.href).searchParams.get('lang')
let lang=[param,get('lang'),navigator.language.slice(0,2)].find(l=>['fr','en'].includes(l))||'en',theme=get('theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')
let page='home',files=[],k='',question='',idea=null,h=24,asof='',rules=[],metrics=[],res=null,runInfo=null,records=[],sources=[],meta,review=new Map(),filter='all',group='',search='',offset=0,activeID,anim=()=>{},timer;
const t=(f,e)=>lang==='fr'?f:e,esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const num=n=>n==null?'—':n.toLocaleString(lang,{maximumFractionDigits:2}),pct=n=>n.toLocaleString(lang,{style:'percent',maximumFractionDigits:1}),date=n=>n==null?'—':new Date(n).toLocaleString(lang,{timeZone:'UTC',dateStyle:'medium',timeStyle:'short'}),now=()=>new Date().toISOString().slice(0,16);
const bt=(a,label,i='',c='',extra='')=>`<button type="button" class="${c}" data-act="${a}" ${extra}>${i?ic(i):''}${label}</button>`,sq=(a,i,label)=>bt(a,'',i,'square',`aria-label="${esc(label)}" title="${esc(label)}"`),opt=(v,x,s)=>`<option value="${esc(v)}" ${String(s)===String(v)?'selected':''}>${esc(x)}</option>`,brow=x=>`<div class="eyebrow">${x}</div>`;
const names=()=>({appeal:t('Recours non appliqués','Unresolved appeals'),refund:t('Remboursements incomplets','Incomplete refunds'),ticket:t('Tickets rouverts','Reopened tickets'),delay:t('Délais dépassés','Missed deadlines'),duplicate:t('Doublons','Duplicates'),outlier:t('Valeurs atypiques','Outliers'),custom:t('Règle personnalisée','Custom rule')})
const fields=()=>({id:t('Identifiant','ID'),decision:t('Décision','Decision'),status:t('État','Status'),start:t('Date de départ','Start date'),updated:t('Mise à jour','Last update'),end:t('Date de fin','End date'),duration:t('Durée en heures','Duration in hours'),amount:t('Montant attendu','Expected amount'),paid:t('Montant versé','Paid amount'),paymentId:t('Identifiant de paiement','Payment ID'),market:t('Groupe ou marché','Group or market')})
const desc=()=>({
appeal:t('Repérez les comptes encore bloqués après un recours accepté. Associez la décision, l’état du compte et la date de décision ou la durée. Les nouvelles suspensions identifiables sont exclues.','Find accounts still blocked after a successful appeal. Map the decision, status and decision date or duration. Identifiable new suspensions are excluded.'),
refund:t('Repérez les remboursements approuvés mais incomplets. Associez la décision, la date ou durée, puis le statut du versement ou les deux montants. Identifiez chaque transaction en cas de versements multiples.','Find approved refunds still outstanding. Map the decision, date or duration, then the payment status or both amounts. Identify each transaction for split payments.'),
ticket:t('Retrouvez les tickets rouverts. Associez leur état et une date de mise à jour pour reconstituer les changements.','Find reopened tickets. Map their status and an update date to reconstruct changes.'),
delay:t('Mesurez les dépassements de délai à partir d’une durée en heures ou d’une date de début avec une date de fin ou un état en cours.','Find delays using elapsed hours or a start date with an end date or ongoing status.'),
duplicate:t('Recherchez des lignes identiques pour un même identifiant dans la source principale. Les lignes différentes portant le même identifiant sont à vérifier.','Find exact repeated rows per ID in the primary source. Different rows with the same ID require review.'),
outlier:t('Isolation Forest recherche les combinaisons inhabituelles dans vos chiffres. Sélectionnez 1 à 8 mesures sur au moins 12 dossiers de la source principale. Évitez les identifiants.','Isolation Forest learns unusual patterns from your data. Select 1–8 metrics for at least 12 primary cases. Avoid IDs.'),
custom:t('Chaque condition doit être satisfaite pour le même dossier. Des lignes différentes peuvent satisfaire des conditions différentes.','Each condition must hold for the same case. Different rows may satisfy different conditions.')
})
const cats=()=>({all:t('Tous les dossiers','All cases'),flag:t('À examiner','Flagged'),unknown:t('Indéterminés','Inconclusive'),ok:t('Sans alerte','No alert'),excluded:t('Hors périmètre','Out of scope')})
function note(x){$('#toast').textContent=x;$('#toast').className='on';clearTimeout(timer);timer=setTimeout(()=>$('#toast').className='',3500)}
// The workspace stays mounted while a task occupies the page. Only the mobile
// navigation drawer uses the modal top layer.
let beforeTask=null
function modal(title,body,wide=false){
 if($('#review13'))assistant.clearReview()
 const drawer=body.startsWith('<div class="drawerLinks">')
 if(!dia.open&&!drawer)beforeTask={page,top:scrollY,from:document.activeElement}
 if(dia.open)dia.close()
 if(!drawer&&!beforeTask)beforeTask={page,top:scrollY,from:null}
 dia.className=drawer?'navDrawer':wide?'taskPage wide':'taskPage'
 dia.setAttribute('role',drawer?'dialog':'region')
 const back=bt('close',t('Retour','Back'),'','back10')
 dia.innerHTML=`<div class="modalHead">${drawer?'':back}<h2 tabindex="-1" id="modalTitle">${esc(title)}</h2>${drawer?sq('close','close',t('Fermer','Close')):''}</div>${body}`
 if(drawer){dia.showModal();return}
 dia.show();scrollTo(0,0)
 const auto=dia.querySelector('[autofocus]')
 ;(auto||$('#modalTitle')).focus({preventScroll:true})
}
dia.addEventListener('close',()=>{
 if(dia.open)return
 const pos=beforeTask;beforeTask=null
 if(pos&&page===pos.page&&pos.from?.isConnected&&document.activeElement===document.body){
  pos.from.focus({preventScroll:true});scrollTo(0,pos.top)
 }
 dia.replaceChildren()
 if(page==='home'&&assistant.deferred())show('home',false)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dia.open&&dia.classList.contains('taskPage')&&!e.defaultPrevented)dia.close()})

Object.assign(paths,{
 back10:'M20 12H4m7-7-7 7 7 7',
 table:'M3 4h18v16H3ZM3 10h18M3 15h18M10 4v16',
 notes:'M6 3h12l2 2v16H4V3ZM8 9h8M8 13h8M8 17h4',
 compare:'M4 20V10h4v10ZM11 20V4h4v16ZM18 20v-7h3v7Z',
 list:'M9 6h12M9 12h12M9 18h12M3 5.5l1 1L6 4m-3 7.5 1 1L6 10m-3 7.5 1 1L6 16',
 chat:'M20 5H4a1 1 0 0 0-1 1v10q0 1 1 1h2v4l6-4h8q1 0 1-1V6q0-1-1-1Z',
 history:'M3 12a9 9 0 1 1 2.4 6M3 6v6h6M12 7v5l3 2',
 hide:'M3 4h18v16H3ZM10 4v16',
 leave:'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5'
})
Object.assign(paths,{
 home:'M3.5 10 12 3l8.5 7v10H15v-6H9v6H3.5Z',
 folder:'M2.5 6a2 2 0 0 1 2-2H10l2.5 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2Z',
 team:'M15 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1M8.5 3.5a3.75 3.75 0 1 1 0 7.5 3.75 3.75 0 1 1 0-7.5ZM16 4a3.5 3.5 0 0 1 0 7m2 3a5 5 0 0 1 4 5v1',
 join:'M11 17l-2 2a4.25 4.25 0 0 1-6-6l4-4a4.25 4.25 0 0 1 6 0M13 7l2-2a4.25 4.25 0 0 1 6 6l-4 4a4.25 4.25 0 0 1-6 0M8.5 15.5l7-7',
 person:'M4 20a8 7 0 0 1 16 0M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8',
 trend:'M3 4v16h18M6 15l4-5 4 3 6-8',
 settings:'M3 6h3m4 0h11M3 12h10m4 0h4M3 18h5m4 0h9M6 4v4h4V4ZM13 10v4h4v-4ZM8 16v4h4v-4Z',
 archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
 lamp:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4',
 chart:'M4 19V9M10 19V4M16 19v-7M22 19V7',
 shield:'M12 2.5 3.8 6v5c0 5 3 8 8.2 10.5C17.2 19 20.2 16 20.2 11V6ZM8.5 11.5l2.3 2.3 4.8-4.8',
 sheet:'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h8M12 12v4',
 split:'M3 4h7v16H3zM14 4h7v16h-7zM3 9h7m4 5h7',
})
function spaces(){return [
 ['home',t('Accueil','Home'),'home'],['projects',t('Projets','Projects'),'folder'],['impact',t('Mesurer les progrès','Track progress'),'impact'],['simulation',t('Simulations','Simulations'),'ai'],
 ['documents',t('Documents','Documents'),'notes'],['routines',t('Automatisations','Automations'),'clock'],['connections',t('Connexions','Connections'),'plugs']
]}
function recent(){
 const c=$('#recentChats')
 if(!c)return
 listChats().then(items=>{
  if(!c.isConnected)return
  const panel=$('#recentArea')
  if(panel)panel.hidden=!items.length
  c.innerHTML=items.length?items.slice(0,3).map(r=>bt('log-read:'+r.id,`<span>${esc(r.title)}</span>`,'chat','navitem',`title="${esc(r.title)}"`)).join(''):`<p>${t('Vos analyses enregistrées apparaîtront ici.','Your saved analyses will appear here.')}</p>`
 }).catch(()=>{c.textContent=t('Stockage local indisponible.','Local storage unavailable.')})
}
document.addEventListener('trace:history',recent)
window.addEventListener('focus',recent)
import {openGuide,guideInfo} from './guides.mjs'
import {openLearning} from './learning.mjs'
import {decision} from './decision.mjs'
import {quality} from './quality.mjs'
import {toolbox} from './toolbox.mjs'
import {caseBreakdown} from './insights.mjs'
Object.assign(paths,{
 target:'M21 12a9 9 0 1 1-9-9m4 10a4 4 0 1 1-5-5m1 4 9-9m-4 0v4h4',
 play9:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM10 8.5v7l5.5-3.5Z',
 panel9:'M3 5.5Q3 4 4.5 4h15Q21 4 21 5.5v13q0 1.5-1.5 1.5h-15Q3 20 3 18.5ZM9 4v16',
 aura:'M10 3C10 9 8 12 2 13Q10 14 10 22Q11 14 19 13Q10 12 10 3ZM18 1.5Q18 6 14 6Q18 6 18 10.5Q18 6 22 6Q18 6 18 1.5Z',
 scenes:'M3 7q0-2 2-2h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2ZM10 9v6l5-3Z',
 home:'M3.5 11 12 3.5l8.5 7.5v8a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6h-5v6H5A1.5 1.5 0 0 1 3.5 19Z',
 plugs:'M9 9 6 12a4.25 4.25 0 0 0 6 6l3-3ZM9 9l2.5-2.5m1.5 6L16 9m-3-4 6 6M16 8l5-5M6 18l-3 3',
 paths9:'M6 3.5A3.5 3.5 0 1 1 6 10.5A3.5 3.5 0 0 1 6 3.5ZM18 13.5A3.5 3.5 0 1 1 18 20.5A3.5 3.5 0 0 1 18 13.5ZM10 7h5a3 3 0 0 1 3 3v3.5M14 17H9a3 3 0 0 1-3-3v-3.5',
 grid9:'M4 3.5h5q.5 0 .5.5v5q0 .5-.5.5H4q-.5 0-.5-.5V4q0-.5.5-.5ZM14 3.5h5q.5 0 .5.5v5q0 .5-.5.5h-5q-.5 0-.5-.5V4q0-.5.5-.5ZM4 14h5q.5 0 .5.5v5q0 .5-.5.5H4q-.5 0-.5-.5v-5q0-.5.5-.5ZM14 14h5q.5 0 .5.5v5q0 .5-.5.5h-5q-.5 0-.5-.5v-5q0-.5.5-.5Z'
})
let compact=get('compact')==='yes'
const films=['home','setup','results','projects','simulation','documents','connections','routines']
const guideIcons=['chart','clock','shield','team','trend','notes','plugs','paths9']
function guideList(){
 const catalog=films.map((key,i)=>{
  const {title,duration}=guideInfo(key,t)
  return bt('film:'+key,`<span class="reelSymbol">${ic(guideIcons[i])}</span><b>${esc(title)}</b><small>${Math.floor(duration/60)}:${String(duration%60).padStart(2,'0')}</small>${ic('play9')}`,'','reelChoice')
 }).join('')
 main.innerHTML=`<div class="hub filmsHub"><h1>${t('Tutoriels','Tutorials')}</h1><p class="intro">${t('Choisissez une tâche. Regardez les gestes dans Trace ou avancez à votre rythme.','Choose a task. Watch the steps in Trace or follow along at your own pace.')}</p><div class="reelGrid">${catalog}</div><div class="prFoot">${bt('learn',t('Aide et exemples','Help and examples'),'info','text')}${bt('decision',t('Explorer le cas pratique','Explore the case study'),'table','light')}</div></div>`
}
const selectedPage=()=>['project','review'].includes(page)?'projects':page
function sideLinks(drawer=false){
 const current=selectedPage()
 const item=(key,text,i,active=false)=>bt(key,`<span>${esc(text)}</span>`,i,'railItem',`${active?'aria-current="page"':''} aria-label="${esc(text)}" title="${esc(text)}"`)
 const group=s=>`<div class="railCaption">${s}</div>`
 const link=(key,label,i)=>item(key,label,i,key===current)
 return `<div class="railMain">
 <nav aria-label="${t('Navigation principale','Main navigation')}">
 ${link('home',t('Accueil','Home'),'home')}
 ${item('log-open',t('Historique','History'),'history')}
 <div class="projects11">${link('projects',t('Projets','Projects'),'folder')}${sq('pj-new','add',t('Nouveau projet','New project'))}</div>
 ${files.length?link('setup',t('Mes tableaux','My tables')+' · '+files.length,'sheet'):''}
 ${res?link('results',t('Résultats','Results'),'chart'):''}</nav>
 ${group(t('Outils','Tools'))}
 ${spaces().slice(2).map(([k,l,i])=>link(k,l,k==='routines'?'paths9':i)).join('')}
 ${item('menu',t('Tous les outils','All tools'),'grid9',current==='toolbox')}
 </div><div class="railBase">
 ${item('reels',t('Tutoriels','Tutorials'),'scenes',['reels','film'].includes(current))}
 ${link('learn',t('Aide et exemples','Help and examples'),'info')}
 ${item('privacy',t('Confidentialité','Privacy'),'shield')}
 ${drawer?item('vault-open',t('Compte et sauvegardes','Account and backups'),'user',current==='vault')+item('lang',t('English','Français'),'globe')+item('theme',t('Changer de thème','Switch theme'),theme==='light'?'moon':'sun'):''}
 </div>`
}
function nav(){
 document.documentElement.lang=lang;document.documentElement.dataset.theme=theme
 const color=document.querySelector('meta[name=theme-color]');if(color)color.content=theme==='dark'?'#000000':'#fff'
 document.title='Trace · '+t('Analyse de données et aide à la décision','Data analysis and decision support')
 const skip=$('.skipMain');if(skip)skip.textContent=t('Aller au contenu','Skip to main content')
 const isProject=['project','review'].includes(page)
 const current=selectedPage()
 const path=spaces().find(([k])=>k===current)?.[1]||({toolbox:t('Tous les outils','All tools'),decision:t('Cas pratique','Case study'),learn:t('Aide et exemples','Help and examples'),reels:t('Tutoriels','Tutorials'),film:t('Tutoriels','Tutorials'),vault:t('Compte et sauvegardes','Account and backups'),setup:t('Mes tableaux','My tables'),results:t('Résultats','Results')})[page]||'Trace'
 const logo=`<a href="#" data-act="home" class="brand9" aria-label="Trace">${wordmark}</a>`
 const tools=bt('lang',lang.toUpperCase(),'','lang9',`aria-label="${t('Switch to English','Passer en français')}"`)+sq('theme',theme==='light'?'moon':'sun',t('Changer de thème','Switch theme'))
 const guide=films.includes(current)?bt('film:'+current,`<span>${t('Tutoriel','Tutorial')}</span>`,'play9','watchFilm',`aria-label="${t('Voir le tutoriel','Watch tutorial')}"`):''
 document.body.classList.toggle('foldNav',compact)
 document.body.dataset.view=page
 $('#phone14').innerHTML=[['home',t('Accueil','Home'),'home'],['impact',t('Progrès','Progress'),'impact'],['menu',t('Outils','Tools'),'grid9']].map(([key,title,icon])=>bt(key,`<span>${title}</span>`,icon,'phoneTab14',(key==='menu'?current==='toolbox':current===key)?'aria-current="page"':'')).join('')
 $('#bar').innerHTML=`<aside class="navRail"><div class="railLogo">${logo}</div>${sideLinks()}</aside>
 <div class="deskBar">
 <div class="crumb9">${sq('drawer','menu','Menu')}${sq('collapse','panel9',compact?t('Déployer le menu','Expand menu'):t('Réduire le menu','Collapse menu'))}<i></i>
 ${isProject?bt('projects',path)+'<i>/</i><span>'+esc(projectUI.current()?.data?.name)+'</span>':`<span>${path}</span>`}</div>
 ${logo}<div class="actions9">${guide}<i></i>${tools}${sq('vault-open','user',t('Compte et sauvegardes','Account and backups'))}</div>
 </div>`
}
let filmKey='home'
function show(to,top=true,autoplay=false){if(page==='impact')progressDesk.stop();assistant.clearReview();beforeTask=null;if(dia.open)dia.close();anim();anim=()=>{};page=to;nav();({home,impact:progressDesk.render,decision:()=>decision(ctx),toolbox:()=>toolbox(ctx,!!(files.length||assistant.has()||sim.has()||progressDesk.has())),learn:()=>openLearning(ctx),reels:guideList,film:()=>{anim=openGuide(filmKey,ctx,autoplay)||(()=>{})},setup,results,project:projectUI.render,projects:projectUI.list,review:projectUI.review,simulation:sim.render,vault:safe.render,connections:linksUI.render,routines:runs.render,documents:docs.render})[to]();if(top)scrollTo(0,0)}
const pasteBtn=()=>bt('paste',t('Coller un tableau','Paste a table'),'copy','link')
import {createAssistant} from './assistant.mjs'
import {overview} from './context.mjs'
Object.assign(paths,{clip:'M21 11.5 12 20.5A6 6 0 0 1 3.5 12l10-10a4 4 0 0 1 5.7 5.7L9 17.9a2 2 0 0 1-2.8-2.8l9-9',photo:'M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6M16 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0'})
const ctx={t,lang:()=>lang,esc,bt,ic,sq,opt,modal,note,files:()=>files,show,attach:(...args)=>assistant.attach(...args),output:(...args)=>studio.exportReport(...args),document:r=>docs.fromReport(r),loadTables}
const projectUI=projects(ctx)
const studio=tools({...ctx,saveReport:r=>projectUI.saveReport(r)})
ctx.sync=syncManager({...ctx,readSource,busyProject:()=>['project','review'].includes(page)?projectUI.current()?.id:null})
const reminders=pushControls(ctx)
Object.assign(ctx,reminders)
const sim=simulation(ctx),safe=vault(ctx),linksUI=connections(ctx),docs=documents(ctx),runs=routines(ctx)
ctx.access=root=>safe.access(root)
const assistant=createAssistant({studio,projectUI,t,lang:()=>lang,esc,bt,ic,sq,brow,modal,note,refresh:()=>show('home',false),visible:()=>page==='home'&&!dia.open,paste,loadTables,hasTables:()=>files.length>0,controls:()=>`<div class="wrap checks">${brow(t('Contrôles sur fichiers','Spreadsheet checks'))}<div class="grid">${intents.map(m=>bt('about:'+m,names()[m],m,'choice')).join('')}</div></div>`})
const progressDesk=impactDesk({...ctx,saveReport:r=>projectUI.saveReport(r)})
function home(){
 main.innerHTML=assistant.home();assistant.lock();progressDesk.recent($('#saved14'))
 projectUI.recent($('#recentProjects'),true);recent();runs.scan()

}
function reviewSummary(){
 const body=[ruleText(),t('Dossiers distincts','Unique cases')+' · '+num(records.length),t('Évaluables','Evaluated')+' · '+num(res.eligible),...Object.entries(res.counts).map(([v,n])=>cats()[v]+' · '+num(n)),...Array.from(res.reasons,([r,n])=>reason(r)+' · '+num(n))].join('\n')
 assistant.attach([],body,t('Préparez une synthèse courte pour mon équipe et classez les actions par priorité.','Write a short team update with prioritised actions.'))
}
function information(a,m){
 if(a==='about')return modal(names()[m],`<p>${desc()[m]}</p><div class="end">${bt('use:'+m,files.length?t('Utiliser ce contrôle','Use check'):t('Importer mes données','Import my data'),'upload','primary')}</div>`)
 if(a==='privacy')return modal(t('Vos données','Your data'),`<div class="explain"><h3>${t('Sur cet appareil','On this device')}</h3><p>${t('Les contrôles sur tableaux, la reconnaissance du texte des images et l’analyse locale se font dans cet onglet. Si vous laissez la sauvegarde cochée, les questions, calculs et réponses sont enregistrés dans ce navigateur et accessibles aux personnes utilisant le même profil. Les images, fichiers et transcriptions brutes ne sont pas archivés. Les réponses peuvent reprendre des données sensibles. Utilisez Historique pour les supprimer ou les sauvegarder ailleurs.','Spreadsheet checks, image text recognition and on-device analysis run in this tab. When saving is enabled, questions, calculations and answers are stored in this browser and visible to anyone using this profile. Images, original files and raw transcripts are excluded. Answers may repeat sensitive data. Use History to delete or back them up.')}</p>
 <h3>${t('Projets et partage','Projects and sharing')}</h3><p>${t('Les projets et leurs relevés restent dans ce navigateur. Si vous activez le partage, le nom, l’objectif, les actions, la synthèse et les commentaires sont synchronisés sous forme chiffrée via Cloudflare. Toute personne détenant un lien peut exercer les droits correspondants. Le partage expire après 30 jours sans modification. Les copies locales déjà enregistrées ne sont pas effacées à distance.','Projects and snapshots stay in this browser. If you enable sharing, the title, goal, tasks, brief and comments sync in encrypted form via Cloudflare. Anyone with a link can use its permissions. Sharing expires after 30 days without changes. Saved local copies are not erased remotely.')}</p>
 <h3>${t('Sur demande uniquement','Only on request')}</h3><p>${t('Dans le fil d’analyse, avant chaque envoi à Gemma 4 ou GPT-OSS 120B sur Cloudflare, Trace vous montre ce qui sera transmis. Vérifiez la question, les extraits, le calcul et les échanges récents. Le classeur reste local. Une version réduite de l’image est envoyée uniquement si vous cochez cette option.','In the main analysis, before each request to Gemma 4 or GPT-OSS 120B on Cloudflare, Trace shows what will be sent. Review your question, excerpts, calculations and recent conversation. Workbooks stay local. A resized image is sent only if you select that option.')}</p>
 <p>${t('Le guide conserve dans l’onglet le nom de l’outil et le numéro d’étape. « Me guider » fonctionne localement. Seul « Demander à l’IA » envoie la question du guide et l’étape à Gemma 4, sans fichier ni contenu des formulaires.','The guide stores the tool and step number in this tab. Guide me works locally. Only Ask AI sends the guide question and step to Gemma 4. Files and form entries are excluded.')}</p>
 <p>${t('Masquez les informations sensibles, y compris dans les captures. Les sauvegardes de compte sont facultatives et chiffrées avant envoi. Les sources sont lues via Cloudflare. Si vous mémorisez une source, son jeton manuel est chiffré sur cet appareil. Les autorisations OAuth sont chiffrées sur le serveur. Les notifications en arrière-plan nécessitent l’enregistrement d’une adresse de notification et de vos horaires. Un compteur limite les appels. Vérifiez les conclusions avant de les utiliser.','Remove sensitive information, including in screenshots. Optional account backups are encrypted before upload. Sources are read via Cloudflare. Choosing to remember a source encrypts its manual token on this device. OAuth grants are encrypted on the server. Background notifications require a notification endpoint and schedule. A counter limits requests. Check conclusions before relying on them.')}</p>
 <div class="infoLinks"><a href="/privacy.html?lang=${lang}" target="_blank" rel="noopener">${t('Politique de confidentialité','Privacy policy')}</a><a href="/terms.html?lang=${lang}" target="_blank" rel="noopener">${t('Conditions d’utilisation','Terms of use')}</a></div></div>`)
 modal(t('Comment fonctionne Trace ?','How does Trace work?'),`<div class="explain">
 <h3>${t('Un projet suivi en équipe','Work together')}</h3><p>${t('Créez un projet, ajoutez des actions puis invitez vos collègues avec un lien de lecture ou de modification. Ajoutez un relevé daté chaque semaine pour retrouver les dossiers récurrents. Vous choisissez la synthèse visible par votre équipe.','Create a project, add tasks and invite others with a view or edit link. Add weekly snapshots to identify recurring cases. Choose which brief to share.')}</p>
 <h3>${t('Avec ou sans fichier','With or without a file')}</h3><p>${t('Décrivez votre situation et le résultat recherché. L’analyse locale reconnaît certaines comparaisons, proportions, charges de travail et tâches. Gemma 4 accepte les images. Pour le texte et les calculs complexes, le mode approfondi utilise GPT-OSS 120B. Les deux peuvent se tromper. Vérifiez les chiffres.','Describe the situation and what you need. Local analysis recognises some comparisons, proportions, workloads and tasks. Gemma 4 accepts images. In-depth analysis uses GPT-OSS 120B for text and complex calculations. Both can make mistakes. Check the figures.')}</p>
 <h3>${t('Comparer deux suivis','Compare snapshots')}</h3><p>${t('Choisissez deux relevés Excel, CSV ou TSV. Indiquez la colonne identifiant et le statut dans chacun, puis confirmez les libellés ouverts et clos. Un dossier absent ou un doublon ne compte jamais comme résolu.','Select two Excel, CSV or TSV snapshots. Map the ID and status in each, then confirm which labels mean open and closed. Missing cases and duplicate IDs never count as resolved.')}</p>
 <h3>${t('Créer et exporter','Create and export')}</h3><p>${t('Créez un classeur sans fichier de départ ou ouvrez le tableau de bord pour regrouper vos données. Sur une réponse ou un bilan, choisissez Exporter pour compléter les actions puis télécharger le PDF, le classeur Excel ou la présentation.','Build a workbook from scratch or open Dashboard to group your data. From an answer or report, choose Export to edit actions and download a PDF, workbook or slide deck.')}</p>
 <h3>PDF</h3><p>${t('Joignez un document de 12 Mo maximum. Sélectionnez 1 à 8 pages par extrait et vérifiez le texte avant analyse. Les pages scannées sont lues en local.','Attach a document up to 12 MB. Select 1–8 pages per excerpt and check the text before analysis. Scanned pages are read on your device.')}</p>
 <h3>${t('Captures d’écran','Screenshots')}</h3><p>${t('Tesseract lit le texte en français et en anglais sur votre appareil. Corrigez la transcription, puis analysez-la ou transformez-la en tableau. Pour un graphique, joignez aussi le visuel à l’IA.','Tesseract reads French and English text locally. Correct it, then analyse it or turn it into a table. For a chart, also attach the visual to AI.')}</p>
 <h3>${t('L’IA interprète votre question','AI interprets your question')}</h3><p>${t('Un classifieur bilingue entraîné sur des formulations synthétiques propose un contrôle parmi six. Il utilise des fragments de mots et une régression logistique. Une règle distincte extrait la durée exprimée. Vérifiez le choix et les champs avant de lancer le calcul. Pour une autre question, créez une règle personnalisée.','A bilingual classifier trained on synthetic prompts suggests one of six checks. It uses character n-grams and logistic regression. A separate rule extracts the requested duration. Verify the proposed check and columns before running it. For other tasks, create a custom rule.')}</p>
 <h3>${t('Les données déterminent les résultats','Data determines the results')}</h3><p>${t('Les fichiers sont rapprochés par identifiant exact. La première source définit la population. Les autres complètent chaque dossier. Les dates sans fuseau sont lues en UTC, au format jour/mois/année ou ISO. Les délais incluent les week-ends.','Files are joined by exact ID. The first source sets the population. Other sources supply additional evidence. Dates without a time zone are read as UTC using day/month/year or ISO formats. Weekends count.')}</p>
 <h3>${t('Valeurs atypiques','Outlier detection')}</h3><p>${t('Isolation Forest apprend à partir des chiffres de votre fichier. Les dossiers les plus faciles à isoler ont les scores les plus élevés. Trace retient les 5 % de scores les plus élevés, ex æquo inclus, avec un minimum de 0,60. Ce score ne mesure pas une probabilité d’erreur. Vérifiez les données avant toute décision.','Isolation Forest learns from the values in your file. Easily isolated cases score higher. Trace flags the top 5% of scores including ties with a minimum score of 0.60. Scores do not measure error probabilities. Check the original records before deciding.')}</p></div>`)
}


const active=()=>files.filter(f=>f.enabled)
function clearResults(){res=runInfo=meta=null;records=[];sources=[];review.clear();filter='all';group=search='';offset=0;$('#paper').innerHTML=''}
function reset(){clearResults();rules=[];metrics=[];idea=null;let sel=active();sel.forEach((f,i)=>{f.map=guess(f.headers,i>0);if(sel.length===1&&f.map.id==null)f.map.id=-1})}
function clear(){progressDesk.reset();coach?.reset();assistant.reset();sim.reset();files=[];reset();k=question=asof='';h=24;activeID=null;dia.innerHTML='';show('home');note(t('Données effacées de la session','Session data cleared'))}
function paste(v=''){
 const inline=!dia.open&&page==='home'&&$('#drop')
 const body=`<form id="paste"><p>${t('Copiez les cellules avec les noms de colonnes en première ligne. Les tabulations, virgules et points-virgules sont acceptés.','Copy the cells including column names in the first row. Tabs, commas and semicolons are supported.')}</p><textarea required autofocus rows="9" aria-label="${t('Données du tableau','Table data')}" placeholder="${t('Collez vos cellules ici…','Paste your cells here…')}"></textarea><div class="end">${inline?bt('cancelPaste13',t('Annuler','Cancel'),'','light'):''}<button type="submit" class="primary">${t('Ajouter le tableau','Add table')}</button></div></form>`
 if(inline){
  assistant.clearReview()
  if($('#paste')){$('#paste textarea').focus();return}
  inline.insertAdjacentHTML('afterend',body)
  $('#paste').scrollIntoView({block:'nearest'})
 }else modal(t('Coller un tableau','Paste a table'),body)
 $('#paste textarea').value=v;$('#paste textarea').focus();$('#paste').onsubmit=e=>{e.preventDefault();pasteText($('#paste textarea').value)}
}
function pasteText(v){loadTables([new File([v],t('Tableau','Table')+'-'+(files.length+1)+'.csv')])}
let reading=false
async function importFiles(arr){
 if(reading||assistant.pending())return note(t('Une analyse est déjà en cours.','An analysis is already running.'))
 const images=arr.filter(f=>/\.(png|jpe?g|webp)$/i.test(f.name)||/^image\/(png|jpeg|webp)$/i.test(f.type))
 const docs=arr.filter(f=>/\.pdf$/i.test(f.name)||f.type==='application/pdf')
 if(docs.length>1)return modal('PDF',t('Joignez un PDF à la fois. Vous pourrez ensuite ajouter un autre extrait.','Attach one PDF at a time. You can add another excerpt afterwards.'))
 const tables=arr.filter(f=>!images.includes(f)&&!docs.includes(f))
 if(tables.length){
   const ok=await loadTables(tables)
   if(!ok)return
 }
 if(images.length||tables.length&&docs.length)assistant.attach(images,tables.length?overview(active(),lang):'')
 if(docs.length){
  try{const {readPDF}=await import('./read-pdf.mjs');await readPDF(docs[0],{lang,t,modal,esc,bt,attach:assistant.attach})}
  catch{modal('PDF',t('Lecture PDF indisponible. Réessayez.','PDF reader unavailable. Try again.'))}
 }
}
async function loadTables(arr){
 if(reading||!arr.length)return;reading=true
 modal(t('Lecture des fichiers','Reading files'),`<p>${t('Analyse des colonnes sur votre appareil…','Examining columns on your device…')}</p><progress></progress>`)
 try{
 let total=files.reduce((v,f)=>v+f.rows.length,0),adds=[]
 for(const file of arr){
  const sheets=await parseFile(file,lang)
  for(const sheet of sheets){
   total+=sheet.rows.length
   if(total>100000||files.length+adds.length>=12)throw new Error(t('Limite de 100 000 lignes ou 12 tableaux par session.','The session limit is 100,000 rows or 12 tables.'))
   adds.push({...sheet,source:file.name+(/\.xlsx$/i.test(file.name)?' · '+sheet.name:''),enabled:true})
  }
 }
 if(!dia.open)return
 files.push(...adds);reset();asof=now();if(page==='home'&&assistant.draft().trim())question=assistant.draft().slice(0,1600);show('setup');return true
 }catch(e){modal(t('Import impossible','Import failed'),`<p>${esc(e.message)}</p><div class="end">${bt('upload',t('Choisir un fichier','Choose file'),'upload','primary')}</div>`)}
 finally{reading=false}
}
function preview(f){modal(f.source,`<p>${t('Aperçu des dix premières lignes.','Preview of the first ten rows.')}</p><div class="scroll"><table><thead><tr>${f.headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${f.rows.slice(0,10).map(row=>`<tr>${row.map(x=>`<td>${esc(x.slice(0,160))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,true)}
function source(f,i){return `<article class="sheet"><div class="line"><label class="inline"><input type="checkbox" data-enable="${i}" ${f.enabled?'checked':''} ${f.enabled&&active().length===1?'disabled':''}><b>${esc(f.source)}</b></label><div class="tools">${sq('preview:'+i,'search',t('Aperçu','Preview'))}${sq('remove:'+i,'close',t('Retirer','Remove'))}</div></div><div class="hint">${num(f.rows.length)} ${t('lignes','rows')} · ${num(f.headers.length)} ${t('colonnes','columns')}</div>${files.length===1?'':f===active()[0]?`<b class="tag">${t('Principale','Primary')}</b>`:f.enabled?bt('first:'+i,t('Définir comme principale','Make primary'),'','text'):''}</article>`}
const mapKeys={appeal:'id decision status start updated end duration market',refund:'id decision status start updated end duration amount paid paymentId market',ticket:'id status updated end start market',delay:'id duration start end status updated market',custom:'id market',duplicate:'id market',outlier:'id market'}
const keys=i=>mapKeys[k].split(' ').filter(x=>!(i&&x==='decision'))
function mapping(f,i){
 const pick=keys(i)
 const essential=pick.filter(key=>f.map[key]!=null||['id','decision'].includes(key)||
  (key==='status'&&['appeal','refund','ticket'].includes(k))||
  (hasTime(k)&&f.map.duration==null&&f.map.start==null&&['duration','start'].includes(key))||
  (k==='refund'&&f.map.status==null&&['amount','paid'].includes(key))||
  (k==='ticket'&&key==='updated'))
 const extra=pick.filter(key=>!essential.includes(key))
 const render=items=>items.map(key=>{
  const v=f.map[key],must=['id','decision'].includes(key),row=key==='id'&&active().length===1&&k!=='duplicate'
  return `<label>${fields()[key]}${must?' *':''}<select data-col="${i}:${key}" ${must?'required':''}>${opt('',t('Non associé','Unmapped'),v)}${row?opt(-1,t('Numéro de ligne','Row number'),v):''}${f.headers.map((x,j)=>opt(j,x,v)).join('')}</select><small>${esc(f.rows[0]?.[v]?.slice(0,55))}</small></label>`
 }).join('')
 return `<section class="mapping11">${active().length>1?`<h4>${esc(f.source)}</h4>`:''}<div class="pair">${render(essential)}</div>
 ${extra.length?`<details><summary>${t('Associer d’autres colonnes','Map more columns')}</summary><div class="pair">${render(extra)}</div></details>`:''}</section>`
}
function numericChoices(){
 const f=active()[0],first=f.rows.slice(0,100)
 if(!metrics.length)metrics=f.headers.map((x,i)=>i).filter(i=>i!==f.map.id&&first.some(r=>numeric(r[i])!=null)&&first.filter(r=>r[i]?.trim()&&numeric(r[i])==null).length<=first.length*.1).slice(0,6)
 return `<div class="choices">${f.headers.map((x,i)=>`<label class="inline"><input type="checkbox" data-metric="${i}" ${metrics.includes(i)?'checked':''}>${esc(x)}</label>`).join('')}</div><p class="hint">${t('Un identifiant répété conserve la dernière ligne principale. Choisissez « Numéro de ligne » pour les analyser séparément.','Repeated IDs use the last primary row. Use row numbers to analyse every row.')}</p>`
}
const ops=()=>({eq:t('est égal à','equals'),neq:t('est différent de','does not equal'),has:t('contient','contains'),gt:t('est supérieur à','is greater than'),lt:t('est inférieur à','is less than'),blank:t('est vide','is empty'),absent:t('est absent de la source','is missing from source')})
function conditions(){
 if(!rules.length)rules.push({column:'0:0',op:'eq',value:''})
 $('#conditions').innerHTML=rules.map(({column,op,value},i)=>`<div class="condition"><select data-cond="${i}:column" aria-label="${t('Colonne','Column')}">${active().map((f,s)=>`<optgroup label="${esc(f.source)}">${f.headers.map((x,n)=>opt(s+':'+n,(s+1)+' · '+x,column)).join('')}</optgroup>`).join('')}</select><select data-cond="${i}:op" aria-label="${t('Opérateur','Operator')}">${Object.entries(ops()).map(([a,b])=>opt(a,b,op)).join('')}</select>${['blank','absent'].includes(op)?'':`<input data-value="${i}" required value="${esc(value)}" placeholder="${t('Valeur','Value')}">`}${rules.length>1?sq('minus:'+i,'close',t('Retirer','Remove')):''}</div>`).join('')+(rules.length<5?bt('plus',t('Ajouter une condition','Add condition'),'add','text'):'')
}
function custom(c,list){
 const hits=rules.map(({column,op,value})=>{
  const [s,n]=column.split(':').map(Number),rows=c.rows.filter(r=>r.si===s)
  if(op==='absent')return !rows.length
  if(!rows.length)return null
  const txt=v=>String(v).toLowerCase().trim()
  const vals=rows.map(r=>{
   const v=list[s].rows[r.index][n]||''
   if(op==='blank')return !v.trim()
   if(!v.trim())return null
   if(op==='eq')return txt(v)===txt(value)
   if(op==='neq')return txt(v)!==txt(value)
   if(op==='has')return txt(v).includes(txt(value))
   const a=numeric(v),b=numeric(value);return a==null||b==null?null:op==='gt'?a>b:a<b
  })
  return vals.includes(true)?true:vals.includes(null)?null:false
 })
 return hits.includes(false)?false:hits.includes(null)?null:true
}
function setup(){
 main.innerHTML=`<div class="wrap work setup11"><div class="intro11"><h1>${t('Contrôler mes données','Check my data')}</h1>
 <div class="actions sheetTools">${bt('dashboard',t('Tableau de bord','Dashboard'),'compare','light')}${bt('compare-files',t('Comparer deux suivis','Compare snapshots'),'list','light')}</div></div>
 <div class="workspace"><aside><div class="line"><h2>${t('Tableaux','Tables')}</h2>${bt('upload',t('Ajouter','Add'),'add','text')}</div>${files.map(source).join('')}
 ${active().length>1?`<p class="hint">${t('Les tableaux cochés sont reliés par identifiant au tableau principal.','Selected tables are matched by ID to the primary table.')}</p>`:''}
 ${quality(active(),t)}${pasteBtn()}<div>${bt('summary',t('Résumer avec l’IA','Summarise with AI'),'ai','text')}</div></aside>
 <section class="builder"><h2>${t('Que voulez-vous vérifier ?','What do you want to check?')}</h2>
 <div class="pick11"><button type="button" aria-pressed="true" id="manual11">${t('Choisir un contrôle','Choose a check')}</button><button type="button" id="describe11" aria-pressed="false">${t('Décrire le problème','Describe the issue')}</button></div>
 <div class="ask" hidden><label class="sr" for="question">${t('Que cherchez-vous ?','What are you looking for?')}</label><textarea id="question" maxlength="1600" rows="2" placeholder="${t('Ex. Quels dossiers dépassent 24 heures ?','Which cases have exceeded 24 hours?')}">${esc(question)}</textarea>
 <div class="line"><span>${ic('lock')}${t('Sur cet appareil','On this device')}</span>${bt('interpret',t('Suggérer un contrôle','Suggest a check'),'ai','primary')}</div></div>
 <div id="advice" aria-live="polite"></div><form id="config"><label>${t('Contrôle à effectuer','Check to run')}<select id="rule" required>${opt('',t('Choisir un contrôle','Select a check'),k)}${Object.entries(names()).map(([v,n])=>opt(v,n,k)).join('')}</select></label><div id="settings"></div></form></section></div></div>`
 const describe=(open,focus=true)=>{
  $('#manual11').setAttribute('aria-pressed',String(!open));$('#describe11').setAttribute('aria-pressed',String(open))
  $('.builder .ask').hidden=!open
  if(focus)$(open?'#question':'#rule').focus()
 }
 $('#manual11').onclick=()=>describe(false)
 $('#describe11').onclick=()=>describe(true)
 if(question&&!k)describe(true,false)
 $('#question').oninput=e=>{question=e.target.value;idea=null;$('#advice').innerHTML=''}
 $('#question').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();suggest()}}
 $('#rule').onchange=e=>{k=e.target.value;h=suggested(k)||24;idea=null;configure()}
 $('#config').addEventListener('invalid',e=>{const box=e.target.closest('details');if(box)box.open=true},true)
 $('#config').onsubmit=e=>{e.preventDefault();run()};if(question.trim()&&!k&&!idea)suggest(false);else configure()
}
function suggest(scroll=true){
 if(!question.trim()){$('#question').focus();note(t('Décrivez le problème à rechercher.','Describe the issue to look for.'));return}
 idea=interpret(question);k=intents.includes(idea.intent)?idea.intent:''
 h=idea.hours&&idea.hours<=87600?Math.round(idea.hours*1000)/1000:suggested(k)||24
 $('#rule').value=k;configure();if(scroll)$('#rule').scrollIntoView({block:'center'})
}
function configure(){
 $('#advice').innerHTML=!idea?'':`<p class="advice">${ic('ai')}${k?t('Contrôle proposé par le modèle. Vérifiez la règle et les colonnes avant de calculer.','Model suggestion. Check the rule and columns before running it.'):t('La demande est ambiguë ou hors périmètre. Sélectionnez un contrôle ou créez une règle.','The request is unclear or unsupported. Pick a check or define a rule.')}</p>`
 $('#settings').innerHTML=k?`<p>${desc()[k]}</p>${hasTime(k)?`<div class="pair"><label>${t('Seuil en heures','Threshold in hours')}<input id="hours" type="number" step="any" min="0" max="87600" value="${h}" required></label><label>${t('Date du contrôle (UTC)','Check date (UTC)')}<input id="asof" type="datetime-local" value="${asof}" required></label></div>`:''}
 ${k==='outlier'?numericChoices():k==='custom'?'<div id="conditions"></div>':''}
 <h3>${t('Associer les colonnes','Map columns')}</h3><p class="hint">${t('Vérifiez les colonnes proposées. Les dates sans fuseau sont lues en UTC.','Check the suggested columns. Dates without a time zone use UTC.')}</p>
 ${active().map(mapping).join('')}<div id="issues" role="alert"></div>
 <div class="line">${bt('method',t('Voir la méthode','View method'),'info','small')}<button class="primary" type="submit">${ic('search')}${t('Lancer l’analyse','Run analysis')}</button></div>`:''
 if(k==='custom')conditions()
 if(k&&hasTime(k)){$('#hours').oninput=e=>h=+e.target.value;$('#asof').oninput=e=>asof=e.target.value}
}
function fail(x){$('#issues').textContent=x;$('#issues').scrollIntoView({block:'nearest'})}
function run(){
 const sheets=active().map((f,i)=>({...f,map:Object.fromEntries(keys(i).filter(q=>f.map[q]!=null).map(q=>[q,f.map[q]]))}))
 const needed=missingFields(sheets,k).filter(a=>!(k==='outlier'&&a==='amount'))
 if(needed.length)return fail(t('Champs à associer ou à compléter — ','Map or complete these fields — ')+needed.map(a=>a==='start'?t('Date de départ ou durée','Start date or duration'):a==='paid'?t('État ou deux montants','Status or both amounts'):fields()[a]).join(', '))
 if(k==='outlier'&&(!metrics.length||metrics.length>8))return fail(t('Sélectionnez entre 1 et 8 colonnes numériques.','Select between 1 and 8 numeric columns.'))
 if(k==='custom'&&rules.some(r=>['gt','lt'].includes(r.op)&&numeric(r.value)==null))return fail(t('La comparaison numérique requiert un nombre.','Numeric comparisons require a number.'))
 if(k==='custom'&&rules.some(r=>r.op==='absent'&&r.column.startsWith('0:')))return fail(t('Choisissez une source secondaire pour les dossiers absents.','Select a secondary source to find missing cases.'))
 const at=hasTime(k)?Date.parse(asof+'Z'):Date.now()
 if(!Number.isFinite(at))return fail(t('Précisez la date de contrôle.','Set a valid check date.'))
 try{
 const out=combine(sheets),cases=out.cases
 if(!cases.length)return fail(t('Aucun identifiant exploitable. Vérifiez la source principale.','No valid IDs. Check the primary source.'))
 const matrix=k==='outlier'?cases.map(c=>metrics.map(n=>numeric(sheets[0].rows[c.primaryIndex][n]))):null
 if(matrix){
  if(matrix.filter(row=>row.some(v=>v!=null)).length<12)return fail(t('Il faut au moins 12 dossiers avec des mesures numériques.','At least 12 cases with numeric data are required.'))
  if(metrics.some((_,i)=>!matrix.some(row=>row[i]!=null)))return fail(t('Une colonne sélectionnée ne contient aucun nombre.','A selected column contains no numbers.'))
 }
 if(k==='custom')for(const c of cases)c.custom=custom(c,sheets)
 prepare(cases,at,matrix)
 const analysis=analyze(cases,k,h)
 clearResults();res=analysis;records=cases;sources=sheets;meta=out.meta
 runInfo={k,h,at,rules:rules.map(x=>({...x})),measures:metrics.map(i=>sheets[0].headers[i])}
 group=idea?.intent===k?lookForMarkets(question,[...new Set(records.map(r=>r.market))]):''
 filter=res.counts.flag?'flag':res.counts.unknown?'unknown':'all'
 show('results')
 }catch(e){if($('#issues'))fail(t('Vérifiez le format des données. ','Check data format. ')+e.message);else throw e}
}


const reason=r=>({
 nodata:t('Mesures manquantes','Missing values'),match:t('Conditions remplies','Matches conditions'),other:t('Conditions non remplies','Does not match'),repeat:t('Lignes identiques','Identical rows'),multi:t('Même ID, lignes différentes','Same ID, different rows'),unique:t('Identifiant unique','Unique ID'),small:t('Effectif insuffisant','Small sample'),atypical:t('Profil statistique atypique','Unusual numeric profile'),normal:t('Profil courant','Typical profile'),rejected:t('Décision non favorable','Decision not approved'),noDecision:t('Décision absente ou ambiguë','Missing or ambiguous decision'),conflict:t('Chronologie incertaine','Unclear sequence of events'),invalid:t('Dates ou durée invalides','Invalid dates or duration'),reopened:t('Ticket rouvert','Reopened ticket'),closed:t('Ticket fermé','Closed ticket'),neverClosed:t('Aucune fermeture observée','No closure observed'),status:t('État absent ou non reconnu','Missing or unknown status'),reblock:t('Nouvelle suspension','New suspension'),money:t('Paiements à vérifier','Check payments'),noTime:t('Durée inconnue','Unknown duration'),noEnd:t('Fin ou état en cours manquant','Missing end time or ongoing status'),late:t('Délai dépassé','Overdue'),inTime:t('Dans les délais','Within deadline'),restored:t('Accès rétabli','Access restored'),refunded:t('Montant versé en totalité','Paid in full'),extra:t('Montant versé supérieur','Overpayment'),recorded:t('Versement enregistré','Payment recorded'),within:t('Délai non écoulé','Deadline not passed'),partial:t('Montant manquant','Outstanding balance'),blocked:t('Accès non rétabli','Access not restored'),failed:t('Échec du versement','Payment failed'),unpaid:t('Versement incomplet','Incomplete payment')
})[r]||r
const mark=id=>review.has(id)?review.get(id)==='keep'?t('Retenu','Kept'):t('Écarté','Dismissed'):t('Non revu','Unreviewed')
function ruleText(){
 const {k,h,measures,rules}=runInfo
 if(k==='custom')return rules.map(r=>{const [s,n]=r.column.split(':').map(Number);return sources[s].source+' · '+sources[s].headers[n]+' '+ops()[r.op]+' '+(['blank','absent'].includes(r.op)?'':r.value)}).join(t(' ET ',' AND '))
 if(k==='outlier')return 'Isolation Forest · '+measures.join(', ')+t(' · 5 % des scores les plus élevés, ex æquo inclus, avec un minimum de 0,60.',' · Top 5% of scores including ties, with a minimum score of 0.60.')
 return ({appeal:t('Recours accepté et accès toujours bloqué après','Successful appeal and access still blocked after'),refund:t('Remboursement approuvé et incomplet après','Approved refund still outstanding after'),delay:t('Durée supérieure à','Elapsed time over')})[k]?.concat(' '+num(h)+' h.')||desc()[k]
}
function observation(){
 const {counts,eligible,segments,rate}=res
 if(!eligible)return t('Aucun dossier ne permet de conclure. Contrôlez les colonnes, leurs valeurs et les dates.','No conclusive cases. Check mappings, values and dates.')
 if(!counts.flag)return t('Aucun dossier évaluable ne remplit cette règle. Vérifiez séparément les dossiers indéterminés.','No evaluable case matches this rule. Review inconclusive cases separately.')
 const lead=segments.filter(s=>s.base>=10&&s.flag>0&&s.label!=='—'&&eligible-s.base>=10).sort((a,b)=>b.rate-a.rate)[0]
 if(lead&&lead.rate>rate){const rest=pct((counts.flag-lead.flag)/(eligible-lead.base));return t(`${lead.label} · ${num(lead.flag)} alertes sur ${num(lead.base)} dossiers évaluables (${pct(lead.rate)}), contre ${rest} pour les autres groupes réunis. Cet écart est une piste à vérifier.`,`${lead.label} · ${num(lead.flag)} flags in ${num(lead.base)} evaluated cases (${pct(lead.rate)}), compared with ${rest} for all other groups combined. Investigate this difference before drawing conclusions.`)}
 const top=[...new Set(res.data.filter(x=>x.bucket==='flag').map(x=>x.reason))].sort((a,b)=>res.reasons.get(b)-res.reasons.get(a))[0],n=res.reasons.get(top)
 return t(`Le motif « ${reason(top)} » concerne ${num(n)} ${n===1?'dossier':'dossiers'} sur ${num(eligible)} ${eligible===1?'évaluable':'évaluables'}. Ouvrez un dossier pour vérifier les éléments d’origine.`,`“${reason(top)}” applies to ${num(n)} of ${num(eligible)} evaluated cases. Open a case to verify the evidence.`)
}
function charts(){
 const {segments,counts,reasons}=res,{k,h}=runInfo
 const bars=(items)=>{let max=Math.max(1,...items.map(x=>x[1]));return items.map(([name,n,total,a])=>{let body=`<span>${esc(name)}</span><i><u style="width:${100*n/max}%"></u></i><b>${num(n)}${total==null?'':' / '+num(total)}</b>`;return a?bt(a,body,'','barline'):`<div class="barline">${body}</div>`}).join('')}
 let left=segments.length>1?`<h3>${t('Alertes par groupe','Alerts by group')}</h3><p>${t('Alertes / dossiers évaluables. Sélectionnez un groupe pour voir ses lignes.','Flags / evaluated cases. Choose a group to view its records.')}</p>${bars(segments.slice(0,6).map((s,i)=>[s.label,s.flag,s.base,'segment:'+i]))}`:caseBreakdown(counts,{t,bt,lang,categories:cats()})
 let right
 if(hasTime(k)){const points=scenario(records,k,h),max=Math.max(1,...points.map(p=>p.n))
 right=`<h3>${t('Et si le délai changeait ?','What if the deadline changed?')}</h3><p>${t('Choisissez un seuil pour recalculer les alertes, tous groupes confondus.','Choose a threshold to recalculate flags for all groups.')}</p><div class="hist">${points.map(p=>bt('sim:'+p.time,`<b>${num(p.n)}</b><i style="height:${2+p.n/max*92}px"></i><span>${num(p.time)} h</span>`,'','col',`aria-pressed="${p.time===h}"`)).join('')}</div>`}
 else right=`<h3>${t('Motifs observés','Observed reasons')}</h3><p>${t('Tous les dossiers, y compris les résultats indéterminés.','All cases, including inconclusive results.')}</p>${bars([...reasons].map(([r,n])=>[reason(r),n]))}`
 return `<div class="figures"><section>${left}</section><section>${right}</section></div>`
}
function results(){
 const {counts,eligible,rate,segments}=res,{k,at}=runInfo,{missingId,unmatched}=meta
 const metric=(v,n,l,tip)=>bt('bucket:'+v,`<span>${l}</span><b>${num(n)}</b><small>${tip}</small>`,'','kpi '+v)
 main.innerHTML=`<div class="wrap work">${brow(t('Résultats de l’enquête','Investigation results'))}<div class="line heading"><h1>${names()[k]}<span>.</span></h1><div class="actions">${bt('setup',t('Modifier','Edit check'),'edit','light')}${bt('result-summary',t('Synthèse IA','AI summary'),'ai','light')}${bt('saveaudit',t('Enregistrer','Save'),'folder','light')}${bt('report',t('Rapport','Report'),'notes','light')}${bt('exportaudit',t('Exporter','Export'),'download','primary')}</div></div>
 <p>${esc(ruleText())}</p><p class="hint">${t('Contrôle au ','Checked at ')}${date(at)} UTC · ${sources.length} ${sources.length===1?'source':'sources'}</p>
 ${missingId||unmatched?`<p class="warning">${t('Lignes ignorées','Rows skipped')} · ${num(missingId)} ${t('sans identifiant','without ID')} · ${num(unmatched)} ${t('sans correspondance avec la source principale','without a primary match')}</p>`:''}
 ${k==='outlier'&&counts.flag>Math.ceil(eligible*.05)?`<p class="warning">${t('Des scores ex æquo étendent la sélection. Vérifiez les valeurs avant toute conclusion.','Tied scores expanded the selection. Check the underlying values before drawing conclusions.')}</p>`:''}
 <div id="scope" aria-live="polite"></div><div class="kpis">${metric('all',records.length,t('Dossiers distincts','Unique cases'),num(meta.rowCount)+t(' lignes lues',' rows read'))}${metric('flag',counts.flag,cats().flag,eligible?pct(rate)+t(' des dossiers évaluables',' of evaluated cases'):t('Base insuffisante','Insufficient data'))}${metric('unknown',counts.unknown,cats().unknown,t('Données à vérifier','Check source data'))}${metric('excluded',counts.excluded,cats().excluded,t('Exclus du taux','Excluded from rate'))}</div>
 <div class="advice">${ic('search')}<p>${esc(observation())}</p></div>${charts()}
 <section id="cases"><div class="line"><h2>${t('Dossiers','Cases')}</h2>${bt('csv',t('Sélection CSV','Selected CSV'),'download','light')}</div>
 <div class="filters"><select id="bucket" aria-label="${t('État','Outcome')}">${Object.entries(cats()).map(([a,b])=>opt(a,b+' ('+num(a==='all'?records.length:counts[a])+')',filter)).join('')}</select>
 <select id="group" aria-label="${t('Groupe','Group')}">${opt('',t('Tous les groupes','All groups'),group)+segments.filter((s,i)=>i<500||s.label===group).map(s=>opt(s.label,s.label,group)).join('')}</select>
 <input id="lookup" type="search" aria-label="${t('Rechercher','Search')}" placeholder="${t('ID, groupe, état…','ID, group, status…')}" value="${esc(search)}"></div><div id="rows"></div></section></div>`
 $('#bucket').onchange=e=>{filter=e.target.value;offset=0;rows()}
 $('#group').onchange=e=>{group=e.target.value;offset=0;rows()}
 $('#lookup').oninput=e=>{search=e.target.value;offset=0;rows()};rows()
}
function filtered(){
 const q=search.toLowerCase().trim()
 return res.data.filter(x=>(filter==='all'||x.bucket===filter)&&(!group||x.c.market===group)&&(!q||[x.c.id,x.c.market,x.c.status,x.c.rawDecision,reason(x.reason)].some(v=>String(v).toLowerCase().includes(q))))
}
function measure(c){return runInfo.k==='outlier'?c.noMetric?'—':c.score.toFixed(3):hasTime(runInfo.k)?c.elapsed==null||c.badTime?'—':num(c.elapsed)+' h':num(c.rows.length)}
function rows(){
 const items=filtered(),part=items.slice(offset,offset+10),s=res.segments.find(v=>v.label===group)
 $('#scope').innerHTML=s?`<p class="advice">${esc(group)} · ${num(s.flag)} ${t('à examiner sur','flagged out of')} ${num(s.base)} ${t('évaluables. Seule la liste est filtrée. Le rapport et les indicateurs couvrent tous les groupes.','evaluable cases. The list is filtered. Totals and the report cover all groups.')}</p>`:''
 $$('[data-act^="segment:"]').forEach((el,i)=>el.setAttribute('aria-pressed',String(group===res.segments[i].label)))
 $('#rows').innerHTML=`<div class="line tally"><span>${num(items.length)} ${items.length===1?t('dossier sélectionné','selected case'):t('dossiers sélectionnés','selected cases')}</span><span>${t('Revue manuelle','Manual review')} · ${num(review.size)} / ${num(records.length)}</span></div>`+
 (part.length?`<div class="record head"><span>${t('Identifiant','ID')}</span><span>${t('Groupe','Group')}</span><span>${runInfo.k==='outlier'?t('Score IA','AI score'):hasTime(runInfo.k)?t('Durée','Elapsed'):t('Lignes','Rows')}</span><span>${t('Constat','Finding')}</span><span>${t('Revue','Review')}</span></div>
 ${part.map(({c,bucket,reason:r},i)=>bt('case:'+(offset+i),`<b>${esc(c.id)}</b><span>${esc(c.market)}</span><span>${measure(c)}</span><span class="${bucket}">${reason(r)}</span><span>${mark(c.id)} ›</span>`,'','record')).join('')}
 <div class="pager">${bt('prev',t('Précédent','Previous'),'','text',offset?'':'disabled')}<span>${offset+1}–${offset+part.length} / ${num(items.length)}</span>${bt('next',t('Suivant','Next'),'','text',offset+10<items.length?'':'disabled')}</div>`:`<div class="empty"><p>${t('Aucun dossier ne correspond à ces filtres.','No cases match these filters.')}</p>${bt('bucket:all',t('Afficher tous les dossiers','View all cases'),'','link')}</div>`)
}
function detail(i,start=0){
 const {c,bucket,reason:r}=filtered()[i],{k}=runInfo;activeID=c.id
 const ordered=c.rows.slice().sort((a,b)=>(a.ts??Infinity)-(b.ts??Infinity))
 const evidence=ordered.slice(start,start+20).map((row,j)=>{
  const src=sources[row.si]
  return `<details open><summary>${esc(src.source)} · ${t('ligne','row')} ${row.line} · ${date(row.ts)}</summary><dl>${src.headers.map((x,n)=>`<dt>${esc(x)}</dt><dd>${esc(src.rows[row.index][n]||'—')}</dd>`).join('')}</dl></details>`
 }).join('')
 modal(c.id,`<div class="explain">${brow(cats()[bucket])}<h3>${reason(r)}</h3><p>${[c.market,c.status,c.rawDecision].filter(Boolean).map(esc).join(' · ')}</p><p>${esc(ruleText())}</p>
 ${hasTime(k)?`<p>${t('Durée observée','Elapsed time')} · <b>${measure(c)}</b></p>`:''}
 ${k==='refund'?`<p>${fields().amount} · ${num(c.amount)}<br>${fields().paid} · ${num(c.paid)}<br>${t('Écart','Difference')} · <b>${num(c.gap)}</b></p>`:''}
 ${k==='outlier'?c.values.map((v,j)=>`<p>${esc(runInfo.measures[j])} · <b>${num(v)}</b></p>`).join('')+`<p>${t('Score d’isolement','Isolation score')} · ${measure(c)} / 1</p><p class="hint">${t('Ce score ne mesure pas la probabilité d’erreur.','This score is not a probability of error.')}</p>`:''}
 <h3>${t('Lignes sources','Source records')} · ${num(ordered.length)}</h3><p class="hint">${t('Ordre chronologique en UTC si les dates sont disponibles. La numérotation commence à 1 après les en-têtes et ignore les lignes vides.','Chronological order in UTC where timestamps exist. Rows start at 1 after headers and skip blank rows.')}</p>${evidence}
 <div class="line">${start?bt('case:'+i+':'+(start-20),t('Précédentes','Previous'),'','text'):''}${ordered.length>start+20?bt('case:'+i+':'+(start+20),t('Suivantes','Next'),'','text'):''}</div>
 <h3>${t('Votre décision','Your review')}</h3><div class="actions">${bt('mark:keep',t('Retenir','Keep'),'check','primary')}${bt('mark:drop',t('Écarter','Dismiss'),'close','light')}${review.has(c.id)?bt('mark:reset',t('Annuler la revue','Reset review'),'','text'):''}</div></div>`,true)
}


function download(text,ext,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}))
 a.download='Trace-'+runInfo.k+'-'+now().slice(0,10)+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function selection(){
 const headers=['ID',t('Groupe','Group'),t('Contrôle','Check'),t('Seuil (h)','Threshold (h)'),t('État','Outcome'),t('Motif','Reason'),t('Durée (h)','Elapsed (h)'),fields().amount,fields().paid,t('Score IA','AI score'),t('Revue','Review'),t('Lignes sources','Source records')]
 const rows=filtered().map(({c,bucket,reason:r})=>[c.id,c.market,names()[runInfo.k],hasTime(runInfo.k)?runInfo.h:'',cats()[bucket],reason(r),c.elapsed==null||c.badTime?'':+c.elapsed.toFixed(3),c.amount,c.paid,runInfo.k==='outlier'&&!c.noMetric?+c.score.toFixed(4):'',mark(c.id),c.rows.map(x=>x.source+' #'+(x.line)).join(' | ')])
 return {headers,rows,name:t('Sélection','Selected cases')}
}
function csv(){
 const {headers,rows}=selection()
 if(!rows.length)return note(t('Aucun dossier à exporter.','No cases to export.'))
 const a=[csvLine([...headers,t('Exporté avec Trace','Exported with Trace')]),...rows.map(row=>csvLine([...row,url(lang)]))]
 download('\ufeff'+a.join('\r\n'),'csv','text/csv')
}
function exportAudit(save=false){
 const r=make(lang,'audit',names()[runInfo.k],t('Indicateurs globaux · tableau filtré','Overall metrics · filtered table'))
 const {counts,eligible,rate}=res
 r.kpis=[{label:t('Dossiers','Cases'),value:records.length},{label:cats().flag,value:counts.flag},{label:t('Taux d’alerte','Flag rate'),value:eligible?pct(rate):'—'},{label:cats().unknown,value:counts.unknown}]
 r.chartTitle=t('Répartition des dossiers','Case breakdown')
 r.bars=Object.entries(counts).map(([v,value])=>({label:cats()[v],value}))
 r.table=selection()
 r.sections=[{heading:t('Constat','Finding'),body:observation()},{heading:t('Méthode','Method'),body:ruleText()+' · '+date(runInfo.at)+' UTC'},
 {heading:t('Périmètre du tableau','Table scope'),body:[cats()[filter],group,search,num(r.table.rows.length)+' / '+num(records.length)].filter(Boolean).join(' · ')},
 {heading:t('Qualité des sources','Source quality'),body:t('Lignes sans identifiant','Rows without ID')+' · '+num(meta.missingId)+'\n'+t('Lignes sans correspondance','Unmatched rows')+' · '+num(meta.unmatched)}]
 r.sources=sources.map(f=>f.source+' · '+num(f.rows.length)+' '+t('lignes','rows'))
 if(counts.flag)r.actions.push(action(t('Vérifier les lignes sources des alertes','Review flagged source rows'),lang))
 if(counts.unknown||meta.missingId||meta.unmatched)r.actions.push(action(t('Contrôler les statuts ambigus et les identifiants manquants','Check ambiguous statuses and missing IDs'),lang))
 if(save)return projectUI.saveReport(r)
 studio.exportReport(r)
}
function report(){
 const kept=[...review.values()].filter(x=>x==='keep').length
 const entries=arr=>arr.map(([s,n])=>`<div class="line"><span>${esc(s)}</span><b>${num(n)}</b></div>`).join('')
 const body=`<article class="explain report">${brow(t('Trace · Rapport d’enquête','Trace · Investigation report'))}<h2>${names()[runInfo.k]}</h2><p>${date(runInfo.at)} UTC</p><p>${esc(ruleText())}</p>
 <h3>${t('Résultats globaux','Overall results')}</h3><p>${t('Dossiers distincts','Unique cases')} · ${num(records.length)} · ${num(meta.rowCount)} ${t('lignes sources','source rows')}</p>
 ${entries(Object.entries(res.counts).map(([v,n])=>[cats()[v],n]))}
 <p>${t('Taux d’alerte sur les dossiers évaluables','Flag rate among evaluated cases')} · ${res.eligible?pct(res.rate):'—'} (${res.counts.flag}/${res.eligible})</p><p>${esc(observation())}</p>
 <h3>${t('Motifs et volumes','Reasons and counts')}</h3>${entries([...res.reasons].map(([r,n])=>[reason(r),n]))}
 <h3>${t('Revue manuelle','Manual review')}</h3>${entries([[t('Retenus','Kept'),kept],[t('Écartés','Dismissed'),review.size-kept],[t('Non revus','Unreviewed'),records.length-review.size]])}
 <h3>${t('Prochaine étape','Next step')}</h3><p>${res.counts.unknown?t('Contrôlez les données indéterminées et les identifiants sans correspondance. ','Check inconclusive cases and unmatched IDs. '):''}${res.counts.flag?t('Vérifiez les lignes sources des alertes avant de transmettre les dossiers retenus à l’équipe compétente.','Verify flagged source rows before escalating confirmed cases to the responsible team.'):t('Vérifiez la couverture du contrôle sur un échantillon de dossiers sans alerte.','Verify coverage on a sample of unflagged cases.')}</p>
 <h3>${t('Sources','Sources')}</h3>${entries(sources.map(f=>[f.source,f.rows.length]))}
 <p class="hint">${t('Lignes sans ID','Rows without ID')} · ${num(meta.missingId)} · ${t('Lignes secondaires sans correspondance','Unmatched secondary rows')} · ${num(meta.unmatched)}. ${t('Les dossiers hors périmètre et indéterminés sont exclus du taux. Une alerte appelle une vérification humaine.','Excluded and inconclusive cases are omitted from the rate. Each flag calls for a human check.')}</p>${studio.brand()}</article>`
 $('#paper').innerHTML=body
 modal(t('Rapport','Report'),`<div class="actions">${bt('exportaudit',t('PDF, Excel et PowerPoint','PDF, Excel and PowerPoint'),'download','primary')}${bt('print',t('Imprimer','Print'),'','link')}${bt('html',t('Enregistrer en HTML','Save HTML'),'download','link')}</div>${body}`,true)
}
function selectFilter(v,g=''){
 offset=0;filter=v;group=g;search='';$('#bucket').value=v;$('#group').value=g;$('#lookup').value='';rows();$('#cases').scrollIntoView()
}
function act(a,x,y){
 if(a==='impact'||a==='impact-sample'||a==='impact-recent')return progressDesk.enter(a,x)
 if(a==='film'&&films.includes(x)){filmKey=x;return show('film',true,true)}
 if(a==='reels'||a==='learn')return show(a)
 if(a==='jump'){if(x==='home')return show('home');if(spaces().some(([k])=>k===x))return show(x)}
 if(a==='decision'||a==='practice')return show('decision')
 if(a==='menu')return show('toolbox')
 if(a==='collapse'){compact=!compact;save('compact',compact?'yes':'no');nav();$('#bar [data-act="collapse"]').focus({preventScroll:true});return}
 if(a==='drawer'){modal('Trace',`<div class="drawerLinks">${sideLinks(true)}</div>`);dia.classList.add('navDrawer');return}
 if(sim.dispatch(a,x)||docs.dispatch(a,x)||safe.dispatch(a,x)||linksUI.dispatch(a,x)||runs.dispatch(a,x)||projectUI.dispatch(a,x))return
 if(['simulation','documents','routines','connections','projects','review'].includes(a))return show(a)
 if(a==='home'&&page==='home'&&assistant.inChat()&&!dia.open)return assistant.dispatch('log-new')
 if(assistant.dispatch(a,x,y))return
 if(a==='template')return studio.templates()
 if(a==='dashboard'||a==='compare-files')return studio.dashboardUI(a==='compare-files')
 if(a==='exportaudit'||a==='saveaudit')return exportAudit(a==='saveaudit')
 if(a==='summary')return assistant.attach([],overview(active(),lang),question)
 if(a==='result-summary')return reviewSummary()
 if(['home','setup','results'].includes(a))return show(a)
 if(['method','privacy','about'].includes(a))return information(a,x)
 switch(a){
 case 'close':dia.close();break
 case 'checks':modal(t('Contrôles sur fichiers','File checks'),`<p>${t('Choisissez un contrôle, puis ajoutez un tableau Excel ou CSV. Les calculs restent sur cet appareil.','Choose a check, then add an Excel or CSV file. Calculations run on this device.')}</p><div class="checkList">${intents.map(m=>bt('about:'+m,names()[m],m,'choice')).join('')}</div><div class="end">${pasteBtn()}${bt('upload',t('Importer','Import'),'upload','primary')}</div>`,true);break
 case 'theme':if(dia.classList.contains('navDrawer')&&dia.open)dia.close();theme=theme==='light'?'dark':'light';save('theme',theme);nav();break
 case 'lang':lang=lang==='fr'?'en':'fr';save('lang',lang);if(param){let u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u)}show(page,false);break
 case 'use':k=x;h=suggested(k)||24;idea=null;dia.close();if(files.length)show('setup');else $('#files').click();break
 case 'upload':if(dia.open)dia.close();$('#files').click();break
 case 'paste':paste();break
 case 'cancelPaste13':$('#paste')?.remove();$('#prompt')?.focus();break
 case 'clear':modal(t('Fermer la session ?','End session?'),`<p>${t('Les éléments temporaires et fichiers ouverts seront retirés de cette page. Les échanges enregistrés resteront disponibles dans Historique.','This removes temporary content and files from this page. Saved conversations stay in History.')}</p><div class="end">${bt('close',t('Annuler','Cancel'),'','light')}${bt('erase',t('Fermer la session','End session'),'delete','primary')}</div>`);break
 case 'erase':clear();break
 case 'remove':files.splice(+x,1);if(files.length){if(!active().length)files[0].enabled=true;reset();show('setup',false)}else{reset();k=question=asof='';h=24;show('home')}break
 case 'first':files.unshift(...files.splice(+x,1));reset();show('setup',false);break
 case 'preview':preview(files[+x]);break
 case 'interpret':suggest();break
 case 'plus':rules.push({column:'0:0',op:'eq',value:''});conditions();break
 case 'minus':rules.splice(+x,1);conditions();break
 case 'sim':{
  const pos=$('.figures').getBoundingClientRect().top
  runInfo.h=+x;if(k===runInfo.k)h=+x;res=analyze(records,runInfo.k,+x)
  search=group='';offset=0;filter=res.counts.flag?'flag':'all';results()
  scrollBy(0,$('.figures').getBoundingClientRect().top-pos);note(cats().flag+' · '+num(res.counts.flag));break
 }
 case 'bucket':selectFilter(x);break
 case 'segment':{const s=res.segments[+x];selectFilter(s.flag?'flag':'all',group===s.label?'':s.label);break}
 case 'case':detail(+x,Number(y)||0);break
 case 'mark':if(x==='reset')review.delete(activeID);else review.set(activeID,x);dia.close();rows();note(t('Revue mise à jour','Review updated'));break
 case 'prev':case 'next':offset=Math.max(0,offset+(a==='next'?10:-10));rows();$('#cases').scrollIntoView();break
 case 'csv':csv();break
 case 'report':report();break
 case 'print':dia.close();window.print();break
 case 'html':download(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Trace · ${names()[runInfo.k]}</title><style>body{font:16px/1.6 Arial,sans-serif;background:#fbfcff;color:#11182b;max-width:760px;margin:6% auto;padding:0 6%;overflow-wrap:anywhere}.eyebrow,b{color:#1c45e6}h2{font-size:2em}h3{margin:2em 0 .4em}.line{display:flex;justify-content:space-between;border-bottom:1px solid #dfe5ec;padding:7px}.hint{color:#465268;font-size:14px}</style>${$('#paper').innerHTML}</html>`,'html','text/html');break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;e.preventDefault();act(...b.dataset.act.split(':'))})
document.addEventListener('input',e=>{const f=e.target;if(f.dataset.value!=null)rules[+f.dataset.value].value=f.value})
document.addEventListener('change',e=>{
 const f=e.target
 if(f.dataset.col){
  const [i,key]=f.dataset.col.split(':'),s=active()[+i]
  if(f.value==='')delete s.map[key];else s.map[key]=+f.value
  f.nextElementSibling.textContent=(s.rows[0]?.[s.map[key]]||'').slice(0,55)
 }
 if(f.dataset.cond){const [i,key]=f.dataset.cond.split(':');rules[i][key]=f.value;if(key==='op')conditions()}
 if(f.dataset.metric!=null)metrics=$$('[data-metric]:checked').map(el=>+el.dataset.metric)
 if(f.dataset.enable!=null){files[+f.dataset.enable].enabled=f.checked;reset();show('setup',false)}
})
$('#files').onchange=e=>{const arr=Array.from(e.target.files);e.target.value='';if(arr.length)importFiles(arr)}
document.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files')){e.preventDefault();$('#drop')?.classList.add('over')}})
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('#drop')?.classList.remove('over')})
document.addEventListener('drop',e=>{if(e.defaultPrevented)return;const arr=Array.from(e.dataTransfer.files||[]);if(arr.length){e.preventDefault();$('#drop')?.classList.remove('over');if(!dia.open&&!e.target.closest('#coach13'))importFiles(arr)}})
document.addEventListener('paste',e=>{
 if(dia.open||e.target.closest('#coach13')||page==='impact')return
 const pics=Array.from(e.clipboardData?.files||[]).filter(f=>f.type.startsWith('image/'))
 if(pics.length){e.preventDefault();importFiles(pics);return}
 if(page==='home'&&!e.target.closest('input,textarea,[contenteditable]')){
  const v=e.clipboardData?.getData('text/plain')
  if(v&&/[\n\r]/.test(v)&&/[;,\t]/.test(v)){e.preventDefault();pasteText(v)}
 }
})
import {mountCoach} from './coach.mjs'
let coach
await startBackupLogin()
await Promise.race([reminders.refresh().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,750))])
const firstPage=new URLSearchParams(location.search).get('view')
const launchGuide=new URLSearchParams(location.search).get('guide')
show(spaces().some(([k])=>k===firstPage)||['toolbox','decision','learn','reels'].includes(firstPage)?firstPage:'home')
if(firstPage==='impact'&&new URLSearchParams(location.search).get('example')==='1')progressDesk.enter('impact-sample')
projectUI.handleHash()
if(new URLSearchParams(location.search).get('account')==='1'&&!dia.open)show('vault')
if(launchGuide&&!dia.open&&!location.hash&&!new URLSearchParams(location.search).has('oauth')){
 if(launchGuide==='all')show('reels')
 else if(launchGuide==='help')show('learn')
 else if(launchGuide==='practice')show('decision')
 else if(films.includes(launchGuide)){filmKey=launchGuide;show('film')}
 if(dia.open||['reels','learn','film'].includes(page)){
  const u=new URL(location.href);u.searchParams.delete('guide')
  history.replaceState(null,'',u)
 }
}
coach=mountCoach({t,lang:()=>lang,esc,ic,open:action=>act(...action.split(':'))})
let checkingUpdates=false
async function checkUpdates(){
 if(document.hidden||checkingUpdates)return
 checkingUpdates=true
 try{
  const result=await ctx.sync.scan()
  if(result.saved||result.failed){
   if(page==='home')projectUI.recent($('#recentProjects'),true)
   if(page==='routines')runs.updated()
   if(!dia.open)note(result.failed?t('Une source nécessite votre attention dans Connexions.','A source needs your attention under Connections.'):t('Nouveau relevé enregistré.','New snapshot saved.'))
  }
 }finally{checkingUpdates=false}
}
function checkVisible(){
 if(document.hidden)return
 if(page==='home')runs.scan()
 checkUpdates().catch(()=>{})
}
reminders.reconcile().catch(()=>{})
checkVisible()
window.addEventListener('focus',checkVisible)
document.addEventListener('visibilitychange',checkVisible)
setInterval(checkVisible,300000)
navigator.serviceWorker?.addEventListener('message',e=>{
 if(e.data?.type!=='trace-sync-updated')return
 if(page==='routines'&&!dia.open)runs.updated()
 if(page==='connections'&&!dia.open)linksUI.refreshSaved()
 checkVisible()
})
