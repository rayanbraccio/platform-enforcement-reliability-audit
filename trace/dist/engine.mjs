import {HOUR,normalize} from './data.mjs';
import {isolate} from './forest.mjs';

export const intents=['appeal','refund','ticket','delay','duplicate','outlier'];
export const allowedHours=[1,4,8,12,24,48,72,168];
export const suggested=k=>({appeal:24,refund:72,ticket:0,delay:24,duplicate:0,outlier:0,custom:0})[k];
export const hasTime=k=>['appeal','refund','delay'].includes(k);

export function missingFields(sheets,intent){
  const has=k=>sheets.some(s=>s.map[k]!=null);
  const missing=[];
  if(!sheets.length||sheets.some(s=>s.map.id==null))missing.push('id');
  if(['appeal','refund'].includes(intent)&&sheets[0]?.map.decision==null)missing.push('decision');
  if(intent==='appeal'||intent==='ticket')if(!has('status'))missing.push('status');
  if(intent==='refund'&&!has('status')&&!(has('amount')&&has('paid')))missing.push('paid');
  if(hasTime(intent)&&!has('start')&&!has('duration'))missing.push('start');
  return missing;
}
export function prepare(cases,asOf,matrix=null){
  const vars=cases.map((c,i)=>{
    c.gap=c.amount!=null&&c.paid!=null?Math.round((c.amount-c.paid)*100)/100:null;
    const finish=c.gap>0?asOf:(c.end??asOf);
    c.elapsed=c.duration??(c.start!=null?(finish-c.start)/HOUR:null);
    c.badTime=Boolean(c.invalidTime||c.elapsed<0||c.end>asOf||c.start>asOf||c.latest>asOf||
      (c.start!=null&&c.end!=null&&c.end<c.start));
    c.values=matrix?matrix[i]:[c.badTime?null:c.elapsed,c.amount,c.paid,c.activity,c.gap];
    c.noMetric=matrix?!c.values.some(Number.isFinite):(c.elapsed==null&&c.amount==null&&c.paid==null);
    return c.values;
  });
  const forest=isolate(vars);
  const ranked=forest.filter((_,i)=>!cases[i].noMetric).sort((a,b)=>b-a);
  const threshold=Math.max(.6,ranked[Math.max(0,Math.ceil(ranked.length*.05)-1)]??1);
  for(let i=0;i<cases.length;i++){
    const c=cases[i];c.score=forest[i];c.unusual=!c.noMetric&&c.score>=threshold;
  }
  return threshold;
}
// Reasons are exclusive. Unknown is neither a failure nor a successful outcome.
export function classify(c,k,h,size){
  const ok=reason=>({bucket:'ok',reason});
  const flag=reason=>({bucket:'flag',reason});
  const unknown=reason=>({bucket:'unknown',reason});
  const skip=reason=>({bucket:'excluded',reason});
  if(k==='custom')return c.custom==null?unknown('nodata'):c.custom?flag('match'):ok('other');
  if(k==='duplicate')return c.same?flag('repeat'):c.baseCount>1?unknown('multi'):ok('unique');
  if(k==='outlier'){
    if(size<12)return unknown('small');
    if(c.noMetric)return unknown('nodata');
    return c.unusual?flag('atypical'):ok('normal');
  }
  if(['appeal','refund'].includes(k)){
    if(c.dec==='excluded')return skip('rejected');
    if(c.dec!=='yes')return unknown('noDecision');
  }
  if(c.conflict)return unknown('conflict');
  if(c.badTime)return unknown('invalid');
  if(k==='ticket'){
    if(c.reopened)return flag('reopened');
    if(c.state==='closed')return ok('closed');
    if(c.state==='pending')return skip('neverClosed');
    return unknown('status');
  }
  if(k==='appeal'&&c.hasReblock)return skip('reblock');
  if(k==='refund'&&(c.payConflict||c.invalidMoney||c.amount<0||c.paid<0))return unknown('money');
  if(k==='delay'){
    if(c.elapsed==null)return unknown('noTime');
    if(c.duration==null&&c.end==null&&!['blocked','pending','missing','reopened','failed'].includes(c.state))return unknown('noEnd');
    return c.elapsed>h?flag('late'):ok('inTime');
  }
  if(k==='appeal'&&c.state==='restored')return ok('restored');
  if(k==='refund'){
    if(c.gap!=null&&c.gap===0)return ['missing','failed','pending'].includes(c.state)?unknown('money'):ok('refunded');
    if(c.gap!=null&&c.gap<0)return unknown('extra');
    if(c.gap==null&&c.state==='paid')return ok('recorded');
  }
  const short=k==='refund'&&c.gap>0;
  if(!short&&!(k==='appeal'?['blocked','pending','missing','failed']:['pending','failed','missing']).includes(c.state))return unknown('status');
  if(c.elapsed==null)return unknown('noTime');
  if(c.elapsed<=h)return skip('within');
  return flag(short?'partial':k==='appeal'?'blocked':c.state==='failed'?'failed':'unpaid');
}
export function analyze(cases,k,h){
  const counts={flag:0,unknown:0,ok:0,excluded:0};
  const markets=new Map(), reasons=new Map();
  const data=cases.map(c=>{
    const {bucket,reason}=classify(c,k,h,cases.length);
    counts[bucket]++;
    reasons.set(reason,(reasons.get(reason)||0)+1);
    if(!markets.has(c.market))markets.set(c.market,{label:c.market,total:0,flag:0,unknown:0,excluded:0,ok:0});
    const m=markets.get(c.market);m[bucket]++;m.total++;
    return {c,bucket,reason};
  });
  const eligible=counts.flag+counts.ok;
  const segments=[...markets.values()].map(m=>({...m,base:m.flag+m.ok,rate:m.flag/(m.flag+m.ok||1)})).sort((a,b)=>b.flag-a.flag||b.total-a.total);
  data.sort((a,b)=>k==='outlier'?b.c.score-a.c.score:(b.c.elapsed??-1)-(a.c.elapsed??-1)||b.c.score-a.c.score);
  return {counts,eligible,segments,reasons,data,rate:counts.flag/(eligible||1)};
}
export function scenario(cases,k,hours) {
  const ticks=Array.from(new Set([0,8,12,24,48,72,168,hours])).sort((a,b)=>a-b);
  const eligible=cases.filter(x=>classify(x,k,0,cases.length).bucket==='flag');
  return ticks.map(time=>({time,n:eligible.reduce((count,c)=>count+Number(c.elapsed>time),0)}));
}
export function lookForMarkets(question,markets){
  const s=' '+normalize(question)+' ';
  const synonyms={italie:['italy','italia'],france:['france'],espagne:['spain','espana'],allemagne:['germany','deutschland'],belgique:['belgium'],'pays bas':['netherlands']};
  const found=markets.filter(m=>{
    const word=normalize(m);
    return word.length>1&&[word,...(Object.hasOwn(synonyms,word)?synonyms[word]:[])].some(n=>s.includes(' '+n+' '));
  });
  return found.length===1?found[0]:'';
}
export function csvLine(row){
  return row.map(value=>{
    let s=String(value??'');
    if(typeof value==='string'&&/^[\s\u0000-\u001f]*[=+@-]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }).join(';');
}
