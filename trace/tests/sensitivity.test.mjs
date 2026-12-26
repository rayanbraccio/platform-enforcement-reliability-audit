import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolutionCounts,resolutionSummary,assessmentPanel,bindAssessment} from '../dist/reconcile.mjs'

const fr=(a,b)=>a,en=(a,b)=>b
const source=Array.from({length:100},(_,i)=>[String(i),'open'])
const recent=source.slice(0,95).map(([id],i)=>[id,i<78?'closed':'open'])
const counts=resolutionCounts([{rows:source},{rows:recent}],[{id:0,status:1},{id:0,status:1}],new Map([['open','open'],['closed','closed']]))

function harness(c,goal,lang='fr'){
 const t=lang==='fr'?fr:en,report={sections:[]}
 const nodes={}
 for(const id of ['rcTarget','rcVerdict','rcTrial','rcTrialCount','rcTrialRange','rcTrialResult','output','keepReport','toAi']){
  nodes[id]={
   value:'',validity:{valid:true},dataset:{},
   get valueAsNumber(){return this.value===''?NaN:Number(this.value)},
   setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}
  }
 }
 nodes.rcTarget.value=String(goal)
 bindAssessment(c,report,{$:id=>nodes[id.slice(1)],t,esc:String,num:String,lang,setTarget(){}})
 const input=(key,n)=>{nodes[key].value=String(n);nodes[key].oninput()}
 return {nodes,report,input,output:()=>nodes.rcTrialResult.textContent}
}

test('Both stopping points are exact, including the last uncertain case',()=>{
 assert.match(resolutionSummary(counts,80,'fr').action,/confirmer 2 clôtures.*au moins 4 sont encore ouverts/)
 assert.match(resolutionSummary(counts,80.01,'en').action,/3 confirmed resolutions.*at least 3 are still open/)
 assert.match(resolutionSummary(counts,83,'en').action,/5 confirmed resolutions.*even one is still open/)
 assert.match(resolutionSummary(counts,79,'en').action,/1 confirmed resolution is.*at least 5 are still open/)
 const sole={total:5,closed:3,open:1,unknown:1,missing:1,skipped:0}
 const {input,output}=harness(sole,80,'en')
 assert.match(output(),/1 resolved, 0 open.*80%.*Target met/)
 input('rcTrialRange',0)
 assert.match(output(),/0 resolved, 1 open.*60%.*Target missed/)
})

test('Range and exact entry simulate only the uncertain cases and never change sources, verdict or report',()=>{
 const original=structuredClone(counts)
 const {nodes,report,input,output}=harness(counts,80)
 const baseline=structuredClone(report),verdict=nodes.rcVerdict.innerHTML
 assert.equal(nodes.rcTrial.hidden,false)
 assert.equal(nodes.rcTrialCount.value,'2')
 assert.equal(nodes.rcTrialRange['aria-valuetext'],'2 sur 5')
 assert.match(output(),/2 clos, 3 ouverts.*80 %.*Objectif atteint/)
 input('rcTrialRange',1)
 assert.equal(nodes.rcTrialCount.value,'1')
 assert.match(output(),/1 clos, 4 ouverts.*79 %.*Objectif manqué/)
 input('rcTrialCount',5)
 assert.equal(nodes.rcTrialRange.value,'5')
 assert.match(output(),/5 clos, 0 ouvert.*83 %.*Objectif atteint/)
 assert.deepEqual(counts,original)
 assert.deepEqual(report,baseline)
 assert.equal(nodes.rcVerdict.innerHTML,verdict)
 assert.equal(nodes.rcVerdict.dataset.result,'uncertain')
 assert.doesNotMatch(report.sections[0].body,/simulé/i)
})

test('Target edits update the threshold and preserve a manually chosen split',()=>{
 const {nodes,input,output,report}=harness(counts,80,'en')
 input('rcTarget',82)
 assert.equal(nodes.rcTrialCount.value,'4')
 input('rcTrialCount',3)
 assert.match(output(),/81%.*Target missed/)
 input('rcTarget',81)
 assert.equal(nodes.rcTrialCount.value,'3')
 assert.match(output(),/81%.*Target met/)
 assert.match(report.sections[0].body,/Target unconfirmed.*3 confirmed resolutions/)
 nodes.rcTarget.validity.valid=false
 input('rcTarget','')
 assert.equal(nodes.rcTrial.hidden,true)
 assert.equal(nodes.output.disabled,true)
 nodes.rcTarget.validity.valid=true
 input('rcTarget',99)
 assert.equal(nodes.rcTrial.hidden,false)
 assert.match(output(),/81%.*Target missed/)
 assert.equal(nodes.rcVerdict.dataset.result,'missed')
})

test('Invalid assumptions suppress the projection only, and the slider can restore it',()=>{
 const {nodes,input,output}=harness(counts,80)
 for(const n of ['',-1,2.1,6]){
  input('rcTrialCount',n)
  assert.match(output(),/entier entre 0 et 5/)
  assert.equal(nodes.rcTrialCount['aria-invalid'],'true')
  assert.equal(nodes.output.disabled,false)
 }
 input('rcTrialRange',0)
 assert.equal(nodes.rcTrialCount['aria-invalid'],undefined)
 assert.match(output(),/78 %.*Objectif manqué/)
})

test('Simulation is associated with its controls, omitted without uncertainty and precise near a target',()=>{
 const panel=assessmentPanel(counts,80,fr,id=>id)
 assert.match(panel,/rcReview/)
 assert.match(panel,/id="rcTrialRange" type="range".*max="5".*aria-labelledby="rcTrialLabel"/)
 assert.match(panel,/for="rcTrialRange rcTrialCount" aria-live="polite"/)
 assert.doesNotMatch(assessmentPanel({total:2,unknown:0,pending:new Set()},80,en,id=>id),/rcTrial|rcReview/)
 const {input,output}=harness({total:30001,closed:24000,open:6000,unknown:1,missing:1,skipped:0},80,'en')
 input('rcTrialCount',0)
 assert.match(output(),/79\.99.*Target missed/)
})
