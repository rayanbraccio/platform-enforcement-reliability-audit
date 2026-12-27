// Only counts entered by the user belong here. Empty fields must not turn
// into zero observations, including when a saved plan is opened again.
function count(value){
  if(typeof value==='string' && /^\d+$/.test(value.trim()))value=Number(value)
  return Number.isSafeInteger(value)&&value>=0&&value<=1e9 ? value : null
}

// Each working day includes that day's incoming work. Excess capacity cannot
// be carried forward. The bounds keep all intermediate totals below 366e9 + 1.
export function pace(plan){
  if(!plan||!Array.isArray(plan.actual))return {ok:false,code:'invalid'}
  const backlog=count(plan.backlog),arrivals=count(plan.arrivals)
  const processed=count(plan.processed),rate=count(plan.rate),days=count(plan.days)
  if(!days||days>365)return {ok:false,code:'days'}
  if(!backlog||arrivals===null||processed===null||rate===null)return {ok:false,code:'invalid'}
  const elapsed=plan.actual.length,remaining=days-elapsed
  if(remaining<0)return {ok:false,code:'extra',day:days+1}

  const rows=[]
  let stock=backlog
  for(let day=0;day<=days;day++){
    if(day>0&&day<=elapsed){
      const observed=plan.actual[day-1]
      const incoming=count(observed?.arrivals),done=count(observed?.processed)
      if(incoming===null||done===null)return {ok:false,code:'invalid',day}
      const available=stock+incoming
      if(done>available)return {ok:false,code:'impossible',day,available}
      stock=available-done
    }
    rows.push({
      day,
      actual:day<=elapsed?stock:null,
      planned:Math.max(0,backlog+(arrivals-rate)*day),
      projected:day<elapsed?null:Math.max(0,stock+(arrivals-rate)*(day-elapsed))
    })
  }
  const needed=remaining?arrivals+Math.ceil(stock/remaining):null
  return {
    ok:true,backlog,arrivals,processed,days,rate,elapsed,remaining,stock,needed,
    initialNeeded:arrivals+Math.ceil(backlog/days),
    forecast:rows[days].projected,
    baseline:Math.max(0,backlog+(arrivals-processed)*days),
    buffer:remaining?rate-needed:null,
    delta:stock-rows[elapsed].planned,
    rows
  }
}
