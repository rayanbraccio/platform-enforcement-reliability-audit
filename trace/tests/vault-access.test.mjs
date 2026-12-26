import test from 'node:test'
import assert from 'node:assert/strict'
import {vault} from '../dist/vault.mjs'

const ctx={
 t:(fr)=>fr,lang:()=> 'fr',ic:()=>'',esc:s=>s.replaceAll('<','&lt;').replaceAll('>','&gt;'),
 bt:(act,title)=>'<button data-act="'+act+'">'+title+'</button>',sq:()=>'',note:()=>{},show:()=>{},
 modal:()=>assert.fail('The account panel should not open a dialog')
}
function panel(){
 const now={},choices={isConnected:true,append(host){this.host=host}}
 return {isConnected:true,now,choices,querySelector(selector){
  if(selector==='.vault-now')return now
  if(selector==='.vault-choices')return choices
  throw Error('Unexpected selector '+selector)
 }}
}
function setup(t,me){
 const requests=[]
 const globals={
  document:{createElement(){return {isConnected:true,querySelectorAll:()=>[]}}},
  async fetch(url,options){
   requests.push(url)
   assert.equal(options.mode,'same-origin')
   assert.equal(options.redirect,'error')
   if(url==='/api/me')return me()
   if(url==='/api/backup-options')return Response.json({methods:[],url:'',key:''})
   assert.fail('Unexpected outbound request')
  }
 }
 for(const [key,val] of Object.entries(globals)){
  const prev=globalThis[key]
  globalThis[key]=val
  t.after(()=>{if(prev===undefined)delete globalThis[key];else globalThis[key]=prev})
 }
 return {requests,account:vault(ctx)}
}
test('Connections advertises all four backup methods even with no configured external provider',async t=>{
 const {account,requests}=setup(t,()=>Response.json({signedIn:false}))
 const box=panel()
 await account.access(box)
 assert.match(box.innerHTML,/Accès aux sauvegardes/)
 assert.match(box.innerHTML,/Gérer mes sauvegardes/)
 assert.match(box.innerHTML,/sans compte/)
 assert.doesNotMatch(box.innerHTML,/<details/)
 assert.deepEqual(requests,['/api/me','/api/backup-options'])
 const body=box.choices.host.innerHTML
 assert.equal((body.match(/data-method=/g)||[]).length,4)
 assert.match(body,/ChatGPT/)
 assert.match(body,/Gmail et Gemini/)
 assert.match(body,/SMS/)
 assert.match(body,/Apple, Microsoft/)
 assert.equal((body.match(/Non activé/g)||[]).length,3)
 assert.doesNotMatch(body,/<input|data-way=/)
})
test('Signed-in profile uses the server identity, with direct backup controls only in the full workspace',async t=>{
 const {account}=setup(t,()=>Response.json({signedIn:true,email:'<name>@example.invalid',size:0}))
 const box=panel()
 await account.access(box)
 assert.match(box.now.innerHTML,/&lt;name&gt;@example.invalid/)
 assert.match(box.now.innerHTML,/signout-with-chatgpt/)
 assert.doesNotMatch(box.now.innerHTML,/vault-push/)
 assert.doesNotMatch(box.choices.host.innerHTML,/signin-with-chatgpt|data-way=/)
 const full=panel()
 await account.access(full,false)
 assert.match(full.now.innerHTML,/vault-push/)
 assert.doesNotMatch(full.innerHTML,/vault-open/)
})
test('A stale request from a previous view never replaces the new profile',async t=>{
 let finish,first=true
 const {account,requests}=setup(t,()=>{
  if(!first)return Response.json({signedIn:true,email:'active@example.invalid',size:0})
  first=false
  return new Promise(resolve=>{finish=resolve})
 })
 const older=panel(),newer=panel()
 const pending=account.access(older)
 await account.access(newer)
 finish(Response.json({signedIn:false}))
 await pending
 assert.deepEqual(requests,['/api/me','/api/me','/api/backup-options'])
 assert.equal(older.choices.host,undefined)
 assert.match(newer.now.innerHTML,/active@example.invalid/)
})
test('Offline retry state does not expose a credential form',async t=>{
 const {account,requests}=setup(t,()=>new Response(null,{status:503}))
 const box=panel()
 await account.access(box)
 assert.deepEqual(requests,['/api/me'])
 assert.match(box.now.innerHTML,/vault-refresh/)
 assert.doesNotMatch(box.choices.host.innerHTML,/<input|signin-with-chatgpt|data-way=/)
 assert.equal((box.choices.host.innerHTML.match(/Indisponible/g)||[]).length,4)
})
