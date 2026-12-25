// Browser-only reports. Coordinates below are points measured from the top left.
import {PDFDocument,PDFName,PDFString,PageSizes,rgb} from './vendor/pdf/pdf-lib.mjs'
import fontkit from './vendor/pdf/fontkit.mjs'
import fonts from './vendor/pdf/inter.mjs'

const [width,height]=PageSizes.A4
const margin=39, right=width-margin, span=right-margin, top=78, bottom=height-69
const color=h=>rgb(...h.match(/../g).map(v=>parseInt(v,16)/255))
const ink=color('172a31'), teal=color('08786f'), muted=color('50656d'), mint=color('e4f6f2')
const white=color('ffffff'), rule=color('d2e3e1'), pale=color('f4f8f8'), amber=color('b45134')
const aliases=new Map([['✅','✓'],['❌','×'],['⚠','!'],['📈','↗'],['📉','↘'],['📊','▥'],['⏳','…'],['🔴','●'],['🟢','●']])

// Widths are additive with ligatures and kerning disabled. Cache each glyph
// at unit size so even a long ID with no break points takes linear time.
function typography(regular,bold) {
  const glyphs=new Set(regular.getCharacterSet()), widths=new Map([[regular,new Map()],[bold,new Map()]])
  function normalize(value){
    const text=String(value??'').normalize('NFC').replace(/\r\n?|[\u2028\u2029]/g,'\n')
      .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u00a0\u202f]/g,' ')
      .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufe0e\ufe0f\ufeff]/g,'')
    return Array.from(text,c=>{
      if(c==='\n'||glyphs.has(c.codePointAt(0)))return c
      const fallback=aliases.get(c)??c.normalize('NFKC')
      return [...fallback].every(x=>glyphs.has(x.codePointAt(0)))?fallback:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']'
    }).join('')
  }
  function measure(value,size,font=regular){
    const cache=widths.get(font)
    let w=0
    for(const c of value){
      if(!cache.has(c))cache.set(c,font.widthOfTextAtSize(c,1))
      w+=cache.get(c)
    }
    return w*size
  }
  function wrap(value,limit,size,font=regular,max=Infinity){
    const lines=[]
    for(const paragraph of normalize(value).split('\n')){
      let line='', w=0
      for(const token of paragraph.trim().split(/ +/)){
        const tw=measure(token,size,font), gap=measure(' ',size,font)
        if(line&&w+gap+tw>limit){lines.push(line);line='';w=0}
        if(lines.length>=max)break
        if(tw>limit){
          for(const c of token){
            const cw=measure(c,size,font)
            if(w+cw>limit){lines.push(line);line='';w=0}
            if(lines.length>=max)break
            line+=c;w+=cw
          }
        }else{
          if(line){line+=' ';w+=gap}
          line+=token;w+=tw
        }
      }
      lines.push(line)
      if(lines.length>max){
        lines.length=max
        let chars=[...lines[max-1]]
        while(chars.length&&measure(chars.join('')+'…',size,font)>limit)chars.pop()
        lines[max-1]=chars.join('').trimEnd()+'…'
        break
      }
    }
    return lines
  }
  return {measure,wrap}
}

export async function pdf(report){
  const fr=report.lang==='fr', lang=fr?'fr':'en', locale=fr?'fr-FR':'en-GB'
  const t=(f,e)=>fr?f:e
  const url='https://trace.nurturingravioli64.chatgpt.site/?lang='+lang
  const date=new Date(report.created)
  const day=Number.isFinite(date.getTime())?date.toLocaleDateString(locale,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):''
  const number=v=>typeof v==='number'?v.toLocaleString(locale,{maximumSignificantDigits:15}).replace(/[\u202f\u00a0]/g,' '):v
  const kind=({chat:t('Conversation','Conversation'),overview:t('Synthèse','Overview'),audit:t('Qualité des données','Data quality'),compare:t('Comparaison','Comparison'),template:t('Modèle','Template')})[report.kind]||'Trace'
  const doc=await PDFDocument.create()
  doc.setCreator('Trace');doc.setProducer('Trace');doc.setLanguage(lang)
  doc.setTitle(report.title||kind)
  if(day){doc.setCreationDate(date);doc.setModificationDate(date)}
  doc.registerFontkit(fontkit)
  const [regular,bold]=await Promise.all(fonts.map(data=>doc.embedFont(
    Uint8Array.from(atob(data),c=>c.charCodeAt(0)),
    {subset:true,features:{liga:false,clig:false,kern:false}}
  )))
  const {measure,wrap}=typography(regular,bold)
  const single=(s,w,size,font=regular)=>wrap(s,w,size,font,1)[0]
  let page,y
  const box=(x,top,w,h,color)=>page.drawRectangle({x,y:height-top-h,width:w,height:h,color})
  function put(value,x,baseline,size=10,font=regular,color=ink,alignRight=false){
    if(!value)return
    page.drawText(value,{x:x-(alignRight?measure(value,size,font):0),y:height-baseline,font,size,color})
  }
  function logo(x,top,size){
    const k=size/40, h=height-top
    page.drawSvgPath('M11 0 H29 Q40 0 40 11 V29 Q40 40 29 40 H11 Q0 40 0 29 V11 Q0 0 11 0 Z',{x,y:h,scale:k,color:teal})
    page.drawSvgPath('M7 25l9-10 5 5 10-11M10 31l6-6 5 5 12-13',{x,y:h,scale:k,borderColor:color('bafaf0'),borderWidth:3.6,borderLineCap:1})
    page.drawCircle({x:x+k*31,y:h-k*9,size:k*3,color:white})
  }
  function startPage(){
    page=doc.addPage(PageSizes.A4)
    logo(margin,27,24)
    put('Trace',margin+31,45,17,bold)
    put(kind.toLocaleUpperCase(locale),margin+94,43,8.5,bold,teal)
    put(day,right,43,9,regular,muted,true)
    box(margin,62,span,.8,rule)
    y=top
  }
  function fit(h){if(y+h>bottom&&y>top)startPage()}
  function prose(lines,{font=regular,size=10.4,step=15.4,color=ink,x=margin}={}){
    for(let i=0;i<lines.length;i++){
      const line=lines[i]
      if(!line){if(y>top)y+=step*.5;continue}
      fit(step*(lines.length-i===2?2:1))
      put(line,x,y+size,size,font,color);y+=step
    }
  }
  function heading(value,after=29){
    const lines=wrap(value,span-13,13,bold)
    fit(Math.min(lines.length,3)*17+8+after)
    lines.forEach((line,i)=>{
      fit(i===lines.length-1 ? 25+after : 17)
      box(margin,y+2,3,12,teal);put(line,margin+12,y+13,13,bold);y+=17
    })
    y+=6
  }
  startPage()
  prose(wrap(report.title||kind,span,24,bold),{font:bold,size:24,step:29})
  if(report.subtitle){
    y+=6
    prose(wrap(report.subtitle,span,10),{size:10,step:14.5,color:muted})
  }
  y+=20

  const kpis=(report.kpis||[]).slice(0,4)
  if(kpis.length){
    const column=span/kpis.length, space=column-24
    const cells=kpis.map(item=>{
      const label=wrap(item.label,space,8.6,bold,2)
      const value=number(item.value)
      let size=18
      while(size>11&&wrap(value,space,size,bold,2).length>1)size--
      return {label,size,value:wrap(value,space,size,bold,3),note:item.note?wrap(item.note,space,8.3,regular,3):[]}
    })
    const max=f=>Math.max(...cells.map(f))
    const labels=max(c=>c.label.length)*11, values=max(c=>c.value.length*(c.size+2))
    const notes=max(c=>c.note.length)*11
    const h=27+labels+values+(notes?notes+5:0)
    fit(h)
    box(margin,y,span,h,mint)
    cells.forEach((c,i)=>{
      const x=margin+column*i
      if(i)box(x,y+11,.9,h-22,color('bcdbd6'))
      c.label.forEach((v,j)=>put(v,x+12,y+18+j*11,8.6,bold,muted))
      c.value.forEach((v,j)=>put(v,x+12,y+13+labels+(j+1)*(c.size+2),c.size,bold,teal))
      c.note.forEach((v,j)=>put(v,x+12,y+27+labels+values+j*11,8.3,regular,muted))
    })
    y+=h+21
  }

  const bars=(report.bars||[]).filter(b=>Number.isFinite(b.value)).slice(0,8)
  if(bars.length){
    heading(report.chartTitle||t('Répartition','Distribution'),bars.length*20+7)
    const min=Math.min(0,...bars.map(b=>b.value)),max=Math.max(0,...bars.map(b=>b.value))
    const left=margin+158,length=span-258
    const scale=Math.max(-min,max)||1
    const pos=v=>left+((v/scale-min/scale)/(max/scale-min/scale||1))*length,zero=pos(0)
    y+=3
    for(const bar of bars){
      const neg=bar.value<0, end=pos(bar.value)
      put(single(bar.label,147,9.3),margin,y+11,9.3)
      box(left,y+4,length,8,pale)
      if(end!==zero)box(Math.min(end,zero),y+4,Math.abs(end-zero),8,neg?amber:teal)
      box(zero,y+1,.65,14,muted)
      put(single(number(bar.value),96,9.3,bold),right,y+11,9.3,bold,neg?amber:ink,true)
      y+=20
    }
    y+=15
  }

  for(const section of report.sections||[]){
    const lines=wrap(section.body,span,10.4)
    if(section.heading)heading(section.heading,Math.min(lines.length,2)*15.4)
    prose(lines)
    y+=18
  }

  // Bounded previews. Only the displayed records are measured and typeset.
  function table(name,headers,rows,weights,totalColumns){
    const columns=weights.map(w=>w*span), size=8.5, maxRows=10
    const info=t(
      'Aperçu · '+Math.min(rows.length,maxRows)+' sur '+number(rows.length)+' lignes · '+headers.length+' sur '+totalColumns+' colonnes · Texte long abrégé',
      'Preview · '+Math.min(rows.length,maxRows)+' of '+number(rows.length)+' rows · '+headers.length+' of '+totalColumns+' columns · Long text abbreviated'
    )
    const preview=rows.slice(0,maxRows)
    const numeric=columns.map((_,i)=>preview.some(r=>typeof r[i]==='number')&&preview.every(r=>r[i]==null||typeof r[i]==='number'))
    function prepare(row,head=false){
      const font=head?bold:regular
      const cells=columns.map((width,i)=>wrap(number(row[i])??'—',width-14,size,font,head?2:3))
      return {cells,font,h:Math.max(...cells.map(c=>c.length))*11+11}
    }
    function draw(row,bg,fg){
      box(margin,y,span,row.h,bg)
      let x=margin
      row.cells.forEach((cell,i)=>{
        const anchor=numeric[i]?x+columns[i]-7:x+7
        cell.forEach((v,j)=>put(v,anchor,y+13.5+11*j,size,row.font,fg,numeric[i]))
        x+=columns[i]
      })
      box(margin,y+row.h-.5,span,.5,rule)
      y+=row.h
    }
    const header=prepare(headers,true), body=preview.map(r=>prepare(r))
    function repeat(){
      heading(name,19+header.h+(body[0]?.h||0))
      put(info,margin,y+8.5,8.5,regular,muted)
      y+=17
      draw(header,ink,white)
    }
    repeat()
    body.forEach((row,i)=>{
      if(y+row.h>bottom){startPage();repeat()}
      draw(row,i%2?pale:white,ink)
    })
    y+=21
  }
  if(report.actions?.length){
    const headers=fr?['Action','Responsable','Échéance','Statut']:['Task','Owner','Due date','Status']
    const rows=report.actions.map(a=>[a.task,a.owner,a.due,a.status])
    table(t('Plan d’action','Action plan'),headers,rows,[.46,.21,.17,.16],4)
  }
  if(report.table?.headers.length){
    const {name,headers,rows}=report.table, n=Math.min(report.kind==="compare"?6:5,headers.length)
    table(single(name||t('Données','Data'),span-14,13,bold),headers.slice(0,n),rows,Array(n).fill(1/n),headers.length)
  }
  if(report.sources?.length){
    fit(37)
    box(margin,y,span,.8,rule)
    put('SOURCES',margin,y+16,8.3,bold,teal)
    y+=23
    for(const source of report.sources){
      prose(wrap(source,span,8.8),{size:8.8,step:12.5,color:muted})
      y+=3
    }
  }

  const pages=doc.getPages()
  pages.forEach((current,i)=>{
    page=current
    box(margin,height-52,span,.8,rule)
    logo(margin,height-39,15)
    const label=t('Exporté avec Trace','Exported with Trace')
    const end=margin+21+measure(label,9,bold)
    put(label,margin+21,height-28,9,bold,teal)
    put('↗',end+4,height-28,10,bold,teal)
    put((i+1)+' / '+pages.length,right,height-28,9,bold,muted,true)
    const link=doc.context.obj({
      Type:'Annot',Subtype:'Link',Rect:[margin-3,19,end+18,44],Border:[0,0,0],
      Contents:PDFString.of(url),A:{S:'URI',URI:PDFString.of(url)}
    })
    page.node.addAnnot(doc.context.register(link))
  })
  return new Blob([await doc.save()],{type:'application/pdf'})
}
