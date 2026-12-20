const day=86400000, offset=19800000
export const istDay=(ms:number)=>new Date(ms+offset).toISOString().slice(0,10)
export type Group={kind:string;label:string;n:number;amount:number;reviews:number;stars:number}
export type Report={usageAvailable?:boolean;asOf:string;days:number;hour:string;groups:Group[];daily:{date:string;count:number}[]}
export function windowFor(days:number,now:number){
  if(![7,30,90].includes(days))throw Error("Unsupported date range")
  const start=Math.floor((now+offset)/day)*day-offset-(days-1)*day
  return {start:new Date(start).toISOString(),end:new Date(now).toISOString(),bucket:Math.floor(now/3600000)}
}
export function makeReport(days:number,now:number,groups:Group[]):Report{
  const counts=new Map(groups.filter(g=>g.kind==="day").map(g=>[g.label,g.n]))
  const daily=Array.from({length:days},(_,i)=>{
    const date=istDay(now-(days-1-i)*day)
    return {date,count:counts.get(date)??0}
  })
  return {days,asOf:new Date(now).toISOString(),hour:new Date(Math.floor(now/3600000)*3600000).toISOString(),groups:groups.filter(g=>g.kind!=="day"),daily}
}
// Use simple parameterized statements so a missing AI table cannot disable booking metrics.
const inRange=" FROM alongside_requests WHERE created>=? AND created<=?"
export const reportQueries=[
 ["daily","SELECT 'day' AS kind,date(created,'+330 minutes') AS label,count(*) AS n,0 AS amount,0 AS reviews,0 AS stars"+inRange+" GROUP BY date(created,'+330 minutes')"],
 ["status","SELECT 'status' AS kind,status AS label,count(*) AS n,sum(price) AS amount,count(rating) AS reviews,coalesce(sum(rating),0) AS stars"+inRange+" GROUP BY status"],
 ["area","SELECT 'area' AS kind,area AS label,count(*) AS n,0 AS amount,0 AS reviews,0 AS stars"+inRange+" GROUP BY area"],
 ["category","SELECT 'category' AS kind,category AS label,count(*) AS n,0 AS amount,0 AS reviews,0 AS stars"+inRange+" GROUP BY category"],
 ["tier","SELECT 'tier' AS kind,tier AS label,count(*) AS n,0 AS amount,0 AS reviews,0 AS stars"+inRange+" GROUP BY tier"],
 ["companions",`SELECT 'companion' AS kind,p.name AS label,count(*) AS n,sum(v.price) AS amount,
 count(v.rating) AS reviews,coalesce(sum(v.rating),0) AS stars
 FROM alongside_requests v JOIN alongside_partners p ON p.id=v.partner
 WHERE v.created>=? AND v.created<=? AND v.status='Completed'
 GROUP BY p.id,p.name ORDER BY count(*) DESC,p.name,p.id LIMIT 10`],
 ["supply","SELECT 'supply' AS kind,'approved' AS label,count(*) AS n,0 AS amount,0 AS reviews,0 AS stars FROM alongside_partners WHERE status='Approved'"],
 ["availability","SELECT 'supply' AS kind,'available' AS label,count(*) AS n,0 AS amount,0 AS reviews,0 AS stars FROM alongside_partners WHERE status='Approved' AND available=1"],
 ["usage",`SELECT 'ai' AS kind,CASE WHEN owner LIKE 'planner:%' THEN 'planner' ELSE 'ranking' END AS label,
 sum(uses) AS n,0 AS amount,0 AS reviews,0 AS stars FROM alongside_ai_usage WHERE bucket=?
 GROUP BY CASE WHEN owner LIKE 'planner:%' THEN 'planner' ELSE 'ranking' END`]
] as const
export function reportArgs(section:string,w:ReturnType<typeof windowFor>){
 if(section==="usage")return [w.bucket]
 if(section==="availability"||section==="supply")return []
 return [w.start,w.end]
}
