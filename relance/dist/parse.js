/* Local suggestions only. Confirm all fields before saving a follow-up. */
(function () {
  'use strict';

  const months = [
    'janvier janv january jan', 'fevrier fevr february feb', 'mars march mar',
    'avril avr april apr', 'mai may', 'juin june jun', 'juillet juil july jul',
    'aout august aug', 'septembre sept september sep', 'octobre october oct',
    'novembre november nov', 'decembre dec december'
  ];
  const monthNumber = new Map(months.flatMap((list, i) => list.split(' ').map(m => [m, i + 1])));
  const month = [...monthNumber.keys()].join('|');
  const frenchDate = new RegExp(String.raw`\b(\d{1,2})(?:er|st|nd|rd|th)?\s+(${month})\b\.?(?:,?\s+(\d{4})\b)?`, 'g');
  const englishDate = new RegExp(String.raw`\b(${month})\b\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(\d{4})\b)?`, 'g');

  function isoDay(value) {
    return value.toISOString().slice(0, 10);
  }

  function deadline(s, todayISO) {
    const base = new Date(todayISO + 'T00:00:00Z');
    const hasBase = Number.isFinite(base.getTime()) && isoDay(base) === todayISO;
    const dates = new Set();
    let ambiguous = /\b(?:ouvres?|ouvrables?|business days?|working days?|weekends?|week-end|fin (?:de |de la |du )(?:semaine|mois)|end of (?:the |this |next )?(?:week|month)|semaine prochaine|next week|prochains? jours|quelques jours|prochainement|bientot|soon)\b/.test(s)
      || /\b\d{1,2}\s*(?:-|a|au|et|ou|to|and|or)\s*(?:le )?\d{1,2}\b(?![-/])/.test(s.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ''));

    function add(day, m, year) {
      if (!year && !hasBase) { ambiguous = true; return; }
      const y = year ? Number(year) : base.getUTCFullYear() + Number(base.getUTCMonth() >= 10 && m <= 2);
      const value = new Date(Date.UTC(y, m - 1, Number(day)));
      if (value.getUTCFullYear() !== y || value.getUTCMonth() !== m - 1 || value.getUTCDate() !== Number(day)) {
        ambiguous = true;
      } else {
        dates.add(isoDay(value));
      }
    }

    function after(n) {
      if (!hasBase || n > 3650) { ambiguous = true; return; }
      const value = new Date(base);
      value.setUTCDate(value.getUTCDate() + n);
      dates.add(isoDay(value));
    }

    for (const [, y, m, d] of s.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) add(d, +m, y);
    for (const [, d, m, y] of s.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/g)) add(d, +m, y?.length === 2 ? '20' + y : y);
    for (const [, d, m, y] of s.matchAll(frenchDate)) add(d, monthNumber.get(m), y);
    for (const [, m, d, y] of s.matchAll(englishDate)) add(d, monthNumber.get(m), y);
    for (const [word] of s.matchAll(/\b(?:apres[- ]demain|demain|tomorrow|aujourd'hui|today)\b/g)) {
      after(word.startsWith('apres') ? 2 : /demain|tomorrow/.test(word) ? 1 : 0);
    }
    for (const [, n] of s.matchAll(/\b(?:sous|dans|d'ici|within|in)\s+(\d{1,4})\s*(?:jours?(?: calendaires?)?|(?:calendar )?days?)\b/g)) after(+n);
    ambiguous ||= dates.size > 1;
    return { date: ambiguous ? '' : [...dates][0] || '', ambiguous };
  }

  function parseFollowup(text, todayISO) {
    const raw = String(text || '').replace(/\s+/g, ' ').replace(/[’‘]/g, "'").replace(/[–—]/g, '-');
    const s = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const kind = /\b(?:rembours\w*|refund\w*|reimburse\w*|virement)\b/.test(s) ? 'refund'
      : /\b(?:candidat\w*|entretien\w*|recrut\w*|embauche|poste|recruit\w*|interview\w*|application|hiring)\b/.test(s) ? 'job'
      : /\b(?:sav|support|livraison|commande|client\w*|ticket|reclamation|delivery|order|customer|assistance|reparation)\b/.test(s) ? 'service'
      : 'other';
    const refs = new Set();
    for (const [, id] of raw.matchAll(/(?:\b(?:dossier|commande|ticket|réf(?:érence)?|ref(?:erence)?|case|order|request|demande)\b\.?\s*(?:(?:n[°ºo]|numéro|number|id)\.?\s*)?[:#-]?\s*|#)([a-z0-9]+(?:[-_][a-z0-9]+)*)\b/gi)) {
      if (id.length >= 3 && /\d/.test(id)) refs.add(id);
    }
    const amounts = new Set();
    for (const [, unit, number] of raw.matchAll(/([€$£])\s*(\d+(?:[., ]\d{3})*(?:[.,]\d{1,2})?)\b/g)) {
      amounts.add(number + ' ' + unit);
    }
    for (const [, number, unit] of raw.matchAll(/\b(\d+(?:[., ]\d{3})*(?:[.,]\d{1,2})?)\s*(€|euros?\b|eur\b|\$|£|usd\b|gbp\b)/gi)) {
      amounts.add(number + ' ' + (/^eu/i.test(unit) ? '€' : unit.toUpperCase()));
    }
    const only = set => set.size === 1 ? [...set][0] : '';
    return { ...deadline(s, todayISO), ref: only(refs), amount: only(amounts), kind };
  }

  globalThis.parseFollowup = parseFollowup;
  if (typeof module !== 'undefined' && module.exports) module.exports = parseFollowup;
})();
