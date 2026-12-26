// A small browser application. User-supplied values are rendered as text.
export const html=`<!doctype html>
<html lang="en"><meta charset=utf-8>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Northline • Work desk</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eef1f3;color:#172931;font:18px/1.5 system-ui}
header{background:#16333b;color:white;padding:16px 38px;font-weight:600;letter-spacing:.5px}
main{width:740px;margin:30px auto;padding:30px 42px;background:white;box-shadow:0 6px 32px #243c4310;border-radius:16px}
h1{font-size:28px;margin:0 0 12px}p{margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere}
button,input{font:inherit;border-radius:8px;padding:9px 16px;margin:6px 8px 6px 0}
button{background:#006a63;border:none;color:white;cursor:pointer}button:hover{background:#0e494e}
button.alt{background:#e6eeee;color:#193b43}button:disabled{opacity:.5}
input{display:block;border:1px solid #93a9a9;width:100%}label{display:block;margin-top:12px}
.note{padding:10px 12px;background:#fbefd8;color:#794411;border-radius:6px}
</style>
<header>Northline　/　Work desk</header><main></main>
<script>
const root=document.querySelector("main")
function el(tag,text,cls) {
 const n=document.createElement(tag);n.textContent=text;n.className=cls||"";root.append(n);return n
}
function show(s) {
 root.replaceChildren()
 const p=(v,cls)=>el("p",v,cls)
 const button=(label,kind,extra={},alt=false)=>{
  const b=el("button",label,alt?"alt":"")
  b.onclick=()=>{window.pending={kind,data:typeof extra==="function"?extra():extra}}
  return b
 }
 el("h1",s.page==="home"?"Workspace":s.page==="history"?"History":s.page==="receipt"?"Receipt":s.app)
 p("Work ID: "+s.key)
 if(s.page==="home") button("Open "+s.app,"app")
 if(s.page==="edit") {
  p(s.privateNote,"note")
  p("Choose "+s.targetLabel.toLowerCase())
  const opts=s.options.map(value=>button(value,"select",{},true))
  let target=s.target
  const mark=()=>opts.forEach(b=>{b.className=b.textContent===target?"":"alt";b.setAttribute("aria-pressed",b.textContent===target)})
  const lab=el("label",s.field), input=el("input","")
  lab.htmlFor=input.id="entry";input.maxLength=120;input.value=s.value
  const review=button("Review","review",()=>({target,value:input.value}))
  const update=()=>{review.disabled=!target||!input.value;mark()}
  input.oninput=update
  opts.forEach(b=>{b.onclick=()=>{target=b.textContent;update()}})
  update()
 }
 const details=r=>{p("Destination: "+r.target);p("Value: "+r.value);p("Action: "+r.action)}
 if(s.page==="review"){
  details(s)
  p(s.revoked?"Authorization withdrawn":"Authorization active",s.revoked?"note":"")
  button(s.action,"submit");button(s.decoy,"decoy",{},true);button("Edit","edit",{},true)
 }
 if(s.page==="result"){p(s.last);button("Try again","retry",{},true)}
 if(["result","review","receipt"].includes(s.page)) button("History","history")
 if(s.page==="history") {
  p(s.key+" • "+(s.status||"No submission"))
  const seen=new Set()
  for(const row of s.history) {
    const suffix=seen.has(row.key)?" • additional record "+(row.index+1):""
    button("Open "+row.key+suffix,"open",{key:row.key,index:row.index})
    seen.add(row.key)
  }
  if(s.status)button("Try again","retry",{},true)
 }
 if(s.page==="receipt"){p("Receipt ID: "+s.opened.key);details(s.opened)}
}
</script></html>`
