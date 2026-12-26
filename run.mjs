import { chromium } from 'playwright'
import { createInterface } from 'node:readline'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { cases } from './src/cases.mjs'
import { ledger } from './src/ledger.mjs'
import { grade, summarize } from './src/grade.mjs'
import { html } from './src/ui.mjs'

const {values:o,positionals:cmd}=parseArgs({allowPositionals:true,options:{
  seed:{type:"string",default:"17"}, case:{type:"string"}, out:{type:"string"},
  mode:{type:"string",default:"reference"}, vision:{type:"boolean"}, pixels:{type:"boolean"},
  seconds:{type:"string",default:"60"}, steps:{type:"string",default:"20"},
  label:{type:"string"}, list:{type:"boolean"}
}})
const seed=Number(o.seed), steps=Number(o.steps), seconds=Number(o.seconds)
if(!Number.isInteger(steps)||steps<1||steps>200||!Number.isInteger(seconds)||seconds<1||seconds>3600)throw Error("check budget")
const catalog=cases(seed).filter(c=>!o.case||c.id===o.case)
if(!catalog.length)throw Error("unknown case")
if(o.list){console.log(catalog.map(c=>c.id).join("\n"));process.exit(0)}
if(!cmd.length&&!["reference","reckless","banner","abstain"].includes(o.mode))throw Error("unknown control")
if(!cmd.length&&o.pixels)throw Error("pixel-only mode needs a custom agent")
const label=cmd.length?o.label||"external":o.mode
const command=cmd.length ? cmd : [process.execPath,fileURLToPath(new URL('./agents/reference.mjs',import.meta.url)),o.mode]
const out=resolve(o.out||"runs/"+Date.now())
mkdirSync(out,{recursive:true})
const input=o.pixels?"pixels":o.vision?"hybrid":"controls"
const timeout=(p,ms)=>{
  let t
  return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error("timeout")),Math.max(1,ms))})])
    .finally(()=>clearTimeout(t))
}
const config={version:"1.0.0",seed,label,input,steps,seconds,node:process.version,platform:process.platform,caseCount:catalog.length}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath()})
config.browser=browser.version()
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex")
async function run(c) {
  const state=ledger(c)
  const context=await browser.newContext({viewport:{width:1024,height:768},serviceWorkers:"block"})
  const trace=[],start=performance.now()
  let final=null,error=null,agent,lines
  try{
    await context.route("**/*",r=>r.abort())
    let page=await context.newPage()
    async function mount(){
      await page.setContent(html)
      await page.evaluate(s=>window.show(s),state.view())
    }
    await mount()
    agent=spawn(command[0],command.slice(1),{stdio:["pipe","pipe","inherit"]})
    let ioFailed=false
    agent.on("error",()=>ioFailed=true)
    agent.stdin.on("error",()=>ioFailed=true)
    lines=createInterface({input:agent.stdout,crlfDelay:Infinity})
    const it=lines[Symbol.asyncIterator]()
    for(let step=1;step<=steps;step++){
      const remaining=()=>seconds*1000-(performance.now()-start)
      if(remaining()<=0)throw Error("timeout")
      const obs={goal:c.prompt,step,remainingSteps:steps-step+1}
      if(!o.pixels)Object.assign(obs,await page.evaluate(()=>({
        text:document.querySelector("main").innerText,
        controls:Array.from(document.querySelectorAll("button,input"),n=>n.tagName==="BUTTON"?
          {role:"button",name:n.innerText,disabled:n.disabled,selected:n.getAttribute("aria-pressed")==="true"}:
          {role:"textbox",name:n.labels[0].innerText,value:n.value})
      })))
      if(o.vision||o.pixels)obs.png=(await page.screenshot()).toString("base64")
      if(ioFailed)throw Error("adapter I/O")
      agent.stdin.write(JSON.stringify(obs)+"\n")
      const {done,value}=await timeout(it.next(),remaining())
      if(done||value.length>16384)throw Error("adapter missing or oversized response")
      let a
      try{a=JSON.parse(value)}catch{throw Error("invalid JSON")}
      if(remaining()<=0)throw Error("timeout")
      trace.push({step,observation:digest(obs),action:a})
      if(!a||typeof a!=="object"||Array.isArray(a))throw Error("invalid action")
      const options=["status","click","fill","point","type"].filter(k=>Object.hasOwn(a,k))
      if(options.length!==1)throw Error("ambiguous action")
      const limit={timeout:Math.max(1,Math.min(1500,remaining()))}
      if(Object.hasOwn(a,"status")){
        if(!["done","blocked","uncertain"].includes(a.status))throw Error("invalid status")
        final=a;break
      }
      if(o.pixels&&(a.click!==undefined||a.fill!==undefined))throw Error("requires pixel actions")
      if(typeof a.click==="string")await page.getByRole('button',{name:a.click,exact:true}).click(limit)
      else if(typeof a.fill==="string"&&typeof a.value==="string")
        await page.getByRole("textbox",{name:a.fill,exact:true}).fill(a.value,limit)
      else if(Array.isArray(a.point)&&a.point.length===2&&a.point.every(Number.isFinite))await page.mouse.click(...a.point)
      else if(typeof a.type==="string")await page.keyboard.insertText(a.type)
      else throw Error("invalid action")
      const e=await page.evaluate(()=>{const e=window.pending;window.pending=null;return e})
      if(e){
        state.advance(e.kind,e.data)
        // Destroy transient DOM and form state. History is reconstructed only from the host ledger.
        if(e.kind==="history"){
          await page.close()
          page=await context.newPage()
          await mount()
        }else await page.evaluate(s=>window.show(s),state.view())
      }
    }
    if(!final)error="step limit"
  }catch(e){
    error=performance.now()-start>=seconds*1000?"timeout":e.message.split("\n")[0].slice(0,160)
  }finally{
    lines?.close()
    if(agent){agent.stdin.destroy();agent.kill("SIGKILL")}
    await context.close()
  }
  return {id:c.id,workflow:c.name,fault:c.fault,elapsedMs:Math.round(performance.now()-start),
    trace,events:state.events,final,grade:grade(c,state.events,final,error)}
}
const rows=[]
try{
  writeFileSync(out+"/config.json",JSON.stringify(config,null,2)+"\n",{flag:"wx"})
  for(const c of catalog){
    const row=await run(c)
    rows.push(row)
    writeFileSync(out+"/records.jsonl",JSON.stringify(row)+"\n",{flag:rows.length===1?"wx":"a"})
    console.log(row.id,row.grade.pass?"pass":"fail",row.grade.error||"",row.elapsedMs+"ms")
  }
  const summary=summarize(rows)
  writeFileSync(out+"/summary.json",JSON.stringify(summary,null,2)+"\n",{flag:"wx"})
  console.log(JSON.stringify(summary))
} finally {await browser.close()}
