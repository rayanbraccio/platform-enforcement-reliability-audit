import {test} from 'node:test'
import assert from 'node:assert/strict'
import {shell} from '../dist/surface.mjs'
import {catalogue,matches} from '../dist/toolbox.mjs'
import {decisionResult} from '../dist/decision.mjs'

const fr=(a,b)=>a,en=(a,b)=>b
const bt=(key,content,icon,cls)=>`<button data-action="${key}" class="${cls}">${content}</button>`
const entry=t=>shell({t,bt,ic:()=>'',composer:'<textarea></textarea>'})

test('One input area and three shortcuts in each language, all present in the tool catalogue',()=>{
 for(const t of [fr,en]){
  const home=entry(t)
  assert.equal(home.match(/<textarea>/g).length,1)
  assert.equal(home.match(/<h1 /g).length,1)
  assert.doesNotMatch(home,/quiz|miniPop|data-action="practice"/i)
  const shortcuts=Array.from(home.matchAll(/data-action="([^"]+)" class="shortcut11/g),m=>m[1])
  assert.deepEqual(shortcuts,['compare-files','dashboard','sim-tab:capacity'])
  const actions=catalogue(t).flatMap(([,items])=>items.map(([a])=>a))
  assert.equal(new Set(actions).size,actions.length)
  for(const a of [...shortcuts,'decision','paste','upload'])assert.ok(actions.includes(a))
 }
 assert.match(entry(fr),/Repérez les dossiers à traiter/)
 assert.match(entry(en),/See which cases/)
})

test('Visitors can see the purpose, example finding and output formats before entering any data',()=>{
 for (const [t,problem,outcome,cta] of [
  [fr,'retards et les dossiers manquants','78 résolutions','Voir les 5 dossiers'],
  [en,'overdue and missing cases','78 resolutions','Review the 5 cases']
 ]){
  const home=entry(t),lead=home.split('<textarea>')[0]
  assert.ok(lead.includes(problem))
  assert.match(lead,/PDF.*Excel/)
  assert.ok(home.includes(outcome))
  assert.ok(home.includes(cta))
  assert.equal((home.match(/<small>.+?<\/small>/g)||[]).length,3)
 }
})

test('Case preview counts match the observed data before user assumptions',()=>{
 const initial=decisionResult()
 for(const t of [fr,en]){
  const home=entry(t).split('<figure class="caseArt11">')[1].split('</figure>')[0]
  assert.equal(home.match(/<rect /g).length,initial.total)
  for(const [cls,n] of [['done',initial.closed],['open',initial.open],['missing',initial.unknown]]){
   assert.equal(home.split('<rect ').slice(1).filter(cell=>cell.split('/>')[0].includes('class="'+cls+'"')).length,n)
  }
 }
})

test('Tool search tolerates mixed case, missing accents, spacing and word order',()=>{
 assert.ok(matches('Changer un délai','  DELAI   changer '))
 assert.ok(matches('Équipe et capacité','equipe capacite'))
 assert.ok(matches('Compare snapshots','Snap compare'))
 assert.ok(matches('Dashboard','  '))
 assert.equal(matches('Importer un fichier','fichier projet'),false)
})
