import test from 'node:test'
import assert from 'node:assert/strict'
import {inflateRawSync} from 'node:zlib'
import {excel} from '../dist/excel.mjs'

const sample = {
  title:'Ventes', subtitle:'Avril', lang:'fr', created:'2026-03-01T10:32:45Z',
  kpis:[{label:'Total',value:125.7}], bars:[{label:'Écart',value:-1.5}],
  sections:[{heading:'Échange',body:'Discussion '.repeat(4000)+'fin de la réponse'}],
  table:{name:'Détail',headers:['Site','Total','Notes'],rows:[['003',125.7,'=1+1'],['<A&B>',0,'+SUM(1)']]},
  actions:[{task:'Vérifier',owner:'Équipe A',due:'2026-03-02',status:'En cours'}],
  sources:['Ventes de mars.csv']
}

async function unpack(report,options) {
  const blob = await excel(report,options)
  assert.equal(blob.type,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  const bytes = Buffer.from(await blob.arrayBuffer())
  const files = {}
  let p = 0
  while(bytes.readUInt32LE(p) === 0x04034b50) {
    const compressed = bytes.readUInt16LE(p+8) === 8
    const n = bytes.readUInt32LE(p+18)
    const start = p+30+bytes.readUInt16LE(p+26)
    const path = bytes.subarray(p+30,start).toString()
    const content = bytes.subarray(start,start+n)
    files[path] = (compressed ? inflateRawSync(content) : content).toString()
    p = start+n
  }
  assert.equal(bytes.readUInt32LE(p),0x02014b50)
  assert.equal(bytes.readUInt16LE(bytes.length-12),Object.keys(files).length)
  return files
}

test('Excel report, clickable text and logo on all sheets, literal input and numeric cells',async()=>{
  const files = await unpack(sample)
  for(let i=1;i<=4;i++) {
    for(const [folder,prefix] of [['worksheets','sheet'],['drawings','drawing']]) {
      const rel = files[`xl/${folder}/_rels/${prefix}${i}.xml.rels`]
      assert.match(rel,/Target="https:\/\/trace\.nurturingravioli64\.chatgpt\.site\/\?lang=fr" TargetMode="External"/)
    }
    const sheet = files[`xl/worksheets/sheet${i}.xml`]
    assert.match(sheet,/Exporté avec Trace/)
    assert.match(sheet,/<hyperlink ref="A1"/)
  }
  assert.match(files['xl/worksheets/sheet1.xml'],/fin de la réponse/)
  const data = files['xl/worksheets/sheet2.xml']
  assert.match(data,/autoFilter ref="A5:C7"/)
  assert.match(data,/xml:space="preserve">003<\/t>/)
  assert.match(data,/<v>125\.7<\/v>/)
  assert.match(data,/xml:space="preserve">=1\+1<\/t>/)
  assert.match(data,/&lt;A&amp;B&gt;/)
  assert.equal(data.match(/<f>/g).length,1)
  assert.match(files['xl/worksheets/sheet3.xml'],/C6-TODAY\(\)/)
  assert.match(files['xl/worksheets/sheet4.xml'],/Ventes de mars\.csv/)
})

test('All templates remain blank, localized and calculated, with requested row counts',async()=>{
  for (const [template,pattern] of Object.entries({
    budget:/SUBTOTAL\(109,C6:C10\)/, schedule:/D10-C10\+1/, recruitment:/Hired/,
    actions:/C10-TODAY\(\)/, kpi:/E10-D10/, custom:/SUBTOTAL\(103,A6:A10\)/
  })) {
    const parts = await unpack({...sample,lang:'en'},{template,count:2,headers:['=NOW()']})
    const sheet = parts['xl/worksheets/sheet1.xml']
    assert.match(sheet,pattern)
    assert.match(sheet,/Exported with Trace/)
    assert.match(sheet,/topLeftCell="A6"/)
    assert.doesNotMatch(sheet,/r="11"|Ventes de mars|Vérifier|<f>NOW/)
    assert.equal(parts['xl/worksheets/sheet2.xml'],undefined)
  }
})

test('Custom worksheets support multi-letter columns, literal headers and bounded size',async()=>{
  const headers = Array.from({length:28},(_,i)=>'@'+i)
  const files = await unpack(sample,{template:'custom',count:600,headers})
  const data = files['xl/worksheets/sheet1.xml']
  assert.match(data,/autoFilter ref="A5:AB505"/)
  assert.match(data,/xml:space="preserve">@27<\/t>/)
})
