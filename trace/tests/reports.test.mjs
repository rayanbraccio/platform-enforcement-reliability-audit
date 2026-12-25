import test from 'node:test'
import assert from 'node:assert/strict'
import {parseFile} from '../dist/parse.mjs'
import {comparison, dashboard, defaultStatus, templateRequest, chatReport, briefText} from '../dist/reports.mjs'

const sheet = (rows, source='before.csv', headers=['ID','Status','Amount']) => ({source,headers,rows})
const fields = {id:0,status:1,amount:2}
const statuses = new Map([['A','open'],['Z','closed'],['?','unknown']])
const compare = (a,b,classes=statuses) =>
  comparison([sheet(a),sheet(b,'after.csv')],[fields,fields],classes,'en')
const lookup = items => Object.fromEntries(items.map(({label,value})=>[label,value]))
const groupSheet = rows => sheet(rows,'sales.csv',['Department','Sales'])

test('Status suggestions accept accented labels, case and whitespace without matching negations',()=>{
  for(const s of ['RÉOUVERTE',' à faire ','Bloqué','En cours','On hold','IN PROGRESS','Pending'])
    assert.equal(defaultStatus(s),'open',s)
  for(const s of ['RéSOLuE','Clôturé','Fermée','Payée','Livré','Done','Completed','Closed','Clos'])
    assert.equal(defaultStatus(s),'closed',s)
  for(const s of [null,'','Pas encore résolu','Non payé','Not closed','Unpaid','Open or closed','Not done'])
    assert.equal(defaultStatus(s),'unknown',String(s))
})

test('Comparison classifies each transition once and never treats disappearance as resolution',()=>{
  const report=compare(
    [['R','Z'],['O','A'],['D','A'],['M','A'],['C','Z'],['U','?']],
    [['R','A'],['O','A'],['D','Z'],['C','Z'],['U','Z'],['N','A'],['X','Z']]
  )
  assert.equal(report.kind,'compare')
  assert.deepEqual(Object.fromEntries(report.table.rows.map(([id,label])=>[id,label])),{
    R:'Reopened',O:'Still open',D:'Resolved',M:'Missing',C:'Still closed',
    U:'Check data',N:'New open',X:'New closed'
  })
  assert.deepEqual(lookup(report.kpis),{Reopened:1,'Still open':1,Resolved:1,Missing:1})
  assert.equal(report.bars.reduce((sum,b)=>sum+b.value,0),report.table.rows.length)
  assert.equal(report.actions.length,5)
  assert.ok(report.actions.every(a=>a.owner===''&&a.due===''&&a.status==='To do'))
  assert.match(report.sources[0],/before\.csv/)
  assert.match(report.sources[1],/after\.csv/)
})

test('Missing identifiers stay separate and duplicate identifiers preserve all source references',()=>{
  const row=(cells,sourceRow)=>Object.assign(cells,{sourceRow})
  const report=compare(
    [row([' ','A','9'],5),row([' 007 ','Z','1'],8),row(['007','A','9'],14),['7','A','2']],
    [row(['','Z','7'],17),row(['007','A','5'],20),['7','Z','2']]
  )
  const rows=report.table.rows
  assert.equal(rows.length,4)
  assert.equal(rows.filter(r=>!r[0]&&r[1]==='Check data').length,2)
  const duplicate=rows.find(r=>r[0]==='007')
  assert.equal(duplicate[1],'Check data')
  assert.deepEqual(duplicate.slice(4,6),['8, 14','20'])
  assert.deepEqual(duplicate.slice(-3),[null,5,null])
  assert.equal(rows.find(r=>r[0]==='7')[1],'Resolved')
})

test('Comparison row references follow CSV record positions across blank records and quoted line breaks',async()=>{
  const read=async(csv,name)=>(await parseFile(new File([csv],name)))[0]
  const before=await read('ID;Status;Note\r\n\r\n17;A;"first\r\nsecond"\r\n18;Z;ok','before.csv')
  const after=await read('ID;Status\n18;A\n;\n17;Z','after.csv')
  const withoutAmount={...fields,amount:-1}
  const result=comparison([before,after],[withoutAmount,withoutAmount],statuses,'en')
  assert.deepEqual(Object.fromEntries(result.table.rows.map(r=>[r[0],r.slice(4,6)])),{
    '17':['3','4'],'18':['4','2']
  })
  assert.equal(result.table.headers.length,7)
  assert.ok(result.table.rows.every(r=>r.length===7))
})

test('Different column orders, zero, signed decimal changes and missing amounts are preserved',()=>{
  const sides=[
    sheet([['a','A','1 234,56 €'],['b','A','0.30'],['c','A',''],['d','A','0']]),
    sheet([['0','Z','a'],['0,10','A','b'],['42','A','c'],['?','Z','d']],'after.csv',['Total','Stage','Ref'])
  ]
  const report=comparison(sides,[fields,{amount:0,id:2,status:1}],statuses,'fr')
  const rows=Object.fromEntries(report.table.rows.map(r=>[r[0],r.slice(-3)]))
  assert.deepEqual(rows,{a:[1234.56,0,-1234.56],b:[.3,.1,-.2],c:[null,42,null],d:[0,null,null]})
  assert.match(report.table.headers.at(-2),/Total/)
  assert.ok(report.actions.every(a=>a.status==='À faire'))
  assert.match(briefText(report),/Exporté avec Trace.*https:\/\/trace\.nurturingravioli64\.chatgpt\.site\/\?lang=fr/)
})

test('Blank and unclassified statuses do not imply an open or closed case',()=>{
  const report=compare([['a','A'],['c','']], [['a','pending review'],['b',''],['c','Z']])
  assert.deepEqual(lookup(report.bars),{'Check data':3})
  assert.equal(report.kpis.every(k=>k.value===0),true)
})

test('Dashboard mean uses valid records across groups and retains empty groups with no numeric value',()=>{
  const report=dashboard(groupSheet([['A','10'],[' A ',0],['A','n/a'],['B','-4'],['C',null],['','2,50']]),0,1,'avg','en')
  assert.deepEqual(report.table.rows,[['A',5,3,1],['(empty)',2.5,1,0],['B',-4,1,0],['C',null,1,1]])
  assert.deepEqual(lookup(report.kpis),{Mean:'2.13',Groups:4,'Excluded values':2})
  assert.deepEqual(lookup(report.bars),{A:5,'(empty)':2.5,B:-4})
})

test('Returning to a row count after selecting mean counts every record',()=>{
  const data=groupSheet([['A',9],['A',''],['B','invalid']])
  const report=dashboard(data,0,-1,'avg','en')
  assert.deepEqual(report.table.rows,[['A',2,2,0],['B',1,1,0]])
  assert.deepEqual(lookup(report.kpis),{Rows:'3',Groups:2,'Excluded values':0})
})

test('Dashboard chart limits the number of bars without dropping groups from the table',()=>{
  const data=groupSheet(Array.from({length:15},(_,i)=>['Office '+i,i-9]))
  const report=dashboard(data,0,1,'sum','fr')
  assert.equal(report.bars.length,8)
  assert.equal(report.table.rows.length,15)
  assert.deepEqual(report.bars.map(b=>b.value),[5,4,3,2,1,0,-1,-2])
  assert.equal(report.table.rows.at(-1)[1],-9)
  assert.equal(report.kpis[0].value,'-30')
})

test('No usable numeric value leaves a missing result, without inventing a highest group',()=>{
  const report=dashboard(groupSheet([['A',''],['B','unknown']]),0,1,'sum','en')
  assert.equal(report.kpis[0].value,'—')
  assert.equal(report.kpis[2].value,2)
  assert.deepEqual(report.bars,[])
  assert.equal(report.sections.length,1)
  assert.ok(report.table.rows.every(r=>r[1]===null))
})

test('Workbook requests select a relevant template in French and English',()=>{
  for(const [request,lang,key] of [
    ['Crée un classeur de suivi des dépenses','fr','budget'],
    ['Build an Excel recruitment tracker','en','recruitment'],
    ['Prépare un fichier XLSX pour les indicateurs','fr','kpi'],
    ['Generate a spreadsheet for the shift schedule','en','schedule'],
    ['Fais un modèle Excel de tâches','fr','actions']
  ]) assert.equal(templateRequest(request,lang)?.template,key,request)
  assert.equal(templateRequest('Quel est le total de ce fichier Excel ?','fr'),null)
  assert.equal(templateRequest('Write a summary of these figures','en'),null)
})

test('Custom headers take precedence over a preset and retain accents and case',()=>{
  const request=templateRequest('Crée un classeur budget de 45 lignes avec les colonnes : Projet, Équipe | Dépenses ; Écart.','fr')
  assert.deepEqual(request,{template:'custom',count:45,headers:['Projet','Équipe','Dépenses','Écart']})
})

test('A requested row count after a column list stays separate from the last header',()=>{
  const request=templateRequest('Create a spreadsheet with columns Name, Role, State and 70 rows','en')
  assert.deepEqual(request,{template:'custom',headers:['Name','Role','State'],count:70})
})

test('Chat reports keep each visible turn, identify its analysis mode and exclude private attachment fields',()=>{
  const at=Date.UTC(2026,1,1,12)
  const report=chatReport([
    {at,q:'First question',proof:'**Evidence**',answer:'## First answer',file:'private-file.csv',ocr:'PRIVATE OCR'},
    {at,q:'',online:true,answer:'Second answer',picture:'PRIVATE IMAGE',truncated:true},
    {at,q:'Last question',online:true,deep:true,answer:'Third answer'}
  ],'en')
  assert.equal(report.sections.length,3)
  assert.match(report.sections[0].heading,/On-device/)
  assert.match(report.sections[1].heading,/Gemma 4/)
  assert.match(report.sections[2].heading,/GPT-OSS/)
  assert.match(report.sections[0].body,/First question.*Evidence.*First answer/s)
  assert.match(report.sections[1].body,/Attachment analysis.*Second answer.*Truncated answer/s)
  assert.doesNotMatch(JSON.stringify(report),/PRIVATE|private-file|##|\*\*/)
})

test('Only the latest action section supplies tasks and questions remain in the transcript',()=>{
  const report=chatReport([
    {at:1,answer:'Plan d’action\n- Ancienne action'},
    {at:2,answer:'## Prochaines étapes\n1. Vérifier les factures\n2) Confirmer le budget\n- Qui est responsable ?\n\nAutres informations.'}
  ],'fr')
  assert.deepEqual(report.actions.map(a=>a.task),['Vérifier les factures','Confirmer le budget'])
  assert.match(report.sections.at(-1).body,/Qui est responsable/)
  assert.deepEqual(chatReport([],'fr').actions,[])
})

test('A list of numeric observations alone is not an action plan',()=>{
  const report=chatReport([{at:1,answer:'## Summary\n- 7 cases late\n- 4 closed cases'}],'en')
  assert.deepEqual(report.actions,[])
})

test('CSV source references account for an initial blank record and a delimiter directive',async()=>{
 const [file]=await parseFile(new File(['\nsep=;\nID;Statut\n\n007;Ouvert'],'before.csv'))
 assert.equal(file.rows[0].sourceRow,5)
 assert.equal(file.rows[0][0],'007')
})

test('Questions about using Excel are not routed to the workbook wizard',()=>{
 assert.equal(templateRequest('Je voudrais comprendre comment traiter les données dans Excel','fr'),null)
})

test('PDF text extraction keeps separate lines and skips non-text instructions',async()=>{
 const {pageText}=await import('../dist/read-pdf.mjs')
 const word=(str,y)=>({str,transform:[1,0,0,1,1,y],height:12})
 assert.equal(pageText([word('Dossier',200),word('001',200),{},word('Ouvert',180)]),'Dossier 001\nOuvert')
})
