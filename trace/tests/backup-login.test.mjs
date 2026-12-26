import test from 'node:test'
import assert from 'node:assert/strict'
import {getBackupToken,endBackupLogin,mountBackupLogin,startBackupLogin} from '../dist/backup-login.mjs'

const conf={methods:['phone','google','email'],url:'https://abcdefghijklmnopqrst.supabase.co',key:'sb_publishable_'+'x'.repeat(32)}
const site='https://trace.invalid',ctx={t:(_,en)=>en,esc:s=>s,googleIcon:'data:image/png;base64,AAA'}
const session={access_token:'test.access.token',expires_in:3600,refresh_token:'never-store-this'}
function fixture(t,config=conf){
 const saved=new Map(),requests=[]
 const loc={origin:site,href:site+'/',assign(url){loc.href=url}}
 let refreshes=0
 const msg={},input={focus(){}}
 const element={isConnected:true,
  set innerHTML(val){
   this.html=val
   this.buttons=[...val.matchAll(/data-way="([a-z]+)"/g)].map(([,way])=>({dataset:{way},focus(){}}))
   if(!this.buttons.length&&/class="blForm"/.test(val))this.buttons=[{focus(){}},{focus(){}}]
  },
  querySelector(sel){return sel==='input'?input:sel==='form'?this:sel.startsWith('[data-way')?this.buttons.find(b=>sel.includes(b.dataset.way)):msg},
  querySelectorAll(){return this.buttons}
 }
 const root={isConnected:true,append(host){this.host=host}}
 const globals={location:loc,history:{state:{},replaceState(state,title,url){loc.href=String(url)}},
  document:{createElement(){return element}},sessionStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},
  fetch:async(path,params)=>{
   requests.push({path,params})
   if(path==='/api/backup-options')return Response.json(config)
   if(!path.startsWith(conf.url+'/auth/v1/'))throw Error('Unexpected origin')
   if(path.endsWith('/verify')||path.endsWith('?grant_type=pkce'))return Response.json(session)
   return Response.json({})
  }}
 for(const [key,value] of Object.entries(globals)){
  const prev=globalThis[key];globalThis[key]=value
  t.after(()=>{if(prev===undefined)delete globalThis[key];else globalThis[key]=prev})
 }
 return {element,root,requests,loc,saved,msg,
  submit(value){input.value=value;return element.onsubmit({preventDefault(){}})},
  mount:(overrides={})=>mountBackupLogin(root,{...ctx,...overrides},()=>{refreshes++}),
  count:()=>refreshes}
}

test('Unconfigured methods remain visible without accepting credentials',async t=>{
 for(const patch of [{methods:[]},{methods:['other']},{url:conf.url+'.example.com'},{key:'sb_secret_not_public'}]){
  const f=fixture(t,{...conf,...patch})
  await f.mount()
  assert.equal(f.element.buttons.length,0)
  assert.equal((f.element.html.match(/Not enabled/g)||[]).length,3)
  for(const name of ['ChatGPT','Google','Email','Phone'])assert.ok(f.element.html.includes(name))
  assert.match(f.element.html,/href="\/signin-with-chatgpt\?return_to=%2F%3Faccount%3D1"/)
  assert.doesNotMatch(f.element.html,/data-way=|<input|sb_secret_not_public/)
  assert.equal(f.requests.length,1)
 }
})
test('Login only handles the dedicated callback, never unrelated codes or unsolicited redirects',async t=>{
 const f=fixture(t)
 f.loc.href=site+'/?code=unrelated&lang=fr'
 await startBackupLogin()
 assert.equal(f.loc.href,site+'/?code=unrelated&lang=fr')
 f.loc.href=site+'/?account=1&trace_login=google&code=unsolicited_code_1&lang=en'
 await startBackupLogin()
 assert.equal(f.loc.href,site+'/?account=1&lang=en')
 assert.equal(f.requests.length,0)
 assert.equal(getBackupToken(),'')
})
test('Cancelling Google before leaving the workspace keeps the user on the current page',async t=>{
 const f=fixture(t)
 await f.mount()
 const before=f.loc.href
 await f.element.buttons[0].onclick()
 assert.match(f.element.html,/Save your work/)
 assert.equal(f.saved.size,0)
 await f.element.buttons[1].onclick()
 assert.match(f.element.html,/data-way="google"/)
 assert.equal(f.loc.href,before)
 assert.equal(f.saved.size,0)
})
test('Google uses S256, one-use tab state, a fixed callback and keeps only the transient access token',async t=>{
 const f=fixture(t)
 await f.mount()
 await f.element.buttons[0].onclick()
 await f.element.buttons[0].onclick()
 const target=new URL(f.loc.href),p=target.searchParams
 assert.equal(target.origin,conf.url)
 assert.equal(target.pathname,'/auth/v1/authorize')
 assert.equal(p.get('provider'),'google')
 assert.equal(p.get('redirect_to'),site+'/?account=1&trace_login=google')
 assert.equal(p.get('code_challenge_method'),'s256')
 const {verifier}=JSON.parse([...f.saved.values()][0])
 assert.equal(p.get('code_challenge'),Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))).toString('base64url'))
 assert.ok(!f.loc.href.includes(verifier))
 f.loc.href=p.get('redirect_to')+'&code=test_authorization_code#keep'
 await startBackupLogin()
 assert.equal(f.loc.href,site+'/?account=1#keep')
 assert.equal(f.saved.size,0)
 const exchange=f.requests.at(-1)
 assert.equal(exchange.path,conf.url+'/auth/v1/token?grant_type=pkce')
 assert.deepEqual(JSON.parse(exchange.params.body),{auth_code:'test_authorization_code',code_verifier:verifier})
 assert.equal(getBackupToken(),session.access_token)
 await endBackupLogin()
 assert.equal(f.requests.at(-1).path,conf.url+'/auth/v1/logout?scope=local')
 assert.equal(f.requests.at(-1).params.headers.Authorization,'Bearer '+session.access_token)
 assert.equal(getBackupToken(),'')
})
for(const method of ['phone','email'])test('Only explicit '+method+' requests send or verify a code',async t=>{
 const f=fixture(t,{...conf,methods:[method]})
 await f.mount()
 assert.equal(f.element.buttons.length,1)
 await f.element.buttons[0].onclick()
 assert.equal(f.requests.length,1)
 const phone=method==='phone',address=phone?'+33612345678':'visitor@example.org'
 if(phone){
  await f.submit('33612345678')
  assert.equal(f.requests.length,1)
 }
 await f.submit(phone?'+33 6 12 34 56 78':address)
 assert.equal(f.requests[1].path,conf.url+'/auth/v1/otp')
 assert.deepEqual(JSON.parse(f.requests[1].params.body),{[method]:address,create_user:true,...(phone?{channel:'sms'}:{})})
 assert.equal(getBackupToken(),'')
 await f.submit('009120')
 assert.equal(f.requests[2].path,conf.url+'/auth/v1/verify')
 assert.deepEqual(JSON.parse(f.requests[2].params.body),{[method]:address,token:'009120',type:phone?'sms':'email'})
 assert.equal(f.count(),1)
 assert.equal(getBackupToken(),session.access_token)
 assert.equal(f.saved.size,0)
 assert.ok(!JSON.stringify(f.requests).includes(session.refresh_token))
 for(const request of f.requests.slice(1)){
  assert.equal(request.params.credentials,'omit')
  assert.equal(request.params.redirect,'error')
  assert.equal(request.params.referrerPolicy,'no-referrer')
 }
 const now=Date.now()
 t.mock.method(Date,'now',()=>now+3601000)
 assert.equal(getBackupToken(),'')
 await endBackupLogin()
})

test('Compact login returns to Connections and preserves the hosted sign-in route',async t=>{
 const f=fixture(t)
 await f.mount({compact:true})
 assert.match(f.element.html,/href="\/signin-with-chatgpt\?return_to=%2F%3Fview%3Dconnections"/)
 assert.equal(f.element.buttons.length,3)
 assert.equal(f.requests.length,1)
})
test('Signed-in accounts see statuses without a second sign-in form',async t=>{
 const f=fixture(t)
 await f.mount({account:{signedIn:true}})
 assert.equal(f.element.buttons.length,0)
 assert.match(f.element.html,/data-method="chatgpt" data-state="active"/)
 assert.doesNotMatch(f.element.html,/href=|data-way=/)
})
test('Offline mode does not offer a credential or make requests',async t=>{
 const f=fixture(t)
 await f.mount({offline:true})
 assert.equal(f.requests.length,0)
 assert.equal(f.element.buttons.length,0)
 assert.equal((f.element.html.match(/Unavailable/g)||[]).length,4)
 assert.doesNotMatch(f.element.html,/href=|data-way=/)
})
