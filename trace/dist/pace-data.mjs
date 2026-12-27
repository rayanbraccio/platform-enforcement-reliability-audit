import {pace} from './pace.mjs'

// Preserve the original commitment even after testing a different pace.
// Computing both trajectories from source counts avoids drift on edits.
export function readPace(plan){
 const r=pace(plan)
 if(!r.ok)return r
 const initialRate=plan.initialRate??plan.rate
 if(initialRate!==plan.rate){
  const first=pace({...plan,rate:initialRate})
  if(!first.ok)return first
  r.delta=first.delta
  r.rows.forEach((v,i)=>{v.planned=first.rows[i].planned})
 }
 // Maximum queue after the next update that the remaining days can absorb.
 // When the team cannot even cover new arrivals, a zero queue is insufficient.
 if(r.remaining)r.ceiling=r.remaining===1?0:r.rate<r.arrivals?null:(r.rate-r.arrivals)*(r.remaining-1)
 // A single day is a sensitivity check, not an estimate of future demand.
 if(r.elapsed&&r.remaining){
  const incoming=Number(plan.actual.at(-1).arrivals)
  if(incoming!==r.arrivals)r.alternate={
   incoming,needed:incoming+Math.ceil(r.stock/r.remaining),
   forecast:Math.max(0,r.stock+(incoming-r.rate)*r.remaining)
  }
 }
 if(r.remaining>1&&r.rate!==r.processed){
  r.wait=Number.isSafeInteger(plan.wait)&&plan.wait>=0&&plan.wait<=r.remaining?plan.wait:1
 }
 return {...r,initialRate:Number(initialRate)}
}
export function checkpoint(r,lang){
 if(!r.remaining)return ''
 const n=x=>x.toLocaleString(lang)
 const day=r.elapsed+1
 if(r.remaining===1)return lang==='fr'?
  `Dernier jour. Avec ${n(r.arrivals)} arrivée${r.arrivals===1?'':'s'} aujourd’hui, il reste ${n(r.stock+r.arrivals)} dossiers à traiter pour finir.`:
  `Last day. With ${n(r.arrivals)} arrivals today, ${n(r.stock+r.arrivals)} cases need to be completed.`
 if(r.ceiling===null)return lang==='fr'?
  'La cadence testée ne couvre même pas les arrivées prévues. Revoyez la capacité ou le délai.':
  'The proposed pace cannot cover incoming work. Review capacity or timing.'
 return lang==='fr'?
  `Fin de J${day} · ${n(r.ceiling)} en attente au maximum pour tenir le délai ensuite à ${n(r.rate)} par jour, avec ${n(r.arrivals)} arrivée${r.arrivals===1?'':'s'} par jour.`:
  `End of day ${day} · At most ${n(r.ceiling)} open cases to finish at ${n(r.rate)} per day thereafter, assuming ${n(r.arrivals)} daily arrivals.`
}
export function alternativeText(r,lang){
 if(!r.alternate)return ''
 const n=x=>x.toLocaleString(lang)
 const {incoming,forecast,needed}=r.alternate
 return lang==='fr'?
  `Si les arrivées restent au niveau de J${r.elapsed} (${n(incoming)} par jour), le stock à J${r.days} serait de ${n(forecast)} avec une capacité de ${n(r.rate)} par jour. Il faudrait en traiter au moins ${n(needed)} par jour pour finir à temps.`:
  `If arrivals stay at the day ${r.elapsed} level (${n(incoming)} per day), the queue on day ${r.days} would be ${n(forecast)} at a capacity of ${n(r.rate)} per day. Finishing on time would require at least ${n(needed)} per day.`
}
export function fromScenario(s,rate){
 if(!s||s.kind!=='workload')return null
 const {backlog,arrivals,processed,days}=s
 const plan={backlog,arrivals,processed,days,rate:rate??processed,actual:[]}
 return pace(plan).ok?plan:null
}
export function normalPlan(p){
 const r=readPace(p)
 if(!r.ok)return null
 const {backlog,arrivals,processed,days,rate,initialRate}=r
 return {...(p.wait===r.wait&&r.wait!==undefined?{wait:r.wait}:{}),...(p.sample===true?{sample:true}:{}),backlog,arrivals,processed,days,rate,initialRate,
  title:typeof p.title==='string'?p.title.trim().slice(0,90):'',
  actual:p.actual.map(row=>({arrivals:Number(row.arrivals),processed:Number(row.processed)})),
  advice:typeof p.advice==='string'?p.advice.slice(0,2500):''}
}
const key='trace.pace.v1'
export function records(store){
 try{
  const values=JSON.parse((store||localStorage).getItem(key)||'[]')
  if(!Array.isArray(values))return []
  const result=[]
  for(const item of values){
   if(!item||typeof item.id!=='string'||!/^[-a-f0-9]{36}$/.test(item.id)||!Number.isSafeInteger(item.time)||!Number.isFinite(new Date(item.time).getTime()))continue
   const plan=normalPlan(item)
   if(plan)result.push({...plan,id:item.id,time:item.time})
  }
  return result
 }catch{return []}
}
// Reject stale revisions rather than overwriting work from another tab.
export function persist(plan,revision,erase=false,store){
 try{
  const db=store||localStorage,current=JSON.parse(db.getItem(key)||'[]')
  if(!Array.isArray(current))return {error:'storage'}
  if(revision&&!current.some(p=>p?.id===revision.id&&p.time===revision.time))return {error:'stale'}
  const rest=revision?current.filter(p=>p?.id!==revision.id):current
  if(erase){
   if(!revision)return {error:'stale'}
   db.setItem(key,JSON.stringify(rest))
   return {deleted:true}
  }
  const clean=normalPlan(plan)
  if(!clean)return {error:'invalid'}
  const next={...clean,id:revision?.id||crypto.randomUUID(),time:Math.max(Date.now(),(revision?.time||0)+1)}
  db.setItem(key,JSON.stringify([next,...rest]))
  return next
 }catch{return {error:'storage'}}
}
export function forecastChart(r,t,n){
 const max=Math.max(1,...r.rows.flatMap(d=>[d.actual,d.planned,d.projected]))
 const x=day=>+(8+day/r.days*604).toFixed(2),y=count=>+(157-count/max*146).toFixed(2)
 const path=key=>r.rows.filter(d=>d[key]!==null).map(d=>x(d.day)+','+y(d[key])).join(' ')
 const dot=(key,day)=>`<circle cx="${x(day)}" cy="${y(r.rows[day][key])}" r="5.5" class="${key}17"/>`
 const day=t('J','D')
 return `<div class="plot17">
 <div class="key17"><span>${t('Plan initial','Initial plan')}</span><span>${t('Stock réel','Actual queue')}</span>${r.remaining?`<span>${t('Projection','Projection')}</span>`:''}</div>
 <div class="curve17"><div><span>${n(max)}</span><span>0</span></div>
 <div><svg viewBox="0 0 620 165" preserveAspectRatio="none" role="img" aria-label="${t('Stock restant par jour. Départ','Daily queue. Start')} ${n(r.backlog)}, ${day}${r.elapsed} · ${n(r.stock)}, ${day}${r.days} · ${n(r.forecast)}">
 ${[11,60,109,157].map(j=>`<path d="M8 ${j}H612" class="grid17"/>`).join('')}
 <path class="grid17" d="M${x(r.elapsed)} 7V158" stroke-dasharray="3 4"/>
 <polyline class="planned17" points="${path('planned')}"/>
 ${r.remaining?`<polyline class="projected17" points="${path('projected')}"/>${dot('projected',r.days)}`:''}
 <polyline class="actual17" points="${path('actual')}"/>${dot('actual',r.elapsed)}
 </svg>
 <div class="days17"><span>${day}0</span>${r.elapsed/r.days>.15&&r.elapsed/r.days<.85?`<b style="left:${r.elapsed/r.days*100}%">${day}${r.elapsed}</b>`:''}<span>${day}${r.days}</span></div></div></div></div>`
}
