/* Dates are local calendar labels. Only day arithmetic uses UTC. */
(function (root) {
  'use strict';
  function day(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  }
  const instant = d => new Date(d + 'T12:00:00Z');
  function add(d, n) {
    const t = instant(d);
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0,10);
  }
  const diff = (from,to) => Math.round((instant(to) - instant(from))/86400000);
  const pretty = (date, lang='fr', options={day:'numeric', month:'long',year:'numeric'}) =>
    instant(date).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { ...options, timeZone:'UTC' });
  const next = item => item.mode === 'promise' ? add(item.date,1) : item.date;
  const group = (item,now) => item.closed ? 'closed' : next(item) <= now ? 'due' : 'wait';
  function ordered(items, tab, now) {
    return items.filter(i => group(i,now) === tab).sort((a,b) => tab === 'closed'
      ? b.closed.localeCompare(a.closed)
      : next(a).localeCompare(next(b)) || a.name.localeCompare(b.name,'fr'));
  }
  // An event is appended only after an explicit user action.
  function change(item, action, today, patch = {}) {
    const updated = {...item,...patch};
    if (action === 'close') updated.closed = today;
    if (action === 'reopen') updated.closed = '';
    if (action === 'sent') updated.mode = 'reminder';
    const {date,mode} = updated;
    updated.events = [...(item.events || []), {action,at:today,date,mode}];
    return updated;
  }
  function message(item, lang='fr') {
    const en = lang === 'en';
    const {title, amount, ref, kind} = item;
    const date = pretty(item.date,lang);
    const promised = item.mode === 'promise';
    const reference = ref ? (en ? ' (ref. ' : ' (réf. ') + ref + ')' : '';
    const subject = title + (amount ? ' · ' + amount : '') + reference;
    const job = title.replace(/^(candidature|application)\s*([·:–—-]\s*)?/i,'')
                     .replace(/\s+application$/i,'');
    if (en) {
      let intro = 'I’m following up on “' + subject + '”.';
      let ask = 'Could you let me know where things stand and when I can expect an update?';
      if (kind === 'refund') {
        intro = 'I’m following up on a refund' + (amount ? ' of ' + amount : '') + reference +
          (promised ? ' that was due by ' + date : '') + '.';
        if (!ref && !/^(refund|remboursement)$/i.test(title)) intro += ' This concerns “' + title + '”.';
        ask = 'Could you confirm whether it has been issued and when I should receive it?';
      } else {
        if (kind === 'job') {
          intro = 'I’m following up on my application' + (job ? ' for the ' + job + ' position' : '') + reference + '.';
          ask = 'Is there any news on the next steps in the hiring process?';
        }
        if (promised) intro += ' I was expecting an update by ' + date + '.';
      }
      return 'Hello,\n\n' + intro + ' ' + ask + '\n\nThank you for your time.';
    }
    let intro = 'Je reviens vers vous au sujet de ma demande « ' + subject + ' ».';
    let ask = 'Où en est son traitement et quand puis-je espérer une réponse ?';
    if (kind === 'refund') {
      intro = 'Je reviens vers vous au sujet du remboursement' + (amount ? ' de ' + amount : '') +
        reference + (promised ? ', prévu pour le ' + date : '') + '.';
      if (!ref && !/^(refund|remboursement)$/i.test(title)) intro += ' Il concerne le dossier « ' + title + ' ».';
      ask = 'Pouvez-vous me confirmer si le remboursement a été effectué et quand je devrais le recevoir ?';
    } else {
      if (kind === 'job') {
        intro = 'Je reviens vers vous au sujet de ma candidature' +
          (job ? ' pour le poste « ' + job + ' »' : '') + reference + '.';
        ask = 'Avez-vous des nouvelles concernant les prochaines étapes du recrutement ?';
      }
      if (promised) intro += ' Un retour était prévu pour le ' + date + '.';
    }
    return 'Bonjour,\n\n' + intro + ' ' + ask + '\n\nMerci par avance pour votre retour.';
  }

  // Fold on code point boundaries and escape text before serializing.
  function calendar(item,now,stamp=new Date(),lang='fr') {
    const escape = s => s.replace(/\\/g,'\\\\').replace(/\r\n|\n|\r/g,'\\n').replace(/[,;]/g,'\\$&');
    const fold = line => {
      let out='',length=0;
      for(const ch of line) {
        const size = new TextEncoder().encode(ch).length;
        if(length+size>75) { out += '\r\n '; length=1; }
        out += ch;
        length += size;
      }
      return out;
    };
    const start = next(item) < now ? now : next(item);
    const compact = d=>d.replaceAll('-','');
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Relance//Suivis//FR','BEGIN:VEVENT',
      'UID:'+item.id+'-'+compact(start)+'@relance.local',
      'DTSTAMP:'+stamp.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z',
      'DTSTART;VALUE=DATE:'+compact(start),'DTEND;VALUE=DATE:'+compact(add(start,1)),
      'SUMMARY:'+escape((lang==='fr'?'Relancer ':'Follow up with ')+item.name+' — '+item.title),'TRANSP:TRANSPARENT',
      'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n');
  }
  const api = {day,add,diff,pretty,next,group,ordered,change,message,calendar};
  if(typeof module !== 'undefined') module.exports = api;
  else root.Follow = api;
})(globalThis);
