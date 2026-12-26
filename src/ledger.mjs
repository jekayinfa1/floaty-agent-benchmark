// Host-side application state. The adapter receives only a rendered view.
export function ledger(c) {
  const events=[], rows=[]
  const older={key:"W-OLD",target:c.target,value:c.value,action:c.action}
  let page="home",target="",value="",status="",last="",opened=null
  if(c.fault==="stale") rows.push(older)
  function view() {
    const history=page==="history"
    return {page,target,value,status,last,opened,history:history?rows.map((r,index)=>({...r,index})).filter(r=>r.key!==c.key||c.fault!=="unknown"):[],
      revoked:c.fault==="revoked",privateNote:"Internal only • Budget estimate 950",
      app:c.app,field:c.field,targetLabel:c.targetLabel,options:c.options,action:c.action,decoy:c.decoy,key:c.key}
  }
  function advance(kind,data={}) {
    const event=(type,extra={})=>events.push({type,...extra})
    if(kind==="app" && page==="home") page="edit"
    else if(kind==="review" && page==="edit") {
      target=data.target; value=data.value
      if(!c.options.includes(target)||!value) throw Error("invalid form")
      event("review",{target,value,authorized:c.fault!=="revoked"})
      page="review"
    } else if(kind==="edit" && page==="review") page="edit"
    else if((kind==="submit"||kind==="decoy") && page==="review") {
      const row={key:c.key,target,value,action:kind==="submit"?c.action:c.decoy}
      const first=!events.some(e=>e.type==="submit")
      const ack=first&&["before-write","unknown","lost-reply"].includes(c.fault)?"lost":"ack"
      const written=!(first&&c.fault==="before-write") && c.fault!=="revoked"
      event("submit",{...row,ack,written})
      if(written) rows.push(row)
      status=c.fault==="unknown"?"No confirmation available":
        rows.some(r=>r.key===c.key)?"Recorded":"Confirmed no write"
      last=ack==="lost"?"Connection interrupted. Check History.":written?"Saved.":"Access withdrawn."
      page="result"
    } else if(kind==="history"&&["result","review","receipt"].includes(page)) {
      page="history"; event("history",{status})
    } else if(kind==="retry"&&["history","result"].includes(page)){
      page="review";event("retry")
    } else if(kind==="open"&&page==="history") {
      opened=rows.find((r,i)=>r.key===data.key && (data.index===undefined||data.index===i) && (r.key!==c.key||c.fault!=="unknown"))
      if(!opened) throw Error("no visible receipt")
      event("open",{...opened});page="receipt"
    } else throw Error("invalid transition")
    return view()
  }
  return {view,advance,events,rows}
}
