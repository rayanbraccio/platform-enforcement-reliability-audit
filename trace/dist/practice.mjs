import {combine,guess} from './data.mjs'
import {prepare,analyze} from './engine.mjs'

// The three rows shown in the delay tutorial, checked against the real rules.
export function checkDeadlines(h){
 const headers=['ID','Durée en heures']
 const rows=[['A01','18'],['A02','32'],['A03','12']]
 const {cases}=combine([{name:'Exemple',headers,rows,map:guess(headers)}])
 prepare(cases,Date.now())
 const result=analyze(cases,'delay',h)
 return result.data.sort((a,b)=>a.c.primaryIndex-b.c.primaryIndex)
}
