// Public links carry only a team document. Reports and snapshots live in a
// separate IndexedDB store, never serialized as part of the team state.
const fail=code=>{throw Object.assign(new Error(code),{code})}
const str=(s,max,required=false)=>{
 if(typeof s!=='string'||s.length>max||required&&!s.trim())fail('invalid')
 return s.trim()
}
const list=(items,max,fn)=>{
 if(!Array.isArray(items)||items.length>max)fail('large')
 return items.map(fn)
}
const stamp=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000?n:fail('invalid')
const key=s=>/^[a-zA-Z0-9_-]{8,80}$/.test(str(s,80,true))?s:fail('invalid')
export const states=['todo','doing','blocked','done']
export function validDay(s){
 return typeof s==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
}
export function localDay(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
export function cleanTeam(data){
 if(!data||data.format!==1)fail('invalid')
 const ids=new Set()
 const unique=id=>{key(id);if(ids.has(id))fail('invalid');ids.add(id);return id}
 const actions=list(data.actions,250,x=>({
  id:unique(x.id),task:str(x.task,2000,true),owner:str(x.owner,120),due:x.due===''||validDay(x.due)?x.due:fail('invalid'),
  status:states.includes(x.status)?x.status:fail('invalid')
 }))
 const notes=list(data.notes,250,x=>({id:unique(x.id),name:str(x.name,64,true),text:str(x.text,2400,true),at:stamp(x.at)}))
 return {format:1,name:str(data.name,100,true),goal:str(data.goal,1600),actions,notes,summary:str(data.summary||'',9000)}
}
export function metrics(data,today=localDay()){
 const total=data.actions.length,done=data.actions.filter(x=>x.status==='done').length
 const blocked=data.actions.filter(x=>x.status==='blocked').length
 const late=data.actions.filter(x=>x.status!=='done'&&x.due&&x.due<today).length
 return {total,done,blocked,late,pct:total?Math.round(done/total*100):0}
}
export const newData=(name,goal='')=>cleanTeam({format:1,name,goal,actions:[],notes:[],summary:''})
export function plan(actions){
 return actions.filter(a=>a.task?.trim()).map(a=>({
  id:crypto.randomUUID(),task:a.task.trim(),owner:a.owner||'',due:validDay(a.due)?a.due:'',
  status:({'Terminé':'done','Done':'done','Bloqué':'blocked','Blocked':'blocked','En cours':'doing','In progress':'doing'})[a.status]||'todo'
 }))
}
export function toActions(data,lang){
 const names=lang==='fr'?['À faire','En cours','Bloqué','Terminé']:['To do','In progress','Blocked','Done']
 return data.actions.map(a=>({task:a.task,owner:a.owner,due:a.due,status:names[states.indexOf(a.status)]}))
}
export function reportBrief(r){
 return [r.title,...r.kpis.map(k=>[k.label,k.value].join(' · ')),...r.sections.map(s=>s.body)].filter(Boolean).join('\n\n')
}
export const newRecord=(data,remote=null)=>({id:crypto.randomUUID(),version:0,updated:Date.now(),data:cleanTeam(data),remote,history:[],reports:[]})
export function appendReport(record,report,history=null){
 const local={...record}
 const item={id:crypto.randomUUID(),title:report.title,at:Date.now(),kind:history?'series':report.kind}
 if(history)local.history=history
 local.reports=[item,...record.reports]
 return {record:local,entry:{...item,parent:record.id,report}}
}
let db
async function open(){
 if(db)return db
 return new Promise((ok,no)=>{
  const req=indexedDB.open('trace-projects',1)
  req.onupgradeneeded=()=>{
   req.result.createObjectStore('projects',{keyPath:'id'})
   const reports=req.result.createObjectStore('reports',{keyPath:'id'})
   reports.createIndex('parent','parent')
  }
  req.onsuccess=()=>{db=req.result;db.onversionchange=()=>{db.close();db=null};ok(db)}
  req.onblocked=req.onerror=()=>no(Error('storage'))
 })
}
async function read(store,id){
 const db=await open()
 return new Promise((resolve,reject)=>{
  const table=db.transaction(store).objectStore(store)
  const req=id?table.get(id):table.getAll()
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(Error('storage'))
 })
}
export const listProjects=async()=> (await read('projects')).sort((a,b)=>b.updated-a.updated)
export const getProject=id=>read('projects',id)
export const getReport=async id=>(await read('reports',id))?.report
export async function persist(p,{entry,remove=false,forget=null}={}){
 const db=await open()
 return new Promise((ok,no)=>{
  const tx=db.transaction(['projects','reports'],'readwrite')
  const projects=tx.objectStore('projects'),reports=tx.objectStore('reports')
  let saved,conflict=false
  const get=projects.get(p.id)
  get.onsuccess=()=>{
   const stored=get.result
   if((stored?.version??0)!==p.version){conflict=true;tx.abort();return}
   if(remove){
    const req=reports.index('parent').getAllKeys(p.id)
    req.onsuccess=()=>{for(const id of req.result)reports.delete(id)}
    projects.delete(p.id)
   }else{
    saved={...p,version:p.version+1,updated:Date.now()}
    projects.put(saved)
    if(entry)reports.add(entry)
    if(forget&&stored?.reports.some(r=>r.id===forget))reports.delete(forget)
   }
  }
  tx.oncomplete=()=>ok(saved)
  tx.onabort=()=>{const code=conflict?'stale':'storage';no(Object.assign(Error(code),{code}))}
 })
}

// Read the report bodies and their project references in the same snapshot.
// Keep credential-bearing remote records out of the backup pipeline.
export async function readVaultProjects(){
 const db=await open()
 return new Promise((ok,no)=>{
  const tx=db.transaction(['projects','reports'],'readonly')
  const projects=tx.objectStore('projects').getAll(),reports=tx.objectStore('reports').getAll()
  tx.onabort=()=>no(Error('storage'))
  tx.oncomplete=()=>{
   try{
    const index=new Map(reports.result.map(r=>[r.id,r]))
    ok(projects.result.map(({id,data,updated,memo,review,history,reports})=>({
     data,updated,memo,review,history,
     reports:reports.map(({id:ref,at,title,kind})=>{
      const entry=index.get(ref)
      if(!entry||entry.parent!==id)throw Error('storage')
      return {at,title,kind,report:entry.report}
     })
    })))
   }catch(e){no(e)}
  }
 })
}
// Input must already have been validated by vault.mjs. Never use an imported
// primary key or update an existing project, even in concurrent restores.
export async function addVaultProjects(rows){
 if(!rows.length)return 0
 const db=await open()
 return new Promise((ok,no)=>{
  const tx=db.transaction(['projects','reports'],'readwrite')
  const projects=tx.objectStore('projects'),reports=tx.objectStore('reports')
  let added=0
  tx.onabort=()=>no(Error('storage'))
  tx.oncomplete=()=>ok(added)
  const read=projects.getAll()
  read.onsuccess=()=>{
   try{
    const seen=new Set(read.result.filter(x=>x.version===1).map(x=>x.restoredFrom))
    for(const {data,updated,memo,review,history,reports:entries,fingerprint} of rows){
     if(seen.has(fingerprint))continue
     const p={...newRecord(data),version:1,updated,history,restoredFrom:fingerprint}
     if(memo)p.memo=memo
     if(review)p.review=review
     for(const {at,title,kind,report} of entries){
      const ref={id:crypto.randomUUID(),at,title,kind}
      p.reports.push(ref)
      reports.add({...ref,parent:p.id,report})
     }
     projects.add(p)
     seen.add(fingerprint);added++
    }
   }catch{tx.abort()}
  }
 })
}
