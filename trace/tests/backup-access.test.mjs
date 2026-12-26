import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {handleVault} from '../api/vault.mjs'

const origin='https://trace.invalid',url='https://abcdefghijklmnopqrst.supabase.co'
const key='sb_publishable_'+('example'.repeat(4)),token='test.access.token'
const access={'x-trace-access':token}
const person={
 id:crypto.randomUUID(),role:'authenticated',is_anonymous:false,
 email:'a@example.org',email_confirmed_at:'2026-01-03T08:30:10Z',
 app_metadata:{providers:['google']}
}
const sites={'oai-authenticated-user-id':person.id,'oai-authenticated-user-email':person.email}
const env={
 TRACE_AUTH_URL:url,TRACE_AUTH_PUBLISHABLE_KEY:key,TRACE_AUTH_METHODS:'email,google,phone',
 BUCKET:{head:()=>null}
}
function call(path,headers={},method='GET',config=env,body){
 return handleVault(new Request(origin+'/api/'+path,{method,headers,body}),config)
}
const me=async (headers=access,config=env)=>(await call('me',headers,'GET',config)).json()
test('Backup methods are opt-in and expose only a trusted project URL and publishable key',async()=>{
 for(const change of [
  {TRACE_AUTH_URL:undefined},{TRACE_AUTH_URL:url+'.invalid'},{TRACE_AUTH_URL:url+'@evil.invalid'},
  {TRACE_AUTH_URL:url+'/path'},{TRACE_AUTH_URL:url.replace('https','http')},
  {TRACE_AUTH_PUBLISHABLE_KEY:'sb_secret_not_for_browsers'},{TRACE_AUTH_METHODS:'unsupported'}
 ]){
  const res=await call('backup-options',{},'GET',{...env,...change})
  assert.deepEqual(await res.json(),{methods:[],url:'',key:''})
 }
 const res=await call('backup-options',{},'GET',{...env,TRACE_AUTH_URL:url+'/',TRACE_AUTH_METHODS:'phone,email,email,invalid',privateSecret:'omitted'})
 assert.match(res.headers.get('cache-control'),/no-store/)
 assert.deepEqual(await res.json(),{methods:['email','phone'],key,url})
 assert.equal((await call('backup-options',{},'POST')).status,405)
 assert.equal((await call('backup-options',{origin:'https://other.invalid'})).status,403)
})
test('Sites priority preserves the original vault and rejects ambiguous or invalid credentials locally',async t=>{
 const check=t.mock.method(globalThis,'fetch',async()=>Response.json(person))
 const profile=await me({...sites,...access})
 assert.deepEqual(profile,{
  signedIn:true,email:person.email,account:createHash('sha256').update('Trace/vault/1/'+person.id).digest('hex'),
  size:0,savedAt:null,revision:null
 })
 for(const headers of [
  {...access,'oai-authenticated-user-id':person.id},{...access,'oai-authenticated-user-email':person.email},
  {'x-trace-access':'not valid'},{'x-trace-access':token+','+token},
  {authorization:'Bearer '+token},{cookie:'access='+token}
 ])assert.deepEqual(await me(headers),{signedIn:false})
 assert.deepEqual(await me(access,{BUCKET:env.BUCKET}),{signedIn:false})
 assert.equal((await call('vault',{...access,origin:'https://third.invalid'},'DELETE')).status,403)
 assert.equal(check.mock.callCount(),0)
})
test('A managed account uses only server-confirmed contact details and is isolated by project and subject',async t=>{
 let record=person
 t.mock.method(globalThis,'fetch',async()=>Response.json(record))
 const profile=await me()
 assert.equal(profile.via,'supabase')
 assert.equal(profile.email,person.email)
 assert.notEqual(profile.account,(await me(sites)).account)
 assert.notEqual(profile.account,(await me(access,{...env,TRACE_AUTH_URL:'https://bbbbbbbbbbbbbbbbbbbb.supabase.co'})).account)
 record={...person,id:crypto.randomUUID()}
 assert.notEqual(profile.account,(await me()).account)
 record={...person,email:'new@example.org',app_metadata:{provider:'email'}}
 assert.equal((await me()).account,profile.account)
 record={...person,app_metadata:{providers:['phone']},phone:'33612345678',phone_confirmed_at:person.email_confirmed_at}
 assert.equal((await me()).email,'+33612345678')
 assert.deepEqual(await me(access,{...env,TRACE_AUTH_METHODS:'google'}),{signedIn:false})
 for(const change of [
  {is_anonymous:true},{role:'service_role'},{id:'invalid'},{email_confirmed_at:null},
  {app_metadata:null,user_metadata:{provider:'google'}},{app_metadata:{providers:['github']}},
  {app_metadata:{providers:['phone']},phone:'33612345678',phone_confirmed_at:null}
 ]){
  record={...person,...change}
  assert.deepEqual(await me(),{signedIn:false})
 }
})
test('Every read, create and delete is verified remotely without forwarding unrelated headers or body',async t=>{
 let status=200,stored
 const requests=[]
 t.mock.method(globalThis,'fetch',async (uri,opts)=>{
  requests.push([uri,opts])
  if(status===0)throw Error('timeout '+token)
  return Response.json(status===200?person:{message:token},{status})
 })
 const config={...env,BUCKET:{
  head:()=>stored,
  put:(name,bytes)=>stored={name,body:bytes,size:bytes.length,httpEtag:'"etag"',uploaded:new Date()},
  get:name=>stored?.name===name?stored:null
 }}
 const {account}=await me(access,config)
 const headers={...access,origin,'x-trace-account':account,cookie:'sensitive'}
 const initial={...headers,'if-none-match':'*','content-type':'application/octet-stream'}
 const bytes=new Uint8Array(65)
 bytes.set([84,82,65,67,69,55,0,1])
 assert.equal((await call('vault',initial,'PUT',config,bytes)).status,200)
 const saved={...headers,'if-match':'"etag"'}
 assert.deepEqual(new Uint8Array(await (await call('vault',saved,'GET',config)).arrayBuffer()),bytes)
 assert.equal((await call('vault',{...saved,...sites},'GET',config)).status,409)
 assert.equal((await call('vault',headers,'DELETE',config)).status,428)
 status=401
 assert.equal((await call('vault',saved,'DELETE',config)).status,401)
 assert.equal(stored.size,65)
 assert.deepEqual(await me(access,config),{signedIn:false})
 for(status of [0,500,429]){
  const response=await call('vault',saved,'DELETE',config)
  assert.equal(response.status,503)
  assert.deepEqual(await response.json(),{error:'offline'})
  assert.equal(stored.size,65)
 }
 status=200
 assert.equal((await call('vault',saved,'DELETE',config)).status,200)
 assert.equal(stored.size,32)
 assert.equal(requests.length,10)
 for(const [uri,opts] of requests){
  assert.equal(uri,url+'/auth/v1/user')
  assert.deepEqual(opts.headers,{Authorization:'Bearer '+token,apikey:key,Accept:'application/json'})
  assert.equal(opts.redirect,'error')
  assert.equal(opts.cache,'no-store')
  assert.equal(opts.method,'GET')
  assert.ok(opts.signal instanceof AbortSignal)
  assert.equal(opts.body,undefined)
 }
})
