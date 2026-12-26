// node --test tests/team-transport.test.mjs. HTTP calls stay inside the Node process.
import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{TeamRoom} from '../api/team.mjs'
import {createRoom,readRoom,writeRoom,deleteRoom,inviteURL,parseInvite,createGuest,listGuests,revokeGuest} from '../dist/team-transport.mjs'

const origin='https://trace.nurturingravioli64.chatgpt.site'
const workerUrl='https://trace-team.rayanbraccio.workers.dev'
const ttl=30*24*60*60*1000
const guest=(access,role)=>parseInvite(new URL(inviteURL(access,role,'fr')).hash)
const rejects=(call,code)=>assert.rejects(call,err=>err.code===code&&err.message===code)
const starter={title:'Suivi confidentiel · Operational data',items:[{name:'Clôture',count:3}],notes:['🧾','Résumé']}

function setup(t){
  const rooms=new Map(), traffic=[]
  const env={
    ROOMS:{
      idFromName:name=>name,
      get(id){
        if(!rooms.has(id)){
          const storage={
            kv:Object.assign(new Map(),{put:Map.prototype.set}),alarm:null,
            async setAlarm(at){this.alarm=at},
            async deleteAlarm(){this.alarm=null}
          }
          rooms.set(id,new TeamRoom({storage}))
        }
        return rooms.get(id)
      }
    },
    BURST:{async limit(){return {success:true}}}
  }
  async function send(url,init={}){
    const headers=new Headers(init.headers)
    if(!headers.has('origin'))headers.set('origin',origin)
    traffic.push({url,headers,body:init.body,init})
    return worker.fetch(new Request(url,{...init,headers}),env)
  }
  t.mock.method(globalThis,'fetch',send)
  return {rooms,traffic,send,env,room:access=>rooms.get('team-v1:'+access.id)}
}

test('encrypted snapshots, separate invite rights, no key or data in requests or storage',async t=>{
  const {traffic,room}=setup(t)
  const {access,revision,expires}=await createRoom(starter)
  assert.equal(access.role,'owner')
  assert.equal(revision,1)
  assert.equal(room(access).storage.alarm,expires)
  assert.ok(Math.abs((expires-Date.now())-ttl)<5000)
  assert.equal(new Set([access.token,access.key,access.viewer,access.editor]).size,4)
  assert.deepEqual(JSON.parse(JSON.stringify(access)),access)
  const share=inviteURL(access,'viewer','fr')
  assert.equal(share.split('#')[0],origin+'/?lang=fr')
  assert.ok(!share.includes(access.token)&&!share.includes(access.editor))
  const viewer=guest(access,'viewer'),editor=guest(access,'editor')
  assert.deepEqual(viewer,{id:access.id,role:'viewer',key:access.key,token:access.viewer})
  assert.deepEqual(editor,{id:access.id,role:'editor',key:access.key,token:access.editor})
  for(const a of [access,viewer,editor])assert.deepEqual(await readRoom(a),{data:starter,revision,expires})
  assert.equal(await readRoom(editor,1),null)
  assert.equal(room(access).storage.alarm,expires)
  for(const {url,headers,init,body} of traffic){
    assert.equal(new URL(url).origin,workerUrl)
    assert.equal(init.redirect,'error')
    assert.equal(init.credentials,'omit')
    assert.equal(init.referrerPolicy,'no-referrer')
    assert.equal(headers.get('Authorization')?.startsWith('Bearer '),true)
    assert.equal(init.cache,'no-store')
    for(const secret of [access.key,access.token,access.viewer,access.editor,starter.title]){
      assert.ok(!url.includes(secret))
      assert.ok(!body?.includes(secret))
      assert.ok(!JSON.stringify([...room(access).storage.kv]).includes(secret))
    }
    assert.ok(!headers.get('Authorization').includes(access.key))
  }
})

test('formally valid invitation links contain only a single guest role', async t=>{
  setup(t)
  const {access}=await createRoom(starter)
  const url=inviteURL(access,'editor','en'),hash=new URL(url).hash
  assert.ok(url.startsWith(origin+'/?lang=en#team=v1.editor.'))
  for(const fragment of [null,'','other',hash+'.',hash.slice(1),hash.slice(0,-2),hash.replace('editor','owner'),hash.replace('v1','v0'),hash+'#a',hash+'&x=y']){
    assert.equal(parseInvite(fragment),null)
  }
  assert.throws(()=>inviteURL(access,'owner','fr'),{code:'denied'})
  assert.throws(()=>inviteURL(guest(access,'viewer'),'editor','fr'),{code:'denied'})
})

test('only an editor or owner can change a snapshot, only owner can revoke all links',async t=>{
  const {room}=setup(t)
  const {access}=await createRoom(starter)
  const viewer=guest(access,'viewer'),editor=guest(access,'editor')
  await rejects(writeRoom(viewer,{edited:true},1),'denied')
  await rejects(writeRoom({...viewer,role:'editor'},{edited:true},1),'denied')
  await rejects(deleteRoom({...editor,role:'owner'}),'denied')
  await rejects(deleteRoom(viewer),'denied')
  assert.equal((await readRoom(access)).revision,1)
  const written=await writeRoom(editor,{edited:true},1)
  assert.equal(written.revision,2)
  assert.deepEqual((await readRoom(viewer,1)).data,{edited:true})
  const result=await writeRoom(access,{edited:false},2)
  assert.equal(result.revision,3)
  assert.equal(await readRoom(viewer,3),null)
  await deleteRoom(access)
  assert.equal(room(access).storage.alarm,null)
  assert.equal(room(access).storage.kv.size,0)
  for(const a of [viewer,editor,access])await rejects(readRoom(a),'missing')
})

test('concurrent edits with the same base revision produce one success and one conflict',async t=>{
  setup(t)
  const {access}=await createRoom(starter)
  const results=await Promise.allSettled([writeRoom(access,'A',1),writeRoom(guest(access,'editor'),'B',1)])
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
  assert.equal(results.find(r=>r.status==='rejected').reason.code,'conflict')
  const winner=results[0].status==='fulfilled'?'A':'B'
  const snapshot=await readRoom(access)
  assert.equal(snapshot.data,winner)
  assert.equal(snapshot.revision,2)
  await rejects(writeRoom(access,'C',1),'conflict')
  assert.deepEqual(await readRoom(access),snapshot)
})

test('reads cannot extend expiry, edits do, and expired snapshots become inaccessible',async t=>{
  const {room}=setup(t)
  let now=Date.now()
  t.mock.method(Date,'now',()=>now)
  const {access,expires}=await createRoom(starter)
  now+=60000
  assert.equal((await readRoom(access)).expires,expires)
  const updated=await writeRoom(access,starter,1)
  assert.equal(updated.expires,expires+60000)
  now=expires
  await room(access).alarm()
  assert.equal(room(access).storage.alarm,updated.expires)
  assert.equal((await readRoom(access)).revision,2)
  now=updated.expires
  await room(access).alarm()
  assert.equal(room(access).storage.kv.size,0)
  await rejects(readRoom(access),'missing')
  const next=await createRoom(starter)
  now=next.expires+5000
  await rejects(readRoom(next.access),'missing')
  assert.equal(room(next.access).storage.kv.size,0)
})

test('snapshots must open with the right client key, room and revision',async t=>{
  const {room}=setup(t)
  const {access}=await createRoom(starter)
  const {access:second}=await createRoom(starter)
  await rejects(readRoom({...access,key:second.key}),'invalid')
  await rejects(readRoom({...access,token:second.token}),'denied')
  const old=room(access).storage.kv.get('box')
  await writeRoom(access,starter,1)
  assert.notEqual(room(access).storage.kv.get('box'),old)
  room(access).storage.kv.set('box',old)
  await rejects(readRoom(access),'invalid')
  room(second).storage.kv.set('box',old)
  await rejects(readRoom({...second,key:access.key}),'invalid')
})

test('up to 256 KiB UTF-8 of JSON, including quotes and correct multibyte handling',async t=>{
  const {traffic}=setup(t)
  const full='é'.repeat(131071)
  const {access}=await createRoom(full)
  assert.equal((await readRoom(access)).data,full)
  const count=traffic.length
  await rejects(createRoom(full+'x'),'large')
  await rejects(writeRoom(access,full+'x',1),'large')
  await rejects(createRoom(undefined),'invalid')
  await rejects(createRoom(BigInt(12)),'invalid')
  await rejects(writeRoom(access,{},0),'invalid')
  assert.equal(traffic.length,count)
})

test('Worker rejects bad origins, unrecognized routes, overlong and malformed bodies',async t=>{
  const {traffic,send}=setup(t)
  const {access}=await createRoom(starter)
  const {url,init}=traffic[0],headers=init.headers
  assert.equal((await send(workerUrl+'/health')).status,200)
  assert.equal((await send(workerUrl+'/unknown')).status,404)
  const preflight=await send(url,{method:'OPTIONS'})
  assert.equal(preflight.status,204)
  assert.equal(preflight.headers.get('access-control-allow-origin'),origin)
  assert.match(preflight.headers.get('access-control-allow-headers'),/Authorization/)
  assert.equal((await send(url,{method:'OPTIONS',headers:{Origin:'https://example.com'}})).status,403)
  assert.equal((await send(url,{method:'GET',headers:{...headers,Origin:'null'}})).status,403)
  assert.equal((await send(url)).status,403)
  assert.equal((await send(url+'?token=x',{headers})).status,400)
  assert.equal((await send(url,init)).status,409)
  assert.equal((await send(url,{method:'PUT',headers,body:'X'.repeat(360000)})).status,413)
  assert.equal((await send(url,{method:'PUT',headers,body:'{}'})).status,400)
  assert.equal((await send(url,{method:'PUT',headers,body:'invalid'})).status,400)
  assert.equal((await readRoom(access)).revision,1)
})

test('rate limited and unavailable service provide predictable application errors',async t=>{
  const {env}=setup(t)
  const {access}=await createRoom(starter)
  env.BURST.limit=async()=>({success:false})
  await rejects(readRoom(access),'limit')
  env.BURST.limit=async()=>{throw Error('diagnostics must stay private')}
  await rejects(readRoom(access),'offline')
  t.mock.method(globalThis,'fetch',async()=>{throw TypeError('network')})
  await rejects(readRoom(access),'offline')
})

test('browser preflight permits authenticated revision checks as well as initial reads',async t=>{
  const {traffic,send}=setup(t)
  const {access}=await createRoom(starter)
  await readRoom(access,1)
  const {url,init}=traffic.at(-1)
  const preflight={method:'OPTIONS',headers:{'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization'}}
  const result=await send(url,preflight)
  assert.equal(result.status,204)
  assert.equal(result.headers.get('access-control-allow-origin'),origin)
  assert.match(result.headers.get('access-control-allow-methods'),/GET/)
  assert.equal((await send(url,init)).status,204)
  assert.equal((await send(url+'&invalid=1',preflight)).status,400)
  assert.equal((await send(url,{...init,method:'DELETE'})).status,400)
  assert.equal((await send(url,{...preflight,headers:{...preflight.headers,Origin:'https://example.com'}})).status,403)
})

test('individual grants work in existing rooms and can be revoked independently',async t=>{
  const {traffic,room}=setup(t)
  const {access,revision,expires}=await createRoom(starter)
  assert.equal(room(access).storage.kv.get('meta').guests,undefined)
  assert.deepEqual(await listGuests(access),[])
  const viewer=await createGuest(access,'viewer','fr')
  const editor=await createGuest(access,'editor','en')
  const v=parseInvite(new URL(viewer.url).hash),e=parseInvite(new URL(editor.url).hash)
  assert.equal(v.role,'viewer')
  assert.equal(e.role,'editor')
  assert.equal(new Set([v.token,e.token,access.token,access.editor,access.viewer,access.key]).size,6)
  assert.deepEqual(await listGuests(access),[viewer,editor].map(({id,role,created})=>({id,role,created})))
  assert.equal((await readRoom(v)).revision,revision)
  assert.equal((await readRoom(e)).expires,expires)
  assert.equal(room(access).storage.alarm,expires)
  for(const secret of [access.token,access.viewer,access.editor]){
    assert.ok(!viewer.url.includes(secret)&&!editor.url.includes(secret))
  }
  for(const secret of [v.token,e.token,access.token,access.viewer,access.editor,access.key,starter.title]){
    assert.ok(!JSON.stringify([...room(access).storage.kv]).includes(secret))
    assert.ok(traffic.every(x=>!x.url.includes(secret)&&!x.body?.includes(secret)))
  }
  await rejects(writeRoom({...v,role:'editor'},starter,1),'denied')
  await writeRoom(e,{done:true},revision)
  assert.deepEqual((await readRoom(v)).data,{done:true})
  await revokeGuest(access,editor.id)
  await rejects(readRoom(e,2),'denied')
  await rejects(writeRoom(e,starter,2),'denied')
  assert.equal((await readRoom(v)).revision,2)
  assert.equal((await listGuests(access)).length,1)
  await revokeGuest(access,viewer.id)
  await rejects(readRoom(v),'denied')
  assert.deepEqual(await listGuests(access),[])
  assert.deepEqual((await readRoom(guest(access,'viewer'))).data,{done:true})
  await writeRoom(guest(access,'editor'),starter,2)
  assert.equal((await readRoom(access)).revision,3)
})

test('only an owner may manage credentials, including with conflicting client-side role hints',async t=>{
  const {traffic,send}=setup(t)
  const {access}=await createRoom(starter)
  const grant=await createGuest(access,'editor','en')
  const e=parseInvite(new URL(grant.url).hash)
  for(const a of [e,guest(access,'viewer'),guest(access,'editor')]){
    for(const role of [a.role,'owner']){
      const altered={...a,role}
      await rejects(listGuests(altered),'denied')
      await rejects(createGuest(altered,'viewer','en'),'denied')
      await rejects(revokeGuest(altered,grant.id),'denied')
      await rejects(deleteRoom(altered),'denied')
    }
  }
  await rejects(createGuest(access,'owner','fr'),'denied')
  await rejects(revokeGuest(access,'invalid'),'invalid')
  const {url,init}=traffic[1]
  assert.equal((await send(url,{method:'OPTIONS'})).status,204)
  assert.equal((await send(url+'/'+grant.id,{method:'OPTIONS'})).status,204)
  assert.equal((await send(url,{method:'DELETE',headers:init.headers})).status,405)
  assert.equal((await send(url+'?revision=1',{headers:init.headers})).status,400)
  const create=(extra)=>send(url,{...init,body:JSON.stringify({...JSON.parse(init.body),...extra})})
  assert.equal((await create({})).status,409)
  assert.equal((await create({role:'owner'})).status,400)
  assert.equal((await create({label:'private'})).status,400)
  assert.equal((await create({digest:'short'})).status,400)
  assert.equal((await create({id:'invalid'})).status,400)
  assert.equal((await create({id:access.id,digest:JSON.parse(traffic[0].body).viewer})).status,409)
  assert.equal((await send(url,{...init,body:'x'.repeat(513)})).status,413)
  assert.equal((await readRoom(e)).revision,1)
  assert.equal((await listGuests(access)).length,1)
  await deleteRoom(access)
  await rejects(readRoom(e),'missing')
  await rejects(listGuests(access),'missing')
  await rejects(createGuest(access,'viewer','fr'),'missing')
})

test('grants have no independent lifetime and cannot delay the room deletion alarm',async t=>{
  const {room}=setup(t)
  let now=Date.now()
  t.mock.method(Date,'now',()=>now)
  const {access,expires}=await createRoom(starter)
  now=expires-100
  const first=await createGuest(access,'viewer','fr')
  const second=await createGuest(access,'editor','fr')
  await revokeGuest(access,first.id)
  assert.equal((await readRoom(access)).expires,expires)
  assert.equal(room(access).storage.alarm,expires)
  now=expires
  await rejects(listGuests(access),'missing')
  assert.equal(room(access).storage.kv.size,0)
  assert.equal(room(access).storage.alarm,null)
  await rejects(readRoom(parseInvite(new URL(second.url).hash)),'missing')
})

test('the per-room active grant limit is enforced and slots can be reused',async t=>{
  setup(t)
  const {access}=await createRoom(starter)
  const links=await Promise.all(Array.from({length:40},()=>createGuest(access,'viewer','en')))
  assert.equal((await listGuests(access)).length,40)
  await rejects(createGuest(access,'editor','en'),'large')
  await revokeGuest(access,links[0].id)
  await createGuest(access,'editor','en')
  assert.equal((await listGuests(access)).length,40)
})
