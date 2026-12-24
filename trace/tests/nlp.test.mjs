import test from 'node:test';
import assert from 'node:assert/strict';
import { interpret } from '../dist/nlp.mjs';

const examples = {
  appeal: ['recours accepté mais profil toujours suspendu', 'The advertiser is still blocked despite appeal approval'],
  refund: ['montant non remboursé après un retour', 'Approved refund has never arrived'],
  ticket: ['un ticket a été rouvert après sa clôture', 'Cases reopened following resolution'],
  duplicate: ['remboursements en double', 'Users charged twice for one product'],
  delay: ['demandes hors SLA après 36 heures', 'Which responses are overdue?'],
  outlier: ['marchés atypiques et pics d’activité', 'Find volume spikes by region'],
  unknown: ['', 'bonjour !', '1024124978', 'show me the data', 'what is the weather today']
};
for (const [intent, utterances] of Object.entries(examples)) {
  test('NLP / ' + intent, () => {
    for (const text of utterances) {
      const result = interpret(text);
      assert.equal(result.intent, intent, text);
      assert.ok(result.score >= 0 && result.score <= 1);
      assert.ok(result.margin >= 0 && result.margin <= result.score);
    }
  });
}
test('NLP / hours and calendar units', () => {
  for (const [text, expected] of [
    ['plus de deux jours', 48], ['24h', 24], ['5 j', 120],
    ['2.5 days', 60], ['une semaine', 168], ['one hour', 1], ['45 mins', .75],
    ['dans 2 jours ouvrés', null], ['in 5 business days', null],
    ['entre 3 et 5 jours', null], ['24 to 48 hours', null], ['24h ou 48h', null],
    ['24 heures ou un jour', 24], ['find doubles', null]
  ]) assert.equal(interpret(text).hours, expected, text);
});
