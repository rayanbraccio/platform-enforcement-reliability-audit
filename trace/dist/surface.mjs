export const mark=`<svg viewBox="0 0 362 92" fill="currentColor" role="img" aria-label="Trace" xmlns="http://www.w3.org/2000/svg"><path d="M0 22H14V0H37V22H79V33Q88 16 117 21L109 44Q82 37 81 62V90H58V42H37V62Q37 76 54 69V89Q14 99 14 67V42H0Z"/><path fill-rule="evenodd" d="M174 22H197V90H174V83Q167 92 152 92C107 92 108 20 152 20Q166 20 174 29ZM158 40C137 40 137 72 158 72C180 72 180 40 158 40Z"/><path d="M277 33L262 47C250 33 229 39 229 56C229 73 249 79 262 65L277 79C256 104 206 92 206 56C206 19 255 8 277 33Z"/><path fill-rule="evenodd" d="M361 62H309Q315 80 341 69L355 82C335 102 285 92 285 56C285 7 367 7 361 62ZM309 49H338C334 32 313 32 309 49Z"/></svg>`
import {artTile} from './studio-art.mjs'

// A single, fictional case. Its graphic uses the same counts as the review.
export function previewCase(t,bt,ic){
 const groups=[[78,'done',t('Résolus','Resolved')],[17,'open',t('Ouverts','Open')],[5,'missing',t('Absents','Missing')]]
 let n=0
 const cells=groups.map(([count,key])=>Array.from({length:count},()=>{
   const i=n++
   return `<rect x="${(i%20)*15+1}" y="${Math.floor(i/20)*15+1}" width="11.5" height="11.5" rx="3.3" class="${key}" style="--step:${i%20}"/>`
 }).join('')).join('')
 return `<section class="case11" aria-labelledby="caseTitle11">
 <div class="caseCopy11">
 <span class="caseKicker11">${ic('shield')}${t('Exemple · Données fictives','Example · Sample data')}</span>
 <h2 id="caseTitle11">${t('5 dossiers à vérifier','5 cases to check')}</h2>
 <p>${t('Le rapport affiche 82 % de résolution, mais 5 dossiers ont disparu du suivi. Trace confirme 78 résolutions sur les 100 dossiers de départ.','The report shows 82% resolved, but 5 cases are missing. Trace confirms 78 resolutions out of the original 100 cases.')}</p>
 </div>
 <figure class="caseArt11"><figcaption class="sr">${t('100 dossiers au départ','100 cases at the start')}</figcaption>
 <svg viewBox="0 0 300 75" aria-hidden="true">${cells}</svg>
 <div>${groups.map(([count,key,label])=>`<span class="${key}"><b>${count}</b> <em>${label}</em></span>`).join('')}</div>
 </figure>
 ${bt('decision',t('Voir les 5 dossiers','Review the 5 cases'),'','caseTry11')}
 </section>`
}
export function shell({t,bt,ic,composer}){
 const tile=(key,type,title,detail)=>bt(key,`<i aria-hidden="true">${artTile(type)}</i><span><b>${title}</b><small>${detail}</small></span>`,'','shortcut11 '+type)
 return `<div class="hub startHub desk11">
 <div class="welcome12">
 <h1 id="startTitle11">${t('Repérez les dossiers à traiter <span>en priorité</span>','See which cases <span>need attention first</span>')}</h1>
 <p>${t('Trace signale les retards et les dossiers manquants dans vos tableaux de suivi. Partagez le bilan avec votre équipe en PDF ou en Excel.','Trace checks your spreadsheets for overdue and missing cases. Share the findings with your team as a PDF or Excel report.')}</p>
 </div>
 <div id="dueReviews" hidden></div>
 <div class="launch12">
 <section class="entry11" aria-labelledby="askTitle12">
 <div class="intro11"><h2 id="askTitle12">${t('Votre question','Your question')}</h2>
 ${bt('ideas',t('Exemples','Examples'),'lamp','seeIdeas','aria-expanded="false" aria-controls="ideas10"')}</div>
 <div class="startChatBox">${composer}</div></section>
 ${previewCase(t,bt,ic)}
 </div>
 <section class="direct12" aria-labelledby="directTitle12">
 <h2 id="directTitle12">${t('Accès directs','Quick tools')}</h2>
 <div class="fast11">
 ${tile('compare-files','compare',t('Comparer deux suivis','Compare snapshots'),t('Identifiez les dossiers rouverts, résolus ou absents.','Find cases that went missing, reopened or closed between two dates.'))}
 ${tile('dashboard','dashboard',t('Créer un tableau de bord','Create a dashboard'),t('Suivez les commandes par produit ou par région.','See order volumes by team, product or region.'))}
 ${tile('sim-tab:capacity','target',t('Planifier la charge de travail','Plan workload'),t('Calculez combien de tickets traiter par jour pour finir à temps.','Estimate how many tickets to handle each day to meet your deadline.'))}
 </div></section>
 <section id="recentProjects"></section>
 <section id="recentArea" hidden><div class="sectionTop"><h2>${t('Analyses récentes','Recent analyses')}</h2>${bt('log-open',t('Historique','History'),'history','small')}</div><div id="recentChats"></div></section>
 </div>`
}
