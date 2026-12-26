import test from 'node:test'
import assert from 'node:assert/strict'
import {checkDeadlines} from '../dist/practice.mjs'
test('the first review uses strict deadlines, stable source rows and isolated data',()=>{
 const ids=h=>checkDeadlines(h).filter(r=>r.bucket==='flag').map(r=>r.c.id)
 assert.deepEqual(ids(12),['A01','A02'])
 assert.deepEqual(ids(24),['A02'])
 assert.deepEqual(ids(32),[])
 const first=checkDeadlines(24)
 assert.equal(first[1].c.rows[0].line,3)
 first[1].c.duration=1
 assert.equal(checkDeadlines(24)[1].c.elapsed,32)
})
