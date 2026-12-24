import test from 'node:test';
import assert from 'node:assert/strict';
import { combine, HOUR, stateOf, dateValue, numeric, guess } from '../dist/data.mjs';
import { prepare, classify, analyze, scenario, missingFields, csvLine } from '../dist/engine.mjs';
import { isolate } from '../dist/forest.mjs';

const origin=Date.UTC(2026,0,1);
const time=h=>new Date(origin+h*HOUR).toISOString();
const sheet=(columns,rows)=>({map:Object.fromEntries(columns.split(' ').map((f,i)=>[f,i])),rows});
function record(events, decision='Approved', amount=100, age=120){
  const {cases}=combine([sheet('id decision start amount',[['A',decision,time(0),amount]]),
    sheet('id status updated paid paymentId',events.map(row=>['A',...row]))]);
  prepare(cases,origin+age*HOUR);
  return cases[0];
}
function bucket(c,k,h=24){return classify(c,k,h,1).bucket}
test('French amounts and explicit time zones',()=>{
  for(const s of ['1 234,56 €','1.234,56','1,234.56 USD'])assert.equal(numeric(s),1234.56);
  assert.equal(numeric(''),null);
  assert.equal(dateValue('01/01/2026 01:00+0100'),origin);
  assert.equal(dateValue('2025-12-31T23:00:00-01:00'),origin);
  assert.equal(dateValue('29/02/2025'),null);
});
test('secondary payment mapping and required fields',()=>{
  assert.deepEqual(guess(['Dossier','Montant','Timestamp','Payment ID'],true),
    { id:0, paid:1, updated:2, paymentId:3 });
  assert.deepEqual(missingFields([sheet('id start',[])],'appeal'),['decision','status']);
});
test('missing IDs and unmatched rows remain outside the case cohort',()=>{
  const {cases,meta}=combine([sheet('id decision',[['','Approved'],['0007','Approved']]),
    sheet('id status',[['7','Restored'],['0007','Blocked'],[' ','Restored']])]);
  assert.equal(cases.length,1);assert.equal(cases[0].id,'0007');
  assert.equal(meta.missingId,2);assert.equal(meta.unmatched,1);
});
test('split amounts are summed once by transaction, failed attempts ignored',()=>{
  const c=record([['Paid',time(5),'40,25','P1'],['Paid',time(8),'59.75','P2'],
    ['Paid',time(9),'40.25','P1'],['Failed',time(2),100,'P3']]);
  assert.equal(c.paid,100);assert.equal(c.gap,0);
  assert.equal(bucket(c,'refund'),'ok');
});
test('partial payment never stops the clock before full settlement',()=>{
  for(const s of ['Paid','Partial','Partiel','Remboursé']){
    const c=record([[s,time(1),'79,99','P1']]);
    assert.equal(c.gap,20.01);assert.equal(c.elapsed,120);
    assert.equal(bucket(c,'refund',72),'flag');
  }
});
test('an attempted amount cannot confirm a negated or pending payment',()=>{
  for(const s of ['pas remboursé','not yet refunded','no refund issued','not paid',
      'remboursement approuvé','à rembourser','Remboursement en attente']){
    assert.notEqual(stateOf(s),'paid');
    assert.notEqual(bucket(record([[s,time(1),100,'P1']]),'refund'),'ok');
  }
});
test('conflicting payments require manual review',()=>{
  for(const e of [[['Paid',time(1),40],['Paid',time(2),60]],
    [['Paid',time(1),40,'P1'],['Paid',time(2),60,'P1']],
    [['Paid',time(1),101]], [['Paid',time(1),-10]], [['Paid',time(1),'bad']]]){
    assert.equal(bucket(record(e),'refund'),'unknown');
  }
});
test('negated access statuses cannot prove a successful outcome',()=>{
  for(const s of ['non réactivé','not active','pas encore réactivé','non débloqué','not restored']){
    assert.notEqual(stateOf(s),'restored');
    assert.notEqual(bucket(record([[s,time(20)]]),'appeal'),'ok');
  }
});
test('an adverse, missing or contradictory decision never proves a failure to restore',()=>{
  for(const d of ['Rejected','Pending approval','Non validé','Not approved']){
    assert.equal(bucket(record([['Blocked',time(110)]],d),'appeal'),'excluded');
  }
  assert.equal(bucket(record([]),'appeal'),'unknown');
  const {cases}=combine([sheet('id decision status duration',[['A','Rejected','Blocked',50],['A','Approved','Blocked',50]])]);
  prepare(cases,origin);assert.equal(bucket(cases[0],'appeal'),'unknown');
});
test('ambiguous and future events remain inconclusive',()=>{
  for(const events of [[['Blocked',time(4)],['Restored',time(4)]],
    [['Blocked',time(3)],['Restored','']],[['Blocked',time(-1)]],[['Blocked',time(144)]]]){
    assert.equal(bucket(record(events),'appeal'),'unknown');
  }
  assert.equal(bucket(record([['Closed',time(1)],['Reopened',time(144)]]),'ticket'),'unknown');
});
test('late restoration and an ongoing suspension are distinct outcomes',()=>{
  const c=record([['Restored',time(31)],['Blocked',time(3)]]);
  assert.equal(c.elapsed,31);
  assert.equal(bucket(c,'appeal'),'ok');assert.equal(bucket(c,'delay'),'flag');
  assert.equal(bucket(record([['Blocked',time(30)],['Restored',time(7)]]),'appeal'),'excluded');
});
test('only deadlines strictly exceeded are flagged',()=>{
  assert.equal(bucket(record([['Blocked',time(24)]],'Accepted',100,24),'appeal'),'excluded');
  assert.equal(bucket(record([['Blocked',time(24)]],'Accepted',100,24.5),'appeal'),'flag');
});
test('a later open event requires an earlier closure to be a reopening',()=>{
  const e=[['Closed',time(5)],['Open',time(9)]];
  assert.equal(bucket(record(e),'ticket'),'flag');
  assert.equal(bucket(record([['Open',time(9)]]),'ticket'),'excluded');
  assert.equal(bucket(record([...e,['Closed',time(15)]]),'ticket'),'ok');
});
test('unknown and excluded cases stay outside the rate denominator',()=>{
  const cases=[record([['Blocked',time(80)]]),record([['Restored',time(6)]]),
    record([['Blocked',time(80)]],'Rejected'),record([])];
  const result=analyze(cases,'appeal',24);
  assert.deepEqual(result.counts,{flag:1,ok:1,unknown:1,excluded:1});
  assert.equal(result.eligible,2);assert.equal(result.rate,.5);assert.equal(result.segments[0].rate,.5);
});
test('scenario counts match full recalculation at every threshold',()=>{
  const cases=[2,8,24,49,100].map(age=>record([['Blocked',time(age)]],'Accepted',100,age));
  cases.push(record([]),record([['Restored',time(6)]]));
  for (const {time:h,n} of scenario(cases,'appeal',49))assert.equal(n,analyze(cases,'appeal',h).counts.flag);
});
test('exact repeated rows differ from multiple distinct events on one identifier',()=>{
  const {cases}=combine([sheet('id market duration',[['A','FR',1],['A','FR',1],['B','ES',5],['B','FR',5],['C','GB',7]])]);
  assert.deepEqual(cases.map(c=>bucket(c,'duplicate')),['flag','unknown','ok']);
});
test('custom conditions respect missing values',()=>{
  assert.deepEqual([true,false,null].map(custom=>bucket({custom},'custom')),['flag','ok','unknown']);
});
test('CSV export quotes delimiters and formula-like text',()=>{
  assert.equal(csvLine(['A;B','"text"','  =2+2',-12]), '"A;B";"""text""";"\'  =2+2";"-12"');
});
test('forest neutral cases and reproducible scores',()=>{
  for(const m of [[],[[]],[[0],[1]],[[null],[20],[20]]])assert.deepEqual(isolate(m),Array(m.length).fill(.5));
  const [a,b,x]=isolate([[1],[1],[2]]);assert.equal(a,b);assert.ok(Math.abs(x-2**(-1/(1+2/3)))<1e-12);
});
test('outlier cutoff, tied observations and missing metrics',()=>{
  const m=[...Array.from({length:80},()=>[1]),[100],[100],[null]];
  const cases=m.map((_,i)=>({id:String(i)}));
  const cutoff=prepare(cases,origin,m);
  assert.ok(cutoff>=.6);assert.equal(cases[80].score,cases[81].score);
  assert.deepEqual(analyze(cases,'outlier',0).counts,{flag:2,ok:80,unknown:1,excluded:0});
  assert.deepEqual(isolate(m),isolate(m));
});
