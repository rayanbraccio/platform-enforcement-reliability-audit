import test from 'node:test'
import assert from 'node:assert/strict'
import {learningTopics,searchLearning,openLearning,workloadExample} from '../dist/learning.mjs'
import {calc} from '../dist/context.mjs'

const fr=(first)=>first,en=(_,second)=>second
const topics=learningTopics(fr)

test('Help covers matching topics and all eight films in both languages',()=>{
 const translated=learningTopics(en)
 assert.deepEqual(topics.map(x=>x.items.length),translated.map(x=>x.items.length))
 for(const sections of [topics,translated]){
  const content=sections.flatMap(x=>x.items)
  assert.equal(new Set(content.map(x=>x.title)).size,34)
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
 assert.match(searchLearning(topics,'suivi résolution')[0].title,/comparer deux suivis/)
 assert.match(searchLearning(topics,'cellule vide')[0].title,/vérification locale/)
 assert.match(searchLearning(learningTopics(en),'dashboard')[0].title,/create a dashboard/)
 assert.equal(searchLearning(learningTopics(en),'missed deadline').length,2)
})

test('The progress guide explains the example, import, local storage and optional review in both languages',()=>{
 for(const [t,query,headers,adjusted,consent] of [
  [fr,'mesurer progrès',/Groupe, Cas avant, Total avant, Cas après, Total après/,/72 %/,/appareil.*facultative/],
  [en,'track progress',/Group, Count before, Total before, Count after, Total after/,/72%/,/device.*optional/]
 ]){
  const sections=learningTopics(t),[topic]=searchLearning(sections,query)
  assert.ok(sections[1].items.includes(topic))
  for(const pattern of [headers,adjusted,consent])assert.match(topic.steps.join(' '),pattern)
  const {answer,search}=showHelp(t)
  search.value=query
  search.input()
  assert.match(answer.innerHTML,/data-act="impact"/)
 }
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

test('The workload example recomputes when daily intake changes in both languages',()=>{
 for(const t of [fr,en]){
  for(const [inbound,days] of [[10,6],[20,12],[25,24]]){
   const {summary,question}=workloadExample(t,inbound)
   assert.match(summary,new RegExp(days+' (jours|days)'))
   assert.match(question,new RegExp('(?:reçoit |receive )'+inbound))
  }
  assert.match(workloadExample(t,30).summary,/stable|flat/)
 }
})

function showHelp(t){
 const element=()=>({
  value:'',dataset:{},addEventListener(key,fn){this[key]=fn},setAttribute(name,value){this[name]=value},
  querySelectorAll:()=>[],getBoundingClientRect:()=>({top:100}),focus(){this.focused=true}
 })
 const nodes=new Map(),buttons=topics.map(element)
 const get=q=>{if(!nodes.has(q))nodes.set(q,element());return nodes.get(q)}
 const main={querySelector:get,querySelectorAll:()=>buttons}
 const old=globalThis.document
 globalThis.document={querySelector:q=>{assert.equal(q,'#main');return main}}
 try{
  openLearning({t,esc:x=>x,ic:()=>'',modal:()=>assert.fail('The help page must not open a dialog')})
 }finally{
  if(old===undefined)delete globalThis.document
  else globalThis.document=old
 }
 return {get,buttons,main,answer:get('#learnAnswer'),search:get('.learnSearch input')}
}

test('Help is a standalone page with one complete answer, a hands-on example and direct navigation',()=>{
 const {get,buttons,main,answer}=showHelp(fr)
 assert.match(main.innerHTML,/data-act="practice"/)
 assert.match(main.innerHTML,/data-act="reels"/)
 assert.doesNotMatch(main.innerHTML+answer.innerHTML,/<(dialog|details|summary)\b|24 secondes/)
 assert.match(answer.innerHTML,/Tickets reçus par jour/)
 assert.match(get('.learnOutcome').innerHTML,/12 jours/)
 answer.onclick({target:{closest:()=>({dataset:{received:'10'}})}})
 assert.match(get('.learnOutcome').innerHTML,/6 jours/)
 assert.match(get('.learnQuote').textContent,/reçoit 10/)
 get('.learnNext').onclick()
 assert.match(answer.innerHTML,/data-act="film:setup"/)
 assert.match(answer.innerHTML,/Donnez un nom/)
 get('.learnPrev').onclick()
 assert.match(answer.innerHTML,/Tickets reçus par jour/)
 buttons[2].click()
 assert.match(answer.innerHTML,/Notion/)
 assert.match(answer.innerHTML,/data-act="film:connections"/)
 get('.learnList').onclick({target:{closest:()=>({dataset:{helpItem:'2'}})}})
 assert.equal(get('#learnTitle').focused,true)
 assert.doesNotMatch(answer.innerHTML,/data-act="film:connections"/)
 assert.match(answer.innerHTML,/Google Sheets/)
})

test('Search never echoes input and shows bounded groups with access to every result',()=>{
 const {get,buttons,search,answer}=showHelp(en)
 search.value='<svg onload=bad()>'
 search.input()
 assert.equal(get('.learnStatus').textContent,'No results')
 assert.equal(get('.learnEmpty').hidden,false)
 assert.equal(answer.innerHTML,'')
 assert.equal(get('.learnList').innerHTML,'')
 get('.learnEmpty button').onclick()
 assert.equal(search.value,'')
 assert.equal(search.focused,true)
 search.value='Trello'
 search.input()
 assert.equal(get('.learnMove').hidden,true)
 assert.match(answer.innerHTML,/Trello/)
 assert.match(answer.innerHTML,/JSON/)
 search.value='a'
 search.input()
 const found=searchLearning(learningTopics(en),'a')
 assert.ok(found.length>5)
 assert.equal((get('.learnList').innerHTML.match(/data-help-item=/g)||[]).length,5)
 for(let i=0;i<found.length;i++){
  assert.ok(answer.innerHTML.includes(found[i].title))
  assert.ok(get('.learnList').innerHTML.includes(found[i].title))
  assert.doesNotMatch(answer.innerHTML,/<(dialog|summary|details)\b|24 seconds/)
  get('.learnNext').onclick()
 }
 assert.ok(answer.innerHTML.includes(found[0].title))
 buttons[2].click()
 assert.equal(search.value,'')
 assert.equal(buttons[2]['aria-pressed'],'true')
})
