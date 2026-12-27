// Start at the most recent observation, not the original plan. All figures
// are conditional on the same intake each working day, even after the deadline.
function active(r){
 if(r?.ok!==true)return false
 const {days,elapsed,remaining,stock,arrivals,processed,rate}=r
 return [days,elapsed,remaining,stock,arrivals,processed,rate].every(n=>Number.isSafeInteger(n)&&n>=0)
   && remaining>0 && days===elapsed+remaining && days<=365
   && stock<=(elapsed+1)*1e9 && Math.max(arrivals,processed,rate)<=1e9
}

const endStock=(stock,arrivals,rate,days)=>Math.max(0,stock+(arrivals-rate)*days)

// Capacity unused during the first stage cannot serve later arrivals.
export function delayOption(r,days){
 if(!active(r)||!Number.isInteger(days)||days<0||days>r.remaining)return null
 const stock=endStock(r.stock,r.arrivals,r.processed,days)
 const rest=r.remaining-days
 return {stock,needed:rest?r.arrivals+Math.ceil(stock/rest):null,
  left:endStock(stock,r.arrivals,r.rate,rest)}
}

export function options(r){
 if(!active(r))return null
 const {stock,arrivals,processed,rate,elapsed,remaining}=r
 const scenario=capacity=>{
  const left=endStock(stock,arrivals,capacity,remaining)
  const net=capacity-arrivals
  return {rate:capacity,left,extra:!left?0:net>0?Math.ceil(left/net):null}
 }
 const usual=scenario(processed),tested=scenario(rate),minimum=scenario(arrivals+Math.ceil(stock/remaining))
 let maxWait=null,latestDay=null
 if(!usual.left)maxWait=remaining
 else if(!tested.left){
  // The usual pace alone misses, so the queue cannot empty while waiting.
  // Each day deferred consumes exactly the difference in daily capacities.
  const spare=(rate-arrivals)*remaining-stock
  maxWait=Math.floor(spare/(rate-processed))
  latestDay=elapsed+maxWait+1
 }
 return {usual,tested,minimum,maxWait,latestDay,afterOne:delayOption(r,1)}
}

export function optionText(r,lang='fr'){
 const o=options(r)
 if(!o)return ''
 const {usual,tested,minimum,latestDay}=o
 const fr=lang==='fr',t=(a,b)=>fr?a:b
 const n=new Intl.NumberFormat(fr?'fr-FR':'en-US').format
 const a=n(r.arrivals),u=n(usual.rate),m=n(minimum.rate),v=n(tested.rate)
 const need=t(`Avec ${a} arrivée${r.arrivals===1?'':'s'} par jour, il faudrait une capacité minimale de ${m} dossier${minimum.rate===1?'':'s'} par jour.`,
  `With ${a} daily arrival${r.arrivals===1?'':'s'}, the minimum capacity would be ${m} case${minimum.rate===1?'':'s'} per day.`)
 const ordinary=!usual.left
  ?t(`Le rythme habituel de ${u} par jour suffirait.`,`The usual pace of ${u} per day would be enough.`)
  :usual.extra===null
  ?t(`Au rythme habituel de ${u} par jour, la file ne se résorberait pas.`,`At the usual pace of ${u} per day, the queue would never clear.`)
  :t(`Au rythme habituel de ${u} par jour, il faudrait ${n(usual.extra)} jour${usual.extra===1?'':'s'} de travail de plus.`,
   `At the usual pace of ${u} per day, it would take ${n(usual.extra)} extra working day${usual.extra===1?'':'s'}.`)
 const change=latestDay!==null
  ?t(`Pour tenir le délai, il faudrait passer de ${u} à ${v} par jour au plus tard au début de J${latestDay}.`,
   `To meet the deadline, capacity would need to rise from ${u} to ${v} per day by the start of day ${latestDay}.`)
  :tested.left
  ?t(`À ${v} par jour dès J${r.elapsed+1}, il resterait ${n(tested.left)} dossier${tested.left===1?'':'s'} à l’échéance.`,
   `At ${v} per day from day ${r.elapsed+1}, ${n(tested.left)} case${tested.left===1?'':'s'} would remain at the deadline.`)
  :''
 return [need,ordinary,change].filter(Boolean).join(' ')
}
