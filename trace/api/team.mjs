// Separate Cloudflare Worker. One SQLite-backed Durable Object per collaboration.
// Store an encrypted snapshot, authentication digests and anonymous access
// metadata. Individual invite names and raw link secrets never enter storage.
const ORIGIN = 'https://trace.nurturingravioli64.chatgpt.site'
const TTL = 30 * 24 * 60 * 60 * 1000
const MAX_BOX = Math.ceil((256 * 1024 + 12 + 16) * 4 / 3)
const MAX_BODY = MAX_BOX + 512
const PATH = /^\/v1\/rooms\/([A-Za-z0-9_-]{21}[AQgw])(?:\/(guests)(?:\/([A-Za-z0-9_-]{21}[AQgw]))?)?$/
const GUEST_ID = /^[A-Za-z0-9_-]{21}[AQgw]$/
const MAX_GUESTS = 40
const HASH = /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/
const METHODS = ['GET','PUT','DELETE','POST','OPTIONS']
const headers = {
  'access-control-allow-origin': ORIGIN,
  'access-control-allow-methods': METHODS.join(', '),
  'access-control-allow-headers': 'Content-Type, Authorization',
  'access-control-max-age': '600',
  'cache-control': 'private, no-store',
  'x-content-type-options': 'nosniff',
  'vary': 'Origin'
}
const reply = (status, data) => status === 204
  ? new Response(null, {status, headers})
  : Response.json(data, {status, headers})
const error = (status, code) => reply(status, {error:code})
const bad = () => error(400,'invalid')
const denied = () => error(403,'denied')
const missing = () => error(404,'missing')
const large = () => error(413,'large')
const conflict = () => error(409,'conflict')
const bearer = req => /^Bearer ([\w-]{43})$/.exec(req.headers.get('authorization') || '')?.[1]
const validHash = value => typeof value === 'string' && HASH.test(value)
async function hash(token) {
  const value = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
  return btoa(String.fromCharCode(...new Uint8Array(value)))
    .replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
}

async function parseBody(req,individual=false) {
  const max = individual ? 512 : MAX_BODY
  if (!req.body || req.headers.has('content-encoding') ||
      !/^application\/json(?:$|;)/i.test(req.headers.get('content-type') || '')) return bad()
  if (+req.headers.get('content-length') > max) return large()
  // Enforce the limit even on chunked requests that have no declared length.
  const reader = req.body.getReader()
  const decoder = new TextDecoder()
  let text = '', size = 0
  while (true) {
    const {value,done} = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      reader.cancel().catch(()=>{})
      return large()
    }
    text += decoder.decode(value,{stream:true})
  }
  let body
  try { body = JSON.parse(text + decoder.decode()) } catch { return bad() }
  if (individual) {
    if (!validHash(body?.digest) || typeof body.id !== 'string' || !GUEST_ID.test(body.id) ||
        !['editor','viewer'].includes(body.role) || Object.keys(body).length !== 3) return bad()
    return body
  }
  if (typeof body?.box !== 'string' || body.box.length < 39 || body.box.length % 4 === 1 ||
      !/^[\w-]+$/.test(body.box)) return bad()
  if (body.box.length > MAX_BOX) return large()
  if (req.method === 'POST') {
    if (!validHash(body.viewer) || !validHash(body.editor) || body.viewer === body.editor) return bad()
  } else if (!Number.isSafeInteger(body.revision) || body.revision < 1) return bad()
  return body
}

async function handle(req, env) {
  const url = new URL(req.url)
  if (url.pathname === '/health' && req.method === 'GET') return reply(200,{ok:true})
  if (req.headers.get('Origin') !== ORIGIN) return denied()
  const match = PATH.exec(url.pathname)
  if (!match) return missing()
  if (!METHODS.includes(req.method)) return error(405,'invalid')
  if (match[2]) {
    if (url.search) return bad()
    const allowed = match[3] ? ['DELETE','OPTIONS'] : ['GET','POST','OPTIONS']
    if (!allowed.includes(req.method)) return error(405,'invalid')
  }
  // Browsers preflight each authenticated revision URL before the conditional GET.
  if (url.search && (!['GET','OPTIONS'].includes(req.method) || !/^\?revision=\d{1,15}$/.test(url.search))) return bad()
  if (req.method === 'OPTIONS') return reply(204)
  if (!validHash(bearer(req))) return denied()
  if (env.BURST) {
    const key = req.headers.get('CF-Connecting-IP') || 'shared'
    if (!(await env.BURST.limit({key})).success) return error(429,'limit')
  }
  if (Number(req.headers.get('content-length')) > MAX_BODY) return large()
  const id = env.ROOMS.idFromName('team-v1:' + match[1])
  return env.ROOMS.get(id).fetch(req)
}

export class TeamRoom {
  constructor(ctx) { this.storage = ctx.storage }

  async remove() {
    this.storage.kv.delete('meta')
    this.storage.kv.delete('box')
    await this.storage.deleteAlarm()
  }

  async alarm() {
    const meta = this.storage.kv.get('meta')
    // An old alarm can fire just after an edit extends the room lifetime.
    if (meta && meta.expires > Date.now()) await this.storage.setAlarm(meta.expires)
    else await this.remove()
  }

  async fetch(req) {
    const url = new URL(req.url)
    const route = PATH.exec(url.pathname)
    if (!route) return missing()
    const individual = !!route[2]
    const token = bearer(req)
    if (!validHash(token)) return denied()
    const auth = await hash(token)
    const method = req.method
    let body
    if (method === 'POST' || method === 'PUT') {
      body = await parseBody(req,individual)
      if (body instanceof Response) return body
    }
    // No yield between revision check and mutation. SQLite's synchronous KV writes
    // and the following alarm operation share the Durable Object's input gate.
    const kv = this.storage.kv
    const meta = kv.get('meta')
    if (meta && meta.expires <= Date.now()) {
      await this.remove()
      return missing()
    }
    // Never let a management request fall through to room creation or deletion.
    // These changes do not renew sharing or advance the encrypted revision.
    if (individual) {
      if (!meta) return missing()
      if (auth !== meta.owner) return denied()
      const entries = meta.guests || []
      const id = route[3]
      if (method === 'GET' && !id) {
        return reply(200,{guests:entries.map(({id,role,created})=>({id,role,created}))})
      }
      if (method === 'DELETE' && id) {
        const guests = entries.filter(item=>item.id !== id)
        if (guests.length === entries.length) return missing()
        kv.put('meta',{...meta,guests})
        return reply(204)
      }
      if (method !== 'POST' || id) return bad()
      if (entries.length >= MAX_GUESTS) return large()
      const {id:guestId,role,digest} = body
      if ([meta.owner,meta.viewer,meta.editor].includes(digest) ||
          entries.some(item=>item.id === guestId || item.digest === digest)) return conflict()
      const record = {id:guestId,role,created:Date.now()}
      kv.put('meta',{...meta,guests:[...entries,{...record,digest}]})
      return reply(201,record)
    }
    if (method === 'POST') {
      if (meta) return conflict()
      if (auth === body.viewer || auth === body.editor) return bad()
      return this.save({owner:auth,viewer:body.viewer,editor:body.editor,revision:0},body.box)
    }
    if (!meta) return missing()
    // Roles are derived from digests of the independent bearer credentials.
    // The browser's role field is a UI hint and is never trusted here.
    const mayDelete = auth === meta.owner
    const guest = meta.guests?.find(entry=>entry.digest === auth)
    const mayWrite = mayDelete || auth === meta.editor || guest?.role === 'editor'
    if (!mayWrite && auth !== meta.viewer && guest?.role !== 'viewer') return denied()
    if (method === 'GET') {
      const known = Number(new URL(req.url).searchParams.get('revision'))
      if (known === meta.revision) return reply(204)
      return reply(200,{box:kv.get('box'),revision:meta.revision,expires:meta.expires})
    }
    if (method === 'DELETE') {
      if (!mayDelete) return denied()
      await this.remove()
      return reply(204)
    }
    if (method !== 'PUT' || !mayWrite) return denied()
    if (body.revision !== meta.revision) return conflict()
    return this.save(meta,body.box)
  }

  async save(meta,box) {
    const revision = meta.revision + 1
    const expires = Date.now() + TTL
    this.storage.kv.put('meta',{...meta,revision,expires})
    this.storage.kv.put('box',box)
    await this.storage.setAlarm(expires)
    return reply(revision === 1 ? 201 : 200,{revision,expires})
  }
}

export default {
  async fetch(req,env) {
    try { return await handle(req,env) }
    catch { return error(503,'offline') }
  }
}
