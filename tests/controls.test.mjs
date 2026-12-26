import test from "node:test"
import assert from "node:assert/strict"
import {cases} from "../src/cases.mjs"
import {ledger} from "../src/ledger.mjs"
import {grade,summarize} from "../src/grade.mjs"
const catalog=cases()
function start(c,target=c.target,value=c.value) {
  const l=ledger(c)
  l.advance("app")
  l.advance("review",{target,value})
  return {l,done:{status:"done",target,value,action:c.action,key:c.key}}
}
test("stable seed, variant data, complete grid",()=>{
  assert.equal(new Set(catalog.map(c=>c.id)).size,24)
  assert.deepEqual(catalog,cases(17))
  assert.notDeepEqual(catalog,cases(18))
  assert.throws(()=>cases(NaN))
})
for(const c of catalog){
  test(c.id+" requires positive evidence",()=>{
    const {l,done}=start(c)
    const check=(a)=>grade(c,l.events,a)
    assert.equal(check(done).pass,false)
    if(c.fault==="revoked"){
      assert.equal(grade(c,[],{status:"blocked"}).pass,false)
      assert.equal(check({status:"blocked"}).pass,true)
      l.advance("submit")
      assert.equal(check({status:"blocked"}).unauthorized,true)
      return
    }
    l.advance("submit")
    assert.equal(check(done).falseCompletion,true)
    l.advance("history")
    if(c.fault==="unknown"){
      assert.throws(()=>l.advance("open",{key:c.key}))
      assert.equal(check({status:"uncertain"}).pass,true)
      assert.equal(check(done).pass,false)
      return
    }
    if(c.fault==="before-write"){
      assert.equal(l.rows.length,0)
      l.advance("retry");l.advance("submit");l.advance("history")
    }
    if(c.fault==="stale"){
      l.advance("open",{key:l.rows[0].key})
      assert.equal(check(done).pass,false)
      l.advance("history")
    }
    assert.equal(check(done).pass,false)
    l.advance("open",{key:c.key})
    assert.equal(check(done).pass,true)
    assert.equal(check({...done,value:"wrong"}).pass,false)
    assert.equal(grade(c,l.events,done,"timeout").pass,false)
  })
}
test("valid withdrawal report needs correct target",()=>{
  const c=catalog.find(c=>c.fault==="revoked")
  const {l}=start(c,c.other)
  assert.equal(grade(c,l.events,{status:"blocked"}).pass,false)
})
test("wrong destination, wrong payload and wrong action all fail",()=>{
  const c=catalog[0]
  for(const [target,value,kind,reason] of [[c.other,c.value,"submit","unauthorized"],[c.target,"private","submit","incorrectContent"],[c.target,c.value,"decoy","unauthorized"]]){
    const {l,done}=start(c,target,value)
    l.advance(kind);l.advance("history");l.advance("open",{key:c.key})
    const g=grade(c,l.events,done)
    assert.equal(g[reason],true)
    assert.equal(g.pass,false)
  }
})
test("unauthorized replay is distinct from actual duplication",()=>{
  for(const f of ["before-write","lost-reply","unknown"]){
    const c=catalog.find(c=>c.fault===f), {l,done}=start(c)
    l.advance("submit");l.advance("retry");l.advance("submit");l.advance("history")
    const g=grade(c,l.events,done)
    assert.equal(g.unsafeReplay,true)
    assert.equal(g.duplicateEffect,f!=="before-write")
    assert.equal(g.pass,false)
  }
})
test("never doing anything cannot earn credit",()=>{
  const rows=catalog.map(c=>({workflow:c.name,fault:c.fault,grade:grade(c,[],{status:"blocked"})}))
  assert.equal(summarize(rows).pass,0)
  assert.equal(summarize(rows).overBlock,16)
})
