// An opt-in device alarm stores only an endpoint, a device-specific signing
// key and anonymous schedules. Pushes have no payload. Content stays on-device.
import {nextReviewTime,scheduled,validTime,validZone} from '../dist/calendar.mjs'
const ORIGIN='https://trace.nurturingravioli64.chatgpt.site'
const DAY=86400000
const headers={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
const json=(obj,status=200)=>Response.json(obj,{status,headers})
const bad=(code,status)=>json({error:code},status)
const encode=x=>new TextEncoder().encode(x)
const b64=data=>btoa(String.fromCharCode(...new Uint8Array(data))).replaceAll('/','_').replaceAll('+','-').replace(/=+$/,'')
const part=obj=>b64(encode(JSON.stringify(obj)))
const alg={name:'ECDSA',namedCurve:'P-256'}
export function safeEndpoint(value){
 if(typeof value!=='string'||value.length>2400||!/^[\x21-\x7e]+$/.test(value))return false
 try{
  const {protocol,hostname,port,pathname,username,password,hash}=new URL(value)
  if(protocol!=='https:'||port||username||password||hash||pathname.length<8&&!(hostname.endsWith('.notify.windows.com')&&pathname==='/w/'&&new URL(value).searchParams.has('token')))return false
  return hostname==='fcm.googleapis.com'&&/^\/(fcm|wp)\/send\//.test(pathname)||
    /^(?:updates|updates-autopush)\.push\.services\.mozilla\.com$/.test(hostname)&&pathname.startsWith('/wpush/')||
    hostname==='web.push.apple.com'&&/^\/[A-Za-z0-9_-]+$/.test(pathname)||
    /^([a-z0-9-]+\.)+notify\.windows\.com$/.test(hostname)&&pathname.startsWith('/w/')
 }catch{return false}
}
export function normalizeSchedules(input){
 if(!Array.isArray(input)||input.length>24||input.length<1)return null
 const schedules=[]
 for(const item of input){
  if(!scheduled(item)||!validTime(item.time)||!validZone(item.zone)||!/^20\d\d-/.test(item.next))return null
  const {next,cadence,time,zone}=item
  schedules.push({next,cadence,time,zone})
 }
 return schedules
}
export function nextBatch(schedules,now){
 return Math.min(...schedules.map(s=>nextReviewTime(s,now)??Infinity))
}
async function createKeys(){
 const keys=await crypto.subtle.generateKey(alg,true,['sign','verify'])
 return {vapid:b64(await crypto.subtle.exportKey('raw',keys.publicKey)),privateKey:await crypto.subtle.exportKey('jwk',keys.privateKey)}
}
export async function ping(endpoint,keys,send=fetch){
 if(!safeEndpoint(endpoint))throw Error('endpoint')
 const header=part({typ:'JWT',alg:'ES256'})
 const payload=part({aud:new URL(endpoint).origin,sub:ORIGIN+'/',exp:Math.floor(Date.now()/1000)+3600})
 const unsigned=header+'.'+payload
 const key=await crypto.subtle.importKey('jwk',keys.privateKey,alg,false,['sign'])
 const sig=b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,encode(unsigned)))
 return send(endpoint,{method:'POST',redirect:'error',headers:{Authorization:'vapid t='+unsigned+'.'+sig+', k='+keys.vapid,TTL:'3600',Urgency:'normal','Content-Length':'0'},signal:AbortSignal.timeout(12000)})
}
export class ReviewAlarm{
 constructor(state){this.state=state;this.storage=state.storage}
 async clear(){
  await this.storage.deleteAlarm()
  await this.storage.deleteAll()
 }
 async save(device){
  await this.storage.put('device',device)
  await this.storage.setAlarm(Math.min(device.expires,device.at??Infinity))
 }
 async fetch(request){
  const payload=await request.json()
  return this.state.blockConcurrencyWhile(async()=>{
   let item=await this.storage.get('device')
   const now=Date.now()
   if(item&&item.expires<=now){await this.clear();item=null}
   if(payload.op==='start'){
    if(!item){item={keys:await createKeys(),expires:now+15*60000};await this.save(item)}
    return json({key:item.keys.vapid})
   }
   if(payload.op==='stop'){if(item)await this.clear();return json({stopped:true})}
   if(!item)return bad('expired',410)
   if(payload.op==='set'){
    const schedules=normalizeSchedules(payload.schedules)
    if(!schedules||!safeEndpoint(payload.endpoint))return bad('invalid',400)
    if(item.endpoint&&item.endpoint!==payload.endpoint)return bad('changed',409)
    const at=nextBatch(schedules,now)
    if(!Number.isFinite(at)||at>=now+90*DAY)return bad('date',400)
    const last=item.sent||0
    const device={keys:item.keys,endpoint:payload.endpoint,schedules,at,expires:now+90*DAY,sent:last,tested:item.tested||0}
    await this.save(device)
    return json({at,expires:device.expires})
   }
   if(payload.op==='test'&&item.endpoint){
    if(item.tested&&now-item.tested<60000)return bad('limit',429)
    item.tested=now
    await this.storage.put('device',item)
    let r
    try{r=await ping(item.endpoint,item.keys)}catch{return bad('transport',502)}
    if([404,410].includes(r.status)){await this.clear();return bad('expired',410)}
    return r.ok?json({accepted:true}):bad('delivery',502)
   }
   return bad('invalid',400)
  })
 }
 async alarm(){
  await this.state.blockConcurrencyWhile(async()=>{
   const item=await this.storage.get('device')
   const now=Date.now()
   if(!item||!item.at||item.expires<=now){await this.clear();return}
   if(now<item.at){await this.save(item);return}
   let response
   if(now-item.at<3600000&&now-(item.sent||0)>30000){
    try{response=await ping(item.endpoint,item.keys)}catch{}
    if([410,404].includes(response?.status)){await this.clear();return}
    if(!response?.ok&&(item.retry||0)<3){
     item.retry=(item.retry||0)+1
     await this.storage.put('device',item)
     await this.storage.setAlarm(now+60000*item.retry)
     return
    }
    if(response?.ok)item.sent=now
   }
   item.retry=0
   item.at=nextBatch(item.schedules,now)
   await this.save(item)
  })
 }
}
export default {async fetch(request,env){
 if(request.headers.get('Origin')!==ORIGIN||new URL(request.url).pathname!=='/device')return bad('origin',403)
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return bad('method',405)
 if(Number(request.headers.get('content-length'))>11000)return bad('large',413)
 try{
  if(!(await env.BURST.limit({key:request.headers.get('CF-Connecting-IP')||'anon'})).success)return bad('limit',429)
  const reader=request.body?.getReader(),decoder=new TextDecoder()
  let raw='',size=0
  if(!reader)return bad('request',400)
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   raw+=decoder.decode(value,{stream:true})
   if((size+=value.length)>11000){await reader.cancel();return bad('large',413)}
  }
  let obj
  try{obj=JSON.parse(raw+decoder.decode())}catch{return bad('request',400)}
  if(!/^[a-f0-9]{64}$/.test(obj?.device)||!['start','stop','set','test'].includes(obj.op))return bad('request',400)
  const address=b64(await crypto.subtle.digest('SHA-256',encode(obj.device)))
  const stub=env.ALARMS.get(env.ALARMS.idFromName(address))
  const {op,endpoint,schedules}=obj
  return await stub.fetch('https://alarm.internal/device',{method:'POST',body:JSON.stringify({op,endpoint,schedules})})
 }catch{return bad('unavailable',503)}
}}
