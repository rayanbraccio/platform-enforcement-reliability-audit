export const mark=`<svg viewBox="0 0 202 49" role="img" aria-label="Trace" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M5 2h10v9h17l-5 8H15v13q0 7 7 7h7v8H18Q5 47 5 34V19H0v-8h5ZM34 11h10v6q4-6 13-6h5l-5 9h-4q-9 0-9 10v17H34Z"/><path fill-rule="evenodd" d="M91 11h10v36H91v-4q-4 5-12 5c-11 0-19-8-19-19 0-11 8-19 19-19q8 0 12 5ZM70 29c0 6 4 11 11 11 6 0 10.5-5 10.5-11S87 18 81 18c-7 0-11 5-11 11Z"/><path d="M147 24h-10q-2.7-6-10-6c-6 0-10 5-10 11s4 11 10 11q7 0 10-6h10q-3 14-20 14c-12 0-20.5-8-20.5-19S115 10 127 10q16 0 20 14Z"/><path fill-rule="evenodd" d="M191 32h-30c1 5 5 8.5 11 8.5 4 0 7-1.6 9-4.5h10q-4 12-19 12c-12 0-21-7.5-21-19 0-11 8-19 20.5-19S192 19 191 32Zm-30-7h20q-1.5-7.5-10-7.5t-10 7.5Z"/><path d="M195 39h7v8h-11Z" fill="var(--violet14,currentColor)"/></svg>`
import {toolArt} from './vivid.mjs'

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
export function shell({t,bt,composer}){
 const sample=(id,art,name,detail)=>bt('example:'+id,`${toolArt(art)}<span><b>${name}</b><small>${detail}</small></span>`,'','example13')
 return `<div class="hub startHub desk11 focus13 home14">
 <section class="lead15" aria-labelledby="startTitle11">
 <div class="leadText15"><h1 id="startTitle11">${t('Quelle décision<br><em>préparez-vous ?</em>','What’s your<br><em>next decision?</em>')}</h1>
 <p>${t('Comparez deux périodes, simulez la charge de travail ou sollicitez deux IA.','Compare two periods, forecast team workload or ask for a second AI opinion.')}</p>
 <div class="leadActions15">${bt('impact',t('<span>Comparer<span class="labelLong15"> mes résultats</span></span>','<span>Compare<span class="labelLong15"> my results</span></span>'),'impact','leadLink15')}${bt('impact-sample',t('Voir un exemple','See an example'),'','sampleLink15')}</div></div>
 <div class="field15" aria-hidden="true"><canvas id="signal15"></canvas></div>
 </section>
 <div id="dueReviews" hidden></div>
 <section class="entry11" aria-labelledby="ask14">
 <h2 id="ask14" class="sr">${t('Posez une question à Trace','Ask Trace a question')}</h2>
 <div class="startChatBox">${composer}</div></section>
 <section class="try13" aria-labelledby="tryTitle13">
 <h2 id="tryTitle13">${t('Essayer avec un exemple','Start with an example')}</h2>
 <div>${sample(1,'impact',t('Mesurer la qualité','Review quality'),t('Que cache la moyenne ?','What does the average hide?'))}
 ${sample(2,'sim-tab:capacity',t('Planifier la charge','Plan workload'),t('Peut-on finir à temps ?','Can we finish on time?'))}
 ${sample(4,'documents',t('Préparer un bilan','Draft an update'),t('Que dire à l’équipe ?','What should I tell the team?'))}</div>
 </section>
 <div id="saved14"></div>
 <section id="recentProjects"></section>
 <section id="recentArea" hidden><div class="sectionTop"><h2>${t('Analyses récentes','Recent analyses')}</h2>${bt('log-open',t('Historique','History'),'history','small')}</div><div id="recentChats"></div></section>
 </div>`
}
