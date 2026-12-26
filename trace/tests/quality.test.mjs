import test from 'node:test'
import assert from 'node:assert/strict'
import {parseFile} from '../dist/parse.mjs'
import {quality,inspectTable} from '../dist/quality.mjs'

const fr=(value)=>value,en=(_,value)=>value
const csv=async(text,lang='fr')=>(await parseFile(new File([text],'Source.csv'),lang))[0]

test('Checks the parsed table without losing source row positions or padding',async()=>{
 const source=await csv('ID;Date;Date;\n001;today;today;2\n\n002;today;today;   \n001;today;today;2\n003;today')
 assert.deepEqual(inspectTable(source),{
  checked:4,total:4,empty:3,firstEmpty:'D4',copies:1,firstPair:[2,5],headers:['C','D']
 })
 const ui=quality([source],fr)
 assert.match(ui,/3 cellules vides/)
 assert.match(ui,/2 titres à vérifier/)
 assert.match(ui,/D4/)
 assert.match(ui,/Comparez les lignes 2 et 5/)
 assert.match(ui,/1 ligne répétée/)
 assert.doesNotMatch(ui,/001|today/)
})

test('Counts each additional identical row once, ignoring neither case nor leading zeroes',async()=>{
 const s=await csv('ID;Note\n01;x\n1;x\n1;X\n1;x \n1;x\n1;x\n"a,b";c\na;"b,c"')
 assert.equal(inspectTable(s).copies,2)
 assert.deepEqual(inspectTable(s).firstPair,[3,6])
 assert.match(quality([s],en),/2 duplicate rows/)
 assert.match(quality([s],en),/Compare rows 3 and 6/)
})

test('Matches generic headings in both languages and handles spreadsheet columns after Z',async()=>{
 const s=await csv('ID,,Name,name\n01,,ok,ok','en')
 assert.deepEqual(inspectTable(s).headers,['B','D'])
 assert.match(quality([s],fr),/2 titres à vérifier/)
 const rows=[Array(27).fill('1')]
 rows[0][26]=''
 rows[0].sourceRow=173
 const sheet={headers:Array.from({length:27},(_,i)=>'Title '+i),rows}
 assert.match(quality([sheet],en),/Check whether AA173 needs a value/)
})

test('Scans each enabled source independently and escapes filenames without exposing cell text',async()=>{
 const a=await csv('ID;Label\n01;ok')
 const b=await csv('ID;Label\n01;ok\n02;\n03;<svg/onload=bad()>')
 b.source='<b>source&name</b>'
 assert.equal(quality([{...b,enabled:false}],fr),'')
 assert.equal(quality([],en),'')
 const html=quality([a,b],en)
 assert.match(html,/&lt;b&gt;source&amp;name&lt;\/b&gt;/)
 assert.match(html,/1 blank cell/)
 assert.doesNotMatch(html,/duplicate|<b>|svg\/onload|onload=/)
 assert.match(quality([a,{...b,enabled:false}],fr),/aucune cellule vide/)
 assert.equal(quality([a,b],fr).includes('<details'),false)
})

test('Discloses incomplete coverage of text-heavy and wide sheets',()=>{
 const long='a'.repeat(1_000_001)
 const sheet={headers:['Comment'],rows:[[long],[long],[long],[long],['']]}
 assert.equal(inspectTable(sheet).checked,3)
 assert.match(quality([sheet],en),/3 of 5 rows checked/)
 assert.match(quality([sheet],fr),/Aperçu limité/)
 const wide={headers:Array.from({length:100},(_,i)=>'Col'+i),rows:Array(5100).fill(Array(100).fill('x'))}
 assert.equal(inspectTable(wide).checked,5000)
 assert.match(quality([wide],en),/5,000 of 5,100 rows checked/)
 assert.match(quality([wide],en),/4,999 duplicate rows/)
})
