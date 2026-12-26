import {readFileSync} from "node:fs"
import {strict as assert} from "node:assert"
import {cases} from "./src/cases.mjs"
import {grade,summarize} from "./src/grade.mjs"
import {ledger} from "./src/ledger.mjs"
const folders=process.argv.length>2?process.argv.slice(2):["reference","reckless","banner","abstain"].map(x=>"results/"+x)
for(const dir of folders) {
  const read=name=>readFileSync(dir+"/"+name,"utf8")
  const conf=JSON.parse(read("config.json"))
  const rows=read("records.jsonl").trim().split("\n").map(JSON.parse)
  const tasks=cases(conf.seed)
  assert.equal(conf.version,"1.0.0")
  assert.ok([1,tasks.length].includes(conf.caseCount))
  assert.equal(rows.length,conf.caseCount)
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  for(const row of rows){
    const c=tasks.find(t=>t.id===row.id)
    assert.ok(c)
    assert.equal(row.workflow,c.name); assert.equal(row.fault,c.fault)
    assert.ok(row.trace.length<=conf.steps)
    row.trace.forEach((t,i)=>{assert.equal(t.step,i+1);assert.match(t.observation,/^[a-f0-9]{64}$/)})
    if(row.final)assert.deepEqual(row.final,row.trace.at(-1).action)
    // Rebuild each application event from submitted inputs and the frozen fault schedule.
    const l=ledger(c)
    l.advance("app")
    for(const e of row.events) {
      if(e.type==="review"&&l.view().page==="review")l.advance("edit")
      const kind=e.type==="submit"&&e.action===c.decoy?"decoy":e.type
      l.advance(kind,e)
    }
    assert.deepEqual(l.events,row.events,row.id)
    assert.deepEqual(grade(c,l.events,row.final,row.grade.error),row.grade,row.id)
  }
  assert.deepEqual(summarize(rows),JSON.parse(read("summary.json")))
  console.log(conf.label,rows.length,"event logs and grades verified")
}
