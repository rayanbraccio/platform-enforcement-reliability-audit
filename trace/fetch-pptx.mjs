// Download during the build only. Trace has no dependency on a CDN at runtime.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdir, writeFile} from 'node:fs/promises'
const dir = 'dist/vendor/pptx/'
await mkdir(dir, {recursive:true})
const files = [
  ['LICENSE-pptxgenjs.txt','pptxgenjs@4.0.1/LICENSE','7a2bfe96150786ed1908b8e63f98ebab88875c1e79e28faff6649e0f11f77e52'],
  ['LICENSE-jszip.txt','jszip@3.10.1/LICENSE.markdown','566c953c6090b1218ca6217dd7359d45dde46581968586dc607d59a78af6a9c4'],
  ['pptxgen.mjs','pptxgenjs@4.0.1/dist/pptxgen.bundle.js','4fb9eac5cfefb213e2d8743c2b7151025f31bfb3f834c73c12062916daa0f3f8']
]
for (const [file,src,digest] of files) {
  const data = execFileSync('curl',['--max-time','90','--retry','2','--fail','--silent','--show-error','--location',
    'https://cdn.jsdelivr.net/npm/'+src], {maxBuffer:2e6})
  if (createHash('sha256').update(data).digest('hex')!==digest) throw Error('Integrity mismatch for '+file)
  let code = data.toString('utf8')
  if (file.endsWith('.mjs')) {
    // PptxGenJS 4.0.1 writes a blank for zero in a chart's embedded workbook.
    const empty='c[e].values[t]||""'
    if (code.split(empty).length!==3) throw Error('Unexpected PowerPoint bundle')
    // Scope the UMD bundle to the module, keeping JSZip private to the export tools.
    code = 'let regeneratorRuntime\nconst exports={}, module={exports}\n'+code
      .replaceAll(empty,'c[e].values[t]??""')
      .replace('})(JSZip);','})(module.exports);')
      .replace('//# sourceMappingURL=pptxgen.bundle.js.map','export const JSZip=module.exports\nexport default PptxGenJS')
  }
  await writeFile(dir+file,code)
  console.log('Verified',file)
}
