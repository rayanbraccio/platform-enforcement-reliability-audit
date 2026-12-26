import test from 'node:test'
import assert from 'node:assert/strict'
import {handleOAuth} from '../api/oauth.mjs'
import {handleVault} from '../api/vault.mjs'

const origin='https://trace.nurturingravioli64.chatgpt.site'
const notion={id:'a'.repeat(32),provider:'page'}
const airtable={id:'app123456789xyz',table:'tbl123456789xyz',provider:'airtable'}
const json=(data,status=200)=>Response.json(data,{status})
const accountHeaders=id=>id?{'oai-authenticated-user-id':id,'oai-authenticated-user-email':id+'@example.com'}:{}
const token=(n,air=false)=>({
 token_type:air?'Bearer ':'bearer',access_token:'access-'+n+'-very-sensitive',refresh_token:'refresh-'+n+'-very-sensitive',
 ...(air?{expires_in:3600,scope:'data.records:read'}:{})
})
function fixture(){
 const cache=new Map()
 const env={
  NOTION_CLIENT_ID:'test-notion-id',NOTION_CLIENT_SECRET:'never-expose-notion',
  AIRTABLE_CLIENT_ID:'test-airtable-id',AIRTABLE_CLIENT_SECRET:'never-expose-airtable',
  OAUTH_ENCRYPTION_KEY:'32'.repeat(32),
  BUCKET:{
   head:path=>cache.get(path),
   get:path=>cache.get(path),
   put(path,data,{onlyIf}){
    const old=cache.get(path)
    if(onlyIf.get('If-None-Match')==='*'?!!old:old?.httpEtag!==onlyIf.get('If-Match'))return null
    const object={httpEtag:'"'+crypto.randomUUID()+'"',size:data.length,arrayBuffer:async()=>data.slice().buffer}
    cache.set(path,object)
    return object
   }
  }
 }
 const f={env,cache,now:1750000000000,requests:[],respond:()=>{throw Error('unexpected network')}}
 async function issue(path,{method='GET',user='one',headers={},body}={}){
  const req=new Request(origin+'/api/oauth/'+path,{method,headers:{...accountHeaders(user),...headers},body})
  return handleOAuth(req,env,async(url,options)=>{
   assert.equal(['error','manual'].includes(options.redirect),true)
   f.requests.push({url,options})
   return f.respond(url,options)
  },()=>f.now)
 }
 f.issue=issue
 f.status=async(user='one')=>(await issue('status',{user})).json()
 f.post=async(path,data={},user='one',headers={})=>issue(path,{method:'POST',user,body:JSON.stringify(data),headers:{
  origin,'Content-Type':'application/json','X-Trace-Account':(await f.status(user)).account,...headers}})
 f.start=async(name,user='one')=>{
  const response=await f.post(name+'/start',{lang:'en'},user)
  assert.equal(response.status,200)
  const {url}=await response.json()
  return new URL(url)
 }
 f.callback=(name,url,query='code=test-code',user='one')=>issue(name+'/callback?'+query+'&state='+url.searchParams.get('state'),{user,headers:{'Sec-Fetch-Site':'cross-site'}})
 f.authorize=async(name)=>{
  f.respond=()=>json(token(1,name==='airtable'))
  const start=await f.start(name)
  const callback=await f.callback(name,start)
  assert.equal(callback.status,303)
  assert.equal(callback.headers.get('location'),origin+'/?lang=en&view=connections&oauth='+name)
  assert.equal(callback.headers.get('referrer-policy'),'no-referrer')
  assert.equal((await f.status())[name].connected,true)
  return start
 }
 return f
}
test('OAuth providers are off until configured, signed-in, same origin and account-bound',async()=>{
 const f=fixture()
 assert.deepEqual(await f.status(''),{signedIn:false,account:null,notion:{configured:true,connected:false},airtable:{configured:true,connected:false}})
 assert.equal((await f.post('notion/start',{},'')).status,401)
 const req=new Request(origin+'/api/me',{headers:accountHeaders('one')})
 assert.equal((await f.status()).account,(await (await handleVault(req,f.env)).json()).account)
 assert.equal((await f.issue('notion/start')).status,405)
 assert.equal((await f.issue('google/start')).status,404)
 for(const [headers,status] of [[{'sec-fetch-site':'cross-site'},403],[{origin:'https://example.com'},403],[{'x-trace-account':'other'},409],[{'content-type':'text/plain'},415]]){
  assert.equal((await f.post('notion/start',{},'one',headers)).status,status)
 }
 assert.equal((await f.post('notion/start',{large:'Z'.repeat(2050)})).status,413)
 delete f.env.NOTION_CLIENT_ID
 assert.equal((await f.status()).notion.configured,false)
 assert.equal((await f.status()).airtable.configured,true)
 assert.equal((await f.post('notion/start')).status,503)
 f.env.OAUTH_ENCRYPTION_KEY='too-short'
 assert.equal((await f.status()).airtable.configured,false)
 assert.equal(f.requests.length,0)
})
test('Notion consent, state bound to user and provider, encrypted storage, read and revoke',async()=>{
 const f=fixture(),url=await f.start('notion')
 const state=url.searchParams.get('state')
 assert.equal(url.origin+url.pathname,'https://api.notion.com/v1/oauth/authorize')
 assert.equal(url.searchParams.get('owner'),'user')
 assert.equal(url.searchParams.get('redirect_uri'),origin+'/api/oauth/notion/callback')
 assert.ok(!url.href.includes(f.env.NOTION_CLIENT_SECRET))
 assert.match(state,/^[a-zA-Z0-9_-]{43}$/)
 for(const [name,query,user] of [['notion','code=one','two'],['airtable','code=one','one'],['notion','code=one&state=bad','one']]){
  assert.match((await f.callback(name,url,query,user)).headers.get('location'),/oauth=error$/)
 }
 assert.equal(f.requests.length,0)
 f.respond=()=>json(token('n'))
 const response=await f.callback('notion',url)
 assert.equal(response.status,303)
 assert.match(response.headers.get('location'),/oauth=notion$/)
 const exchange=f.requests[0]
 assert.equal(exchange.url,'https://api.notion.com/v1/oauth/token')
 assert.equal(exchange.options.headers.Authorization,'Basic '+btoa(f.env.NOTION_CLIENT_ID+':'+f.env.NOTION_CLIENT_SECRET))
 assert.deepEqual(JSON.parse(exchange.options.body),{code:'test-code',grant_type:'authorization_code',redirect_uri:origin+'/api/oauth/notion/callback'})
 assert.match((await f.callback('notion',url)).headers.get('location'),/oauth=error$/)
 assert.equal((await f.status('two')).notion.connected,false)
 assert.equal((await f.post('notion/read',notion,'two')).status,401)
 assert.equal((await f.post('notion/read',airtable)).status,400)
 assert.equal(f.requests.length,1)
 for(const obj of f.cache.values()){
  const contents=new TextDecoder().decode(await obj.arrayBuffer())
  assert.ok(!contents.includes(state))
  assert.doesNotMatch(contents,/very-sensitive|never-expose/)
 }
 f.respond=()=>json({markdown:'Reviewed page'})
 const read=await f.post('notion/read',{...notion,token:'must-be-ignored'})
 assert.deepEqual(await read.json(),{text:'Reviewed page',partial:false})
 assert.equal(f.requests.at(-1).options.headers.Authorization,'Bearer '+token('n').access_token)
 assert.equal(f.requests.at(-1).url,'https://api.notion.com/v1/pages/'+notion.id+'/markdown')
 assert.match(read.headers.get('cache-control'),/no-store/)
 assert.equal(read.headers.get('access-control-allow-origin'),null)
 f.respond=()=>new Response(null,{status:204})
 assert.deepEqual(await (await f.post('notion/disconnect')).json(),{disconnected:true,revoked:true})
 assert.equal(f.requests.at(-1).url,'https://api.notion.com/v1/oauth/revoke')
 assert.deepEqual(JSON.parse(f.requests.at(-1).options.body),{token:token('n').access_token})
 assert.equal((await f.status()).notion.connected,false)
 assert.equal((await f.post('notion/read',notion)).status,401)
})
test('Cancelled and expired flows are single-use, cannot restore an old credential after disconnect',async()=>{
 const f=fixture()
 const initial=await f.start('notion'),later=await f.start('notion')
 assert.match((await f.callback('notion',initial)).headers.get('location'),/oauth=error$/)
 assert.match((await f.callback('notion',later,'error=access_denied')).headers.get('location'),/oauth=cancelled$/)
 assert.match((await f.callback('notion',later)).headers.get('location'),/oauth=error$/)
 const url=await f.start('airtable')
 f.now+=600001
 assert.match((await f.callback('airtable',url)).headers.get('location'),/oauth=error$/)
 const pending=await f.start('airtable')
 await f.post('airtable/disconnect')
 assert.match((await f.callback('airtable',pending)).headers.get('location'),/oauth=error$/)
 assert.equal(f.requests.length,0)
})
test('Airtable uses S256, read scope, rotated OAuth credentials and no browser token',async()=>{
 const f=fixture(),url=await f.authorize('airtable')
 assert.equal(url.origin+url.pathname,'https://airtable.com/oauth2/v1/authorize')
 assert.equal(url.searchParams.get('scope'),'data.records:read')
 assert.equal(url.searchParams.get('code_challenge_method'),'S256')
 const request=f.requests[0],form=new URLSearchParams(request.options.body)
 assert.equal(request.url,'https://airtable.com/oauth2/v1/token')
 assert.equal(form.get('grant_type'),'authorization_code')
 assert.equal(form.get('redirect_uri'),origin+'/api/oauth/airtable/callback')
 const verifier=form.get('code_verifier')
 assert.match(verifier,/^[\w-]{43,128}$/)
 assert.ok(!url.href.includes(verifier))
 const challenge=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
 assert.equal(Buffer.from(challenge).toString('base64url'),url.searchParams.get('code_challenge'))
 f.now+=3600001
 f.respond=endpoint=>endpoint.endsWith('/token')?json({...token(2,true),access_token:'a'.repeat(600)}):json({records:[{id:'rec1',fields:{Outcome:'Done'}}]})
 assert.deepEqual(await (await f.post('airtable/read',airtable)).json(),{headers:['Airtable ID','Outcome'],rows:[['rec1','Done']],incomplete:false})
 assert.deepEqual(Object.fromEntries(new URLSearchParams(f.requests[1].options.body)),{grant_type:'refresh_token',refresh_token:token(1).refresh_token})
 assert.equal(f.requests[2].options.headers.Authorization,'Bearer '+'a'.repeat(600))
 f.now+=3600001
 f.respond=()=>json({error:'sensitive invalid grant message'},400)
 const response=await f.post('airtable/read',airtable)
 assert.deepEqual(await response.json(),{error:'reconnect'})
 assert.equal(new URLSearchParams(f.requests.at(-1).options.body).get('refresh_token'),token(2).refresh_token)
 assert.equal((await f.status()).airtable.connected,false)
})
test('Airtable does not accept broader scopes or expose upstream errors',async()=>{
 const f=fixture(),url=await f.start('airtable')
 f.respond=()=>json({...token(1,true),scope:'data.records:read data.records:write'})
 assert.match((await f.callback('airtable',url)).headers.get('location'),/oauth=error$/)
 assert.equal((await f.status()).airtable.connected,false)
 await f.authorize('airtable')
 f.respond=()=>json({private:'not returned'},403)
 assert.deepEqual(await (await f.post('airtable/read',airtable)).json(),{error:'access'})
 assert.deepEqual(await (await f.post('airtable/disconnect')).json(),{disconnected:true,revoked:false})
})
test('A Notion 401 refreshes once and retries a read with the rotated credential',async()=>{
 const f=fixture()
 await f.authorize('notion')
 f.respond=endpoint=>endpoint.endsWith('/token')?json(token(2)):f.requests.length===2?json({},401):json({markdown:'updated'})
 assert.equal((await (await f.post('notion/read',notion)).json()).text,'updated')
 assert.deepEqual(JSON.parse(f.requests[2].options.body),{grant_type:'refresh_token',refresh_token:token(1).refresh_token})
 assert.equal(f.requests[3].options.headers.Authorization,'Bearer '+token(2).access_token)
})
test('Concurrent refreshes are serialized, and disconnect wins against an in-flight exchange',async()=>{
 const f=fixture()
 await f.authorize('airtable')
 f.now+=3600001
 let release,started
 const pending=new Promise(resolve=>{release=resolve})
 const ready=new Promise(resolve=>{started=resolve})
 f.respond=async()=>{started();await pending;return json(token(2,true))}
 const first=f.post('airtable/read',airtable)
 await ready
 assert.deepEqual(await (await f.post('airtable/read',airtable)).json(),{error:'busy'})
 assert.equal(f.requests.length,2)
 await f.post('airtable/disconnect')
 release()
 assert.equal((await first).status,409)
 assert.equal((await f.status()).airtable.connected,false)
})
test('No provider reads or cross-account grants after an R2 object is moved',async()=>{
 const f=fixture()
 await f.authorize('notion')
 const one=await f.status(),two=await f.status('two')
 const path=[...f.cache.keys()].find(p=>p.endsWith('/grant'))
 f.cache.set(path.replace(one.account,two.account),f.cache.get(path))
 const response=await f.issue('status',{user:'two'})
 assert.equal(response.status,503)
 assert.deepEqual(await response.json(),{error:'offline'})
 assert.equal(f.requests.length,1)
})
