import test from 'node:test'
import assert from 'node:assert/strict'
import {newData} from '../dist/project-data.mjs'
import {weeklySnapshot,weeklyReport} from '../dist/weekly.mjs'
import {cleanVault,sealBackup,unlockBackup,vaultLimit} from '../dist/vault.mjs'
import {handleVault} from '../api/vault.mjs'

const password='oublier les pivoines'
function sample(){
 const at=Date.now(),history=[weeklySnapshot({source:'Mai',headers:['Dossier','État'],rows:[['01','Ouvert']]},{date:'2026-05-01',id:0,status:1})]
 const report=weeklyReport(history)
 const data=newData('Projet secret')
 data.actions.push({id:crypto.randomUUID(),task:'Répondre',owner:'Léa',due:'',status:'todo'})
 data.notes.push({id:crypto.randomUUID(),at,name:'Léa',text:'Fait'})
 return {format:'trace-vault-1',at,
  projects:[{data,updated:at,history,reports:[{at,title:report.title,kind:'series',report}],
   memo:{rules:'A',definitions:'B',procedure:'C',events:[{at,text:'Fait'}],target:8},
   review:{cadence:'daily',next:'2026-05-19',threshold:5,source:'https://reject.example/token'},
   remote:{access:{key:'omitPrivateKey',token:'omitToken'}}}],
  drafts:[{id:crypto.randomUUID(),updated:at,lang:'fr',template:'meeting',title:'Synthèse',subtitle:'',notes:'',fields:[{heading:'Fait',body:'A'}],actions:[],sources:[]}],
  chats:[{id:crypto.randomUUID(),title:'Autre',updated:at,turns:[{q:'Bonjour',answer:'Lien #team=v1.viewer.omitAccess.key.token',at,files:['omitFile']}]}]}
}
test('An authenticated backup preserves source rows, reports, project memory, chats and drafts, excluding share credentials',async()=>{
 const raw=sample(),cipher=await sealBackup(raw,password)
 assert.equal(new TextDecoder().decode(cipher).includes('Projet secret'),false)
 assert.notDeepEqual(await sealBackup(raw,password),cipher)
 const clean=await unlockBackup(cipher,password)
 assert.deepEqual(clean.projects[0].reports,raw.projects[0].reports)
 assert.deepEqual(clean.projects[0].history,raw.projects[0].history)
 assert.deepEqual(clean.projects[0].data,raw.projects[0].data)
 assert.deepEqual(clean.projects[0].memo,raw.projects[0].memo)
 assert.equal(clean.chats[0].turns[0].q,'Bonjour')
 assert.equal(clean.drafts[0].title,'Synthèse')
 assert.doesNotMatch(JSON.stringify(clean),/omit|reject\.example/)
 await assert.rejects(unlockBackup(cipher,password+'x'),/unlock/)
 cipher[cipher.length-1]^=1
 await assert.rejects(unlockBackup(cipher,password),/unlock/)
 await assert.rejects(sealBackup(raw,'short'),/password/)
 await assert.rejects(unlockBackup(new Uint8Array(vaultLimit+1),password),/large/)
})
test('Unsupported formats and malformed nested fields fail before any writes',async()=>{
 for(const bad of [
  b=>b.projects[0].history[0].rows[0][1]=100,
  b=>b.projects[0].reports[0].report.table.rows[0][0]={html:'<script>'},
  b=>b.projects[0].memo.target=101,
  b=>b.projects[0].reports[0].report.bars[0].value='5px',
  b=>b.chats[0].turns[0].answer={},
  b=>b.drafts[0].template='__proto__',
  b=>b.format='other'
 ]){
  const raw=sample();bad(raw)
  await assert.rejects(cleanVault(raw),/invalid/)
 }
})
function bucket(){
 const rows=new Map()
 return {
  head:key=>rows.get(key),
  put(key,data,{onlyIf}){
   const old=rows.get(key)
   if(onlyIf.get('If-None-Match')==='*'?!!old:old?.httpEtag!==onlyIf.get('If-Match'))return null
   const etag=crypto.randomUUID(),obj={body:data.slice(),size:data.length,etag,httpEtag:'"'+etag+'"',uploaded:new Date()}
   rows.set(key,obj);return obj
  },
  get(key,{onlyIf}){
   const o=rows.get(key)
   if(o?.etag===onlyIf.etagMatches)return o
   return o&&{...o,body:undefined}
  }
 }
}
test('The cloud endpoint requires both identity headers, same-origin writes, account continuity and atomic revisions',async()=>{
 const env={BUCKET:bucket()},origin='https://trace.example'
 const user={'oai-authenticated-user-id':'abc','oai-authenticated-user-email':'a@example.com'}
 const route=(path,method,headers,body)=>handleVault(new Request(origin+'/api/'+path,{method,headers,body}),env)
 const me=async headers=>(await route('me','GET',headers)).json()
 assert.deepEqual(await me({'oai-authenticated-user-id':'abc'}),{signedIn:false})
 const {account}=await me(user)
 const headers={...user,origin,'X-Trace-Account':account,'Content-Type':'application/octet-stream'}
 const initial={...headers,'If-None-Match':'*'}
 const bytes=await sealBackup(sample(),password)
 for(const [h,status] of [[{origin},401],[{...initial,origin:'https://third.example'},403],[{...initial,'sec-fetch-site':'cross-site'},403],[headers,428],[{...initial,'Content-Length':String(vaultLimit+1)},413]]){
  assert.equal((await route('vault','PUT',h,bytes)).status,status)
 }
 assert.equal((await route('vault','PUT',initial,'Not an encrypted backup')).status,400)
 const created=await route('vault','PUT',initial,bytes)
 assert.equal(created.status,200)
 assert.match(created.headers.get('Cache-Control'),/no-store/)
 assert.equal((await route('vault','PUT',initial,bytes)).status,412)
 const {revision}=await me(user),match={...headers,'If-Match':revision}
 const second={...match,'oai-authenticated-user-id':'other'}
 assert.equal((await route('vault','GET',second)).status,409)
 assert.equal((await me(second)).size,0)
 const got=await route('vault','GET',match)
 assert.deepEqual(new Uint8Array(await got.arrayBuffer()),bytes)
 assert.equal((await route('vault','PUT',match,bytes)).status,200)
 assert.equal((await route('vault','DELETE',match)).status,412)
 const active={...headers,'If-Match':(await me(user)).revision}
 assert.equal((await route('vault','DELETE',active)).status,200)
 assert.equal((await me(user)).size,0)
 assert.equal((await route('vault','GET',active)).status,404)
 assert.equal((await route('vault','PUT',active,bytes)).status,412)
 assert.equal((await route('vault','PUT',{...headers,'If-Match':(await me(user)).revision},bytes)).status,200)
})

// Minimal asynchronous stores for exercising the real cross-database pipeline.
function memoryIDB(){
 const stores=new Map()
 return {open(name){
  const first=!stores.has(name)
  if(first)stores.set(name,new Map())
  const tables=stores.get(name)
  const result={close(){},createObjectStore(k){tables.set(k,new Map());return {createIndex(){}}},
   transaction(){
    let pending=0,stopped=false
    const tx={abort(){stopped=true;tx.onabort?.()},objectStore(k){
     const rows=tables.get(k)
     function request(value){
      pending++
      const req={result:structuredClone(value)}
      queueMicrotask(()=>{req.onsuccess?.();if(!--pending&&!stopped)tx.oncomplete?.()})
      return req
     }
     return {get:id=>request(rows.get(id)),getAll:()=>request([...rows.values()]),getAllKeys:()=>request([...rows.keys()]),
      put:r=>rows.set(r.id,structuredClone(r)),add:r=>{assert.equal(rows.has(r.id),false);rows.set(r.id,structuredClone(r))}}
    }}
    return tx
   }}
  const open={result}
  queueMicrotask(()=>{if(first)open.onupgradeneeded?.();open.onsuccess()})
  return open
 }}
}
test('Restoring preserves existing shares, forks every project and report, and skips exact repeats',async()=>{
 const previous=globalThis.indexedDB
 globalThis.indexedDB=memoryIDB()
 try{
  const {restoreBackup,readBackup}=await import('../dist/vault.mjs')
  const {persist,newRecord,appendReport,listProjects,getReport}=await import('../dist/project-data.mjs')
  const {putChat,listChats}=await import('../dist/archive.mjs')
  const {importVaultDrafts}=await import('../dist/documents.mjs')
  const raw=sample(),p=raw.projects[0],source=newRecord(p.data,p.remote)
  const {record,entry}=appendReport(source,p.reports[0].report,p.history)
  await persist({...record,memo:p.memo,review:p.review},{entry})
  await putChat({...raw.chats[0],rev:0})
  await importVaultDrafts(raw.drafts)
  const data=await unlockBackup(await sealBackup(await readBackup(),password),password)
  data.chats[0].turns[0].answer='Modified'
  data.drafts[0].title='Modified'
  assert.deepEqual(await restoreBackup(data),{projects:1,chats:1,drafts:1})
  assert.deepEqual(await restoreBackup(data),{projects:0,chats:0,drafts:0})
  const projects=await listProjects(),chats=await listChats()
  assert.equal(projects.length,2)
  assert.equal(chats.length,2)
  assert.equal((await readBackup()).drafts.length,2)
  assert.deepEqual(projects.find(x=>x.id===source.id).remote,p.remote)
  const copy=projects.find(x=>x.id!==source.id)
  assert.equal(copy.remote,null)
  assert.notEqual(copy.reports[0].id,entry.id)
  assert.deepEqual(await getReport(copy.reports[0].id),entry.report)
  assert.deepEqual(copy.history,p.history)
 }finally{
  if(previous===undefined)delete globalThis.indexedDB
  else globalThis.indexedDB=previous
 }
})
