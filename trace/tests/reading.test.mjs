import test from 'node:test'
import assert from 'node:assert/strict'
import {runReading} from '../dist/reading.mjs'
import {archiveText,restoreText,snapshot,toText} from '../dist/archive.mjs'
import {input} from '../api/assistant.mjs'

const data=Object.freeze({lang:'en',deep:false,question:'Can we promise a faster turnaround?',proof:'Volume unchanged.',transcript:'Scope · support',history:'Previous exchange.'})
const pair={data,dual:true}
const draft='Check the staffing plan.'
const final='Verify staff availability against the busiest shift before making a commitment.'
const failStage=()=>assert.fail('Unexpected second pass')
const controller=()=>new AbortController()

test('Dual checks run sequentially after explicit selection and reuse the exact reviewed fields',async()=>{
  const {signal}=controller()
  const sequence=[]
  const result=await runReading(pair,signal,()=>sequence.push('review'),async(payload,token)=>{
    assert.equal(token,signal)
    sequence.push(input(payload).model)
    if(!payload.deep){
      assert.equal(payload,data)
      return {answer:draft}
    }
    assert.equal(payload.transcript,data.transcript)
    assert.equal(payload.proof,data.proof)
    assert.deepEqual(Object.values(JSON.parse(payload.history)),[data.history,draft])
    return {answer:final}
  })
  assert.deepEqual(sequence,['@cf/google/gemma-4-26b-a4b-it','review','@cf/openai/gpt-oss-120b'])
  assert.deepEqual([result.dual,result.deep,result.truncated],[true,true,false])
  assert.ok(result.answer.indexOf(final)>=0&&result.answer.indexOf(final)<result.answer.indexOf(draft))
})

test('Standard, in-depth, decision and image requests never trigger implicit retries or a second call',async()=>{
  for(const request of [{data},{data:{...data,deep:true}},{data:{...data,deep:true},review:true},{data:{...data,image:'picture'}}]){
    let count=0
    const reply=await runReading(request,controller().signal,failStage,async payload=>{
      count++
      assert.equal(payload,request.data)
      return {answer:draft}
    })
    assert.deepEqual(reply,{answer:draft,deep:request.data.deep,truncated:false})
    assert.equal(count,1)
  }
  for(const conflict of [{data:{...data,image:'picture'}},{data:{...data,deep:true}},{data,review:true}]){
    let count=0
    await assert.rejects(runReading({...conflict,dual:true},controller().signal,failStage,async()=>{count++}),/incompatible/)
    assert.equal(count,0)
  }
  let calls=0
  await assert.rejects(runReading(pair,controller().signal,failStage,async()=>{calls++;throw Error('minute')}),/minute/)
  assert.equal(calls,1)
})

test('Cancellation before, between or during calls cannot issue another request or publish a stale result',async()=>{
  for(const point of ['before','after-first','between','during-second','late-second']){
    const c=controller()
    const counts={calls:0,stages:0}
    if(point==='before')c.abort()
    await assert.rejects(runReading(pair,c.signal,()=>{
      counts.stages++
      if(point==='between')c.abort()
    },async(d,signal)=>{
      counts.calls++
      if(point==='after-first'&&!d.deep)c.abort()
      if(d.deep&&point==='during-second'){
        const stopped=new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))
        c.abort()
        return stopped
      }
      if(point==='late-second'&&d.deep)c.abort()
      return {answer:d.deep?final:draft}
    }),{name:'AbortError'})
    assert.equal(counts.calls,point==='before'?0:point.endsWith('second')?2:1,point)
    assert.equal(counts.stages,['before','after-first'].includes(point)?0:1,point)
  }
})

test('A truncated or oversized first answer keeps its provenance and never goes to the reviewer',async()=>{
  for(const first of [{answer:draft,truncated:true},{answer:'質'.repeat(7000)}]){
    let calls=0
    const result=await runReading(pair,controller().signal,failStage,async()=>{calls++;return first})
    assert.equal(calls,1)
    assert.equal(result.deep,false)
    assert.equal(result.dual,undefined)
    assert.equal(result.truncated,!!first.truncated)
    assert.ok(result.answer.startsWith(first.answer))
    assert.match(result.answer,/only the Gemma 4 reply/)
  }
})

test('Failure, incomplete response, identical review and missing quota preserve a single attributed first answer',async()=>{
  for(const second of [new Error('minute'),new Error('day'),new Error('unavailable'),{answer:final,truncated:true},{answer:' '+draft+'\n'}]){
    let count=0
    const result=await runReading(pair,controller().signal,()=>{},async d=>{
      count++
      if(!d.deep)return {answer:draft}
      if(second instanceof Error)throw second
      return second
    })
    assert.equal(count,2)
    assert.equal(result.deep,false)
    assert.equal(result.dual,undefined)
    assert.equal(result.truncated,false)
    assert.equal(result.answer.split(draft).length,2)
    assert.match(result.answer,/only the Gemma 4 reply/)
    assert.ok(!result.answer.includes(final))
    assert.doesNotMatch(result.answer,/GPT-OSS/)
  }
})

test('Neither a first pass nor a second opinion can override a guarded local calculation',async()=>{
  const checked={...pair,guarded:true,data:{...data,lang:'fr',proof:'Il en restera 48.'}}
  const valid='Vérifiez les présences.'
  const wrong='Le retard est résorbé en 2 jours.'
  for(const [first,second] of [[valid,wrong],[wrong,valid],[wrong,wrong]]){
    const reply=await runReading(checked,controller().signal,()=>{},async d=>({answer:d.deep?second:first}))
    assert.doesNotMatch(reply.answer,/2 jours/)
    if(second===wrong){
      assert.equal(reply.dual,undefined)
      assert.match(reply.answer,/limites du calcul local/)
    }
    if(first===wrong)assert.match(reply.answer,/écarté le commentaire/)
    if(first===valid||second===valid)assert.ok(reply.answer.includes(valid))
  }
})

test('Archive preserves a successful dual review and does not mislabel a failed review or retain the source',async()=>{
  const turns=[]
  for(const success of [true,false]){
    const reply=await runReading(pair,controller().signal,()=>{},async d=>({answer:d.deep&&success?final:draft}))
    turns.push({...reply,q:data.question,proof:data.proof,online:true,at:Date.now(),src:'raw-private-OCR',history:'private-history'})
  }
  const raw=archiveText([{id:crypto.randomUUID(),title:'Support',updated:turns[1].at,turns}])
  assert.doesNotMatch(raw,/raw-private-OCR|private-history/)
  const [chat]=restoreText(raw)
  assert.deepEqual(chat.turns,turns.map(snapshot))
  assert.equal(chat.turns[0].dual,true)
  assert.equal(chat.turns[1].dual,undefined)
  assert.equal(snapshot({...turns[0],deep:false}).dual,undefined)
  assert.equal(snapshot({...turns[0],online:false}).dual,undefined)
  for(const lang of ['fr','en']){
    assert.match(toText([chat.turns[0]],lang),/Gemma 4 \+ GPT-OSS 120B/)
    assert.doesNotMatch(toText([chat.turns[1]],lang),/GPT-OSS/)
  }
})
