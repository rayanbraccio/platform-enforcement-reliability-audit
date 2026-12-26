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
 <span class="caseKicker11">${ic('shield')}${t('Cas pratique · Données fictives','Case study · Sample data')}</span>
 <h2 id="caseTitle11">${t('Cinq dossiers changent le bilan','Five missing cases change the picture')}</h2>
 <p>${t('Le rapport affiche 82 % de résolution. Vérifiez ce chiffre en retrouvant les dossiers absents du dernier export.','The report shows 82% resolved. Check that figure by tracing cases missing from the latest export.')}</p>
 ${bt('decision',t('Explorer le cas','Explore the case'),'','caseTry11')}
 </div>
 <figure class="caseArt11"><figcaption>${t('100 dossiers au départ','100 cases at the start')}</figcaption>
 <svg viewBox="0 0 300 75" aria-hidden="true">${cells}</svg>
 <div>${groups.map(([count,key,label])=>`<span class="${key}"><b>${count}</b> ${label}</span>`).join('')}</div>
 </figure></section>`
}
export function shell({t,bt,ic,composer}){
 const tile=(key,type,title)=>bt(key,`<i>${artTile(type)}</i><b>${title}</b>`,'','shortcut11 '+type)
 return `<div class="hub startHub desk11">
 <div id="dueReviews" hidden></div>
 <section class="entry11" aria-labelledby="startTitle11">
 <div class="intro11"><h1 id="startTitle11">${t('Que voulez-vous analyser ?','What would you like to analyse?')}</h1>
 ${bt('ideas',t('Exemples','Examples'),'lamp','seeIdeas','aria-expanded="false" aria-controls="ideas10"')}</div>
 <div class="startChatBox">${composer}</div></section>
 <section class="fast11" aria-label="${t('Accès rapides','Shortcuts')}">
 ${tile('compare-files','compare',t('Comparer deux suivis','Compare snapshots'))}
 ${tile('dashboard','dashboard',t('Créer un tableau de bord','Create a dashboard'))}
 ${tile('sim-tab:capacity','target',t('Planifier une charge','Plan workload'))}
 </section>
 ${previewCase(t,bt,ic)}
 <section id="recentProjects"></section>
 <section id="recentArea" hidden><div class="sectionTop"><h2>${t('Analyses récentes','Recent analyses')}</h2>${bt('log-open',t('Historique','History'),'history','small')}</div><div id="recentChats"></div></section>
 </div>`
}
