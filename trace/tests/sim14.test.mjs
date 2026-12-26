import test from 'node:test'
import assert from 'node:assert/strict'
import {simulation,comparePolicy,proposedHours,alertLimit} from '../dist/simulation.mjs'

test('the proposed deadline accepts hour counts and one explicit elapsed duration',()=>{
 for(const [text,expected] of [
  ['1,5',1.5],[' 24 ',24],['1h30',1.5],['Répondre sous 1 h 30.',1.5],['Reply within 90 minutes.',1.5],
  ['2 hours and 20 minutes',140/60],['Réponse sous deux jours',48],['SLA of 3 days',72],['31 minutes',31/60]
 ])assert.equal(proposedHours(text),expected,text)
 for(const text of ['','0','-1','87601','reply by 8h','à 8h30','1/2 heure','1 heure et demie','1,5 h 30',
  '1 200 h','24h ± 1h','24 h ou 36 h','48 h sauf dimanche','3 jours ouvrés','Under 12 hours','24 hours if urgent',
  'à 9:30 demain avec 2 h de trajet','5 h 67 min','1h30 ou 90 minutes','8 business hours','sous 2 h'.padEnd(4097,'x')]){
   assert.equal(proposedHours(text),null,text)
 }
})

test('the alert budget keeps tied cases and ignores duplicate/invalid rows',()=>{
 const rows=[['A',30,1],['B',31,2],['C',31,3],['D',45,4],['E',80,5],['E',50,6],['',42,7],['F','',8]]
 const report=comparePolicy(rows,1,proposedHours('Reply within 31 minutes.'),'min','en')
 assert.equal(report.excluded,4)
 assert.equal(report.after,1)
 assert.equal(report.rows[0][0],'D')
 const sorted=report.durations
 assert.deepEqual(alertLimit(sorted,0),{possible:true,hours:.75,alerts:0})
 assert.deepEqual(alertLimit(sorted,2),{possible:true,hours:31/60,alerts:1})
 assert.deepEqual(alertLimit(sorted,3),{possible:true,hours:.5,alerts:3})
 assert.deepEqual(alertLimit(sorted,4),{possible:true,hours:0,alerts:4})
 assert.deepEqual(alertLimit([0,2,4],2),{possible:true,hours:0,alerts:2})
 assert.deepEqual(alertLimit([87601],0),{possible:false})
 for(const cap of [5,-1,1.1,NaN,'2'])assert.equal(alertLimit(sorted,cap),null)
})

test('the reported limit is minimal for every alert cap, including exact ties',()=>{
 for(let size=1;size<=45;size++){
  const sorted=Object.freeze(Array.from({length:size},(_,i)=>(i*i+1)%11).sort((a,b)=>a-b))
  for(let cap=0;cap<=size;cap++){
   const {hours,alerts}=alertLimit(sorted,cap)
   assert.equal(alerts,sorted.filter(x=>x>hours).length)
   assert.ok(alerts<=cap)
   if(hours)assert.ok(sorted.filter(x=>x>=hours).length>cap)
  }
 }
})

function setup(t,lang){
 const old=globalThis.document
 t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old})
 let exported,prompt
 const main={},issue={focus(){}},result={focus(){},scrollIntoView(){}},parsed={classList:{toggle(){}}},limit={}
 const form={elements:{approved:{},manual:{focus(){},scrollIntoView(){}}}}
 const cap={value:'1',get valueAsNumber(){return Number(this.value)}}
 globalThis.document={querySelector:s=>({'#main':main,'#simForm':form,'#simResult':result,'#simIssue':issue,'#ruleRead14':parsed,'#limitCount14':cap,'#limitRead14':limit}[s])}
 const ui=simulation({t:(fr,en)=>lang==='en'?en:fr,lang:()=>lang,files:()=>[],ic:()=>'',esc:s=>String(s),
  bt:(action,label)=>'<button data-act="'+action+'">'+label+'</button>',opt:()=>'',show:()=>ui.render(),
  output:r=>exported=r,attach:(_,txt)=>prompt=txt})
 ui.render()
 return {form,main,result,parsed,issue,cap,limit,ui,report:()=>exported,summary:()=>prompt,
  input:(name,value)=>form.oninput({target:name==='approved'?{name,type:'checkbox',checked:value}:{name,value}}),
  submit:()=>form.onsubmit({preventDefault(){}})}
}

test('the example is local, needs approval, and exploring a tighter cap does not rewrite the report or AI summary',t=>{
 const {main,ui,parsed,submit,issue,input,result,cap,limit,report,summary}=setup(t,'fr')
 assert.doesNotMatch(main.innerHTML,/<details|<summary|<select name="unit"/)
 assert.equal((main.innerHTML.match(/type="radio" name="unit"/g)||[]).length,2)
 assert.equal((main.innerHTML.match(/class="simArt14"/g)||[]).length,4)
 ui.dispatch('sim-example')
 assert.match(main.innerHTML,/Données fictives/)
 assert.match(parsed.textContent,/24 h/)
 submit()
 assert.match(issue.textContent,/validez/)
 input('approved',true)
 submit()
 assert.match(result.innerHTML,/1 nouvelle alerte/)
 assert.match(limit.innerHTML,/36 h/)
 ui.dispatch('sim-export')
 ui.dispatch('sim-discuss')
 const snapshot=JSON.stringify(report()),text=summary()
 assert.match(report().subtitle,/données fictives/)
 cap.value='2'
 cap.oninput()
 assert.match(limit.innerHTML,/24 h/)
 ui.dispatch('sim-export')
 ui.dispatch('sim-discuss')
 assert.equal(JSON.stringify(report()),snapshot)
 assert.equal(summary(),text)
 input('after','Répondre sous 90 minutes.')
 assert.equal(result.innerHTML,'')
 assert.match(parsed.textContent,/1 h 30 min/)
 submit()
 assert.match(issue.textContent,/validez/)
})

test('the pasted procedure itself is excluded from reports and prepared chat input',t=>{
 const {input,ui,submit,issue,result,report,summary}=setup(t,'en')
 input('unit','min')
 input('manual','A;60\nB;90\nC;120')
 input('before','2')
 input('after','Project confidential. Respond within 90 minutes.')
 input('approved',true)
 submit()
 assert.match(result.innerHTML,/1 new alert/)
 ui.dispatch('sim-export')
 ui.dispatch('sim-discuss')
 assert.doesNotMatch(JSON.stringify(report())+summary(),/confidential/i)
 input('after','48 hours if urgent')
 input('approved',true)
 submit()
 assert.equal(result.innerHTML,'')
 assert.match(issue.textContent,/one clear duration/)
})
