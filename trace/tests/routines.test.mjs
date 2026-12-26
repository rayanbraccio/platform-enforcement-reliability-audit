import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,calendar,status} from '../dist/routines.mjs'
import {googleCalendar,validTime,validZone,nextReviewTime,dueNow,zonedClock} from '../dist/calendar.mjs'
const p={id:'123456789',review:{cadence:'weekly',next:'2026-03-22',threshold:75},history:[{},{}],
 data:{name:'Étude ; Réunion, équipe\nDESCRIPTION:indésirable '+('é'.repeat(60)),
 actions:[{status:'done',due:'2026-03-20'},{status:'todo',due:'2026-03-21'}]}}

test('Review schedules preserve the chosen weekday across DST and skipped runs',()=>{
 assert.equal(advance(p.review,'2026-03-29'),'2026-04-05')
 assert.equal(advance(p.review,'2026-04-03'),'2026-04-05')
 assert.equal(advance(p.review,'2026-03-21'),null)
 assert.equal(advance({...p.review,cadence:'off'},'2026-04-01'),null)
 assert.equal(advance({...p.review,cadence:'daily'},'2028-02-28'),'2028-02-29')
})
test('Project reminders separate late actions from due schedules and unconfirmed rates',()=>{
 const s=status(p,'2026-03-22',()=>({total:18,closed:12,open:4,unknown:2}))
 assert.equal(s.rate,'uncertain');assert.equal(s.late,1);assert.equal(s.due,true)
 assert.equal(status(p,'2026-03-21',()=>({total:18,closed:13,open:5,unknown:0})).rate,'below')
 assert.equal(status(p,'2026-03-21',()=>({total:18,closed:14,open:3,unknown:1})).alert,false)
 assert.equal(status({...p,history:[]},'2026-03-22').rate,'empty')
 assert.equal(status({...p,review:null},'2026-03-22').due,false)
})
test('Recurring calendar files fold UTF-8 lines and escape project names',()=>{
 const s=calendar({...p,review:{...p.review,zone:'UTC'}},'fr',new Date('2026-03-10T09:10:12.000Z'))
 assert.match(s,/DTSTAMP:20260310T091012Z\r\nDTSTART:20260322T090000Z\r\nDURATION:PT15M\r\nRRULE:FREQ=WEEKLY/)
 assert.doesNotMatch(s,/\r\nDESCRIPTION:indésirable/)
 assert.match(s,/Étude \\; Réunion\\, équipe/)
 assert.ok(s.split('\r\n').every(l=>Buffer.byteLength(l,'utf8')<=75))
 assert.equal(calendar({...p,review:{cadence:'off'}}),null)
})
test('A missing ID remains unknown, even when every task is complete',()=>{
 const first={labels:[['open','open']],rows:[['A',0,2],['B',0,3]]}
 const last={labels:[['closed','closed']],rows:[['A',0,2]]}
 const source={...p,data:{actions:[]},history:[first,last]}
 assert.equal(status(source,'2026-03-21').rate,'uncertain')
 assert.equal(status({...source,history:[first]},'2026-03-21').rate,'empty')
})

const inParis={...p.review,time:'09:45',zone:'Europe/Paris'}
const dueProject={...p,version:21,review:inParis}
const from=instant=>new Date(instant)
const next=(r,at)=>new Date(nextReviewTime(r,from(at))).toISOString()
test('An overdue review keeps its weekday and wall time, including across clock changes',()=>{
 assert.equal(next(inParis,'2026-03-22T08:44:00Z'),'2026-03-22T08:45:00.000Z')
 assert.equal(next(inParis,'2026-03-22T08:45:00Z'),'2026-03-29T07:45:00.000Z')
 assert.equal(next(inParis,'2026-10-24T11:40:00Z'),'2026-10-25T08:45:00.000Z')
 assert.equal(next({...inParis,zone:'America/New_York'},'2026-11-01T10:00:00Z'),'2026-11-01T14:45:00.000Z')
 assert.equal(next({...inParis,zone:'Asia/Kathmandu',cadence:'daily'},'2026-03-22T04:30:00Z'),'2026-03-23T04:00:00.000Z')
 assert.equal(next({...inParis,zone:'Pacific/Auckland',time:'00:05'},'2026-03-21T11:04:00Z'),'2026-03-21T11:05:00.000Z')
 assert.equal(next({...inParis,time:'02:45',cadence:'daily'},'2026-03-29T00:05:00Z'),'2026-03-30T00:45:00.000Z')
 assert.equal(next({...inParis,time:'02:45'},'2026-10-24T03:05:00Z'),'2026-10-25T00:45:00.000Z')
 assert.equal(next({...inParis,time:'02:45'},'2026-10-25T00:46:00Z'),'2026-11-01T01:45:00.000Z')
})
test('On-page review alerts wait for the local time and never reset during a repeated hour',()=>{
 assert.equal(dueNow(inParis,from('2026-03-22T08:44:59Z')),false)
 assert.equal(dueNow(inParis,from('2026-03-22T08:45:00Z')),true)
 assert.equal(status(dueProject,from('2026-03-22T08:44:59Z'),()=>null).due,false)
 assert.equal(status(dueProject,from('2026-03-22T08:45:00Z'),()=>null).due,true)
 assert.equal(dueNow({...inParis,next:'2026-10-25',time:'02:45'},from('2026-10-25T01:05:00Z')),true)
 assert.equal(dueNow({...inParis,next:'2026-03-29',time:'02:45'},from('2026-03-29T01:00:00Z')),true)
 assert.deepEqual(zonedClock(from('2026-03-28T23:15Z'),'Europe/Paris'),{day:'2026-03-29',time:'00:15'})
})
test('ICS carries a real local alarm, a private event, stable identity, timezone rules and no project data by default in the UI',()=>{
 const first=calendar(dueProject,'en',from('2026-03-22T09:00:00Z'),false)
 const second=calendar({...dueProject,version:22},'en',from('2026-03-29T09:00:00Z'),false)
 assert.equal(first.match(/^UID:.+/m)[0],second.match(/^UID:.+/m)[0])
 assert.match(first,/SEQUENCE:21/)
 assert.match(second,/SEQUENCE:22/)
 assert.match(first,/BEGIN:VTIMEZONE\r\nTZID:Europe\/Paris/)
 assert.match(first,/RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU/)
 assert.match(first,/RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU/)
 assert.match(first,/DTSTART;TZID=Europe\/Paris:20260329T094500/)
 assert.match(first,/CLASS:PRIVATE/)
 assert.match(first,/RRULE:FREQ=WEEKLY/)
 assert.match(first,/BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Trace review\r\nTRIGGER:PT0S\r\nEND:VALARM/)
 assert.match(first.replaceAll('\r\n ',''),/view=routines/)
 assert.doesNotMatch(first,/Étude|indésirable|[Aa][Tt][Tt][Ee][Nn][Dd][Ee][Ee]:/)
 assert.ok(first.split('\r\n').every(l=>Buffer.byteLength(l,'utf8')<=75))
 assert.match(calendar({...p,review:{...inParis,zone:'Asia/Kathmandu'}},'en',from('2026-03-20T08:00:00Z')),/TZOFFSETTO:\+0545/)
})
test('Google Calendar only receives a generic event unless the project title is explicitly selected',()=>{
 const now=from('2026-03-21T09:15:00Z')
 const link=new URL(googleCalendar(dueProject,'en',now))
 assert.equal(link.origin,'https://calendar.google.com')
 assert.equal(link.searchParams.get('text'),'Trace review')
 assert.equal(link.searchParams.get('action'),'TEMPLATE')
 assert.equal(link.searchParams.get('dates'),'20260322T094500/20260322T100000')
 assert.equal(link.searchParams.get('ctz'),'Europe/Paris')
 assert.equal(link.searchParams.get('recur'),'RRULE:FREQ=WEEKLY')
 assert.ok(!link.href.includes(p.id))
 assert.ok(!link.searchParams.has('add'))
 const named=new URL(googleCalendar({...dueProject,data:{name:'A + B & Équipe'},review:{...inParis,time:'23:55',cadence:'daily'}},'fr',now,true))
 assert.equal(named.searchParams.get('text'),'Contrôle Trace · A + B & Équipe')
 assert.equal(named.searchParams.get('dates'),'20260322T235500/20260323T001000')
 assert.equal(named.searchParams.get('recur'),'RRULE:FREQ=DAILY')
})
test('Reject malformed or disabled reminders and invalid calendar metadata',()=>{
 for(const z of ['Europe/Paris\r\nATTENDEE:x','Mars/Olympus','UTC;TZID=Bad','+05:30',''])assert.equal(validZone(z),false)
 for(const h of ['9:30','25:00','23:60','00:000','09:00\nRRULE:DAILY'])assert.equal(validTime(h),false)
 for(const diff of [{cadence:'off'},{time:'32:00'},{zone:'No/Zone'},{next:'2026-02-31'},{cadence:'monthly'}]){
  const review={...inParis,...diff}
  assert.equal(nextReviewTime(review),null)
  assert.equal(googleCalendar({...p,review}),null)
  assert.equal(calendar({...p,review}),null)
 }
 assert.equal(calendar({...dueProject,id:'x\r\nSECRET:123'}),null)
})
