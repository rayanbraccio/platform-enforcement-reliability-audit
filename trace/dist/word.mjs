// A WordprocessingML report. Everything stays editable, including the footer,
// page field and repeated table headers. User input is always literal text.
import {url} from './reports.mjs'

const declaration='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const pkg='http://schemas.openxmlformats.org/package/2006'
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const attrs=`xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${rel}"`
const text=v=>String(v??'').replace(/[^\t\r\n\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'')
const escape=v=>text(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const blue='3847F9',ink='131A34',muted='505F79'
const crcTable=Uint32Array.from({length:256},(_,c)=>{
  for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
  return c
})

// Small synchronous ZIP with stored UTF-8 parts. Names are controlled here.
function zip(parts){
  const encode=new TextEncoder()
  const entries=Object.entries(parts).map(([name,value])=>{
    const data=encode.encode(declaration+value)
    let crc=-1
    for(const byte of data)crc=(crc>>>8)^crcTable[(crc^byte)&255]
    return {name:encode.encode(name),data,crc:~crc}
  })
  const bytes=new Uint8Array(22+entries.reduce((n,x)=>n+76+x.name.length*2+x.data.length,0))
  const view=new DataView(bytes.buffer)
  let pos=0
  const u16=n=>{view.setUint16(pos,n,true);pos+=2}
  const u32=n=>{view.setUint32(pos,n,true);pos+=4}
  const add=chunk=>{bytes.set(chunk,pos);pos+=chunk.length}
  function write(x,central){
    u32(central?0x02014b50:0x04034b50)
    if(central)u16(20)
    u16(20);u16(2048);u16(0);u16(0);u16(33)
    u32(x.crc);u32(x.data.length);u32(x.data.length);u16(x.name.length);u16(0)
    if(central){u16(0);u16(0);u16(0);u32(0);u32(x.at)}
    add(x.name)
    if(!central)add(x.data)
  }
  for(const x of entries){x.at=pos;write(x,false)}
  const directory=pos
  for(const x of entries)write(x,true)
  const size=pos-directory
  u32(0x06054b50);u16(0);u16(0);u16(entries.length);u16(entries.length);u32(size);u32(directory);u16(0)
  return bytes
}

const relations=items=>`<Relationships xmlns="${pkg}/relationships">${items.map(([id,type,path])=>`<Relationship Id="${id}" Type="${rel}/${type}" Target="${escape(path)}"${type==='hyperlink'?' TargetMode="External"':''}/>`).join('')}</Relationships>`
const types=`<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${['document','styles','header1','footer1'].map(k=>`<Override PartName="/word/${k}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${k==='document'?'document.main':k.replace('1','') }+xml"/>`).join('')}</Types>`
function run(value,{bold=false,color=ink,size=22,spacing=0}={}){
  return `<w:r><w:rPr>${bold?'<w:b/>':''}<w:color w:val="${color}"/>${spacing?`<w:spacing w:val="${spacing}"/>`:''}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr><w:t xml:space="preserve">${escape(value).replace(/\r\n?|\n/g,'</w:t><w:br/><w:t xml:space="preserve">').replace(/\t/g,'</w:t><w:tab/><w:t xml:space="preserve">')}</w:t></w:r>`
}

function para(content,{center=false,before=0,after=110,keep=false,style='',line=288}={}){
  return `<w:p><w:pPr>${style?`<w:pStyle w:val="${style}"/>`:''}${keep?'<w:keepNext/>':''}<w:widowControl/><w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>${center?'<w:jc w:val="center"/>':''}</w:pPr>${content}</w:p>`
}
const heading=value=>para(run(value,{bold:true,size:28,color:blue}),{before:230,after:105,keep:true,style:'Heading1'})
const link=(id,label,p={})=>`<w:hyperlink r:id="${id}">${run(label,{color:blue,...p})}</w:hyperlink>`

function table(headers,rows,widths){
  const tr=(row,i)=>`<w:tr>${i===0?'<w:trPr><w:tblHeader/></w:trPr>':''}${widths.map((w,j)=>{
    const fill=i===0?blue:i%2?'EFF2FF':'F9FAFE'
    const content=para(run(row[j]??'—',{bold:i===0,color:i===0?'FFFFFF':ink,size:widths.length>4?18:20}),{after:0,keep:i===0,line:266})
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:shd w:val="clear" w:fill="${fill}"/></w:tcPr>${content}</w:tc>`
  }).join('')}</w:tr>`
  return `<w:tbl><w:tblPr><w:tblW w:w="9600" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar>${['top','left','bottom','right'].map(k=>`<w:${k} w:w="95" w:type="dxa"/>`).join('')}</w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${tr(headers,0)}${rows.map((r,i)=>tr(r,i+1)).join('')}</w:tbl>`
}

export function buildWord(report,options={}){
  const fr=(report.lang||options.lang)==='fr', t=(a,b)=>fr?a:b
  const fmt=v=>typeof v==='number'?v.toLocaleString(fr?'fr-FR':'en-GB',{maximumFractionDigits:8}):text(v)
  const stamp=new Date(report.created||Date.now())
  const when=Number.isFinite(stamp.getTime())?stamp.toLocaleDateString(fr?'fr-FR':'en-GB',{dateStyle:'long'}):''
  const home=['trace','hyperlink',url(fr?'fr':'en')]
  const refs=[['styles','styles','styles.xml'],['header','header','header1.xml'],['footer','footer','footer1.xml']]
  let body=para(run(when,{color:muted,size:19}),{keep:true,after:45})
  body+=para(run(report.title||t('Document','Document'),{size:48,bold:true,spacing:-12}),{after:115,line:260,style:'Title'})
  if(report.subtitle)body+=para(run(report.subtitle,{size:23,color:muted}),{after:180})
  function pairs(title,items){
    if(!items?.length)return
    body+=heading(title)+table([t('Indicateur','Metric'),t('Valeur','Value')],items.map(x=>[x.label,fmt(x.value)]),[6500,3100])
  }
  pairs(t('Chiffres clés','Key figures'),report.kpis)
  for(const section of report.sections||[]){
    if(section.heading)body+=heading(section.heading)
    for(const p of text(section.body).split(/(?:\r?\n){2,}/g))if(p.trim())body+=para(run(p))
  }
  pairs(report.chartTitle||t('Répartition','Breakdown'),report.bars)
  if(report.actions?.length){
    body+=heading(t('Plan d’action','Action plan'))
    body+=table([t('Action','Action'),t('Responsable','Owner'),t('Échéance','Due date'),t('Statut','Status')],
      report.actions.map(a=>[a.task,a.owner||'—',a.due||'—',a.status||'—']),[4110,1890,1850,1750])
  }
  const data=report.table
  if(data?.headers?.length&&data.rows?.length){
    const cols=Math.min(5,data.headers.length),count=Math.min(50,data.rows.length)
    let clipped=false
    const cell=v=>{
      const s=fmt(v)
      if(s.length<=400)return s
      clipped=true
      return s.slice(0,399)+'…'
    }
    const grid=table(data.headers.slice(0,cols).map(cell),data.rows.slice(0,count).map(r=>r.slice(0,cols).map(cell)),Array(cols).fill(9600/cols))
    body+=heading(data.name||t('Données','Data'))
    if(data.rows.length>count||data.headers.length>cols||clipped){
      body+=para(run(t(`Extrait des ${count} premières lignes et ${cols} premières colonnes. Les cellules longues sont abrégées. Le tableau complet est disponible à l’export Excel.`,`Preview of the first ${count} rows and ${cols} columns. Long cells are abbreviated. Export to Excel for the complete table.`),{size:19,color:muted}),{keep:true})
    }
    body+=grid
  }
  if(report.sources?.length){
    body+=heading('Sources')
    for(const source of report.sources){
      const value=text(source).trim()
      let target
      if(/^https?:\/\/\S+$/i.test(value)&&value.length<2048){
        try{const u=new URL(value);if(!u.username&&!u.password)target=u.href}catch{}
      }
      const id='src'+refs.length
      if(target)refs.push([id,'hyperlink',target])
      body+=para(target?link(id,value,{size:19}):run(value,{size:19,color:muted}),{after:65})
    }
  }
  const page=`<w:sectPr><w:headerReference w:type="default" r:id="header"/><w:footerReference w:type="default" r:id="footer"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1600" w:right="1153" w:bottom="1480" w:left="1153" w:header="555" w:footer="590" w:gutter="0"/></w:sectPr>`
  const styles=`<w:styles ${attrs}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:lang w:val="${fr?'fr-FR':'en-GB'}"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>`
  const mark=link('trace','trace',{bold:true,size:40,spacing:-24})
  const credit=link('trace',t('Exporté avec Trace','Exported with Trace'),{size:19,bold:true})+run('     ·     ',{size:19,color:muted})+'<w:fldSimple w:instr=" PAGE ">'+run('1',{size:19,color:muted})+'</w:fldSimple>'
  return zip({
    '[Content_Types].xml':types,
    '_rels/.rels':relations([['main','officeDocument','word/document.xml']]),
    'word/_rels/document.xml.rels':relations(refs),
    'word/document.xml':`<w:document ${attrs}><w:body>${body}${page}</w:body></w:document>`,
    'word/styles.xml':styles,
    'word/header1.xml':`<w:hdr ${attrs}>${para(mark,{center:true,after:0})}</w:hdr>`,
    'word/footer1.xml':`<w:ftr ${attrs}>${para(credit,{center:true,after:0})}</w:ftr>`,
    'word/_rels/header1.xml.rels':relations([home]),
    'word/_rels/footer1.xml.rels':relations([home])
  })
}

// Portable Markdown for local editing and import into a knowledge base.
// Strip active HTML and escape inline Markdown instead of trusting chat output.
export function buildMarkdown(report){
  const t=(fr,en)=>report.lang==='fr'?fr:en
  const md=v=>text(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/[\\*_[\]`#|~!]/g,'\\$&').replace(/\r?\n/g,'  \n')
  const single=v=>md(v).replace(/\s+/g,' ')
  const out=['# '+single(report.title||'Document')]
  if(report.subtitle)out.push(md(report.subtitle))
  const pairs=(title,rows)=>{if(rows?.length)out.push('## '+single(title),rows.map(m=>'- **'+single(m.label)+'**  '+md(m.value)).join('\n'))}
  pairs(t('Chiffres clés','Key figures'),report.kpis)
  for(const s of report.sections||[]){
    if(s.heading)out.push('## '+single(s.heading))
    if(s.body)out.push(md(s.body))
  }
  pairs(report.chartTitle||t('Répartition','Breakdown'),report.bars)
  if(report.actions?.length){
    out.push('## '+t('Plan d’action','Action plan'),report.actions.map(a=>{
      const checked=['Terminé','Done','done'].includes(a.status)?'x':' '
      return '- ['+checked+'] '+[a.task,a.owner,a.due,a.status].filter(Boolean).map(single).join(' · ')
    }).join('\n'))
  }
  if(report.sources?.length)out.push('## Sources',report.sources.map(v=>'- '+single(v)).join('\n'))
  out.push('---','['+t('Exporté avec Trace','Exported with Trace')+']('+url(report.lang)+')')
  return out.join('\n\n')+'\n'
}
