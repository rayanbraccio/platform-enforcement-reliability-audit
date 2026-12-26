import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{connect} from '../api/connect.mjs'

const origin='https://trace.nurturingravioli64.chatgpt.site'
const id='a'.repeat(32),sid='b'.repeat(32),token='synthetic-key-for-fixtures-12345'
const air={provider:'airtable',id:'app12345678901234',table:'tbl12345678901234',token}
const sheet={provider:'sheets',id:'2PACX-'+'q'.repeat(36),gid:'44'}
const notion=provider=>({provider,id,token})
const request=(data,from=origin,route='/read')=>new Request('https://gateway.invalid'+route,{
  method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(data)
})
function sender(pages){
  return async(url,init)=>{
    assert.equal(init.redirect,'manual')
    assert.ok(!url.includes(token))
    assert.ok(init.signal instanceof AbortSignal)
    const [target,value]=pages.shift()
    assert.equal(url,target)
    if(url.startsWith('https://api.'))assert.equal(init.headers.Authorization,'Bearer '+token)
    else assert.equal(init.headers,undefined)
    if(url.endsWith('/query')){
      assert.equal(init.method,'POST')
      assert.equal(JSON.parse(init.body).page_size,100)
    }
    return value instanceof Response?value:Response.json(value)
  }
}
test('Notion pages disclose partial content, database selection precedes data source query',async()=>{
  const base='https://api.notion.com/v1/'
  const db={data_sources:[{id:sid,name:'Ops'},{id,name:'Other'}]}
  const page={object:'page',id:'row',properties:{Title:{type:'title',title:[{plain_text:'Week 1'}]},State:{type:'status',status:{name:'Done'}},Path:{type:'formula',formula:{type:'number',number:0}},Tags:{type:'multi_select',multi_select:[{name:'a'},{name:'b'}]},'Notion ID':{type:'checkbox',checkbox:false}}}
  const fixtures=[
    [base+'pages/'+id+'/markdown',{markdown:'Hello',unknown_block_ids:['a']}],
    [base+'databases/'+id,db],[base+'databases/'+id,db],
    [base+'data_sources/'+sid+'/query',{results:[page,{object:'database'}]}],
    [base+'data_sources/'+id+'/query',{results:[page]}]
  ]
  const send=sender(fixtures)
  assert.deepEqual(await connect(notion('page'),send),{text:'Hello',partial:true})
  assert.deepEqual(await connect(notion('database'),send),{sources:db.data_sources})
  const data=await connect({...notion('database'),source:sid},send)
  assert.deepEqual(data.headers,['Notion ID*','Title','State','Path','Tags','Notion ID'])
  assert.deepEqual(data.rows,[['row','Week 1','Done','0','a, b','false']])
  assert.equal(data.incomplete,true)
  assert.equal((await connect(notion('source'),send)).incomplete,false)
  assert.equal(fixtures.length,0)
})
test('Airtable merges heterogeneous rows and encodes the pagination cursor without exposing attachments',async()=>{
  const url='https://api.airtable.com/v0/'+air.id+'/'+air.table+'?pageSize=100'
  const pages=[
    [url,{records:[{id:'one',fields:{A:1,File:[{filename:'check.xlsx',url:'https://example.invalid/signed'}]}}],offset:'next/test&x=3'}],
    [url+'&offset=next%2Ftest%26x%3D3',{records:[{id:'two',fields:{B:true}}]}]
  ]
  const data=await connect(air,sender(pages))
  assert.deepEqual(data.headers,['Airtable ID','A','File','B'])
  assert.deepEqual(data.rows,[['one','1','check.xlsx',''],['two','','','true']])
  assert.ok(!JSON.stringify(data).includes(token))
})
test('Published sheet follows one approved Google download redirect without credentials',async()=>{
  const target='https://docs.google.com/spreadsheets/d/e/'+sheet.id+'/pub?output=csv&single=true&gid=44'
  const location='https://doc-1.googleusercontent.com/export'
  const pages=[[target,Response.redirect(location)],[location,new Response('id,label\n1,test',{headers:{'content-type':'text/csv'}})]]
  assert.deepEqual(await connect({...sheet,token},sender(pages)),{csv:'id,label\n1,test'})
  for(const path of ['https://outside.invalid/sheet','http://doc-1.googleusercontent.com/a','https://user@doc-1.googleusercontent.com/a','https://doc-1.googleusercontent.com.other.invalid/a']){
    let calls=0
    await assert.rejects(connect(sheet,async()=>{calls++;return Response.redirect(path)}),{code:403})
    assert.equal(calls,1)
  }
})
test('Only provider IDs are accepted and authenticated calls never follow upstream redirects',async()=>{
  const send=()=>assert.fail('provider call should not occur')
  for(const data of [{...sheet,id:'https://example.invalid'},{...sheet,gid:'1&x=2'},{...air,table:'../outside'},{...notion('page'),id:'https://example.invalid/path'},{...air,provider:'other'}]){
    await assert.rejects(connect(data,send),{code:400})
  }
  let calls=0
  await assert.rejects(connect(air,async(_url,init)=>{
    calls++;assert.equal(init.redirect,'manual')
    return Response.redirect('https://example.invalid')
  }),{code:502})
  assert.equal(calls,1)
})
test('Gateway restricts origin, path and payload, hides tokens and upstream errors',async t=>{
  let calls=0
  t.mock.method(globalThis,'fetch',async()=>{
    calls++
    return new Response('provider detail '+token,{status:401})
  })
  for(const req of [request(air,'https://other.invalid'),request(air,origin,'/other')]){
    assert.equal((await worker.fetch(req,{})).status,403)
  }
  assert.equal((await worker.fetch(request({...air,extra:'x'.repeat(3500)}),{})).status,413)
  assert.equal((await worker.fetch(request(air),{BURST:{limit:async()=>({success:false})}})).status,429)
  assert.equal(calls,0)
  const res=await worker.fetch(request(air),{})
  assert.equal(calls,1)
  assert.equal(res.status,401)
  assert.deepEqual(await res.json(),{})
  assert.match(res.headers.get('cache-control'),/no-store/)
  assert.equal(res.headers.get('access-control-allow-origin'),origin)
})
