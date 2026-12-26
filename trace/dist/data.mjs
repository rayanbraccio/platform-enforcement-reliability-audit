// One record per primary ID. No source row is sent to a server.
export const HOUR = 3600000;
export const fields = ['id','decision','status','market','start','end','updated','amount','paid','duration','paymentId'];
export const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const aliases = {
  id:'case id|case|id dossier|id du dossier|dossier|reference|reference dossier|order id|id commande|commande|order number|numero de commande|ticket id|id ticket|ticket|id recours|appeal id|account id|id compte|compte|user id|numero dossier|identifiant|refund id|id|ref|case number|identifiant dossier|numero de dossier',
  decision:'decision|appeal result|appeal status|validation|statut recours|statut du recours|resultat|verdict|recours|approval|approved|outcome|refund approval|result|appeal decision|remboursement approuve|decision recours|statut demande|status decision|approved status',
  status:'status|etat|statut|etat compte|account status|account state|statut compte|statut du compte|etat du compte|statut actuel|current status|current state|etat actuel|payment status|refund status|access|access status|acces|resolution|statut paiement|statut du remboursement|statut remboursement|statut ticket|ticket status|final status|etat final|etat du paiement|state|action|statut final|event|event type|evenement',
  market:'market|marche|pays|country|region|equipe|team|service|group|groupe|segment|site|channel|canal|category|categorie|queue|file|department|zone|locale',
  start:'decision date|date de decision|date decision|approved at|date validation|date approbation|date d approbation|approval date|created at|date creation|date de creation|date ouverture|date d ouverture|ouverture|cree le|date debut|debut|start|start date|opened at|date demande|date du recours|date du remboursement|accepted at|date de validation|date|timestamp|created|opened|submitted at|decision at|requested at|start time|date acceptation|date d acceptation',
  end:'resolved at|resolution date|date resolution|date de resolution|restored at|reinstated at|unblocked at|reactivated at|date reactivation|date de reactivation|date de deblocage|date de retablissement|completed at|date fin|date de fin|date cloture|date de cloture|closed at|closed|closed date|paid at|date paiement|date du paiement|date de remboursement|refund date|date traitement|end date|end|executed at|processed at|refunded at',
  updated:'updated at|updated|status date|last updated|event date|date evenement|date d evenement|date mise a jour|mise a jour|derniere mise a jour|last update|event time|timestamp evenement|event at|date statut|date du statut|observed at',
  amount:'amount|montant|montant attendu|montant approuve|montant demande|montant du remboursement|montant a rembourser|montant initial|expected|expected amount|approved amount|refund amount|order amount|total|amount due|requested amount|valeur',
  paid:'amount paid|paid amount|paid|montant paye|montant rembourse|montant verse|verse|rembourse|actual amount|refunded amount|amount refunded|amount received|montant recu|montant execute|actual refund|payment amount',
  duration:'delay|delai|heures|delai h|delai heures|hours|age hours|wait hours|age h|duree|duree h|duree heures|resolution time hours|duration hours|duration|elapsed hours|elapsed h|duration h|temps de traitement h|delai en heures|duree en heures',
  paymentId:'transaction id|payment id|id paiement|id de paiement|id transaction|identifiant transaction|operation id'
};
export function guess(headers,secondary=false) {
  const hints={};
  const keys=headers.map(h=>normalize(h.replace(/([a-z])([A-Z])/g,'$1 $2')));
  for(const field of fields){
    const choices=aliases[field].split('|');
    const chosen=choices.map(k=>keys.indexOf(k)).find(v=>v>=0);
    if(chosen!=null) hints[field]=chosen;
  }
  if(secondary){
    if(hints.start!=null&&hints.updated==null&&['date','timestamp'].includes(keys[hints.start])){hints.updated=hints.start;delete hints.start}
    if(hints.amount!=null&&hints.paid==null&&['amount','montant','refund amount'].includes(keys[hints.amount])){hints.paid=hints.amount;delete hints.amount}
  }
  return hints;
}
export function numeric(value){
  if(value==null || String(value).trim()==='')return null;
  let str=String(value).trim().replace(/\s|[$€£]/g,'').replace(/^(EUR|USD|GBP)|(EUR|USD|GBP)$/gi,'');
  if(str.includes(',')&&str.includes('.')){
    str=str.lastIndexOf(',')>str.lastIndexOf('.')?str.replaceAll('.',''):str.replaceAll(',','');
  }
  if(!/^-?\d+(?:[,.]\d+)?$/.test(str)) return null;
  const n=Number(str.replace(',','.'));
  return Number.isFinite(n)?n:null;
}
export function dateValue(v){
  if(!v)return null;
  const s=String(v).trim();
  const m=s.match(/^(?:(\d{4})[./-](\d{1,2})[./-](\d{1,2})|(\d{1,2})[./-](\d{1,2})[./-](\d{4}))(?:[T ](\d{1,2}):(\d\d)(?::(\d\d)(?:\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?$/i);
  if(!m)return null;
  const y=+(m[1]||m[6]),mon=+(m[2]||m[5]),d=+(m[3]||m[4]),h=+(m[7]||0),min=+(m[8]||0),sec=+(m[9]||0);
  const ts=Date.UTC(y,mon-1,d,h,min,sec);
  if(new Date(ts).getUTCDate()!==d||mon<1||mon>12||h>23||min>59||sec>59)return null;
  if(m[10]&&m[10].length>1){
    const z=m[10].replace(':','');
    if(+z.slice(1,3)>23||+z.slice(-2)>59)return null;
    return ts-(z[0]==='+'?1:-1)*(+z.slice(1,3)*60+ +z.slice(-2))*60000;
  }
  return ts;
}
const is = (s,re) => re.test(normalize(s));
const positive = s=> is(s,/^(true|yes|oui|1|ok)$|\b(accept\w*|approuv\w*|approv\w*|granted|valide\w*|authorized|autorise\w*|favorable|accepte\w*|upheld appeal|won|accorde\w*|overturned|confirme\w*)\b/);
const negative = s=> is(s,/\b(not|non|pas|no|false|refus\w*|reject\w*|denied|rejet\w*|declin\w*|pending|attente|0)\b/);
export function stateOf(value){
  const key=normalize(value);
  const match=re=>re.test(key);
  if(!key)return '';
  if(match(/\b(not|pas|non|no|never|jamais)\b.*\b(restore\w*|active|reactiv\w*|unblock\w*|debloqu\w*|retabl\w*|resolved|resolu\w*|clotur\w*|clos\w*|ferme|rembours\w*|paye|verse|processed|refund\w*|paid|issued|execute\w*|completed|effectue\w*|traite\w*)\b/))return 'missing';
  if(match(/\b(not|pas|non|no|never|jamais)\b/))return 'unknown';
  if(match(/reopen|rouvert|re ouvert|reouvert|re open/))return 'reopened';
  if(match(/reblocked|re bloque|rebloque|resuspend|re suspend|nouvelle suspension|nouveau blocage|blocked again/))return 'reblock';
  if(match(/failed|echec|echoue|error|erreur|fail|annule|cancelled|canceled|voided|reversed|rejete|refuse/))return 'failed';
  if(match(/unpaid|impaye|unresolved|partial|partiel|missing|incomplete|manquant/))return 'missing';
  if(match(/\b(ouvert\w*|open|pending|waiting|attente|processing|en cours|en traitement|to do|in progress|on hold|en retard|a rembourser)\b/))return 'pending';
  if(match(/\b(unblocked|debloque\w*|unlocked|reactive\w*|reinstated|retabli\w*|restored|reactivated|active|actif|accessible|enabled)\b/))return 'restored';
  if(match(/bloque|blocked|inacti|suspend|suspens|susp[a-z]*ndu|restricted|restric|locked|disabled|banned|desactive|inaccessible/))return 'blocked';
  if(match(/\b(closed|done|resolu\w*|resolved|cloture\w*|ferme\w*|solved|termine\w*)\b/))return 'closed';
  if(match(/\b(refunded|rembourse[e]?s?|effectue[e]?s?|execute[e]?s?|paye[e]?s?|verse[e]?s?|paid|succeeded|completed|success\w*|processed|settled|issued|sent|realise[e]?s?|livre[e]?s?)\b/))return 'paid';
  return 'unknown';
}
const complete=state=>['paid','restored','closed'].includes(state);
export function combine(sheets){
  const records=new Map();
  let missingId=0,unmatched=0,empty=0,rowCount=0;
  sheets.forEach(({rows,map,source,name},si)=>{
    const entries=Object.entries(map).filter(([,n])=>Number.isInteger(n)&&n>=0);
    rows.forEach((row,index)=>{
      rowCount++;
      const o={si,index,line:row.sourceRow??index+2,source:source||name};
      for(const [field,n] of entries) o[field]=String(row[n]??'').trim();
      if(map.id===-1&&sheets.length===1)o.id=String(index+1);
      if(!o.id){missingId++;return}
      if(!records.has(o.id)){
        if(si>0){unmatched++;return}
        records.set(o.id,{id:o.id,rows:[]});
      }
      o.ts=dateValue(o.updated)??dateValue(o.end)??dateValue(o.start);
      o.state=stateOf(o.status);
      records.get(o.id).rows.push(o);
    });
  });
  const cases=[];
  for(const c of records.values()){
    const rows=c.rows;
    const base=rows.filter(x=>x.si===0);
    const same=base.length>1&&new Set(base.map(r=>JSON.stringify(sheets[0].rows[r.index]))).size<base.length;
    const latest=(a,b)=>(a.ts??-Infinity)-(b.ts??-Infinity)||a.si-b.si||a.index-b.index;
    const byTime=rows.slice().sort(latest);
    const primary=base.slice().sort(latest).at(-1);
    const secondary=rows.filter(r=>r.si>0&&r.status);
    const history=secondary.length?secondary:base.filter(r=>r.status);
    const last=history.slice().sort(latest).at(-1);
    const ambiguous=history.length>1&&new Set(history.map(r=>r.state)).size>1&&
      (history.some(r=>r.ts===null)||history.some(r=>r!==last&&r.ts===last.ts&&r.state!==last.state));
    const findValue=field=>primary[field]||byTime.findLast(x=>x[field])?.[field]||'';
    const start=dateValue(findValue('start'));
    const end=dateValue(last?.end||findValue('end'))??(last&&complete(last.state)?dateValue(last.updated):null);
    const paidRows=rows.filter(r=>numeric(r.paid)!=null&&(!r.state||r.state==='paid'||(r.state==='missing'&&is(r.status,/partial|partiel/))));
    const tx=new Map();let inconsistentPayment=false;
    for(const r of paidRows)if(r.paymentId){
      if(tx.has(r.paymentId)&&tx.get(r.paymentId)!==numeric(r.paid))inconsistentPayment=true;
      tx.set(r.paymentId,numeric(r.paid));
    }
    const multiPaid=paidRows.length>1;
    const allTx=multiPaid&&paidRows.every(r=>r.paymentId);
    const paid=allTx?Array.from(tx.values()).reduce((a,b)=>a+b,0):multiPaid?null:numeric(paidRows[0]?.paid);
    const prior=(state)=>last?.ts!=null && byTime.some(r=>r.state===state&&r.ts!==null&&r.ts<last.ts&&(start===null||r.ts>=start));
    const rawDecision=findValue('decision');
    const competing=base.some(r=>r.decision&&rawDecision&&r.decision!==rawDecision&&(r.ts==null||r.ts===primary.ts));
    const dec=competing?'unknown':rawDecision?negative(rawDecision)?'excluded':positive(rawDecision)?'yes':'unknown':'';
    const state=last?.state||'';
    const duration=numeric(findValue('duration'));
    const units=numeric(findValue('amount'));
    const market=findValue('market')||'—';
    cases.push(Object.assign(c,{same,market,start,end,duration,amount:units,paid,dec,state,rawDecision,
      latest:byTime.at(-1)?.ts,primaryIndex:primary.index,status:last?.status||'',hasReblock:state==='reblock'||(state==='blocked'&&prior('restored')),
      reopened:state==='reopened'||(state==='pending'&&(prior('closed')||end!==null)),
      conflict:ambiguous||(last&&start!==null&&last.ts!==null&&last.ts<start),
      payConflict:(multiPaid&&!allTx)||inconsistentPayment,baseCount:base.length,hasSecondary:rows.some(r=>r.si>0),
      decisionMapped:sheets[0].map.decision!=null,
      invalidTime:Boolean((findValue('start')&&start===null)||(findValue('end')&&end===null)||(findValue('duration')&&duration===null)),
      invalidMoney:Boolean((findValue('amount')&&units===null)||rows.some(r=>r.paid&&numeric(r.paid)===null)),
      activity:rows.length
    }));
  }
  return {cases,meta:{missingId,unmatched,rowCount,empty,files:sheets.length}};
}
