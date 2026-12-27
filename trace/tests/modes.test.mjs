import test from 'node:test'
import assert from 'node:assert/strict'
import {modes,restoredMode,modeHint,modePanel,recommendation} from '../dist/modes.mjs'
import {input} from '../api/assistant.mjs'
import {readFileSync} from 'node:fs'

const fr=(a,b)=>a,en=(a,b)=>b
test('A previous single response never locks the next request to its old model',()=>{
 for(const item of [undefined,{online:true,deep:true},{online:true,deep:false}])assert.equal(restoredMode(item),'auto')
 assert.equal(restoredMode({online:false}),'local')
 assert.equal(restoredMode({online:true,review:true,deep:true}),'review')
 assert.equal(restoredMode({online:true,dual:true,deep:true}),'dual')
})
for(const [lang,t] of [['fr',fr],['en',en]]){
 test(lang+' the inline controls name their engines and have one selected task',()=>{
  const keys=modes(t).map(m=>m[0])
  assert.deepEqual(keys,['auto','dual','review','local'])
  for(const key of keys){
   const html=modePanel(key,t,()=>'<svg></svg>')
   assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1)
   assert.ok(html.includes('data-act="mode16:'+key+'" aria-pressed="true"'))
   assert.match(html,/Gemma 4 \+ GPT-OSS 120B/)
   assert.doesNotMatch(html,/<select|<option|<dialog|IA standard|Standard AI|IA approfondie|In-depth AI/)
  }
 })
 test(lang+' the advertised model matches the actual text endpoint',()=>{
  for(const [question,model] of [[t('Rédige un bref message.','Draft a short message.'),'Gemma 4'],[t('Combien de jours pour 120 tickets ?','How many days for 120 tickets?'),'GPT-OSS 120B']]){
   const data={question,lang}
   const r=recommendation(t,data,false)
   assert.equal(r.model,model)
   assert.ok(modeHint('auto',t,data,false).startsWith(model))
   assert.match(input({...data,deep:r.deep}).model,r.deep?/gpt-oss-120b/:/gemma-4/)
   assert.equal(recommendation(t,data,true).model,'Gemma 4')
   assert.equal(recommendation(t,{...data,history:'Earlier question'},false).model,'GPT-OSS 120B')
  }
  assert.match(modeHint('dual',t,{},false),/Gemma 4.*GPT-OSS 120B/)
  assert.doesNotMatch(modeHint('local',t,{},false),/Gemma|GPT/)
 })
}
test('Both the home page and the follow-up composer use the inline mode selector',()=>{
 const src=readFileSync(new URL('../dist/assistant.mjs',import.meta.url),'utf8')
 assert.match(src,/<button id="mode11".*aria-controls="modes16"/)
 assert.doesNotMatch(src,/<select|<option|IA standard|Standard AI|IA approfondie|In-depth AI/)
})
