// Tesseract.js 7.0.0, LSTM. All models and code are served by Trace itself.
// Send the pinned v7 worker its four jobs directly (see src/createWorker.js).
// Keeping the Worker reference lets us cancel even during model initialization.
const base = new URL('./vendor/ocr',import.meta.url).href

async function pixels(file,msg){
  if(!(file instanceof Blob) || !file.size || file.size>12*1024*1024)
    throw Error(msg('Choisissez une image de 12 Mo maximum.','Choose an image up to 12 MB.'))
  const header=String.fromCharCode(...new Uint8Array(await file.slice(0,12).arrayBuffer()))
  if(!(header.startsWith('\x89PNG\r\n\x1a\n')||header.startsWith('\xff\xd8\xff')||
       header.startsWith('RIFF')&&header.slice(8)==='WEBP'))
    throw Error(msg('Utilisez une image PNG, JPG ou WebP.','Use a PNG, JPG or WebP image.'))
  const canvas=document.createElement('canvas'), image=new Image(), url=URL.createObjectURL(file)
  try {
    image.src=url
    await image.decode()
    const {naturalWidth:w,naturalHeight:h}=image
    if(!w||!h||w*h>40000000||Math.max(w,h)>24000) throw Error()
    // Increase the resolution of small screenshots. Bound memory on mobile.
    const s=Math.min(2.5,3400/Math.max(w,h),Math.sqrt(4e6/(w*h)))
    canvas.width=Math.max(1,Math.round(w*s))
    canvas.height=Math.max(1,Math.round(h*s))
    const ctx=canvas.getContext('2d',{alpha:false})
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    const blob=await new Promise(r=>canvas.toBlob(r,'image/png'))
    return new Uint8Array(await blob.arrayBuffer())
  } catch {
    throw Error(msg('Image illisible ou trop grande. Essayez de la recadrer.','Image unreadable or too large. Try cropping it.'))
  } finally {
    URL.revokeObjectURL(url)
    canvas.width=canvas.height=0
  }
}

export async function recognize(file, lang='fr', onProgress=()=>{}, signal=undefined){
  const msg=(f,e)=>lang==='fr'?f:e
  const langs=lang==='fr'?['fra','eng']:['eng','fra']
  const cancelled=()=>new DOMException(msg('Lecture annulée','Reading cancelled'),'AbortError')
  if(signal?.aborted) throw cancelled()
  onProgress(0)
  const image=await pixels(file,msg)
  if(signal?.aborted) throw cancelled()
  onProgress(.05)
  const failure=()=>Error(msg('Lecture locale indisponible. Vérifiez la connexion ou réessayez avec une capture recadrée.','On-device reading unavailable. Check your connection or retry with a cropped screenshot.'))
  let worker, timer, rejectJob, last=.05
  const abort=()=>rejectJob?.(cancelled())
  try{
    worker=new Worker(base+'/worker.min.js')
    signal?.addEventListener('abort',abort,{once:true})
    timer=setTimeout(()=>rejectJob?.(failure()),75000)
    function job(action,payload,start,end){
      return new Promise((resolve,reject)=>{
        rejectJob=reject
        if(signal?.aborted) return abort()
        worker.onerror=worker.onmessageerror=()=>reject(failure())
        worker.onmessage=({data:{status,data,jobId}})=>{
          if(jobId!==action)return
          if(status==='resolve')return resolve(data)
          if(status==='reject')return reject(failure())
          if(status==='progress'&&Number.isFinite(data.progress)){
            last=Math.max(last,Math.min(end,start+(end-start)*data.progress))
            onProgress(last)
          }
        }
        worker.postMessage({workerId:'ocr',jobId:action,action,payload},
          action==='recognize'?[image.buffer]:[])
      })
    }
    await job('load',{options:{lstmOnly:true,corePath:base}},.05,.17)
    await job('loadLanguage',{langs,options:{langPath:base,cacheMethod:'none',gzip:true,lstmOnly:true}},.17,.35)
    await job('initialize',{langs,oem:1,config:{}},.35,.45)
    const data=await job('recognize',{image,options:{user_defined_dpi:'180',preserve_interword_spaces:'1',tessedit_pageseg_mode:'6'},output:{text:true}},.45,.99)
    onProgress(1)
    return {text:(data.text||'').trim(),confidence:Math.max(0,Math.min(100,Number(data.confidence)||0))}
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort',abort)
    worker?.terminate()
  }
}
