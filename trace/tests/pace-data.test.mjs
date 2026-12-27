import test from 'node:test'
import assert from 'node:assert/strict'
import {readPace,fromScenario,normalPlan,records,persist,forecastChart} from '../dist/pace-data.mjs'

const initial={backlog:120,arrivals:20,processed:30,days:5,rate:44,actual:[]}
const observed={...initial,actual:[{arrivals:26,processed:35}]}
const fr=(a,b)=>a,en=(a,b)=>b
const store=()=>{
 const values=new Map()
 return {
  getItem:key=>values.get(key)??null,
  setItem:(key,value)=>values.set(key,value)
 }
}

test('Changing the pace revises projections but preserves the initial commitment and observed gap',()=>{
 const old=readPace(observed)
 const changed=readPace({...observed,initialRate:'44',rate:'48'})
 assert.equal(changed.initialRate,44)
 assert.equal(changed.rate,48)
 assert.equal(changed.delta,15)
 assert.equal(changed.delta,old.delta)
 assert.equal(changed.baseline,70)
 assert.equal(changed.forecast,0)
 assert.equal(old.forecast,15)
 assert.deepEqual(changed.rows.map(row=>row.planned),[120,96,72,48,24,0])
 assert.deepEqual(changed.rows.map(row=>row.projected),[null,111,83,55,27,0])
 const revised=readPace({...observed,initialRate:changed.initialRate,rate:39})
 assert.equal(revised.rows[2].planned,72)
 assert.equal(revised.forecast,35)
 assert.equal(revised.delta,15)
 assert.equal(readPace({...observed,initialRate:0,rate:50}).delta,-29)
 assert.deepEqual(readPace({...observed,initialRate:'-2'}),{ok:false,code:'invalid'})
})

test('Only explicit workload scenarios are carried over, without copying private notes or old observations',()=>{
 const scenario={...observed,kind:'workload',question:'private'}
 assert.deepEqual(fromScenario(scenario,44),initial)
 assert.deepEqual(fromScenario(scenario),{...initial,rate:30})
 assert.equal(fromScenario(scenario,0).rate,0)
 for(const bad of [null,{},initial,{...scenario,kind:'mix'},{...scenario,days:null},{...scenario,days:366}]){
  assert.equal(fromScenario(bad),null)
 }
 for(const bad of [-1,'',1.2])assert.equal(fromScenario(scenario,bad),null)
})

test('Normalization limits text, whitelists fields and converts counts to numbers without retaining source rows',()=>{
 const raw={...initial,rate:'48',initialRate:'44',arrivals:'20',title:'  '+'A'.repeat(120)+'  ',
  advice:'B'.repeat(3000),question:'private',proof:'private',id:'bad',time:9,
  actual:[{arrivals:'26',processed:'35',memo:'private'}]}
 const clean=normalPlan(raw)
 assert.deepEqual(clean,{...observed,rate:48,initialRate:44,title:'A'.repeat(90),advice:'B'.repeat(2500)})
 raw.actual[0].arrivals=200
 assert.equal(clean.actual[0].arrivals,26)
 assert.deepEqual(normalPlan({...initial,title:5,advice:{}}),{...initial,initialRate:44,title:'',advice:''})
 assert.equal(normalPlan({...observed,actual:[{arrivals:0,processed:121}]}),null)
})

test('A later edit keeps the ID, moves the plan first and prevents stale saves or stale deletion',()=>{
 const db=store()
 const create=p=>persist(p,null,false,db)
 const a=create({...initial,title:'  Support Nord  ',history:'private'})
 const b=create({...initial,title:'Sud'})
 assert.notEqual(a.id,b.id)
 assert.equal(a.title,'Support Nord')
 assert.deepEqual(records(db),[b,a])
 const updated=persist({...observed,initialRate:a.initialRate,rate:48},a,false,db)
 assert.equal(updated.id,a.id)
 assert.ok(updated.time>a.time)
 assert.deepEqual(records(db),[updated,b])
 assert.equal(readPace(records(db)[0]).delta,15)
 for(const erase of [false,true])assert.deepEqual(persist(initial,a,erase,db),{error:'stale'})
 assert.deepEqual(persist(null,null,true,db),{error:'stale'})
 assert.deepEqual(persist({...initial,days:0},updated,false,db),{error:'invalid'})
 assert.deepEqual(records(db),[updated,b])
 assert.deepEqual(persist(null,updated,true,db),{deleted:true})
 assert.deepEqual(records(db),[b])
 assert.deepEqual(persist(initial,updated,false,db),{error:'stale'})
})

test('Damaged records are ignored on read and an invalid storage container is never overwritten',()=>{
 const db=store()
 const good=persist(initial,null,false,db)
 const mixed=[null,{},good,{...good,id:'not-an-id'},{...good,time:'1'},
  {...good,time:Number.MAX_SAFE_INTEGER},{...good,backlog:-1},{...good,actual:[null]}]
 assert.deepEqual(records({getItem:()=>JSON.stringify(mixed)}),[good])
 for(const value of ['bad JSON','null','{}']){
  let written=false
  const broken={getItem:()=>value,setItem:()=>{written=true}}
  assert.deepEqual(records(broken),[])
  assert.deepEqual(persist(initial,null,false,broken),{error:'storage'})
  assert.equal(written,false)
 }
})

test('Denied reads and quota failures do not produce a false save or erase confirmation',()=>{
 const blocked={getItem(){throw Error('disabled')}}
 assert.deepEqual(records(blocked),[])
 assert.deepEqual(persist(initial,null,false,blocked),{error:'storage'})
 const db=store()
 const saved=persist(initial,null,false,db)
 db.setItem=()=>{throw Error('quota')}
 for(const erase of [false,true])assert.deepEqual(persist(observed,saved,erase,db),{error:'storage'})
 assert.deepEqual(records(db),[saved])
})

test('The chart marks the handoff between actual and projected work, with accessible labels in both languages',()=>{
 const r=readPace({...observed,initialRate:44,rate:48})
 const html=forecastChart(r,fr,String)
 assert.match(html,/role="img" aria-label="Stock restant par jour.*120, J1 · 111, J5 · 0"/)
 const points=key=>html.match(new RegExp('<polyline class="'+key+'17" points="([^"]+)"'))[1].split(' ')
 assert.equal(points('planned').length,6)
 assert.equal(points('projected').length,5)
 assert.equal(points('actual').length,2)
 assert.equal(points('actual').at(-1),points('projected')[0])
 assert.doesNotMatch(html,/NaN|Infinity|undefined|null/)
 const before=forecastChart(readPace(initial),en,String)
 assert.match(before,/Daily queue.*120, D0 · 120, D5 · 0/)
 const done=forecastChart(readPace({...observed,days:1}),en,String)
 assert.match(done,/Actual queue/)
 assert.match(done,/D1 · 111/)
 assert.doesNotMatch(done,/projected17|Projection|NaN|Infinity/)
})
