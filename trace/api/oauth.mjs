// Only mount behind the Sites identity proxy: visitor IDs must be trusted headers.
// The browser receives a consent URL and read-only results, never a provider token.
import {connect} from './connect.mjs'

const origin='https://trace.nurturingravioli64.chatgpt.site'
const providerHosts={
 notion:'https://api.notion.com/v1/oauth/',
 airtable:'https://airtable.com/oauth2/v1/'
}
const headers={
 'cache-control':'private, no-store, max-age=0','referrer-policy':'no-referrer',
 'cross-origin-resource-policy':'same-origin','x-content-type-options':'nosniff',
 'content-security-policy':"default-src 'none'; frame-ancestors 'none'"
}
const json=(value,status=200)=>Response.json(value,{status,headers})
const fail=(error,status)=>json({error},status)
const redirect=(lang,result)=>new Response(null,{status:303,headers:{...headers,
 location:origin+'/?lang='+(lang==='en'?'en':'fr')+'&view=connections&oauth='+result}})
const encoder=new TextEncoder()
const digest=x=>crypto.subtle.digest('SHA-256',encoder.encode(x))
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const base64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const opaque=x=>typeof x==='string'&&/^[\x21-\x7e]{1,8192}$/.test(x)
const codeError=(name,status)=>{throw Object.assign(new Error(name),{oauth:name,status})}

async function currentAccount(h){
 const id=h.get('oai-authenticated-user-id')?.trim(),email=h.get('oai-authenticated-user-email')?.trim()
 if(!id||!email||id.length>512||email.length>512||id.includes(',')||email.includes(','))return null
 // Same pseudonymous account as /api/me. It is an extra continuity check, never an identity credential.
 const bytes=await digest('Trace/vault/1/'+id)
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
function config(env,name){
 const id=env?.[name.toUpperCase()+'_CLIENT_ID'],secret=env?.[name.toUpperCase()+'_CLIENT_SECRET']
 const key=env?.OAUTH_ENCRYPTION_KEY
 if(!env?.BUCKET||!opaque(id)||id.includes(':')||!opaque(secret)||typeof key!=='string'||!/^[0-9a-f]{64}$/i.test(key))return null
 return {name,id,secret,key,store:env.BUCKET,air:name==='airtable',
  endpoint:providerHosts[name],callback:origin+'/api/oauth/'+name+'/callback'}
}
async function requestBody(req){
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers.get('content-type')||'')||req.headers.has('content-encoding'))codeError('type',415)
 if(Number(req.headers.get('content-length'))>2048)codeError('large',413)
 if(!req.body)return {}
 const reader=req.body.getReader(),out=new Uint8Array(2048)
 let size=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  if(size+value.length>out.length){await reader.cancel();codeError('large',413)}
  out.set(value,size);size+=value.length
 }
 try{
  const data=JSON.parse(new TextDecoder().decode(out.subarray(0,size)))
  if(data&&typeof data==='object'&&!Array.isArray(data))return data
 }catch{}
 codeError('source',400)
}

// R2 objects are bound to account, provider, client ID and purpose. Every mutation
// is conditional so a stale callback or rotating refresh cannot restore a revoked grant.
async function records(c,account){
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(c.key.match(/../g),s=>parseInt(s,16)),{name:'AES-GCM'},false,['encrypt','decrypt'])
 const prefix='trace/oauth/v1/'+account+'/'+c.name+'/'
 const algorithm=(name,iv)=>({name:'AES-GCM',iv,additionalData:encoder.encode(prefix+name+'|'+c.id)})
 async function get(name){
  const obj=await c.store.get(prefix+name)
  if(!obj)return {revision:null,value:null}
  const revision=obj.httpEtag
  if(!revision||obj.size<28||obj.size>65536)throw Error('storage')
  const bytes=new Uint8Array(await obj.arrayBuffer())
  const plain=await crypto.subtle.decrypt(algorithm(name,bytes.slice(0,12)),key,bytes.slice(12))
  return {revision,value:JSON.parse(new TextDecoder().decode(plain))}
 }
 async function put(name,value,revision){
  const iv=random(12)
  const cipher=await crypto.subtle.encrypt(algorithm(name,iv),key,encoder.encode(JSON.stringify(value)))
  const data=new Uint8Array(12+cipher.byteLength)
  data.set(iv);data.set(new Uint8Array(cipher),12)
  const onlyIf=new Headers(revision?{'If-Match':revision}:{'If-None-Match':'*'})
  const result=await c.store.put(prefix+name,data,{onlyIf})
  if(!result)codeError('busy',409)
  return result.httpEtag
 }
 return {get,put}
}
async function start(c,db,lang,now){
 const [pending,grant]=await Promise.all([db.get('pending'),db.get('grant')])
 const state=base64url(random(32)),params=new URLSearchParams({
  client_id:c.id,redirect_uri:c.callback,response_type:'code',state
 })
 const flow={state,lang:lang==='en'?'en':'fr',expires:now()+600000,grantRevision:grant.revision}
 if(c.air){
  flow.verifier=base64url(random(48))
  params.set('code_challenge',base64url(await digest(flow.verifier)))
  params.set('code_challenge_method','S256')
  params.set('scope','data.records:read')
 }else params.set('owner','user')
 await db.put('pending',flow,pending.revision)
 return json({url:c.endpoint+'authorize?'+params})
}
async function dispatch(c,send,endpoint,payload){
 const data=encoder.encode(c.id+':'+c.secret)
 const credentials=c.air?base64url(data):btoa(String.fromCharCode(...data))
 const body=c.air?new URLSearchParams(payload).toString():JSON.stringify(payload)
 return send(c.endpoint+endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
   headers:{Authorization:'Basic '+credentials,Accept:'application/json',
   'Content-Type':c.air?'application/x-www-form-urlencoded':'application/json'},
   body})
}
async function exchange(c,send,payload,now){
 const response=await dispatch(c,send,'token',payload)
 if(response.status===409)codeError('busy',409)
 if(response.status===429)codeError('limit',429)
 if(!response.ok)codeError(response.status<500?'reconnect':'offline',response.status<500?401:502)
 const v=await response.json()
 if(!opaque(v.access_token)||!opaque(v.refresh_token)||!/^bearer$/i.test(v.token_type?.trim()||''))codeError('offline',502)
 if(c.air&&v.scope?.trim()!=='data.records:read')codeError('access',403)
 const expiry=v.expires_in
 if((c.air||expiry!=null)&&(!Number.isSafeInteger(expiry)||expiry<1||expiry>315360000))codeError('offline',502)
 return {access:v.access_token,refresh:v.refresh_token,expires:expiry?now()+expiry*1000:0}
}
async function callback(c,db,params,send,now){
 const record=await db.get('pending'),flow=record.value
 if(!flow||params.getAll('state').length!==1||flow.state!==params.get('state'))return redirect('fr','error')
 try{
  // Atomic consumption before the provider call, including denials and expired flows.
  await db.put('pending',null,record.revision)
  if(flow.expires<=now())return redirect(flow.lang,'error')
  if(params.has('error'))return redirect(flow.lang,params.get('error')==='access_denied'?'cancelled':'error')
  const code=params.get('code')
  if(!opaque(code)||params.getAll('code').length!==1)return redirect(flow.lang,'error')
  if((await db.get('grant')).revision!==flow.grantRevision)return redirect(flow.lang,'error')
  const value=await exchange(c,send,{grant_type:'authorization_code',code,redirect_uri:c.callback,
   ...(c.air?{code_verifier:flow.verifier}:{})},now)
  await db.put('grant',value,flow.grantRevision)
  return redirect(flow.lang,c.name)
 }catch{return redirect(flow.lang,'error')}
}

async function refresh(c,db,old,send,now){
 // Airtable rotates the refresh token. Serialize exchanges across tabs and devices.
 // Lease is separate from the grant to avoid two rapid writes to one R2 object.
 const lease=await db.get('lease')
 if(lease.value?.revision===old.revision&&lease.value.until>now())codeError('busy',409)
 await db.put('lease',{revision:old.revision,until:now()+30000},lease.revision)
 const latest=await db.get('grant')
 if(latest.revision!==old.revision)codeError('busy',409)
 let value
 try{value=await exchange(c,send,{grant_type:'refresh_token',refresh_token:old.value.refresh},now)}
 catch(e){
  if(e.oauth==='reconnect')await db.put('grant',null,old.revision)
  throw e
 }
 const revision=await db.put('grant',value,old.revision)
 return {value,revision}
}

async function read(c,db,data,send,now){
 // Never forward an arbitrary URL or mix a Notion grant with an Airtable request.
 const {id,table,source,provider}=data
 if(c.air?provider!=='airtable':!['database','source','page'].includes(provider))return fail('source',400)
 if(!opaque(id)||id.length>128||table!=null&&!opaque(table)||source!=null&&!opaque(source))return fail('source',400)
 let record=await db.get('grant')
 if(!record.value)return fail('reconnect',401)
 let refreshed=false
 if(record.value.expires&&record.value.expires<=now()+60000){
  record=await refresh(c,db,record,send,now);refreshed=true
 }
 for(;;){
  try{
   const result=await connect({id,table,source,provider},send,record.value.access)
   // If permission changed in another tab, do not release an in-flight result.
   if((await db.get('grant')).revision!==record.revision)return fail('busy',409)
   return json(result)
  }catch(e){
   if(e.code===401){
    if(refreshed){
     await db.put('grant',null,record.revision)
     return fail('reconnect',401)
    }
    record=await refresh(c,db,record,send,now);refreshed=true
    continue
   }
   const name=({400:'source',403:'access',404:'source',413:'large',422:'empty',429:'limit'})[e.code]
   return name?fail(name,e.code):fail('offline',502)
  }
 }
}
async function disconnect(c,db,send){
 const grant=await db.get('grant')
 // A fresh revision also invalidates pending authorizations started before removal.
 await db.put('grant',null,grant.revision)
 let revoked=false
 if(!c.air&&grant.value){
  try{revoked=(await dispatch(c,send,'revoke',{token:grant.value.access})).ok}catch{}
 }
 return json({disconnected:true,revoked})
}
export async function handleOAuth(request,env,send=fetch,now=Date.now){
 const url=new URL(request.url),path=url.pathname
 const status=path==='/api/oauth/status'
 const route=/^\/api\/oauth\/(notion|airtable)\/(start|callback|read|disconnect)$/.exec(path)
 if(!route&&!status)return fail('route',404)
 const [,name,action]=route||[]
 const callbackRoute=action==='callback'
 if(request.method!==(status||callbackRoute?'GET':'POST'))return fail('method',405)
 try{
  // Callback navigations originate at the provider. They require a single-use,
  // user-bound state. All other calls are same-origin with no CORS opt-in.
  if(!callbackRoute){
   const from=request.headers.get('origin'),site=request.headers.get('sec-fetch-site')
   if((!status||from!==null)&&from!==origin||site&&site!=='same-origin'&&site!=='none')return fail('origin',403)
  }
  const account=await currentAccount(request.headers)
  if(status){
   const describe=async name=>{
    const c=config(env,name)
    const connected=!!(account&&c&&(await (await records(c,account)).get('grant')).value)
    return {configured:!!c,connected}
   }
   const [notion,airtable]=await Promise.all([describe('notion'),describe('airtable')])
   return json({signedIn:!!account,account,notion,airtable})
  }
  if(!account)return callbackRoute?redirect('fr','error'):fail('login',401)
  const c=config(env,name)
  if(!c)return callbackRoute?redirect('fr','error'):fail('disabled',503)
  const db=await records(c,account)
  if(callbackRoute)return await callback(c,db,url.searchParams,send,now)
  if(request.headers.get('x-trace-account')!==account)return fail('account',409)
  const body=await requestBody(request)
  if(action==='start')return await start(c,db,body.lang,now)
  if(action==='disconnect')return await disconnect(c,db,send)
  return await read(c,db,body,send,now)
 }catch(e){
  if(callbackRoute)return redirect('fr','error')
  return e?.oauth?fail(e.oauth,e.status):fail('offline',503)
 }
}
