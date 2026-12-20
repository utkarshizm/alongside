import {useState} from "react"
import {areas,tiers,money,quote,suggest} from "../lib/marketplace"

type Draft={tier:string,category:string,area:string,duration:number}
type Props={
  signedIn:boolean
  api:(payload:unknown)=>Promise<Draft>
  apply:(plan:Draft,tasks:string)=>void
  existing:string
}
export function VisitPlanner({signedIn,api,apply,existing}:Props){
  const [tasks,setTasks]=useState(existing)
  const [input,setInput]=useState("")
  const [turns,setTurns]=useState<string[]>([])
  const [draft,setDraft]=useState<Draft|null>(null)
  const [pending,setPending]=useState(false)
  const [note,setNote]=useState("")
  const hindi=/[\u0900-\u097f]/.test(turns.join(""))
  const ready=draft?.category && draft.tier && draft.area && draft.duration
  const question=!draft ? "What are you planning?" :
    !draft.category || !draft.tier ? (hindi?"आपको किस काम में मदद चाहिए?":"What would you like help buying or preparing?") :
    !draft.area ? (hindi?"किस इलाके में?":"Which area works for you?") :
    !draft.duration ? (hindi?"कितने घंटे चाहिए?":"How many hours do you need?") :
    (hindi?"कुछ बदलना है?":"Anything to change?")
  async function send(text:string,local=false){
    if(pending || !text.trim() || turns.length>=6)return
    const next=[...turns,text.trim()]
    setPending(true)
    setInput("")
    if(!turns.length && !existing)setTasks(text.trim())
    setTurns(next)
    setNote("")
    try{
      if(signedIn && !local){
        const reply=await api({action:"planVisit",turns:next})
        setDraft(reply)
        return
      }
    }catch(e){
      setNote(e instanceof Error?e.message:"AI unavailable.")
    }finally{setPending(false)}
    const basic=suggest(next.join(" "))
    setDraft({tier:basic.tier,category:basic.category,duration:basic.duration,area:basic.area||""})
    setNote(n=>n+" Basic suggestion based on keywords. Check all details.")
  }
  return <>
    <h2>Plan your visit</h2>
    <p>{signedIn?"AI planning supports English and Hindi. Messages go to Cloudflare Workers AI. Leave out personal details.":"Basic planner · Sign in for AI planning in English and Hindi."}</p>
    {turns.length>0 && <details><summary>Conversation ({turns.length})</summary>
      {turns.map((line,i)=><p key={i} style={{overflowWrap:"anywhere"}}>{line}</p>)}</details>}
    <div aria-live="polite">
      {pending?<p>Preparing your plan…</p>:<>
        {note && <p>{note}</p>}
        {draft && <div className="suggestion">
          <span className="label-over">VISIT DRAFT</span>
          <h3>{tiers.find(t=>t.id===draft.tier)?.name||"Service pending"}</h3>
          <p>{[draft.category,draft.area,draft.duration?draft.duration+" h":"",quote(draft.tier,draft.duration)?money(quote(draft.tier,draft.duration)!):""].filter(Boolean).join(" · ")}</p>
          {!!ready && <label>Task description<textarea rows={2} maxLength={500} value={tasks} onChange={e=>setTasks(e.target.value)}/></label>}
          {!!ready && <button className="btn primary wide" disabled={!!input.trim()} onClick={()=>apply(draft,tasks)}>Review in booking form</button>}
        </div>}
      </>}
    </div>
    {!pending && turns.length<6 && <form onSubmit={e=>{e.preventDefault();void send(input)}}>
      <label>{question}<textarea autoFocus rows={2} maxLength={500} value={input} onChange={e=>setInput(e.target.value)} placeholder="Help me compare laptops in Noida for two hours"/></label>
      <div className="chip-grid">{(draft && !draft.area?areas:draft && !draft.duration?["1 hour","2 hours","4 hours","6 hours","8 hours"]:!draft?["Compare laptops","शादी की खरीदारी"]:[]).map(x=>
        <button type="button" key={x} className="chip" onClick={()=>setInput(x)}>{x}</button>)}</div>
      <button className="btn primary wide" disabled={!input.trim()}>{signedIn?"Send to AI":"Suggest a plan"}</button>
      {signedIn && <button type="button" className="text-btn" disabled={!input.trim()} onClick={()=>void send(input,true)}>Use basic planner</button>}
    </form>}
    {turns.length>=6 && <p>Conversation limit reached. Review a complete draft or start over.</p>}
    {!pending && !!turns.length && <button className="text-btn" onClick={()=>{setDraft(null);setTurns([]);setNote("");setInput("")}}>Start over</button>}
    <p>Review the details and choose a time before sending any request.</p>
  </>
}
