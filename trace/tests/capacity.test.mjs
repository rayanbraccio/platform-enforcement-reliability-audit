import test from 'node:test'
import assert from 'node:assert/strict'
import {capacity} from '../dist/capacity.mjs'
const fr='Mon équipe de 5 personnes doit traiter 800 dossiers avant vendredi. Nous recevons 100 nouvelles demandes par jour. '
const en='Our team of 5 must process 800 cases by Friday. We receive 100 new requests per day. '
const norm=s=>s.replace(/\s/g,' ')
test('Deadline alone is insufficient and new arrivals are not automatically added',()=>{
  const result=capacity(fr+'Comment organiser le travail et quelles informations te manquent ?')
  assert.equal(result.questions.length,2)
  assert.match(result.questions[0],/jours de travail/)
  assert.match(result.questions[1],/en plus/)
  assert.doesNotMatch(result.draft,/\d+ jours|1.200/)
  assert.equal(capacity(en,'en').questions.length,2)
  assert.equal(capacity(fr+'4 jours ouvrés. Faut-il inclure les nouvelles demandes ?').questions.length,1)
  assert.equal(capacity(fr+'4 jours ouvrés, sans les nouvelles demandes, nouveaux dossiers inclus.').questions.length,1)
})
test('Fixed workload stated in French and English',()=>{
  const a=capacity('5 personnes, 800 dossiers en attente, 100 nouvelles demandes par jour pendant 4 jours ouvrés, tout doit être terminé, nouveaux dossiers inclus. Quel rythme par personne et par jour ?')
  assert.match(norm(a.summary),/1 200.*4 jours.*300 par jour.*60 par personne/)
  assert.equal(a.questions.length,0)
  assert.match(capacity(en+'4 working days, including new requests.','en').summary,/1,200.*300 per day.*60 per person/)
  assert.match(capacity(fr+'Sur 4 jours de travail, hors nouvelles demandes.').summary,/800.*200 par jour.*40 par personne/)
  assert.match(capacity(en+'4 days, existing cases only.','en').summary,/800.*200 per day.*40 per person/)
})
test('Uncertain counts, incompatible periods, per-agent rates and clearance estimates abstain',()=>{
  for(const s of ['120 tickets en attente. L’équipe en traite 30 par jour et en reçoit 20.',
  '5 personnes, 120 tickets en attente. On traite 30 par jour et reçoit 20 par jour. Quand le stock sera-t-il écoulé ?',
  fr+'0 jours, nouvelles demandes incluses.',fr+'4 jours ou 5 jours, nouvelles demandes incluses.',
  fr.replace('100 nouvelles','100,5 nouvelles'),fr.replace('par jour','par semaine'),fr.replace('par jour','par jour par personne'),
  en.replace('of 5','of 0'),en+'4 working days. We handle 200 cases per day.'])assert.equal(capacity(s),null,s)
})
