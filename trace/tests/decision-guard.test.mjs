import test from 'node:test'
import assert from 'node:assert/strict'
import {limits,checkedReply} from '../dist/decision-guard.mjs'
import {prepareReview,estimate} from '../dist/guidance.mjs'
const s={kind:'workload',backlog:120,processed:45,arrivals:20,days:5}
const opts={guarded:true,review:true,lang:'fr'}
test('the last feasible pace and first failing pace are distinguished',()=>{
 const proof=limits(s,'fr')
 assert.match(proof,/tient à 44 .*À 43, il en reste 5/)
 assert.match(proof,/45 traitements .*21 arrivées.*Dès 22/)
 assert.equal(estimate(s,44).left,0)
 assert.equal(estimate(s,43).left,5)
 assert.match(limits({...s,processed:12},'en'),/without new arrivals, 60/)
 const {guarded,data}=prepareReview({q:'Nous avons 120 tickets en attente. L’équipe en traite 45 par jour et en reçoit 20. Peut-on promettre de tout finir en 5 jours ?',src:'',lang:'fr',review:true})
 assert.ok(guarded)
 assert.ok(data.proof.endsWith(proof))
})
test('the same boundary holds for uneven division, zero rates and exact ties',()=>{
 for(const days of [1,2,3,7,30])for(const backlog of [1,7,36,380])for(const arrivals of [0,1,7,42])for(const processed of [0,5,50]){
  const v={...s,days,backlog,arrivals,processed}
  const {minimum,limit}=estimate(v,processed)
  const projected=limits(v,'en')
  assert.equal(estimate(v,minimum).left,0)
  assert.ok(estimate(v,minimum-1).left>0)
  assert.ok(projected.includes(minimum+' processed daily'))
  if(limit>=0){
    assert.equal(estimate({...v,arrivals:limit},processed).left,0)
    assert.ok(estimate({...v,arrivals:limit+1},processed).left>0)
    assert.ok(projected.includes('up to '+limit+' daily'))
  }else assert.ok(projected.includes('Even without'))
 }
})
test('model prose cannot overwrite the computed workload boundary in decision review',()=>{
 for(const raw of ['44 traitements par jour ne suffisent pas.','Volume\nQuel est votre plan si 21 arrivées font manquer le délai ?','Staffing\nDoes a rate of 44 fail?', 'Complexité\nQuel est le seuil impossible à respecter ?','__proto__\nWhat if?']){
  const safe=checkedReply(raw,opts)
  assert.doesNotMatch(safe,/44|21|impossible|__proto__/)
 }
 assert.match(checkedReply('Absences\nQuels agents seront présents ?',opts),/absence.*\n.*\nQuels agents/)
 assert.match(checkedReply('Timing\nWhen is the last intake?',{...opts,lang:'en'}),/after the shift ends/)
 assert.match(checkedReply('44 is too slow',{...opts,review:false}),/écarté/)
 assert.equal(checkedReply('Other task 44',{...opts,guarded:false}),'Other task 44')
})

test('tolerant labels retain the risk class while discarding generated arithmetic',()=>{
 const raw='**Risque principal** – Volume de demandes élevé (à 44, le délai est manqué).\n\nQuestion : Quel était le pic récent ?'
 const kept=checkedReply(raw,opts)
 assert.match(kept,/pic d’arrivées/)
 assert.match(kept,/Quel était le pic récent/)
 assert.doesNotMatch(kept,/44|manqué/)
 assert.match(checkedReply('Absences ou volume',opts),/écarté/)
 assert.match(checkedReply('Aucun risque concernant le volume',opts),/écarté/)
 assert.match(checkedReply('Primary risk: staff availability\n\nWho can cover the shift?',{...opts,lang:'en'}),/Who can cover the shift/)
})
