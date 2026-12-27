import test from 'node:test'
import assert from 'node:assert/strict'
import {pace} from '../dist/pace.mjs'

const initial={backlog:120,arrivals:20,processed:30,days:5,rate:44,actual:[]}
const run=changes=>pace({...initial,...changes})

test('A proposed pace is compared with historical throughput, from day zero',()=>{
  const p=run({})
  assert.equal(p.ok,true)
  assert.equal(p.elapsed,0)
  assert.equal(p.remaining,5)
  assert.equal(p.stock,120)
  assert.equal(p.initialNeeded,44)
  assert.equal(p.needed,44)
  assert.equal(p.baseline,70)
  assert.equal(p.forecast,0)
  assert.equal(p.buffer,0)
  assert.equal(p.delta,0)
  assert.deepEqual(p.rows.map(r=>r.actual),[120,null,null,null,null,null])
  assert.deepEqual(p.rows.map(r=>r.planned),[120,96,72,48,24,0])
  assert.deepEqual(p.rows.map(r=>r.projected),p.rows.map(r=>r.planned))
})

test('The first actual day resets the projection without rewriting the plan',()=>{
  const actual=Object.freeze([Object.freeze({arrivals:'26',processed:'35'})])
  const p=run({actual})
  assert.equal(p.stock,111)
  assert.equal(p.initialNeeded,44)
  assert.equal(p.needed,48)
  assert.equal(p.delta,15)
  assert.equal(p.forecast,15)
  assert.equal(p.buffer,-4)
  assert.deepEqual(p.rows[0],{day:0,planned:120,actual:120,projected:null})
  assert.deepEqual(p.rows[1],{day:1,planned:96,actual:111,projected:111})
  assert.deepEqual(p.rows[2],{day:2,planned:72,actual:null,projected:87})
  assert.equal(run({actual,rate:47}).forecast,3)
  assert.equal(run({actual,rate:48}).forecast,0)
  assert.equal(run({actual,rate:50}).buffer,2)
})

test('An empty queue is not credit against tomorrow’s arrivals',()=>{
  const p=run({actual:[{arrivals:0,processed:120}],rate:14})
  assert.equal(p.stock,0)
  assert.equal(p.needed,20)
  assert.equal(p.delta,-126)
  assert.equal(p.forecast,24)
  assert.equal(p.buffer,-6)
  assert.equal(run({rate:200}).rows.every(r=>r.planned>=0),true)
  assert.deepEqual(run({actual:[{arrivals:0,processed:120},{arrivals:4,processed:5}]}),
    {ok:false,code:'impossible',day:2,available:4})
})

test('At the deadline only actual results remain, even for an unmet target',()=>{
  for(const processed of [0,10,120]){
    const p=run({days:1,actual:[{arrivals:0,processed}]})
    assert.equal(p.remaining,0)
    assert.equal(p.needed,null)
    assert.equal(p.buffer,null)
    assert.equal(p.forecast,120-processed)
    assert.equal(p.rows[1].projected,p.rows[1].actual)
  }
})

test('Accept digit strings and zero flow, without coercing empty or malformed inputs',()=>{
  const p=pace({backlog:' 0120 ',arrivals:'0',processed:'0',days:'1',rate:'0',actual:[]})
  assert.equal(p.needed,120)
  assert.equal(p.buffer,-120)
  assert.equal(p.baseline,120)
  for(const invalid of ['', ' ', null, undefined, true, [], {}, NaN, Infinity, -1, 0.1, '1.0','1e2','-1','0xff','1 000',1e9+1]){
    for(const key of ['rate','arrivals','processed','backlog']){
      assert.deepEqual(run({[key]:invalid}),{ok:false,code:'invalid'})
    }
    for(const key of ['arrivals','processed']){
      const actual=[{arrivals:0,processed:0},{arrivals:1,processed:1,[key]:invalid}]
      assert.deepEqual(run({actual}),{ok:false,code:'invalid',day:2})
    }
    assert.deepEqual(run({days:invalid}),{ok:false,code:'days'})
  }
  for(const days of [0,366])assert.equal(run({days}).code,'days')
  assert.equal(run({backlog:0}).code,'invalid')
  assert.equal(pace(null).code,'invalid')
  assert.equal(run({actual:{}}).code,'invalid')
  assert.deepEqual(run({actual:Array(1)}),{ok:false,code:'invalid',day:1})
  assert.deepEqual(run({days:1,actual:[{},{}]}),{ok:false,code:'extra',day:2})
})

test('All 365 days keep exact integer totals even at the highest supported volumes',()=>{
  const p=pace({backlog:1e9,arrivals:1e9,processed:0,rate:0,days:365,
    actual:Array(364).fill({arrivals:1e9,processed:0})})
  assert.equal(p.rows.length,366)
  assert.equal(p.stock,365e9)
  assert.equal(p.forecast,366e9)
  assert.equal(p.needed,366e9)
  assert.equal(p.buffer,-366e9)
})

test('Required throughput and headroom are exact inclusive boundaries',()=>{
  for(const backlog of [1,5,120,1e9-initial.arrivals-2]){
    for(const remaining of [1,3,7,364]){
      const plan={days:remaining+1,backlog,actual:[{arrivals:1,processed:1}]}
      const {needed}=run(plan)
      assert.equal(run({...plan,rate:needed}).forecast,0)
      assert.ok(run({...plan,rate:needed-1}).forecast>0)
      const rate=needed+2
      const {buffer}=run({...plan,rate})
      assert.equal(run({...plan,rate,arrivals:initial.arrivals+buffer}).forecast,0)
      assert.ok(run({...plan,rate,arrivals:initial.arrivals+buffer+1}).forecast>0)
    }
  }
})
