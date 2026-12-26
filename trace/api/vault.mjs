// Mount only behind the Sites identity proxy. Each request must resolve to
// one trusted subject. Client-provided account values only guard continuity.
import {backupIdentity,backupOptions} from './backup-access.mjs'
const LIMIT=10*1024*1024
const MAGIC=[84,82,65,67,69,55,0,1] // TRACE7 + format 1
const noCache={
 'Cache-Control':'private, no-store, max-age=0',
 'Cross-Origin-Resource-Policy':'same-origin',
 'X-Content-Type-Options':'nosniff',
 'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"
}
const json=(body,status=200)=>Response.json(body,{status,headers:noCache})
const fail=(error,status)=>json({error},status)
const revision=o=>o?.httpEtag||null
const exists=o=>o?.size>52
async function accountKey(subject){
 const input=new TextEncoder().encode(subject)
 const digest=await crypto.subtle.digest('SHA-256',input)
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
async function readCiphertext(req){
 if(req.headers.get('content-type')!=='application/octet-stream'||req.headers.has('content-encoding')||!req.body)return fail('type',415)
 const size=req.headers.get('content-length')
 if(size!==null&&(!/^\d+$/.test(size)||Number(size)>LIMIT))return fail('large',413)
 const stream=req.body.getReader(),out=new Uint8Array(size===null?LIMIT:Number(size))
 let offset=0
 for(;;){
  const {done,value}=await stream.read()
  if(done)break
  if(offset+value.length>out.length){await stream.cancel().catch(()=>{});return fail('large',413)}
  out.set(value,offset);offset+=value.length
 }
 if(offset<=52||size!==null&&offset!==out.length||MAGIC.some((b,i)=>out[i]!==b))return fail('format',400)
 return out.subarray(0,offset)
}
export async function handleVault(request,env){
 try{
  const {pathname,origin}=new URL(request.url)
  const {headers,method}=request
  const me=pathname==='/api/me',options=pathname==='/api/backup-options'
  if(!me&&!options&&pathname!=='/api/vault')return fail('route',404)
  if(me||options?method!=='GET':!['GET','PUT','DELETE'].includes(method))return fail('method',405)
  // Never opt into CORS. Require an exact browser Origin for mutations.
  const source=headers.get('origin'),site=headers.get('sec-fetch-site')
  const same=source===origin||source==='https://trace.nurturingravioli64.chatgpt.site'
  if(((method!=='GET'||source!==null)&&!same)||(site&&site!=='same-origin'&&site!=='none'))return fail('origin',403)
  if(options)return json(backupOptions(env))
  if(!env?.BUCKET)return fail('offline',503)
  const identity=await backupIdentity(headers,env)
  if(!identity)return me?json({signedIn:false}):fail('login',401)
  const account=await accountKey(identity.subject),key='trace/private/v1/'+account
  const store=env.BUCKET
  if(me){
   const o=await store.head(key)
   return json({signedIn:true,account,email:identity.email,via:identity.via,revision:revision(o),size:exists(o)?o.size:0,savedAt:exists(o)?o.uploaded.getTime():null})
  }
  // An account change in a second tab must not send a backup to a different owner.
  if(headers.get('x-trace-account')!==account)return fail('account',409)
  const match=headers.get('if-match'),none=headers.get('if-none-match')
  const create=method==='PUT'&&none==='*'&&match===null
  if(!create&&(none!==null||!/^"[a-zA-Z0-9_-]{1,128}"$/.test(match||'')))return fail('revision',428)
  if(method==='GET'){
   const o=await store.get(key,{onlyIf:{etagMatches:match.slice(1,-1)}})
   if(!exists(o))return fail('missing',404)
   if(!o.body||revision(o)!==match)return fail('conflict',412)
   if(o.size>LIMIT)return fail('large',413)
   return new Response(o.body,{headers:{...noCache,'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="Trace.trace"','ETag':revision(o)}})
  }
  // A conditional random tombstone erases ciphertext atomically and prevents
  // stale editors from resurrecting an earlier version (R2 delete has no CAS).
  const bytes=method==='DELETE'?crypto.getRandomValues(new Uint8Array(32)):await readCiphertext(request)
  if(bytes instanceof Response)return bytes
  const onlyIf=new Headers(create?{'If-None-Match':'*'}:{'If-Match':match})
  const saved=await store.put(key,bytes,{onlyIf})
  if(!saved)return fail('conflict',412)
  return json({revision:revision(saved)})
 }catch{return fail('offline',503)}
}
