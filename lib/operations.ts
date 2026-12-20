const day=86400000, offset=19800000
export const istDay=(ms:number)=>new Date(ms+offset).toISOString().slice(0,10)
export type Group={kind:string;label:string;n:number;amount:number;reviews:number;stars:number}
export type Report={asOf:string;days:number;hour:string;groups:Group[];daily:{date:string;count:number}[]}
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
// One consistent snapshot. Customer notes, contacts and individual AI usage never enter the response.
export const reportSQL=`
WITH visits AS (
 SELECT created,status,category,tier,area,partner,price,rating
 FROM alongside_requests WHERE created>=? AND created<=?
), companions AS (
 SELECT p.id,p.name,count(*) n,sum(v.price) amount,count(v.rating) reviews,coalesce(sum(v.rating),0) stars
 FROM visits v JOIN alongside_partners p ON p.id=v.partner
 WHERE v.status='Completed' GROUP BY p.id,p.name ORDER BY n DESC,p.name,p.id LIMIT 10
)
SELECT 'day' kind,date(created,'+330 minutes') label,count(*) n,0 amount,0 reviews,0 stars FROM visits GROUP BY 2
UNION ALL SELECT 'status',status,count(*),sum(price),count(rating),coalesce(sum(rating),0) FROM visits GROUP BY status
UNION ALL SELECT 'area',area,count(*),0,0,0 FROM visits GROUP BY area
UNION ALL SELECT 'category',category,count(*),0,0,0 FROM visits GROUP BY category
UNION ALL SELECT 'tier',tier,count(*),0,0,0 FROM visits GROUP BY tier
UNION ALL SELECT 'companion',name,n,amount,reviews,stars FROM companions
UNION ALL SELECT 'supply','approved',count(*),0,0,0 FROM alongside_partners WHERE status='Approved'
UNION ALL SELECT 'supply','available',count(*),0,0,0 FROM alongside_partners WHERE status='Approved' AND available=1
UNION ALL SELECT 'ai',CASE WHEN owner LIKE 'planner:%' THEN 'planner' ELSE 'ranking' END,sum(uses),0,0,0
 FROM alongside_ai_usage WHERE bucket=? GROUP BY 2
`
