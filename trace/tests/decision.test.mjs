import test from 'node:test'
import assert from 'node:assert/strict'
import {decision,decisionReport,decisionResult} from '../dist/decision.mjs'

const fr=(first)=>first,en=(_,second)=>second
const ids=['DOS-096','DOS-097','DOS-098','DOS-099','DOS-100']

test('The apparent rate omits five absent cases that still belong to Monday’s cohort',()=>{
 const r=decisionResult()
 assert.equal(r.apparent.toFixed(1),'82.1')
 assert.deepEqual([r.total,r.closed,r.open,r.unknown],[100,78,17,5])
 assert.deepEqual([r.low,r.high,r.need,r.verdict],[78,83,80,'uncertain'])
 assert.deepEqual(r.changes.map(x=>x.id),ids)
 assert.deepEqual(r.changes.map(x=>x.line),[97,98,99,100,101])
})

test('All 243 status combinations preserve the original denominator and correct decision',()=>{
 const states=['closed','open','missing']
 for(let n=0;n<3**ids.length;n++){
  const choices=Object.fromEntries(ids.map((id,i)=>[id,states[Math.floor(n/3**i)%3]]))
  const r=decisionResult(choices)
  const count=state=>Object.values(choices).filter(x=>x===state).length
  assert.deepEqual([r.closed,r.open,r.unknown],[78+count('closed'),17+count('open'),count('missing')])
  assert.equal(r.total,r.closed+r.open+r.unknown)
  assert.equal(r.low,r.closed)
  assert.equal(r.high,100-r.open)
  assert.equal(r.verdict,count('closed')>=2?'met':count('open')>=4?'missed':'uncertain')
 }
})

test('Simulated assignments never alter observed rows, later visits, or source labels',()=>{
 const choices={'DOS-096':'closed','DOS-098':'open','DOS-099':'unexpected','DOS-001':'open','other':'open'}
 const r=decisionResult(choices)
 assert.deepEqual([r.low,r.high],[79,82])
 for(const t of [fr,en]){
  const report=decisionReport(t,r)
  assert.match(report.title,/fict/i)
  assert.equal(report.table.rows.length,5)
  assert.ok(report.table.rows.every(row=>row[2]===t('Absent','Missing')))
  assert.deepEqual(report.table.rows[0],[ids[0],97,t('Absent','Missing'),t('Résolu','Resolved')])
  assert.match(report.sections[1].heading,/79.*82/)
  assert.match(report.sections[0].body,/82[.,]1/)
  assert.deepEqual(report.kpis.map(x=>x.value),[79,18,3])
 }
 assert.equal(decisionResult().unknown,5)
})

test('Selecting, exporting and resetting update one page without changing inputs on other pages',t=>{
 const old=globalThis.document
 t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old})
 const controls=ids.map(name=>({name,value:'missing',set checked(value){if(value)this.value='missing'}}))
 const handles=new Map()
 const get=selector=>{
  if(!handles.has(selector))handles.set(selector,{dataset:{},querySelector:get,querySelectorAll:()=>controls})
  return handles.get(selector)
 }
 globalThis.document={querySelector:get}
 const bt=(act,label)=>'<button data-act="'+act+'">'+label+'</button>'
 let report
 decision({t:fr,bt,ic:()=>'',output:x=>{report=x}})
 const html=get('#main').innerHTML
 assert.equal((html.match(/type="radio"/g)||[]).length,15)
 assert.equal((html.match(/<i data-state=/g)||[]).length,103)
 assert.match(html,/data-act="compare-files"/)
 assert.match(html,/data-act="jump:home"/)
 assert.equal(get('.dcStatus').dataset.verdict,'uncertain')
 controls[0].value=controls[3].value='closed'
 get('.dcRows').onchange()
 assert.equal(get('.dcStatus').dataset.verdict,'met')
 assert.equal(get('[data-case="DOS-096"]').dataset.state,'closed')
 get('.dcReport').onclick()
 assert.equal(report.kpis[0].value,80)
 get('.dcReset').onclick()
 assert.equal(get('.dcStatus').dataset.verdict,'uncertain')
 assert.equal(get('[data-case="DOS-096"]').dataset.state,'missing')
 assert.equal(get('[data-count="closed"]').textContent,78)
 assert.equal(report.kpis[0].value,80)
})
