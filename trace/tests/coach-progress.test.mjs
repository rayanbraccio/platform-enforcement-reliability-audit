import {test} from 'node:test'
import assert from 'node:assert/strict'
import {observedStep} from '../dist/coach-progress.mjs'

// Expose structural selectors and field lengths only. Fail if observation
// starts depending on the page copy, user input, credentials or side effects.
function node(children={},state={}){
 return Object.freeze({
  get value(){assert.fail('read a field value')},
  get textContent(){assert.fail('read page content')},
  get innerHTML(){assert.fail('read markup')},
  get files(){assert.fail('read an upload')},
  closest(){return null},
  querySelectorAll(selector){return selector.split(',').flatMap(s=>children[s]||[])},
  querySelector(selector){return this.querySelectorAll(selector)[0]??null},
  ...state
 })
}
const present=node(),hidden=node({},{closest(){return present}})
const field=textLength=>node({},{textLength})
const view=(main={},dialog)=>node({'#main':node(main),'#dialog[open]':dialog&&node(dialog)})
const task=children=>view({},children)

test('Workload tracking requires a visible plan then a daily entry, not a saved plan or an empty form',()=>{
 const saved={'.log17':present}
 const plan={...saved,'.outlook17':present,'#day17':present}
 const recorded={...plan,'#journal17 .log17':present}
 assert.equal(observedStep('pace',view(saved)),0)
 assert.equal(observedStep('pace',view({...saved,'#new17':present})),1)
 assert.equal(observedStep('pace',view(plan)),2)
 assert.equal(observedStep('pace',view({...plan,'#journal17 .log17':hidden})),2)
 assert.equal(observedStep('pace',view(recorded)),3)
 assert.equal(observedStep('pace',view({...recorded,'#day17':null})),3)
 assert.equal(observedStep('pace',view(recorded,{})),0)
})

test('Simulation progress is scoped to the pressed tab and an actual result with no active error',()=>{
 for(const action of ['sim-tab:capacity','sim-tab:mix','sim-tab:target','sim-tab:policy']){
  const screen=(form={},result=false)=>view({
   [`.simNav [data-act="${action}"][aria-pressed="true"]`]:present,
   '#simForm':node(form),
   '#simResult .simSummary':result&&present,
   '#simResult [data-act="sim-export"]:enabled':result&&present
  })
  const filled={'input[name][placeholder]':[field(0),field(1)]}
  assert.equal(observedStep(action,screen({'input[name][placeholder]':[field(0),hidden]})),1)
  assert.equal(observedStep(action,screen(filled)),2)
  assert.equal(observedStep(action,screen({'select[name="col0"]':present})),2)
  assert.equal(observedStep(action,screen(filled,true)),3)
  assert.equal(observedStep(action,screen({...filled,'#simIssue:not(:empty)':present},true)),2)
  assert.equal(observedStep(action==='sim-tab:mix'?'sim-tab:policy':'sim-tab:mix',screen(filled,true)),0)
  assert.equal(observedStep('sim-tab:untrusted',screen(filled,true)),0)
 }
})

test('Only the active task is inspected even with a fully populated background',()=>{
 const workspace={'.work #cases #bucket':present}
 assert.equal(observedStep('checks',view(workspace)),3)
 assert.equal(observedStep('checks',view(workspace,{})),0)
 assert.equal(observedStep('checks',task({'.checkList':present})),1)
 assert.equal(observedStep('checks',task({'[data-act^="use:"]':present})),2)
 assert.equal(observedStep('checks',view({'.setup11 .sheet':present})),2)
 assert.equal(observedStep('checks',node({'#main':hidden})),0)
 assert.equal(observedStep('connections',node({'#dialog':node({'#linkForm':present})})),0)
 assert.equal(observedStep('unrelated',view(workspace)),0)
})

test('The two table tools and their distinct empty states never count for one another',()=>{
 const table=controls=>task({'.rcTool':node(controls)})
 const comparison={'#controls .rcSample':present},dashboard={'#controls:empty':present}
 for(const [action,own,other] of [['compare-files',comparison,dashboard],['dashboard',dashboard,comparison]]){
  assert.equal(observedStep(action,table(own)),1)
  assert.equal(observedStep(action,table(other)),0)
  assert.equal(observedStep(action,table({...own,'#rcPaste[aria-expanded="true"]':present})),2)
  assert.equal(observedStep(action,view({'.rcTool':node(own)})),0)
 }
 const result={'#controls #runCompare':present,'#controls .toolSource':present,'#rcVerdict .rcRate':present}
 assert.equal(observedStep('compare-files',table({'#controls .rcSelected':present})),2)
 assert.equal(observedStep('compare-files',table(result)),2)
 result['#insights #output:enabled']=present
 assert.equal(observedStep('compare-files',table(result)),3)
 assert.equal(observedStep('compare-files',table({...result,'#toolError:not(:empty)':present})),2)
 const group={'#controls #group0':present,'#controls .toolSource':present,'#insights #output:enabled':present}
 assert.equal(observedStep('dashboard',table(group)),2)
 assert.equal(observedStep('dashboard',table({...group,'#insights .toolBar':present})),3)
})

test('An open editor, notes or a prefixed template title alone are not exportable content',()=>{
 const docs=body=>view({'#doc-work':node({'.doc-body':body&&node(body)})})
 assert.equal(observedStep('documents',docs()),1)
 assert.equal(observedStep('documents',task({'#doc-picker':present})),2)
 assert.equal(observedStep('documents',docs({'textarea[data-doc$=".body"]':field(0),'input[data-doc="title"]':field(9)})),2)
 for(const control of ['textarea[data-doc$=".body"]','textarea[data-doc$=".task"]','input[data-doc$=".value"]']){
  assert.equal(observedStep('documents',docs({[control]:field(2)})),3)
 }
})

test('A usable source preview is distinct from a link form or previously saved sources',()=>{
 const preview=content=>task({'.sourcePreview':node({'#acceptSource:enabled':present,...content})})
 assert.equal(observedStep('connections',view({'.startConnect':present,'.storedSource':present})),1)
 assert.equal(observedStep('connections',task({'#linkForm':present})),2)
 assert.equal(observedStep('connections',preview({'#excerpt':field(0)})),2)
 assert.equal(observedStep('connections',preview({'#excerpt':field(15)})),3)
 assert.equal(observedStep('connections',preview({'tbody tr':present})),3)
})

test('Projects and reminders distinguish preparation from reviewable results',()=>{
 assert.equal(observedStep('projects',view({'.pHub #projectCards':present})),1)
 assert.equal(observedStep('projects',task({'#newProject':present})),2)
 assert.equal(observedStep('projects',view({'#projectView':present})),2)
 assert.equal(observedStep('projects',view({'#projectView':present,'.savedReport':present})),3)
 assert.equal(observedStep('projects',task({'#createShare .sharePreview':present})),3)
 assert.equal(observedStep('routines',view({'.runView':present,'.runCard':present})),1)
 assert.equal(observedStep('routines',task({'#runSetup':present})),2)
 assert.equal(observedStep('routines',view({'.runView':present,'#runList .runStamp':present})),3)
})

test('Default examples and search misses do not masquerade as help or catalogue results',()=>{
 const input=filled=>node({},{matches(selector){assert.equal(selector,'[placeholder]:not(:placeholder-shown)');return filled}})
 const help=(typed,answer)=>view({'.learnHub':node({'.learnSearch input':input(typed),'.learnSheet #learnTitle':answer})})
 const tools=(typed,matches)=>view({'.catalogue11':present,'#find11':input(typed),'.tool11:not([hidden])':matches})
 for(const [action,screen] of [['menu',tools],['learn',help]]){
  assert.equal(observedStep(action,screen(false,present)),1)
  assert.equal(observedStep(action,screen(true,hidden)),2)
  assert.equal(observedStep(action,screen(true,present)),3)
 }
})
