import test from 'node:test'
import assert from 'node:assert/strict'
import {calc} from '../dist/context.mjs'

const source='120 tickets en attente. L’équipe en traite 30 par jour et en reçoit 20.'
const goal=source+' Peut-on tout finir en 5 jours ?'
const previous={kind:'workload',backlog:120,processed:30,arrivals:20,days:5}
const en='We have 120 tickets pending. We handle 30 and receive 20 per day.'

test('A workload deadline includes all arrivals and computes a minimum integer daily capacity',()=>{
  const {b,proof,scenario}=calc(goal)
  assert.deepEqual(scenario,previous)
  assert.equal(b.verified,true)
  assert.match(b.summary,/5 jours.*70 en attente/)
  assert.match(proof,/220.*120 \+ 20 × 5.*150.*30 × 5/)
  assert.match(proof,/44 par jour.*12 jours.*14 par jour/)
  assert.match(b.draft,/44 par jour/)
  assert.match(calc(goal.replace('120','121')).proof,/71 en attente.*45 par jour/)
  assert.equal(calc(goal.replace('120','1 200')).scenario.backlog,1200)
})

test('A rate or horizon change reuses user inputs without mutating earlier scenarios',()=>{
  const first=Object.freeze(calc(goal).scenario)
  const faster=calc('Et si on en traite 45 par jour ?','fr',first)
  assert.deepEqual(faster.scenario,{...previous,processed:45})
  assert.match(faster.b.summary,/tenable.*5 jours/)
  assert.match(faster.proof,/44 par jour/)
  assert.deepEqual(first,previous)
  const longer=calc('Et en 8 jours ?','fr',goal)
  assert.deepEqual(longer.scenario,{...previous,days:8})
  assert.match(longer.proof,/40 en attente.*35 par jour/)
  const chained=calc('Et si on en reçoit 26 par jour ?','fr',faster.scenario)
  assert.deepEqual(chained.scenario,{...previous,processed:45,arrivals:26})
  assert.match(chained.proof,/25 en attente.*50 par jour/)
  assert.match(calc('Et si nous avions 8 jours ?','fr',source).proof,/40 en attente/)
})

test('English follow-ups work with no initial deadline and with explicit deadlines',()=>{
  assert.match(calc('What if we process 50 tickets per day?','en',en).proof,/4 days/)
  assert.equal(calc('What if we process 50 orders per day?','en',en).scenario,undefined)
  const current=calc(en,'en')
  assert.deepEqual(current.scenario,{...previous,days:null})
  assert.match(current.b.summary,/12 days/)
  assert.match(calc('What if we have 3 days?','en',en).proof,/90 would still be pending.*60 per day/)
  assert.match(calc('What if we handle 50 a day?','en',en).proof,/4 days/)
  assert.match(calc('What about in 5 days?','en',en).proof,/70 would still be pending.*44 per day/)
  assert.match(calc('What if we receive 30 per day?','en',en).proof,/flat/)
  assert.match(calc(en+' Can we finish within 12 days?','en').b.summary,/achievable.*12 days/)
})

test('Count-first, passive, daily and shared-clause rates produce the same result',()=>{
  for(const prompt of [
    '120 dossiers en attente. 20 arrivent et 30 sont traités par jour.',
    '120 dossiers en attente. Chaque jour, nous recevons 20 nouveaux dossiers et traitons 30 dossiers.',
    '120 dossiers en attente. 20 nouveaux dossiers arrivent et 30 sont traités par jour.',
    '120 demandes à traiter. 30 demandes sont traitées et 20 demandes arrivent chaque jour.',
    'Backlog of 120 tickets. 30 tickets are closed daily and 20 tickets arrive daily.',
    '120 open tickets, 20 arrive and 30 are processed per day.',
    '120 tickets en attente. On en reçoit 20 et on en traite 30 par jour.',
    '120 commandes en attente. 20 nouvelles commandes par jour et 30 traitées par jour.'
  ])assert.deepEqual(calc(prompt).scenario,{...previous,days:null},prompt)
})

test('Zero daily rates and increasing backlogs are handled without infinite clearance estimates',()=>{
  assert.match(calc('Et si on en traite 0 par jour ?','fr',goal).proof,/220 en attente.*44 par jour.*augmenterait de 20/)
  assert.match(calc('Et si on en reçoit 0 par jour ?','fr',source).proof,/4 jours/)
  assert.match(calc('Et si on en traite 20 par jour ?','fr',source).proof,/stable.*21 traitements/)
  assert.match(calc('Et si on en traite 30 par jour ?','fr',goal.replace('120','10')).b.summary,/1 jour\./)
})

test('Reject uncertain inputs or scopes and never present a simplified deadline as verified proof',()=>{
  for(const input of [
    goal.replace('en 5','en 0'),goal.replace('en 5','en 2 ou 5'),
    goal.replace('120','0'),goal.replace('120','-120'),goal.replace('120','99999999999999999'),
    goal.replace('30','30,5'),goal.replace('30','20 à 30'),goal.replace('30','30 %'),
    goal.replace('30','30 commandes'),goal.replace('30','30 par agent'),goal.replace('par jour','par semaine'),
    goal.replace('et en reçoit','et ne reçoit pas'),goal.replace('et en reçoit','. On en reçoit'),
    goal+' Hors nouvelles arrivées.',goal+' Sans les nouvelles demandes.',goal+' Par personne.',
    goal+' On en reçoit aussi 10.',en+' Excluding new arrivals.',en+' Each agent.',en+' In 3 business days.'
  ]){
    const r=calc(input)
    assert.equal(r.scenario,undefined,input)
    assert.equal(r.proof,'',input)
    assert.ok(!r.b.verified,input)
  }
  assert.match(calc(source.replace('par jour','par semaine')).proof,/12 semaines/)
})

test('Follow-ups need one explicit change and a valid previous user scenario',()=>{
  for(const prev of ['',{},calc(goal),calc(goal).proof,{...previous,days:0},{...previous,backlog:-5},
    {...previous,processed:'30'},{...previous,arrivals:1.5},{...previous,kind:'forecast'},null]){
    assert.equal(calc('Et en 8 jours ?','fr',prev).scenario,undefined)
  }
  for(const change of ['Et 40 ?', 'Et si on traite 60 ?', 'Et en 0 jours ?', 'Et si on en traite 45 par semaine ?',
    'Et si on en traite 45 par jour et en reçoit 30 ?', 'Et si on en traite 45 par jour sans les arrivées ?',
    'Et pour 12 % ?', 'Et 30 par jour ?', 'What if we handle 50 cases per day?']){
    assert.equal(calc(change,'fr',previous).scenario,undefined,change)
  }
  assert.deepEqual(calc(goal,'fr',{...previous,days:90}).scenario,previous)
})
