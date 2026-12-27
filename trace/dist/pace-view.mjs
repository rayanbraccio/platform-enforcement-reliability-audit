import {options,delayOption} from './pace-options.mjs'

export function waitText(r,wait,lang){
 const result=delayOption(r,wait)
 if(!result)return ''
 const t=(a,b)=>lang==='fr'?a:b
 const n=new Intl.NumberFormat(lang).format
 const {needed,left}=result
 const day=r.elapsed+wait+1
 const schedule=needed===null
  ?t(`Rythme habituel de ${n(r.processed)} par jour jusqu’à J${r.days}.`,`Usual pace of ${n(r.processed)} per day until day ${r.days}.`)
  :t(`Dès J${day}, il faudrait traiter au moins ${n(needed)} dossier${needed===1?'':'s'} par jour.`,`From day ${day}, the minimum would be ${n(needed)} per day.`)
 const tested=needed===null?'':t(`À ${n(r.rate)} par jour, `,`At ${n(r.rate)} per day, `)
 const verdict=left
  ?t(`il resterait ${n(left)} dossier${left===1?'':'s'} à l’échéance.`,`${n(left)} case${left===1?'':'s'} would remain at the deadline.`)
  :t('le délai serait tenu.','the deadline would be met.')
 const line=tested+verdict
 return schedule+' '+line.charAt(0).toUpperCase()+line.slice(1)
}

export function optionPanel(r,lang,button){
 const o=options(r)
 if(!o)return ''
 const t=(a,b)=>lang==='fr'?a:b
 const n=new Intl.NumberFormat(lang).format
 const dayNum=x=>t('J','Day ')+x
 const row=(name,s,key)=>`<div class="scenario18 ${key}"><span>${name}</span><b>${n(s.rate)}</b>
 <span>${s.extra===null?t('File persistante','No clearance'):s.extra===0?t('À temps','On time'):t(`+${n(s.extra)} j`,`+${n(s.extra)} d`)}</span></div>`
 const {latestDay,usual,tested,minimum}=o
 const decision=latestDay!=null
  ?t(`Passez à ${n(r.rate)} par jour au plus tard au début de J${latestDay} pour tenir le délai.`,`Switch to ${n(r.rate)} per day by the start of day ${latestDay} to finish on time.`)
  :!usual.left?t('La cadence habituelle suffit pour tenir le délai.','The usual pace meets the deadline.')
  :t(`Même en commençant dès J${r.elapsed+1}, il manque ${n(-r.buffer)} traitement${r.buffer===-1?'':'s'} par jour au rythme testé.`,`Even starting on day ${r.elapsed+1}, the proposed pace falls short by ${n(-r.buffer)} per day.`)
 const wait=r.wait
 return `<section class="panel17 compare18" id="compare18">
 <h3>${t('Quand faut-il changer de rythme ?','When should the pace change?')}</h3>
 <p class="decision18">${decision}</p>
 <div class="scenario18 header18"><span>${t('Cadence','Pace')}</span><span>${t('Par jour','Per day')}</span><span>${t('Délai','Timing')}</span></div>
 ${row(t('Habituelle','Usual'),usual,'usual18')}
 ${row(t('Testée','Proposed'),tested,'tested18')}
 ${row(t('Minimum','Minimum'),minimum,'min18')}
 <p>${t(`Avec ${n(r.arrivals)} arrivée${r.arrivals===1?'':'s'} par jour, y compris après ${dayNum(r.days)}. Les écarts sont en jours travaillés.`,`Assumes ${n(r.arrivals)} daily arrivals, including after day ${r.days}. Delays are in working days.`)}</p>
 ${wait!=null?`<div class="delay18"><div><label for="wait18">${t('Jours au rythme habituel','Days at the usual pace')}</label><b id="days18">${wait}</b></div>
 <input id="wait18" type="range" min="0" max="${r.remaining}" step="1" value="${wait}" aria-describedby="estimate18">
 <div class="ends18"><span>${t('Aucun','None')}</span><span>${t('Jusqu’à ','Until ')+dayNum(r.days)}</span></div>
 <output id="estimate18" for="wait18">${waitText(r,wait,lang)}</output>
 <small>${t('Le bilan et la demande à l’IA reprennent cette hypothèse. Le plan initial reste inchangé.','The report and AI request include this assumption. The original plan stays unchanged.')}</small></div>`:''}
 ${r.needed!==r.rate&&r.needed<=1e9?`<div class="line17">${button('try-min',t('Simuler le minimum','Try minimum pace'),'light','simulation')}</div>`:''}
 </section>`
}
