import {useEffect,useState} from "react"
import {money,tiers} from "../lib/marketplace"
import type {Group,Report} from "../lib/operations"
import "./operations.css"
import {Skeleton} from "./VisitUI"

const clock=(iso:string)=>new Date(iso).toLocaleTimeString("en-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hour12:false})
const short=(date:string)=>new Date(date+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"})
const rating=(g?:Group)=>g?.reviews?(g.stars/g.reviews).toFixed(1)+" / 5":"—"
function Distribution({title,rows}:{title:string;rows:Group[]}){
 const total=rows.reduce((s,r)=>s+r.n,0)
 return <article className="glass op-box">
  <h3>{title}</h3>
  {!total&&<p>No requests in this period.</p>}
  {rows.map(r=><div className="op-row" key={r.label}>
    <span>{r.kind==="tier"?tiers.find(t=>t.id===r.label)?.name||r.label:r.label}</span>
    <strong>{r.n} · {Math.round(100*r.n/total)}%</strong>
    <div><i style={{width:(100*r.n/total)+"%"}}/></div>
  </div>)}
 </article>
}
function Trend({daily}:{daily:Report["daily"]}){
 const [index,select]=useState(daily.length-1)
 const peak=Math.max(1,...daily.map(d=>d.count))
 const point=daily[index]||daily[daily.length-1]
 return <article className="glass op-box">
  <div className="op-head"><h3>Daily requests</h3><strong aria-live="polite">{short(point.date)} · {point.count}</strong></div>
  <div className="op-bars" aria-hidden="true">{daily.map((d,i)=>
    <div key={d.date} onPointerEnter={()=>select(i)} onClick={()=>select(i)} className={i===index?"op-selected":""}>
      <i style={{height:(100*d.count/peak)+"%"}}/>
    </div>)}</div>
  <input type="range" aria-label="Inspect daily requests" aria-valuetext={short(point.date)+", "+point.count+" requests"} min={0} max={daily.length-1} value={index} onChange={e=>select(Number(e.target.value))}/>
  <div className="op-head"><small>{short(daily[0].date)}</small><small>{short(daily[daily.length-1].date)}</small></div>
 </article>
}
export function OperationsReport({snapshot}:{snapshot:unknown}){
 const [days,setDays]=useState(30)
 const [data,setData]=useState<Report|null>(null)
 const [failed,setFailed]=useState("")
 const [retry,setRetry]=useState(0)
 useEffect(()=>{
  const control=new AbortController()
  setData(null);setFailed("")
  async function load(){
    try{
      const response=await fetch("/api/marketplace",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"operationsReport",days}),signal:control.signal})
      if(!response.ok){
        const reason=await response.json().catch(()=>({})) as {section?:string}
        const part=typeof reason?.section==="string" && /^[a-z]{1,20}$/.test(reason.section)?" · "+reason.section:""
        const hint=response.status===401?"Session expired. Sign in again.":response.status===403?"Check your admin session and site origin.":response.status===400?"Check the deployed API version.":"Check Worker logs."
        if(!control.signal.aborted)setFailed("Report unavailable (HTTP "+response.status+part+"). "+hint)
        return
      }
      const report:Report=await response.json()
      if(!control.signal.aborted)setData(report)
    }catch{if(!control.signal.aborted)setFailed("Could not read the report response. Check your connection and Worker logs.")}
  }
  void load()
  return ()=>control.abort()
 },[snapshot,days,retry])
 const range=<div className="op-head"><h2>Service activity</h2><div className="op-range">{[7,30,90].map(n=><button key={n} aria-pressed={n===days} onClick={()=>setDays(n)}>{n} days</button>)}</div></div>
 if(!data||data.days!==days)return <section className="op-report">{range}{failed?<div role="alert">{failed} <button className="text-btn" onClick={()=>setRetry(r=>r+1)}>Retry</button></div>:<Skeleton kind="analytics"/>}</section>
 const by=(k:string)=>data.groups.filter(g=>g.kind===k).sort((a,b)=>b.n-a.n||a.label.localeCompare(b.label))
 const find=(k:string,l:string)=>data.groups.find(g=>g.kind===k&&g.label===l)
 const count=(k:string,l:string)=>find(k,l)?.n??0
 const done=find("status","Completed"),cancel=count("status","Cancelled")
 const total=data.daily.reduce((sum,d)=>sum+d.count,0)
 const share=(n:number)=>total?(n*100/total).toFixed(1)+"% of requests":"No requests"
 const people=by("companion")
 return <section className="op-report">
  {range}
  <p>Requests created {short(data.daily[0].date)} – {short(data.daily[days-1].date)}, including today through {clock(data.asOf)} IST. Status reflects the latest update.</p>
  <div className="op-kpis">{[
    ["Requests",total,"All service areas"],
    ["Completed",done?.n??0,share(done?.n??0)],
    ["Cancelled",cancel,share(cancel)],
    ["Completed estimates",money(done?.amount??0),"Service fees only · no payment data"]
  ].map(([name,value,note])=><article className="glass op-box" key={name}><span>{name}</span><strong>{value}</strong><small>{note}</small></article>)}</div>
  {!total&&<div className="inline-note">No requests yet for these dates. Try a longer period or refresh after a request arrives.</div>}
  <Trend key={data.asOf+days} daily={data.daily}/>
  <div className="op-pairs">
    <Distribution title="Request status" rows={by("status")}/>
    <Distribution title="Service mix" rows={by("tier")}/>
    <Distribution title="Demand by area" rows={by("area")}/>
    <Distribution title="Occasions" rows={by("category")}/>
  </div>
  <article className="glass op-box">
    <div className="op-head"><h3>Companion activity</h3><small>Average rating {rating(done)} · {done?.reviews??0} reviews</small></div>
    <p>Up to 10 companions by completed visits in this group of requests.</p>
    {people.length?<div className="op-scroll"><table><thead><tr><th>Companion</th><th>Completed</th><th>Rating</th><th>Reviews</th></tr></thead><tbody>
      {people.map((p,i)=><tr key={i}><td>{p.label}</td><td>{p.n}</td><td>{rating(p)}</td><td>{p.reviews}</td></tr>)}
    </tbody></table></div>:<p>No completed visits with an assigned companion.</p>}
  </article>
  <h2>Current activity</h2>
  <div className="op-pairs">
   <article className="glass op-box"><h3>Companion network</h3>
    <strong>{count("supply","available")} of {count("supply","approved")} approved</strong>
    <p>Marked available now. Individual times still need confirmation.</p></article>
   <article className="glass op-box"><h3>AI attempts · since {clock(data.hour)} IST</h3>
    {data.usageAvailable===false?<p>AI counters unavailable. Booking metrics are still available.</p>:<><strong>{count("ai","planner")} planner · {count("ai","ranking")} ranking</strong>
    <p>Calls counted against hourly limits, including failed attempts. Counters reset on the UTC hour. The date filter does not affect this section.</p></>}</article>
  </div>
 </section>
}
