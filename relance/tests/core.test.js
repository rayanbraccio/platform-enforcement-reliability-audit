const assert = require('node:assert/strict');
const test = require('node:test');
const {add, diff, next, group, ordered, change, message, calendar}=require('../dist/core.js');

const now = '2026-12-24';
const base = {id:'sample1',name:'Maison Atlas',kind:'refund',title:'Retour de commande',
  amount:'89 €',ref:'SAV-4821',date:now,mode:'promise'};
test('same-day deadline and personal reminder have different meanings',()=>{
  assert.equal(group(base,now),'wait');
  assert.equal(group({...base,mode:'reminder'},now),'due');
  assert.equal(group(base,add(now,1)),'due');
});
test('a later promise retains the original event and reorders cases',()=>{
  const past=change({...base,date:'2026-12-19'},'create','2026-12-17');
  const moved=change(past,'update',now,{date:'2027-01-03'});
  assert.equal(past.events.length,1);
  assert.deepEqual(moved.events.map(x=>x.date),['2026-12-19','2027-01-03']);
  assert.deepEqual(ordered([moved,past,base],'due',now),[past]);
  assert.deepEqual(ordered([moved,past,base],'wait',now),[base,moved]);
});
test('closure suspends reminders and reopening restores the date',()=>{
  const closed=change(base,'close',now);
  assert.equal(group(closed,'2027-01-01'),'closed');
  assert.equal(group(change(closed,'reopen','2027-01-01'),'2027-01-01'),'due');
});
test('a follow-up creates a reminder without attributing a new promise',()=>{
  const sent=change(base,'sent',now,{date:add(now,7)});
  assert.equal(next(sent),'2026-12-31');
  assert.doesNotMatch(message(sent,'fr'),/prévu/);
  assert.doesNotMatch(message(sent,'en'),/due by/);
});
test('calendar arithmetic handles DST, leap years, weekends and New Year',()=>{
  assert.equal(add('2028-02-28',1),'2028-02-29');
  assert.equal(add('2026-03-29',1),'2026-03-30');
  assert.equal(add('2026-12-31',1),'2027-01-01');
  assert.equal(diff('2026-10-24','2026-10-26'),2);
  assert.equal(next({...base,date:'2027-01-01'}),'2027-01-02');
});
test('draft includes reference, amount and latest deadline',()=>{
  for (const language of ['fr','en']) {
    const body=message(base,language);
    for(const text of ['89 €','SAV-4821','24','2026'])assert.ok(body.includes(text));
  }
  assert.match(message({...base,kind:'job',title:'Candidature · Analyst'},'en'),/Analyst position/);
});
test('all-day event uses the follow-up date, escapes user text and folds UTF-8 lines',()=>{
  const ics=calendar({...base,name:'é'.repeat(65)+'\nEND:VEVENT,;'},now);
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261225'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20261226'));
  assert.ok(!ics.includes(base.ref));
  assert.equal(ics.split('\r\nEND:VEVENT').length,2);
  for(const line of ics.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75);
  assert.ok(calendar({...base,date:'2020-06-02'},now).includes('DTSTART;VALUE=DATE:20261224'));
});
