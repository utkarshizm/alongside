import {tr,locale} from "../lib/locale"
import {useEffect,useRef,useState} from "react"
import {ArrowUp,RotateCcw} from "lucide-react"
import {areas,categories,durations,tiers,money,quote,suggest} from "../lib/marketplace"
import {blank,mergeBasic,replyFor,syncDescription,type Visit} from "../lib/visitChat"
import "./visit-chat.css"

type Props={
  signedIn:boolean
  api:(payload:unknown)=>Promise<Visit>
  apply:(plan:Visit,tasks:string)=>void
  existing:string
}
type Turn={text:string;reply:string;basic:boolean}
export function VisitPlanner({signedIn,api,apply,existing}:Props){
  const [draft,setDraft]=useState<Visit>(blank)
  const [history,setHistory]=useState<Turn[]>([])
  const [tasks,setTasks]=useState(existing)
  const [manual,setManual]=useState(!!existing)
  const [input,setInput]=useState("")
  const [pending,setPending]=useState("")
  const [local,setLocal]=useState(!signedIn)
  const [warning,setWarning]=useState("")
  const [checked,setChecked]=useState(false)
  const [adjusted,setAdjusted]=useState(false)
  const log=useRef<HTMLDivElement>(null)
  const field=useRef<HTMLTextAreaElement>(null)
  const lock=useRef(false)
  const ai=signedIn&&!local
  const fee=quote(draft.tier,draft.duration)
  const ready=!!fee && areas.includes(draft.area) && categories.includes(draft.category)
  const review=history.length>1||adjusted||!!existing
  const taskOK=tasks.trim().length>=10 && tasks.length<=500
  const limited=history.length>=6
  const chips=!history.length?(ai?["Compare laptops","शादी की खरीदारी","Plan a birthday"]:["Compare laptops","Wedding shopping","Festival supplies"]):
    !draft.category||!draft.tier?["Compare phones","Buy groceries","Wedding shopping"]:
    !draft.area?areas:!draft.duration?durations.map(n=>n+(n===1?" hour":" hours")):[]
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[pending,history])
  function reset(){
    setDraft(blank);setTasks(existing);setManual(!!existing);setInput("");setHistory([])
    setAdjusted(false);setWarning("");setChecked(false);setLocal(!signedIn)
  }
  function change(next:Visit){
    if(!manual)setTasks(t=>syncDescription(t,draft,next))
    setDraft(next);setChecked(false);setAdjusted(true)
  }
  async function send(){
    const text=input.trim()
    if(lock.current||limited||!text)return
    lock.current=true
    setPending(text);setInput("");setWarning("")
    const turns=[...history.map(t=>t.text),text]
    let next:Visit, basic=!ai
    try{
      const fallback=()=>{
        const g=suggest(text)
        return mergeBasic(draft,{...g,area:g.area||""},text,areas)
      }
      if(ai){
        try{
          let timer:ReturnType<typeof setTimeout>|undefined
          try{
            next=await Promise.race([api({action:"planVisit",turns}),new Promise<never>((_,reject)=>{
              timer=setTimeout(()=>reject(Error("Planner took too long.")),20000)
            })])
          }finally{clearTimeout(timer)}
        }catch{
          setWarning("AI unavailable. Check the basic suggestion or edit the fields below.")
          basic=true;setLocal(true);next=fallback()
        }
      }else next=fallback()
      if(!manual)setTasks(t=>history.length?syncDescription(t,draft,next):text)
      setChecked(false);setDraft(next)
      setHistory(h=>[...h,{text,reply:replyFor(next,locale()==="hi"||/[ऀ-ॿ]/.test(turns.join(""))),basic}])
    }finally{setPending("");lock.current=false}
  }
  return <div className="visit-chat">
    <h2>{tr("Plan your visit")}</h2>
    <p>{tr(ai?"English, Hindi or Hinglish · Messages go to Cloudflare Workers AI. Leave out personal details.":"Basic planner · English keyword suggestions. You can edit every field.")}</p>
    <div ref={log} role="log" aria-label={tr("Planning conversation")} className="vc-log">
      <div className="vc-bubble">{tr("What do you need help with? Include an area and duration if you know them.")}</div>
      {history.map((t,i)=><div className="vc-pair" key={i}>
        <div className="vc-bubble vc-you">{t.text}</div>
        <div className="vc-bubble"><small>{tr(t.basic?"Basic planner":"Alongside")}</small>{t.reply}</div>
      </div>)}
      {pending&&<><div className="vc-bubble vc-you">{pending}</div>
        <div className="vc-bubble vc-wait">{tr("Preparing your draft")} <i/><i/><i/></div></>}
    </div>
    {warning&&<p role="status">{tr(warning)}</p>}
    {!limited&&<form onSubmit={e=>{e.preventDefault();void send()}}>
      {!pending&&!input.trim()&&chips.length>0&&<div className="chip-grid">{chips.map(x=>
        <button key={x} type="button" className="chip" onClick={()=>{setInput(ai?tr(x):x);field.current?.focus()}}>{tr(x)}</button>)}</div>}
      <div className="vc-input">
        <textarea autoFocus ref={field} rows={2} maxLength={500} aria-label={tr("Message")} value={input} disabled={!!pending}
          placeholder={tr(history.length?"Tell me what to change…":"Compare laptops in Noida for two hours…")}
          onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send()}}}/>
        <button type="submit" className="btn primary" aria-label={tr(ai?"Send to AI":"Send to basic planner")} disabled={!input.trim()||!!pending}><ArrowUp size={19}/></button>
      </div>
    </form>}
    <div className="vc-tools">
      {signedIn&&!history.length?<button className="text-btn" disabled={!!pending} onClick={()=>setLocal(!local)}>{tr(ai?"Use basic planner":"Use AI planner")}</button>:
      <small>{limited?tr("Message limit reached · Edit below"):(ai?"AI":tr("Basic"))+" · "+history.length+"/6"}</small>}
      {!!history.length&&<button disabled={!!pending} className="text-btn" onClick={reset}><RotateCcw size={13}/> {tr("Start over")}</button>}
    </div>
    {!!history.length&&!pending&&<section className="vc-card" aria-label={tr("Editable visit draft")}>
      <div className="vc-price"><h3>{tr("Visit draft")}</h3><strong aria-live="polite">{fee?money(fee):tr("Fee pending")}</strong></div>
      <p>{tr("Service fee only. Travel and purchases are separate.")}</p>
      <div className="vc-grid">
        <label>{tr("Support")}<select value={draft.tier} onChange={e=>change({...draft,tier:e.target.value})}><option value="">{tr("Choose support")}</option>{tiers.map(t=><option key={t.id} value={t.id}>{tr(t.name)}</option>)}</select></label>
        <label>{tr("Occasion")}<select value={draft.category} onChange={e=>change({...draft,category:e.target.value})}><option value="">{tr("Choose occasion")}</option>{categories.map(x=><option key={x} value={x}>{tr(x)}</option>)}</select></label>
        <label>{tr("Area")}<select value={draft.area} onChange={e=>change({...draft,area:e.target.value})}><option value="">{tr("Choose area")}</option>{areas.map(x=><option key={x} value={x}>{tr(x)}</option>)}</select></label>
        <label>{tr("Duration")}<select value={draft.duration} onChange={e=>change({...draft,duration:Number(e.target.value)})}><option value={0}>{tr("Choose hours")}</option>{durations.map(n=><option key={n} value={n}>{n} {tr(n===1?"hour":"hours")}</option>)}</select></label>
      </div>
      <label>{tr("Task description")}<textarea rows={2} maxLength={500} value={tasks} onChange={e=>{setTasks(e.target.value);setManual(true);setChecked(false)}}/></label>
      {!taskOK&&<p>{tr("Describe the task in 10–500 characters.")}</p>}
      {review&&<label className="vc-check"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{tr("I checked the description against the latest visit details.")}</label>}
      {adjusted&&ai&&<p>{tr("Further AI replies use the conversation and may replace dropdown selections.")}</p>}
      {!!input.trim()&&<p>{tr("Send or clear your message before reviewing.")}</p>}
      <button className="btn primary wide" disabled={!ready||!taskOK||!!input.trim()||(review&&!checked)} onClick={()=>apply(draft,tasks.trim())}>{tr("Review in booking form")}</button>
    </section>}
  </div>
}
