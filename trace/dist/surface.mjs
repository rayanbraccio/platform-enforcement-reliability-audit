// Two families of contour lines describe the fold in the Trace mark.
function curves(){
 const rows=(n,path)=>Array.from({length:n},(_,i)=>`<path d="${path(i/(n-1)).replace(/(\d+\.\d+)/g,x=>String(Math.round(x*10)/10))}"/>`).join('')
 return `<svg class="fold" aria-hidden="true" focusable="false" viewBox="0 0 760 260" preserveAspectRatio="xMaxYMid slice" fill="none">
 <defs>
  <linearGradient id="glass" x1="0" x2="1" y1=".3" y2=".6">
   <stop stop-color="#02aa95" stop-opacity="0"/><stop offset=".34" stop-color="#1cdfba" stop-opacity=".6"/><stop offset=".60" stop-color="#96ffe4"/><stop offset=".81" stop-color="#35e4b7"/><stop offset="1" stop-color="#5caeae" stop-opacity=".37"/>
  </linearGradient>
  <linearGradient id="fold2" x1="0" x2="1" y1=".65" y2=".35">
   <stop stop-color="#27c8c0" stop-opacity=".03"/><stop offset=".4" stop-color="#168e90"/><stop offset=".59" stop-color="#42dcbf"/><stop offset=".88" stop-color="#99f1d2"/><stop offset="1" stop-color="#3cba9a"/>
  </linearGradient>
 </defs>
 <g stroke="url(#fold2)" stroke-width=".93" opacity=".54">
 ${rows(44,u=>`M-10 ${60+165*u} C200 ${60+235*u} ${375-90*u} ${350-370*u} ${502+100*u} ${155-85*u} S${725-40*u} ${32+165*u} 810 ${20+221*u}`)}
 </g>
 <g stroke="url(#glass)" stroke-width="1.06" class="silk">
 ${rows(56,u=>`M0 ${288+73*u} C${229+65*u} ${394-412*u} ${339+136*u} ${-100+275*u} ${531+80*u} ${94+118*u} S700 ${319+20*u} 814 ${104-265*u}`)}
 </g>
 </svg>`
}
const ribbon=curves()
export function shell({t,bt,ic,heading,actions,composer}){
 const tile=(key,icon,title,sub,cls)=>bt(key,`<i class="glyph ${cls}">${ic(icon)}</i><span><b>${title}</b><small>${sub}</small></span>`,'','toolTile')
 return `<div class="hub startHub">
  <section class="canvasHero">${ribbon}<div class="heroCopy"><h1>${heading}</h1>
   <p>${t('Analysez vos données et suivez les actions de votre équipe.','Analyse your data and track your team’s next steps.')}</p>
   ${actions}</div></section>
  <div class="startGrid">
   <section class="startChatBox"><div class="sectionTop"><h2>${ic('ai')}${t('Assistant IA','AI assistant')}</h2><button class="hint" data-act="ideas" type="button">${ic('lamp')} ${t('Exemples','Examples')}</button></div>
    ${composer}</section>
   <section class="toolPalette"><div class="sectionTop"><h2>${t('Outils','Tools')}</h2></div>
    <div class="toolPad">
    ${tile('compare-files','split',t('Comparer deux suivis','Compare snapshots'),t('Écarts et réouvertures','Changes and reopenings'),'mint')}
    ${tile('dashboard','chart',t('Tableau de bord','Dashboard'),t('Indicateurs par groupe','Metrics by group'),'blue')}
    ${tile('checks','shield',t('Contrôles sur fichiers','File checks'),t('Délais, doublons et anomalies','Delays, duplicates and outliers'),'lilac')}
    ${tile('template','sheet',t('Créer un Excel','Create a workbook'),t('Six modèles modifiables','Six editable templates'),'sand')}
    </div></section>
  </div>
  <section id="recentProjects"></section>
  <section id="recentArea"><div class="sectionTop"><h2>${t('Analyses récentes','Recent analyses')}</h2>${bt('log-open',t('Historique','History'),'history','small')}</div><div id="recentChats"></div></section>
 </div>`
}
