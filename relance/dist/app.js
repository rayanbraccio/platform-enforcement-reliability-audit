'use strict';
const $ = s => document.querySelector(s);
const {day,add,diff,pretty,next,group,ordered,change,message,calendar}=Follow;
const key = 'relance.v1';
const repository = 'https://github.com/rayanbraccio/platform-enforcement-reliability-audit/tree/case-study-03/relance';
let memoryOnly=false;
function read(k) {try{return localStorage.getItem(k)}catch{memoryOnly=true;return null}}
function save(k,v) {try{localStorage.setItem(k,v)}catch{memoryOnly=true}}
let iso=day(), lang=read('relance.lang')||(/^fr/i.test(navigator.language)?'fr':'en');
let theme=read('relance.theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
let mine = [];
try {mine=JSON.parse(read(key)||'[]');if(!Array.isArray(mine)) throw Error()} catch {mine=[];memoryOnly=true}
let demo, page=location.hash==='#study'?'study':(mine.length||read('relance.home')==='mine'?'mine':'demo');
let selected='', tab='due', msgLang=lang, drafts=new Map(), timer;
const tr=(a,b)=>lang==='fr'?a:b;
const safe=v=>String(v??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const labelDate=(d,full=false)=>pretty(d,lang,full?undefined:{day:'numeric', month:'short', ...(d.slice(0,4)!==iso.slice(0,4)?{year:'numeric'}:{})});
function samples() {
  const d=n=>add(iso,n);
  const make=(id,name,title,kind,offset,mode='promise',amount='',ref='')=>change({id,name,title,kind,amount,ref,mode,date:d(offset)},'create',d(-12));
  return [
    change(make('example1','Maison Atlas',tr('Retour de commande','Returned order'),'refund',-6,'promise','89 €','SAV-4821'),'update',d(-5),{date:d(-3)}),
    make('example2','Studio Forma',tr('Candidature · Operations Analyst','Operations Analyst application'),'job',-1),
    make('example3','Vélo Club',tr('Devis de réparation','Repair estimate'),'service',0,'reminder','','VC-185'),
    make('example4','Nova Fibre',tr('Rendez-vous technicien','Technician appointment'),'service',0),
    make('example5','Éditions Lune',tr('Confirmation de livraison','Delivery confirmation'),'service',3),
    change(make('example6','Hôtel Alba',tr('Annulation du séjour','Stay cancellation'),'refund',-4,'promise','135 €'),'close',d(-4))
  ];
}
demo=samples();
function items(){return page==='demo'?demo:mine}
function get(){return items().find(i=>i.id===selected)}
function startTab(){tab=['due','wait','closed'].find(g=>items().some(x=>group(x,iso)===g))||'due'; selected=''}
startTab();
const paths={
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
function ic(name){return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'}
function button(act,txt,icon='',cls='',attrs=''){
  return '<button type="button" class="'+cls+'" data-act="'+act+'" '+attrs+'>'+(icon?ic(icon):'')+txt+'</button>';
}
function square(act,icon,title){return button(act,'',icon,'square','aria-label="'+title+'" title="'+title+'"')}
function notify(text){
  const n=$('#toast');n.textContent=text;n.classList.add('on');
  clearTimeout(timer);timer=setTimeout(()=>n.classList.remove('on'),3300);
}
function dial(){
  const ticks=Array.from({length:120},(_,i)=>'<path d="M0 -187v'+(i%5?7:14)+'" opacity="'+(i%5?.4:.95)+'" transform="rotate('+3*i+')"/>').join('');
  return '<svg class="dial" aria-hidden="true" viewBox="0 0 470 240"><defs><linearGradient id="blue" x2="1" y2=".7"><stop stop-color="#335bff"/><stop offset="1" stop-color="#1436c9"/></linearGradient><pattern id="dot" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="2" fill="#fff" opacity=".23"/></pattern></defs><g transform="translate(243 227)"><g stroke="currentColor" fill="none" stroke-width="1.1">'+ticks+'<circle r="188" opacity=".26"/></g><g class="orbit"><circle cy="-188" r="5.5" fill="currentColor"/></g><circle r="164" fill="url(#blue)"/><circle r="164" fill="url(#dot)"/><g stroke="white" fill="none" stroke-linecap="round"><path d="M0 0L-75 -65" stroke-width="9"/><path d="M0 0 100-89" stroke-width="6"/><path class="second" d="M0 24V-145" stroke="#99ffe3" stroke-width="2.5"/></g><circle r="9" fill="#fff"/><circle r="4" fill="#1c45e6"/></g></svg>';
}
function nav(){
  return [['mine',tr('Mes suivis','My tracker')],['demo',tr('Démo','Demo')],['study',tr('Étude de cas','Case study')]].map(([p,label])=>button('page:'+p,label,'','navitem',page===p?'aria-current="page"':'')).join('');
}
function render(){
  document.documentElement.dataset.theme=theme;
  document.documentElement.lang=lang;
  document.title=page==='study'?tr('Étude de cas','Case study')+' · Relance':tr('Mes relances','My follow-ups')+' · Relance';
  $('#bar').innerHTML='<a class="brand" href="#" data-act="home">Relance<span>.</span></a><nav>'+nav()+'</nav><div class="tools">'+button('lang',lang.toUpperCase(),'globe','language','aria-label="'+tr('Switch to English','Passer en français')+'"')+square('theme',theme==='dark'?'sun':'moon',tr('Changer de thème','Switch theme'))+button('new',tr('Nouveau suivi','New follow-up'),'add','solid desktop')+square('menu','menu',tr('Menu','Menu'))+'</div>';
  $('#foot').innerHTML='<a href="https://rayanbraccio.com/" target="_blank" rel="noopener">© Rayan Braccio<span>.</span></a>'+button('help',tr('Fonctionnement et données','How it works & data'),'info','link');
  if(page==='study') return study();
  const date=pretty(iso,lang,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('#main').innerHTML='<section class="hero"><div class="wrap"><div class="eyebrow">'+date+'</div><h1>'+tr('Mes <em>relances.</em>','My <em>follow-ups.</em>')+'</h1><p>'+tr('Voyez qui relancer aujourd’hui et préparez vos messages.','See which replies are overdue and draft a follow-up.')+'</p><div class="art"><div class="dots"></div>'+dial()+'</div></div></section>'+
  '<div class="wrap layout"><section class="column">'+
  '<div class="context"><div class="eyebrow">'+(page==='demo'?tr('Exemples fictifs','Sample cases'):tr('Mes dossiers','My cases'))+'</div>'+(page==='demo'?button('reset',tr('Réinitialiser','Reset'),'reset','link'):button('help',tr('Sur cet appareil','On this device'),'lock','link'))+'</div>'+
  button('new',tr('Nouveau suivi','New follow-up'),'add','solid mobile')+
  '<div class="filters" id="filters"></div><div id="rows"></div></section><section id="detail" tabindex="-1"></section></div>';
  updateList();
}
function relative(d) {
  const n=diff(iso,d);
  if(!n) return tr('Aujourd’hui','Today');
  if(n===1) return tr('Demain','Tomorrow');
  if(n===-1) return tr('Hier','Yesterday');
  if(n<0 && n>=-14) return tr('Il y a '+(-n)+' j',(-n)+' days ago');
  return labelDate(d);
}
function kindName(k){return ({refund:tr('Remboursement','Refund'),job:tr('Candidature','Application'),service:tr('Service client','Customer service'),other:tr('Autre','Other')})[k]}
function updateList(){
  const all=items(), list=ordered(all,tab,iso);
  if(!list.some(x=>x.id===selected)) selected=list[0]?.id||'';
  $('#filters').innerHTML=[['due',tr('À relancer','Due')],['wait',tr('En attente','Waiting')],['closed',tr('Clos','Closed')]].map(([k,txt])=>
    button('tab:'+k,txt+' <span>'+ordered(all,k,iso).length+'</span>','','filter','aria-pressed="'+(k===tab)+'"')).join('');
  $('#rows').innerHTML=list.map(i=>button('row:'+i.id,
    '<span class="tile">'+ic(i.kind)+'</span><span class="ident"><b>'+safe(i.name)+'</b><small>'+safe(i.kind==='refund'?kindName(i.kind):i.title)+(i.amount?' · '+safe(i.amount):'')+'</small></span><span class="when">'+relative(i.closed||next(i))+'</span>',
    '','row','aria-pressed="'+(selected===i.id)+'"')).join('')||'<div class="empty">'+
      (!all.length?tr('Commencez par une candidature, un remboursement ou une demande au service client.','Start with an application, a refund or a support request.'):({due:tr('Vous êtes à jour.','You’re all caught up.'),wait:tr('Aucune réponse à venir.','No upcoming replies.'),closed:tr('Aucun dossier clos.','No closed cases.')})[tab])+'</div>';
  if(memoryOnly&&page==='mine') $('#rows').insertAdjacentHTML('beforeend','<p role="alert" class="danger">'+tr('Stockage indisponible. Les changements ne seront pas conservés.','Storage unavailable. Changes will be lost on reload.')+'</p>');
  details();
}
function emptyPane(){
  const more=items().length;
  return '<div class="blank">'+ic(more?'check':'calendar')+'<h2>'+(more?tr('Rien ici pour le moment.','Nothing here yet.'):tr('Qui doit vous répondre ?','Who owes you a reply?'))+'</h2><p>'+
  (more?tr('Consultez les autres onglets pour retrouver vos dossiers.','Check your other tabs for more cases.'):tr('Collez un message reçu ou notez simplement la personne à relancer et la date.','Paste a reply or enter a contact and a date.'))+'</p>'+button('new',tr('Nouveau suivi','New follow-up'),'add','primary desktop')+'</div>';
}
function eventLabel(e) {
  const text=({create:tr('Suivi créé','Added'),edit:tr('Dossier modifié','Edited'),update:tr('Date mise à jour','Date updated'),sent:tr('Relance effectuée','Followed up'),close:tr('Dossier clos','Closed'),reopen:tr('Dossier rouvert','Reopened')})[e.action];
  if(e.action==='close') return text;
  return text+' · '+(e.mode==='promise'?tr('réponse prévue le ','reply due '):tr('rappel le ','reminder on '))+labelDate(e.date);
}
function languageButtons(){
  return '<div class="langs">'+['fr','en'].map(l=>button('msg:'+l,l.toUpperCase(),'','','aria-pressed="'+(msgLang===l)+'"')).join('')+'</div>';
}
function draftKey(){return selected+'-'+msgLang}
function details(){
  const i=get(), panel=$('#detail');
  if(!i){panel.innerHTML=emptyPane();return}
  const due=tab==='due', closed=tab==='closed';
  const dateInfo=closed?tr('Dossier clos le ','Closed on ')+labelDate(i.closed,true):
    (i.mode==='promise'?tr('Réponse prévue le ','Reply expected by '):tr('Rappel fixé au ','Reminder set for '))+labelDate(i.date,true);
  const entries=i.events.slice().reverse().map(e=>'<li><time>'+labelDate(e.at)+'</time><span>'+eventLabel(e)+'</span></li>').join('');
  panel.innerHTML='<article><div class="rowHead"><div class="eyebrow">'+kindName(i.kind)+'</div><div class="utilities">'+
    square('edit','edit',tr('Modifier le suivi','Edit follow-up'))+square('delete','delete',tr('Supprimer le suivi','Delete follow-up'))+'</div></div>'+
    '<h2>'+safe(i.name)+'</h2><p class="meta">'+[safe(i.title),safe(i.amount),i.ref?tr('Réf. ','Ref. ')+safe(i.ref):''].filter(Boolean).join(' · ')+'</p>'+
    '<div class="dateInfo">'+ic(closed?'check':'clock')+dateInfo+'</div>'+
    (due?'<div class="draft"><div class="draftbar"><label for="draft">'+tr('Message de relance','Follow-up message')+'</label>'+languageButtons()+'</div><textarea id="draft" spellcheck="true" lang="'+msgLang+'"></textarea><div class="draftbar">'+button('copy',tr('Copier le message','Copy message'),'copy','primary')+button('sent',tr('J’ai relancé','I followed up'),'check','link bold')+'</div></div>':
    closed?'':'<p class="notice">'+tr('Vous pourrez relancer le ','Follow up on ')+labelDate(next(i),true)+'.</p>')+
    '<div class="actions">'+(closed?button('reopen',tr('Rouvrir','Reopen'),'reset','light'):button('update',tr('Nouvelle date','Change date'),'calendar','light')+button('close',tr('Clôturer','Close case'),'check','light')+square('calendar','calendar',tr('Ajouter à l’agenda (.ics)','Add to calendar (.ics)')).replace('class="square"','class="square agenda"'))+'</div>'+
    '<details class="history" open><summary>'+tr('Historique','History')+'</summary><ol>'+entries+'</ol></details></article>';
  if(due) {
    const field=$('#draft');
    field.value=drafts.get(draftKey())??message(i,msgLang);
    field.oninput=()=>{drafts.set(draftKey(),field.value);fit()};
    fit();
  }
}
function fit(){const field=$('#draft');if(field){field.style.height='auto';field.style.height=(field.scrollHeight+3)+'px'}}
function showDetail(){
  if(matchMedia('(max-width: 820px)').matches) $('#detail').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
const dialog=$('#dialog');
function modal(title,body,submit){
  if(dialog.open) dialog.close();
  dialog.innerHTML='<div class="modalHead"><h2 id="modalTitle">'+title+'</h2>'+square('cancel','close',tr('Fermer','Close'))+'</div>'+body;
  dialog.showModal();
  const form=$('#form');
  if(form) form.onsubmit=e=>{e.preventDefault();submit(form)};
}
const submitBtn=txt=>'<button type="submit" class="primary">'+txt+'</button>';
function datePicker(mode,date,after=false){
  return (after?'':'<fieldset class="modes"><legend>'+tr('Comment utiliser la date ?','How should the date be used?')+'</legend>'+
  [['promise',tr('Date promise','Promised date')],['reminder',tr('Mon rappel','My reminder')]].map(([v,label])=>'<label><input type="radio" name="mode" value="'+v+'" '+(v===mode?'checked':'')+'>'+label+'</label>').join('')+'</fieldset>')+
  '<label class="dateField"><span id="dateText"></span><input type="date" name="date" required min="'+(after?add(iso,1):'1900-01-01')+'" max="9999-12-30" value="'+date+'"></label><p class="hint" id="hint"></p>';
}
function dateHint(){
  const f=$('#form').elements;
  const promised=f.mode?.value==='promise';
  $('#dateText').textContent=promised?tr('Date limite annoncée','Promised deadline'):tr('Date de relance','Follow-up date');
  const d=f.date.value;
  $('#hint').textContent=(d && f.date.validity.valid)?
    tr('À relancer dès le ','Follow up from ')+labelDate(promised?add(d,1):d,true)+'.':
    (promised?tr('On laisse la journée entière pour répondre.','Allow the full day for a reply.'):tr('Le dossier apparaîtra le jour choisi.','The case will appear on the day you choose.'));
}
function formEntry(edit){
  const i=edit?get():{name:'',title:'',kind:'other',ref:'',amount:'',date:'',mode:'promise'};
  const input=(key,label,placeholder,required=false,max=90)=>'<label>'+label+'<input autocomplete="off" type="text" name="'+key+'" value="'+safe(i[key])+'" placeholder="'+placeholder+'" maxlength="'+max+'" '+(required?'required pattern=".*\\S.*"':'')+'></label>';
  const fromMail='<details class="paste"><summary>'+tr('Préremplir à partir d’un message','Fill from a message')+'</summary>'+
    '<textarea name="original" aria-label="'+tr('Message reçu','Received message')+'" rows="3" maxlength="8000" placeholder="'+tr('Collez uniquement le passage utile…','Paste just the relevant part…')+'"></textarea>'+
    '<div class="inline"><label>'+tr('Reçu le','Received on')+'<input type="date" name="received" min="1900-01-01" max="'+iso+'" value="'+iso+'"></label>'+button('extract',tr('Préremplir','Fill in'),'','light')+'</div>'+
    '<p class="hint">'+tr('Le texte reste dans cet onglet et disparaît à la fermeture du formulaire.','Text stays in this tab and is discarded when the form closes.')+'</p></details><div role="status" id="extracted"></div>';
  const fields='<div class="pair">'+input('name',tr('Qui relancer ?','Who should you contact?'),tr('Entreprise ou personne','Company or person'),true,62)+
    '<label>'+tr('Catégorie','Category')+'<select name="kind">'+['other','job','refund','service'].map(k=>'<option value="'+k+'" '+(k===i.kind?'selected':'')+'>'+kindName(k)+'</option>').join('')+'</select></label></div>'+
    input('title',tr('Objet','Subject'),tr('Ex. Retour de commande','E.g. Returned order'),true,100)+
    '<div class="pair">'+input('ref',tr('Référence','Reference'),tr('Facultatif','Optional'),false,48)+input('amount',tr('Montant','Amount'),tr('Facultatif','Optional'),false,30)+'</div>';
  modal(edit?tr('Modifier le suivi','Edit follow-up'):tr('Nouveau suivi','New follow-up'),
    '<form id="form" autocomplete="off">'+(!edit?fromMail:'')+fields+datePicker(i.mode,i.date)+
    '<div class="formBottom"><small>'+((page==='demo'&&edit)?tr('Exemple temporaire','Temporary example'):tr('Dans « Mes suivis » sur ce navigateur.','In “My tracker” on this browser.'))+'</small>'+submitBtn(edit?tr('Enregistrer','Save'):tr('Créer le suivi','Save follow-up'))+'</div></form>',form=>{
      const patch={};
      for(const field of ['name','title','ref','kind','amount','mode','date']) patch[field]=form.elements[field].value.trim();
      dialog.close();
      if(!edit) {page='mine';save('relance.home','mine');history.replaceState(null,'',location.pathname)}
      const id=edit?i.id:(globalThis.crypto?.randomUUID?.()||'case-'+Date.now());
      record(change(edit?i:{id},edit?'edit':'create',iso,patch));
    });
  const f=$('#form');
  f.onchange=dateHint;
  f.elements.kind.onchange=()=>{
    if(!f.elements.title.value.trim()||['refund','job','service'].some(k=>kindName(k)===f.elements.title.value)) f.elements.title.value=f.elements.kind.value==='other'?'':kindName(f.elements.kind.value);
  };
  dateHint();
}
function extract(){
  const f=$('#form').elements,source=f.original.value.trim();
  if(!source){f.original.focus();return}
  if(!f.received.value||!f.received.reportValidity()){f.received.focus();return}
  const parsed=parseFollowup(source,f.received.value);
  for(const field of ['ref','amount','date']) f[field].value=parsed[field];
  f.kind.value=parsed.kind;
  if(!f.title.value.trim()||['refund','job','service'].some(k=>kindName(k)===f.title.value)) f.title.value=parsed.kind==='other'?'':kindName(parsed.kind);
  f.mode.value='promise';
  $('.paste').open=false;
  $('#extracted').textContent=parsed.date?tr('Vérifiez les champs proposés, en particulier la date.','Check the suggested fields, especially the date.'):
    (parsed.ambiguous?tr('Délai ambigu. Choisissez la date vous-même.','Unclear deadline. Choose the date manually.'):tr('Aucune date reconnue. Complétez les champs.','No date found. Complete the fields.'));
  dateHint();f.name.focus();
}
function record(item){
  let list=items();
  const index=list.findIndex(i=>i.id===item.id);
  if(index<0) list.unshift(item); else list[index]=item;
  drafts.delete(item.id+'-fr');drafts.delete(item.id+'-en');
  selected=item.id;tab=group(item,iso);
  if(page==='mine'&&!memoryOnly) save(key,JSON.stringify(mine));
  render();
  notify(page==='demo'?tr('Exemple mis à jour','Sample updated'):memoryOnly?tr('Stockage indisponible','Storage unavailable'):tr('Suivi enregistré','Follow-up saved'));
  showDetail();
}
function updateDate(sent){
  const i=get();
  modal(sent?tr('Relance effectuée','Follow-up sent'):tr('Nouvelle date','Change date'),
    '<form id="form">'+(sent?'<p>'+tr('Si vous avez envoyé votre message, choisissez quand vérifier la réponse.','If you sent your message, pick a date to check for a reply.')+'</p>':'')+
    datePicker(sent?'reminder':i.mode,sent?add(iso,7):i.date,sent)+
    '<div class="formBottom">'+button('cancel',tr('Annuler','Cancel'),'','link')+submitBtn(tr('Confirmer','Confirm'))+'</div></form>',
    f=>{const patch={date:f.elements.date.value,mode:sent?'reminder':f.elements.mode.value};dialog.close();record(change(i,sent?'sent':'update',iso,patch))});
  $('#form').onchange=dateHint;dateHint();
}
function remove(){
  const i=get();
  modal(tr('Supprimer ce suivi ?','Delete this case?'),'<form id="form"><p>'+safe(i.name)+' · '+safe(i.title)+'</p><p>'+tr('Son historique sera également supprimé.','Its history will be deleted too.')+'</p><div class="formBottom">'+button('cancel',tr('Annuler','Cancel'),'','link')+submitBtn(tr('Supprimer','Delete'))+'</div></form>',()=>{
    dialog.close();items().splice(items().indexOf(i),1);
    if(page==='mine'&&!memoryOnly) save(key,JSON.stringify(mine));
    drafts.delete(i.id+'-fr');drafts.delete(i.id+'-en');
    startTab();render();notify(tr('Suivi supprimé','Case deleted'));
    scrollTo(0,0);
  });
}
function help(){
  modal(tr('Comment ça marche ?','How does it work?'),'<div class="explain"><h3>'+tr('Une réponse attendue','An expected reply')+'</h3><p>'+
  tr('Créez un suivi avec un nom, un objet et une date. Vous pouvez coller un extrait pour suggérer la date, le montant et la référence. Vérifiez ces suggestions avant de valider.','Add a name, a subject and a date. Paste a short excerpt to suggest a date, an amount and a reference. Check these suggestions before saving.')+
  '</p><h3>'+tr('Le bon moment','When to follow up')+'</h3><p>'+tr('Une promesse pour vendredi laisse tout le vendredi pour répondre. La relance apparaît samedi. Un rappel personnel apparaît dès le jour choisi. Les week-ends sont inclus.','A promise for Friday leaves the whole of Friday for a reply. The follow-up appears on Saturday. A personal reminder appears on the chosen day. Weekends count.')+
  '</p><p>'+tr('Copiez le brouillon, envoyez-le vous-même, puis cliquez sur « J’ai relancé ». Le brouillon modifié est temporaire. L’icône d’agenda crée un événement ponctuel à importer. Aucun envoi ni aucune notification automatique.','Copy the draft, send it yourself and select “I followed up”. Draft edits are temporary. The calendar button makes a one-off event to import. No automatic messages or notifications.')+
  '</p><h3>'+tr('Vos données','Your data')+'</h3><p>'+tr('Les champs confirmés et l’historique restent dans ce navigateur, sans synchronisation. Les personnes qui utilisent le même profil peuvent les voir. Évitez les données sensibles. Effacer les données du site supprime les suivis. La démo se réinitialise au rechargement.','Saved fields and history stay in this browser without syncing. Anyone using this profile can see them. Avoid sensitive data. Clearing site data removes saved cases. The demo resets on reload.')+'</p></div>');
}
async function copyText(){
  const draft=$('#draft');
  try{await navigator.clipboard.writeText(draft.value);notify(tr('Message copié','Message copied'))}
  catch{draft.focus();draft.select();notify(tr('Texte sélectionné. Utilisez la commande Copier.','Text selected. Use Copy.'))}
}
function exportDate(){
  const i=get(),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([calendar(i,iso,new Date(),lang)],{type:'text/calendar;charset=utf-8'}));
  a.download='Relance-'+next(i)+'.ics';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  notify(tr('Événement à importer dans votre agenda','Import the event into your calendar'));
}
function navigate(p){
  page=p;if(p!=='study')save('relance.home',p);
  history.replaceState(null,'',location.pathname+(p==='study'?'#study':''));
  startTab();render();scrollTo(0,0);
}
function action(a,arg){
  if(a==='cancel'){dialog.close();return}
  if(a==='page'||a==='home'){
    if(dialog.open)dialog.close();
    navigate(arg||(mine.length?'mine':'demo'));return;
  }
  switch(a){
    case 'menu':modal('Menu','<div class="menu">'+nav()+button('help',tr('Aide','Help'),'info','link')+'</div>');break;
    case 'lang':{
      const names=new Map(samples().map(x=>[x.id,x.title]));
      lang=lang==='fr'?'en':'fr';msgLang=lang;save('relance.lang',lang);
      for(const x of samples()){const i=demo.find(v=>v.id===x.id);if(i&&i.title===names.get(i.id))i.title=x.title}
      render();break;
    }
    case 'theme':
      theme=theme==='dark'?'light':'dark';save('relance.theme',theme);
      document.documentElement.dataset.theme=theme;
      document.querySelector('[data-act=theme]').innerHTML=ic(theme==='dark'?'sun':'moon');
      break;
    case 'new':formEntry(false);break;
    case 'edit':formEntry(true);break;
    case 'extract':extract();break;
    case 'help':help();break;
    case 'tab':tab=arg;selected='';updateList();break;
    case 'row':selected=arg;updateList();showDetail();break;
    case 'msg':msgLang=arg;details();break;
    case 'copy':copyText();break;
    case 'sent':case 'update':updateDate(a==='sent');break;
    case 'close':case 'reopen':record(change(get(),a,iso));break;
    case 'delete':remove();break;
    case 'calendar':exportDate();break;
    case 'reset':demo=samples();for(const k of drafts.keys())if(k.startsWith('example'))drafts.delete(k);startTab();render();notify(tr('Démo réinitialisée','Demo reset'));break;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  e.preventDefault();action(...b.dataset.act.split(':'));
});
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.innerHTML=''});
window.addEventListener('resize',fit);
document.fonts.ready.then(fit);
function refresh(){
  if(iso!==day()&&!dialog.open){iso=day();if(page!=='study'){startTab();render()}}
}
window.addEventListener('hashchange',()=>{
  if(location.hash==='#study'&&page!=='study')navigate('study');
});
window.addEventListener('focus',refresh);
setInterval(refresh,30000);
window.addEventListener('storage',e=>{
  if(e.key===key||!e.key){
    try{mine=JSON.parse(e.newValue||'[]')}catch{return}
    if(page==='mine'){if(dialog.open)dialog.close();startTab();render();notify(tr('Dossiers actualisés depuis un autre onglet','Cases updated from another tab'))}
  }
});
function study(){
  const columns=[tr('Règle','Rule'),tr('Trop tôt','Early'),tr('Oublis','Missed'),tr('Décisions justes','Correct')];
  const rows=[[tr('Toujours le jour même','Always on the day'),2,0,'10/12'],[tr('Toujours le lendemain','Always the next day'),0,2,'10/12'],[tr('Sans tenir compte des reports','Ignore rescheduling'),2,0,'10/12'],['Relance',0,0,'12/12']];
  $('#main').innerHTML='<div class="wrap study"><div class="eyebrow">'+tr('Étude de cas 03 · Rayan Braccio','Case study 03 · Rayan Braccio')+'</div><h1>'+tr('Quand <em>relancer ?</em>','When to <em>follow up?</em>')+'</h1><p class="lead">'+
  tr('Un recruteur promet une réponse vendredi. Vous avez aussi prévu de rappeler un réparateur vendredi. Le matin venu, lequel des deux faut-il contacter ?','A recruiter promises a reply by Friday. You also plan to call a repair shop on Friday. When Friday morning comes, whom should you contact?')+'</p>'+
  button('page:demo',tr('Essayer la démo','Try the demo'),'','primary')+
  '<h2>'+tr('Deux dates identiques, deux décisions','Same date, different decisions')+'</h2><p>'+
  tr('Chez TikTok for Business, je suivais les dossiers en attente et je signalais les risques de retard aux équipes. J’ai repris cette question pour les démarches du quotidien. Quelles demandes peuvent encore attendre et lesquelles méritent une action aujourd’hui ?','At TikTok for Business, I tracked pending cases and flagged potential delays to the team. I applied the same question to personal requests. Which ones can wait and which need attention today?')+'</p><p>'+
  tr('Le réparateur figure sur la liste du vendredi. Le recruteur a encore toute la journée pour répondre. Si une nouvelle échéance est proposée, elle prend le relais et l’ancienne reste visible dans l’historique. Une fois le dossier clos, les rappels cessent.','The repair shop belongs on Friday’s list. The recruiter still has all day to reply. A revised deadline takes priority while the original stays in the history. Closing a case stops reminders.')+'</p>'+
  '<h2>'+tr('Un test sur douze dossiers fictifs','A test with twelve fictional cases')+'</h2><p>'+
  tr('Au 18 mars 2027, date fictive du test, six dossiers doivent être relancés, quatre peuvent attendre et deux sont clos. J’ai comparé quatre règles à un corrigé défini pour ces situations. Toutes excluent les dossiers clos.','On 18 March 2027, the simulated test date, six cases need action, four can wait and two are closed. I compared four rules against the expected decisions for those scenarios. All four exclude closed cases.')+'</p>'+
  '<table><thead><tr>'+columns.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+
  '<p>'+tr('Le 12 sur 12 vérifie que le code applique les règles prévues à des données saisies manuellement. Il ne mesure ni la fiabilité du préremplissage ni le temps gagné par les utilisateurs.','The 12 out of 12 checks that the code follows the intended rules on manually entered cases. It does not measure text extraction accuracy or time saved by users.')+'</p>'+
  '<h2>'+tr('Comment vérifier l’utilité ?','How can we test usefulness?')+'</h2><p>'+
  tr('Le prochain test consiste à donner deux séries de six messages à chaque personne. Elle utilise sa méthode habituelle pour une série et Relance pour l’autre. On alterne l’ordre et on mesure les oublis, les relances prématurées et le temps total, saisie comprise.','The next test gives each participant two sets of six messages. They use their usual method for one set and Relance for the other. We alternate the order and measure missed follow-ups, premature contacts and total time including data entry.')+'</p>'+
  '<p class="note">'+tr('Projet indépendant de Rayan Braccio. Tous les exemples sont fictifs. Aucune donnée interne de TikTok n’est utilisée.','An independent project by Rayan Braccio. All examples are fictional. No internal TikTok data was used.')+'</p><div id="sources"><a class="source" href="'+repository+'" rel="noopener" target="_blank">'+tr('Consulter le code et les tests sur GitHub','View code and tests on GitHub')+'</a></div></div>';
}
render();
