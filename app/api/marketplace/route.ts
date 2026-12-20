import {cleanTurns,draftPlan} from "../../../lib/planner";
import {durations} from "../../../lib/marketplace";
import { rankDetails } from "../../../lib/matching";
import { env } from "cloudflare:workers";
import {windowFor,makeReport,reportQueries,reportArgs,type Group} from "../../../lib/operations";
import { authenticate } from "../../../lib/session";
import { areas,categories,languages,tiers,quote,validate,getWindow,score,isProfileGender,RequestData,Partner } from "../../../lib/marketplace";
export const dynamic="force-dynamic";
type Row=Record<string,any>;
function json(data:unknown,status=200){return Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}})}
function fail(message:string,status=400){return json({error:message},status)}
async function auth(req:Request){return authenticate(req,env)}
function parsePartner(row:Row,privateFields=false):Partner{const out:Partner={id:row.id,name:row.name,gender:isProfileGender(row.gender)?row.gender:"Prefer not to say",areas:JSON.parse(row.areas),categories:JSON.parse(row.categories),languages:JSON.parse(row.languages),tiers:JSON.parse(row.tiers),experience:row.experience,bio:row.bio,status:row.status,available:row.available,created:row.created};if(privateFields)out.email=row.email;return out}
function string(v:unknown,min:number,max:number):v is string{return typeof v==="string"&&v.trim().length>=min&&v.length<=max}
function choices(v:unknown,allowed:readonly string[]):v is string[]{return Array.isArray(v)&&v.length>0&&v.length<=allowed.length&&new Set(v).size===v.length&&v.every(x=>typeof x==="string"&&allowed.includes(x))}
const DB=()=>{if(!env.DB)throw Error("Database is unavailable.");return env.DB};
const requestSelect="r.id,r.name,r.tier,r.category,r.area,r.language,r.gender_preference,r.start,r.end,r.duration,r.price,r.budget,r.tasks,r.meeting,r.partner,r.preferred,r.status,r.rating,r.review,r.created,r.updated,p.name as partner_name";
const now=()=>new Date().toISOString();
async function state(req:Request){const u=await auth(req);const db=DB();const approved=await db.prepare("SELECT id,name,gender,areas,categories,languages,tiers,experience,bio,status,available,created FROM alongside_partners WHERE status='Approved' AND available=1 ORDER BY created DESC LIMIT 100").all<Row>();const publicPartners=approved.results.map(r=>parsePartner(r));
 if(!u)return {user:null,partners:publicPartners,bookings:[],assigned:[],profile:null,support:[]};
 const [mine,assigned,profile]=await Promise.all([db.prepare("SELECT "+requestSelect+" FROM alongside_requests r LEFT JOIN alongside_partners p ON r.partner=p.id WHERE r.customer=? ORDER BY r.created DESC LIMIT 100").bind(u.id).all<Row>(),db.prepare("SELECT "+requestSelect+" FROM alongside_requests r LEFT JOIN alongside_partners p ON r.partner=p.id WHERE r.partner=? ORDER BY r.created DESC LIMIT 100").bind(u.id).all<Row>(),db.prepare("SELECT * FROM alongside_partners WHERE id=?").bind(u.id).first<Row>()]);
 const support=await db.prepare("SELECT id,topic,body,status,response,created,updated FROM alongside_support WHERE owner=? ORDER BY created DESC LIMIT 100").bind(u.id).all<Row>();
 let admin=null;
 if(u.admin){const [requests,providers]=await Promise.all([db.prepare("SELECT "+requestSelect+",r.email,r.customer FROM alongside_requests r LEFT JOIN alongside_partners p ON r.partner=p.id ORDER BY r.created DESC LIMIT 200").all<Row>(),db.prepare("SELECT * FROM alongside_partners ORDER BY created DESC LIMIT 200").all<Row>()]);const tickets=await db.prepare("SELECT id,email,topic,body,status,response,created,updated FROM alongside_support ORDER BY created DESC LIMIT 200").all<Row>();admin={requests:requests.results,providers:providers.results.map(r=>parsePartner(r,true)),support:tickets.results}}
 return {user:{id:u.id,name:u.name,admin:u.admin},partners:publicPartners,bookings:mine.results,assigned:assigned.results,profile:profile?parsePartner(profile,true):null,support:support.results,admin}
}
export async function GET(req:Request){try{return json(await state(req))}catch(e){console.error("alongside state:",e instanceof Error?e.message:"unknown");return fail("Service temporarily unavailable. Please try again.",503)}}
export async function POST(req:Request){try{
 if((req.headers.has("origin")&&req.headers.get("origin")!==new URL(req.url).origin)||req.headers.get("sec-fetch-site")==="cross-site"||!req.headers.get("content-type")?.includes("application/json"))return fail("Invalid request origin or content type.",403);
 const u=await auth(req);if(!u)return fail("Sign in to continue.",401);
 let b:any;try{b=await req.json()}catch{return fail("Invalid request.")}if(!b||typeof b!=="object")return fail("Invalid request.");
 const db=DB(),a=b.action,stamp=now();
 if(a==="operationsReport"){
   if(!u.admin)return fail("Administrator access required.",403);
   if(![7,30,90].includes(b.days))return fail("Select 7, 30 or 90 days.");
   const at=Date.now(),range=windowFor(b.days,at);
   const groups:Group[]=[];
   let usageAvailable=true;
   for(const [section,sql] of reportQueries){
     try{
       const args=reportArgs(section,range);
       const statement=db.prepare(sql);
       const rows=await (args.length?statement.bind(...args):statement).all<Group>();
       groups.push(...rows.results);
     }catch(err){
       const reason=err instanceof Error&&err.message.includes("no such table")?"missing table":"query error";
       console.warn("[alongside-report]",section,reason);
       if(section==="usage"){usageAvailable=false;continue}
       return json({error:"Report unavailable",section},503)
     }
   }
   return json({...makeReport(b.days,at,groups),usageAvailable})

 }
  if(a==="planVisit"){
    let turns:string[];
    try{turns=cleanTurns(b.turns)}catch{return fail("Use up to six messages of 500 characters each.")}
    const ai=env.AI;
    if(!ai)return fail("Planner temporarily unavailable.",503);
    const bucket=Math.floor(Date.now()/3600000);
    const quota=await db.prepare(`INSERT INTO alongside_ai_usage (owner,bucket,uses) VALUES (?,?,1)
      ON CONFLICT(owner) DO UPDATE SET bucket=excluded.bucket,uses=CASE WHEN bucket=excluded.bucket THEN uses+1 ELSE 1 END
      WHERE bucket<>excluded.bucket OR uses<12`).bind("planner:"+u.id,bucket).run();
    if(!quota.meta.changes)return fail("Hourly planner limit reached.",429);
    try{
      return json(await draftPlan((model,input)=>ai.run(model,input),turns,{tiers,categories,areas,durations}))
    }catch{return fail("Planner temporarily unavailable.",503)}
  }
  if(a==="semanticMatch"){
  if(!env.AI)return fail("AI unavailable",503);
  const d={...b.request,meeting:"Public meeting point",budget:0,consent:true,preferred:""} as RequestData;
  const err=validate(d); if(err)return fail(err);
  const {start,end}=getWindow(d);
  const rows=await db.prepare(`SELECT p.id,p.name,p.gender,p.areas,p.categories,p.languages,p.tiers,p.experience,p.bio,p.status,p.available,p.created
    FROM alongside_partners p WHERE p.status='Approved' AND p.available=1 AND p.id<>?
    AND NOT EXISTS (SELECT 1 FROM alongside_requests r WHERE r.partner=p.id
      AND r.status IN ('Offered','Awaiting confirmation','Confirmed','In progress')
      AND r.start<? AND r.end>?) ORDER BY p.created DESC LIMIT 100`).bind(u.id,end,start).all<Row>();
  const candidates=rows.results.map(row=>parsePartner(row)).map(p=>({...p,score:score(p,d)})).filter(p=>p.score>0);
  if(candidates.length<2)return json({ids:candidates.map(p=>p.id),mode:"standard"});
  const bucket=Math.floor(Date.now()/3600000);
  const quota=await db.prepare(`INSERT INTO alongside_ai_usage (owner,bucket,uses) VALUES (?,?,1)
    ON CONFLICT(owner) DO UPDATE SET bucket=excluded.bucket,uses=CASE WHEN bucket=excluded.bucket THEN uses+1 ELSE 1 END
    WHERE bucket<>excluded.bucket OR uses<10`).bind(u.id,bucket).run();
  if(!quota.meta.changes)return fail("Hourly AI limit reached",429);
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
    const shortlist=candidates.sort((a,b)=>b.score-a.score);
    const details=await Promise.race([rankDetails(env.AI,d.tasks,shortlist),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error("Timeout")),8000)})]);
    return json({details,ids:[...details.map(row=>row.id),...shortlist.slice(12).map(p=>p.id)],mode:"semantic"});
  }catch{return fail("AI unavailable",503)}
  finally{clearTimeout(timer)}
 }
 if(a==="support"){if(!["Booking question","Safety concern","Privacy or data request","Other"].includes(b.topic)||!string(b.body,10,1200))return fail("Choose a topic and describe your issue (10–1200 characters).");const id=crypto.randomUUID();await db.prepare("INSERT INTO alongside_support (id,owner,email,topic,body,status,created,updated) VALUES (?,?,?,?,?,'Open',?,?)").bind(id,u.id,u.email,b.topic,b.body.trim(),stamp,stamp).run();return json({message:"Support request received. Check your account for a response; this is not an emergency service."},201)}
 if(a==="supportReply"){if(!u.admin)return fail("Not authorized.",403);if(!string(b.id,1,200)||!string(b.response,5,1200)||typeof b.resolved!=="boolean")return fail("Enter a response (5–1200 characters).");const q=await db.prepare("UPDATE alongside_support SET response=?,status=?,updated=? WHERE id=? AND status='Open'").bind(b.response.trim(),b.resolved?"Resolved":"Open",stamp,b.id).run();return q.meta.changes?json({message:"Support response saved."}):fail("Support ticket has already been resolved.",409)}
 if(a==="request"){
  if(!b.request||typeof b.request!=="object")return fail("Invalid request.");const d={...b.request,gender_preference:b.request.gender_preference===undefined?"No preference":b.request.gender_preference} as RequestData;const err=validate(d);if(err)return fail(err);
  if(!string(b.name,2,70))return fail("Enter your name (2–70 characters).");
  let preferred=null;
  if(d.preferred){if(!string(d.preferred,1,200))return fail("Invalid companion.");const p=await db.prepare("SELECT * FROM alongside_partners WHERE id=? AND status='Approved' AND available=1").bind(d.preferred).first<Row>();if(!p||p.id===u.id||!score(parsePartner(p),d))return fail("This companion is no longer suitable. Choose another or request a match.",409);preferred=p.id}
  const {start,end}=getWindow(d),id=crypto.randomUUID();
  const r=await db.prepare("INSERT INTO alongside_requests (id,customer,email,name,tier,category,area,language,gender_preference,start,end,duration,price,budget,tasks,meeting,preferred,status,created,updated) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'Requested',?,? WHERE NOT EXISTS (SELECT 1 FROM alongside_requests WHERE customer=? AND status NOT IN ('Completed','Cancelled','Declined') AND start<? AND end>?)").bind(id,u.id,u.email,b.name.trim(),d.tier,d.category,d.area,d.language,d.gender_preference,start,end,d.duration,quote(d.tier,d.duration),d.budget,d.tasks.trim(),d.meeting.trim(),preferred,stamp,stamp,u.id,end,start).run();
  if(!r.meta.changes)return fail("You already have an open request overlapping that time.",409);
  return json({id,message:"Request received. We will match you with an approved companion when available."},201)
 }
 if(a==="apply"){
  const p=b.application;if(!p||!string(p.name,2,70)||!string(p.bio,30,500)||!choices(p.areas,areas)||!choices(p.categories,categories)||!choices(p.languages,languages)||!choices(p.tiers,tiers.map(t=>t.id))||!Number.isInteger(p.experience)||p.experience<0||p.experience>50||!p.consent)return fail("Complete all application fields and accept the notice.");
  const gender=p.gender===undefined?"Prefer not to say":p.gender;if(!isProfileGender(gender))return fail("Choose a valid gender option.");
  const r=await db.prepare("INSERT INTO alongside_partners (id,email,name,gender,areas,categories,languages,tiers,experience,bio,status,available,created,updated) VALUES (?,?,?,?,?,?,?,?,?,?,'Pending',0,?,?) ON CONFLICT(id) DO UPDATE SET email=excluded.email,name=excluded.name,gender=excluded.gender,areas=excluded.areas,categories=excluded.categories,languages=excluded.languages,tiers=excluded.tiers,experience=excluded.experience,bio=excluded.bio,status='Pending',available=0,updated=excluded.updated WHERE alongside_partners.status IN ('Pending','Rejected')").bind(u.id,u.email,p.name.trim(),gender,JSON.stringify(p.areas),JSON.stringify(p.categories),JSON.stringify(p.languages),JSON.stringify(p.tiers),p.experience,p.bio.trim(),stamp,stamp).run();
  return r.meta.changes?json({message:"Application received. The operations team must review it before you can receive requests."}):fail("Your approved or paused profile cannot be edited here.",409)
 }
 if(a==="profileGender"){
  if(!isProfileGender(b.gender))return fail("Choose a valid gender option.");
  const r=await db.prepare("UPDATE alongside_partners SET gender=?,updated=? WHERE id=? AND status IN ('Approved','Paused','Pending')").bind(b.gender,stamp,u.id).run();
  return r.meta.changes?json({message:"Gender information updated."}):fail("No editable companion profile was found.",403);
 }
 if(a==="availability"){if(typeof b.available!=="boolean")return fail("Invalid availability.");const r=await db.prepare("UPDATE alongside_partners SET available=?,updated=? WHERE id=? AND status='Approved'").bind(b.available?1:0,stamp,u.id).run();return r.meta.changes?json({message:"Availability updated."}):fail("Only approved partners can change availability.",403)}
 if(a==="providerReview"){if(!u.admin)return fail("Not authorized.",403);if(!string(b.id,1,200)||!["Approved","Rejected","Paused"].includes(b.status))return fail("Invalid review.");if(b.status==="Approved"&&!b.screened)return fail("Confirm the applicant was manually screened.");const condition=b.status==="Approved"?"status IN ('Pending','Paused')":b.status==="Rejected"?"status='Pending'":"status='Approved'";const r=await db.prepare("UPDATE alongside_partners SET status=?,available=?,updated=? WHERE id=? AND "+condition).bind(b.status,b.status==="Approved"?1:0,stamp,b.id).run();return r.meta.changes?json({message:"Partner status updated."}):fail("This application cannot be changed to that status.",409)}
 if(a==="offer"){
  if(!u.admin)return fail("Not authorized.",403);if(!string(b.id,1,200)||!string(b.partner,1,200))return fail("Invalid assignment.");const [r,p]=await Promise.all([db.prepare("SELECT * FROM alongside_requests WHERE id=? AND status='Requested'").bind(b.id).first<Row>(),db.prepare("SELECT * FROM alongside_partners WHERE id=? AND status='Approved' AND available=1").bind(b.partner).first<Row>()]);if(!r||!p||r.customer===p.id||!score(parsePartner(p),r as any)||Date.parse(r.start)<=Date.now())return fail("Request or partner is unavailable.",409);
  const res=await db.prepare("UPDATE alongside_requests SET partner=?,status='Offered',updated=? WHERE id=? AND status='Requested' AND EXISTS (SELECT 1 FROM alongside_partners WHERE id=? AND status='Approved' AND available=1 AND (?='No preference' OR gender=?)) AND NOT EXISTS (SELECT 1 FROM alongside_requests AS x WHERE x.partner=? AND x.status IN ('Offered','Awaiting confirmation','Confirmed','In progress') AND x.start<? AND x.end>?)").bind(p.id,stamp,b.id,p.id,r.gender_preference,r.gender_preference,p.id,r.end,r.start).run();
  return res.meta.changes?json({message:"Assignment offered to the companion."}):fail("Companion is already reserved for this time.",409)
 }
 if(!string(b.id,1,200))return fail("Invalid request ID.");
 const r=await db.prepare("SELECT * FROM alongside_requests WHERE id=?").bind(b.id).first<Row>();if(!r)return fail("Request not found.",404);
 const customer=r.customer===u.id,partner=r.partner===u.id;if(!customer&&!partner&&!u.admin)return fail("Request not found.",404);
 if(a==="transition"){
  const next=b.next;let allowed=false,newPartner=r.partner;
  if(partner&&r.status==="Offered"&&next==="Awaiting confirmation"&&Date.parse(r.start)>Date.now()){const p=await db.prepare("SELECT id FROM alongside_partners WHERE id=? AND status='Approved' AND (?='No preference' OR gender=?)").bind(u.id,r.gender_preference,r.gender_preference).first();allowed=!!p;}
  if(partner&&r.status==="Offered"&&next==="Requested"){allowed=true;newPartner=null}
  if(customer&&r.status==="Awaiting confirmation"&&next==="Confirmed"&&Date.parse(r.start)>Date.now())allowed=true;
  if(partner&&r.status==="Confirmed"&&next==="In progress"&&Date.now()>=Date.parse(r.start)-30*60*1000&&Date.now()<Date.parse(r.end))allowed=true;
  if(partner&&r.status==="In progress"&&next==="Completed")allowed=true;
  if((customer||partner||u.admin)&&["Requested","Offered","Awaiting confirmation","Confirmed"].includes(r.status)&&next==="Cancelled")allowed=true;
  if(u.admin&&r.status==="Requested"&&next==="Declined")allowed=true;
  if(!allowed)return fail("This booking action is not allowed at its current stage or time.",409);
  const res=await db.prepare("UPDATE alongside_requests SET status=?,partner=?,updated=? WHERE id=? AND status=? AND (partner IS ? OR partner=?)").bind(next,newPartner,stamp,r.id,r.status,r.partner,r.partner).run();
  return res.meta.changes?json({message:"Request updated."}):fail("This request changed. Reload and try again.",409)
 }
 if(a==="review"){if(!customer||r.status!=="Completed"||r.rating!==null||!Number.isInteger(b.rating)||b.rating<1||b.rating>5||!string(b.review,0,500))return fail("Feedback can only be submitted once for a completed request.",409);const res=await db.prepare("UPDATE alongside_requests SET rating=?,review=?,updated=? WHERE id=? AND customer=? AND status='Completed' AND rating IS NULL").bind(b.rating,b.review.trim(),stamp,r.id,u.id).run();return res.meta.changes?json({message:"Thank you for your feedback."}):fail("Feedback already exists.",409)}
 if(a==="messages"||a==="message"){
  // Conversations open only after customer confirmation; unassigned requests do not expose a previous applicant's messages.
  if(!["Confirmed","In progress","Completed"].includes(r.status))return fail("Messaging opens after a customer confirms the companion.",409);
  if(a==="message"){if(!string(b.body,1,1000))return fail("Enter a message of 1–1000 characters.");await db.prepare("INSERT INTO alongside_messages (id,request,sender,role,body,created) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),r.id,u.id,customer?"Customer":partner?"Companion":"Support",b.body.trim(),stamp).run()}
  const list=await db.prepare("SELECT id,role,body,created,CASE WHEN sender=? THEN 1 ELSE 0 END AS mine FROM alongside_messages WHERE request=? ORDER BY created ASC LIMIT 300").bind(u.id,r.id).all();return json({messages:list.results})
 }
 return fail("Unknown action.");
 }catch(e){console.error("alongside API:",e instanceof Error?e.message:"unknown");return fail("Something went wrong. Please try again.",500)}}
