import test from 'node:test'
import assert from 'node:assert/strict'
import {analyseTurn,prepareReview,estimate,trialResult,trialText} from '../dist/guidance.mjs'
import {guideRequest,guideResponse} from '../dist/coach-model.mjs'
import {options} from '../dist/coach-routes.mjs'

const s=Object.freeze({kind:'workload',backlog:84,arrivals:15,processed:27,days:3})
const defaults={lang:'en',src:'',history:'',deep:false,review:false,masked:false}

for(const lang of ['fr','en']){
 const t=(fr,en)=>lang==='fr'?fr:en
 const q=t('84 tickets en attente. On en traite 27 par jour et on en reçoit 15. Peut-on finir en 3 jours ?',
           '84 tickets pending. We handle 27 per day and receive 15 per day. Can we finish in 3 days?')

 test(lang+' decision review keeps original question and evidence separate from the model instruction',()=>{
  const plain=prepareReview({...defaults,q,lang})
  const review=prepareReview({...defaults,q,lang,review:true})
  assert.equal(plain.data.question,q)
  assert.equal(plain.data.deep,false)
  assert.equal(plain.instruction,'')
  assert.equal(review.data.deep,true)
  assert.equal(review.question,q)
  assert.equal(review.data.question,q+'\n\n'+review.instruction)
  assert.match(review.instruction,t(/hypothèses/i,/assumptions/i))
  assert.match(review.instruction,t(/argument contre/i,/objection/i))
  assert.match(review.data.proof,/\b48\b/)
  assert.equal(review.data.proof,plain.data.proof)
  assert.deepEqual(review.scenario,s)
  assert.ok(!('scenario' in review.data))
  assert.equal(prepareReview({...defaults,q,lang,masked:true}).scenario,undefined)
 })

 test(lang+' trial questions recalculate only the chosen pace, including zero and the exact boundary',()=>{
  for(const [rate,left] of [[0,129],[27,48],[42,3],[43,0],[47,0]]){
   const text=trialText(s,rate,t)
   const result=analyseTurn(text,'',lang,null,false)
   assert.deepEqual(result.scenario,{...s,processed:rate})
   assert.equal(estimate(s,rate).left,left)
   if(left)assert.ok(result.b.summary.includes(String(left)))
  }
  assert.match(trialResult(s,27,t),/48.*43/)
  assert.match(trialResult(s,47,t),/19.*4/)
 })

 test(lang+' a second follow-up inherits a revised scenario, never generated text',()=>{
  const first=t('Et si on en traite 32 par jour ?','What if we handle 32 per day?')
  const second=t('Et si on a 4 jours ?','What if we have 4 days?')
  const revised=analyseTurn(first,'',lang,{q,online:false},false)
  assert.deepEqual(revised.scenario,{...s,processed:32})
  const previous={q:first,online:false,scenario:revised.scenario,answer:q,proof:q}
  const final=analyseTurn(second,'',lang,previous,false)
  assert.deepEqual(final.scenario,{...s,processed:32,days:4})
  assert.match(final.b.summary,/\b16\b/)
  assert.equal(analyseTurn(second,'',lang,{...previous,scenario:undefined},false).scenario,undefined)
 })
}

test('online and local follow-ups are isolated, and a new source starts fresh',()=>{
 const q='What if we have 4 days?'
 for(const online of [true,false]){
  const previous={q:'Earlier request',online,scenario:s}
  assert.deepEqual(analyseTurn(q,'','en',previous,online).scenario,{...s,days:4})
  for(const result of [analyseTurn(q,'','en',previous,!online),analyseTurn(q,'new file','en',previous,online)]){
   assert.equal(result.scenario,undefined)
   assert.equal(result.proof,'')
  }
 }
 const review=prepareReview({...defaults,q,previous:{scenario:s,online:false},review:true})
 assert.equal(review.data.proof,'')
 assert.equal(review.scenario,undefined)
})

test('masking consistently replaces contact details and references before review',()=>{
 const masked=prepareReview({...defaults,review:true,masked:true,q:'Test@example.org · ID T-0048',
   src:'TEST@example.org +33 6 22 33 44 55',history:'Contact test@example.org, ticket T-0048'})
 assert.doesNotMatch(JSON.stringify(masked),/example\.org|T-0048|22 33 44 55/i)
 const email=masked.question.match(/\[EMAIL-\d+\]/)[0]
 assert.ok(masked.data.transcript.includes(email)&&masked.data.history.includes(email))
 assert.match(masked.data.transcript,/\[TEL-\d+\]/)
 assert.match(masked.data.history,/\[ID-\d+\]/)
 assert.ok(masked.data.question.startsWith(masked.question))
})

test('the trial rounds up fractional minimums and rejects invalid or unbounded inputs',()=>{
 assert.deepEqual(estimate({...s,backlog:85},44),{minimum:44,margin:0,limit:15,left:0})
 for(const rate of [-1,1.5,NaN,Infinity,'27',1e9+1]){
  assert.equal(estimate(s,rate),null)
  assert.equal(trialText(s,rate,(_,en)=>en),'')
 }
 for(const change of [{days:null},{days:0},{days:1e6+1},{arrivals:-1},{backlog:0},{kind:'other'}]){
  assert.equal(estimate({...s,...change},20),null)
 }
})

test('the guide only receives the bounded visitor prompt, public catalogue and selected steps',()=>{
 const process=options('en').find(x=>x.id==='process')
 const base={lang:'en',question:'x'.repeat(600)+'SECRET',id:'process',stage:2}
 const payload=guideRequest({...base,transcript:'SECRET',history:'SECRET',image:'SECRET',proof:'SECRET',deep:true})
 assert.deepEqual(Object.keys(payload).sort(),['deep','lang','question'])
 assert.equal(payload.deep,false)
 assert.ok(payload.question.endsWith('x'.repeat(600)))
 assert.ok(payload.question.includes(process.steps[0]))
 assert.doesNotMatch(payload.question,/SECRET/)
 for(const change of [{id:'SECRET'},{stage:-1},{stage:4},{stage:1.5}]){
  const text=guideRequest({...base,...change}).question
  assert.ok(!text.includes(process.steps[0])&&!text.includes('SECRET'))
 }
})

test('the guide accepts one leading catalogue ID, removes web links and bounds answers',()=>{
 for(const route of options('fr')){
  const result=guideResponse('**['+route.id+']**\nConsultez https://example.org/a ou HTTP://example.org/b','fr')
  assert.equal(result.id,route.id)
  assert.doesNotMatch(result.message,/https?:|example\.org/i)
  assert.match(result.message,/Consultez/)
 }
 for(const answer of ['[none] [process]','[not-listed]','[sim-tab:capacity]','[erase]','Later [menu]',null,{}]){
  assert.equal(guideResponse(answer,'en').id,'')
 }
 assert.ok(guideResponse('[process] '+'z'.repeat(900),'en').message.length<=680)
})

test('named follow-ups require the same unit on a user-supplied source',()=>{
 const q='120 tickets en attente. On en traite 30 par jour et on en reçoit 20. Peut-on finir en 5 jours ?'
 const scenario=analyseTurn(q,'','fr',null,false).scenario
 const previous={q,scenario,online:false}
 assert.equal(analyseTurn('Et si on traite 45 tickets par jour ?','','fr',previous,false).scenario.processed,45)
 assert.equal(analyseTurn('Et si on traite 45 commandes par jour ?','','fr',previous,false).scenario,undefined)
})
