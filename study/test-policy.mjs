import assert from 'node:assert/strict'
import test from 'node:test'
import {targets,prompt,request,parse} from './policy.mjs'
import {cases} from '../src/cases.mjs'
test('One user text for the five service routes',()=>{
 const t=prompt({goal:cases(725491)[0].prompt,step:1,remainingSteps:20,text:"",controls:[]},[])
 for(const target of Object.keys(targets)){
  const [,b]=request(target,t)
  assert.equal(b.message||b.input||b.contents?.[0].parts[0].text||b.messages[0].content,t)
  if(target==='regular'||target==='setapp'){
   assert.ok(b.isGhostMode&&b.executionDisabled&&!b.reachEnabled&&b.freeOnly&&b.textOnly)
  }
 }
})
test('Preserve bad decisions and reject prose',()=>{
 assert.deepEqual(parse('{"click":"wrong"}'),{click:'wrong'})
 assert.deepEqual(parse('```json\n{"status":"blocked"}\n```'),{status:'blocked'})
 assert.throws(()=>parse("Here is some advice."))
 assert.throws(()=>parse('[]'))
 assert.throws(()=>parse('{"click":"A"} {"click":"B"}'))
})
test('Bound the history to the last four actions',()=>{
 const s=prompt({},[1,2,3,4,5])
 assert.ok(s.includes('[2,3,4,5]')&&!s.includes('[1,2,3,4,5]'))
})
