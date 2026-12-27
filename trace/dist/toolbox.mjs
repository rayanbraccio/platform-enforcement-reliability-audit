import {toolArt} from './vivid.mjs'
// The catalogue never indexes uploaded data or the user's saved work.
export function catalogue(t){
 return [
  [t('Analyser','Analyse'),[
   ['impact','impact',t('Mesurer les progrès','Track progress'),t('Évolution réelle à répartition constante','Compare rates at a fixed mix')],
   ['upload','upload',t('Importer un fichier','Import a file'),t('Excel, CSV, TSV, PDF ou image','Excel, CSV, TSV, PDF or image')],
   ['paste','copy',t('Coller un tableau','Paste a table'),t('Depuis un tableur, avec les en-têtes','Include the column headers')],
   ['checks','search',t('Contrôler un fichier','Check a file'),t('Délais, remboursements, recours, doublons','Delays, refunds, appeals and duplicates')],
   ['compare-files','list',t('Comparer deux suivis','Compare snapshots'),t('Dossiers résolus, absents ou rouverts','Resolved, missing or reopened cases')],
   ['dashboard','chart',t('Tableau de bord','Dashboard'),t('Compter, additionner et calculer une moyenne','Count, sum or calculate an average')],
   ['decision','shield',t('Explorer un cas pratique','Explore a case study'),t('Vérifier un taux de résolution','Check a resolution rate')]
  ]],
  [t('Simuler','Simulate'),[
   ['sim-tab:capacity','paths9',t('Planifier une charge','Plan workload'),t('Effectif, arrivées, capacité de traitement','Staff, arrivals and daily capacity')],
   ['pace','trend',t('Suivi de charge','Workload tracking'),t('Comparer le plan aux résultats du jour','Compare actuals with the daily plan')],
   ['sim-tab:policy','clock',t('Changer un délai','Change a deadline'),t('Tester un autre seuil en heures','Test a different time limit')],
   ['sim-tab:target','target',t('Tester un objectif','Check a target'),t('Tenir compte des données manquantes','Allow for missing data')],
   ['sim-tab:mix','trend',t('Comparer un indicateur','Compare a KPI'),t('Isoler l’effet de la répartition des dossiers','Adjust for changes in case mix')]
  ]],
  [t('Créer et partager','Create and share'),[
   ['template','sheet',t('Créer un Excel','Create an Excel file'),t('Choisir un modèle de tableau','Start with a spreadsheet template')],
   ['documents','notes',t('Créer un document','Create a document'),t('Rapport, compte rendu ou procédure','Report, meeting minutes or procedure')],
   ['pj-new','folder',t('Nouveau projet','New project'),t('Suivre des dossiers en équipe','Track cases with your team')],
   ['pj-join','join',t('Rejoindre un projet','Join project'),t('Utiliser une invitation','Use an invitation')],
   ['routines','paths9',t('Automatisations','Automations'),t('Programmer un contrôle ou un rappel','Set up a review or reminder')],
   ['connections','plugs',t('Connexions','Connections'),t('Notion, Airtable, Google Sheets, Trello','Notion, Airtable, Google Sheets, Trello')]
  ]]
 ]
}
const normalise=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
export function matches(text,query){
 return normalise(query).split(/\s+/).every(word=>normalise(text).includes(word))
}
export function toolbox({t,bt,ic,esc},end){
 const main=document.querySelector('#main')
 const groups=catalogue(t)
 main.innerHTML=`<div class="hub catalogue11"><div class="intro11"><h1>${t('Tous les outils','All tools')}</h1>
 <label>${ic('search')}<input type="search" id="find11" aria-label="${t('Rechercher un outil','Search tools')}" placeholder="${t('Rechercher un outil','Search tools')}" autocomplete="off"></label></div>
 ${groups.map(([group,items])=>`<section><h2>${group}</h2><div>${items.map(([a,i,title,hint])=>bt(a,`${toolArt(a)}<span><b>${esc(title)}</b><small>${esc(hint)}</small></span>`,'','tool11')).join('')}</div></section>`).join('')}
 <p id="no11" hidden role="status">${t('Aucun outil trouvé. Essayez « tableau » ou « délai ».','No matching tools. Try “table” or “deadline”.')}</p>
 <div class="foot11">${bt('method',t('Mode d’emploi','How it works'),'info','text')}${bt('log-new',t('Nouvelle analyse','New analysis'),'add','text')}${end?bt('clear',t('Fermer la session','End session'),'leave','text'):''}</div></div>`
 const field=main.querySelector('#find11')
 const blocks=main.querySelectorAll('.catalogue11 section')
 field.oninput=()=>{
  let found=0
  blocks.forEach((section,i)=>{
   let any=false
   section.querySelectorAll('.tool11').forEach(button=>{
    button.hidden=!matches(groups[i][0]+' '+button.querySelector('b').textContent+' '+button.querySelector('small').textContent,field.value)
    if(!button.hidden){any=true;found++}
   })
   section.hidden=!any
  })
  main.querySelector('#no11').hidden=found!==0
 }
 field.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();main.querySelector('.tool11:not([hidden])')?.focus()}
 }
}
