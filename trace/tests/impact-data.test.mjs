import {test} from 'node:test'
import assert from 'node:assert/strict'
import {impact} from '../dist/impact.mjs'
import {countsFromSheets,exampleRows,readCounts,readPaste,nextRows,priorityText,impactReport,analysisRequest} from '../dist/impact-data.mjs'

const file=(text,name='snapshot.csv')=>new File([text],name)
const fr=(a,b)=>a,en=(a,b)=>b
const header='Groupe;Cas avant;Total avant;Cas après;Total après'
const rows='Dossiers simples;38;40;135;150\nDossiers complexes;42;60;30;50'
const sample=exampleRows(fr)
const state={title:'  Revue qualité  ',plan:'  Vérifier la formation  ',higher:true,sample:true,ai:'Vérifiez les critères.'}

test('CSV and spreadsheet paste retain the same five fields, weights and sample reversal',async()=>{
 const csv='\ufeff'+header+'\r\n'+rows.replaceAll('\n','\r\n')+'\r\n'
 for(const result of [
  await readCounts(file(csv),'fr'),
  await readCounts(file(csv.replaceAll(';','\t'),'data.tsv'),'fr'),
  await readPaste(rows,'fr'),await readPaste(csv,'fr'),
  await readPaste(rows.replaceAll(';',','),'en'),
  await readPaste('Team\tBefore\tTotal before\tAfter\tTotal after\n'+rows.replaceAll(';','\t'),'en')
 ]){
  assert.deepEqual(result,sample)
  const r=impact(result)
  assert.ok(r.simpson)
  assert.equal(r.performance,-8)
 }
 const quoted=await readCounts(file('Group,Before,N1,After,N2\n"Operations, East",3,5,4,8'),'en')
 assert.equal(quoted[0].name,'Operations, East')
})

test('Empty counts, duplicate names, totals below counts and oversized files do not produce partial results',async()=>{
 for(const data of ['A;1;2;;6','A;1;2;3;2','A;0;2;5%;10','A;0;2;3','A;2;4;3;4\na;1;3;1;2','A;2;4;1;2;9']){
  await assert.rejects(readPaste(data,'fr'))
 }
 await assert.rejects(readCounts(file(header+'\nA;1;2;3;4\nB;2;4;2;'),'fr'))
 const hundred=Array.from({length:100},(_,i)=>'G'+i+';1;2;3;4').join('\n')
 assert.equal((await readPaste(hundred,'fr')).length,100)
 await assert.rejects(readPaste(hundred+'\nOne more;1;2;3;4','en'),/100/)
})

test('The next period keeps prior denominators by group, including reordered three-column input',async()=>{
 const base=nextRows(impact(sample).rows)
 assert.deepEqual(base,[
  {name:'Dossiers simples',before:135,totalBefore:150,after:'',totalAfter:''},
  {name:'Dossiers complexes',before:30,totalBefore:50,after:'',totalAfter:''}
 ])
 const untouched=structuredClone(base)
 const newRows='DOSSIERS   COMPLEXES,37,44\nDossiers simples,133,147'
 const fromFile=await readCounts(file('Team,Count,Total\n'+newRows),'en',base)
 const fromPaste=await readPaste(newRows,'fr',base)
 const expected=[
  {name:'Dossiers complexes',before:30,totalBefore:50,after:37,totalAfter:44},
  {name:'Dossiers simples',before:135,totalBefore:150,after:133,totalAfter:147}
 ]
 for(const result of [fromFile,fromPaste]){
  assert.deepEqual(result.slice().sort((x,y)=>x.name.localeCompare(y.name)),expected)
  const r=impact(result)
  assert.deepEqual([r.before,r.totalBefore,r.after,r.totalAfter],[165,200,170,191])
 }
 assert.deepEqual(base,untouched)
 assert.deepEqual(sample,exampleRows(fr))
})

test('Follow-up requires matching groups and explicit zero exposure when a group disappears',async()=>{
 const base=nextRows(sample)
 await assert.rejects(readPaste('Dossiers simples;133;147','fr',base),/manque/i)
 await assert.rejects(readPaste('Dossiers simples;133;147\nUnknown;10;20','en',base),/baseline/i)
 await assert.rejects(readPaste('Dossiers simples;133;147\nDossiers simples;10;20','en',base),/unique/i)
 await assert.rejects(readPaste(rows,'fr',base))
 const result=await readPaste('Groupe;Cas;Total\nDossiers simples;133;147\nDossiers complexes;0;0','fr',base)
 const r=impact(result)
 assert.ok(!r.comparable&&r.adjusted===null&&r.priority===null)
 const out=impactReport({...state,sample:false,ai:'',plan:''},r,'fr')
 assert.equal(out.kpis.length,2)
 assert.equal(out.bars.length,2)
 assert.deepEqual(out.table.rows.find(row=>row[0]==='Dossiers complexes').slice(-2),['',''])
 assert.equal(out.actions[0].task,r.action)
 assert.doesNotMatch(out.subtitle,/fictif/)
})

test('Priority targets are whole event counts in the correct direction for success and error rates',()=>{
 const r=impact(sample)
 assert.match(priorityText(r,true,'fr'),/complexes.*au moins 35 sur 50.*5 de plus/)
 const errors=impact([{name:'Refunds',before:1,totalBefore:3,after:7,totalAfter:10}],'en',false)
 assert.match(priorityText(errors,false,'en'),/Refunds.*at most 3 out of 10.*4 fewer/)
 const positive=impact(exampleRows(en),'en',false)
 assert.equal(priorityText(positive,false,'en'),positive.action)
})

test('Reports preserve evidence, totals, caveat, action, optional AI advice and distinct sample label',()=>{
 const r=impact(sample)
 const report=impactReport(state,r,'fr')
 assert.deepEqual([report.kind,report.lang,report.title],['impact','fr','Revue qualité'])
 assert.match(report.subtitle,/Exemple fictif.*réussite/)
 assert.deepEqual(report.bars.map(x=>x.value),[80,82.5,72])
 assert.equal(report.kpis.length,4)
 assert.equal(report.table.headers.length,8)
 assert.deepEqual(report.table.rows[1],['Dossiers complexes',42,60,30,50,70,60,-6])
 assert.deepEqual(report.actions.map(x=>x.task),['Vérifier la formation'])
 const bodies=report.sections.map(s=>s.body)
 for(const item of [r.summary,r.sensitivity.text,state.ai,priorityText(r,true,'fr')])assert.ok(bodies.includes(item))
 assert.ok(bodies.some(section=>section.includes('80/100')&&section.includes('165/200')&&section.includes(r.caveat)))
 const clean=impactReport({...state,title:'',plan:' ',ai:'',sample:false},impact(exampleRows(en),'en'),'en')
 assert.ok(clean.title.trim())
 assert.doesNotMatch(clean.subtitle,/example/i)
 assert.equal(clean.actions[0].task,clean.sections.at(-1).body)
 assert.ok(!clean.sections.some(s=>s.body===state.ai))
})

test('AI payload is recomputed from counts only, excluding source labels, free text and prior advice',()=>{
 for(const lang of ['fr','en'])for(const higher of [true,false]){
  const ordinary=impact(sample,lang,higher)
  const privateRows=sample.map((r,i)=>({...r,name:'private.name'+i+'@example.com',comment:'hidden history'}))
  const result=impact(privateRows,lang,higher)
  const data=analysisRequest({...result,action:'private action',summary:'private summary',history:'hidden history',plan:'private plan'},higher,lang)
  assert.deepEqual(data,analysisRequest(ordinary,higher,lang))
  assert.deepEqual(Object.keys(data).sort(),['deep','lang','proof','question'])
  assert.deepEqual([data.lang,data.deep],[lang,true])
  assert.match(data.proof,/G1.*38\/40.*135\/150/)
  assert.match(data.proof,/G2.*42\/60.*30\/50/)
  assert.ok(data.proof.includes(ordinary.caveat))
  assert.doesNotMatch(JSON.stringify(data),/private|example\.com|hidden history/i)
  assert.equal(result.rows[0].name,privateRows[0].name)
 }
})

test('A malformed first group with a header-like name cannot be discarded',async()=>{
 await assert.rejects(readPaste('West Team;N/A;N/A;N/A;N/A\nB;2;4;4;6','fr'))
})

test('A quoted delimiter inside a group name cannot hide the first row',async()=>{
 const groups=await readPaste('"Service; A",1,2,3,4\nB,2,4,4,6','fr')
 assert.deepEqual(groups.map(r=>r.name),['Service; A','B'])
})

test('Headerless CSV files never silently drop the leading observation',async()=>{
 const raw='A;1;2;3;4\nB;2;4;4;6'
 let groups
 try{groups=await readCounts(file(raw),'en')}
 catch(error){assert.match(error.message,/header|column|heading/i);return}
 assert.deepEqual(groups.map(r=>r.name),['A','B'])
})

test('Explicit phase and count titles map shuffled columns, including a moved group',async()=>{
 const expected=[sample[0]]
 const frData='Total après;Cas avant;Groupe;Cas après;Total avant\n150;38;Dossiers simples;135;40'
 const enData='Group,After,N2,Before,N1\nDossiers simples,135,150,38,40'
 const machine='totalBefore,after,totalAfter,before,name\n40,135,150,38,Dossiers simples'
 for(const data of [frData,enData,machine]){
  assert.deepEqual(await readCounts(file(data),'fr'),expected)
  assert.deepEqual(await readPaste(data,'en'),expected)
 }
 const rotated=nextRows(expected)
 const latest=await readPaste('Total après;Groupe;Cas après\n154;Dossiers simples;133','fr',rotated)
 assert.deepEqual(latest,[{name:'Dossiers simples',before:135,totalBefore:150,after:133,totalAfter:154}])
})

test('Known duplicate periods, rates, contradictory and ambiguous headers block import',async()=>{
 for(const titles of [
  'Group;Count before;Total before;Count before;Total before',
  'Group;Rate before;Total before;Rate after;Total after',
  'Groupe;Taux avant (%);Total avant;Taux après (%);Total après',
  'Groupe;Cas après;Total;Cas avant;Total',
  'Team;Total;Count;Total;Count',
  'Group;Count before;Count before;Count after;Total after'
 ])await assert.rejects(readPaste(titles+'\nA;1;2;3;4','en'),/headers/i)
 await assert.rejects(readPaste('Group;Count before;Total before\nDossiers simples;2;3','en',nextRows([sample[0]])),/headers/i)
})

test('Single headerless records, spreadsheet delimiter directives and accented UTF-16 sheets all retain the first row',async()=>{
 const one='Équipe;2;2;2;2'
 const expected=[{name:'Équipe',before:2,totalBefore:2,after:2,totalAfter:2}]
 assert.deepEqual(await readCounts(file(one),'fr'),expected)
 assert.deepEqual(await readPaste('\ufeff\r\nsep=;\r\n'+one,'fr'),expected)
 assert.deepEqual(await readCounts(file(Buffer.from('\ufeff'+one,'utf16le')),'fr'),expected)
 assert.deepEqual(await readCounts(file(Buffer.from(one,'latin1')),'fr'),expected)
 assert.deepEqual(await readPaste('Groupe;Cas;Total;Cas;Total\n'+one,'fr'),expected)
})

function exportedSheet(lang,higher){
 const {table}=impactReport({...state,higher},impact(sample,lang,higher),lang)
 return {name:lang==='fr'?'Données':'Data',headers:table.headers,rows:table.rows.map(row=>row.map(String))}
}
test('Only exact Trace Excel reports restore the metric and counts independent of the interface language',()=>{
 const actions={name:'Actions',headers:['Action'],rows:[['private memo']]}
 for(const source of ['fr','en'])for(const higher of [true,false]){
  const sheet=exportedSheet(source,higher)
  const term=source==='fr'?(higher?'Réussites':'Erreurs'):(higher?'Successes':'Errors')
  assert.equal(sheet.headers[1],term+(source==='fr'?' avant':' before'))
  assert.equal(sheet.headers[3],term+(source==='fr'?' après':' after'))
  sheet.rows[0].splice(5,3,'999','wrong','private AI notes')
  const snapshot=structuredClone(sheet)
  const loaded=countsFromSheets([actions,sheet],source==='fr'?'en':'fr')
  assert.deepEqual(loaded,sample)
  assert.equal(loaded.traceHigher,higher)
  assert.equal(Object.getOwnPropertyDescriptor(loaded,'traceHigher').enumerable,false)
  assert.equal(JSON.stringify(loaded),JSON.stringify(sample))
  assert.equal(impact(loaded,source,loaded.traceHigher).performance,-8)
  assert.deepEqual(sheet,snapshot)
 }
})

test('Ambiguous workbooks, altered labels, wrong tabs and follow-up mode cannot restore a Trace report',async()=>{
 const original=exportedSheet('en',true)
 const duplicate=exportedSheet('fr',false)
 assert.throws(()=>countsFromSheets([original,duplicate],'en'),/Multiple/)
 assert.throws(()=>countsFromSheets([{...original,name:'Données'}],'en'))
 assert.throws(()=>countsFromSheets([original],'fr',nextRows(sample)))
 for(const i of [1,3,7]){
  const altered=structuredClone(original)
  altered.headers[i]=i===7?'Contribution':'Errors'
  assert.throws(()=>countsFromSheets([altered],'en'))
 }
 const csv=[original.headers,...original.rows].map(row=>row.join(';')).join('\n')
 await assert.rejects(readCounts(file(csv),'en'))
 const custom={...original,headers:original.headers.slice(0,5),rows:original.rows.map(row=>row.slice(0,5))}
 const counts=countsFromSheets([custom],'fr')
 assert.deepEqual(counts,sample)
 assert.equal(Object.hasOwn(counts,'traceHigher'),false)
 assert.throws(()=>countsFromSheets([custom,custom],'en'))
})

test('Reopening a report enforces raw count and group checks even when the calculated cells look valid',()=>{
 const workbook=exportedSheet('fr',false)
 workbook.rows[0][1]='999'
 assert.throws(()=>countsFromSheets([workbook],'fr'),/dépasse/)
 workbook.rows[0][1]='38'
 workbook.rows[0][0]=workbook.rows[1][0]
 assert.throws(()=>countsFromSheets([workbook],'en'),/unique/)
})
