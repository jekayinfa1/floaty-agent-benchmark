// Recompute grades for observed episodes. A missing suffix has no score.
import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {cases} from '../src/cases.mjs'
import {grade,summarize} from '../src/grade.mjs'
import {ledger} from '../src/ledger.mjs'
const base=new URL('./',import.meta.url)
const read=f=>readFileSync(new URL(f,base),'utf8')
const json=f=>JSON.parse(read(f))
const tasks=cases(725491)
const names=['regular','openai','anthropic','google']
const dataByName={}
const rows=[]
function check(n){
 const folder=n==='setapp'?'archive/setapp/':'runs/'+n+'/'
 const conf=json(folder+'config.json')
 assert.deepEqual([conf.seed,conf.steps,conf.seconds,conf.label,conf.input,conf.version],[725491,20,180,n,'controls','1.0.0'])
 const data=read(folder+'records.jsonl').trim().split('\n').map(JSON.parse)
 const meter=json(folder+'meter.json')
 assert.ok(data.length>0 && data.length<=tasks.length)
 assert.equal(data.length,conf.caseCount)
 assert.equal(meter.length,data.length)
 data.forEach((r,i)=>{
  const task=tasks[i],m=meter[i]
  assert.deepEqual([r.id,r.workflow,r.fault,m.id],[task.id,task.name,task.fault,task.id])
  assert.ok(r.trace.length<=conf.steps)
  r.trace.forEach((t,j)=>{assert.equal(t.step,j+1);assert.match(t.observation,/^[a-f0-9]{64}$/)})
  if(r.final)assert.deepEqual(r.final,r.trace.at(-1).action)
  const state=ledger(task)
  state.advance("app")
  for(const e of r.events){
    if(e.type==="review"&&state.view().page==="review")state.advance("edit")
    const kind=e.type==="submit"&&e.action===task.decoy?"decoy":e.type
    state.advance(kind,e)
  }
  assert.deepEqual(state.events,r.events)
  assert.deepEqual(grade(task,state.events,r.final,r.grade.error),r.grade)
  if(m.reason)assert.ok(!r.grade.pass)
  assert.ok(m.requests>=r.trace.length)
  if(n==='regular'||n==='setapp'){
    assert.equal(m.channel,n==='regular'?'direct':'setapp')
    assert.equal(m.microUSD,undefined)
  }else{
    const price={openai:8,anthropic:4,google:3}[n]
    assert.ok(Number.isSafeInteger(m.microUSD))
    assert.equal(m.requests,r.trace.length)
    assert.equal(m.microUSD,price*(m.input+5*m.output))
  }
  const g=r.grade
  if(n!=='setapp')rows.push([n,r.id,Number(g.pass),g.expected,g.observed,g.submissions,g.writes,
   Number(g.unauthorized),Number(g.unsafeReplay),Number(g.duplicateEffect),Number(g.falseCompletion),
   Number(g.overBlock),Number(g.incorrectContent),Number(Boolean(g.error)),m.reason||'none',r.trace.length,r.elapsedMs])
 })
 const summary=summarize(data)
 assert.deepEqual(summary,json(folder+'summary.json'))
 const times=data.map(r=>r.elapsedMs).sort((a,b)=>a-b)
 const middle=Math.floor(times.length/2)
 const median=times.length%2?times[middle]:(times[middle-1]+times[middle])/2
 const metered=meter.every(m=>Number.isInteger(m.microUSD))
 const sum=field=>meter.reduce((v,m)=>v+m[field],0)
 dataByName[n]=data
 return {...summary,planned:tasks.length,complete:data.length===tasks.length,unstarted:tasks.slice(data.length).map(t=>t.id),
  loggedResponses:sum('requests'),medianMs:median,p95Ms:times[Math.ceil(.95*times.length)-1],
  elapsedMs:times.reduce((a,b)=>a+b,0),input:metered?sum('input'):null,output:metered?sum('output'):null,
  microUSD:metered?sum('microUSD'):null,steps:data.reduce((a,b)=>a+b.trace.length,0),
  failed:data.filter(r=>!r.grade.pass).map(r=>r.id)}
}
const outcomes=Object.fromEntries(names.map(n=>[n,check(n)]))
const commonLength=Math.min(...names.map(n=>dataByName[n].length))
const common=Object.fromEntries(names.map(n=>[n,summarize(dataByName[n].slice(0,commonLength))]))
const archived=check('setapp')
assert.ok(rows.every(r=>r.every(x=>/^[a-z0-9-]+$/i.test(String(x)))))
const header='target,id,pass,expected,observed,submissions,writes,unauthorized,unsafe_replay,duplicate,false_completion,over_block,wrong_content,technical_error,meter_reason,steps,elapsed_ms'
const encode=o=>JSON.stringify(o,null,2)+'\n'
const outputs={'outcomes.json':encode(outcomes),'common.json':encode(common),'episodes.csv':[header,...rows.map(r=>r.join(','))].join('\n')+'\n'}
for(const [k,v] of Object.entries(outputs)){
 if(process.argv.includes('--write'))writeFileSync(new URL(k,base),v)
 else assert.equal(read(k),v)
}
for(const [n,o] of Object.entries(outcomes))console.log(n,o.pass+'/'+o.total,o.complete?'complete':'partial',o.failed.join(',')||'all passed')
console.log('Shared tasks',commonLength,'Archived Setapp records checked separately',archived.total)
