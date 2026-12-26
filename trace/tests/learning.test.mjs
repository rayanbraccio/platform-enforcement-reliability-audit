import test from 'node:test'
import assert from 'node:assert/strict'
import {learningTopics,searchLearning,openLearning} from '../dist/learning.mjs'
import {calc} from '../dist/context.mjs'

const fr=(first)=>first,en=(_,second)=>second
const topics=learningTopics(fr)

test('Help covers matching topics and all eight films in both languages',()=>{
 const translated=learningTopics(en)
 assert.deepEqual(topics.map(x=>x.items.length),translated.map(x=>x.items.length))
 for(const sections of [topics,translated]){
  const content=sections.flatMap(x=>x.items)
  assert.equal(new Set(content.map(x=>x.title)).size,26)
  assert.deepEqual([...new Set(content.map(x=>x.film).filter(Boolean))].sort(),
   ['connections','documents','home','projects','results','routines','setup','simulation'])
  for(const item of content)assert.ok(item.steps.length>=1&&item.steps.length<=3)
 }
})

test('Help searches across sections with accent, punctuation and case folding',()=>{
 assert.deepEqual(searchLearning(topics,'   ',4),topics[4].items)
 assert.deepEqual(searchLearning(topics,'DÉLAIS DÉPASSÉS'),searchLearning(topics,'deLais    depasses'))
 assert.equal(searchLearning(topics,'airtable jeton',0)[0].title,'Comment ouvrir une table Airtable ?')
 assert.equal(searchLearning(topics,'12 mo capture')[0].title,'Comment lire une capture d’écran ?')
 assert.equal(searchLearning(topics,'zxcvuypqkk').length,0)
 assert.equal(searchLearning(learningTopics(en),'missed deadline').length,2)
})

test('The first-use prompt really produces the expected local answer',()=>{
 for(const [lang,t] of [['fr',fr],['en',en]]){
  const [,example,answer]=learningTopics(t)[0].items[0].steps
  const prompt=example.match(/[«“]([^»”]+)[»”]/)[1].trim()
  const result=calc(prompt,lang).b.summary
  assert.match(result,/12 (jours|days)/)
  assert.match(answer,/12 (jours|days)/)
 }
})

test('Help renders the practice action and filters its own text without echoing user input',()=>{
 const stub=()=>({addEventListener(key,fn){this[key]=fn},setAttribute(name,value){this[name]=value}})
 const input={value:'',...stub()},details={},buttons=topics.map(stub)
 const count={},results={querySelector(){return details}}
 const hub={querySelector:q=>({input,'.learnStatus':count,'#learnResults':results})[q],querySelectorAll:()=>buttons}
 const old=globalThis.document
 globalThis.document={querySelector:()=>hub}
 try{
  let html
  openLearning({t:fr,modal:(_,body)=>html=body,esc:x=>x,ic:()=>''})
  assert.match(html,/data-act="practice"/)
  assert.match(html,/data-act="reels"/)
  assert.match(results.innerHTML,/data-act="film:home"/)
  input.value='<svg onload=bad()>'
  input.input()
  assert.match(count.textContent,/Aucun résultat/)
  assert.equal(results.innerHTML,'')
  input.value='Trello'
  input.input()
  assert.equal(details.open,true)
  buttons[2].click()
  assert.equal(input.value,'')
  assert.equal(buttons[2]['aria-pressed'],'true')
  assert.match(results.innerHTML,/data-act="film:connections"/)
 }finally{
  if(old===undefined)delete globalThis.document
  else globalThis.document=old
 }
})
