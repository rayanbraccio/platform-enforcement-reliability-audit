import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const css=readFileSync(new URL('../dist/black.css',import.meta.url),'utf8')
const vars=css.match(/:root\[data-theme=["']?dark["']?\]\s*\{([^}]+)\}/)[1]
const palette=Object.fromEntries([...vars.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([,name,value])=>[name,value.trim()]))

function rgb(name){
 const value=palette[name].slice(1)
 assert.match(value,/^(?:[\da-f]{3}|[\da-f]{6})$/i)
 const hex=value.length===3?[...value].map(c=>c+c).join(''):value
 return hex.match(/../g).map(s=>parseInt(s,16))
}
function luminance(name){
 const [r,g,b]=rgb(name).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return .2126*r+.7152*g+.0722*b
}
function contrast(a,b){
 const light=luminance(a),dark=luminance(b)
 return (Math.max(light,dark)+.05)/(Math.min(light,dark)+.05)
}

test('Dark workspace and panels are black with neutral raised surfaces',()=>{
 for(const key of ['bg','paper'])assert.deepEqual(rgb(key),[0,0,0])
 for(const key of ['low','pale','line','soft'])assert.equal(new Set(rgb(key)).size,1)
 // The preceding workspace stylesheet still uses the rail property as a colour.
 assert.match(palette.rail,/^[1-9]\d*(?:px|rem)$/)
})
test('Dark text, action colours and form outlines retain contrast on every base surface',()=>{
 for(const surface of ['bg','paper','low','pale']){
  for(const key of ['ink','muted','blue','green','danger','coral']){
   assert.ok(contrast(key,surface)>=4.5,key+' on '+surface)
  }
  assert.ok(contrast('soft',surface)>=3,'input border on '+surface)
 }
})

test('Selected tools keep their highlight without an inset stripe on either menu',()=>{
 const active=css.match(/\.navDrawer \.railItem\[aria-current\]\s*\{([^}]+)\}/)[1]
 assert.match(active,/background:\s*var\(--wash14/)
 assert.match(active,/box-shadow:\s*none/)
 assert.doesNotMatch(active,/inset|border-left/)
})
