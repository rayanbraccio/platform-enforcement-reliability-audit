import test from 'node:test'
import assert from 'node:assert/strict'
import {archiveText,restoreText,snapshot,searchRecords,toText} from '../dist/archive.mjs'
import {calc} from '../dist/context.mjs'
import {input,handle} from '../api/assistant.mjs'

const x={q:"L’objectif est-il atteint ?",answer:"Baisse de 20 %.",proof:"120 − 24 = 96",at:Date.now(),src:'raw private OCR',file:'private-file.jpg',deep:true,online:true}
const row={id:crypto.randomUUID(),title:'Ventes',updated:x.at,turns:Array.from({length:14},()=>x)}

test('Round-trip over ten turns, preserving answers but not attachments or OCR',()=>{
  const text=archiveText([row])
  assert.doesNotMatch(text,/private/)
  const [r]=restoreText(text)
  assert.equal(r.turns.length,14)
  assert.deepEqual(r.turns[12],snapshot(x))
  assert.equal(searchRecords([r],'baisse').length,1)
  assert.equal(searchRecords([r],'VENTES').length,1)
  assert.equal(searchRecords([{...r,title:'24 000 €'}],'24 000').length,1)
  assert.equal(searchRecords([{...r,title:'24 000 €'}],'24000').length,1)
  assert.equal(searchRecords([r],'private').length,0)
  assert.match(toText(r.turns,'fr'),/GPT-OSS 120B/)
})
test('Reject invalid or duplicate identifiers, wrong formats and non-text messages',()=>{
  for(const value of ['{}',archiveText([row,row]),archiveText([{...row,id:'1:2'}]),archiveText([row]).replace('Baisse de 20 %.','')])assert.throws(()=>restoreText(value))
  assert.throws(()=>snapshot({...x,answer:0}))
})
test('Compound case, verified pace and question instead of invented calendar',()=>{
  assert.match(calc('Nous sommes 5, avec 800 dossiers en attente et 100 nouvelles demandes par jour. Il faut tout finir, nouveaux dossiers inclus, en 4 jours ouvrés. Combien par personne et par jour ?','fr').proof,/60 par personne/)
  assert.match(calc('Mon équipe de 5 personnes doit traiter 800 dossiers avant vendredi. Nous recevons 100 nouvelles demandes par jour.','fr').proof,/Combien de jours/)
})
test('Weighted rates include the group that ends with a period',()=>{
  assert.match(calc('Paris : 12 retards sur 100 commandes. Lyon : 1 retard sur 10. Quel est le taux global ?','fr').proof,/13 \/ 110 = 11,82 %/)
  assert.equal(calc('12 retards sur 100. 1 erreur sur 10. Taux global ?','fr').proof,'')
})
test('Deep inference stays text only and has a larger reservation, normal uses Gemma',()=>{
  const d={lang:'fr',question:'Quel est le taux global ?'}
  assert.match(input(d).model,/gemma-4/)
  assert.equal(input({...d,deep:true,image:'https://test.invalid'}),null)
  assert.ok(input({...d,deep:true}).units>input(d).units)
  assert.match(input({...d,deep:true}).model,/gpt-oss-120b/)
})
test('Do not return reasoning, preserve server budget limit and restrict origins',async()=>{
  let model='',allow=true
  const body=JSON.stringify({lang:'fr',question:'Quels délais ?',deep:true})
  const req=(origin='https://trace.nurturingravioli64.chatgpt.site')=>new Request('https://example.test/analyse',{method:'POST',body,headers:{'content-type':'application/json','content-length':String(body.length),origin}})
  const env={AI:{run:async m=>{model=m;return {choices:[{message:{content:'réponse',reasoning_content:'hidden'}}]}}},BURST:{limit:async()=>({success:true})},LIMIT:{idFromName:()=>1,get:()=>({fetch:async()=>({ok:allow})})}}
  assert.equal((await handle(req('https://other.invalid'),env)).status,403)
  const response=await handle(req(),env)
  assert.match(model,/gpt-oss-120b/)
  assert.deepEqual(await response.json(),{answer:'réponse',truncated:false})
  allow=false
  assert.equal((await handle(req(),env)).status,429)
})
