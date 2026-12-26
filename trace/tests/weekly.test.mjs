import test from 'node:test'
import assert from 'node:assert/strict'
import {weeklySnapshot,weeklyReport} from '../dist/weekly.mjs'
import {parseFile} from '../dist/parse.mjs'

const stock=(rows,day=1,options={})=>weeklySnapshot(
  {source:'cases.csv',headers:['ID','Statut','Échéance','Secret'],rows},
  {date:'2026-03-'+String(day).padStart(2,'0'),id:0,status:1,...options})
const overview=(...periods)=>weeklyReport(periods.map((rows,i)=>stock(rows,i+1)),'en')
const pairs=report=>Object.fromEntries(report.table.rows.map(([id,label])=>[id,label]))

test('Snapshot persists a narrow, serialisable record with source row numbers and no extra columns',async()=>{
  const text='ID;Statut;Échéance;Confidentiel\n\n007;Ouvert;01/02/2026;private-note\n009;Ouvert;;internal-note'
  const [sheet]=await parseFile(new File([text],'raw.csv'))
  const first=weeklySnapshot(sheet,{date:'2026-03-01',id:0,status:1,due:2})
  assert.deepEqual(first.rows,[['007',0,3,'2026-02-01'],['009',0,4,'']])
  assert.deepEqual(first.labels,[['Ouvert','open']])
  assert.doesNotMatch(JSON.stringify(first),/private-note|internal-note|Confidentiel/)
  assert.deepEqual(JSON.parse(JSON.stringify(first)),first)
  const report=weeklyReport([first])
  assert.equal(report.trend[0].open,2)
  assert.equal(report.trend[0].overdue,1)
  assert.equal(report.trend[0].noDue,1)
  for(const field of ['added','reopened','resolved','missing'])assert.equal(report.trend[0][field],null)
})

test('Closing, reopening, new and missing are distinct with exact case-sensitive IDs',()=>{
  const report=overview(
    [['01','Ouvert'],['XX','Closed'],['xx','Closed'],['1','Open'],['34','Open']],
    [['01','Resolved'],['XX','Open'],['xx','Done'],['1','Open'],['35','Open'],['36','Done']]
  )
  assert.deepEqual(pairs(report),{'01':'Resolved',XX:'Reopened',xx:'Closed','1':'Still open','34':'Newly missing','35':'New open','36':'New closed'})
  const m=report.trend.at(-1)
  assert.deepEqual([m.open,m.added,m.reopened,m.resolved,m.missing],[3,1,1,1,1])
  assert.deepEqual(report.bars.map(b=>b.value),[3,3])
  assert.equal(report.table.rows.find(r=>r[0]==='34')[6],'6')
})

test('An absent ID returning later is neither new nor reopened, and a gap resets the open streak',()=>{
  const report=overview(
    [['A','Closed'],['B','Open'],['C','open']],
    [['B','Open']],
    [['A','Open'],['B','Open'],['C','open']]
  )
  const m=report.trend.at(-1)
  assert.deepEqual([m.persistent,m.added,m.reopened,m.returned],[1,0,0,2])
  assert.deepEqual(pairs(report),{A:'Returned',B:'Still open',C:'Returned'})
  assert.equal(report.table.rows.find(r=>r[0]==='B')[4],3)
  assert.equal(report.table.rows.find(r=>r[0]==='C')[4],1)
})

test('Repeated reopening needs two fully observed changes and clears on unknown status',()=>{
  const input=['Closed','Open','Closed','Open','Pending review','Closed','Open'].map(s=>[['A',s],['B','Closed']])
  const report=overview(...input)
  assert.equal(report.trend[3].repeat,1)
  assert.equal(report.trend[5].resolved,0)
  assert.equal(report.trend[5].unclassified,1)
  assert.equal(report.trend[6].repeat,0)
  assert.equal(report.table.rows.find(r=>r[0]==='A')[7],1)
})

test('Duplicate IDs, blank IDs and missing states do not inflate the backlog or the resolution count',()=>{
  const report=overview(
    [['A','open'],['B','open'],['C','open'],['D','closed'],['D','open']],
    [['A','closed'],['A','closed'],['B',''],['C','unknown'],['','closed'],['','open'],['D','closed']]
  )
  const m=report.trend[1]
  assert.deepEqual([m.open,m.resolved,m.uncertain,m.unclassified],[0,0,5,1])
  assert.equal(report.table.rows.filter(r=>!r[0]).length,2)
  const a=report.table.rows.find(r=>r[0]==='A')
  assert.equal(a[1],'Duplicate')
  assert.equal(a[5],'2, 3')
  assert.equal(report.table.rows.find(r=>r[0]==='D')[6],'5, 6')
})

test('Deadlines compare calendar dates to the chosen date, with invalid and missing dates separated',()=>{
  const now=stock([['A','open','2026-03-10T23:59:00-03:00'],['B','open','11/03/2026'],['C','open','12/03/2026'],['D','open','31/02/2026'],['E','closed','01/02/2026'],['F','open','']],11,{due:2})
  const report=weeklyReport([now])
  assert.equal(report.trend[0].overdue,1)
  assert.equal(report.trend[0].noDue,2)
  assert.equal(report.table.rows[0][0],'A')
  assert.equal(report.table.rows[0].at(-1),'Hors délai')
  assert.equal(overview([['A','open']]).trend[0].overdue,null)
})

test('User mappings override the status suggestion. No ID or raw status appears in the shared summary',()=>{
  const classes=new Map([['Closed','open'],['internal-only','closed'],['__proto__','closed']])
  const report=weeklyReport([stock([['private-id','Closed'],['private-tag','internal-only'],['private2','__proto__']],1,{classes})])
  assert.equal(report.trend[0].open,1)
  assert.equal(report.trend[0].closed,2)
  const {table,sources,...summary}=report
  assert.doesNotMatch(JSON.stringify(summary),/private|internal-only|__proto__/)
})

test('Malformed dates, duplicate dates, invalid mappings and entirely unclassified observations are rejected',()=>{
  const first=stock([['A','open']])
  assert.throws(()=>stock([['A','open']],1,{date:'2026-02-29'}),/date/)
  assert.throws(()=>stock([['A','open']],1,{id:1}),/columns/)
  assert.throws(()=>stock([['A','open']],1,{due:1}),/columns/)
  assert.throws(()=>weeklyReport([first,first]),/order/)
  assert.throws(()=>weeklyReport([stock([['A','open']],2),first]),/order/)
  assert.throws(()=>weeklyReport([stock([['','Open'],['B','Unknown']])]),/empty/)
  assert.throws(()=>weeklyReport(Array(53).fill(first)),/full/)
  assert.throws(()=>stock(Array.from({length:101},(_,i)=>['A','label'+i])),/status/)
})

test('Reports chart the most recent eight snapshots, retaining the whole trend and the sources',()=>{
  const report=overview(...Array.from({length:12},(_,i)=>Array.from({length:i+1},(_,j)=>[String(j),'open'])))
  assert.deepEqual(report.bars.map(b=>b.value),[5,6,7,8,9,10,11,12])
  assert.equal(report.trend.length,12)
  assert.equal(report.sources.length,12)
  assert.equal(report.trend.at(-1).persistent,10)
  assert.equal(report.kpis.length,4)
  assert.ok(report.actions.every(a=>a.owner===''&&a.status==='To do'&&a.due===''))
})
