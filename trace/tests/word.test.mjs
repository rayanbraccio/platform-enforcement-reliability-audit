import test from 'node:test'
import assert from 'node:assert/strict'
import {buildWord,buildMarkdown} from '../dist/word.mjs'
import {make,action,url} from '../dist/reports.mjs'
import {cleanVaultDraft,organizeNotes} from '../dist/documents.mjs'
import {JSZip} from '../dist/vendor/pptx/pptxgen.mjs'

for(const lang of ['fr','en'])test('Word '+lang+' contains native tables, safe text, editable actions and a linked credit',async()=>{
  const report=make(lang,'document','A&B <test> 😀\u0000')
  report.sections=[{heading:'Incident',body:'<script>✅\tA\nB\n\nHere & there'}]
  report.actions=Array.from({length:112},(_,i)=>({...action('Task '+i,lang),owner:'Louis',due:'2026-01-03'}))
  report.kpis=[{label:'Count',value:0}]
  report.table={name:'Rows',headers:['a','b','c','d','e','f'],rows:Array.from({length:128},(_,i)=>['Row '+i,'x','y','=SUM(A1)','z','outside'])}
  report.sources=['file:///tmp/other','https://example.com/doc?x=1&y=2','javascript:alert(1)']
  const result=buildWord(report)
  assert.ok(result instanceof Uint8Array)
  const zip=await JSZip.loadAsync(result,{checkCRC32:true})
  const read=name=>zip.file(name).async('text')
  const body=await read('word/document.xml')
  const rel=await read('word/_rels/document.xml.rels')
  assert.match(body,/A&amp;B &lt;test&gt; 😀/)
  assert.match(body,/&lt;script&gt;✅/)
  assert.match(body,/w:tblHeader/)
  assert.match(body,/w:pStyle w:val="Heading1"/)
  assert.ok(!body.includes('\u0000')&&!body.includes('<script>'))
  assert.match(body,/Task 111/)
  assert.match(body,/Row 49/)
  assert.ok(!body.includes('Row 50')&&!body.includes('outside'))
  assert.match(body,/Excel/)
  assert.ok(!rel.includes('file:')&&!rel.includes('javascript:'))
  assert.match(rel,/https:\/\/example.com\/doc\?x=1&amp;y=2/)
  for(const part of ['header1','footer1']){
    const xml=await read('word/'+part+'.xml')
    const links=await read('word/_rels/'+part+'.xml.rels')
    assert.ok(links.includes(url(lang)))
    assert.match(xml,/w:hyperlink r:id="trace"/)
    assert.ok(xml.includes(part==='header1'?'trace':lang==='fr'?'Exporté avec Trace':'Exported with Trace'))
  }
  const md=buildMarkdown(report)
  assert.ok(md.includes(url(lang)))
  assert.ok(md.includes('Task 111')&&!md.includes('<script>'))
})
test('Draft validation preserves explicit actions, filters unknown fields and rejects oversized input',()=>{
  const draft={id:crypto.randomUUID(),updated:Date.now(),template:'meeting',lang:'fr',title:'Hebdo',subtitle:'',
    fields:['Contexte','Décisions','Questions ouvertes'].map(heading=>({heading,body:''})),notes:'Léa et Paul\nDécision : report du lot\nAction : revoir les coûts\nQuestion : date ?',
    actions:[],sources:[],unwanted:true}
  const doc=cleanVaultDraft(organizeNotes(draft))
  assert.equal(doc.unwanted,undefined)
  assert.equal(doc.actions[0].task,'revoir les coûts')
  assert.equal(doc.actions[0].owner,'')
  assert.equal(doc.fields[1].body,'report du lot')
  assert.equal(doc.fields[2].body,'date ?')
  assert.equal(doc.fields[3].body,'Léa et Paul')
  for(const bad of [{template:'__proto__'},{id:'invalid'},{notes:'x'.repeat(200001)},{lang:'ZZ'},{sources:[{}]}])assert.throws(()=>cleanVaultDraft({...doc,...bad}),/invalid/)
})
