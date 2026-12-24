// Synthetic examples authored after the training set and not used for fitting.
// Run with node training/evaluate.mjs. This exercises the shipped JS inference.
import { readFileSync } from 'node:fs';
import { interpret } from '../dist/nlp.mjs';
const dataset = {
  appeal: [
    'Un annonceur est toujours suspendu alors que sa demande a été acceptée',
    'Depuis hier, des recours sont validés mais les profils restent inaccessibles',
    'Pourquoi ces personnes sont-elles encore bannies après leur appel ?',
    'Restriction active malgré un arbitrage favorable',
    'réactivtion des comptes suite à contestation',
    'I can’t log in even though you lifted my suspension',
    'A user won an appeal two days ago and is still banned',
    'Spot missing account unblocks after a reversal',
    'The appeal was accepted 72 hours ago but nothing has changed',
    'Search for reinstatment failures among advertisers'
  ],
  refund: [
    'J’ai retourné un colis et je n’ai récupéré que la moitié du prix',
    'Le support a confirmé 60 € mais seulement 17 € ont été remboursés',
    'Est-ce qu’il manque des versements aux clients ?',
    'Cherche les remboursements qui n’apparaissent pas sur le relevé',
    'remboursements aprobés restés impayés',
    'Which customers are owed the rest of their money?',
    'Warehouse received my return and approved it but I was never credited',
    'Locate approved refunds with no matching payout record',
    'Chase outstanding reimbursements across all orders',
    'Partially refundded amounts'
  ],
  ticket: [
    'Après la fermeture du ticket, le client a signalé le même souci',
    'Signale les demandes rouvertes juste après leur résolution',
    'Dossiers déclarés résolus que le support a dû reprendre',
    'Combien de conversations ont été closes puis reprises ?',
    'Tiquets clôturés sans solution apportée',
    'The operator marked a case as done and the user wrote back',
    'Show conversations mistakenly marked resolved',
    'Our support closed the incident and the next day it reopened',
    'List repeat contacts despite a resolution notice',
    'Ticket reopend following agent reply'
  ],
  delay: [
    'Les demandes ouvertes depuis plus de 72 h',
    'Repère les dossiers pour lesquels le SLA n’a pas été tenu',
    'Le service met-il trop longtemps à répondre ?',
    'Depuis quand nos clients patientent-ils ?',
    'Montre les retards de traitment',
    'Show items languishing in the queue past their deadline',
    'How fast do agents respond to incoming tickets?',
    'Who is waiting more than a week for their first reply?',
    'Identify tickets overdue by two hours',
    'Find late resposes in the service desk'
  ],
  duplicate: [
    'Un même numéro apparaît dans deux enregistrements',
    'Plusieurs débits ont été passés pour le même panier',
    'Trouve des paires de tickets identiques',
    'L’équipe a répété le traitement du même dossier',
    'Détecte les doublonts de remboursement',
    'Find records listed three times under one key',
    'Look for IDs appearing twice in these files',
    'A single order was refunded twice by different employees',
    'Are any customers being billed more than once?',
    'Detect dupplicate transactions in our records'
  ],
  outlier: [
    'Une ville affiche un nombre de dossiers anormalement haut',
    'Quelles anomalies se dégagent sur les six dernières semaines ?',
    'Cherche les marchés avec des hausses suspectes',
    'Quelles données se démarquent de la moyenne ?',
    'Évolution anormale du volme de demandes',
    'Identify surges in activity by region',
    'Which department has anomalous volumes this month?',
    'Which customer segments show extreme variation?',
    'Did any market experience a sudden jump?',
    'Unexpcted spike of incidents in one country'
  ],
  unknown: [
    'Je veux savoir quoi faire de ce tableau',
    'Peux-tu me créer une présentation ?',
    'Calcule le salaire moyen de mes collègues',
    'Quelle est la meilleure offre pour Paris ?',
    'Montre-moi tout ce qui concerne la semaine dernière',
    'Give me your favorite song',
    'Tell me the total revenue for the month',
    'Can you help me with this email?',
    'What is the best day to visit the office?',
    'Export these accounts to another spreadsheet'
  ]
};

const train = new Set(readFileSync(new URL('utterances.txt', import.meta.url), 'utf8')
  .toLowerCase().split(/\r?\n/));
let correct = 0, rejected = 0, count = 0;
for (const [label, examples] of Object.entries(dataset)) {
  let matches = 0;
  for (const text of examples) {
    if (train.has(text.toLowerCase())) throw Error('Repeated item: ' + text);
    const result = interpret(text).intent;
    count++;
    if (label === result) {
      correct++;
      matches++;
    } else {
      console.log('  Expected %s, predicted %s. %s', label, result, text);
      if (result === 'unknown') rejected++;
    }
  }
  console.log('%s %i/%i', label, matches, examples.length);
}
console.log('Overall %i/%i. Supported examples marked unknown: %i.',correct,count,rejected);
