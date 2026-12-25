// From the project root: Node.js 20+, curl, pyftsubset (pip install fonttools==4.61.1).
// Production uses the generated files as local ES modules, with no build-time services.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdir,readFile,writeFile,unlink} from 'node:fs/promises'

const out='dist/vendor/pdf/'
await mkdir(out,{recursive:true})
const files=[
  ['pdf-lib.mjs','pdf-lib@1.17.1/dist/pdf-lib.esm.min.js','72c052d97b4d5d9fa6cdbdcb7ad709f03d4ddb1122390cb3afeba4d88651d969'],
  ['fontkit.mjs','@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js','d8df561b9fba98e24f2e5130e40948809281bbbc55a20c412359f1a0a5eb35a6'],
  ['LICENSE-pdf-lib.txt','pdf-lib@1.17.1/LICENSE.md','f2c9fc00fdb66eb99ac156ba52d734af66d8d309f65753ae809ad34ee2883bcb'],
  ['LICENSE-pako.txt','pako@1.0.11/LICENSE','a04665b3b2de56c66730c1f720f528175739e4104f79073614aa611da1e85539']
]
function verify(data,hash,file){
  if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('Integrity mismatch for '+file)
}
for (const [file,path,hash] of files){
  const raw=execFileSync('curl',['--max-time','90','--retry','2','-fsSL','https://cdn.jsdelivr.net/npm/'+path],{maxBuffer:2e6})
  verify(raw,hash,file)
  // Keep the UMD module private. Remove references to CDN source maps we do not ship.
  const source=raw.toString().replace(/\/\/# sourceMappingURL=.*/g,'')
  await writeFile(out+file,file==='fontkit.mjs'?'const module={exports:{}},exports=module.exports;\n'+source+'\nexport default module.exports\n':source)
}
// @pdf-lib/fontkit declares MIT in its package and README, without a separate LICENSE file.
const mit=await readFile(out+'LICENSE-pdf-lib.txt','utf8')
await writeFile(out+'LICENSE-fontkit.txt','@pdf-lib/fontkit 1.1.1\nhttps://github.com/Hopding/fontkit\n\n'+mit.replace('Copyright (c) 2019 Andrew Dillon','Copyright (c) Devon Govett and Andrew Dillon'))

// Pre-subset the project's OFL Inter files. The short loca table lets Fontkit
// correctly subset each PDF (long loca inputs can yield invisible glyphs).
const fonts=[]
for (const [name,hash] of [
  ['inter','1bd219955b469b74496a2e06efc8f518e430dad24838e3eaf9e1f28c1b3941ee'],
  ['inter-bold','8d87a8f220d94d208cdfd4a794704802d040a9403e360fee09addabe3761c5cd']
]){
  const path='dist/fonts/'+name+'.woff'
  verify(await readFile(path),hash,path)
  const output=out+name+'.woff'
  execFileSync('pyftsubset',[path,'--unicodes=U+0000-052F,U+1E00-2BFF,U+FB00-FB06,U+FFFD','--no-layout-closure','--flavor=woff','--output-file='+output])
  const data=await readFile(output)
  await unlink(output)
  fonts.push(data.toString('base64'))
}
await writeFile(out+'inter.mjs','// Subsets of Inter. See ../../fonts/inter-license.txt.\nexport default '+JSON.stringify(fonts)+'\n')
