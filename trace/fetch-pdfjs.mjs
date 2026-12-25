// Same-origin PDF reader. Run once from the project root for GitHub installations.
import {createHash} from 'node:crypto'
import {mkdir, writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
const directory='dist/vendor/pdfjs/'
await mkdir(directory,{recursive:true})
for(const [file,hash] of Object.entries({
'pdf.min.mjs':'2221020ea508479dcc1221f36f2731656339230097c69ba1f78802832c0ad685',
'pdf.worker.min.mjs':'51a2fd1ea47f1a9b0814e65e0c336c739c54957795ee774e8f93cb81e8028dd1',
'LICENSE.txt':'0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594'
})){
 const url='https://cdn.jsdelivr.net/npm/pdfjs-dist@5.6.205/'+(file==='LICENSE.txt'?'LICENSE':'build/'+file)
 const data=execFileSync('curl',['--max-time','90','--retry','2','--fail','--silent','--show-error','--location',url],{maxBuffer:6e6})
 if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('Integrity mismatch for '+file)
 await writeFile(directory+file,data)
 console.log('Verified',file)
}
