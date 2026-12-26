import test from 'node:test'
import assert from 'node:assert/strict'
import {illustration,caseBreakdown,policyFigure,targetFigure,mixFigure,workloadFigure} from '../dist/insights.mjs'
import {comparePolicy,simulation} from '../dist/simulation.mjs'

const en=(fr,en)=>en
const button=(a,label,icon,cls,attrs='')=>`<button data-act="${a}" class="${cls}" ${attrs}>${label}</button>`
const widths=html=>Array.from(html.matchAll(/style="width:([^%]+)%"/g),s=>Number(s[1]))

test('each simulation has its own decorative vector, never a fake result',()=>{
 const figures=['policy','target','capacity','mix'].map(illustration)
 assert.equal(new Set(figures).size,4)
 assert.ok(figures.every(x=>x.startsWith('<svg')&&x.includes('aria-hidden="true"')))
 assert.equal(illustration('toString'),'')
})

test('the distribution ring counts every distinct case and links to the existing filters',()=>{
 const ctx={t:en,bt:button,lang:'en',categories:{ok:'No alert',unknown:'Inconclusive',flag:'Flagged',excluded:'Outside'}}
 const html=caseBreakdown({flag:10,unknown:8,ok:20,excluded:2},ctx)
 assert.deepEqual(Array.from(html.matchAll(/stroke-dasharray="(\d+) /g),s=>Number(s[1])),[25,20,50,5])
 for(const k of ['all','flag','unknown','ok','excluded'])assert.ok(html.includes('bucket:'+k))
 assert.ok(html.includes('All cases · 40'))
 const empty=caseBreakdown({flag:0,ok:0,unknown:0,excluded:0},ctx)
 assert.doesNotMatch(empty,/NaN|undefined|Infinity/)
})

test('the policy chart uses eligible cases only and respects strict thresholds',()=>{
 const c=comparePolicy([['A',12,1],['B',13,2],['C',25,3],['D',6,4],['X','-',5]],24,12)
 const html=policyFigure(c,24,12,'en')
 assert.deepEqual(widths(html),[25,50])
 assert.match(html,/2 \/ 4/)
 assert.match(html,/Overdue cases/)
 assert.match(policyFigure(c,24,12,'fr'),/Dossiers hors délai/)
})

test('target and mix charts show unknown data and correctly weighted proportions',()=>{
 const goal=targetFigure(200,100,10,52.0001,'fr')
 assert.deepEqual(widths(goal),[50,5,45])
 assert.match(goal,/left:52.0001%/)
 assert.match(goal,/52,0001/)
 const html=mixFigure([['<script>',1,10,20,80],['B',45,90,10,20]],'en')
 assert.deepEqual(widths(html),[46,30,47.5])
 assert.doesNotMatch(html,/script/)
})

test('workload projection clamps to zero, grows when inflow exceeds capacity and only projects when capacity is provided',()=>{
 assert.match(workloadFigure(800,100,5,4,50,'fr'),/M0 0L300 81H300/)
 assert.match(workloadFigure(800,0,4,4,100,'en'),/M0 0L150 108H300/)
 assert.match(workloadFigure(200,100,1,4,50,'en'),/M0 54L300 0H300/)
 const noRate=workloadFigure(300,25,5,4,null,'en')
 assert.deepEqual(widths(noRate),[75,25])
 assert.doesNotMatch(noRate,/siForecast/)
})

test('switching simulation tabs retains a valid result, editing the form removes stale graphics',t=>{
 const old=globalThis.document
 t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old})
 const result={focus(){},scrollIntoView(){}},main={},issue={focus(){}}
 const form={elements:{approved:{}},parentNode:{querySelector:()=>({focus(){}})}}
 globalThis.document={querySelector:s=>({'#main':main,'#simForm':form,'#simResult':result,'#simIssue':issue}[s])}
 let language='en'
 const ui=simulation({t:(fr,en)=>language==='en'?en:fr,lang:()=>language,files:()=>[],ic:()=>'',esc:s=>String(s),bt:button,opt:()=>'',show:()=>ui.render()})
 ui.render()
 const fill=(name,value)=>form.oninput({target:{name,value}})
 const submit=()=>form.onsubmit({preventDefault(){}})
 ui.dispatch('sim-tab','capacity')
 for(const [name,n] of Object.entries({q:800,r:100,people:5,days:4,per:50}))fill(name,String(n))
 submit()
 assert.match(result.innerHTML,/siForecast/)
 assert.match(result.innerHTML,/200 cases would remain/)
 language='fr'
 ui.render()
 assert.match(result.innerHTML,/Évolution estimée de la file/)
 assert.match(result.innerHTML,/200 dossiers/)
 language='en'
 ui.dispatch('sim-tab','target')
 assert.equal(result.innerHTML,'')
 for(const [name,n] of Object.entries({total:100,yes:76,unknown:8,goal:80}))fill(name,String(n))
 submit()
 assert.match(result.innerHTML,/siGauge/)
 assert.match(result.innerHTML,/At least 4 of the 8 unknowns/)
 assert.deepEqual(widths(result.innerHTML),[76,8,16])
 ui.dispatch('sim-tab','capacity')
 assert.match(result.innerHTML,/siForecast/)
 fill('people','0')
 assert.equal(result.innerHTML,'')
 submit()
 assert.equal(result.innerHTML,'')
 assert.match(issue.textContent,/positive whole counts/)
})
