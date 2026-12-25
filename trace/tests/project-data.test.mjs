import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cleanTeam,validDay,localDay,metrics,newData,plan,toActions,
  reportBrief,newRecord,appendReport,persist,getProject,getReport,listProjects
} from '../dist/project-data.mjs'

const task={id:'task_001',task:'Vérifier le relevé',owner:'Léa',due:'2026-03-15',status:'doing'}
const note={id:'note_001',name:'Équipe',text:'Fichier validé.',at:Date.UTC(2026,2,13)}
const data=()=>({...newData('Qualité','Contrôler les délais'),actions:[{...task}],notes:[{...note}]})
const cleanOrReject=(overrides,code='invalid')=>assert.throws(()=>cleanTeam({...data(),...overrides}),{code})

test('Team allowlist strips credentials, chats and local reports at every depth',()=>{
  const privateFields={file:'private-file.csv',rows:['private-row'],remote:{token:'private-token'},
    reports:['private-table'],history:['private-snapshot'],chat:'private-message',access:'private-access'}
  const raw={...data(),...privateFields,actions:[{...task,...privateFields}],notes:[{...note,...privateFields}]}
  const doc=cleanTeam(raw)
  assert.deepEqual(doc,data())
  assert.doesNotMatch(JSON.stringify(doc),/private-/)
  raw.notes[0].text='Changed outside'
  raw.actions[0].task='Private'
  assert.deepEqual(doc,data())
  assert.throws(()=>cleanTeam(newRecord(doc)),{code:'invalid'})
})

test('Project validation trims text, requires a name and handles empty optional fields',()=>{
  assert.deepEqual(newData('  Pilotage  '),{format:1,name:'Pilotage',goal:'',summary:'',actions:[],notes:[]})
  const cleaned=cleanTeam({...data(),summary:'  Note \n',actions:[{...task,due:'',owner:'  '}]})
  assert.equal(cleaned.summary,'Note')
  assert.equal(cleaned.actions[0].owner,'')
  for(const name of [null,{},' \n ','A'.repeat(101)])cleanOrReject({name})
  for(const format of [0,2,'1',false])cleanOrReject({format})
  cleanOrReject({goal:'g'.repeat(1601)})
  cleanOrReject({summary:'s'.repeat(9001)})
  for(const patch of [{task:''},{task:'t'.repeat(2001)},{owner:'o'.repeat(121)},{due:'2026-02-29'},{status:'Done'}]){
    cleanOrReject({actions:[{...task,...patch}]})
  }
  for(const patch of [{name:''},{name:'a'.repeat(65)},{text:' \t'},{text:'x'.repeat(2401)},{at:'0'},{at:0},{at:1.5}]){
    cleanOrReject({notes:[{...note,...patch}]})
  }
})

test('Project IDs cannot collide within or across actions and comments',()=>{
  cleanOrReject({notes:[note,{...note}]})
  cleanOrReject({actions:[task,{...task}]})
  cleanOrReject({notes:[{...note,id:task.id}]})
  for(const id of ['short','x'.repeat(81),'contains/spaces','not an ID']){
    cleanOrReject({actions:[{...task,id}]})
  }
})

test('The action and comment limits are independent and applied before persistence',()=>{
  const actions=Array.from({length:250},(_,i)=>({...task,id:'task_unique_'+i}))
  const notes=Array.from({length:250},(_,i)=>({...note,id:'note_unique_'+i}))
  const full=cleanTeam({...data(),actions,notes})
  assert.equal(full.actions.length,250)
  assert.equal(full.notes.length,250)
  cleanOrReject({actions:[...actions,task]},'large')
  cleanOrReject({notes:[...notes,note]},'large')
})

test('Calendar days keep local dates and reject nonexistent days or timestamps',()=>{
  assert.equal(validDay('2024-02-29'),true)
  for(const value of ['2025-02-29','2026-04-31','2026-1-01','2026-02-00','2026-13-01','2026-01-01T22:15Z','',null,42]){
    assert.equal(validDay(value),false)
  }
  assert.equal(localDay(new Date(2026,0,9,23,55)),'2026-01-09')
  assert.equal(localDay(new Date(2026,0,9,0,5)),'2026-01-09')
})

test('Overdue counts include blocked work, but exclude completed, undated and due-today tasks',()=>{
  assert.deepEqual(metrics(newData('Empty')),{total:0,done:0,blocked:0,late:0,pct:0})
  const actions=[
    ['done','2026-03-01'],['blocked','2026-03-13'],['doing','2026-03-14'],
    ['todo','2026-03-15'],['blocked',''],['doing','2026-05-01']
  ].map(([status,due])=>({status,due}))
  assert.deepEqual(metrics({actions},'2026-03-15'),{total:6,done:1,blocked:2,late:2,pct:17})
})

test('French and English plans round-trip statuses without carrying item IDs into report exports',()=>{
  for(const [lang,statuses] of [['fr',['À faire','En cours','Bloqué','Terminé']],['en',['To do','In progress','Blocked','Done']]]){
    const tasks=statuses.map(status=>({task:task.task,owner:task.owner,due:task.due,status}))
    const actions=plan([...tasks,{task:'   '}])
    assert.equal(new Set(actions.map(x=>x.id)).size,4)
    assert.deepEqual(actions.map(x=>x.status),['todo','doing','blocked','done'])
    assert.deepEqual(toActions(cleanTeam({...data(),actions}),lang),tasks)
  }
  const [unmapped]=plan([{task:'  Revoir  ',due:'invalid',status:'unmapped'}])
  assert.deepEqual({...unmapped,id:''},{id:'',task:'Revoir',owner:'',due:'',status:'todo'})
})

test('Reports and snapshot rows remain separate, only visible findings enter the suggested brief',()=>{
  const p=newRecord(data(),{access:{token:'private-token'}})
  const report={kind:'overview',title:'Équipe',kpis:[{label:'Rouverts',value:0}],sections:[{body:'Aucun dossier rouvert.'}],
    table:{rows:[['private-ticket']]},sources:['private-file.csv'],actions:[{task:'private-action'}]}
  const first=appendReport(p,report)
  const second=appendReport(first.record,report,[{rows:['private-snapshot']}])
  assert.equal(p.reports.length,0)
  assert.equal(first.record.history.length,0)
  assert.equal(first.entry.parent,p.id)
  assert.equal(second.entry.parent,p.id)
  assert.deepEqual(second.record.reports.map(r=>r.kind),['series','overview'])
  assert.deepEqual(second.record.reports.map(r=>r.id),[second.entry.id,first.entry.id])
  assert.equal(second.entry.report.table.rows[0][0],'private-ticket')
  assert.deepEqual(second.record.data,data())
  assert.doesNotMatch(JSON.stringify(second.record.reports),/private-/)
  assert.doesNotMatch(JSON.stringify(cleanTeam(second.record.data)),/private-/)
  assert.equal(reportBrief(report),'Équipe\n\nRouverts · 0\n\nAucun dossier rouvert.')
})

// Minimal asynchronous IndexedDB test double for the stores used by persist().
function projectStorage(){
  const tables=new Map()
  function request(fn,complete){
    const req={}
    queueMicrotask(()=>{req.result=structuredClone(fn());req.onsuccess?.();complete?.()})
    return req
  }
  const db={
    createObjectStore(name){tables.set(name,new Map());return {createIndex(){}}},
    transaction(){
      let pending=0,aborted=false
      const tx={
        abort(){aborted=true;tx.onabort?.()},
        objectStore(name){
          const rows=tables.get(name)
          function read(fn){
            pending++
            return request(fn,()=>{if(!--pending&&!aborted)tx.oncomplete?.()})
          }
          const put=row=>rows.set(row.id,structuredClone(row))
          return {
            get:id=>read(()=>rows.get(id)),getAll:()=>read(()=>[...rows.values()]),put,add:put,
            delete:id=>rows.delete(id),index:k=>({getAllKeys:parent=>read(()=>[...rows.values()].filter(x=>x[k]===parent).map(x=>x.id))})
          }
        }
      }
      return tx
    }
  }
  return {open(){
    const req={result:db}
    queueMicrotask(()=>{req.onupgradeneeded?.();req.onsuccess()})
    return req
  }}
}

test('A stale tab cannot overwrite or resurrect a project, deletion only removes its own reports',async()=>{
  const previous=globalThis.indexedDB
  globalThis.indexedDB=projectStorage()
  try{
    const pack=appendReport(newRecord(data()),{title:'One',kind:'audit'})
    const other=appendReport(newRecord(data()),{title:'Two',kind:'audit'})
    const a=await persist(pack.record,{entry:pack.entry})
    const b=await persist(other.record,{entry:other.entry})
    assert.equal((await listProjects()).length,2)
    assert.equal(a.version,1)
    assert.equal((await getReport(pack.entry.id)).title,'One')
    const newer=await persist({...a,data:{...a.data,name:'Latest'}},{forget:other.entry.id})
    await assert.rejects(persist(a),{code:'stale'})
    assert.equal((await getProject(a.id)).data.name,'Latest')
    await persist(newer,{remove:true})
    await assert.rejects(persist(newer),{code:'stale'})
    assert.equal(await getProject(a.id),undefined)
    assert.equal(await getReport(pack.entry.id),undefined)
    assert.equal((await getReport(other.entry.id)).title,'Two')
    assert.deepEqual(await listProjects(),[b])
  }finally{
    if(previous===undefined)delete globalThis.indexedDB
    else globalThis.indexedDB=previous
  }
})
