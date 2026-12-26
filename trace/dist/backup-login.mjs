// Supplemental backup identity only. Supabase owns sign-in, and the worker
// independently checks the access token on every backup operation.
const pendingKey='trace.backup.google.pkce'
const allowed=['google','email','phone']
const noStore={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'}
let access=null,callbackFailed=false,generation=0

async function options(){
 const res=await fetch('/api/backup-options',{...noStore,mode:'same-origin',credentials:'same-origin',signal:AbortSignal.timeout(6000)})
 if(!res.ok)return null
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
function accept(config,{access_token,expires_in,expires_at},run){
 if(run!==generation||typeof access_token!=='string'||access_token.length>8192||
   !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(access_token))throw Error('rejected')
 // Bound local use to one hour even if a provider is configured for longer.
 const until=Math.min(Date.now()+1000*Math.min(3600,Number(expires_in)),expires_at==null?Infinity:1000*Number(expires_at))
 if(!Number.isFinite(until)||until<=Date.now())throw Error('expired')
 access={config,token:access_token,until}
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
  accept(config,await res.json(),run)
  callbackFailed=false
 }catch{callbackFailed=true}
}

export async function mountBackupLogin(root,{t,esc,googleIcon},refresh){
 if(!root?.isConnected||getBackupToken())return
 const config=await options().catch(()=>null)
 if(!config||!root.isConnected||getBackupToken())return
 const host=document.createElement('div')
 host.className='backupLogin'
 root.append(host)
 const label={google:t('Continuer avec Google','Continue with Google'),email:t('Code par e-mail','Email code'),phone:t('Code par SMS','Text message code')}
 const warning=t('La connexion a échoué. Recommencez depuis cet onglet.','Sign-in failed. Try again from this tab.')
 const failure=(e,verify=false)=>e.message==='limited'?t('Trop de tentatives. Patientez avant de réessayer.','Too many attempts. Wait before trying again.'):
  e.message==='rejected'&&verify?t('Code refusé ou expiré. Vérifiez le dernier code reçu ou demandez-en un autre.','Code rejected or expired. Check your latest code or request a new one.'):
  t('Connexion impossible. Vérifiez vos informations et votre réseau, puis réessayez.','Unable to sign in. Check your details and connection, then try again.')
 const alert=msg=>{host.querySelector('[role=alert]').textContent=msg}
 function pick(focus=false){
  host.innerHTML='<div class="blRule">'+t('Autres accès aux sauvegardes','Other ways to access backups')+'</div>'+
   (config.methods.includes('google')?'<p>'+t('Google ouvre une nouvelle page. Enregistrez d’abord votre travail en cours.','Google opens a new page. Save any work in progress first.')+'</p>':'')+
   config.methods.map(m=>'<button class="light" type="button" data-way="'+m+'">'+
    (m==='google'&&googleIcon?'<img width="20" height="20" alt="" src="'+esc(googleIcon)+'">':'')+label[m]+'</button>').join('')+
   '<p>'+t('Les sauvegardes ChatGPT sont séparées. Revenez avec le même compte pour retrouver votre copie.','ChatGPT backups are separate. Return with the same account to retrieve your copy.')+'</p><p role="alert"></p>'
  const buttons=host.querySelectorAll('button')
  for(const button of buttons)button.onclick=async()=>{
   const way=button.dataset.way
   if(way!=='google'){promptFor(way);return}
   if(!window.confirm(t('Google va ouvrir une nouvelle page. Les fichiers et les modifications non enregistrées de cet onglet seront perdus. Continuer ?','Google will open a new page. Imported files and unsaved changes in this tab will be lost. Continue?')))return
   for(const b of buttons)b.disabled=true
   try{await google(config)}catch{for(const b of buttons)b.disabled=false;alert(warning)}
  }
  if(focus)buttons[0].focus()
  if(callbackFailed){callbackFailed=false;alert(warning)}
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
  back.onclick=()=>verify?promptFor(method):pick(true)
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
    accept(config,data,run)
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
