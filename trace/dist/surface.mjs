export const mark=`<svg viewBox="0 0 362 92" fill="currentColor" role="img" aria-label="Trace" xmlns="http://www.w3.org/2000/svg"><path d="M0 22H14V0H37V22H79V33Q88 16 117 21L109 44Q82 37 81 62V90H58V42H37V62Q37 76 54 69V89Q14 99 14 67V42H0Z"/><path fill-rule="evenodd" d="M174 22H197V90H174V83Q167 92 152 92C107 92 108 20 152 20Q166 20 174 29ZM158 40C137 40 137 72 158 72C180 72 180 40 158 40Z"/><path d="M277 33L262 47C250 33 229 39 229 56C229 73 249 79 262 65L277 79C256 104 206 92 206 56C206 19 255 8 277 33Z"/><path fill-rule="evenodd" d="M361 62H309Q315 80 341 69L355 82C335 102 285 92 285 56C285 7 367 7 361 62ZM309 49H338C334 32 313 32 309 49Z"/></svg>`
import {landscape,artTile} from './studio-art.mjs'
export function shell({t,bt,ic,heading,composer}){
 const tile=(key,type,title,sub)=>bt(key,`<i>${artTile(type)}</i><b>${title}</b><small>${sub}</small>`,'','launchTile '+type)
 return `<div class="hub startHub">
 <div class="topPair"><section class="workBanner">
 <div class="bannerCopy"><h1>${heading}</h1>
 <p>${t('Partez d’une question ou d’un fichier.','Start with a question or a file.')}</p>
 <div class="workLearn">${bt('film:home',t('Voir le tutoriel','Watch tutorial'),'play9','watchFilm')}${bt('practice',t('Essayer','Try it'),'','tryIt')}</div></div>
 ${landscape()}</section>
 <section id="quiz10" aria-labelledby="miniTitle">
 <div class="miniBrow">${ic('aura')}${t('Défi express','Quick challenge')}</div>
 <h2 id="miniTitle">${t('Quel délai dépasse 24 h ?','Which duration exceeds 24 h?')}</h2>
 <div class="miniOptions">${[12,24,32].map((n,i)=>bt('mini:'+i,n+' h','','','aria-pressed="false"')).join('')}</div>
 <div role="status">${t('Choisissez une durée.','Pick a duration.')}</div></section></div>
 <div id="dueReviews" hidden></div>
 <section class="startChatBox">
 ${composer}</section>
 <section class="quickLaunch"><div class="sectionTop"><h2>${t('Outils rapides','Quick tools')}</h2>${bt('template',t('Créer un Excel','Create Excel'),'sheet','tinyLink')}</div>
 <div class="launchGrid">
 ${tile('checks','checks',t('Contrôler un fichier','Check a file'),t('Délais, doublons, anomalies','Delays, duplicates, outliers'))}
 ${tile('dashboard','dashboard',t('Tableau de bord','Dashboard'),t('Indicateurs par groupe','Metrics by group'))}
 ${tile('compare-files','compare',t('Comparer deux suivis','Compare snapshots'),t('Écarts et réouvertures','Changes and reopenings'))}
 ${tile('sim-tab:target','target',t('Tester un objectif','Check a target'),t('Effet des données manquantes','Impact of missing data'))}
 </div></section>
 <section id="recentProjects"></section>
 <section id="recentArea" hidden><div class="sectionTop"><h2>${t('Analyses récentes','Recent analyses')}</h2>${bt('log-open',t('Historique','History'),'history','small')}</div><div id="recentChats"></div></section>
 </div>`
}
