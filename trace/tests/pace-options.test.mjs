import test from 'node:test'
import assert from 'node:assert/strict'
import {readPace} from '../dist/pace-data.mjs'
import {options,optionText,delayOption} from '../dist/pace-options.mjs'

const read=patch=>readPace({backlog:120,processed:30,arrivals:20,days:5,rate:50,actual:[],...patch})

test('A later start changes the minimum and the queue at the deadline',()=>{
 const r=Object.freeze(read())
 assert.deepEqual(options(r),{
  usual:{rate:30,left:70,extra:7},tested:{rate:50,left:0,extra:0},minimum:{rate:44,left:0,extra:0},
  maxWait:1,latestDay:2,afterOne:{stock:110,needed:48,left:0}
 })
 assert.deepEqual(delayOption(r,0),{stock:120,needed:44,left:0})
 assert.deepEqual(delayOption(r,2),{stock:100,needed:54,left:10})
 assert.deepEqual(delayOption(r,5),{stock:70,needed:null,left:70})
 assert.match(optionText(r),/7 jours de travail de plus.*J2/)
 assert.match(optionText(r,'en'),/7 extra working days.*start of day 2/)
})

test('The latest switch uses the last recorded stock and an absolute day number',()=>{
 const r=read({initialRate:44,actual:[{arrivals:26,processed:35}]})
 const o=options(r)
 assert.equal(r.stock,111)
 assert.equal(o.minimum.rate,48)
 assert.equal(o.usual.extra,8)
 assert.equal(o.maxWait,0)
 assert.equal(o.latestDay,2)
 assert.deepEqual(o.afterOne,{stock:101,needed:54,left:11})
 const delayed=read({initialRate:44,rate:60,actual:[{arrivals:26,processed:35}]})
 assert.equal(options(delayed).latestDay,3)
})

test('Finite catch-up rounds up, zero or negative net capacity never catches up',()=>{
 const r=read({backlog:121,processed:20,rate:40})
 const o=options(r)
 assert.deepEqual(o.tested,{rate:40,left:21,extra:2})
 assert.deepEqual(o.usual,{rate:20,left:121,extra:null})
 assert.equal(o.maxWait,null)
 assert.equal(o.latestDay,null)
 assert.match(optionText(r),/ne se résorberait pas.*21 dossiers/)
 assert.match(optionText(r,'en'),/never clear.*21 cases/)
 assert.equal(options(read({processed:19,rate:18})).tested.extra,null)
})

test('A slower test cannot carry surplus capacity from the usual pace forward',()=>{
 const r=read({backlog:2,arrivals:5,processed:10,rate:4,days:3})
 const o=options(r)
 assert.equal(o.maxWait,3)
 assert.equal(o.latestDay,null)
 assert.deepEqual(o.afterOne,{stock:0,needed:5,left:2})
 assert.equal(o.usual.extra,0)
 assert.equal(o.tested.extra,null)
 assert.match(optionText(r),/suffirait.*5 dossiers/)
})

test('An empty observed queue still requires covering each new day of intake',()=>{
 const actual=[{arrivals:0,processed:120}]
 const r=read({actual,rate:20,processed:19})
 assert.equal(r.stock,0)
 const o=options(r)
 assert.equal(o.maxWait,0)
 assert.equal(o.latestDay,2)
 assert.equal(o.minimum.rate,20)
 assert.equal(o.afterOne.left,1)
 const zero=options(read({actual,rate:0,processed:0,arrivals:0}))
 assert.equal(zero.minimum.rate,0)
 assert.equal(zero.usual.extra,0)
 assert.equal(zero.latestDay,null)
 assert.equal(zero.maxWait,4)
})

test('Last day, completed or invalid plans, and invalid deferrals',()=>{
 const r=read({backlog:1,processed:0,arrivals:0,rate:1,days:1})
 assert.deepEqual(options(r).afterOne,{stock:1,needed:null,left:1})
 assert.match(optionText(r),/1 dossier par jour/)
 assert.match(optionText(r,'en'),/1 case per day/)
 for(const bad of [undefined,null,{},read({days:0}),read({days:1,actual:[{arrivals:0,processed:5}]}),
    {...r,remaining:2},{...r,stock:NaN},{...r,rate:-1},{...r,arrivals:'2'}]){
  assert.equal(options(bad),null)
  assert.equal(delayOption(bad,0),null)
  assert.equal(optionText(bad),'')
 }
 for(const days of [-1,0.5,2,'1',NaN,null])assert.equal(delayOption(r,days),null)
})

test('Required rates larger than the input limit and long extensions stay exact',()=>{
 const actual=Array.from({length:364},()=>({arrivals:1e9,processed:0}))
 const r=read({days:365,backlog:1e9,arrivals:1e9-1,processed:1e9,rate:1e9,actual})
 const o=options(r)
 assert.equal(o.minimum.rate,366e9-1)
 assert.equal(o.usual.extra,365e9-1)
 assert.equal(o.afterOne.needed,null)
})

test('All deferrals agree with daily simulation on a grid of small workloads',()=>{
 for(let days=1;days<=6;days++)for(let backlog=1;backlog<=8;backlog++)
 for(let arrivals=0;arrivals<=3;arrivals++)for(let processed=0;processed<=6;processed++)for(let rate=0;rate<=6;rate++){
  const r=read({days,backlog,arrivals,processed,rate}),o=options(r)
  let last=null
  for(let wait=0;wait<=days;wait++){
   let stock=backlog
   for(let d=0;d<days;d++)stock=Math.max(0,stock+arrivals-(d<wait?processed:rate))
   assert.equal(delayOption(r,wait).left,stock)
   if(!stock)last=wait
  }
  assert.equal(o.tested.left,r.forecast)
  assert.equal(o.minimum.rate,r.needed)
  assert.equal(o.maxWait,last)
  assert.equal(o.latestDay,last===null||last===days?null:last+1)
 }
})

import {paceRequest} from '../dist/pace-advice.mjs'
import {normalPlan} from '../dist/pace-data.mjs'
import {paceReport} from '../dist/pace-report.mjs'
import {optionPanel,waitText} from '../dist/pace-view.mjs'

for(const lang of ['fr','en'])test(lang+' the chosen delay travels from the simulation to the report and AI preview, never changing the initial plan',()=>{
 const sample={backlog:120,processed:30,arrivals:20,days:5,rate:48,initialRate:44,actual:[{arrivals:26,processed:35}],title:'PRIVATE'}
 for(const [wait,needed,left] of [[0,48,0],[1,54,17],[2,66,35],[3,101,53],[4,null,71]]){
  const plan=normalPlan({...sample,wait})
  const r=readPace(plan),out=paceReport(plan,r,lang),request=paceRequest(r,lang)
  assert.equal(plan.initialRate,44)
  assert.equal(r.wait,wait)
  assert.equal(r.forecast,0)
  assert.equal(r.delta,15)
  assert.equal(delayOption(r,wait).needed,needed)
  const label=waitText(r,wait,lang)
  assert.ok(optionPanel(r,lang,()=>'' ).includes(label))
  assert.ok(out.sections.some(s=>s.body===label))
  assert.ok(request.proof.includes('· '+left+'\n'))
  assert.doesNotMatch(JSON.stringify(request),/PRIVATE|undefined|NaN|null/)
  if(needed!==null)assert.ok(request.proof.includes('· '+needed+'\n'))
 }
 assert.equal(readPace({...sample,wait:999}).wait,1)
 assert.equal(readPace({...sample,days:2,wait:1}).wait,undefined)
})
