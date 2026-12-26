// Static examples are confined to the four illustrated selectors. All result
// graphics use the validated inputs of the completed simulation or file check.
const ink={
 policy:`<g class="siBase"><path d="M9 49H139M14 13V46M33 25V46M52 25V46M71 25V46M90 25V46M109 25V46M128 25V46"/></g>
 <path class="siStroke siDraw" d="M14 35C39 35 33 12 54 12S80 42 100 42 111 19 131 19" pathLength="1"/>
 <path class="siGuide" d="M90 7V53"/><circle class="siAccent" cx="90" cy="38" r="6"/><path class="siStroke" d="M120 45H137"/><circle class="siPoint" cx="131" cy="19" r="4"/>`,
 mix:`<path class="siBase" d="M6 48H143M6 10H143" />
 <g class="siColumns">${[19,63,107].map((x,i)=>`<rect class="siPoint" x="${x}" y="${[26,8,18][i]}" width="13" height="${[22,40,30][i]}" rx="4"/><rect class="siAccent" x="${x+15}" y="${[13,22,6][i]}" width="13" height="${[35,26,42][i]}" rx="4"/>`).join('')}</g>`,
 target:`<path class="siBand" d="M30 50a44 44 0 0 1 88 0"/>
 <path class="siSweep siDraw" d="M30 50a44 44 0 0 1 77-29" pathLength="1"/>
 <path class="siStroke" d="M74 50l18-29"/><circle class="siAccent" cx="74" cy="50" r="6"/><path class="siGuide" d="m103 28 17-11"/>`,
 capacity:`<path class="siBase" d="M8 49H139M8 29H139M8 9H139" />
 <path class="siWash" d="M10 15C37 2 45 8 66 23S101 23 126 36L138 43V49H10Z"/>
 <path class="siStroke siDraw" pathLength="1" d="M10 15C37 2 45 8 66 23S101 23 126 36L138 43"/>
 <path class="siGuide" d="M10 15 138 49"/><circle class="siAccent" cx="66" cy="23" r="6"/><circle class="siPoint" cx="138" cy="43" r="4"/>`
}
export function illustration(key){
 if(!Object.hasOwn(ink,key))return ''
 return `<svg class="simArt" viewBox="0 0 148 60" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ink[key]}</svg>`
}

function format(lang){
 const t=(fr,en)=>lang==='fr'?fr:en
 const n=(v,d=2)=>v.toLocaleString(lang,{maximumFractionDigits:d})
 const pct=(v,d=2)=>v.toLocaleString(lang,{style:'percent',maximumFractionDigits:d})
 return {n,t,pct}
}

// Keep the original bucket action and order. The denominator here is the
// complete set of distinct cases, not the eligible sample used by the flag KPI.
export function caseBreakdown(counts,{t,bt,lang,categories}){
 const {n}=format(lang)
 const keys=['flag','unknown','ok','excluded']
 const total=keys.reduce((sum,key)=>sum+counts[key],0)
 let offset=0
 const ring=keys.map(key=>{
  if(!counts[key])return ''
  const share=100*counts[key]/total
  const mark=`<circle class="si-${key}" r="43" cx="50" cy="50" pathLength="100" stroke-dasharray="${share} ${100-share}" stroke-dashoffset="${-offset}"/>`
  offset+=share
  return mark
 }).join('')
 const center=bt('bucket:all',`<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="siTrack" cx="50" cy="50" r="43"/>${ring}</svg><span><b>${n(total)}</b>${t('Total','Total')}</span>`,'','siRing',`aria-label="${t('Tous les dossiers','All cases')} · ${n(total)}"`)
 const legend=keys.map(key=>bt('bucket:'+key,`<i aria-hidden="true"></i><span>${categories[key]}</span><b>${n(counts[key])}</b>`,'','siLegendItem si-'+key)).join('')
 return `<h3>${t('Répartition des dossiers','Case breakdown')}</h3><p>${t('Sélectionnez une catégorie pour voir les dossiers.','Select a category to view its cases.')}</p><div class="siBreakdown">${center}<div class="siLegend">${legend}</div></div>`
}

const line=(label,main,ratio,tone,detail='')=>`<div class="siBarRow si-${tone}"><div><span>${label}</span><b>${main}</b></div><div class="siLine" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,ratio*100))}%"></i></div>${detail?`<small>${detail}</small>`:''}</div>`
const key=(tone,title,num)=>`<div class="siLegendItem si-${tone}"><i aria-hidden="true"></i><span>${title}</span><b>${num}</b></div>`
const figure=(title,body)=>`<figure class="siFigure"><figcaption>${title}</figcaption>${body}</figure>`

export function policyFigure({before,after,eligible},current,proposed,lang){
 const {n,t,pct}=format(lang)
 const label=(title,h)=>title+' · '+n(h,20)+' h'
 const row=(title,h,num,tone)=>line(label(title,h),n(num)+' / '+n(eligible),num/eligible,tone,pct(num/eligible))
 return figure(t('Dossiers hors délai','Overdue cases'),
  row(t('Actuel','Current'),current,before,'base')+
  row(t('Proposé','Proposed'),proposed,after,after>before?'flag':after===before?'base':'ok'))
}

export function targetFigure(total,yes,unknown,goal,lang){
 const {n,t,pct}=format(lang)
 const no=total-yes-unknown
 const title=t('Objectif','Target')+' · '+pct(goal/100,4)
 const bar=`<div class="siGauge" aria-hidden="true"><div class="siStack"><i class="si-ok" style="width:${yes/total*100}%"></i><i class="si-unknown" style="width:${unknown/total*100}%"></i><i class="si-excluded" style="width:${no/total*100}%"></i></div><span style="left:${goal}%"></span></div>`
 return figure(title,bar+`<div class="siAxis"><span>${pct(0)}</span><span>${pct(1)}</span></div>`+
 key('ok',t('Favorables','Positive'),n(yes))+key('unknown',t('Inconnus','Unknown'),n(unknown))+key('excluded',t('Défavorables','Negative'),n(no)))
}

// Period 2 at the original mix uses period 1 totals as the weights, exactly
// as in assurance.mix(). No labels from imported files enter chart markup.
export function mixFigure(groups,lang){
 const {t,pct}=format(lang)
 let a=0,b=0,c=0,d=0,adjusted=0
 for(const [,x,y,z,w] of groups){a+=x;b+=y;c+=z;d+=w;adjusted+=y*z/w}
 return figure(t('Taux de réussite','Success rates'),
  line(t('Période 1','Period 1'),pct(a/b),a/b,'base')+
  line(t('Période 2','Period 2'),pct(c/d),c/d,'ok')+
  line(t('Période 2 à répartition constante','Period 2 at the initial mix'),pct(adjusted/b),adjusted/b,'unknown'))
}

export function workloadFigure(q,r,people,days,per,lang){
 const {t,n}=format(lang)
 const incoming=r*days,total=q+incoming
 if(per==null){
  const bar=`<div aria-hidden="true" class="siStack"><i class="si-base" style="width:${100*q/total}%"></i><i class="si-ok" style="width:${100*incoming/total}%"></i></div>`
  return figure(t('Charge à traiter','Total workload'),bar+
   key('base',t('En attente','Backlog'),n(q))+key('ok',t('Nouvelles demandes','New cases'),n(incoming))+
   `<div class="siTotal">${t('Total','Total')}<b>${n(total)}</b></div>`)
 }
 // Constant-rate projection. A queue that clears early stays at zero.
 const available=per*people*days,remaining=Math.max(0,total-available)
 const full=Math.max(q,remaining),height=108
 const start=height-(q/full*height),end=height-(remaining/full*height)
 const stop=available>total?Math.min(300,300*q/(available-incoming)):300
 const path=`M0 ${start}L${stop} ${end}H300`
 const plot=`<svg class="siForecast" viewBox="0 -3 300 114" preserveAspectRatio="none" aria-hidden="true">
 <path class="siGridline" d="M0 0H300M0 36H300M0 72H300M0 108H300"/>
 <path class="siArea" d="${path}V108H0Z"/>
 <path class="siTrend" pathLength="1" d="${path}"/></svg>
 <div class="siAxis"><span>${t('Départ','Start')}</span><span>${t('Jour ','Day ')}${n(days)}</span></div>`
 return figure(t('Évolution estimée de la file','Projected backlog'),plot+
  key('base',t('File initiale','Starting backlog'),n(q))+
  key(remaining?'flag':'ok',t('Reste à traiter','Remaining cases'),n(remaining)))
}
