// Optional identity for the encrypted backup API only. Supabase owns sign-in
// and session lifetime. Never trust a client-supplied subject or decoded JWT.
const allowed=['email','google','phone']
export function backupOptions(env){
 const disabled={methods:[],url:'',key:''}
 const url=env?.TRACE_AUTH_URL,key=env?.TRACE_AUTH_PUBLISHABLE_KEY,configured=env?.TRACE_AUTH_METHODS
 if(typeof url!=='string'||!/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(url))return disabled
 if(typeof key!=='string'||!/^sb_publishable_[A-Za-z0-9_-]{20,128}$/.test(key))return disabled
 if(typeof configured!=='string')return disabled
 const requested=configured.split(',').map(s=>s.trim())
 const methods=allowed.filter(method=>requested.includes(method))
 return methods.length?{methods,url:url.replace(/\/$/,''),key}:disabled
}

const confirmed=at=>typeof at==='string'&&Number.isFinite(Date.parse(at))
export async function backupIdentity(headers,env){
 const id=headers.get('oai-authenticated-user-id')?.trim()
 const email=headers.get('oai-authenticated-user-email')?.trim()
 // A partial or malformed Sites identity must never switch account types.
 if(headers.has('oai-authenticated-user-id')||headers.has('oai-authenticated-user-email')){
  if(!id||!email||id.length>512||email.length>512||id.includes(',')||email.includes(','))return null
  return {subject:'Trace/vault/1/'+id,email}
 }
 const token=headers.get('x-trace-access')
 if(!token||token.length>8192||!/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+$/.test(token))return null
 const {url,key,methods}=backupOptions(env)
 if(!methods.length)return null
 const res=await fetch(url+'/auth/v1/user',{
  method:'GET',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000),
  headers:{Authorization:'Bearer '+token,apikey:key,Accept:'application/json'}
 })
 if([400,401,403].includes(res.status))return null
 if(!res.ok)throw Error('offline')
 const user=await res.json()
 if(user?.is_anonymous!==false||user.role!=='authenticated'||typeof user.id!=='string'||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(user.id))return null
 // Only use server-managed metadata. Disable unwanted sign-in methods at
 // the provider too, as linked identities describe the user, not this login.
 const meta=user.app_metadata
 const linked=Array.isArray(meta?.providers)?meta.providers:[meta?.provider]
 const permitted=methods.filter(m=>linked.includes(m))
 const hasEmail=permitted.some(m=>m==='email'||m==='google')&&confirmed(user.email_confirmed_at)&&
  typeof user.email==='string'&&user.email.length<=320&&/^[^\s,@]+@[^\s,@]+$/.test(user.email)
 const hasPhone=permitted.includes('phone')&&confirmed(user.phone_confirmed_at)&&
  typeof user.phone==='string'&&/^\+?[1-9]\d{6,14}$/.test(user.phone)
 if(!hasEmail&&!hasPhone)return null
 return {
  subject:'Trace/vault/supabase/1/'+url+'/'+user.id.toLowerCase(),via:'supabase',
  email:hasEmail?user.email:'+'+user.phone.replace(/^\+/,'')
 }
}
