import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mixView,interpolateMix} from '../dist/mix-view.mjs'
import {prepareReview} from '../dist/guidance.mjs'
import {input} from '../api/assistant.mjs'
import {cohortProof} from '../dist/cohort-proof.mjs'
import {secondRequest} from '../dist/second-read.mjs'

test('Mix slider preserves both exact endpoints and fixed group rates in between',()=>{
 const d={before:40,after:75,fixed:72,current:82.5}
 assert.deepEqual(interpolateMix(d,0),{first:40,other:60,rate:72})
 assert.deepEqual(interpolateMix(d,100),{first:75,other:25,rate:82.5})
 for(let i=0;i<=100;i++){
   const {first,other,rate}=interpolateMix(d,i)
   assert.ok(Math.abs((first*.90+other*.60)-rate)<1e-10)
   assert.equal(first+other,100)
 }
 for(const v of [NaN,-.01,100.1,Infinity])assert.equal(interpolateMix(d,v),null)
})
for(const lang of ['fr','en']){
 const fr=lang==='fr'
 const q=fr?'La qualité progresse-t-elle ?\nDossiers simples : 38/40 puis 135/150\nDossiers complexes : 42/60 puis 30/50':
 'Is quality improving?\nSimple cases: 38/40 then 135/150\nComplex cases: 42/60 then 30/50'
 const esc=x=>x.replaceAll('&','&amp;')
 const {proof,b}=cohortProof(q,lang)
 test(lang+' interactive chart only renders from user input consistent with the displayed calculation',()=>{
  const online={q,proof,online:true}
  for(const turn of [online,{q,answer:b.draft}]){
   const html=mixView(turn,1,lang,esc)
   assert.match(html,/data-fixed="72" data-current="82.5"/)
   assert.match(html,/data-before="40" data-after="75"/)
   assert.match(html,fr?/À confirmer/:/Check first/)
  }
  assert.equal(mixView({...online,q:'',answer:q},0,lang,esc),'')
  assert.equal(mixView({...online,proof:''},0,lang,esc),'')
  assert.equal(mixView({...online,q:q.replace('38','31')},0,lang,esc),'')
 })
 test(lang+' both calls explicitly flag unverified assumptions',()=>{
  const {data,instruction,question}=prepareReview({q,src:'',lang,deep:false,review:false,masked:false,history:''})
  assert.equal(question,q)
  assert.match(instruction,fr?/stabilité des critères/:/unchanged criteria/)
  for(const call of [data,secondRequest(data,'A draft')]){
   assert.ok(call.question.includes(instruction))
   assert.equal(call.proof,proof)
   assert.ok(input(call))
  }
 })
}
test('A group missing in either period cannot produce an adjusted chart',()=>{
 const q='Is quality improving?\nA: 5/10 then 0/0\nB: 0/0 then 7/10'
 const proof=cohortProof(q,'en').proof
 assert.equal(mixView({q,proof,online:true},0,'en',x=>x),'')
})
