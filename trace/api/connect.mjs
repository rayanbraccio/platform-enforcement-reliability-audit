// Read-only provider gateway. Fixed hosts and paths. No storage, redirects for tokens,
// request logging, upstream error bodies, or integration with inference services.
const site='https://trace.nurturingravioli64.chatgpt.site'
const fail=code=>{throw Object.assign(Error('import'),{code})}
const check=(value,pattern)=>typeof value==='string'&&pattern.test(value)?value:fail(400)
const trim=value=>String(value??'').slice(0,32000)
export function notionValue(p){
 if(!p||typeof p!=='object')return ''
 const v=p[p.type]
 if(v==null)return ''
 switch(p.type){
 case 'title':case 'rich_text':return v.map(x=>x.plain_text).join('')
 case 'status':case 'select':return v.name
 case 'people':case 'multi_select':return v.map(x=>x.name).filter(Boolean).join(', ')
 case 'relation':return v.map(x=>x.id).join(', ')
 case 'date':return v.start
 case 'unique_id':return [v.prefix,v.number].filter(x=>x!=null).join('-')
 case 'formula':case 'rollup':return notionValue(v)
 case 'array':return v.map(notionValue).join(', ')
 case 'files':return v.map(x=>x.name).join(', ')
 case 'created_by':case 'last_edited_by':return v.name||''
 default:return typeof v==='object'?'':String(v)
 }
}
function airValue(v){
 if(Array.isArray(v))return v.map(airValue).join(', ')
 if(v&&typeof v==='object')return trim(v.name??v.filename??v.id)
 return trim(v)
}
async function bounded(response,max){
 if(!response.ok)fail([401,403,404,429].includes(response.status)?response.status:502)
 if(Number(response.headers.get('content-length'))>max)fail(413)
 const stream=response.body.getReader(),decode=new TextDecoder()
 let out='',length=0
 while(true){
  const {done,value}=await stream.read()
  if(done)return out+decode.decode()
  if((length+=value.length)>max){await stream.cancel();fail(413)}
  out+=decode.decode(value,{stream:true})
 }
}
export async function connect(data,send=fetch,oauthToken=null){
 const {provider,token,id,table,source,gid}=data
 const get=(url,options={})=>send(url,{...options,redirect:'manual',signal:AbortSignal.timeout(14000)})
 if(provider==='sheets'){
  check(id,/^2PACX-[\w-]{25,256}$/)
  if(gid)check(gid,/^\d{1,15}$/)
  let r=await get('https://docs.google.com/spreadsheets/d/e/'+id+'/pub?output=csv'+(gid?'&single=true&gid='+gid:''))
  if([302,303,307,308].includes(r.status)){
   const loc=new URL(r.headers.get('location'))
   if(loc.protocol!=='https:'||loc.username||loc.password||loc.port||!/^[-a-z0-9]+\.googleusercontent\.com$/.test(loc.hostname))fail(403)
   r=await get(loc.href)
  }
  if(!/text\/csv|application\/(octet-stream|csv)/i.test(r.headers.get('content-type')||''))fail(404)
  return {csv:await bounded(r,5e6)}
 }
 const air=provider==='airtable'
 if(!air&&!['page','database','source'].includes(provider))fail(400)
 const uuid=/^[a-fA-F0-9]{32}$/
 check(id,air?/^app[A-Za-z0-9]{10,30}$/:uuid)
 if(air)check(table,/^tbl[A-Za-z0-9]{10,30}$/)
 if(oauthToken===null)check(token,/^[a-zA-Z0-9_.~-]{20,500}$/)
 else check(oauthToken,/^[\x21-\x7e]{1,8192}$/)
 const headers={Authorization:'Bearer '+(oauthToken??token),...(!air?{'Notion-Version':'2026-03-11','Content-Type':'application/json'}:{})}
 const json=async(url,payload)=>JSON.parse(await bounded(await get(url,{headers,...(payload?{method:'POST',body:JSON.stringify(payload)}:{})}),6e6))
 const api='https://api.notion.com/v1/'
 if(provider==='page'){
  const page=await json(api+'pages/'+id+'/markdown')
  if(!page.markdown)fail(422)
  return {text:page.markdown.slice(0,24000),partial:!!(page.truncated||page.unknown_block_ids?.length||page.markdown.length>24000||page.markdown.includes('<unknown'))}
 }
 let dataset=id
 if(provider==='database'){
  const base=await json(api+'databases/'+id)
  const sources=base.data_sources||[]
  if(!sources.length)fail(422)
  if(sources.length>1&&!source)return {sources:sources.map(x=>({id:x.id.replaceAll('-',''),name:trim(x.name)}))}
  const src=source?sources.find(x=>x.id.replaceAll('-','')===source):sources[0]
  if(!src)fail(400)
  dataset=check(src.id.replaceAll('-',''),uuid)
 }
 const rows=[],columns=new Set()
 let cursor='',bytes=0,incomplete=false
 for(let i=0;i<10;i++){
  if(i)await new Promise(r=>setTimeout(r,air?240:380))
  const batch=air?await json('https://api.airtable.com/v0/'+id+'/'+table+'?pageSize=100'+(cursor?'&offset='+encodeURIComponent(cursor):'')):
   await json(api+'data_sources/'+dataset+'/query',{page_size:100,...(cursor?{start_cursor:cursor}:{})})
  for(const item of air?batch.records:batch.results){
   if(!air&&item.object!=='page'){incomplete=true;continue}
   const r=Object.create(null)
   for(const [key,p] of Object.entries(air?item.fields:item.properties)){
    const value=air?airValue(p):notionValue(p)
    if(!air&&(p.has_more||p.type==='relation'&&p.relation?.length>=25||p.type==='people'&&p.people?.length>=25))incomplete=true
    columns.add(key)
    if(columns.size>127||String(value).length>32000||(bytes+=String(value).length+key.length)>3500000)fail(413)
    r[key]=trim(value)
   }
   rows.push([item.id,r])
  }
  cursor=air?batch.offset:batch.has_more?batch.next_cursor:null
  if(!cursor)break
 }
 if(cursor)fail(413)
 if(!rows.length)fail(422)
 let key=air?'Airtable ID':'Notion ID'
 while(columns.has(key))key+='*'
 return {headers:[key,...columns],rows:rows.map(([id,r])=>[id,...Array.from(columns,c=>r[c]??'')]),incomplete}
}
export default {async fetch(request,env){
 const headers={'access-control-allow-origin':site,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'Content-Type','cache-control':'private, no-store','x-content-type-options':'nosniff'}
 const respond=(status,payload={})=>Response.json(payload,{status,headers})
 if(request.headers.get('origin')!==site||new URL(request.url).pathname!=='/read')return respond(403)
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return respond(405)
 if(Number(request.headers.get('content-length'))>3000)return respond(413)
 try{
  if(env.BURST&&!(await env.BURST.limit({key:request.headers.get('cf-connecting-ip')||'anon'})).success)return respond(429)
  const body=await bounded(new Response(request.body),3000)
  return respond(200,await connect(JSON.parse(body)))
 }catch(e){return respond([400,401,403,404,413,422,429].includes(e.code)?e.code:502)}
}}
