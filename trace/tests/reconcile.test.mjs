import test from 'node:test'
import assert from 'node:assert/strict'
import {parseFile} from '../dist/parse.mjs'
import {comparison,briefText} from '../dist/reports.mjs'
import {resolutionCounts,resolutionSummary,assessmentPanel,bindAssessment} from '../dist/reconcile.mjs'

const maps=[{id:0,status:1,amount:-1},{id:1,status:0,amount:-1}]
const codes=new Map([['Ouvert','open'],['Clos','closed']])
const source=(rows,side)=>({source:side,headers:['ID','Statut'],rows})
const baseline=Array.from({length:100},(_,i)=>[String(i+1).padStart(3,'0'),'Ouvert'])
const sides=[source(baseline,'initial'),source(baseline.slice(0,95).map(([id],i)=>[i<78?'Clos':'Ouvert',id]),'latest')]
const fr=(a,b)=>a
test('Snapshot comparison uses original open IDs, not only the 95 surviving rows',()=>{
 const c=resolutionCounts(sides,maps,codes)
 assert.deepEqual([c.closed,c.open,c.unknown,c.total,c.missing,c.skipped],[78,17,5,100,5,0])
 assert.deepEqual([...c.pending],['096','097','098','099','100'])
 const r=resolutionSummary(c,80,'fr')
 assert.equal(r.need,80)
 assert.equal(r.verdict,'uncertain')
 assert.match(r.section.body,/Objectif à confirmer/)
 assert.match(r.section.body,/confirmer 2 clôtures/)
 assert.equal(r.range,'78 % – 83 %')
 assert.equal(resolutionSummary(c,78,'en').verdict,'met')
 assert.equal(resolutionSummary(c,83.01,'en').verdict,'missed')
 assert.equal(resolutionSummary(c,83,'en').verdict,'uncertain')
})
test('CSV import honours column order, blanks, status overrides, duplicates and leading zeroes',async()=>{
 const csv=(s,n)=>parseFile(new File([s],n+'.csv'),'fr').then(t=>t[0])
 const pair=await Promise.all([
  csv('ID;Statut\n01;Ouvert\n1;Ouvert\n2;Nouveau\n3;Clos\n4;\n5;Ouvert\n5;Ouvert\n;Ouvert\n8;Ouvert','old'),
  csv('Statut;ID\nClos; 01\nClos;1\nClos;1\n;2\nOuvert;3\nOuvert;4\nClos;6','new')
 ])
 const c=resolutionCounts(pair,maps,new Map([...codes,['Nouveau','open']]))
 assert.deepEqual([c.total,c.skipped,c.open,c.closed,c.missing],[4,4,0,1,1])
 assert.deepEqual([...c.pending],['1','2','8'])
 assert.match(resolutionSummary(c,75,'en').section.body,/Initial rows excluded.*4/)
})
test('A missing denominator is never reported as a zero rate or a target verdict',()=>{
 const c=resolutionCounts([{rows:[['A','Clos']]},sides[1]],maps,codes)
 const r=resolutionSummary(c,80,'fr')
 assert.equal(r.verdict,'empty')
 assert.doesNotMatch(r.section.body,/%/)
 assert.doesNotMatch(assessmentPanel(c,80,fr,()=>''),/<input/)
 for(const target of [-1,0,NaN,Infinity,101])assert.throws(()=>resolutionSummary(c,target,'fr'),RangeError)
})
test('Report, export and AI brief track changes without duplication, blocked on invalid target',()=>{
 const c=resolutionCounts(sides,maps,codes)
 const report=comparison(sides,maps,codes,'fr')
 const ui={'#rcVerdict':{dataset:{}},'#rcTarget':{valueAsNumber:80,validity:{valid:true},setAttribute(){},removeAttribute(){}},'#output':{},'#keepReport':{},'#toAi':{}}
 const field=ui['#rcTarget']
 let activeTarget
 bindAssessment(c,report,{$:id=>ui[id],t:fr,esc:String,num:String,lang:'fr',setTarget:v=>activeTarget=v})
 assert.match(briefText(report),/Objectif à confirmer/)
 assert.match(ui['#rcVerdict'].innerHTML,/Objectif à confirmer/)
 assert.match(assessmentPanel(c,80,fr,k=>k),/rcReview/)
 field.validity.valid=false
 field.oninput()
 for(const k of ['#output','#keepReport','#toAi'])assert.ok(ui[k].disabled)
 field.validity.valid=true
 field.valueAsNumber=90
 field.oninput()
 assert.equal(activeTarget,90)
 assert.equal(report.sections.length,3)
 assert.match(briefText(report),/Objectif non atteint · 90/)
 assert.doesNotMatch(briefText(report),/Objectif à confirmer/)
 assert.match(ui['#rcVerdict'].innerHTML,/il manque 7 clôtures/)
 for(const k of ['#output','#keepReport','#toAi'])assert.equal(ui[k].disabled,false)
})
test('An outcome narrowly below the target does not display as equal',()=>{
 const result=resolutionSummary({total:30001,closed:24000,open:6001,unknown:0,missing:0,skipped:0},80,'en')
 assert.equal(result.verdict,'missed')
 assert.match(result.range,/^79\.99/)
})
