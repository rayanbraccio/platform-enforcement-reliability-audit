// Run with Node 20+. This checks decisions on manually transcribed inputs,
// not text extraction, user behaviour, or the time needed to enter a case.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { group } = require('../dist/core.js');

const today = '2027-03-18';

// The fixture CSVs use unquoted fields with no embedded commas or newlines.
function read(name) {
  const csv = fs.readFileSync(path.join(__dirname, name), 'utf8').trimEnd();
  assert(!csv.includes('"'), name + ' needs a full CSV reader');
  const [header, ...lines] = csv.split(/\r?\n/).map(line => line.split(','));
  const rows = new Map();
  for (const fields of lines) {
    assert.equal(fields.length, header.length, name + ': unexpected field count');
    const row = Object.fromEntries(header.map((key, i) => [key, fields[i]]));
    assert(row.id && !rows.has(row.id), name + ': missing or duplicate ID');
    rows.set(row.id, row);
  }
  return rows;
}

const messages = new Map([...read('A.csv'), ...read('B.csv')]);
const cases = read('scenarios.csv');
const answers = read('answers.csv');
const ids = 'A1 A2 A3 A4 A5 A6 B1 B2 B3 B4 B5 B6'.split(' ');
for (const table of [messages, cases, answers]) {
  assert.deepEqual([...table.keys()].sort(), ids);
}

// Verify the dates against the fixed French examples. The date of receipt
// on a closed case is not a new deadline. A personal reminder has one date.
function dateIn(text) {
  const match = text.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return match && [match[3], match[2], match[1]].join('-');
}
for (const [id, row] of cases) {
  const { message_initial, derniere_information } = messages.get(id);
  const closed = derniere_information.includes('Dossier clos');
  const reminder = derniere_information.includes('choisi de relancer');
  const first = dateIn(message_initial) || dateIn(derniere_information);
  const last = closed ? first : dateIn(derniere_information) || first;
  assert.equal(row.original_date, first, id);
  assert.equal(row.current_date, last, id);
  assert.equal(row.mode, reminder ? 'reminder' : 'promise', id);
  assert.equal(row.closed, closed ? '1' : '0', id);
  const { action } = answers.get(id);
  assert(['follow_up', 'wait', 'closed'].includes(action), id);
  assert.equal(action === 'closed', closed, id);
}

// All alternatives honour closure. The third retains the date type but
// ignores revisions, so each comparison isolates a single change.
const methods = {
  'All reminders': row => row.closed === '0' && row.current_date <= today,
  'All promises': row => row.closed === '0' && row.current_date < today,
  'Original dates only': row => row.closed === '0' &&
    (row.mode === 'reminder' ? row.original_date <= today : row.original_date < today),
  'Relance': row => {
    const state = group({
      date: row.current_date, mode: row.mode, closed: row.closed === '1'
    }, today);
    assert(['due', 'wait', 'closed'].includes(state), row.id);
    assert.equal(state === 'closed', row.closed === '1', row.id);
    return state === 'due';
  }
};

function evaluate(shouldFollowUp) {
  const counts = { correctDecisions: 0, correctFollowUps: 0, missed: 0, early: 0, afterClosure: 0 };
  for (const [id, row] of cases) {
    const actual = shouldFollowUp(row);
    const expected = answers.get(id).action;
    if (actual === (expected === 'follow_up')) {
      counts.correctDecisions++;
      if (actual) counts.correctFollowUps++;
    } else if (!actual) counts.missed++;
    else if (expected === 'closed') counts.afterClosure++;
    else counts.early++;
  }
  return counts;
}

const scores = Object.fromEntries(Object.entries(methods).map(([name, fn]) => [name, evaluate(fn)]));
console.table(scores);
assert.equal(scores.Relance.correctDecisions, cases.size, 'Decision regression');
