// Supplemental backup identity only. Supabase owns sign-in, and the worker
// independently checks the access token on every backup operation.
const pendingKey='trace.backup.google.pkce'
const allowed=['google','email','phone']
const noStore={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'}
let access=null,callbackFailed=false,generation=0

async function options(){
 const res=await fetch('/api/backup-options',{...noStore,mode:'same-origin',credentials:'same-origin',signal:AbortSignal.timeout(6000)})
 if(!res.ok)throw Error('offline')
 const {url,key,methods}=await res.json()
 if(typeof url!=='string'||!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)||
    typeof key!=='string'||!/^sb_publishable_[A-Za-z0-9_-]{20,128}$/.test(key)||!Array.isArray(methods))return null
 const enabled=allowed.filter(method=>methods.includes(method))
 return enabled.length?{url,key,methods:enabled}:null
}
async function post(config,path,body,bearer){
 const headers={'Content-Type':'application/json',apikey:config.key}
 if(bearer)headers.Authorization='Bearer '+bearer
 const response=await fetch(config.url+'/auth/v1/'+path,{...noStore,method:'POST',headers,
  body:JSON.stringify(body),signal:AbortSignal.timeout(14000)})
 if(!response.ok)throw Error(response.status===429?'limited':response.status>=500?'offline':'rejected')
 return response
}
function accept(config,{access_token,expires_in,expires_at},run,method){
 if(run!==generation||typeof access_token!=='string'||access_token.length>8192||
   !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(access_token))throw Error('rejected')
 // Bound local use to one hour even if a provider is configured for longer.
 const until=Math.min(Date.now()+1000*Math.min(3600,Number(expires_in)),expires_at==null?Infinity:1000*Number(expires_at))
 if(!Number.isFinite(until)||until<=Date.now())throw Error('expired')
 access={config,token:access_token,until,method}
}
export function getBackupToken(){
 if(access&&access.until<=Date.now())access=null
 return access?.token||''
}
export async function endBackupLogin(){
 generation++
 const token=getBackupToken(),config=access?.config
 access=null
 try{sessionStorage.removeItem(pendingKey)}catch{}
 if(token)await post(config,'logout?scope=local',{},token).catch(()=>{})
}
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
async function google(config){
 const verifier=encode(crypto.getRandomValues(new Uint8Array(32)))
 const challenge=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
 const target=new URL(config.url+'/auth/v1/authorize')
 target.search=new URLSearchParams({provider:'google',redirect_to:location.origin+'/?account=1&trace_login=google',
  code_challenge:challenge,code_challenge_method:'s256'}).toString()
 // The verifier is the only one-time proof retained across the redirect.
 sessionStorage.setItem(pendingKey,JSON.stringify({verifier,issuer:config.url,at:Date.now()}))
 try{location.assign(target.href)}catch(e){sessionStorage.removeItem(pendingKey);throw e}
}
export async function startBackupLogin(){
 const url=new URL(location.href)
 if(url.pathname!=='/'||url.searchParams.get('trace_login')!=='google'){
  try{
   const pending=sessionStorage.getItem(pendingKey)
   if(pending&&Date.now()-JSON.parse(pending).at>600000)sessionStorage.removeItem(pendingKey)
  }catch{}
  return
 }
 const run=++generation
 try{
  const codes=url.searchParams.getAll('code'),error=url.searchParams.has('error')||/^#(?:error|access_token)=/.test(url.hash)
  for(const key of ['code','trace_login','error','error_code','error_description'])url.searchParams.delete(key)
  if(/^#(?:error|access_token)=/.test(url.hash))url.hash=''
  history.replaceState(history.state,'',url)
  const pending=sessionStorage.getItem(pendingKey)
  sessionStorage.removeItem(pendingKey)
  if(!pending||error||codes.length!==1||!/^[a-zA-Z0-9_-]{16,512}$/.test(codes[0]))throw Error('invalid')
  const {issuer,verifier,at}=JSON.parse(pending)
  if(!Number.isFinite(at)||at>Date.now()||Date.now()-at>600000||!/^[A-Za-z0-9_-]{43}$/.test(verifier))throw Error('invalid')
  const config=await options()
  if(config?.url!==issuer||!config?.methods.includes('google'))throw Error('disabled')
  const res=await post(config,'token?grant_type=pkce',{auth_code:codes[0],code_verifier:verifier})
  accept(config,await res.json(),run,'google')
  callbackFailed=false
 }catch{callbackFailed=true}
}

// Keep unavailable methods visible as information, never as inert actions.
// Account identity and option availability are separate checks. An untrusted
// configuration must never make a credential form or redirect reachable.
export async function mountBackupLogin(root,{t,esc,googleIcon,chatIcon,compact=false,account=null,offline=false},refresh){
 if(!root?.isConnected)return
 let unavailable=offline
 const config=offline?null:await options().catch(()=>{unavailable=true;return null})
 if(!root.isConnected)return
 const host=document.createElement('div')
 host.className='backupLogin'
 root.append(host)
 const linked=account?.signedIn,source=linked?(account.via==='supabase'?access?.method:'chatgpt'):''
 const label={chatgpt:'ChatGPT',google:'Google',email:t('E-mail','Email'),phone:t('Téléphone · SMS','Phone · SMS')}
 const action={chatgpt:t('Se connecter','Sign in'),google:t('Continuer avec Google','Continue with Google'),email:t('Code par e-mail','Email code'),phone:t('Code par SMS','SMS code')}
 const icon=name=>{
  const src=name==='google'?googleIcon:name==='chatgpt'?chatIcon:null
  if(src)return '<img alt="" width="24" height="24" src="'+esc(src)+'">'
  const path=name==='phone'?'M8 2.5h8q2 0 2 2v15q0 2-2 2H8q-2 0-2-2v-15q0-2 2-2ZM10 5h4M11 18.5h2':'M4 5h16q1 0 1 1v12q0 1-1 1H4q-1 0-1-1V6q0-1 1-1ZM3 6l9 7 9-7'
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
 }
 const mark='<svg aria-hidden="true" class="icon blArrow" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'
 function card(m){
  const on=source===m,enabled=m==='chatgpt'?!offline:config?.methods.includes(m)
  const usable=enabled&&!linked&&!getBackupToken()
  const status=on?t('Connecté','Signed in'):!enabled?(unavailable?t('Indisponible','Unavailable'):t('Non activé','Not enabled')):linked?t('Autre accès','Other method'):action[m]
  const content='<span class="blMark">'+icon(m)+'</span><span class="blText"><strong>'+label[m]+'</strong><small>'+status+'</small></span>'
  const attrs='class="blTile" data-method="'+m+'"'
  if(!usable)return '<div '+attrs+' data-state="'+(on?'active':'inactive')+'">'+content+'</div>'
  if(m==='chatgpt')return '<a '+attrs+' aria-label="'+t('Se connecter avec ChatGPT','Sign in with ChatGPT')+'" href="/signin-with-chatgpt?return_to='+encodeURIComponent(compact?'/?view=connections':'/?account=1')+'" target="_top">'+content+mark+'</a>'
  return '<button '+attrs+' type="button" aria-label="'+action[m]+'" data-way="'+m+'">'+content+mark+'</button>'
 }
 const warning=t('La connexion a échoué. Recommencez depuis cet onglet.','Sign-in failed. Try again from this tab.')
 const failure=(e,verify=false)=>e.message==='limited'?t('Trop de tentatives. Patientez avant de réessayer.','Too many attempts. Wait before trying again.'):
  e.message==='rejected'&&verify?t('Code refusé ou expiré. Vérifiez le dernier code reçu ou demandez-en un autre.','Code rejected or expired. Check your latest code or request a new one.'):
  t('Connexion impossible. Vérifiez vos informations et votre réseau, puis réessayez.','Unable to sign in. Check your details and connection, then try again.')
 const alert=msg=>{host.querySelector('[role=alert]').textContent=msg}
 function pick(focus=false){
  host.innerHTML='<div class="blTiles">'+['chatgpt',...allowed].map(card).join('')+'</div>'+
   '<p class="blHint">'+t('ChatGPT accepte Google, Apple, Microsoft ou l’e-mail selon votre compte. Gmail et Gemini utilisent votre compte Google.','With ChatGPT, use Google, Apple, Microsoft or email depending on your account. Gmail and Gemini use your Google account.')+'</p>'+
   (config&&!linked?'<p>'+t('Les sauvegardes ChatGPT sont séparées. Utilisez toujours le même compte pour retrouver votre copie.','ChatGPT backups are separate. Use the same account to retrieve your copy.')+'</p>':'')+
   '<p role="alert"></p>'
  const buttons=host.querySelectorAll('button[data-way]')
  for(const button of buttons)button.onclick=()=>{
   const way=button.dataset.way
   if(!host.isConnected||linked||getBackupToken()||!config?.methods.includes(way))return
   if(way==='google')leaveForGoogle()
   else promptFor(way)
  }
  if(focus)host.querySelector('[data-way="'+focus+'"]')?.focus()
  if(callbackFailed){callbackFailed=false;alert(warning)}
 }
 function leaveForGoogle(){
  host.innerHTML='<div class="blForm"><p>'+t('Google va ouvrir une nouvelle page. Enregistrez votre travail avant de quitter cet onglet. Les fichiers importés et les modifications non enregistrées seront perdus.','Google will open a new page. Save your work first. Imported files and unsaved changes in this tab will be lost.')+'</p><p role="alert"></p><button class="primary" type="button">'+action.google+'</button><button type="button" class="text">'+t('Retour','Back')+'</button></div>'
  const [send,back]=host.querySelectorAll('button')
  back.onclick=()=>pick('google')
  back.focus()
  send.onclick=async()=>{
   if(send.disabled||!host.isConnected)return
   send.disabled=back.disabled=true
   try{await google(config)}catch{send.disabled=back.disabled=false;alert(warning)}
  }
 }
 function promptFor(method,address=''){
  const phone=method==='phone',verify=!!address
  const destination=phone?t('Numéro avec indicatif du pays','Phone number with country code'):t('Adresse e-mail','Email address')
  const hint=verify?t('Saisissez le code envoyé à ','Enter the code sent to ')+esc(address)+'.':
   t('Supabase vérifie votre identité. Un compte de sauvegarde est créé lors de la première connexion.','Supabase verifies your identity. Your first sign-in creates a backup account.')
  const input=verify?'type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" maxlength="10"':
   phone?'type="tel" autocomplete="tel" maxlength="24" placeholder="+33 6 12 34 56 78"':'type="email" autocomplete="email" maxlength="254"'
  const submit=verify?t('Vérifier le code','Verify code'):t('Recevoir un code','Send code')
  host.innerHTML='<form class="blForm"><p>'+hint+'</p><label>'+(verify?t('Code à usage unique','One-time code'):destination)+
   '<input required '+input+'></label><p role="alert"></p><button class="primary" type="submit">'+submit+'</button>'+
   '<button class="text" type="button">'+(verify?t('Modifier ou redemander un code','Edit or request another code'):t('Retour','Back'))+'</button></form>'
  const form=host.querySelector('form'),field=form.querySelector('input'),[send,back]=form.querySelectorAll('button')
  field.focus()
  back.onclick=()=>verify?promptFor(method):pick(method)
  form.onsubmit=async event=>{
   event.preventDefault()
   if(send.disabled||!host.isConnected)return
   const value=phone&&!verify?field.value.replace(/[\s()-]/g,''):field.value.trim()
   if(phone&&!verify&&!/^\+[1-9]\d{6,14}$/.test(value)){alert(t('Ajoutez le signe + et votre indicatif, par exemple +33.','Start with + and your country code, for example +33.'));return}
   const run=++generation
   alert('')
   send.disabled=field.disabled=back.disabled=true
   send.textContent=t('Un instant…','One moment…')
   try{
    if(!verify){
     await post(config,'otp',{[method]:value,create_user:true,...(phone?{channel:'sms'}:{})})
     if(host.isConnected&&generation===run)promptFor(method,value)
     return
    }
    const result=await post(config,'verify',{[method]:address,type:phone?'sms':'email',token:value})
    const data=await result.json()
    if(!host.isConnected)return
    accept(config,data,run,method)
    field.value=''
    await refresh()
   }catch(e){
    send.disabled=field.disabled=back.disabled=false
    send.textContent=submit
    alert(failure(e,verify))
    field.focus()
   }
  }
 }
 pick()
}
