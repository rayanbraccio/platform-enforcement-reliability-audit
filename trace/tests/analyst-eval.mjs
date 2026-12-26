// Run with node tests/analyst-eval.mjs (add --details for evidence).
// Fixed synthetic tasks, not an estimate of accuracy in the wild. No model or network.
// Each check looks for the expected figures and/or a relevant clarification in the
// local answer. Wording checks can miss paraphrases or accept inconsistent prose.
// A follow-up gets only the prior user question. A missed check does not fail CI.
import {calc} from '../dist/context.mjs'

const fold=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/(\d),(\d)/g,'$1.$2').replace(/\s+/g,' ')
const n=x=>new RegExp('(?<![0-9.])'+String(x).replace('.','\\.')+'(?![0-9]|\\.\\d)')
const pct=x=>new RegExp(n(x).source+'\\s*%')
const days=x=>new RegExp(n(x).source+'\\s*(?:jours?|days?)\\b')
const all=(...checks)=>({evidence})=>checks.every(re=>re.test(evidence))
const ask=topic=>({questions,summary})=>questions.length>0&&topic.test(questions)
  &&!/\d+\s*(?:%|(?:jours?|days?)\b)/.test(summary)
const uncertain=/incertain|indetermine|a confirmer|non confirme|uncertain|unconfirmed|inconclusive/
const missed=/impossible|non atteint|manque|missed|unreachable|shortfall/
const fr='84 tickets en attente. L’équipe en traite 27 par jour et en reçoit 15.'
const en='We have 105 tickets pending. We handle 40 per day and receive 25 per day.'
const accounts='40 accounts in total, 31 active, 6 blocked and 3 missing. Our target is 80% active accounts.'
const cases=[]
function check(group,lang,question,expected,test,previous=''){
  cases.push({group,lang,question,expected,test,previous})
}

check('Flow','fr',fr+' Quand la file sera-t-elle vide ?','7 j, net 12/j',all(days(7),n(12)))
check('Flow','en','63 tickets pending. We handle 18 per day and receive 22 per day. Can we catch up?',
  'grows by 4/day',all(n(4),/grow|increase|rises?|adds?/))

// End-of-day balance = opening volume + arrivals - completions. All rates are team totals.
check('Deadline','fr',fr+' Peut-on tout finir en 3 jours ?',
  '48 encore en attente, il faut 43/j',all(n(48),n(43)))
check('Deadline','en',en+' Can we finish everything in 5 days?',
  '30 left, 46/day needed',all(n(30),n(46)))
check('Deadline','fr','150 dossiers en attente. On en reçoit 10 par jour et on en traite 35 par jour. Peut-on finir en 6 jours ?',
  'pile dans les délais, 35/j',all(n(35),/(?:6\s*jours?|atteint|possible|tenable|respect|suffi|exact|oui\b|a temps|aucun retard|\b0 dossier)/))
check('Deadline','en','90 cases pending. We process 12 per day and receive 15 per day. Can we finish in 3 days?',
  '99 left, 45/day needed',all(n(99),n(45)))

check('Follow-up','fr','Et si on en traite 36 par jour ?','4 j, net 21/j',all(days(4),n(21)),fr)
check('Follow-up','en','What if we have 3 days?','51 left, 57/day needed',all(n(51),n(57)),en.replace('105','96'))

// Unequal denominators, percentage points, and a shift in case complexity.
check('KPI','fr','Centre A, 3 erreurs sur 20. Centre B, 7 erreurs sur 180. Quel taux global ?',
  '10/200 = 5 %',all(n(10),n(200),pct(5)))
check('KPI','en','Our conversion rate rose from 25% to 30%. What changed?',
  '+5 pp, +20% relative',all(/5\s*(percentage )?(points?|pp\b|pts?\b)/,pct(20),/increase|gain|rose|up\b/))
check('KPI','fr','Semaine 1. Dossiers simples 90 conformes sur 100, dossiers complexes 70 conformes sur 100. Semaine 2. Dossiers simples 352 conformes sur 400, dossiers complexes 68 conformes sur 100. La qualité progresse-t-elle ?',
  '80 % puis 84 %, 78 % à répartition fixe',all(pct(80),pct(84),pct(78),/baisse|simpson|recul/))
check('KPI','en','Week 1. Easy cases 49 compliant out of 50, difficult cases 45 compliant out of 50. Week 2. Difficult cases 44 compliant out of 50, easy cases 144 compliant out of 150. Did quality improve?',
  '94% both periods, 92% at initial mix',all(pct(94),pct(92),/mix|weight|adjust|standardis/))

check('Outcomes','fr','50 dossiers au total. 37 résolus, 9 encore ouverts, 4 absents. Notre objectif de résolution est de 80 %. Peut-on le confirmer ?',
  '74–82 %, indéterminé, seuil de 40',all(pct(74),pct(82),uncertain,n(40)))
check('Outcomes','en',accounts+' Can I confirm the target?',
  '77.5–85%, uncertain, threshold 32',all(pct(77.5),pct(85),uncertain,n(32)))
check('Outcomes','fr','31 comptes au total. 24 actifs, 5 bloqués et 2 absents. Notre objectif est de 85 % de comptes actifs.',
  '27 nécessaires, 26 possibles',all(n(27),n(26),missed))
check('Outcomes','en','What if the target is 90%?','36 needed, 34 possible',all(n(36),n(34),missed),accounts)

// Do not give credit for a generic "clarify" or an answer that merely echoes the input.
check('Clarify','fr','25 comptes au total. 20 actifs, 6 bloqués et 2 absents. Notre objectif est de 80 % de comptes actifs.',
  'incohérence de total',ask(/total|compt|denombr|reparti/))
check('Clarify','en','We have 140 tickets pending. We receive 8 per day. How soon can we finish?',
  'daily throughput missing',ask(/handl|clos|resolv|process|complet|throughput|capacity/))
check('Clarify','fr','80 tickets en attente. On en traite 30 par semaine et on en reçoit 10 par jour. Quel délai prévoir ?',
  'unités de temps incompatibles',ask(/jour|rythme|periode|semaine|unite/))
check('Clarify','en','A team of 5 has 110 cases and 15 new requests per day. What pace do we need by Friday?',
  'working days and scope missing',answer=>ask(/days|schedule|calendar/)(answer)&&/arrival|new|includ|scope/.test(answer.questions))

const details=process.argv.includes('--details')
const totals=new Map()
let passed=0
for(const [i,c] of cases.entries()){
  const {b}=calc(c.question,c.lang,c.previous)
  const output=[b.summary,...b.facts,...b.questions,...b.actions].join(' ')
  const ok=c.test({summary:fold(b.summary),questions:fold(b.questions.join(' ')),evidence:fold([b.summary,...b.facts].join(' '))})
  const counts=totals.get(c.group)??[0,0]
  counts[1]++
  if(ok){passed++;counts[0]++}
  totals.set(c.group,counts)
  console.log(String(i+1).padStart(2,'0'),ok?'PASS':'MISS',c.lang,c.group,'·',c.expected)
  if(details)console.log('  '+[c.previous,c.question].filter(Boolean).join(' → ')+'\n  '+output)
}
console.log([...totals].map(([group,counts])=>group+' '+counts.join('/')).join(' · '))
console.log('Local checks passed',passed+'/'+cases.length,'· Synthetic inputs only · No LLM inference')
