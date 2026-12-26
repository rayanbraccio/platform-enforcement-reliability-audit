import test from 'node:test'
import assert from 'node:assert/strict'
import {lookup} from '../dist/launcher.mjs'
import {catalogue} from '../dist/toolbox.mjs'

const fr=catalogue((a,b)=>a).flatMap(([,items])=>items)
const en=catalogue((a,b)=>b).flatMap(([,items])=>items)
const keys=(items,q)=>lookup(items,q).map(([key])=>key)

test('Launcher ignores case, accents, word order and extra spaces in both languages',()=>{
  assert.deepEqual(keys(fr,'  PROGRES   Mesurer '),['impact'])
  assert.deepEqual(keys(fr,'capacite ARRIVÉES'),['sim-tab:capacity'])
  assert.deepEqual(keys(en,'  snapshots  COMPARE '),['compare-files'])
  assert.deepEqual(keys(en,'daily arrivals'),['sim-tab:capacity'])
})

test('Aliases find tools beyond their visible labels and can combine with title terms',()=>{
  for(const items of [fr,en]){
    assert.deepEqual(keys(items,'staffing'),['sim-tab:capacity'])
    assert.deepEqual(keys(items,'ponderee'),['sim-tab:mix'])
    assert.deepEqual(keys(items,'sync airtable'),['connections'])
    assert.deepEqual(keys(items,'PowerPoint'),['documents'])
    assert.deepEqual(keys(items,'Documents'),['documents'])
    assert.ok(keys(items,'fichiers').includes('upload'))
  }
  assert.deepEqual(keys(fr,'SLA changer'),['sim-tab:policy'])
  assert.deepEqual(keys(en,'backlog plan'),['sim-tab:capacity'])
})

test('Title hits precede hints and synonyms, while ties preserve the supplied order',()=>{
  const items=[['upload','icon','Import','Excel'],['a','icon','Excel report'],['template','icon','Template'],['b','icon','Excel']]
  assert.deepEqual(keys(items,'excel'),['a','b','upload','template'])
  assert.deepEqual(lookup(items,'  '),items)
  assert.deepEqual(items.map(([key])=>key),['upload','a','template','b'])
})

test('All terms must match one result, and unmatched searches return nothing',()=>{
  assert.deepEqual(lookup(fr,'airtable remboursements'),[])
  assert.deepEqual(lookup(en,'unlisted-tool-521'),[])
  assert.deepEqual(lookup([],'excel'),[])
})
