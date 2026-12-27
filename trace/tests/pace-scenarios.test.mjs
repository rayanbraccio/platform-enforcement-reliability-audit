import test from 'node:test'
import assert from 'node:assert/strict'
import {readPace,normalPlan,checkpoint} from '../dist/pace-data.mjs'
import {paceRequest,paceAdvice} from '../dist/pace-advice.mjs'
import {paceReport} from '../dist/pace-report.mjs'
import {input} from '../api/assistant.mjs'

const p={title:'Names stay local',backlog:120,processed:30,days:5,arrivals:20,rate:48,initialRate:44,actual:[{arrivals:26,processed:35}]}
test('An intake spike can change feasibility without changing the saved baseline',()=>{
 const r=readPace(p)
 assert.equal(r.forecast,0)
 assert.equal(r.delta,15)
 assert.deepEqual(r.alternate,{incoming:26,forecast:23,needed:54})
 const higher=readPace({...p,rate:54})
 assert.equal(higher.alternate.forecast,0)
 assert.equal(higher.initialRate,44)
 assert.equal(higher.arrivals,20)
 assert.equal(higher.delta,15)
 assert.equal(normalPlan({...p,sample:true}).sample,true)
})
test('Recheck only the latest day. A matching intake or closed period disables the alternative',()=>{
 const equal=readPace({...p,actual:[...p.actual,{arrivals:20,processed:37}]})
 const closed=readPace({...p,days:1})
 for(const r of [equal,closed,readPace({...p,actual:[]})]){
  assert.equal(r.alternate,undefined)
  assert.doesNotMatch(paceRequest(r,'en').proof,/Alternative/)
 }
 const slower=readPace({...p,actual:[...p.actual,{arrivals:0,processed:37}]})
 assert.deepEqual(slower.alternate,{incoming:0,forecast:0,needed:25})
})
test('The model only sees aggregate scenario results, and the exported review names the assumption',()=>{
 const r=readPace(p)
 for(const lang of ['fr','en']){
  const data=paceRequest(r,lang)
  assert.match(data.proof,/· 23\n/)
  assert.match(data.proof,/· 54$/)
  assert.ok(input(data))
  assert.doesNotMatch(JSON.stringify(data),/Names stay local|\b26\b|\b35\b/)
  assert.ok(paceReport(p,r,lang).sections.some(s=>/26.*23.*54/.test(s.body)))
 }
})

test('The next-day threshold is the exact last feasible stock assuming a constant rate thereafter',()=>{
 for(const rate of [20,30,44,48,54]){
  const r=readPace({...p,rate})
  for(const gap of [0,1]){
   const today=r.stock+20-r.ceiling-gap
   const next=readPace({...p,rate,actual:[...p.actual,{arrivals:20,processed:today}]})
   assert.equal(next.forecast,gap)
  }
 }
 const r=readPace(p)
 assert.equal(r.ceiling,84)
 assert.match(checkpoint(r,'fr'),/Fin de J2 · 84/)
 assert.match(paceRequest(r,'fr').proof,/prochain relevé.*84/)
 assert.match(paceRequest(r,'fr').question,/ponctuel/)
 assert.equal(paceAdvice('Le risque a-t-il changé ? Vérifiez la cible d’absence.'),'')
})
test('Insufficient rate, last workday and closed period have separate guidance',()=>{
 const slow=readPace({...p,rate:15})
 assert.equal(slow.ceiling,null)
 assert.match(checkpoint(slow,'en'),/cannot cover/)
 const last=readPace({...p,days:2,rate:0})
 assert.equal(last.ceiling,0)
 assert.match(checkpoint(last,'fr'),/131/)
 assert.equal(checkpoint(readPace({...p,days:1}),'en'),'')
})
