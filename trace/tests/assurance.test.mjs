import test from 'node:test'
import assert from 'node:assert/strict'
import {interpret,threshold} from '../dist/nlp.mjs'
import {calc,maskRequest} from '../dist/context.mjs'
import {bounds,mix} from '../dist/assurance.mjs'
import {input} from '../api/assistant.mjs'

test('Compound durations, working calendars, negative directives',()=>{
 for(const s of ['1 h 30','1h30','1 h 30 min','1 hour 30 minutes','90 minutes'])assert.equal(interpret(s).hours,1.5,s)
 for(const s of ['1 h 67','2 heures ouvrées','5 business days','1 h ou 2 h','avant 17h30','2 jours de travail','not duplicates'])assert.equal(interpret(s).hours,null,s)
 assert.equal(interpret('N’affiche pas les doublons, je veux les remboursements partiels.').intent,'refund')
 assert.equal(interpret('Do not show duplicate payments.').intent,'unknown')
 assert.equal(threshold('Répondre sous 1h30.'),1.5)
 assert.equal(threshold('Répondre sous 1h si urgent.'),null)
 assert.equal(threshold('Reply within 48 hours unless assigned.'),null)
})
test('Missing outcomes, disjoint groups, integer thresholds, time limits',()=>{
 const s='Cas fictif. 18 comptes ont un recours accepté. L’équipe a coché les 18 tâches. Le dernier relevé montre 12 comptes actifs, 4 bloqués et 2 absents du fichier. La direction vise au moins 75 % de comptes actuellement actifs sur ces 18. Que peut-on affirmer ? Peut-on aussi confirmer que les réactivations ont eu lieu dans les 48 heures suivant la décision ? Que demander à l’équipe ?'
 const r=calc(s,'fr')
 assert.match(r.proof,/indéterminé.*66,67 %.*77,78 %.*14 cas.*48 h/)
 assert.match(r.b.actions.join(' '),/horodatages/)
 assert.match(calc(s.replace('75','80'),'fr').proof,/impossible.*15 cas/)
 assert.match(calc(s.replace('12 comptes','11 comptes'),'fr').proof,/ne permettent pas/)
 assert.match(calc('18 accounts in total. 12 active, 4 blocked and 2 missing. Our target is 75% active accounts. Can we conclude?','en').proof,/uncertain.*66.67 %.*77.78 %/)
 assert.match(bounds(100,29,3,29,'en').summary,/Target met/)
 assert.equal(bounds(0,0,0,55),null)
 assert.equal(bounds(3,2,2,100),null)
})
test('Simpson reversal, weighted rates and aggregation evidence',()=>{
 const s='Bilan qualité fictif. Semaine 1 : dossiers simples 98 conformes sur 100, dossiers complexes 90 conformes sur 100. Semaine 2 : dossiers simples 388 conformes sur 400, dossiers complexes 89 conformes sur 100. La qualité s’améliore-t-elle ?'
 assert.match(calc(s,'fr').proof,/94 %.*95,4 %.*93 %.*Simpson/)
 assert.match(calc(s.replace('388','488'),'fr').proof,/ne permettent pas/)
 const en='Week 1. Simple cases 98 compliant out of 100, complex cases 90 compliant out of 100. Week 2. Complex cases 89 compliant out of 100, simple cases 388 compliant out of 400. Did quality improve?'
 assert.match(calc(en,'en').proof,/94 %.*95.4 %.*93 %.*Simpson/)
 assert.equal(mix([['X',1,1,1,1],['x',1,1,2,2]]),null)
})
test('Local masking excludes the image and covers preview, history and proof',()=>{
 const data={question:'ID: R-100 contact test@example.net ou 06 01 02 03 04',transcript:'ID: R-100',history:'Test@example.net',proof:'ID: R-100',image:'private'}
 const r=maskRequest(data)
 assert.doesNotMatch(JSON.stringify(r),/private|R-100|example|06 01/)
 assert.equal(r.transcript,r.proof)
 assert.ok(r.question.includes(r.transcript))
 assert.ok('image' in data)
})
test('Both model requests receive proof, and deep reserves additional quota',()=>{
 const q={question:'Analyse',lang:'fr',proof:'66,67 %'}
 const quick=input(q),deep=input({...q,deep:true})
 assert.ok(quick.body.messages[1].content.includes(q.proof))
 assert.ok(deep.body.messages[1].content.includes(q.proof))
 assert.equal(deep.body.reasoning_effort,'medium')
 assert.ok(deep.units>quick.units)
})
test('A direct target change can reuse approved context, never model output',()=>{
 const source='18 comptes au total. 12 actifs, 4 bloqués et 2 absents du fichier. Notre objectif est de 75 % de comptes actifs.'
 assert.match(calc('Et à 80 % ?','fr',source).proof,/impossible.*Même population.*15 cas/)
 assert.equal(calc('Et à 80 % ?','fr').proof,'')
 assert.equal(calc('Et à 80 % ?','fr',source+' 60 % en juin.').proof,'')
})
test('Review target and timed resolution are separate questions in ordinary language',()=>{
 const q='Sur 18 dossiers, 12 sont résolus, 4 restent ouverts et 2 sont absents du relevé. Peut-on confirmer que 75 % des dossiers ont été résolus sous 48 h ?'
 assert.match(calc(q,'fr').proof,/indéterminé.*66,67 %.*77,78 %.*14 cas.*48 h.*horodatages/)
 assert.match(calc('Et à 80 % ?','fr',q).proof,/impossible.*15 cas/)
 assert.match(calc('Of 18 cases, 12 are resolved, 4 remain open and 2 are missing. Can we confirm that 75% were resolved within 48 hours?','en').proof,/uncertain.*66.67 %.*77.78 %.*timestamp/)
 assert.match(calc(q.replace('12 sont','10 sont'),'fr').proof,/ne permettent pas/)
})
