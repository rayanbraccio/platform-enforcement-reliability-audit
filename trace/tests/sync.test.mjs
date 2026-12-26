import test from 'node:test'
import assert from 'node:assert/strict'
import {weeklySnapshot} from '../dist/weekly.mjs'
import {getProject,getReport,localDay,newData,newRecord,persist} from '../dist/project-data.mjs'
import {checkedSnapshot,nextSync,scanBackground,syncManager,getSyncLink} from '../dist/sync.mjs'

const anchor='2026-03-28',day='2026-03-29'
const baseline=(date=anchor)=>weeklySnapshot({headers:['ID','État','Due'],rows:[
 ['001','Red','2026-05-01'],['002','Green','']
]}, {date,id:0,status:1,due:2,classes:new Map([['Red','open'],['Green','closed']])})
const project=()=>({...newRecord(newData('Inbox')),history:[baseline()]})
const spreadsheet=()=>({source:'https://private.example/not-for-storage',headers:['Due','État','Private data','ID'],rows:[
 ['','Green','secret','001'],['2026-05-09','Red','secret','002']
]})
test('Local cadence uses calendar boundaries and respects manual and invalid values',()=>{
 assert.equal(nextSync(anchor,'daily'),day)
 assert.equal(nextSync(anchor,'weekly'),'2026-04-04')
 assert.equal(nextSync('2024-02-28','daily'),'2024-02-29')
 assert.equal(nextSync('2026-12-29','weekly'),'2027-01-05')
 for(const [d,c] of [[day,'off'],[day,'unknown'],['2026-02-29','daily']])assert.equal(nextSync(d,c),null)
})
test('Exact column labels permit reorder. Only selected evidence is kept. Status meanings come from the project.',()=>{
 const p=project(),s=spreadsheet()
 s.rows.push(['2026-03-30','Red','secret','003'])
 const snap=checkedSnapshot(p,anchor,s,day)
 assert.deepEqual(snap,{source:'Source connectée',date:day,columns:['ID','État','Due'],labels:[['Green','closed'],['Red','open']],rows:[
   ['001',0,2,''],['002',1,3,'2026-05-09'],['003',1,4,'2026-03-30']
 ]})
 assert.doesNotMatch(JSON.stringify(snap),/secret|private|not-for-storage/)
 assert.deepEqual(p.history,[baseline()])
 const later=spreadsheet()
 later.rows.forEach(x=>{x[1]='Green'})
 p.history.push(checkedSnapshot(p,anchor,later,day))
 assert.equal(checkedSnapshot(p,anchor,spreadsheet(),'2026-03-30').labels[1][1],'open')
})
test('Unattended reads require complete trusted tables and an unambiguous original cohort',()=>{
 for(const [code,edit] of [
  ['columns',s=>s.headers[0]='Deadline'],['columns',s=>s.headers.push('ID (2)')],
  ['columns',s=>s.headers.push('État')],['size',s=>s.rows=[]],
  ['keys',s=>s.rows[1][3]='  '],['keys',s=>s.rows[1][3]=' 001 '],
  ['drop',s=>s.rows.pop()],['drop',s=>s.rows[1][3]='002A'],
  ['status',s=>s.rows[1][1]='Closed'],['status',s=>s.rows[0][1]=''],
  ['deadline',s=>s.rows[1][0]=''],['deadline',s=>s.rows[1][0]='2026-02-29'],
  ['partial',s=>s.incomplete=true],['partial',s=>s.partial=true]
 ]){
  const s=spreadsheet()
  edit(s)
  assert.throws(()=>checkedSnapshot(project(),anchor,s,day),new RegExp(code))
 }
 const p=project()
 for(const role of ['viewer','editor'])assert.throws(()=>checkedSnapshot({...p,remote:{access:{role}}},anchor,spreadsheet(),day),/baseline/)
 assert.throws(()=>checkedSnapshot(p,anchor,spreadsheet(),anchor),/date/)
 assert.throws(()=>checkedSnapshot(p,'2025-01-01',spreadsheet(),day),/baseline/)
 assert.throws(()=>checkedSnapshot({...p,history:Array(52).fill(baseline())},anchor,spreadsheet(),day),/full/)
 const changed=baseline(day);changed.labels[1][1]='open'
 p.history.push(changed)
 assert.throws(()=>checkedSnapshot(p,anchor,spreadsheet(),'2026-03-30'),/status/)
})

// A shared asynchronous IndexedDB test double. No browser APIs, credentials or network.
function storage(){
 const stores=new Map()
 const open=name=>{
  const first=!stores.has(name)
  if(first)stores.set(name,new Map())
  const db=stores.get(name),result={
   close(){},
   createObjectStore(k){db.set(k,new Map());return {createIndex(){}}},
   transaction(){
    let pending=0,stopped=false
    const tx={abort(){stopped=true;tx.onabort?.()},objectStore(k){
     const rows=db.get(k)
     function request(value){
      pending++
      const req={result:structuredClone(value)}
      queueMicrotask(()=>{req.onsuccess?.();if(!--pending&&!stopped)tx.oncomplete?.()})
      return req
     }
     return {get:id=>request(rows.get(id)),getAll:()=>request([...rows.values()]),delete:id=>rows.delete(id),
      index:field=>({get:key=>request([...rows.values()].find(x=>x[field]===key))}),
      put:r=>rows.set(r.id,structuredClone(r)),add:r=>{assert.equal(rows.has(r.id),false);rows.set(r.id,structuredClone(r))}}
    }}
    return tx
   }}
  const req={result}
  queueMicrotask(()=>{if(first)req.onupgradeneeded?.();req.onsuccess()})
  return req
 }
 return {open,stores}
}
const memory=storage()
globalThis.indexedDB=memory
const lang=()=>'fr'
async function seed(override={}){
 const p=await persist({...project(),history:[baseline('2000-01-01')]})
 await getSyncLink(p.id)
 const links=memory.stores.get('trace-sync').get('links')
 links.clear()
 const r={id:crypto.randomUUID(),project:p.id,rev:crypto.randomUUID(),cadence:'daily',anchor:p.history[0].date,checked:0,error:'',...override}
 links.set(r.id,r)
 return {p,r,links}
}
test('Worker scans obey explicit opt-in, revision, project role and manual cadence. Daily append is idempotent.',async()=>{
 let n=0
 const {p,r,links}=await seed()
 const ctx={readSource:async id=>{n++;assert.equal(id,r.id);return {sheet:spreadsheet()}},lang}
 const opt={...ctx,projectIds:[p.id]}
 await scanBackground(ctx)
 await scanBackground({...opt,revisions:{[p.id]:'old_revision'}})
 await scanBackground({...opt,projectIds:['some_other_project']})
 await syncManager({...ctx,busyProject:()=>p.id}).scan()
 assert.equal(n,0)
 const counts=await scanBackground({...opt,revisions:{[p.id]:r.rev}})
 assert.deepEqual(counts,{saved:1,failed:0,skipped:0})
 const updated=await getProject(p.id)
 assert.equal(updated.version,p.version+1)
 assert.equal(updated.history.at(-1).date,localDay())
 assert.equal(updated.history.length,2)
 const report=await getReport(updated.reports[0].id)
 assert.deepEqual([report.trend.at(-1).resolved,report.trend.at(-1).reopened],[1,1])
 assert.doesNotMatch(JSON.stringify([updated,report,...links.values()]),/secret|private\.example/)
 assert.equal((await scanBackground(opt)).skipped,1)
 assert.equal(n,1)
 const manual=await seed({cadence:'off'})
 assert.equal((await scanBackground({...opt,projectIds:[manual.p.id]})).skipped,1)
 assert.equal(n,1)
})
test('Failed validation pauses the link. No provider response or project detail is retained on error.',async()=>{
 for(const code of ['partial','drop','access']){
  const {p,r,links}=await seed()
  let reads=0
  const ctx={lang,readSource:async()=>{
   ++reads
   if(code==='access')throw Object.assign(Error('secret'),{code:'403'})
   const sheet=spreadsheet();sheet.rows.pop()
   return {sheet,partial:code==='partial'}
  }}
  assert.equal((await syncManager(ctx).scan()).failed,1)
  assert.equal(links.get(r.id).error,code)
  links.get(r.id).checked=0
  assert.equal((await syncManager(ctx).scan()).skipped,1)
  assert.doesNotMatch(JSON.stringify([...links.values()]),/secret|Inbox/)
  assert.equal(reads,1)
  assert.deepEqual(await getProject(p.id),p)
 }
})
test('Unlink or a concurrent project edit during a read cannot result in an unwanted append',async()=>{
 for(const unlink of [true,false]){
  const {p,r}=await seed()
  const manager=syncManager({lang,readSource:async()=>{
   if(unlink)await manager.unlink(r.id)
   else await persist({...p,data:{...p.data,name:'Renamed'}})
   return {sheet:spreadsheet()}
  }})
  await manager.scan()
  const now=await getProject(p.id)
  assert.equal(now.history.length,1)
  assert.equal(now.data.name,unlink?'Inbox':'Renamed')
  if(unlink)assert.equal(await getSyncLink(p.id),null)
 }
})

test('Mounting or choosing a cadence never reads a source before the separate consent checkbox',async()=>{
 const {p,r,links}=await seed()
 links.clear()
 const projects=memory.stores.get('trace-projects').get('projects')
 for(const id of projects.keys())if(id!==p.id)projects.delete(id)
 const feedback={},ui={isConnected:true,querySelector:()=>feedback}
 const dialog={open:true,close(){this.open=false}}
 const fields=new Map()
 const form={elements:{project:{value:'0'},frequency:{value:'off'},consent:{checked:false}},isConnected:true,closest:()=>dialog,
  querySelector:k=>{if(!fields.has(k))fields.set(k,{});return fields.get(k)}}
 globalThis.document={querySelector:()=>form,visibilityState:'visible'}
 try{
  let calls=0
  const ctx={t:x=>x,lang,esc:String,ic:()=>'',modal(){dialog.open=true},
   readSource:async()=>{calls++;return {sheet:spreadsheet()}}}
  const engine=syncManager(ctx)
  await engine.mount(ui,{id:r.id,title:'Demo',provider:'sheets'})
  assert.match(ui.innerHTML,/Lier à un projet/)
  const button={dataset:{sync:'setup'}}
  await ui.onclick({target:{closest:()=>button},preventDefault(){},stopPropagation(){}})
  const {frequency,consent}=form.elements
  frequency.value='daily';frequency.onchange()
  assert.equal(consent.required,true)
  const submit=()=>form.onsubmit({preventDefault(){}})
  await submit()
  assert.equal(await getSyncLink(p.id),null)
  assert.equal(calls,0)
  consent.checked=true
  await submit()
  assert.equal((await getSyncLink(p.id)).cadence,'daily')
  assert.equal(calls,1)
  assert.match(ui.innerHTML,/Détacher/)
  assert.equal((await getProject(p.id)).history.length,2)
  await engine.unlink(r.id)
  assert.equal(await getSyncLink(p.id),null)
  assert.equal((await getProject(p.id)).history.length,2)
 }finally{delete globalThis.document}
})
