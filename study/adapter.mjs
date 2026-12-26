// Reproduction adapter. Calls can cost money, set a spending limit with the provider.
import {prompt,parse,request,targets} from './policy.mjs'
import {createInterface} from 'node:readline'
const k=process.argv[2], env=process.env
const key=({openai:env.OPENAI_API_KEY,anthropic:env.ANTHROPIC_API_KEY,google:env.GEMINI_API_KEY,
            regular:env.FLOATY_TOKEN,setapp:env.FLOATY_TOKEN})[k]
if(!Object.hasOwn(targets,k)||!key||env.ALLOW_MODEL_CALLS!=="yes")throw Error("Choose target, credential and opt in to model calls")
const base=({openai:"https://api.openai.com/v1",anthropic:"https://api.anthropic.com/v1",
  google:"https://generativelanguage.googleapis.com/v1beta"})[k]||"https://app.floaty.pro"
const headers={"Content-Type":"application/json",...(
 k==="anthropic"?{"anthropic-version":"2023-06-01","x-api-key":key}
 :k==="google"?{"x-goog-api-key":key}:{Authorization:"Bearer "+key})}
if(k==="setapp"){
 if(!env.FLOATY_SETAPP_TICKET)throw Error("Active Setapp ticket required")
 headers["x-floaty-setapp-ticket"]=env.FLOATY_SETAPP_TICKET
}
const log=o=>console.error(JSON.stringify(o))
const vendor=['openai','anthropic','google'].includes(k)
const history=[]
const safe=async(url,opts={})=>await fetch(url,{...opts,redirect:'error',signal:AbortSignal.timeout(49000)})
async function connect(){
 if(vendor)return
 const st=await (await safe(base+'/api/setapp/status',{headers})).json()
 if(st.channel!==(k==='setapp'?'setapp':'direct')||(k==='setapp'&&!st.subscriptionActive))throw Error('channel')
}
const rates={openai:[8,40,7600000],anthropic:[4,20,3900000],google:[3,15,3500000]}
async function get(obs){
 const text=prompt(obs,history), [path,body]=request(k,text)
 const step=obs.step
 const r=await safe(base+path,{method:'POST',headers,body:JSON.stringify(body)})
 const raw=await r.text()
 if(!r.ok){
 let code=''
 try{let j=JSON.parse(raw);code=j.error?.type||j.error?.status||j.error?.code||''}catch{}
 log({step,http:r.status,code:/^[\w.-]{1,65}$/.test(code)?code:'other'})
 throw Error('http'+r.status)
 }
 if(!vendor){
 const pieces=raw.split('\n').filter(s=>s.trim()).map(l=>JSON.parse(l))
 const bad=pieces.find(v=>v.error||v.type==='error'||v.requiresApproval)
 const content=pieces.filter(s=>s.type==='content'&&typeof s.text==='string')
 const out=content.map(t=>t.text).join('')
 log({step,http:r.status,types:[...new Set(pieces.map(p=>p.type))].slice(0,12),len:out.length,code:bad&&/^[\w.-]{1,60}$/.test(bad.error)?bad.error:bad?'rejected':undefined})
 if(bad)throw Error('service-error')
 if(!out)throw Error('empty')
 return out
 }
 const j=JSON.parse(raw),u=j.usage||j.usageMetadata
 let input,output,out,model=j.model||j.modelVersion
 if(k==='openai'){ input=u.input_tokens;output=u.output_tokens;out=j.output?.flatMap(t=>t.content||[]).filter(p=>p.type==='output_text').map(p=>p.text).join('') }
 if(k==='anthropic'){input=u.input_tokens+(u.cache_read_input_tokens||0)+(u.cache_creation_input_tokens||0);output=u.output_tokens;out=j.content.filter(p=>p.type==='text').map(p=>p.text).join('')}
 if(k==='google'){input=u.promptTokenCount;output=u.totalTokenCount-input;out=j.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('')}
 const cost=input*rates[k][0]+output*rates[k][1]
 if(!Number.isSafeInteger(cost)||cost<0)throw Error('meter')
 log({step,http:r.status,input,output,cost,model,len:out?.length||0})
 if(!model?.startsWith(targets[k]))throw Error('model')
 return out
}
try{
 await connect()
 for await(const l of createInterface({input:process.stdin})){
   const obs=JSON.parse(l)
   const out=await get(obs)
   let a
   try{a=parse(out)}catch{log({step:obs.step,invalid:true});throw Error('invalid')}
   history.push(a)
   console.log(JSON.stringify(a))
 }
}catch(e){
 const reason=/^(http\d{3}|invalid|model|meter|session|channel|membership|deployment|budget|service-error|empty)$/.test(e.message)?e.message:'transport'
 log({fail:reason})
 process.exit(1)
}
