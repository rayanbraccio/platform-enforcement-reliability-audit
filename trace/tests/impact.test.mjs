import {test} from 'node:test'
import assert from 'node:assert/strict'
import {impact} from '../dist/impact.mjs'

const group=(name,before,totalBefore,after,totalAfter)=>({name,before,totalBefore,after,totalAfter})
const demo=Object.freeze([Object.freeze(group('Standard',38,40,135,150)),Object.freeze(group('Complexe',42,60,30,50))])
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} vs ${b}`)

test('Separate Simpson reversal, baseline-weight performance and composition without mutating input',()=>{
 const r=impact(demo)
 assert.ok(r.ok&&r.comparable&&r.simpson&&r.reversal)
 assert.deepEqual([r.before,r.totalBefore,r.after,r.totalAfter],[80,100,165,200])
 assert.deepEqual([r.rateBefore,r.rateAfter,r.adjusted],[80,82.5,72])
 assert.deepEqual([r.rawDelta,r.performance,r.mix],[2.5,-8,10.5])
 assert.deepEqual([r.volumeDelta,r.volumePct],[100,100])
 assert.deepEqual(r.rows.map(x=>[x.name,x.weightBefore,x.weightAfter,x.delta,x.performance,x.mix,x.volumeDelta]),[
  ['Standard',40,75,-5,-2,31.5,110],['Complexe',60,25,-10,-6,-21,-10]
 ])
 assert.equal(r.priority.index,1)
 assert.equal(r.priority.recoverable,5)
 assert.match(r.headline,/masque une dégradation/)
 assert.match(r.summary,/baisse dans chaque groupe/)
 assert.match(r.evidence[1],/42\/60.*30\/50/)
 assert.match(r.action,/Complexe.*35.*50.*5 de plus/)
 assert.match(r.caveat,/ne prouve pas/)
 assert.deepEqual(r.sensitivity.plan,[{index:1,name:'Complexe',count:7}])
 assert.equal(r.sensitivity.minimum,7)
 assert.deepEqual(r.warnings,[])
 assert.doesNotThrow(()=>JSON.stringify(r))
})

test('Lower-is-better metrics reverse the priority and goal, never the counts or arithmetic',()=>{
 const r=impact(demo,'en',false)
 assert.ok(r.simpson&&r.reversal)
 assert.equal(r.performance,-8)
 assert.equal(r.priority,null)
 assert.match(r.headline,/progress/)
 const errors=impact([group('Returns',1,3,7,10)],'en',false)
 assert.equal(errors.priority.recoverable,4)
 assert.match(errors.action,/at most 3 cases out of 10.*4 fewer/)
 assert.deepEqual([errors.reversal,errors.simpson,errors.mix],[false,false,0])
 assert.equal(errors.sensitivity.minimum,4)
 const success=impact([group('Compliance',2,3,3,10)])
 assert.equal(success.priority.recoverable,4)
 assert.match(success.action,/au moins 7 cas sur 10/)
})

test('Do not infer a strict Simpson reversal when some group trends differ or tie',()=>{
 for(const a of [9,10]){
  const r=impact([group('A',9,10,9*a,90),group('B',36,90,3,10)],'en')
  assert.ok(r.reversal)
  assert.equal(r.simpson,false)
  assert.doesNotMatch(r.summary,/Every group/)
 }
 const mixOnly=impact([group('A',9,10,81,90),group('B',36,90,4,10)])
 assert.deepEqual([mixOnly.performance,mixOnly.mix,mixOnly.rawDelta],[0,40,40])
 assert.equal(mixOnly.sensitivity,null)
 assert.equal(mixOnly.priority,null)
})

test('Changed coverage keeps all group counts and blocks adjusted comparisons',()=>{
 const r=impact([group('A',9,10,10,11),group('New',0,0,20,20),group('Gone',2,2,0,0)],'en')
 assert.ok(r.ok&&!r.comparable)
 assert.deepEqual([r.totalBefore,r.totalAfter,r.before,r.after],[12,31,11,30])
 assert.ok([r.mix,r.performance,r.adjusted,r.sensitivity,r.priority].every(x=>x===null))
 assert.equal(r.rows[1].rateBefore,null)
 assert.equal(r.rows[2].rateAfter,null)
 assert.equal(r.rows[1].delta,null)
 assert.ok(r.rows.every(x=>x.mix===null&&x.performance===null))
 assert.equal(r.evidence.length,3)
 assert.match(r.warnings[0],/New.*first period/)
 assert.match(r.warnings[1],/Gone.*second period/)
 assert.match(r.action,/missing volumes/)
})

test('Count validation rejects missing, ambiguous, overlapping and impossible data',()=>{
 for(const rows of [undefined,null,'sample',{},[],[null],new Array(1),[group(' ',1,2,3,4)],
 [group('A',0,0,4,7)],[group('A',4,7,0,0)],[...demo,group('B',0,0,0,0)],
 [group(' A  b ',1,2,2,3),group('a b',1,2,3,4)],
 [group('A',3,2,2,3)],[group('A',0,0,5,4)],[group('X',1,Number.MAX_SAFE_INTEGER,1,1),...demo]]){
  const r=impact(rows)
  assert.equal(r.ok,false)
  assert.ok(r.errors.length)
 }
 for(const bad of [false,null,undefined,NaN,Infinity,-1,1.4,'1.2','1e2','1 5','12%','',' ','3a','-1',{},[],Number.MAX_SAFE_INTEGER+1]){
  const r=impact([group('X',1,5,bad,25)],'en')
  assert.ok(!r.ok&&r.errors[0].includes('Row 1'))
 }
 const clean=impact([group('  A  ',' 0 ','10','4','7')])
 assert.deepEqual([clean.rows[0].name,clean.rateBefore,clean.after],['A',0,4])
})

test('One case can change a trend, including an exact tie with unlike denominators',()=>{
 const r=impact([group('A',1,2,3,4)],'fr')
 assert.equal(r.sensitivity.minimum,1)
 assert.match(r.warnings[0],/un seul dossier/)
 // No floating-point residual when a large number of fractions cancel.
 const many=Array.from({length:220},(_,i)=>group('X'+i,1,2,1,10000+i))
 const ties=impact(many.concat(many.map(({totalAfter},i)=>group('Y'+i,1,2,totalAfter-1,totalAfter))))
 assert.deepEqual([ties.performance,ties.mix,ties.adjusted,ties.rawDelta],[0,0,50,0])
 assert.equal(ties.sensitivity,null)
 const large=impact([group('A',9007199254740990,9007199254740991,9007199254740989,9007199254740990)])
 assert.ok(large.performance<0)
 assert.equal(large.priority.recoverable,1)
})

test('Minimum number of reclassifications matches exhaustive two-group counterfactuals',()=>{
 for(const [x,y,a,b] of [[2,3,5,4],[4,2,3,5],[5,4,3,2]]){
  for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){
   const r=impact([group('X',1,x,i,a),group('Y',2,y,j,b)])
   near(r.rawDelta,r.mix+r.performance)
   near(r.adjusted,r.rateBefore+r.performance)
   near(r.performance,r.rows[0].performance+r.rows[1].performance)
   near(r.mix,r.rows[0].mix+r.rows[1].mix)
   const gap=(u,v)=>u*x*b+v*y*a-3*a*b
   const old=gap(i,j)
   if(!old){assert.equal(r.sensitivity,null);continue}
   let minimum=Infinity
   for(let p=0;p<=a;p++)for(let q=0;q<=b;q++)if(old*gap(p,q)<=0)minimum=Math.min(minimum,Math.abs(i-p)+Math.abs(j-q))
   assert.equal(r.sensitivity.minimum,minimum)
   const changed=[i,j]
   for(const {index,count} of r.sensitivity.plan)changed[index]-=Math.sign(old)*count
   assert.ok(old*gap(...changed)<=0)
  }
 }
})
