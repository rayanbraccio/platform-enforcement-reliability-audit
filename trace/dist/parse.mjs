/** Browser-only, read-only import. No macros, formulas or external links run. */
const MiB = 1024 * 1024;
const MAX_ROWS = 100000, MAX_COLS = 128, MAX_CELLS = 1500000;
const errors = {
  type: ['Choisissez un fichier CSV, TSV ou XLSX.', 'Select a CSV, TSV or XLSX file.'],
  size: ['Le fichier dépasse 12 Mio.', 'The file exceeds 12 MiB.'],
  limit: ['Fichier trop grand. Limites de 100 000 lignes, 128 colonnes et 1,5 million de cellules.', 'File too large. Limits are 100,000 rows, 128 columns and 1.5 million cells.'],
  empty: ['Aucune donnée sous les en-têtes. Vérifiez le fichier.', 'No data below the headers. Check the file.'],
  csv: ['Texte illisible ou guillemets mal fermés. Vérifiez le fichier CSV ou TSV.', 'Unreadable text or mismatched quotes. Check the CSV or TSV.'],
  xlsx: ['Classeur illisible ou protégé. Réenregistrez-le en XLSX ou CSV.', 'Invalid or protected workbook. Save it again as XLSX or CSV.'],
  browser: ['Ce navigateur ne peut pas décompresser le classeur. Utilisez un CSV.', 'This browser cannot decompress the workbook. Use CSV.'],
  archive: ['Classeur trop volumineux une fois décompressé. Exportez la feuille utile en CSV.', 'Workbook too large after decompression. Export the relevant sheet as CSV.']
};

class ImportError extends Error {}

export async function parseFile(file, lang = 'fr') {
  const en = lang.startsWith('en');
  const fail = code => { throw new ImportError(errors[code][+en]); };
  const ctx = {fail, en, remaining: MAX_ROWS, cells: MAX_CELLS};
  const ext = /\.(csv|tsv|xlsx)$/i.exec(file?.name)?.[1].toLowerCase();
  if (!ext) fail('type');
  if (file.size > 12 * MiB) fail('size');
  if (!file.size) fail('empty');
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const tables = ext === 'xlsx'
      ? await workbook(bytes, ctx)
      : [delimited(bytes, file.name.replace(/\.[^.]+$/, ''), ext === 'tsv', ctx)];
    const nonempty = tables.filter(table => table?.rows.length);
    if (!nonempty.length) fail('empty');
    return nonempty;
  } catch (e) {
    if (e instanceof ImportError) throw e;
    fail(ext === 'xlsx' ? 'xlsx' : 'csv');
  }
}

// Only headers are trimmed. Preserve data verbatim, including leading zeroes.
function tableBuilder(name, ctx) {
  let headers = null, width = 0;
  const rows = [];
  let streamRow=0;
  function push(row,line) {
    streamRow++;
    if (row.length > MAX_COLS) ctx.fail('limit');
    if (!row.some(value => value.trim())) return;
    width = Math.max(width, row.length);
    if (!headers) headers = row;
    else {
      if (--ctx.remaining < 0 || (rows.length + 1) * width > ctx.cells) ctx.fail('limit');
      Object.defineProperty(row,'sourceRow',{value:line||streamRow});
      rows.push(row);
    }
  }
  function finish() {
    if (!headers || !rows.length) return null;
    ctx.cells -= width * rows.length;
    const used = new Set();
    for (let i = 0; i < width; i++) {
      const base = headers[i]?.trim() || (ctx.en ? 'Column ' : 'Colonne ') + (i + 1);
      let label = base, n = 1;
      while (used.has(label)) label = base + ' (' + (++n) + ')';
      headers[i] = label;
      used.add(label);
    }
    for (const row of rows) while (row.length < width) row.push('');
    return {name, headers, rows};
  }
  return {push, finish};
}

function delimited(bytes, name, tsv, ctx) {
  let text;
  if (bytes[0] === 255 && bytes[1] === 254) text = new TextDecoder('utf-16le').decode(bytes);
  else if (bytes[0] === 254 && bytes[1] === 255) text = new TextDecoder('utf-16be').decode(bytes);
  else {
    try { text = new TextDecoder('utf-8', {fatal:true}).decode(bytes); }
    catch { text = new TextDecoder('windows-1252').decode(bytes); }
  }
  if (text.includes('\0')) ctx.fail('csv');
  const leading = text.match(/^(?:[ \t]*\r?\n)+/)?.[0] || '';
  text = text.slice(leading.length);
  let line=(leading.match(/\n/g)||[]).length;
  const directive = /^sep=([;,\t|])\r?\n/i.exec(text);
  let delimiter = directive?.[1] || (tsv ? '\t' : '');
  if (directive) {text = text.slice(directive[0].length);line++}
  if (!delimiter) {
    const counts = new Map([[',',0],[';',0],['\t',0],['|',0]]);
    let quoted = false;
    for (const c of text) {
      if (c === '"') quoted = !quoted;
      if (quoted) continue;
      if (c === '\r' || c === '\n') break;
      if (counts.has(c)) counts.set(c, counts.get(c) + 1);
    }
    delimiter = [...counts].sort((a,b) => b[1] - a[1])[0][0];
  }
  const result = tableBuilder(name, ctx);
  let row = [], pos = 0;
  while (pos <= text.length) {
    let value;
    if (text[pos] === '"') {
      const start = ++pos;
      while (pos < text.length) {
        if (text[pos] !== '"') pos++;
        else if (text[pos + 1] === '"') pos += 2;
        else break;
      }
      if (pos >= text.length) ctx.fail('csv');
      value = text.slice(start, pos++).replace(/""/g, '"');
      while (text[pos] === ' ' || (delimiter !== '\t' && text[pos] === '\t')) pos++;
      if (pos < text.length && ![delimiter, '\r', '\n'].includes(text[pos])) ctx.fail('csv');
    } else {
      const start = pos;
      while (pos < text.length && text[pos] !== delimiter && text[pos] !== '\r' && text[pos] !== '\n') pos++;
      value = text.slice(start, pos);
    }
    row.push(value);
    if (row.length > MAX_COLS) ctx.fail('limit');
    if (text[pos] !== delimiter) {
      result.push(row,++line);
      row = [];
      if (text[pos] === '\r' && text[pos + 1] === '\n') pos++;
    }
    pos++;
  }
  return result.finish();
}

// Read only named, internal workbook parts. Check both ZIP declarations and
// streamed output before allocating a DOM. Ignore unrelated media and metadata.
function zip(bytes, fail) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = i => view.getUint16(i, true), u32 = i => view.getUint32(i, true);
  let end = bytes.length - 22;
  const floor = Math.max(0, end - 65535);
  while (end >= floor && (u32(end) !== 0x06054b50 || end + 22 + u16(end+20) !== bytes.length)) end--;
  if (end < floor || u32(end+4) !== 0 || u16(end+10) > 4096) fail('xlsx');
  const index = new Map(), decoder = new TextDecoder('utf-8', {fatal:true});
  let pos = u32(end+16), remaining = 36 * MiB;
  for (let i=0; i<u16(end+10); i++) {
    if (u32(pos) !== 0x02014b50 || pos >= end) fail('xlsx');
    const start = pos + 46, n = u16(pos+28);
    const path = decoder.decode(bytes.subarray(start, start + n));
    if (index.has(path)) fail('xlsx');
    index.set(path, pos);
    pos = start + n + u16(pos+30) + u16(pos+32);
  }
  return async (path, optional=false) => {
    const p = index.get(path);
    if (p === undefined) { if (optional) return null; fail('xlsx'); }
    const offset = u32(p + 42), method = u16(p + 10), length = u32(p + 24);
    if (u16(p + 8) & 1 || u32(offset) !== 0x04034b50 || ![0,8].includes(method)) fail('xlsx');
    const start = offset + 30 + u16(offset + 26) + u16(offset + 28);
    const stop = start + u32(p + 20);
    if (stop > end) fail('xlsx');
    remaining -= length;
    if (remaining < 0 || length > 28 * MiB) fail('archive');
    const compressed = bytes.subarray(start, stop);
    let output = compressed;
    if (method === 8) {
      let inflate;
      try { inflate = new DecompressionStream('deflate-raw'); }
      catch { fail('browser'); }
      const stream = new Blob([compressed]).stream().pipeThrough(inflate).getReader();
      output = new Uint8Array(length);
      let count = 0;
      for (;;) {
        const {done, value} = await stream.read();
        if (done) break;
        if (count + value.length > length) { stream.cancel().catch(()=>{}); fail('archive'); }
        output.set(value, count);
        count += value.length;
      }
      if (count !== length) fail('xlsx');
    }
    if (output.length !== length) fail('xlsx');
    const xml = decoder.decode(output);
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) fail('xlsx');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagNameNS('*', 'parsererror').length) fail('xlsx');
    return doc;
  };
}

const tags = (node,key) => node?.getElementsByTagNameNS('*',key) || [];
const one = (node,key) => tags(node,key)[0];
const rich = node => Array.from(tags(node,'t'), t=>t.parentNode.localName==='rPh'?'':t.textContent).join('');

function dateStyles(styles) {
  const formats = new Map();
  for (const f of tags(styles, 'numFmt')) {
    const pattern = (f.getAttribute('formatCode') || '').toLowerCase()
      .replace(/"[^"]*"|\\.|\[[^\]]*\]|_.|\*./g, '');
    if (/[yd]/.test(pattern)) formats.set(+f.getAttribute('numFmtId'), 'date');
    else if (/[hs]/.test(pattern)) formats.set(+f.getAttribute('numFmtId'), 'time');
  }
  return Array.from(tags(one(styles, 'cellXfs'),'xf'), xf => {
    const id = +xf.getAttribute('numFmtId');
    if (formats.has(id)) return formats.get(id);
    if (id >= 14 && id <= 17 || id === 22 || id >= 27 && id <= 36 || id >= 50 && id <= 58) return 'date';
    if (id >= 18 && id <= 21 || id === 45 || id === 47) return 'time';
    return '';
  });
}

function excelDate(raw, style, epoch1904) {
  const n = Number(raw);
  if (!style || !raw || !Number.isFinite(n) || n < 0 || n >= 2958466) return raw;
  const base = epoch1904 ? Date.UTC(1904,0,1) : Date.UTC(1899,11,n < 60 ? 31 : 30);
  const iso = new Date(base + Math.round(n * 86400000)).toISOString();
  if (style === 'time') return iso.slice(11,19);
  return iso.endsWith('T00:00:00.000Z') ? iso.slice(0,10) : iso.slice(0,19);
}

function sheetTable(doc, name, strings, formats, epoch1904, ctx) {
  const table = tableBuilder(name,ctx);
  const data = one(doc,'sheetData');
  if (!data) return null;
  // Read back Trace workbooks without treating the brand and totals as tabular input.
  const tableFilter = one(doc,'autoFilter')?.getAttribute('ref') || '';
  let branded = false;
  let cells = 0;
  for (const row of data.children) {
    if (row.localName !== 'row') continue;
    const values = [];
    let last = -1;
    for (const cell of row.children) {
      if (cell.localName !== 'c') continue;
      if (++cells > MAX_CELLS) ctx.fail('limit');
      const ref = /^([A-Z]+)\d+$/i.exec(cell.getAttribute('r') || '');
      let col = last + 1;
      if (ref) {
        col = 0;
        for (const c of ref[1].toUpperCase()) col = col * 26 + c.charCodeAt(0) - 64;
        col--;
      }
      last = col;
      const type = cell.getAttribute('t');
      let raw = one(cell, 'v')?.textContent || '';
      if (type === 'inlineStr') raw = rich(one(cell, 'is'));
      else if (type === 's' && raw !== '') {
        raw = strings[Number(raw)];
        if (raw === undefined) ctx.fail('xlsx');
      }
      else if (type === 'b' && raw !== '') raw = raw === '1' ? 'TRUE' : 'FALSE';
      else if (!type || type === 'n') raw = excelDate(raw, formats[+cell.getAttribute('s')],epoch1904);
      if (raw === '') continue;
      if (col >= MAX_COLS) ctx.fail('limit');
      while (values.length < col) values.push('');
      values[col] = raw;
    }
    const line=Number(row.getAttribute('r'));
    if(line===1 && ['Exporté avec Trace','Exported with Trace'].includes(values[0]) && one(doc,'hyperlink')){
      if(!/^A5:/i.test(tableFilter)) return null;
      branded=true;
    }
    if(!branded || line>=5) table.push(values,line);
  }
  return table.finish();
}

async function workbook(bytes, ctx) {
  const part = zip(bytes,ctx.fail);
  const book = await part('xl/workbook.xml');
  const epoch1904 = /^(1|true)$/i.test(one(book, 'workbookPr')?.getAttribute('date1904'));
  const rels = await part('xl/_rels/workbook.xml.rels');
  const targets = new Map();
  for (const r of tags(rels, 'Relationship')) {
    if (!/\/worksheet$/.test(r.getAttribute('Type')) || r.getAttribute('TargetMode') === 'External') continue;
    const target = r.getAttribute('Target') || '';
    const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//,'');
    targets.set(r.getAttribute('Id'),path);
  }
  const strings = Array.from(tags(await part('xl/sharedStrings.xml',true),'si'),rich);
  const formats = dateStyles(await part('xl/styles.xml',true));
  const results = [];
  for (const sheet of tags(book,'sheet')) {
    const rel = sheet.getAttribute('r:id') || Array.from(sheet.attributes).find(a=>a.localName==='id')?.value;
    const path = targets.get(rel);
    if (!path) continue;
    results.push(sheetTable(await part(path),sheet.getAttribute('name'),strings,formats,epoch1904,ctx));
  }
  return results;
}
