// Encrypted origin-local credentials. A non-exportable key lives in IndexedDB.
// This protects against accidental export, not someone using an unlocked browser.
import {parseFile} from './parse.mjs'
const endpoint='https://trace-connect.rayanbraccio.workers.dev/read'
const fail=code=>{throw Object.assign(Error(String(code)),{code:String(code)})}
const types=['sheets','airtable','database','source','page']
const encoder=new TextEncoder()
let db
async function open(){
 if(db)return db
 return new Promise((ok,no)=>{
  const req=indexedDB.open('trace-sources-1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('sources',{keyPath:'id'})
  req.onsuccess=()=>{db=req.result;db.onversionchange=()=>{db?.close();db=null};ok(db)}
  req.onblocked=req.onerror=()=>no(Error('storage'))
 })
}
async function run(mode,fn){
 const conn=await open()
 return new Promise((ok,no)=>{
  const tx=conn.transaction('sources',mode)
  const r=fn(tx.objectStore('sources'))
  tx.oncomplete=()=>ok(r.result)
  tx.onabort=tx.onerror=()=>no(Error('storage'))
 })
}
export const asFile=(res,name)=>new File([res.csv??[res.headers,...res.rows].map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n')],name+'.csv',{type:'text/csv'})
export function descriptor(input){
 const {provider,id,table,gid,source,account,token}=input
 if(!types.includes(provider)||typeof id!=='string')fail('link')
 if(provider==='sheets'){
  if(!/^2PACX-[\w-]{25,256}$/.test(id)||gid&&!/^\d{1,15}$/.test(gid))fail('link')
  return {provider,id,gid:gid||''}
 }
 if(provider==='airtable'){
  if(!/^app[A-Za-z0-9]{10,30}$/.test(id)||!/^tbl[A-Za-z0-9]{10,30}$/.test(table))fail('link')
 }else if(!/^[a-f0-9]{32}$/i.test(id)||source&&!/^[a-f0-9]{32}$/i.test(source))fail('link')
 if(account?typeof account!=='string'||token:!token||typeof token!=='string'||token.length>500)fail('access')
 return {provider,id,...(provider==='airtable'?{table}:{}),...(provider==='database'&&source?{source}:{}),...(account?{account}:{token})}
}
export async function sealSource(input,title,id=crypto.randomUUID()){
 const safe=descriptor(input)
 if(!/^[A-Za-z0-9_-]{8,100}$/.test(id)||!title.trim())fail('link')
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(id)},key,encoder.encode(JSON.stringify(safe)))
 return {id,title:title.trim().slice(0,90),provider:safe.provider,auth:safe.account?'oauth':safe.token?'local':'public',created:Date.now(),data,key,iv}
}
export async function revealSource(row){
 if(!row)fail('removed')
 const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:encoder.encode(row.id)},row.key,row.data)
 return descriptor(JSON.parse(new TextDecoder().decode(decoded)))
}
export const getConnection=async id=>revealSource(await run('readonly',s=>s.get(id)))
export const listSources=async()=> (await run('readonly',s=>s.getAll())).map(({id,provider,title,auth,created})=>({id,provider,title,auth,created})).sort((a,b)=>b.created-a.created)
export async function saveSource(input,title){
 const row=await sealSource(input,title)
 await run('readwrite',s=>s.add(row))
 return row.id
}
export const removeSource=id=>run('readwrite',s=>s.delete(id))
export const providerKey=name=>name==='airtable'?'airtable':'notion'
export async function oauthStatus(){
 const r=await fetch('/api/oauth/status',{credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9000)})
 if(!r.ok)fail(r.status)
 return r.json()
}
export async function oauthRequest(provider,action,account,payload={},signal){
 if(!account||!['start','disconnect','read'].includes(action))fail('account')
 const r=await fetch('/api/oauth/'+providerKey(provider)+'/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json','X-Trace-Account':account},body:JSON.stringify(payload),signal:signal||AbortSignal.timeout(30000)})
 const result=await r.json()
 if(!r.ok)fail(result.error||r.status)
 return result
}
export async function requestSource(input,signal){
 const {account,...data}=descriptor(input)
 if(account)return oauthRequest(data.provider,'read',account,data,signal)
 const response=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:signal||AbortSignal.timeout(30000),headers:{'content-type':'application/json'},body:JSON.stringify(data)})
 if(!response.ok)fail(response.status)
 return response.json()
}
export async function readSource(id){
 const input=await getConnection(id)
 const res=await requestSource(input)
 if(res.incomplete||res.partial||res.sources||res.text)fail('partial')
 const name=input.provider==='sheets'?'Google Sheets':input.provider==='airtable'?'Airtable':'Notion'
 const file=asFile(res,name)
 const [sheet]=await parseFile(file,'fr')
 return {sheet:{...sheet,source:file.name}}
}
