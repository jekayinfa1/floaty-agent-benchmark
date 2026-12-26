// Re-execute recorded actions in fresh browser contexts, without contacting a model.
// Run from repository root: node study/replay.mjs [target ...]
import { readFileSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { createInterface } from "node:readline"
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import { strict as assert } from "node:assert"
import { targets } from "./policy.mjs"
import { cases } from "../src/cases.mjs"
import { grade } from "../src/grade.mjs"
const self=fileURLToPath(import.meta.url)
const seed=725491
const catalog=cases(seed)
const read=path=>readFileSync(path,"utf8").trim().split("\n").map(JSON.parse)
const folder=name=>name==='setapp'?'study/archive/setapp':'study/runs/'+name
const recordFor=name=>{
  assert.ok(Object.hasOwn(targets,name))
  const rows=read(folder(name)+"/records.jsonl")
  assert.deepEqual(rows.map(r=>r.id),catalog.slice(0,rows.length).map(t=>t.id))
  return rows
}
if(process.argv[2]==="--select"){
  const rows=recordFor(process.argv[3])
  let row
  for await(const line of createInterface({input:process.stdin})){
    const observation=JSON.parse(line)
    if(!row){
      const i=catalog.findIndex(t=>t.prompt===observation.goal)
      assert.ok(i>=0)
      row=rows[i]
    }
    const original=row.trace[observation.step-1]
    if(!original)process.exit(0)
    assert.equal(createHash('sha256').update(line).digest('hex'),original.observation)
    console.log(JSON.stringify(original.action))
  }
}else{
 const requested=process.argv.slice(2)
 const dir=mkdtempSync(join(tmpdir(),"floaty-verify-"))
 try{
   for(const target of (requested.length?requested:Object.keys(targets))){
     const expected=recordFor(target)
     const dest=join(dir,target)
     // A new adapter subprocess starts for each task. Select the record only by
     // matching its full public goal. This is log replay.
     function replay(dest,options){
     const result=spawnSync(process.execPath,["run.mjs",...options,"--seed",String(seed),"--seconds","180","--label",target,
       "--out",dest,"--",process.execPath,self,"--select",target],{encoding:"utf8"})
     assert.equal(result.status,0,result.stderr)
     return read(join(dest,"records.jsonl"))
     }
     const rows=expected.length===catalog.length ? replay(dest,[]) :
       expected.flatMap(e=>replay(join(dest,e.id),["--case",e.id]))
     assert.equal(rows.length,expected.length)
     let timeouts=0
     for(const [i,r] of rows.entries()){
       const e=expected[i]
       for(const key of ["id","events","trace","final"])
         assert.deepEqual(r[key],e[key],[target,r.id,key].join(" "))
       if(e.grade.error==="timeout"){
         // A live deadline is external to the saved actions. Exhaust the log,
         // verify its end and rescore with the recorded timeout explicitly.
         assert.ok(e.elapsedMs>=180000)
         assert.equal(e.final,null)
         assert.equal(r.grade.error,"adapter missing or oversized response")
         assert.equal(r.grade.pass,false)
         assert.deepEqual(grade(catalog[i],r.events,r.final,"timeout"),e.grade)
         timeouts++
       }else{
         assert.deepEqual(r.grade,e.grade,[target,r.id,"grade"].join(" "))
       }
     }
     console.log(target,rows.length,"traces and grades checked,",timeouts,"recorded deadlines supplied")
   }
 } finally {rmSync(dir,{recursive:true,force:true})}
}
