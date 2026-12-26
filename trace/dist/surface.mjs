export const mark=`<svg viewBox="0 0 362 92" fill="currentColor" role="img" aria-label="Trace" xmlns="http://www.w3.org/2000/svg"><path d="M0 22H14V0H37V22H79V33Q88 16 117 21L109 44Q82 37 81 62V90H58V42H37V62Q37 76 54 69V89Q14 99 14 67V42H0Z"/><path fill-rule="evenodd" d="M174 22H197V90H174V83Q167 92 152 92C107 92 108 20 152 20Q166 20 174 29ZM158 40C137 40 137 72 158 72C180 72 180 40 158 40Z"/><path d="M277 33L262 47C250 33 229 39 229 56C229 73 249 79 262 65L277 79C256 104 206 92 206 56C206 19 255 8 277 33Z"/><path fill-rule="evenodd" d="M361 62H309Q315 80 341 69L355 82C335 102 285 92 285 56C285 7 367 7 361 62ZM309 49H338C334 32 313 32 309 49Z"/></svg>`
export function shell({t,bt,ic,heading,actions,composer}){
 const tile=(key,icon,title,sub)=>bt(key,`<i class="glyph">${ic(icon)}</i><span><b>${title}</b><small>${sub}</small></span>${ic('arrow')}`,'','toolTile')
 return `<div class="hub startHub">
 <div class="homeTop"><div><h1>${heading}</h1><p class="intro">${t('Posez une question, analysez un tableau ou reprenez un suivi.','Ask a question, analyse a table or continue a review.')}</p></div>${actions}</div>
 <div id="dueReviews" hidden></div>
 <div class="startGrid">
 <section class="startChatBox"><div class="sectionTop"><h2>${t('Assistant IA','AI assistant')}</h2><button class="hint" data-act="ideas" type="button">${ic('lamp')} ${t('Exemples','Examples')}</button></div>
 ${composer}</section>
 <section class="toolPalette"><div class="sectionTop"><h2>${t('Outils','Tools')}</h2>${bt('template',t('Créer un Excel','Create Excel'),'sheet','small')}</div><div class="toolPad">
 ${tile('checks','shield',t('Contrôler un fichier','Check a file'),t('Délais, doublons et anomalies','Delays, duplicates and outliers'))}
 ${tile('dashboard','chart',t('Tableau de bord','Dashboard'),t('Indicateurs par groupe','Metrics by group'))}
 ${tile('compare-files','split',t('Comparer deux suivis','Compare snapshots'),t('Changements et réouvertures','Changes and reopenings'))}
 ${tile('sim-tab:target','trend',t('Tester un objectif','Test a target'),t('Mesurer l’effet des données manquantes','Assess the effect of missing data'))}
 </div></section></div>
 <section id="recentProjects"></section>
 <section id="recentArea" hidden><div class="sectionTop"><h2>${t('Analyses récentes','Recent analyses')}</h2>${bt('log-open',t('Historique','History'),'history','small')}</div><div id="recentChats"></div></section>
 </div>`
}
