import {useState} from "react"
import {areas} from "../lib/marketplace"
import {visitSteps} from "../lib/progress"
import {tr,locale} from "../lib/locale"
const hints:Record<string,[string,string]>={
 Requested:["The team looks for an available companion.","टीम उपलब्ध साथी ढूँढती है।"],
 Offered:["A companion is invited to accept the visit.","साथी को अनुरोध स्वीकार करने का प्रस्ताव भेजा जाता है।"],
 "Awaiting confirmation":["The customer reviews and confirms the companion.","ग्राहक साथी की जानकारी देखकर पुष्टि करते हैं।"],
 Confirmed:["Use Messages to agree on a public meeting point.","संदेश में मिलने की सार्वजनिक जगह तय करें।"],
 "In progress":["The companion has checked in.","साथी ने चेक इन कर लिया है।"],
 Completed:["The visit has ended. Customers can leave a review.","मुलाकात पूरी हो गई। ग्राहक अपनी राय दे सकते हैं।"],
 Cancelled:["This request was cancelled. No visit is scheduled.","अनुरोध रद्द हो गया। कोई मुलाकात तय नहीं है।"],
 Declined:["The team could not arrange this visit.","टीम इस मुलाकात की व्यवस्था नहीं कर सकी।"]
}
export function Timeline({status}:{status:string}){
 const [focus,select]=useState(status)
 const steps=visitSteps(status)
 const current=steps.indexOf(status)
 const active=steps.includes(focus)?focus:status
 return <details className="visit-track">
   <summary>{tr("Visit progress")} · {tr(status)}</summary>
   <ol>{steps.map((step,i)=><li key={step} data-past={i<current}>
    <button type="button" aria-pressed={active===step} aria-current={i===current?"step":undefined} onClick={()=>select(step)}>
     <span aria-hidden="true">{i<current?"✓":i+1}</span>{tr(step)}
    </button>
   </li>)}</ol>
   <p aria-live="polite"><b>{tr(active)}</b> · {hints[active]?.[locale()==="hi"?1:0]}</p>
 </details>
}

const points=[[46,37],[44,63],[81,72],[23,87],[17,21],[77,22]]
export function AreaMap({area,choose,book}:{area:string;choose:(x:string)=>void;book:()=>void}){
 return <div className="city-panel glass">
   <div className="city-grid" role="group" aria-label={tr("Service area")}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M63 -4 Q56 18 64 39 T61 78 L70 110" stroke="#459bb955" strokeWidth="3" fill="none"/>
      <g fill="none" stroke="currentColor" strokeWidth=".55" opacity=".5">
        <path d="M17 21 L46 37 L77 22 L81 72 L44 63 L23 87 M46 37 L44 63"/>
        <ellipse cx="46" cy="45" rx="25" ry="27" strokeDasharray="1 2"/>
      </g>
    </svg>
    {areas.map((a,i)=><button type="button" key={a} aria-pressed={area===a} onClick={()=>choose(a)}
     style={{left:points[i][0]+"%",top:points[i][1]+"%"}}>{tr(a)}</button>)}
   </div>
   <small>{tr("Schematic map · Choose an area")}</small>
   <button className="btn primary wide" type="button" onClick={book}>{tr("Plan a visit")} · {tr(area)}</button>
 </div>
}
export function Skeleton({kind}:{kind:"requests"|"profiles"|"analytics"|"demo"}){
 return <div role="status" className={"visit-load "+kind}>
  <span>{tr(({requests:"Loading requests…",profiles:"Loading profiles…",analytics:"Loading activity…",demo:"Opening demo…"})[kind])}</span>
  {[1,2,3].map(i=><div key={i} aria-hidden="true"><i/><i/><i/></div>)}
 </div>
}
