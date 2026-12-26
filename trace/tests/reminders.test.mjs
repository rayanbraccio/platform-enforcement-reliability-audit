// Isolated Worker tests. Even the test pushes use a mocked fetch function.
import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{ReviewAlarm,nextBatch,normalizeSchedules,ping,safeEndpoint} from '../api/reminders.mjs'

const ORIGIN='https://trace.nurturingravioli64.chatgpt.site'
const ENDPOINT='https://fcm.googleapis.com/fcm/send/fictional-subscription'
const DEVICE='1d'.repeat(32),SECOND='2b'.repeat(32)
const min=60000,day=86400000
const start=Date.parse('2026-03-22T07:00:00Z'),at=Date.parse('2026-03-22T08:45:00Z')
const schedule={next:'2026-03-22',cadence:'weekly',time:'09:45',zone:'Europe/Paris'}
const bytes=s=>Buffer.from(s,'base64url')
const decoded=s=>JSON.parse(bytes(s).toString('utf8'))

function setup(t){
 const devices=new Map(),traffic=[],bursts=[],incoming=[]
 let now=start
 t.mock.method(Date,'now',()=>now)
 const result={permitted:true,pushStatus:201,traffic,devices,bursts,incoming}
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  traffic.push({url,init})
  if(result.pushStatus==='offline')throw Error('private upstream error '+ENDPOINT)
  return new Response(null,{status:result.pushStatus})
 })
 const env={
  BURST:{async limit({key}){bursts.push(key);return {success:result.permitted}}},
  ALARMS:{idFromName:name=>name,get(name){
   if(!devices.has(name)){
    const values=new Map()
    const storage={
     values,alarm:null,
     async put(k,v){values.set(k,structuredClone(v))},
     async get(k){return structuredClone(values.get(k))},
     async deleteAll(){values.clear()},
     async setAlarm(time){this.alarm=time},
     async deleteAlarm(){this.alarm=null}
    }
    let queue=Promise.resolve()
    const alarm=new ReviewAlarm({storage,blockConcurrencyWhile(fn){
     const response=queue.then(fn)
     queue=response.catch(()=>{})
     return response
    }})
    devices.set(name,{storage,alarm,async fetch(url,init){
     incoming.push({name,url,body:JSON.parse(init.body)})
     return alarm.fetch(new Request(url,init))
    }})
   }
   return devices.get(name)
  }}
 }
 const raw=(body,{path='/device',method='POST',origin=ORIGIN,content='application/json',headers={}}={})=>{
  const h=new Headers({'CF-Connecting-IP':'192.0.2.21','Content-Type':content,...headers})
  if(origin)h.set('Origin',origin)
  return worker.fetch(new Request('https://worker.invalid'+path,{method,headers:h,body}),env)
 }
 const request=(op,fields={})=>raw(JSON.stringify({device:DEVICE,op,...fields}))
 const invoke=async(op,fields={},expected=200)=>{
  const response=await request(op,fields)
  assert.equal(response.status,expected)
  const data=await response.json()
  assert.equal(response.headers.get('Cache-Control'),'no-store')
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),ORIGIN)
  for(const secret of [ENDPOINT,DEVICE,SECOND,'privateKey','private upstream error'])assert.ok(!JSON.stringify(data).includes(secret))
  return data
 }
 const first=()=>devices.values().next().value
 const scheduleDevice=async(schedules=[schedule])=>{
  const {key}=await invoke('start')
  const reply=await invoke('set',{endpoint:ENDPOINT,schedules})
  return {...reply,key}
 }
 return Object.assign(result,{env,raw,request,invoke,first,scheduleDevice,
  record:()=>first().storage.values.get('device'),
  setTime:time=>{now=time},
  async fire(time){now=time;first().storage.alarm=null;await first().alarm.alarm()}
 })
}

test('Reminder entry point enforces production origin, method, JSON, limits and device identity',async t=>{
 const h=setup(t)
 const preflight=await h.raw(undefined,{method:'OPTIONS'})
 assert.equal(preflight.status,204)
 assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),ORIGIN)
 assert.match(preflight.headers.get('Access-Control-Allow-Methods'),/POST/)
 for(const origin of [null,'null','https://other.invalid'])assert.equal((await h.raw('{}',{origin})).status,403)
 assert.equal((await h.raw('{}',{path:'/other'})).status,403)
 assert.equal((await h.raw(undefined,{method:'GET'})).status,405)
 assert.equal((await h.raw('{}',{content:'text/plain'})).status,405)
 assert.equal((await h.raw('{}',{headers:{'Content-Length':'11001'}})).status,413)
 assert.equal(h.bursts.length,0)
 assert.equal((await h.raw('x'.repeat(11001))).status,413)
 assert.equal((await h.raw(undefined)).status,400)
 assert.equal((await h.raw('{')).status,400)
 for(const device of ['',null,'not-a-device','g'.repeat(64),DEVICE.slice(1)])await h.invoke('start',{device},400)
 await h.invoke('unknown',{},400)
 h.permitted=false
 assert.deepEqual(await h.invoke('start',{},429),{error:'limit'})
 assert.ok(h.bursts.every(ip=>ip==='192.0.2.21'))
 assert.equal(h.devices.size,0)
 assert.equal(h.traffic.length,0)
 h.env.BURST.limit=async()=>{throw Error('private upstream error')}
 assert.deepEqual(await h.invoke('start',{},503),{error:'unavailable'})
})

test('Schedules and provider endpoints are restricted before any outbound request',async t=>{
 const h=setup(t)
 for(const url of [
  ENDPOINT,'https://fcm.googleapis.com/wp/send/sample',
  'https://updates.push.services.mozilla.com/wpush/v2/sample',
  'https://updates-autopush.push.services.mozilla.com/wpush/v2/sample',
  'https://web.push.apple.com/Q-sample-id','https://demo.notify.windows.com/w/sample-id'
 ])assert.equal(safeEndpoint(url),true,url)
 for(const url of [
  null,123,'http://fcm.googleapis.com/fcm/send/example','https://fcm.googleapis.com/other/example',
  'https://fcm.googleapis.com.evil.invalid/fcm/send/example','https://user@fcm.googleapis.com/fcm/send/example',
  'https://fcm.googleapis.com:444/fcm/send/example',ENDPOINT+'#fragment',ENDPOINT+'\nx',
  ENDPOINT+'x'.repeat(2401),'https://127.0.0.1/wpush/example'
 ]){
  assert.equal(safeEndpoint(url),false,String(url).slice(0,80))
  await assert.rejects(ping(url,{}),/endpoint/)
 }
 assert.equal(normalizeSchedules(Array(24).fill(schedule)).length,24)
 for(const bad of [null,[],[null],Array(25).fill(schedule),...[{next:'2026-02-29'},{next:'1900-02-28'},{time:'25:99'},{zone:'Invalid/Unknown'},{cadence:'off'}].map(e=>[{...schedule,...e}])]){
  assert.equal(normalizeSchedules(bad),null)
 }
 assert.deepEqual(normalizeSchedules([{...schedule,id:'secret-id',name:'private-name',extra:42}]),[schedule])
 assert.equal(nextBatch([schedule,{...schedule,time:'08:15'}],start),Date.parse('2026-03-22T07:15:00Z'))
 assert.equal(h.traffic.length,0)
})

test('First registration returns only a per-device public VAPID key and expires without setup',async t=>{
 const h=setup(t)
 assert.deepEqual(await h.invoke('test',{},410),{error:'expired'})
 await h.invoke('set',{endpoint:ENDPOINT,schedules:[schedule]},410)
 const [a,b]=await Promise.all([h.invoke('start'),h.invoke('start')])
 assert.deepEqual(Object.keys(a),['key'])
 assert.deepEqual(a,b)
 assert.equal(bytes(a.key).length,65)
 assert.equal(bytes(a.key)[0],4)
 assert.equal(h.first().storage.alarm,start+15*min)
 assert.notEqual((await h.invoke('start',{device:SECOND})).key,a.key)
 assert.equal(h.devices.size,2)
 assert.equal(h.incoming[0].name,h.incoming[1].name)
 assert.ok(!JSON.stringify(h.incoming).includes(DEVICE))
 assert.ok(!JSON.stringify(h.incoming).includes(SECOND))
 assert.ok(!JSON.stringify(h.record()).includes(DEVICE))
 await h.invoke('test',{},400)
 await h.fire(start+15*min)
 assert.equal(h.record(),undefined)
 assert.equal(h.first().storage.alarm,null)
 await h.invoke('set',{endpoint:ENDPOINT,schedules:[schedule]},410)
 assert.notEqual((await h.invoke('start')).key,a.key)
 assert.equal(h.traffic.length,0)
})

test('A device keeps only scheduling inputs, refuses endpoint substitution and can stop before delivery',async t=>{
 const h=setup(t)
 const {key}=await h.invoke('start')
 await h.invoke('set',{schedules:[],endpoint:ENDPOINT},400)
 await h.invoke('set',{schedules:[schedule],endpoint:'https://invalid.invalid/push'},400)
 assert.deepEqual(await h.invoke('set',{schedules:[{...schedule,next:'2027-01-01'}],endpoint:ENDPOINT},400),{error:'date'})
 const config={endpoint:ENDPOINT,schedules:[{...schedule,name:'private label',id:'local-id',source:'source location'}],token:'token omitted'}
 assert.deepEqual(await h.invoke('set',config),{at,expires:start+90*day})
 assert.equal(h.first().storage.alarm,at)
 assert.deepEqual(h.record().schedules,[schedule])
 for(const secret of ['private label','local-id','source location','token omitted',DEVICE])assert.ok(!JSON.stringify(h.record()).includes(secret))
 assert.equal((await h.invoke('start')).key,key)
 assert.deepEqual(await h.invoke('set',{...config,endpoint:ENDPOINT+'changed'},409),{error:'changed'})
 assert.equal(h.record().endpoint,ENDPOINT)
 assert.deepEqual(await h.invoke('stop'),{stopped:true})
 assert.deepEqual(await h.invoke('stop'),{stopped:true})
 assert.equal(h.first().storage.alarm,null)
 assert.equal(h.first().storage.values.size,0)
 await h.fire(at)
 assert.equal(h.traffic.length,0)
 assert.notEqual((await h.invoke('start')).key,key)
})

test('Push signs a short-lived provider-specific request without files, labels or payload',async t=>{
 const h=setup(t)
 const {key}=await h.scheduleDevice()
 assert.deepEqual(await h.invoke('test'),{accepted:true})
 const [{url,init}]=h.traffic,headers=new Headers(init.headers)
 assert.equal(url,ENDPOINT)
 assert.equal(init.method,'POST')
 assert.equal(init.redirect,'error')
 assert.equal(init.body,undefined)
 assert.equal(headers.get('Content-Length'),'0')
 assert.equal(headers.get('TTL'),'3600')
 assert.ok(!headers.has('cookie'))
 const m=headers.get('Authorization').match(/^vapid t=([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+), k=([A-Za-z0-9_-]+)$/)
 assert.ok(m)
 const [,head,payload,sig,vapid]=m
 assert.equal(vapid,key)
 assert.deepEqual(decoded(head),{typ:'JWT',alg:'ES256'})
 assert.deepEqual(decoded(payload),{aud:new URL(ENDPOINT).origin,sub:ORIGIN+'/',exp:start/1000+3600})
 const publicKey=await crypto.subtle.importKey('raw',bytes(key),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
 assert.ok(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},publicKey,bytes(sig),new TextEncoder().encode(head+'.'+payload)))
 assert.equal(h.first().storage.alarm,at)
 assert.deepEqual(await h.invoke('test',{},429),{error:'limit'})
 assert.equal(h.traffic.length,1)
 h.setTime(start+min)
 assert.deepEqual(await h.invoke('test'),{accepted:true})
 assert.equal(h.traffic.length,2)
})

test('Alarm merges simultaneous reviews and schedules the next occurrence across the DST boundary',async t=>{
 const h=setup(t)
 await h.scheduleDevice([schedule,{...schedule}])
 await h.fire(at-min)
 assert.equal(h.traffic.length,0)
 assert.equal(h.first().storage.alarm,at)
 await h.fire(at)
 assert.equal(h.traffic.length,1)
 assert.equal(h.record().sent,at)
 assert.equal(h.first().storage.alarm,Date.parse('2026-03-29T07:45:00Z'))
 await h.fire(at+1000)
 assert.equal(h.traffic.length,1)
 await h.fire(h.first().storage.alarm+60*min)
 assert.equal(h.traffic.length,1)
 assert.equal(h.first().storage.alarm,Date.parse('2026-04-05T07:45:00Z'))
 await h.fire(start+90*day)
 assert.equal(h.first().storage.alarm,null)
 assert.equal(h.record(),undefined)
 assert.equal(h.traffic.length,1)
})

test('Transient failures retry three times with increasing delays and eventually advance',async t=>{
 const h=setup(t)
 await h.scheduleDevice()
 let cursor=at
 for(const [i,code] of ['offline',503,429].entries()){
  h.pushStatus=code
  await h.fire(cursor)
  cursor+=(i+1)*min
  assert.equal(h.first().storage.alarm,cursor)
  assert.equal(h.record().retry,i+1)
 }
 h.pushStatus=500
 await h.fire(cursor)
 assert.equal(h.traffic.length,4)
 assert.equal(h.record().retry,0)
 assert.equal(h.first().storage.alarm,Date.parse('2026-03-29T07:45:00Z'))
 h.pushStatus=201
 await h.fire(h.first().storage.alarm)
 assert.equal(h.traffic.length,5)
 assert.equal(h.record().sent,Date.parse('2026-03-29T07:45:00Z'))
})

test('Revoked subscriptions are cleared on both test and automatic delivery, errors stay generic',async t=>{
 const h=setup(t)
 await h.scheduleDevice()
 h.pushStatus='offline'
 assert.deepEqual(await h.invoke('test',{},502),{error:'transport'})
 h.setTime(start+min)
 h.pushStatus=500
 assert.deepEqual(await h.invoke('test',{},502),{error:'delivery'})
 h.setTime(start+2*min)
 h.pushStatus=404
 assert.deepEqual(await h.invoke('test',{},410),{error:'expired'})
 assert.equal(h.first().storage.alarm,null)
 assert.equal(h.record(),undefined)
 await h.scheduleDevice()
 h.pushStatus=410
 await h.fire(at)
 assert.equal(h.record(),undefined)
 assert.equal(h.first().storage.alarm,null)
})

test('Size enforcement counts bytes without a header and editing schedules preserves test throttling',async t=>{
 const h=setup(t)
 const data=JSON.stringify({device:DEVICE,op:'start',ignored:'é'.repeat(5600)})
 assert.ok(data.length<11000&&Buffer.byteLength(data,'utf8')>11000)
 assert.equal((await h.raw(data)).status,413)
 assert.equal(h.devices.size,0)
 await h.scheduleDevice()
 await h.invoke('test')
 h.setTime(start+min-1)
 const earlier={...schedule,time:'09:15'}
 const updated=await h.invoke('set',{endpoint:ENDPOINT,schedules:[earlier]})
 assert.equal(updated.at,Date.parse('2026-03-22T08:15:00Z'))
 assert.equal(h.first().storage.alarm,updated.at)
 assert.deepEqual(await h.invoke('test',{},429),{error:'limit'})
 assert.equal(h.traffic.length,1)
 h.setTime(start+min)
 assert.deepEqual(await h.invoke('test'),{accepted:true})
})

test('Schedules cannot first fire at device expiry and Windows token URLs stay on approved hosts',async t=>{
 const h=setup(t)
 const url='https://demo.notify.windows.com/w/?token=sample-subscription-1234567'
 assert.equal(safeEndpoint(url),true)
 assert.equal(safeEndpoint('https://other.invalid/w/?token=sample-subscription-1234567'),false)
 await h.invoke('start')
 const first={...schedule,next:'2026-06-20',zone:'UTC',time:'07:00'}
 assert.equal(nextBatch([first],start),start+90*day)
 assert.deepEqual(await h.invoke('set',{endpoint:url,schedules:[first]},400),{error:'date'})
 const config=await h.invoke('set',{endpoint:url,schedules:[{...first,time:'06:59'}]})
 assert.equal(config.at,config.expires-min)
 await h.fire(config.at)
 assert.equal(h.traffic.length,1)
 assert.equal(h.first().storage.alarm,config.expires)
 await h.fire(config.expires)
 assert.equal(h.record(),undefined)
})
