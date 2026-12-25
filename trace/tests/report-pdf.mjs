// node tests/report-pdf.mjs [output-directory-for-visual-inspection]
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {PDFDocument,PDFName} from '../dist/vendor/pdf/pdf-lib.mjs'
import {pdf} from '../dist/report-pdf.mjs'

const base={
  lang:'fr',kind:'compare',created:'2026-04-30T12:00:00Z',
  title:'Évolution des ventes par région',
  subtitle:'Avril 2026 par rapport à mars 2026 · Chiffre d’affaires net exprimé en euros.',
  kpis:[
    {label:'Ventes en avril',value:'31 380 €',note:'4 régions'},
    {label:'Écart mensuel',value:'+1 380 €',note:'Par rapport à mars'},
    {label:'Progression',value:'+4,6 %',note:'À périmètre constant'},
    {label:'En hausse',value:'2 sur 4',note:'Nord et Ouest'}
  ],
  bars:[{label:'Nord',value:1500},{label:'Ouest',value:540},{label:'Est',value:-120},{label:'Sud',value:-540}],
  chartTitle:'Variation des ventes en euros',
  sections:[
    {heading:'Ce qui explique la hausse',body:'Le Nord gagne 1 500 € en avril. À lui seul, il compense les deux baisses du mois. Sans le Nord, les trois autres régions auraient perdu 120 € au total.'},
    {heading:'Point à vérifier',body:'Le Sud perd 540 €. Vérifier les retours du mois et le nombre de commandes avant d’attribuer cette baisse à une perte de clients.'}
  ],
  table:{name:'Ventes par région',headers:['Région','Mars (€)','Avril (€)','Écart (€)'],rows:[['Nord',10000,11500,1500],['Ouest',7500,8040,540],['Est',5900,5780,-120],['Sud',6600,6060,-540]]},
  actions:[],sources:['ventes_mars.csv et ventes_avril.csv · Agrégation des ventes nettes par région.']
}
const chat={
  ...base,lang:'en',kind:'chat',kpis:[],bars:[],title:'Quarterly planning notes',
  subtitle:'Testing line wrapping and pagination.',table:null,sources:[],
  sections:[{heading:'Operations',body:'€ ß Й Ψ Ω ✓ ≠ ≤ Δ l’été Œuvre → Café\n'+
    Array.from({length:156},(_,i)=>'Entry-'+String(i).padStart(3,'0')+' ending with a unique ID and a long reference.').join('\n')+
    '\n'+'X'.repeat(850)+' tail-marker'}]
}
const audit={...base,kind:'audit',actions:Array.from({length:200},(_,i)=>({
  task:'Relire le devis n° '+i+' et confirmer les chiffres auprès des équipes concernées.',
  owner:'M. Vente',due:'12/10/2026',status:'À faire'
})),table:{...base.table,headers:[...base.table.headers,'Détail','Création'],rows:Array(100000).fill(base.table.rows[0])}}
for(const [name,report] of Object.entries({short:base,long:chat,preview:audit})){
  const blob=await pdf(report)
  assert.equal(blob.type,'application/pdf')
  const bytes=new Uint8Array(await blob.arrayBuffer()), doc=await PDFDocument.load(bytes)
  if(name==='long')assert(doc.getPageCount()>3)
  if(name==='short')assert.equal(doc.getPageCount(),1)
  for(const page of doc.getPages()){
    const links=page.node.Annots()
    assert.equal(links.size(),1)
    const target=links.lookup(0).lookup(PDFName.of('A')).lookup(PDFName.of('URI')).decodeText()
    assert.equal(target,'https://trace.nurturingravioli64.chatgpt.site/?lang='+report.lang)
  }
  if(process.argv[2]){
    await mkdir(process.argv[2],{recursive:true})
    await writeFile(process.argv[2]+'/'+name+'.pdf',bytes)
  }
  console.log(name,doc.getPageCount(),'pages',bytes.length,'bytes')
}
