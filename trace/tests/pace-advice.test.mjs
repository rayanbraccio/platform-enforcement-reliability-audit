import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pace} from '../dist/pace.mjs'
import {paceRequest,paceAdvice} from '../dist/pace-advice.mjs'
import {input} from '../api/assistant.mjs'

const plan={backlog:120,arrivals:20,processed:30,days:5,rate:44,actual:[{arrivals:26,processed:35}]}
for(const lang of ['fr','en']){
 const fr=lang==='fr'
 test(lang+' the review sends verified totals only and targets the configured model',()=>{
  const r={...pace(plan),title:'CONFIDENTIAL',id:'PATIENT',history:'PRIVATE',initialRate:42,delta:13}
  r.rows[0].name='SECRET'
  const data=paceRequest(Object.freeze(r),lang)
  assert.deepEqual(Object.keys(data).sort(),['deep','lang','proof','question'])
  assert.equal(data.lang,lang)
  assert.equal(data.deep,true)
  assert.doesNotMatch(JSON.stringify(data),/SECRET|CONFIDENTIAL|PRIVATE|PATIENT|\b(?:26|35)\b/)
  assert.match(data.proof,/· 111\n/)
  assert.match(data.proof,fr?/Cadence prévue au départ par jour · 42/:/Original daily target · 42/)
  assert.match(data.proof,fr?/Cadence minimale par jour · 48/:/Minimum daily throughput · 48/)
  assert.match(data.proof,fr?/Reste prévu à l’échéance · 15/:/Projected queue at the deadline · 15/)
  const {model,body}=input(data)
  assert.match(model,/gpt-oss-120b/)
  assert.ok(body.messages[1].content.includes(data.proof))
  assert.ok(body.messages[1].content.includes(data.question))
 })
 test(lang+' the last update requests a closeout instead of an impossible forecast',()=>{
  for(const processed of [35,146]){
   const r=pace({...plan,days:1,actual:[{arrivals:26,processed}]})
   const data=paceRequest(r,lang)
   assert.match(data.question,fr?/période est terminée/:/period is over/)
   assert.doesNotMatch(data.proof,/prévues par jour|Projected|forecast|null|undefined|NaN|Cadence testée/)
   assert.match(data.proof,new RegExp((fr?'File constatée':'Observed queue')+' · '+(146-processed)+'\\n'))
   assert.ok(input(data))
  }
 })
}
test('An absent or unvalidated projection cannot become a request',()=>{
 for(const r of [null,pace({}),{...pace(plan),stock:'CALL ME'},{...pace(plan),delta:NaN}])assert.equal(paceRequest(r,'fr'),null)
 assert.equal(paceRequest(pace(plan),'de'),null)
})
test('Keep plain advice, stripping optional list markers but no quantities',()=>{
 const fr='Une hausse des arrivées pourrait aggraver le retard.\nLa cadence est-elle réaliste ?\nVérifiez les volumes reçus demain.'
 const en='A spike could widen the gap. Can the team sustain this pace? Compare actual and planned arrivals.'
 assert.equal(paceAdvice(fr,'fr'),fr)
 assert.equal(paceAdvice(en,'en'),en)
 assert.equal(paceAdvice('1. **Une hausse des arrivées pourrait aggraver le retard.**\r\n2) La cadence est-elle réaliste ?\n- Vérifiez les volumes reçus demain.','fr'),fr)
 for(const raw of [null,[],undefined,'','La file est vide.','<b>'+fr+'</b>',fr+' 45',fr+' ٣',fr+' %',fr+' http://test.test',fr+' alert(x)',fr.repeat(12),en])assert.equal(paceAdvice(raw,'fr'),'')
})

import {teamQuestion,teamAction} from '../dist/pace-advice.mjs'
import {readPace} from '../dist/pace-data.mjs'
test('The generated check cannot insert an instruction that changes the calculated schedule',()=>{
 const q='Le pic d’arrivées est-il ponctuel ?'
 assert.equal(teamQuestion(q),q)
 assert.equal(teamQuestion(q+' Attendez que le volume redescende.'),'')
 assert.equal(teamQuestion('La file sera vide. Le pic est-il ponctuel ?'),'')
 assert.equal(teamQuestion('Qui a prévu de traiter 52 dossiers ?'),'')
 assert.equal(teamQuestion('How will you verify the expected intake?','en'),'How will you verify the expected intake?')
 const r=readPace({...plan,rate:48,wait:2})
 assert.match(teamAction(r),/48 dossiers.*J2.*J4.*66/)
 assert.match(teamAction(r,'en'),/48 per day.*day 2.*day 4.*66/)
 assert.match(teamAction(readPace({...plan,rate:48,wait:1})),/J3.*54/)
 assert.match(teamAction(readPace({...plan,rate:48,wait:4})),/J5.*71/)
 assert.match(teamAction(readPace({...plan,days:1})),/111/)
 assert.equal(teamAction({}),'')
})
