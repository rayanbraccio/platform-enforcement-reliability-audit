// Standalone OOXML export. Only formulas constructed here become <f> cells.
// User text (including strings starting with =, +, - or @) stays an inline string.
const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const site = 'https://trace.nurturingravioli64.chatgpt.site/'
const logo = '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' // Rasterized from icon.svg for compatibility with Excel.

// Pack one part at a time. Large sheets are generated and deflated in blocks.
const encoder = new TextEncoder()
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let b = 0; b < 8; b++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  return value
})

function fields(...values) {
  const view = new DataView(new ArrayBuffer(values.reduce((n,v) => n + (Array.isArray(v) ? 4 : 2), 0)))
  let offset = 0
  for (const value of values) {
    if (Array.isArray(value)) {
      view.setUint32(offset, value[0], true)
      offset += 4
    } else {
      view.setUint16(offset, value, true)
      offset += 2
    }
  }
  return view.buffer
}

async function archive(parts) {
  const files = [], directory = []
  let offset = 0, length = 0
  for (const [path, content] of parts) {
    const name = encoder.encode(path)
    let size = 0, crc = -1, compressed
    try { compressed = new CompressionStream('deflate-raw') } catch { /* ZIP store */ }
    const chunks = []
    const writer = compressed?.writable.getWriter()
    const result = compressed && new Response(compressed.readable).blob()
    const source = typeof content === 'function' ? content() : [content]
    for (const block of source) {
      const bytes = typeof block === 'string' ? encoder.encode(block) : block
      size += bytes.length
      for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8)
      if (writer) await writer.write(bytes)
      else chunks.push(bytes)
    }
    await writer?.close()
    const payload = compressed ? await result : new Blob(chunks)
    // Classic ZIP, ASCII part names, fixed DOS epoch, CRC and sizes in both headers.
    const attrs = [20, 0, compressed ? 8 : 0, 0, 33, [~crc], [payload.size], [size], name.length, 0]
    const entry = fields([0x04034b50], ...attrs)
    const index = fields([0x02014b50], 20, ...attrs, 0, 0, 0, [0], [offset])
    files.push(entry, name, payload)
    directory.push(index, name)
    offset += entry.byteLength + name.length + payload.size
    length += index.byteLength + name.length
  }
  const end = fields([0x06054b50], 0, 0, parts.length, parts.length, [length], [offset], 0)
  return new Blob([...files, ...directory, end], {type:mime})
}

const esc = value => String(value).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '')
  .replaceAll('&', '&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const column = i => (i >= 26 ? column(Math.floor(i/26)-1) : '') + String.fromCharCode(65 + i%26)
const letters = Array.from({length:128}, (_,i) => column(i))
const link = (url, id=1) => `<Relationship Id="rId${id}" Type="${rel}/hyperlink" Target="${url}" TargetMode="External"/>`
const ref = (type, target, id) => `<Relationship Id="rId${id}" Type="${rel}/${type}" Target="${target}"/>`
const relations = body => xml + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${body}</Relationships>`
const drawing = xml + `<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${rel}">
<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>76200</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>66675</xdr:rowOff></xdr:from>
<xdr:ext cx="247650" cy="247650"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="Trace"><a:hlinkClick r:id="rId2"/></xdr:cNvPr><xdr:cNvPicPr/></xdr:nvPicPr>
<xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>
<xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`

function styles() {
  const fonts = [['18191E',11],['3847F9',11,'<b/><u/>'],['60647A',10],['18191E',17,'<b/>'],
    ['FFFFFF',11,'<b/>'],['3847F9',11,'<b/>'],['18191E',11,'<b/>']]
  const colors = ['FFFFFF','F7F8FC','F1F3FE','18191E','3847F9']
  // font, fill, number format, alignment, indent
  const xfs = [
    [0,0], [1,2,0,'left',5], [2,2,0,'right'], [3,2,0,'left'], [2,3,0,'left'],
    [4,5,0,'left'], [4,6,0,'left'], [5,4,0,'left'], [6,4,0,'right'], [6,4,4,'right'],
    [0,2,0,'left'], [0,3,0,'left'], [0,2,164,'right'], [0,3,164,'right'],
    [0,2,4,'right'], [0,3,4,'right'], [0,2,10,'right'], [0,3,10,'right'],
    [5,4,0,'right'], [5,4,4,'right'], [5,4,10,'right'], [5,4,0,'left'],
    [0,2,0,'right'], [0,3,0,'right'], [5,4,1,'right']
  ]
  return xml + `<styleSheet xmlns="${ns}">
<numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>
<fonts count="${fonts.length}">${fonts.map(([color,size,extra='']) => `<font>${extra}<sz val="${size}"/><color rgb="FF${color}"/><name val="Calibri"/></font>`).join('')}</fonts>
<fills count="${colors.length+2}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${colors.map(c=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf fontId="0" fillId="0" borderId="0" numFmtId="0"/></cellStyleXfs>
<cellXfs count="${xfs.length}">${xfs.map(([font,fill,format=0,align='general',indent=1])=>`<xf fontId="${font}" fillId="${fill}" numFmtId="${format}" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1" applyAlignment="1" applyFont="1"><alignment horizontal="${align}" vertical="center" wrapText="1"${align==='general'?'':` indent="${indent}"`}/></xf>`).join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
<dxfs count="2">${[['9B372A','FDEBE7'],['066252','D5F6E8']].map(([fg,bg])=>`<dxf><font><b/><color rgb="FF${fg}"/></font><fill><patternFill><bgColor rgb="FF${bg}"/></patternFill></fill></dxf>`).join('')}</dxfs></styleSheet>`
}

class Formula {
  constructor(expression) { this.expression = expression }
}
const fx = expression => new Formula(expression)
function cell(address,value,style) {
  if ((style===10 || style===11) && Number.isFinite(value)) style += 12
  const prefix = `<c r="${address}" s="${style}"`
  if (value == null || value === '') return prefix + '/>'
  if (value instanceof Formula) return prefix + `><f>${esc(value.expression)}</f></c>`
  if (Number.isFinite(value)) return prefix + `><v>${value}</v></c>`
  const text = String(value).replace(/_(?=x[\da-f]{4}_)/gi, '_x005F_')
  if (String(value).length > 32767) throw new RangeError('Excel · 32 767 caractères maximum par cellule / characters per cell')
  return prefix + ` t="inlineStr"><is><t xml:space="preserve">${esc(text).replaceAll('\r','&#13;')}</t></is></c>`
}

const row = (n,values,style,height=23) =>
  `<row r="${n}" ht="${height}" customHeight="1">${values.map((v,i)=>cell(letters[i]+n,v,Array.isArray(style)?style[i]:style)).join('')}</row>`
const lines = (v,width) => String(v ?? '').split(/\r?\n/).reduce((n,line)=>n+Math.max(1,Math.ceil(line.length / Math.max(4,width * .85-3))),0)
const height = (v,width) => Math.min(405, 9 + 16 * lines(v,width))

function* worksheet(s,ctx) {
  const end = column(s.widths.length-1)
  const merged = []
  const span = (n,start='A',to=end) => { if (start !== to) merged.push(`${start}${n}:${to}${n}`) }
  const width = s.widths.reduce((a,b)=>a+b,0)
  const frozen = s.headers ? 5 : 3
  yield xml + `<worksheet xmlns="${ns}" xmlns:r="${rel}">
<sheetPr><tabColor rgb="FF${s.color || '3847F9'}"/><pageSetUpPr fitToPage="1"/></sheetPr>
<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="${frozen}" topLeftCell="A${frozen+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="23"/>
<cols>${s.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>`
  const branded = s.widths.length > 1
  if (branded) span(1,'B')
  span(2)
  span(3)
  yield row(1,branded?[ctx.brand,ctx.date]:[ctx.brand],[1,2],30)
    + row(2,[s.title],3,Math.min(405, Math.max(35, height(s.title,width*.60)+8)))
    + row(3,[s.note],4,Math.min(405,height(s.note,width)+4))
  yield* s.content(span)
  yield '</sheetData>'
  if (s.headers) yield `<autoFilter ref="A5:${end}${s.last}"/>`
  if (merged.length) yield `<mergeCells count="${merged.length}">${merged.map(r=>`<mergeCell ref="${r}"/>`).join('')}</mergeCells>`
  yield (s.conditions || '') + (s.validation || '') + `<hyperlinks><hyperlink ref="A1" r:id="rId1"/></hyperlinks>
<pageMargins left="0.35" right="0.35" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>
<pageSetup orientation="${width>115?'landscape':'portrait'}" fitToWidth="1" fitToHeight="0" paperSize="9"/>
<drawing r:id="rId2"/></worksheet>`
}

// Keep chat transcripts readable despite Excel's row height and cell length limits.
function* paragraphs(body, width) {
  let part = '', count = 0
  for (const word of String(body ?? '').matchAll(/[^\s]{1,90}|[^\S\n]{1,90}|\n/gu)) {
    if (count + word[0].length > width * 10) {
      yield part
      part = ''
      count = 0
    }
    part += word[0]
    count += word[0] === '\n' ? width : word[0].length
  }
  if (part) yield part
}

const dataBar = (range, show=true) => `<conditionalFormatting sqref="${range}"><cfRule type="dataBar" priority="1"><dataBar showValue="${+show}"><cfvo type="min"/><cfvo type="max"/><color rgb="FF55BAAD"/></dataBar></cfRule></conditionalFormatting>`

function summary(report, t) {
  const { kpis=[], bars=[], sections=[] } = report
  const widths = [35, 29, 49]
  const lineHeight = values => Math.max(...values.map((v,i)=>height(v,widths[i])))
  const sheet = {
    name:t('Synthèse','Summary'), title:report.title, note:report.subtitle, widths, color:'18191E',
    *content(span) {
      let n = 4
      if (kpis.length) {
        yield row(n++,[t('Indicateur','Metric'),t('Valeur','Value'),t('Précisions','Notes')],5)
        for (const {label,value,note} of kpis) {
          const values = [label,value,note]
          const style = 10 + n%2
          yield row(n++,values,[style,8,style],Math.min(405,lineHeight(values)+4))
        }
      }
      if (bars.length) {
        span(n)
        yield row(n++,[report.chartTitle || t('Comparaison','Comparison')],6)
        const start = n
        for (const {label,value} of bars) {
          const style = 10 + n%2
          yield row(n,[label,value,fx('B'+n)],[style,style,10],height(label,widths[0]))
          n++
        }
        sheet.conditions = dataBar(`C${start}:C${n-1}`,false)
      }
      for (const {heading,body} of sections) {
        if (heading) {
          span(n)
          yield row(n++,[heading],5,Math.min(405,height(heading,110)+3))
        }
        for (const part of paragraphs(body,90)) {
          span(n)
          yield row(n++,[part],10,Math.min(405,height(part,102)+8))
        }
      }
    }
  }
  return sheet
}

function provenance(report,t) {
  const src = report.sources || []
  return {
    name:'Sources', title:t('Sources et contexte','Sources and context'), note:report.title,
    widths:[30,85], color:'60647A',
    *content() {
      let n = 4
      if (report.created) yield row(n++,[t('Création du rapport','Report created'),report.created],[7,10])
      if (report.table) yield row(n++,[t('Tableau','Table'),report.table.name],[7,10],height(report.table.name,85))
      yield row(n++,[t('Référence','Reference'),t('Provenance','Source')],5)
      if (!src.length) yield row(n,[null,t('Aucune source renseignée.','No sources provided.')],10)
      for (let i=0;i<src.length;i++) {
        for (const part of paragraphs(src[i],66)) {
          yield row(n++,['#'+(i+1),part],[7,10+i%2],Math.min(405,height(part,79)+5))
        }
      }
    }
  }
}

function table(spec) {
  const {headers, widths, last, totals, values, formats=[]} = spec
  if (!headers.length || headers.length > letters.length || last > 1048576) throw new RangeError('Excel · 1–128 colonnes / columns')
  return {
    ...spec,
    *content(span) {
      if (totals.length < widths.length) span(4,column(totals.length-1))
      yield row(4,totals,totals.map((v,i)=>i%2 ? (spec.decimals ? 9 : 8) : 7),30)
      yield row(5,headers,5,Math.min(405,Math.max(...headers.map((h,i)=>height(h,widths[i]-3)+3))))
      const styles = [0,1].map(parity=>headers.map((_,i)=>{
        const id = formats[i] || 10
        return id < 18 || id === 22 ? id + parity : id
      }))
      let chunk = ''
      for (let r=6;r<=last;r++) {
        const data = values(r)
        let h = 25
        for (let i=0;i<data.length;i++) {
          if (typeof data[i] === 'string') h = Math.max(h,height(data[i],widths[i]))
        }
        chunk += row(r,data,styles[r%2],h)
        if (chunk.length > 131072) {
          yield chunk
          chunk = ''
        }
      }
      if (chunk) yield chunk
    }
  }
}

function dataset(data,t,customRows=0) {
  const {headers,rows} = data
  const widths = headers.map((header,i)=>{
    let w = header.length + 7
    for (let j=0;j<Math.min(300,rows.length);j++) w = Math.max(w,String(rows[j][i] ?? '').length+4)
    return Math.max(i===0 ? 31 : 18,Math.min(46,w))
  })
  const last = 5 + (customRows || rows.length)
  const count = t('Cellules remplies en A','Filled cells in A')
  const visible = rows.length || customRows ? `SUBTOTAL(103,A6:A${last})` : '0'
  return table({
    name:customRows ? t('Tableau','Table') : t('Données','Data'),
    title:data.name, headers,widths,last,
    note:t('Utilisez les flèches pour filtrer les lignes. Le compteur suit les cellules visibles et non vides de la colonne A.',
      'Filter rows using the arrows. The counter tracks visible non-empty cells in column A.'),
    totals:widths.length === 1 ? [fx(`"${count}   ·   "&${visible}`)] : [count,fx(visible)],
    values:r=>rows[r-6] || Array(headers.length).fill(null)
  })
}

function dueDate(raw) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw)
  if (!iso && !local) return raw
  const [year,month,day] = (iso ? iso.slice(1) : local.slice(1).reverse()).map(Number)
  const date = new Date(Date.UTC(year,month-1,day))
  if (year < 1901 || date.getUTCMonth() !== month-1 || date.getUTCDate() !== day) return raw
  return date.getTime()/86400000 + 25569
}

function dropdown(range,options) {
  return `<dataValidations count="1"><dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${range}"><formula1>"${esc(options.join(','))}"</formula1></dataValidation></dataValidations>`
}
const warning = (range,condition) => `<conditionalFormatting sqref="${range}"><cfRule type="expression" dxfId="0" priority="2"><formula>${esc(condition)}</formula></cfRule></conditionalFormatting>`

function tracker(type,count,t,actions=[]) {
  const last = 5 + count
  const base = {last}
  const range = letter => `${letter}6:${letter}${last}`
  const filled = letter => fx(`COUNTA(${range(letter)})`)
  const matching = (letter,term) => fx(`COUNTIF(${range(letter)},"${term}")`)
  const overdue = t('En retard','Overdue')
  const task = t('Tâche','Task'), owner = t('Responsable','Owner')
  switch (type) {
    case 'budget': {
      const remaining = t('Solde','Balance')
      const sum = col => fx(`SUBTOTAL(109,${range(col)})`)
      return table({
        ...base,name:'Budget',title:t('Suivi du budget','Budget tracker'),
        note:t('Saisissez les dépenses dans une même devise. Les totaux suivent les filtres. Un solde négatif signale un dépassement.',
          'Enter expenses in one currency. Totals follow filters. A negative balance indicates an overrun.'),
        headers:t(['Poste','Catégorie','Prévu','Réel',remaining,'Consommé (%)'],['Item','Category','Planned','Actual',remaining,'% used']),
        widths:[34,23,19,19,19,20],formats:[10,10,14,14,19,20],
        totals:[t('Budget prévu','Planned budget'),sum('C'),t('Dépensé','Spent'),sum('D'),remaining,fx('B4-D4')],decimals:true,
        values:r=>[null,null,null,null,
          fx(`IF(COUNT(C${r}:D${r})=0,"",N(C${r})-N(D${r}))`),
          fx(`IF(OR(COUNT(C${r}:D${r})<2,C${r}=0),"",D${r}/C${r})`)],
        conditions:warning(range('E'),'AND(ISNUMBER(E6),E6<0)')
      })
    }
    case 'schedule': {
      const done = t('Terminé','Done')
      const invalid = t('Dates à revoir','Check dates')
      return table({
        ...base,name:t('Planning','Schedule'),title:t('Planning du projet','Project schedule'),
        note:t('Entrez les dates et le pourcentage réalisé, par exemple 40 %. La durée inclut les deux dates. Le statut évolue chaque jour.',
          'Enter dates and completion, for example 40%. Duration includes both dates. Status updates daily.'),
        headers:t([task,owner,'Début','Fin','Jours','Avancement','Statut'],[task,owner,'Start','Finish','Days','Progress','Status']),
        widths:[32,21,17,17,15,19,23],formats:[10,10,12,12,24,16,21],
        totals:[t('Tâches','Tasks'),filled('A'),t('Terminées','Done'),matching('G',done),overdue,matching('G',overdue)],
        values:r=>[null,null,null,null,
          fx(`IF(OR(COUNT(C${r}:D${r})<2,D${r}<C${r}),"",D${r}-C${r}+1)`),null,
          fx(`IF(A${r}="","",IF(E${r}="","${invalid}",IF(F${r}>=1,"${done}",IF(D${r}<TODAY(),"${overdue}",IF(C${r}>TODAY(),"${t('À venir','Upcoming')}","${t('En cours','In progress')}")))))`)],
        conditions:warning(range('G'),`OR(G6="${overdue}",G6="${invalid}")`),
        validation:`<dataValidations count="1"><dataValidation type="decimal" operator="between" allowBlank="1" showErrorMessage="1" sqref="${range('F')}"><formula1>0</formula1><formula2>1</formula2></dataValidation></dataValidations>`
      })
    }
    case 'recruitment': {
      const hired = t('Embauché','Hired'), closed = t('Clôturé','Closed')
      const stages = [...t(['À étudier','Contact','Entretien','Offre'],['Review','Contact','Interview','Offer']),hired,closed]
      return table({
        ...base,name:t('Recrutement','Recruitment'),title:t('Suivi des candidatures','Applicant tracker'),
        note:t('Choisissez une étape et renseignez la date de relance. Les candidatures clôturées ou retenues ne déclenchent plus d’alerte.',
          'Select a stage and enter the follow-up date. Closed and hired applications no longer trigger reminders.'),
        headers:t(['Candidature','Poste',owner,'Étape','Relance','Alerte','Prochaine action'],
          ['Applicant','Position',owner,'Stage','Follow-up','Reminder','Next action']),
        widths:[31,22,18,20,19,22,33],formats:[10,10,10,10,12,21,10],
        totals:[t('Candidatures','Applications'),filled('A'),t('Recrutés','Hired'),matching('D',hired),overdue,matching('F',overdue)],
        values:r=>[null,null,null,null,null,
          fx(`IF(OR(A${r}="",D${r}="${hired}",D${r}="${closed}",NOT(ISNUMBER(E${r}))),"",IF(E${r}<TODAY(),"${overdue}",IF(E${r}=TODAY(),"${t('Aujourd’hui','Today')}","${t('Planifié','Scheduled')}")))`),null],
        conditions:warning(range('F'),`F6="${overdue}"`),validation:dropdown(range('D'),stages)
      })
    }
    case 'kpi': {
      const up = t('Minimum','At least'), down = t('Maximum','At most')
      const ok = t('Atteint','Met'), miss = t('Hors cible','Off target')
      return table({
        ...base,name:'KPI',title:t('Suivi des indicateurs','Performance tracker'),
        note:t('Sélectionnez un minimum à atteindre ou un maximum à respecter. L’écart est positif quand la cible est dépassée dans le bon sens.',
          'Select a minimum to reach or a maximum to stay under. Positive variance indicates better performance than the target.'),
        headers:t(['Indicateur','Période','Condition','Cible','Mesure','Écart favorable','Résultat'],
          ['Metric','Period','Condition','Target','Actual','Favorable gap','Result']),
        widths:[32,18,20,18,17,22,22],formats:[10,10,10,22,22,18,21],
        totals:[t('Indicateurs','Metrics'),filled('A'),t('Atteints','Met'),matching('G',ok),miss,matching('G',miss)],
        values:r=>[null,null,null,null,null,
          fx(`IF(OR(COUNT(D${r}:E${r})<2,AND(C${r}<>"${up}",C${r}<>"${down}")),"",IF(C${r}="${down}",D${r}-E${r},E${r}-D${r}))`),
          fx(`IF(ISNUMBER(F${r}),IF(F${r}>=0,"${ok}","${miss}"),"")`)],
        conditions:warning(range('G'),`G6="${miss}"`),validation:dropdown(range('C'),[up,down])
      })
    }
    case 'actions': {
      const statuses = t(['À faire','En cours','Bloqué','Terminé'],['To do','In progress','Blocked','Done'])
      const done = statuses[3]
      return table({
        ...base,name:'Actions',title:t('Plan d’action','Action plan'),
        note:t('Renseignez une échéance et un statut. Un nombre négatif indique les jours de retard. Les tâches terminées sortent du décompte.',
          'Enter a deadline and status. Negative days indicate overdue tasks. Completed items stop counting down.'),
        headers:t(['Action',owner,'Échéance','Statut','Jours restants','Notes'],['Action',owner,'Due date','Status','Days left','Notes']),
        widths:[44,23,20,21,21,30],formats:[10,10,12,10,24,10],
        totals:['Actions',filled('A'),t('Terminées','Done'),matching('D',done),overdue,matching('E','<0')],
        values:r=>{
          const a = actions[r-6] || {}
          return [a.task,a.owner,dueDate(a.due),a.status,fx(`IF(OR(A${r}="",D${r}="${done}",NOT(ISNUMBER(C${r}))),"",C${r}-TODAY())`),null]
        },
        conditions:warning(range('E'),'AND(ISNUMBER(E6),E6<0)'),validation:dropdown(range('D'),statuses)
      })
    }
    default: throw new TypeError('Excel · modèle inconnu / unknown template')
  }
}

function workbook(sheets,ctx) {
  const links = [], names = [], titles = [], types = []
  const parts = [['_rels/.rels',relations(ref('officeDocument','xl/workbook.xml',1))],
    ['xl/styles.xml',styles()],['xl/media/trace.png',Uint8Array.from(atob(logo),c=>c.charCodeAt(0))]]
  const override = (path,type) => types.push(`<Override PartName="/xl/${path}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`)
  override('workbook.xml','spreadsheetml.sheet.main')
  override('styles.xml','spreadsheetml.styles')
  sheets.forEach((s,i)=>{
    const id = i+1, filename = `sheet${id}.xml`, picture = `drawing${id}.xml`
    names.push(`<sheet name="${esc(s.name)}" sheetId="${id}" r:id="rId${id}"/>`)
    titles.push(`<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${esc(s.name)}'!$1:$${s.headers?5:3}</definedName>`)
    links.push(ref('worksheet','worksheets/'+filename,id))
    override('worksheets/'+filename,'spreadsheetml.worksheet')
    override('drawings/'+picture,'drawing')
    parts.push(
      ['xl/worksheets/'+filename,()=>worksheet(s,ctx)],
      ['xl/worksheets/_rels/'+filename+'.rels',relations(link(ctx.url)+ref('drawing','../drawings/'+picture,2))],
      ['xl/drawings/'+picture,drawing],
      ['xl/drawings/_rels/'+picture+'.rels',relations(ref('image','../media/trace.png',1)+link(ctx.url,2))]
    )
  })
  links.push(ref('styles','styles.xml',sheets.length+1))
  parts.push(
    ['xl/workbook.xml',xml+`<workbook xmlns="${ns}" xmlns:r="${rel}"><bookViews><workbookView/></bookViews>
<sheets>${names.join('')}</sheets><definedNames>${titles.join('')}</definedNames>
<calcPr calcId="0" calcMode="auto" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels',relations(links.join(''))],
    ['[Content_Types].xml',xml+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>
${types.join('')}</Types>`]
  )
  return archive(parts)
}

/** Build an editable report or a blank template, entirely on the user's device. */
export async function excel(report,options={}) {
  const en = report.lang === 'en'
  const t = (fr,english) => en ? english : fr
  const created = new Date(report.created)
  const ctx = {
    url:site+'?lang='+t('fr','en'),brand:t('Exporté avec Trace','Exported with Trace'),
    date:Number.isFinite(+created) ? created.toLocaleDateString(t('fr-FR','en-GB'),{dateStyle:'long'}) : ''
  }
  const count = Math.min(500,Math.max(5,Math.trunc(Number(options.count ?? 30)) || 5))
  const sheets = []
  if (options.template === 'custom') {
    const headers = options.headers?.length ? options.headers : t(['Libellé','Valeur','Notes'],['Item','Value','Notes'])
    sheets.push(dataset({headers,rows:[],name:report.title || t('Tableau personnalisé','Custom table')},t,count))
  } else if (options.template) {
    const sheet=tracker(options.template,count,t)
    if(report.title)sheet.title=report.title
    sheets.push(sheet)
  } else {
    sheets.push(summary(report,t))
    if (report.table?.headers?.length) sheets.push(dataset(report.table,t))
    const actions = report.actions || []
    sheets.push(tracker('actions',Math.max(count,actions.length),t,actions),provenance(report,t))
  }
  return workbook(sheets,ctx)
}
