import test from 'node:test'
import assert from 'node:assert/strict'
import {comparePolicy,staffing} from '../dist/simulation.mjs'
test('Policy impact is strict, by unique ID, with exclusions and source row numbers',()=>{
 const c=comparePolicy([['001','24',2],['002','24,5',3],['003','48',4],['004','96',5],['X','1',6],['X','2',7],['','1',8],['bad','N/A',9]],48,24)
 assert.deepEqual([c.before,c.after,c.changed,c.excluded,c.eligible],[1,3,2,4,4])
 assert.deepEqual(c.rows[0],['002','24,5','Dans le délai','Hors délai','À relancer',3])
 assert.equal(comparePolicy([['a','90',1]],1,1.5,'min','en').rows[0][4],'Cleared')
 assert.equal(comparePolicy([['a',1,1]],0,24),null)
})
test('Staffing with known throughput includes the residual and actual working days',()=>{
 assert.match(staffing(800,100,5,4,50).facts.join(' '),/200 dossiers/)
 assert.match(staffing(800,0,5,4,null,'en').summary,/40 per person/)
 assert.equal(staffing(800,0,5,0,null),null)
 assert.equal(staffing(800,1.5,5,2,null),null)
})
