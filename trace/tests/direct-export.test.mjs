import test from 'node:test'
import assert from 'node:assert/strict'
import {tools} from '../dist/tools.mjs'
import {JSZip} from '../dist/vendor/pptx/pptxgen.mjs'
import {PDFDocument} from '../dist/vendor/pdf/pdf-lib.mjs'

const turns=[{q:'Quel délai ?',at:1784728800000,online:false,proof:'84 ÷ 12',answer:'Sept jours',src:'private-source'}]
function controls(){
 const status={isConnected:true,textContent:''}
 const area={isConnected:true,querySelector:q=>q==='[role=status]'?status:null}
 const button={isConnected:true,disabled:false,closest:q=>q==='.quick13'?area:null}
 return {area,status,button}
}

test('one-click downloads use only the selected chat answer and its own status region',async t=>{
 const files=[],timers=globalThis.setTimeout
 t.mock.method(globalThis,'setTimeout',(fn,ms,...args)=>ms===60000?fn():timers(fn,ms,...args))
 let blob
 t.mock.method(URL,'createObjectURL',value=>{blob=value;return 'blob:local'})
 // No dialog, global selectors, or network access are needed.
 globalThis.document={
  body:{append(){}},
  createElement:tag=>{
   assert.equal(tag,'a')
   return {click(){files.push({name:this.download,blob})},remove(){}}
  }
 }
 t.after(()=>{delete globalThis.document})
 const studio=tools({lang:()=>'fr',t:fr=>fr})
 for(const [format,part] of [['pdf'],['docx','word/document.xml'],['xlsx','xl/workbook.xml'],['pptx','ppt/presentation.xml']]){
  const {area,status,button}=controls()
  const pending=studio.quickExport(turns,format,button)
  assert.equal(area.ariaBusy,'true')
  assert.equal(button.disabled,true)
  await studio.quickExport(turns,format,{...button,disabled:false})
  await pending
  assert.equal(area.ariaBusy,'false')
  assert.equal(button.disabled,false)
  assert.match(status.textContent,/Fichier prêt/)
  assert.equal(files.length,1)
  const file=files.pop()
  assert.ok(file.name.startsWith('Trace-Compte-rendu-')&&file.name.endsWith('.'+format))
  const bytes=await file.blob.arrayBuffer()
  if(format==='pdf')assert.ok((await PDFDocument.load(bytes)).getPageCount()>0)
  else{
   const zip=await JSZip.loadAsync(bytes,{checkCRC32:true})
   assert.ok(zip.file(part))
   if(format==='docx'){
    const body=await zip.file(part).async('text')
    assert.match(body,/Sept jours/)
    assert.doesNotMatch(body,/private-source/)
   }
  }
 }
 const {area,status,button}=controls()
 await studio.quickExport(turns,'unknown',button)
 assert.match(status.textContent,/impossible/)
 assert.equal(button.disabled,false)
 const pending=studio.quickExport(turns,'docx',button)
 area.isConnected=false
 await pending
 assert.equal(files.length,0)
})
