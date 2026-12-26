// Parsed sheet contents are immutable for the session. Mapping, active sources
// and order can change without altering the cells or invalidating this check.
const summaries=new WeakMap()
const cellBudget=500_000, textBudget=4_000_000

function columnName(index){
 let name=''
 for(let n=index+1;n>0;n=Math.floor((n-1)/26))name=String.fromCharCode(65+(n-1)%26)+name
 return name
}
function lineOf(row,index){
 return Number.isSafeInteger(row.sourceRow)&&row.sourceRow>0?row.sourceRow:index+2
}
function headerCheck(headers){
 // The importer supplies generic names for blanks and appends " (2)" etc.
 // to repeated labels. These can also be intentional, so suggest a review.
 const seen=new Set(),suspect=[]
 headers.forEach((value,i)=>{
  const name=String(value??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ')
  const original=name.replace(/ \((?:[2-9]|[1-9]\d+)\)$/u,'')
  if(!name||name==='column '+(i+1)||name==='colonne '+(i+1)||seen.has(name)||seen.has(original))suspect.push(columnName(i))
  seen.add(name)
 })
 return suspect
}

export function inspectTable(sheet){
 if(summaries.has(sheet))return summaries.get(sheet)
 const {headers,rows}=sheet
 const result={checked:0,total:rows.length,empty:0,firstEmpty:'',copies:0,firstPair:null,headers:headerCheck(headers)}
 const seen=new Map()
 let remaining=textBudget
 // Keep scanning and allocations bounded, even for expanded spreadsheet text.
 // Stop only between complete rows and report actual coverage in the UI.
 for(let i=0;i<rows.length&&(i+1)*headers.length<=cellBudget;i++){
  const row=rows[i]
  for(const cell of row)remaining-=cell?.length||0
  if(remaining<0)break
  const line=lineOf(row,i)
  for(let j=0;j<headers.length;j++){
   if(!String(row[j]??'').trim()){
    result.empty++
    if(!result.firstEmpty)result.firstEmpty=columnName(j)+line
   }
  }
  // Imported rows are padded arrays of strings. JSON preserves boundaries,
  // leading zeroes, case and whitespace. Never compare across sheets.
  const key=JSON.stringify(row)
  if(seen.has(key)){
   result.copies++
   if(!result.firstPair)result.firstPair=[seen.get(key),line]
  }else seen.set(key,line)
  result.checked++
 }
 summaries.set(sheet,result)
 return result
}

const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')

export function quality(files,t){
 const active=files.filter(f=>f.enabled!==false&&f.rows.length)
 if(!active.length)return ''
 const reports=active.map(inspectTable)
 const num=n=>n.toLocaleString(t('fr-FR','en-GB'))
 const sum=k=>reports.reduce((v,r)=>v+r[k],0)
 const checked=sum('checked'),total=sum('total'),empty=sum('empty'),copies=sum('copies')
 const titles=reports.reduce((v,r)=>v+r.headers.length,0)
 const details=[]
 function example(i){
  if(active.length===1)return ''
  const f=active[i],name=String(f.source||f.name||t('Tableau ','Table ')+(i+1))
  return '<bdi>'+escape(name.length>48?name.slice(0,22)+'…'+name.slice(-21):name)+'</bdi> · '
 }
 function item(label,i,location){
  details.push('<li><strong>'+label+'</strong><span>'+example(i)+location+'</span></li>')
 }
 if(titles){
  const i=reports.findIndex(r=>r.headers.length)
  item(num(titles)+' '+(titles===1?t('titre à vérifier','heading to check'):t('titres à vérifier','headings to check')),i,
   t('Précisez le titre de la colonne ','Check the heading in column ')+reports[i].headers[0]+'.')
 }
 if(empty){
  const i=reports.findIndex(r=>r.empty)
  item(num(empty)+' '+(empty===1?t('cellule vide','blank cell'):t('cellules vides','blank cells')),i,
   t('Vérifiez si ','Check whether ')+reports[i].firstEmpty+t(' doit être renseignée.',' needs a value.'))
 }
 if(copies){
  const i=reports.findIndex(r=>r.copies),[a,b]=reports[i].firstPair
  item(num(copies)+' '+(copies===1?t('ligne répétée','duplicate row'):t('lignes répétées','duplicate rows')),i,
   t('Comparez les lignes ','Compare rows ')+a+t(' et ',' and ')+b+'.')
 }
 const partial=checked<total
 const hint=partial?'<p>'+t('Aperçu limité au début des tableaux. ','Only the first rows were checked. ')+num(checked)+t(' lignes sur ',' of ')+num(total)+t(' examinées.',' rows checked.')+'</p>':''
 const path=details.length||partial?'M12 8v5m0 3v.2':'M7.5 12.5l3 3 6-7'
 const title=t('Vérification locale','Local check')
 const content=details.length?'<ul>'+details.join('')+'</ul>':!checked?'':'<p>'+t('Titres distincts, aucune cellule vide ni ligne répétée.','Distinct headings, no blank cells or duplicate rows.')+'</p>'
 return '<section class="traceQuality'+(details.length||partial?' checkNeeded':'')+'" aria-label="'+title+'"><h3><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="'+path+'"/></svg>'+title+'</h3>'+hint+content+'</section>'
}
