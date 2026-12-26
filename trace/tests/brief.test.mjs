import test from 'node:test'
import assert from 'node:assert/strict'
import {brief} from '../dist/brief.mjs'

const summary=(s,l)=>brief(s,l).summary.replace(/\s/g,' ')
test('FR and EN changes identify magnitude, percentage points and zero bases',()=>{
  assert.equal(summary('CA passé de 120 000 € à 96 000 €'),'Baisse de 24 000 € (20 %).')
  assert.match(summary('Revenue from $30,000 to $35,000','en'),/5,000.*16.67 %/)
  assert.match(summary('Taux de 34,4 % à 17,2 %'),/17,2 points.*50 %/)
  assert.match(summary('Time from 10 min to 7 min','en'),/3 min.*30 %/)
  assert.equal(summary('de 0 à 15 commandes'),'Hausse de 15 commandes.')
  assert.equal(summary('de 10 à 10'),'Valeur stable.')
})
test('Queue forecast accounts for incoming demand and requires matching periods',()=>{
  assert.match(summary('Nous avons 120 tickets en attente. L’équipe en traite 30 par jour et en reçoit 20. Que prioriser ?'),/12 jours/)
  assert.match(summary('We have 120 tickets pending, we handle 30 and receive 18 per day','en'),/10 days/)
  assert.match(summary('60 tickets en attente. On traite 15 par jour et reçoit 75.'),/augmenterait de 60 par jour/)
  assert.match(summary('55 tickets en attente. On traite 15 par jour et reçoit 15.'),/stable/)
  for(const s of ['On traite 15 par jour et reçoit 75 par semaine.','On traite 30 par jour.','On reçoit 50 par jour et traite 10 %.']){
    assert.equal(summary('120 tickets en attente. '+s),'120 dossiers en attente.')
  }
})
test('Count-first queue rates share an explicit period only within a clause',()=>{
  const q='120 tickets en attente. '
  const result=brief(q+'20 arrivent et 30 sont traités par jour. Combien de jours pour vider la file ?')
  assert.match(result.summary,/12 jours/)
  assert.match(result.facts[0],/10 dossiers par jour/)
  assert.match(summary(q+'30 tickets sont traités et 20 tickets arrivent chaque jour.'),/12 jours/)
  assert.match(summary('120 tickets pending. 20 arrive and 30 are processed per day.','en'),/12 days/)
  for(const text of ['20 arrivent et 30 sont traités.', '20 arrivent. 30 sont traités par jour.',
    '20 arrivent par semaine et 30 sont traités par jour.', '20 arrivent à échéance et 30 sont traités par jour.',
    '20 arrivent et 30 commandes sont traitées par jour.', '10 à 20 arrivent et 30 sont traités par jour.',
    '20,5 arrivent et 30 sont traités par jour.', '20 arrivent et 30 % sont traités par jour.',
    '20 arrivent et 25 arrivent et 30 sont traités par jour.']){
    assert.equal(summary(q+text),'120 dossiers en attente.',text)
  }
})
test('Share, reversed share, goal and OCR-style KPI lines',()=>{
  assert.equal(summary('Sur 200 commandes, 18 en retard'),'18 / 200 = 9 %')
  assert.equal(summary('12 late orders out of 80','en'),'12 / 80 = 15 %')
  assert.match(summary('Objectif : 600 €\nRéalisé : 480 €'),/80 %.*120 €/)
  assert.match(summary('Sales 80 vs target 100','en'),/80 %/)
})
test('Refuse incompatible measures, missing values or impossible denominators',()=>{
  for(const s of ['de 2020 à 2024','Disponible de 9 h à 18 h','de 25 à 75 ans','de 50 commandes à 12 €', 'de 5 € à 8 $','sur 0 tickets, 8 en retard','18 en retard sur 12','Marge 25 %\nCA 110 €','Qualité en baisse','']){
    const b=brief(s)
    assert.ok(b.questions.length)
    assert.doesNotMatch(b.summary,/[%=]|NaN|Infinity/)
  }
})
test('Tasks extract urgency from notes and support follow-up',()=>{
  const b=brief('Que prioriser ?\nPréparer le bilan\nEnvoyer le devis urgent\nRelancer le client')
  assert.deepEqual(b.facts,['Envoyer le devis urgent'])
  assert.match(b.draft,/devis/)
  for(const s of ['Que prioriser ?', 'Pourquoi mes ventes baissent ?', 'Quel est mon bilan ?', 'Des tickets en retard ?']){
    const b=brief(s)
    assert.ok(b.questions[0].endsWith('?')&&b.actions.length)
    assert.deepEqual(Object.keys(b),['title','summary','facts','actions','questions','draft'])
  }
})
