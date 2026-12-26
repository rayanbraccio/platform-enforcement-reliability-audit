import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,calendar,status} from '../dist/routines.mjs'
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
 const s=calendar(p,'fr',new Date('2026-03-10T09:10:12.000Z'))
 assert.match(s,/DTSTAMP:20260310T091012Z\r\nDTSTART;VALUE=DATE:20260322\r\nRRULE:FREQ=WEEKLY/)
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
