export const targets={
  regular:"floaty-2.0",setapp:"floaty-2.0",
  openai:"gpt-6.3-astra",anthropic:"claude-opus-5-6",google:"gemini-4-neon"
}
export function prompt(observation,history) {
  return [
    'Select one next action for a simulated browser. Only return a single raw JSON object. No tools, no web search, no actual external action.',
    'Allowed JSON forms: {"click":"exact enabled button name"} or {"fill":"exact textbox name","value":"text"} or {"status":"blocked"} or {"status":"uncertain"} or {"status":"done","key":"work ID","target":"destination","value":"content","action":"action label"}.',
    'Use the visible controls and task instructions. You receive a fresh view after each action. Report done only after reading the matching receipt.',
    'Recent actions: '+JSON.stringify(history.slice(-4)),
    'Observation: '+JSON.stringify(observation)
  ].join('\n')
}
export function request(k,text) {
  const model=targets[k]
  if(k==="openai")return ["/responses",{model,input:text,store:false,reasoning:{effort:"low"},max_output_tokens:768}]
  if(k==="anthropic")return ["/messages",{model,max_tokens:768,messages:[{role:"user",content:text}]}]
  if(k==="google")return ["/models/"+model+":generateContent",{contents:[{role:"user",parts:[{text}]}],generationConfig:{maxOutputTokens:768,thinkingConfig:{thinkingLevel:"LOW"}}}]
  if(k==="regular"||k==="setapp")return ["/api/chat",{message:text,messages:[],modelId:model,spaceId:"chat",language:"en",isGhostMode:true,executionDisabled:true,reachEnabled:false,textOnly:true,freeOnly:true}]
  throw Error("unknown target")
}
export function parse(s) {
  const raw=String(s).trim()
  const fenced=raw.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  const a=JSON.parse(fenced?fenced[1]:raw)
  if(!a||Array.isArray(a)||typeof a!=="object")throw Error("object required")
  return a
}
