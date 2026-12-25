// Run from the Trace root with Node.js >=20 before hosting GitHub source locally.
// The hosted build already includes these pinned, same-origin files.
import {createHash} from 'node:crypto'
import {mkdir, writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
const directory='dist/vendor/ocr/'
await mkdir(directory,{recursive:true})
const src={
'LICENSE-api.txt':'tesseract.js@7.0.0/LICENSE.md',
'LICENSE-core.txt':'tesseract.js-core@7.0.0/LICENSE',
'worker.min.js':'tesseract.js@7.0.0/dist/worker.min.js',
'worker.min.js.LICENSE.txt':'tesseract.js@7.0.0/dist/worker.min.js.LICENSE.txt',
'eng.traineddata.gz':'@tesseract.js-data/eng@1.0.0/4.0.0_best_int/eng.traineddata.gz',
'fra.traineddata.gz':'@tesseract.js-data/fra@1.0.0/4.0.0_best_int/fra.traineddata.gz'
}
for (const [file,hash] of Object.entries({
  "LICENSE-api.txt": "b40930bbcf80744c86c46a12bc9da056641d722716c378f5659b9e555ef833e1",
  "LICENSE-core.txt": "c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08",
  "eng.traineddata.gz": "45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91",
  "fra.traineddata.gz": "d611139672b3752c7097e671e4a1d9209dfd37f2aeb081ef6487fba3351e9255",
  "tesseract-core-lstm.wasm.js": "eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680",
  "tesseract-core-relaxedsimd-lstm.wasm.js": "861a536cf9ef8e63cb644d57bab39c388f37f7d6b6f60024b741c5f6b39a59b3",
  "tesseract-core-simd-lstm.wasm.js": "c58b46a4c796c0b8afccf77591d5b875b6896b45d402bbce8caa6f5362447b38",
  "worker.min.js": "576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d",
  "worker.min.js.LICENSE.txt": "45f54171aeaa1d10c0c1a66f374b7bba1f02472b1487fbe892eec04f840002ac"
})){
  const url='https://cdn.jsdelivr.net/npm/'+(src[file]||'tesseract.js-core@7.0.0/'+file)
  const data=execFileSync('curl',['--max-time','90','--retry','2','--fail','--silent','--show-error','--location',url],{maxBuffer:6e6})
  if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('Integrity mismatch for '+file)
  await writeFile(directory+file,data)
  console.log('Verified',file)
}
