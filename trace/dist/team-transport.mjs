// Capability links use the fragment so the page request never contains credentials.
// The decryption key stays in the client. The Worker receives only a bearer token,
// encrypted data, and hashes of other bearer tokens at creation. Individual
// grants add a random identifier and role. No inviting user's address is needed.
const HOME = 'https://trace.nurturingravioli64.chatgpt.site/'
const API = 'https://trace-team.rayanbraccio.workers.dev/v1/rooms/'
const LIMIT = 256 * 1024
const ID = /^[A-Za-z0-9_-]{21}[AQgw]$/
const SECRET = /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/
const enc = new TextEncoder()
const fail = code => { throw Object.assign(new Error(code),{code}) }
const secret = s => typeof s === 'string' && SECRET.test(s)
const revisionOK = n => Number.isSafeInteger(n) && n > 0
const guest = role => role === 'viewer' || role === 'editor'
function validate(access) {
  if (!access || (!guest(access.role) && access.role !== 'owner') ||
      typeof access.id !== 'string' || !ID.test(access.id) ||
      !secret(access.key) || !secret(access.token)) fail('invalid')
}

function encode(bytes) {
  let raw = ''
  for (let i=0;i<bytes.length;i+=8192) raw += String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(raw).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
}
function decode(s) {
  return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0))
}
const random = size => encode(crypto.getRandomValues(new Uint8Array(size)))
const hash = async token => encode(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(token))))
const importKey = access => crypto.subtle.importKey('raw',decode(access.key),'AES-GCM',false,['encrypt','decrypt'])
const params = (access,revision,iv) => ({
  name:'AES-GCM',iv,tagLength:128,additionalData:enc.encode(`trace.team.v1:${access.id}:${revision}`)
})
async function seal(access,data,revision) {
  let json
  try { json = JSON.stringify(data) } catch { fail('invalid') }
  if (typeof json !== 'string') fail('invalid')
  if (json.length > LIMIT) fail('large')
  const bytes = enc.encode(json)
  if (bytes.length > LIMIT) fail('large')
  try {
    const key = await importKey(access)
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt(params(access,revision,iv),key,bytes)
    const box = new Uint8Array(12 + encrypted.byteLength)
    box.set(iv)
    box.set(new Uint8Array(encrypted),12)
    return encode(box)
  } catch { fail('invalid') }
}
async function open(access,box,revision) {
  if (typeof box !== 'string' || box.length > Math.ceil((LIMIT+28)*4/3) ||
      box.length < 39 || !/^[\w-]+$/.test(box)) fail('invalid')
  try {
    const raw = decode(box), key = await importKey(access)
    const bytes = await crypto.subtle.decrypt(params(access,revision,raw.subarray(0,12)),key,raw.subarray(12))
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  } catch { fail('invalid') }
}

async function request(access,method,body,revision,subpath='') {
  validate(access)
  const headers = {Authorization:'Bearer '+access.token}
  if (body) headers['Content-Type']='application/json'
  const controller = new AbortController()
  const timer = setTimeout(()=>controller.abort(),18000)
  try {
    const endpoint = API + access.id + subpath + (revision ? '?revision='+revision : '')
    const response = await fetch(endpoint,{
      method,headers,body:body ? JSON.stringify(body) : undefined,signal:controller.signal,
      cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
    })
    if (!response.ok) {
      const codes = {400:'invalid',401:'denied',403:'denied',404:'missing',409:'conflict',
        410:'missing',413:'large',422:'invalid',429:'limit'}
      fail(codes[response.status] || 'offline')
    }
    if (response.status === 204) {
      if (method === 'DELETE' || (method === 'GET' && revision)) return null
      fail('invalid')
    }
    const result = await response.json()
    if (subpath) return result
    if (!revisionOK(result?.revision) || !Number.isSafeInteger(result.expires) ||
        (method === 'POST' && result.revision !== 1) ||
        (method === 'PUT' && result.revision !== body.revision + 1)) fail('invalid')
    return result
  } catch (e) {
    if (typeof e?.code === 'string' && ['conflict','denied','missing','limit','offline','invalid','large'].includes(e.code)) throw e
    if (e instanceof SyntaxError) fail('invalid')
    fail('offline')
  } finally { clearTimeout(timer) }
}

export async function createRoom(data) {
  if (!globalThis.crypto?.subtle) fail('invalid')
  const access = {role:'owner',id:random(16),key:random(32),token:random(32),editor:random(32),viewer:random(32)}
  const body = {box:await seal(access,data,1),editor:await hash(access.editor),viewer:await hash(access.viewer)}
  const {revision,expires} = await request(access,'POST',body)
  return {access,revision,expires}
}

export function inviteURL(access,role,lang) {
  validate(access)
  if (access.role !== 'owner' || !guest(role) || !secret(access[role]) ||
      access[role] === access.token || access[role] === access.key) fail('denied')
  return HOME + '?lang=' + (lang === 'fr' ? 'fr' : 'en') +
    '#team=v1.' + [role,access.id,access.key,access[role]].join('.')
}

export function parseInvite(fragment) {
  if (typeof fragment !== 'string' || !fragment.startsWith('#team=v1.') || fragment.length > 150) return null
  const parts = fragment.slice('#team=v1.'.length).split('.')
  const [role,id,key,token] = parts
  if (parts.length !== 4 || !guest(role) || !ID.test(id) || !secret(key) || !secret(token) || key === token) return null
  return {role,id,key,token}
}

export async function readRoom(access,revision=0) {
  if (!revisionOK(revision) && revision !== 0) fail('invalid')
  const response = await request(access,'GET',null,revision)
  if (!response) return null
  const data = await open(access,response.box,response.revision)
  return {data,revision:response.revision,expires:response.expires}
}

export async function writeRoom(access,data,revision) {
  validate(access)
  if (access.role === 'viewer') fail('denied')
  if (!revisionOK(revision)) fail('invalid')
  const body = {revision,box:await seal(access,data,revision+1)}
  const result = await request(access,'PUT',body)
  return {revision:result.revision,expires:result.expires}
}

export async function deleteRoom(access) {
  validate(access)
  if (access.role !== 'owner') fail('denied')
  await request(access,'DELETE')
}

function owner(access) {
  validate(access)
  if (access.role !== 'owner') fail('denied')
}
function grant(record) {
  if (typeof record?.id !== 'string' || !ID.test(record.id) || !guest(record.role) ||
      !Number.isSafeInteger(record.created) || record.created < 1 ||
      record.created > 8640000000000000) fail('invalid')
  return {id:record.id,role:record.role,created:record.created}
}

// Each guest token is independent of every permanent role credential.
// The server registers its digest, never the invitation or key itself.
export async function createGuest(access,role,lang) {
  owner(access)
  if (!guest(role)) fail('denied')
  const token=random(32), id=random(16)
  const url=inviteURL({...access,[role]:token},role,lang)
  const saved=grant(await request(access,'POST',{id,role,digest:await hash(token)},0,'/guests'))
  if (saved.id!==id || saved.role!==role) fail('invalid')
  return {...saved,url}
}
export async function listGuests(access) {
  owner(access)
  const result=await request(access,'GET',null,0,'/guests')
  if (!Array.isArray(result?.guests) || result.guests.length>40) fail('invalid')
  return result.guests.map(grant)
}
export async function revokeGuest(access,id) {
  owner(access)
  if (typeof id!=='string' || !ID.test(id)) fail('invalid')
  await request(access,'DELETE',null,0,'/guests/'+id)
}
