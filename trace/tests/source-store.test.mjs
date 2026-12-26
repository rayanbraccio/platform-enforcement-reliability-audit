import test from 'node:test'
import assert from 'node:assert/strict'
import {descriptor,requestSource,revealSource,sealSource} from '../dist/source-store.mjs'
import {dueJobs} from '../dist/alarm-store.mjs'
import {payload} from '../dist/push.mjs'
const token='only-a-test-'+('a'.repeat(28))
const db={provider:'database',id:'ab'.repeat(16),token,source:'cd'.repeat(16)}
test('local connection survives structured cloning and excludes raw tokens, arbitrary fields and provider URLs',async()=>{
 const input={...db,debug:'unwanted',address:'https://example.test/'}
 const row=structuredClone(await sealSource(input,'Ops'))
 assert.equal(row.key.extractable,false)
 assert.equal(JSON.stringify(row).includes(token),false)
 assert.equal(row.title,'Ops')
 assert.deepEqual(await revealSource(row),db)
 assert.deepEqual(descriptor({provider:'sheets',id:'2PACX-'+'1'.repeat(40),token}),{provider:'sheets',id:'2PACX-'+'1'.repeat(40),gid:''})
 assert.throws(()=>descriptor({...db,provider:'other'}))
 assert.throws(()=>descriptor({...db,account:'account'}))
})
test('token and OAuth imports use independent authentication and fixed hosts',async t=>{
 const seen=[]
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  seen.push([url,options,JSON.parse(options.body)])
  return Response.json({rows:[]})
 })
 await requestSource(db)
 await requestSource({...db,account:'linked-user',token:undefined})
 assert.equal(seen[0][0],'https://trace-connect.rayanbraccio.workers.dev/read')
 assert.equal(seen[0][1].credentials,'omit')
 assert.equal(seen[0][2].token,token)
 assert.equal(seen[1][0],'/api/oauth/notion/read')
 assert.equal(seen[1][1].headers['X-Trace-Account'],'linked-user')
 assert.equal(seen[1][1].credentials,'same-origin')
 assert.equal('account' in seen[1][2],false)
 assert.equal('token' in seen[1][2],false)
})
const due=Date.parse('2026-04-04T07:00Z')
const job={enabledAt:due-4000,project:'private-id',revision:'sensitive',review:{next:'2026-04-04',cadence:'daily',time:'09:00',zone:'Europe/Paris',source:'private input',threshold:75}}
const item={expires:due+7200000,jobs:[job]}
test('only scheduled, opted-in jobs fire in a narrow delivery window',()=>{
 assert.equal(dueJobs(item,due-1e4).length,0)
 assert.equal(dueJobs(item,due+5000).length,1)
 assert.equal(dueJobs(item,due+3600002).length,0)
 assert.equal(dueJobs({...item,jobs:[{...job,last:due+100}]},due+1000).length,0)
 assert.equal(dueJobs({...item,expires:due-1},due).length,0)
 assert.equal(dueJobs({...item,jobs:[{...job,enabledAt:due+1000}]},due+2000).length,0)
})
test('the reminder server only receives anonymous schedule values alongside device subscription',()=>{
 const message=payload({...item,id:'device',endpoint:'push'})
 assert.deepEqual(message,{op:'set',device:'device',endpoint:'push',schedules:[{cadence:'daily',next:'2026-04-04',time:'09:00',zone:'Europe/Paris'}]})
})

import {connections} from '../dist/connections.mjs'
import {saveSource,listSources,getConnection} from '../dist/source-store.mjs'
test('saved source can be read and removed, then the connections page refreshes',async t=>{
 const records=new Map()
 const storage={
  add(row){records.set(row.id,structuredClone(row));return {result:row.id}},
  getAll(){return {result:[...records.values()]}},
  get(id){return {result:records.get(id)}},
  delete(id){records.delete(id);return {result:undefined}}
 }
 const indexedDB={open(){
  const req={result:{transaction(){
   const tx={objectStore:()=>storage}
   queueMicrotask(()=>tx.oncomplete());return tx
  }}}
  queueMicrotask(()=>req.onsuccess());return req
 }}
 const button={}
 const old={indexedDB:globalThis.indexedDB,document:globalThis.document}
 t.after(()=>{Object.assign(globalThis,old)})
 Object.assign(globalThis,{indexedDB,document:{querySelector:q=>q==='#forgetAccess'?button:null}})
 const id=await saveSource(db,'Quality')
 assert.deepEqual(await getConnection(id),db)
 assert.equal((await listSources())[0].title,'Quality')
 const log=[]
 const ui=connections({t:x=>x,esc:x=>x,modal:title=>log.push(title),show:view=>log.push(view),note:msg=>log.push(msg),sync:{unlink:async key=>log.push(key)}})
 assert.ok(ui.dispatch('connect-remove',id))
 await new Promise(resolve=>setImmediate(resolve))
 await button.onclick({currentTarget:button,target:button})
 assert.deepEqual(log,['Retirer cette source ?',id,'connections'])
 assert.deepEqual(await listSources(),[])
})
