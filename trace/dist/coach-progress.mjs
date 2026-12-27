// One read of the current screen. 3 means a result can be reviewed, never
// that it is correct, saved, sent or accepted by the user.
const simulations=['sim-tab:capacity','sim-tab:mix','sim-tab:target','sim-tab:policy']
const hidden='[hidden],[inert],[aria-hidden="true"],details:not([open])'
function visible(root,selector){
 const el=root?.querySelector(selector)
 return el&&!el.closest(hidden)?el:null
}

// Only inspect presence, never the entered text. The form builders put
// placeholders (including empty ones) on each editable text field.
function started(root,selector){
 return Array.from(root.querySelectorAll(selector)).some(field=>
  !field.closest(hidden)&&(typeof field.textLength==='number'
   ?field.textLength>0:field.matches('[placeholder]:not(:placeholder-shown)')))
}

function simulationStep(action,main){
 if(!visible(main,`.simNav [data-act="${action}"][aria-pressed="true"]`))return 0
 const form=visible(main,'#simForm')
 if(!form)return 0
 // A failed import can leave the preceding simulation displayed.
 if(!visible(form,'#simIssue:not(:empty)')&&visible(main,'#simResult .simSummary')&&
    visible(main,'#simResult [data-act="sim-export"]:enabled'))return 3
 return visible(form,'select[name="col0"],input[name="approved"]:checked')||
  started(form,'input[name][placeholder],textarea[name][placeholder]')?2:1
}

function tableStep(action,dialog){
 const tool=visible(dialog,'.rcTool')
 if(!tool)return 0
 // Both tools use the same import panel. Before import the comparison
 // offers a sample, and the dashboard has an empty controls container.
 const compare=action==='compare-files'
 const controls=compare?'#controls .rcSample,#controls .rcSelected,#controls #runCompare':'#controls:empty,#controls #group0'
 if(!visible(tool,controls))return 0
 const editing=visible(tool,'#rcPaste[aria-expanded="true"],#toolFiles:disabled,#toolError:not(:empty)')
 const result=compare?'#rcVerdict .rcRate':'#insights .toolBar'
 if(!editing&&visible(tool,result)&&visible(tool,'#insights #output:enabled'))return 3
 return editing||visible(tool,'#controls .rcSelected,#controls .toolSource')?2:1
}

function taskStep(action,dialog){
 switch(action){
  case 'checks':
   if(visible(dialog,'[data-act^="use:"]'))return 2
   return visible(dialog,'.checkList')?1:0
  case 'compare-files':case 'dashboard':return tableStep(action,dialog)
  case 'documents':return visible(dialog,'#doc-picker')?2:0
  case 'projects':
   if(visible(dialog,'#createShare .sharePreview,.shareLine [data-act^="pj-link:"]'))return 3
   return visible(dialog,'#newProject,#joinForm,#saveReport,#taskForm,#briefForm,#wkSave,#createShare')?2:0
  case 'connections':{
   const preview=visible(dialog,'.sourcePreview')
   if(!preview)return visible(dialog,'#linkForm')?2:0
   return visible(preview,'#acceptSource:enabled')&&
    (visible(preview,'tbody tr')||started(preview,'#excerpt'))?3:2
  }
  case 'routines':
   if(visible(dialog,'.runCalendar #runDownload:enabled'))return 3
   return visible(dialog,'#runSetup')?2:0
  default:return 0
 }
}

export function observedStep(action,root=document){
 // The previous workspace stays in #main under a task or navigation drawer.
 const dialog=visible(root,'#dialog[open]')
 if(dialog)return taskStep(action,dialog)
 const main=visible(root,'#main')
 if(!main)return 0
 if(simulations.includes(action))return simulationStep(action,main)
 switch(action){
  case 'pace':
   // Saved plans also use .log17, so only count entries in the daily log.
   if(visible(main,'.outlook17'))return visible(main,'#journal17 .log17')?3:2
   return visible(main,'#new17')?1:0
  case 'impact':{
   if(visible(main,'#impactResult'))return 3
   const form=visible(main,'#impactForm')
   return form?(started(form,'#rows14 input')?2:1):0
  }
  case 'checks':
   if(visible(main,'.work #cases #bucket'))return 3
   return visible(main,'.setup11 .sheet')?2:0
  case 'documents':{
   const doc=visible(main,'#doc-work')
   if(!doc)return 0
   const body=visible(doc,'.doc-body')
   if(!body)return 1
   // Template titles, private notes and sources alone cannot be exported.
   return started(body,'textarea[data-doc$=".body"],textarea[data-doc$=".task"],input[data-doc$=".value"]')?3:2
  }
  case 'projects':
   if(visible(main,'.rv .flowPanel'))return 3
   if(visible(main,'#projectView'))return visible(main,'#taskRows .taskLine,.savedReport,.teamMemo .proseNote,#trendArea .spark')?3:2
   return visible(main,'.pHub #projectCards')?1:0
  case 'connections':return visible(main,'.startConnect')?1:0
  case 'routines':
   if(!visible(main,'.runView'))return 0
   return visible(main,'#runList .runStamp')?3:1
  case 'menu':
   if(!visible(main,'.catalogue11'))return 0
   if(!started(main,'#find11'))return 1
   return visible(main,'.tool11:not([hidden])')?3:2
  case 'learn':{
   const help=visible(main,'.learnHub')
   if(!help)return 0
   // The default topic and sample answer are already present on entry.
   if(!started(help,'.learnSearch input')&&!visible(help,
    '[data-section]:not([data-section="0"])[aria-pressed="true"],[data-help-item]:not([data-help-item="0"])[aria-current="true"],[data-received]:not([data-received="20"])[aria-pressed="true"]'))return 1
   return visible(help,'.learnSheet #learnTitle')?3:2
  }
  default:return 0
 }
}
