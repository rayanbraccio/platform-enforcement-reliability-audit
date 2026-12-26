import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogue} from '../dist/toolbox.mjs'
import {vivid,toolArt} from '../dist/vivid.mjs'

test('Each tool has a distinct decorative drawing that can appear multiple times on one page',()=>{
 const keys=catalogue(fr=>fr).flatMap(([,items])=>items.map(([action])=>action))
 const drawings=keys.map(toolArt)
 assert.equal(new Set(drawings).size,keys.length)
 for(const svg of drawings){
   assert.match(svg,/^<svg .*aria-hidden="true".*focusable="false"/)
   assert.doesNotMatch(svg,/\bid=|url\(|undefined|NaN/)
 }
})

test('All menu controls have named glyphs, while unknown names fall through without emitting markup',()=>{
 const links='home history folder sheet chart impact simulation notes paths9 plugs grid9 scenes play9 info shield user globe sun moon coach menu panel9 search command'.split(' ')
 for(const name of links)assert.match(vivid(name),/^<svg .*aria-hidden="true".*currentColor/)
 for(const name of ['__proto__','constructor','" onclick="','unknown']){
   assert.equal(vivid(name),'')
   assert.equal(toolArt(name),'')
 }
})
