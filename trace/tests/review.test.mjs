import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cohort,outcome} from '../dist/review.mjs'
import {resource,trelloTable} from '../dist/connections.mjs'
const snapshot=values=>({labels:[['open','open'],['closed','closed'],['?','unknown']],rows:values.map(([id,i],n)=>[id,i,n+2,''])})
test('follow up the original IDs after absence, partial return and reopening',()=>{
 const ids=Array.from({length:18},(_,i)=>'CASE-'+(100+i))
 const a=snapshot(ids.map(id=>[id,0]))
 const b=snapshot(ids.slice(0,16).map((id,i)=>[id,i<12?1:0]))
 const c=cohort([a,b])
 assert.deepEqual([c.total,c.closed,c.open,c.unknown,c.missing],[18,12,4,2,2])
 assert.equal(outcome(c,75).verdict,'uncertain')
 assert.equal(outcome(c,80).verdict,'missed')
 assert.equal(outcome(c,65).verdict,'met')
 const d=snapshot(ids.slice(0,17).map((id,i)=>[id,i>0&&i<12||i===16?1:0]))
 const end=cohort([a,b,d])
 assert.equal(end.missing,1)
 assert.equal(end.closed,12)
 assert.equal(end.rows.at(-1).state,'missing')
 assert.equal(end.rows[0].state,'open')
})
test('duplicate, missing and ambiguous IDs never silently complete work',()=>{
 const count=cohort([snapshot([['A',0],['B',0],['b',0],['',0],['X',0],['X',1]]),snapshot([['A',1],['A',1],['B',2],['Z',1]])])
 assert.deepEqual([count.total,count.skipped,count.closed,count.open,count.unknown,count.missing],[3,3,0,0,3,1])
 assert.equal(outcome(cohort([]),75),null)
})
test('provider URLs are reduced to public IDs only, Trello uses labels and lists',()=>{
 const key='faa8997c50ad49ea815305a24d359ada'
 assert.equal(resource('page','https://notion.so/notes-'+key+'?share=ignored').id,key)
 assert.equal(resource('database','https://example.notion.site/'+key+'?v=secret').id,key)
 assert.throws(()=>resource('page','https://notion.so.example.com/'+key))
 assert.throws(()=>resource('sheets','https://docs.google.com/spreadsheets/d/private/edit'))
 assert.equal(resource('airtable','https://airtable.com/app123456789xyz/tbl123456789xyz/view').table,'tbl123456789xyz')
 const r=trelloTable({lists:[{id:'one',name:'QA'}],cards:[{id:'A',name:'Review',idList:'one',labels:[{name:'Support'}]}]})
 assert.equal(r.rows[0][2],'QA')
 assert.equal(r.rows[0][6],'Support')
})
