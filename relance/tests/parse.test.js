const test = require('node:test');
const assert = require('node:assert/strict');
const parse = require('../dist/parse.js');
const received = '2026-12-24';

test('extract a refund, reference and deadline from one message', () => {
  const message = 'Votre demande de remboursement de 89 € (dossier SAV-4821) est acceptée. Vous recevrez le virement au plus tard le 18 mars 2027.';
  assert.deepEqual(parse(message, received), {
    date: '2027-03-18', ref: 'SAV-4821', amount: '89 €', kind: 'refund', ambiguous: false
  });
});

test('accept French dates, ISO, English names and DD/MM numeric format', () => {
  const examples = {
    'le 1er février 2027': '2027-02-01',
    'avant le 13 déc. 2026': '2026-12-13',
    'le 12 janvier': '2027-01-12',
    'le 24/12/26': '2026-12-24',
    '15/01/2027': '2027-01-15',
    'le 5/1': '2027-01-05',
    '2028-02-29': '2028-02-29',
    'March 18th, 2027': '2027-03-18',
    'by 18 March 2027': '2027-03-18',
    'demain, le 25 décembre': '2026-12-25'
  };
  for (const [s, date] of Object.entries(examples)) assert.equal(parse(s, received).date, date, s);
});

test('relative dates are based on the supplied receipt day', () => {
  const examples = {
    'Demain': '2026-12-25', 'après-demain': '2026-12-26', 'dans 10 jours': '2027-01-03',
    'sous 2 jours calendaires': '2026-12-26', 'd’ici 7 jours': '2026-12-31',
    'within 8 calendar days': '2027-01-01', 'tomorrow': '2026-12-25'
  };
  for (const [s, date] of Object.entries(examples)) assert.equal(parse(s, received).date, date, s);
  assert.equal(parse('dans 2 jours', '2028-02-28').date, '2028-03-01');
});

test('avoid choosing a deadline for ranges, conflicting or invalid dates', () => {
  for (const s of [
    'sous 5 jours ouvrés', 'dans 3 jours ouvrables', 'within 5 business days',
    'en fin de semaine', 'd’ici la fin du mois', 'la semaine prochaine', 'sous 5 à 7 jours',
    'du 9 au 12 janvier', 'le 14 ou le 15 février 2027', 'demain ou le 15 mars 2027',
    '31 avril 2027', '2027-02-29', '31/13/26'
  ]) {
    const { date, ambiguous } = parse(s, received);
    assert.deepEqual({ date, ambiguous }, { date: '', ambiguous: true }, s);
  }
  assert.equal(parse('demain', 'invalid').ambiguous, true);
});

test('extract references and currency, avoid choosing between competing values', () => {
  const s = 'Votre commande n° 02458 a été expédiée. Total 1 234,50 euros.';
  assert.deepEqual(parse(s, received), {
    ref: '02458', amount: '1 234,50 €', date: '', ambiguous: false, kind: 'service'
  });
  assert.equal(parse('Refund of $48.50 for ticket #ABC-450.', received).amount, '48.50 $');
  assert.equal(parse('Réf. : XY-789', received).ref, 'XY-789');
  assert.equal(parse('12 € ou 14 € ?', received).amount, '');
  assert.equal(parse('Dossier AB-111, commande XZ-222', received).ref, '');
});

test('suggest a category without inventing fields', () => {
  assert.equal(parse('Votre candidature a été reçue.', received).kind, 'job');
  assert.equal(parse('Job interview feedback', received).kind, 'job');
  assert.deepEqual(parse('', received), {
    date: '', ref: '', amount: '', kind: 'other', ambiguous: false
  });
});
