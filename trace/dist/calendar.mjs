// An appointment is a wall-clock time in a named zone. Steps are calendar
// days, never 24-hour increments from an instant. The module also runs on Workers.
const DAY=86400000,MINUTE=60000
const pad=n=>String(n).padStart(2,'0')
const site='https://trace.nurturingravioli64.chatgpt.site/'
const validDay=s=>typeof s==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
export const scheduled=r=>['daily','weekly'].includes(r?.cadence)&&validDay(r.next)
export const validTime=s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)
export const localZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
const formatters=new Map()
function clock(zone){
 if(!formatters.has(zone)){
  if(typeof zone!=='string'||zone.length>80||!/^[A-Za-z][A-Za-z0-9_+./-]*$/.test(zone))throw Error('zone')
  const format=new Intl.DateTimeFormat('en-GB',{timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  if(formatters.size>=64)formatters.clear()
  formatters.set(zone,format)
 }
 return formatters.get(zone)
}
export function validZone(zone){
 try{return !!clock(zone)}catch{return false}
}
export function zonedClock(now,zone=localZone()){
 const parts={}
 for(const {type,value} of clock(zone).formatToParts(now))if(type!=='literal')parts[type]=value
 return {day:parts.year+'-'+parts.month+'-'+parts.day,time:parts.hour+':'+parts.minute}
}
export const reviewClock=r=>({time:r?.time??'09:00',zone:r?.zone??localZone()})
const nominal=(day,time)=>Date.parse(day+'T'+time+':00Z')
function offsetAt(instant,zone){
 const minute=Math.floor(instant/MINUTE)*MINUTE
 const {day,time}=zonedClock(minute,zone)
 return (nominal(day,time)-minute)/MINUTE
}
function instantOn(day,time,zone){
 const utc=nominal(day,time)
 // Look on both sides of any offset change. If a time repeats, RFC 5545
 // selects its first instance. A nonexistent recurrence is omitted.
 const offsets=new Set([offsetAt(utc-DAY,zone),offsetAt(utc+DAY,zone)])
 let earliest=Infinity
 for(const offset of offsets){
  const instant=utc-offset*MINUTE
  if(offsetAt(instant,zone)===offset)earliest=Math.min(instant,earliest)
 }
 return Number.isFinite(earliest)?earliest:null
}
export function nextReviewTime(review,now=new Date()){
 if(!scheduled(review)||!Number.isFinite(+now))return null
 const {time,zone}=reviewClock(review)
 if(!validTime(time)||!validZone(zone))return null
 const initial=nominal(review.next,time),step=DAY*(review.cadence==='daily'?1:7)
 const today=nominal(zonedClock(now,zone).day,time)
 let day=initial+Math.max(0,Math.floor((today-initial)/step))*step
 for(let i=0;i<5;i++,day+=step){
  const date=new Date(day).toISOString().slice(0,10)
  if(!validDay(date))return null
  const at=instantOn(date,time,zone)
  if(at!==null&&at>+now)return at
 }
 return null
}
export function dueNow(review,now=new Date()){
 if(!scheduled(review))return false
 const {zone,time}=reviewClock(review)
 if(!validTime(time)||!validZone(zone))return false
 const here=zonedClock(now,zone)
 if(here.day!==review.next)return here.day>review.next
 const at=instantOn(here.day,time,zone)
 // If the device skips the requested minute in a DST gap, flag the pending
 // review as soon as the local clock passes it, without completing the task.
 return at===null?here.time>=time:+now>=at
}
export function advance(r,today){
 if(!scheduled(r))return null
 if(today===undefined){
  const {zone}=reviewClock(r)
  if(!validZone(zone))return null
  today=zonedClock(new Date(),zone).day
 }
 if(!validDay(today)||today<r.next)return null
 const step=DAY*(r.cadence==='daily'?1:7),start=nominal(r.next,'00:00')
 const next=new Date(start+(1+Math.floor((nominal(today,'00:00')-start)/step))*step).toISOString().slice(0,10)
 return validDay(next)?next:null
}

const text=s=>String(s).replace(/[\x00-\x1f\x7f]/g,' ').replace(/[\\,;]/g,c=>'\\'+c)
function fold(line){
 let bytes=0,out=''
 const encoder=new TextEncoder()
 for(const char of line){
  const n=encoder.encode(char).length
  if(bytes+n>75){out+='\r\n ';bytes=1}
  out+=char;bytes+=n
 }
 return out
}
const compact=instant=>new Date(instant).toISOString().replace(/[-:]/g,'').slice(0,15)
const stamp=({day,time})=>compact(nominal(day,time))
const tzOffset=m=>(m<0?'-':'+')+pad(Math.floor(Math.abs(m)/60))+pad(Math.abs(m)%60)
function observance(entries,kind,from,to){
 const first=entries[0]
 const lines=['BEGIN:'+kind,'DTSTART:'+compact(first),'TZOFFSETFROM:'+tzOffset(from),'TZOFFSETTO:'+tzOffset(to)]
 if(entries.length>1){
  // Use a perpetual annual rule only for verified stable DST schedules.
  // Irregular calendars receive the actual transition dates known to Intl.
  const patterns=entries.map(ms=>{
   const d=new Date(ms),month=d.getUTCMonth()
   const last=new Date(ms+7*DAY).getUTCMonth()!==month
   const ordinal=last?-1:Math.ceil(d.getUTCDate()/7)
   return 'BYMONTH='+(month+1)+';BYDAY='+ordinal+['SU','MO','TU','WE','TH','FR','SA'][d.getUTCDay()]
  })
  const stable=entries.length>=10&&entries.every((ms,i)=>patterns[i]===patterns[0]&&ms%DAY===first%DAY&&new Date(ms).getUTCFullYear()===new Date(first).getUTCFullYear()+i)
  lines.push(stable?'RRULE:FREQ=YEARLY;'+patterns[0]:'RDATE:'+entries.slice(1).map(compact).join(','))
 }
 return [...lines,'END:'+kind]
}
// Include VTIMEZONE for readers with no IANA database. Transition dates use
// the previous UTC offset, including non-hour DST changes such as Lord Howe.
function timezone(zone,year){
 const start=Date.UTC(year-1,0,1),end=Date.UTC(Math.min(year+15,9999),0,1)
 let from=offsetAt(start,zone)
 const groups=new Map(),initial=from
 for(let sample=start+7*DAY;sample<=end;sample+=7*DAY){
  const to=offsetAt(sample,zone)
  if(from===to)continue
  let left=sample-7*DAY,right=sample
  while(right-left>MINUTE){
   const mid=left+Math.floor((right-left)/MINUTE/2)*MINUTE
   if(offsetAt(mid,zone)===from)left=mid
   else right=mid
  }
  const key=from+'_'+to
  if(!groups.has(key))groups.set(key,{from,to,entries:[]})
  groups.get(key).entries.push(right+from*MINUTE)
  from=to
 }
 const result=['BEGIN:VTIMEZONE','TZID:'+zone]
 if(!groups.size)result.push(...observance([start],'STANDARD',initial,initial))
 for(const g of groups.values())result.push(...observance(g.entries,g.to>g.from?'DAYLIGHT':'STANDARD',g.from,g.to))
 result.push('END:VTIMEZONE')
 return result
}
function event(p,lang,now,includeName){
 if(!p||!/^[a-zA-Z0-9_-]{8,80}$/.test(p.id))return null
 const at=nextReviewTime(p.review,now)
 if(at===null)return null
 const {zone}=reviewClock(p.review),from=zonedClock(at,zone)
 const caption=lang==='fr'?'Contrôle Trace':'Trace review'
 const title=caption+(includeName&&p.data?.name?' · '+p.data.name:'')
 const back=site+'?lang='+(lang==='fr'?'fr':'en')+'&view=routines'
 const start=stamp(from),stop=zonedClock(at+15*MINUTE,zone)
 // At the autumn clock change, a later instant can have an earlier wall time.
 const end=stamp(stop)>start?stamp(stop):compact(nominal(from.day,from.time)+15*MINUTE)
 return {caption,title,back,start,end,zone,freq:p.review.cadence.toUpperCase()}
}
export function googleCalendar(p,lang='fr',now=new Date(),includeName=false){
 const e=event(p,lang,now,includeName)
 if(!e)return null
 const link=new URL('https://calendar.google.com/calendar/render')
 link.search=new URLSearchParams({action:'TEMPLATE',text:e.title,dates:e.start+'/'+e.end,ctz:e.zone,recur:'RRULE:FREQ='+e.freq,details:e.back,trp:'false'})
 return link.href
}
export function calendar(p,lang='fr',now=new Date(),includeName=true){
 const e=event(p,lang,now,includeName)
 if(!e)return null
 const utc=e.zone==='UTC'
 const sequence=Number.isSafeInteger(p.version)&&p.version>=0?Math.min(p.version,2147483647):0
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Trace//Reviews//EN','CALSCALE:GREGORIAN',
  ...(utc?[]:timezone(e.zone,+e.start.slice(0,4))),
  'BEGIN:VEVENT','UID:review-'+p.id+'@trace.nurturingravioli64.chatgpt.site','SEQUENCE:'+sequence,
  'DTSTAMP:'+compact(now)+'Z',
  utc?'DTSTART:'+e.start+'Z':'DTSTART;TZID='+e.zone+':'+e.start,
  'DURATION:PT15M','RRULE:FREQ='+e.freq,'TRANSP:TRANSPARENT','CLASS:PRIVATE',
  'SUMMARY:'+text(e.title),'URL:'+e.back,'DESCRIPTION:'+text(e.back),
  'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+e.caption,'TRIGGER:PT0S',
  'END:VALARM','END:VEVENT','END:VCALENDAR',''
 ].map(fold).join('\r\n')
}
