import test from 'node:test'
import assert from 'node:assert/strict'
import {slides} from '../dist/slides.mjs'
import {JSZip} from '../dist/vendor/pptx/pptxgen.mjs'

async function open(report) {
  const blob=await slides(report)
  assert.equal(blob.type,'application/vnd.openxmlformats-officedocument.presentationml.presentation')
  const zip=await JSZip.loadAsync(await blob.arrayBuffer())
  const files=zip.file(/^ppt\/slides\/slide\d+\.xml$/)
  assert.ok(files.length)
  const texts=[]
  for(const entry of files){
    const xml=await entry.async('text')
    const rel=await zip.file(entry.name.replace('slides/','slides/_rels/')+'.rels').async('text')
    const url='https://trace.nurturingravioli64.chatgpt.site/?lang='+report.lang
    assert.ok(xml.includes(report.lang==='fr'?'Exporté avec Trace':'Exported with Trace'))
    const links=[...xml.matchAll(/<a:hlinkClick r:id="([^"]+)"/g)]
    assert.ok(links.length>=4)
    for(const [,id] of links) {
      assert.ok(rel.match(/<Relationship [^>]+>/g).some(row=>row.includes('Id="'+id+'"')&&row.includes('Target="'+url+'"')))
    }
    assert.ok(!xml.includes('rIdundefined'))
    texts.push(xml)
  }
  return {zip,xml:texts.join(' '),count:files.length}
}

test('PowerPoint keeps chart values editable, including zeros, and limits previews', async()=>{
  const {zip,xml}=await open({
    lang:'fr',kind:'compare',title:'Ventes < A & B',created:'2026-03-15T12:00:00Z',
    bars:[{label:'Nantes',value:150},{label:'Lyon',value:0},{label:'Brest',value:-21}],
    table:{name:'Décompte',headers:['ID','Montants'],rows:Array.from({length:25},(_,i)=>['Ticket-'+i,i])}
  })
  assert.ok(xml.includes('Ventes &lt; A &amp; B'))
  assert.ok(xml.includes('<a:tbl>')&&xml.includes('7 lignes sur 25')&&!xml.includes('Ticket-11'))
  const embedded=zip.file(/\.xlsx$/)[0]
  const workbook=await JSZip.loadAsync(await embedded.async('uint8array'))
  const sheet=await workbook.file('xl/worksheets/sheet1.xml').async('text')
  assert.match(sheet,/<v>150<\/v>.*<v>0<\/v>.*<v>-21<\/v>/s)
})

test('PowerPoint clearly labels bounded excerpts and retains the most recent exchanges', async()=>{
  const sections=Array.from({length:100},(_,i)=>({heading:'Message '+i,body:'My request\n\n'+('Analysis. '.repeat(200))}))
  const {xml,count}=await open({lang:'en',kind:'chat',title:'Discussion',created:'2026-04-04T11:00:00Z',sections})
  assert.ok(count<=25)
  assert.ok(xml.includes('Conversation excerpts')&&xml.includes('Message 99')&&!xml.includes('Message 11'))
  assert.ok(xml.includes('My request')&&xml.includes('Analysis.'))
})
