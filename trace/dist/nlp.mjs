// Browser inference for the bilingual incident classifier exported by training/train.py.
import model from './model.mjs';

const stop = new Set(model.stop);
function normalize(raw) {
  return String(raw ?? '').slice(0, 4096).toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');
}

function terms(text) {
  const keys = new Set();
  for (const word of text.match(/[a-z]+/g) || []) {
    if (stop.has(word)) continue;
    const token = '^' + word + '$';
    for (const n of [3, 4, 5]) {
      for (let i = 0; i + n <= token.length; i++) keys.add(token.slice(i, i + n));
    }
  }
  return keys;
}

// Time parsing is intentionally separate from classification. Multiple different
// durations or references to a business calendar require user confirmation.
const digits = {
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8,
  neuf: 9, dix: 10, douze: 12, one: 1, two: 2, three: 3, four: 4, five: 5,
  seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12
};
const durationPattern = new RegExp(
  '\\b(\\d+(?:[.,]\\d+)?|' + Object.keys(digits).join('|') +
  ')[\\s-]*(minutes?|mins?|heures?|hours?|hrs?|h|jours?|days?|j|d|semaines?|weeks?)\\b', 'g'
);
const calendar = /\b(?:ouvrees?|ouvres?|ouvrables?|business|working|workdays?|week[ -]?ends?|feries?|hors week|jours? de travail|work hours?|office hours?)\b/
const negation = /\b(?:ne pas|pas (?:de|les?|la)|aucun[e]?|n['’]\w+ pas|ne \w+ pas|do not|don['’]t|ignore[rz]?|exclude|exclure|sauf|except|not (?:the |any )?(?:duplicates?|delays?|refunds?|tickets?))\b/
function duration(text) {
  if (calendar.test(text)||negation.test(text)) return null;
  if (/\b\d+\s*(?:-|–|a|to|ou|or|et|and)\s*\d+\s*(?:h|j|d|week|min|semaine)|[-−]\s*\d+ *(?:h|j|d|week|min|semaine)|\b(?:a|at|avant|before|vers|by) \d+ *h(?:\d+)?\b/.test(text)) return null;
  const options = new Set();
  let invalid = false;
  text=text.replace(/\s+/g,' ').replace(/(\d+ *h(?:eures?|ours?|rs?)?) (?:et|and) (?=\d+ *min)/g,'$1 ')
  text = text.replace(/\b(\d+) *(?:h|heures?|hours?|hrs?) *(\d+) *(?:mins?(?:utes?)?)?\b/g, (_, h, m) => {
    if (+m>=60 || m.length>2 || !+h&&!+m) invalid=true;
    options.add(+h + +m/60);
    return ' ';
  });
  if (invalid) return null;
  for (const [, number, unit] of text.matchAll(durationPattern)) {
    const qty = digits[number] ?? Number(number.replace(',', '.'));
    const scale = /^m/.test(unit) ? 1/60 : /^[dj]/.test(unit) ? 24 : /^[ws]/.test(unit) ? 168 : 1;
    const hours = scale * qty;
    if (hours <= 0 || !Number.isFinite(hours)) return null;
    options.add(hours);
  }
  return options.size === 1 ? [...options][0] : null;
}

export function threshold(raw) {
  if (String(raw).length>4096) return null;
  const text=normalize(raw);
  if (/\b(?:si|sauf|except|unless|if|sinon|otherwise|environ|approximately|around|avant \d+ ?h|au moins|at least|minimum)\b/.test(text))return null;
  const h=duration(text);
  return h && h<=87600 ? h : null;
}

/**
 * Infer one supported diagnostic from a short issue description.
 * score and margin describe the model output, not calibrated correctness.
 * The application should always let the user confirm the proposed check.
 */
export function interpret(input) {
  let text = normalize(input);
  if (negation.test(text)) {
    const positive=text.split(/[,;.!?]|\b(?:mais|but|plutot|instead)\b/).filter(x=>!negation.test(x)&&/\b(?:je veux|affiche|analyse|cherche|montre|check|find|show|i want|look for|les remboursements|les doublons|les retards|les tickets|les recours)\b/.test(x));
    if(positive.length!==1)return {intent:'unknown',score:0,margin:0,hours:null};
    text=positive[0];
  }
  const hours = duration(text);
  if(hours==null&&(calendar.test(text)||durationPattern.test(text)||/\dh\d/.test(text))){
    durationPattern.lastIndex=0;
    return {intent:'unknown',score:0,margin:0,hours:null};
  }
  const sums = model.bias.map(() => 0);
  let squares = 0;
  let known = 0;
  const keys = terms(text);
  for (const key of keys) {
    const weights = model.vocab[key];
    if (!Array.isArray(weights)) continue;
    known += 1;
    squares += weights[0] ** 2;
    for (let j = 0; j < sums.length; j++) sums[j] += weights[0] * weights[j+1];
  }
  if (!squares) return {intent:'unknown',score:0,margin:0,hours};
  const norm = Math.sqrt(squares);
  const logits = sums.map((x, i) => x / norm + model.bias[i]);
  const top = Math.max(...logits);
  const scaled = logits.map(s => Math.exp(s - top));
  const sum = scaled.reduce((a,b) => a+b, 0);
  scaled.sort((a,b) => b-a);
  const score = scaled[0] / sum;
  const margin = (scaled[0] - scaled[1]) / sum;
  const uncertain = score < 0.45 || margin < 0.14 || known < 3 || known/keys.size < 0.2;
  const intent = uncertain ? 'unknown' : model.classes[logits.indexOf(top)];
  return {intent,score,margin,hours};
}
