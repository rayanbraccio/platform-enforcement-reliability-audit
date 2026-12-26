import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tools} from '../dist/tools.mjs'

// Lightweight event harness. Reuse the production table parser and report renderer.
function harness(ctx){
 const nodes=new Map()
 const get=selector=>{
  if(!nodes.has(selector))nodes.set(selector,{
   innerHTML:'',value:'',valueAsNumber:80,validity:{valid:true},dataset:{},isConnected:true,hidden:true,
   focus(){},scrollIntoView(){},querySelectorAll(){return []},setAttribute(){},removeAttribute(){},
   closest(){return this}
  })
  return nodes.get(selector)
 }
 const prev=[globalThis.document,globalThis.window]
 globalThis.document={querySelector:s=>get(s.replace('#dialog ',''))}
 globalThis.window={matchMedia:()=>({matches:true})}
 ctx.after(()=>{[globalThis.document,globalThis.window]=prev})
 const studio=tools({files:()=>[],lang:()=>'fr',t:a=>a,ic:()=>'',bt:()=>'',esc:String,opt:(k,v)=>v,modal:()=>{}})
 const paste=async content=>{
  get('#rcPaste').onclick()
  get('#rcText').value=content
  await get('#rcAdd').onclick()
  assert.equal(get('#rcText').value,'')
  assert.equal(get('#toolError').textContent,'')
 }
 return {get,studio,paste}
}

test('Two snapshots render a verdict, allow changing the target and isolate missing cases',async ctx=>{
 const {get,studio,paste}=harness(ctx)
 studio.dashboardUI(true)
 await paste('ID;Statut\nA;Ouvert\nB;Ouvert\nC;Ouvert\nD;Ouvert\nE;Ouvert')
 await paste('ID;Statut\nA;Fermé\nB;Fermé\nC;Fermé\nD;Ouvert')
 get('#runCompare').onclick()
 assert.match(get('#insights').innerHTML,/Rechercher un ID/)
 assert.equal(get('#rcVerdict').dataset.result,'uncertain')
 get('#rcTarget').valueAsNumber=60
 get('#rcTarget').oninput()
 assert.equal(get('#rcVerdict').dataset.result,'met')
 get('#rcReview').onclick()
 assert.match(get('#slice').innerHTML,/<td>E<\/td>/)
 assert.doesNotMatch(get('#slice').innerHTML,/<td>A<\/td>/)
})

test('Dashboard renders groups immediately after pasting a single table',async ctx=>{
 const {get,studio,paste}=harness(ctx)
 studio.dashboardUI(false)
 await paste('Équipe;Heures\nNord;10\nSud;12')
 assert.match(get('#insights').innerHTML,/Rechercher un groupe/)
 assert.match(get('#slice').innerHTML,/Nord/)
 assert.match(get('#slice').innerHTML,/Sud/)
})
