import {Timeline} from "./VisitUI"
import {useLocale} from "./Language"
import {useState} from "react"
import {ArrowRight,ArrowUpRight,RotateCcw,Sparkles} from "lucide-react"
import {AppearanceSettings} from "./appearance"
import {compare,people,scenarios,seed,summary,type Sample} from "../lib/demoData"
import {money,quote} from "../lib/marketplace"
import "./guest-demo.css"

const tabs=["Matching","Companions","Visits","Analytics"]
const fee=(i:number,h:number)=>money(quote(i===11?"pro":i>=9?"help":"expert",h)??0)
function Person({index}:{index:number}){
 const p=people[index]
 return <div className="gd-person"><span aria-hidden="true">{p[1].split(" ").map(s=>s[0]).join("")}</span><div><h3>{p[1]}</h3><p>{p[2]} · {p[4]} years</p></div></div>
}
export default function GuestDemo(){
 useLocale()
 const [tab,setTab]=useState(0),[index,pick]=useState(0),[hi,hindi]=useState(false)
 function jump(n:number){setTab(n);window.scrollTo({top:0,behavior:"instant"})}
 const [hours,duration]=useState(2),[days,range]=useState(30)
 const [rows,save]=useState<Sample[]>(seed)
 const [limit,more]=useState(6)
 const [message,notice]=useState("")
 const [selected,choose]=useState("hybrid")
 const [filter,search]=useState("")
 const report=summary(rows,days)
 const result=compare(index,hi)
 const chosen=selected==="hybrid"?result.hybrid:result.standard
 const [percent,setPercent]=useState(false)
 function add(i:number){
   save(list=>[{person:i,age:0,hours,status:"Requested",rating:0},...list])
   notice("Sample request added for "+people[i][1]+". Analytics now includes it. No one was contacted.")
   jump(2);more(6)
 }
 function reset(){save(seed());notice("");pick(0);hindi(false);duration(2);range(30);choose("hybrid");search("");more(6);jump(0);setPercent(false)}
 const listed=people.map((p,i)=>({p,i})).filter(({p})=>p.join(" ").toLowerCase().includes(filter.trim().toLowerCase()))
 return <main className="site gd" id="main-content">
  <header className="gd-head glass"><a className="brand" href="/">alongside<span>.</span></a><span className="pill">Demo</span><AppearanceSettings/><a className="text-btn" href="/">Exit demo <ArrowUpRight size={15}/></a></header>
  <div className="gd-body">
   <div className="gd-title"><div><h1>Explore Alongside</h1><p>Fictional people, visits and reviews. Changes stay in this tab until you reload.</p></div>
    <button className="btn secondary small" onClick={reset}><RotateCcw size={15}/> Reset demo</button></div>
   <nav aria-label="Demo sections" className="gd-nav">{tabs.map((name,i)=><button key={name} aria-pressed={tab===i} onClick={()=>{jump(i);notice("")}}>{name}</button>)}</nav>
   {tab===0&&<section className="gd-panel glass">
    <div className="gd-title"><h2>Who would you choose?</h2><div className="gd-switch">{["English","हिन्दी"].map((label,i)=><button lang={i?"hi":"en"} key={label} aria-pressed={hi===!!i} onClick={()=>hindi(!!i)}>{label}</button>)}</div></div>
    <div className="gd-fields"><label>Example request<select value={index} onChange={e=>pick(+e.target.value)}>{scenarios.map(([s],i)=><option value={i} key={s}>{s}</option>)}</select></label>
    <label>Duration<select value={hours} onChange={e=>duration(+e.target.value)}>{[1,2,4,6,8].map(n=><option key={n} value={n}>{n} {n===1?"hour":"hours"}</option>)}</select></label></div>
    <blockquote lang={hi?"hi":"en"}>“{result.task}”</blockquote>
    <p>Central Delhi · {result.category} · Shopping expert</p>
    <div className="gd-choices">{(["standard","hybrid"] as const).map(mode=><div key={mode} className={"gd-choice"+(selected===mode?" picked":"")}>
      <small>{mode==="standard"?"RULES · FIRST CHOICE":"BGE-M3 · RECORDED FIRST CHOICE"}</small>
      <Person index={people.indexOf(result[mode])}/>
      <p>{mode==="standard"?"The three category specialists meet the same filters. Experience breaks the tie.":"The saved ranking combines 60% task similarity with 40% profile criteria."}</p>
      <button className="btn secondary small" aria-pressed={selected===mode} onClick={()=>choose(mode)}>{selected===mode?"Selected":"Select "+result[mode][1]}</button>
    </div>)}</div>
    <p>{result.standard===result.hybrid?"Both methods picked the same companion.":"AI changed the first choice from "+result.standard[1]+" to "+result.hybrid[1]+"."} This replays a synthetic test with nine profiles. No live inference runs here.</p>
    <div className="gd-title gd-bottom"><strong>{chosen[1]} · {fee(people.indexOf(chosen),hours)}</strong><button className="btn primary" onClick={()=>add(people.indexOf(chosen))}>Simulate request <ArrowRight size={16}/></button></div>
   </section>}
   {tab===1&&<section><label>Find a sample companion<input type="search" value={filter} placeholder="Search by name, skill or area" onChange={e=>search(e.target.value)}/></label>
    <div className="gd-grid">{listed.map(({p,i})=><article key={p[0]} className="gd-panel glass"><Person index={i}/><p>{p[3]} · Hindi & English</p><p>Sample review</p><q>{p[5]}</q>
     <button className="text-btn" onClick={()=>{if(i<9){pick(i);jump(0);choose("hybrid")}else add(i)}}>{i<9?"Try this example":"Simulate "+hours+" h · "+fee(i,hours)}</button></article>)}</div>
    {!listed.length&&<p>No matching profiles. Try another skill or area.</p>}</section>}
   {tab===2&&<section className="gd-panel glass"><div className="gd-title"><h2>Sample visits</h2><button className="text-btn" onClick={()=>jump(3)}>View analytics →</button></div>
    {message&&<p role="status" className="gd-note">{message}</p>}
    {rows.slice(0,limit).map((r,i)=><article className="gd-visit" key={i}><div><Person index={r.person}/><p>{r.age?r.age+" days ago":"Today"} · {r.hours} h · {fee(r.person,r.hours)} · {r.status}</p>
    <Timeline key={r.status} status={r.status}/>{r.rating>0&&<p>{r.rating}/5 · {people[r.person][5]}</p>}</div>
    {r.status==="Requested"&&<button className="btn secondary small" onClick={()=>{save(rows.map((x,j)=>j===i?{...x,status:"Cancelled"}:x));notice("Sample request cancelled.")}}>Cancel sample</button>}</article>)}
    {limit<rows.length&&<button className="text-btn" onClick={()=>more(limit+6)}>Show more visits</button>}</section>}
   {tab===3&&<section className="gd-panel glass"><div className="gd-title"><h2>Sample activity</h2><div className="gd-switch">{[7,30,90].map(n=><button key={n} aria-pressed={days===n} onClick={()=>range(n)}>{n} days</button>)}</div></div>
    <div className="gd-grid">{[["Requests",report.total],["Completed",report.completed],["Cancelled",report.cancelled]].map(([k,v])=><div className="gd-kpi" key={k}>{k}<strong>{v}</strong></div>)}</div>
    <h3>Daily requests</h3><div className="gd-chart" aria-hidden="true">{report.daily.map((n,i)=><i key={i} title={n+" requests"} style={{height:(100*n/Math.max(1,...report.daily))+"%"}}/>)}</div>
    <div className="gd-title"><small>{days-1} days ago</small><small>Today · {report.daily.at(-1)}</small></div>
    <details><summary>Daily counts, oldest first</summary><p>{report.daily.join(" · ")}</p></details>
    <div className="gd-title"><h3>Demand by area</h3><button className="text-btn" onClick={()=>setPercent(!percent)}>{percent?"Show counts":"Show percentages"}</button></div>
    {report.areas.map(a=><div className="gd-area" key={a.name}><span>{a.name}</span><progress value={a.n} max={report.total} aria-label={a.name}/><strong>{percent?Math.round(a.n/report.total*100)+"%":a.n}</strong></div>)}
   </section>}
   <p className="gd-foot"><Sparkles size={15}/> Demo only · No payments, messages or real bookings.</p>
  </div>
 </main>
}
