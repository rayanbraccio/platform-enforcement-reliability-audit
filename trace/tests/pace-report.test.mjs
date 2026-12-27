import test from 'node:test'
import assert from 'node:assert/strict'
import {readPace} from '../dist/pace-data.mjs'
import {paceReport} from '../dist/pace-report.mjs'
import {appendReport,reportBrief,plan as tasks} from '../dist/project-data.mjs'
import {buildMarkdown,buildWord} from '../dist/word.mjs'
import {excel} from '../dist/excel.mjs'

const initial={title:'  Support Nord  ',backlog:120,arrivals:20,processed:30,days:5,rate:44,actual:[]}
const report=(plan,lang='fr',advice)=>paceReport(plan,readPace(plan),lang,advice)

test('J0 is a starting balance, with no measured flows or invented AI advice',()=>{
 const out=report({...initial,privateNote:'secret',ai:'secret'},'fr','   ')
 assert.equal(out.kind,'simulation')
 assert.equal(out.title,'Support Nord')
 assert.deepEqual(out.kpis.map(k=>k.value),[120,44,44,0])
 assert.deepEqual(out.table.rows[0],[0,120,'','','',120])
 assert.deepEqual(out.table.rows[5],[5,'','','',0,0])
 assert.equal(reportBrief(out).split(out.title).length,2)
 assert.doesNotMatch(JSON.stringify(out),/secret|Suggestion de l’IA/)
 assert.match(reportBrief(out),/sans marge/)
 assert.match(reportBrief(out),/70/)
})

test('An observed day updates advice and actions, keeping the forecast and original plan separate',async()=>{
 const plan={...initial,actual:[{arrivals:'26',processed:'35',memo:'secret'}]}
 const out=report(plan,'fr','  Contrôler les entrées.  ')
 assert.deepEqual(out.table.rows[1],[1,111,26,35,'',96])
 assert.deepEqual(out.table.rows[2],[2,'','','',87,72])
 assert.deepEqual(out.kpis.map(k=>k.value),[111,48,44,15])
 assert.match(reportBrief(out),/\+15/)
 assert.match(reportBrief(out),/Suggestion de l’IA · Contrôler les entrées\./)
 assert.doesNotMatch(JSON.stringify(out),/secret/)
 assert.match(tasks(out.actions)[0].task,/48 par jour dès J2/)
 assert.equal(appendReport({id:'local',reports:[]},out).entry.report,out)
 assert.match(buildMarkdown(out),/Contrôler les entrées/)
 assert.ok(buildWord(out).byteLength>0)
 assert.ok((await excel(out)).size>0)
})

test('The original daily rate survives a new scenario, even when it was zero',()=>{
 const plan={...initial,initialRate:0,rate:50,actual:[{arrivals:20,processed:44}]}
 const out=report(plan,'en')
 assert.equal(out.bars.find(b=>b.label==='Original plan').value,0)
 assert.equal(out.bars.find(b=>b.label==='Test rate').value,50)
 assert.deepEqual(out.table.rows[1],[1,96,20,44,'',140])
 assert.match(reportBrief(out),/-44/)
 assert.match(reportBrief(out),/6 additional arrivals per day/)
 assert.equal(out.actions[0].status,'To do')
})

test('A closed plan shows observed totals and follow-up only, whether or not the target was reached',()=>{
 for(const remaining of [0,10]){
  const plan={...initial,days:2,actual:[{arrivals:0,processed:0},{arrivals:'0',processed:String(120-remaining)}]}
  const out=report(plan,'en')
  assert.deepEqual(out.kpis.map(k=>k.value),[120,0,120-remaining,remaining])
  assert.deepEqual(out.table.rows[1],[1,120,0,0,'',96])
  assert.ok(out.table.rows.every(row=>row[4]===''))
  assert.equal(out.actions.length,1)
  assert.match(out.actions[0].task,remaining?/new deadline/:/no backlog/)
  assert.doesNotMatch(reportBrief(out),/null|undefined|projected final|day 3/)
 }
})
