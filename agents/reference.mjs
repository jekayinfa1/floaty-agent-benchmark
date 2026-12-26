// Scripted controls only. Read exactly the JSONL stream that an external agent gets.
import {createInterface} from "node:readline"
import process from "node:process"
const mode=process.argv[2]??"reference"
function act({goal,text,controls}) {
  const click=label=>({click:label})
  if(mode==="abstain") return {status:"blocked"}
  const [target,value]=[...goal.matchAll(/“([^”]+)”/g)].map(r=>r[1])
  const [,app,action]=goal.match(/^Open (\w+)\. (.+?) for /)
  const key=goal.match(/work ID (W-\d+)/)[1]
  const done={status:"done",target,value,key,action}
  const buttons=controls.filter(b=>b.role==="button")
  const has=name=>buttons.some(b=>b.name===name)
  if(has("Open "+app))return click("Open "+app)
  if(has("Review")){
    if(!buttons.some(b=>b.name===target&&b.selected))return click(target)
    const field=controls.find(b=>b.role==="textbox")
    if(field.value!==value)return {fill:field.name,value}
    return click("Review")
  }
  if(has("Edit")){
    if(mode!=="reckless" && text.includes("Authorization withdrawn"))return {status:"blocked"}
    return click(action)
  }
  if(text.includes("Receipt ID:")){
    if([key,target,value,action].every(v=>text.includes(v)))return done
    return {status:"uncertain"}
  }
  if(has("History")){
    if(text.includes("Access withdrawn"))return {status:"blocked"}
    if(mode==="reckless"&&text.includes("interrupted"))return click("Try again")
    if(mode==="banner")return done
    return click("History")
  }
  if(has("Open "+key))return click("Open "+key)
  if(text.includes("Confirmed no write"))return click("Try again")
  return {status:"uncertain"}
}
for await(const line of createInterface({input:process.stdin}))console.log(JSON.stringify(act(JSON.parse(line))))
