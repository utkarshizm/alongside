type Candidate = {id:string; bio:string; categories:string[]; score:number};
type Inference = {run:(model:string,input:{text:string[]})=>Promise<unknown>};
function cosine(a:number[],b:number[]){
  if(!a.length || a.length!==b.length) throw Error("Dimension mismatch");
  let dot=0,aa=0,bb=0;
  for(let i=0;i<a.length;i++){
    if(!Number.isFinite(a[i]) || !Number.isFinite(b[i])) throw Error("Invalid vector");
    dot+=a[i]*b[i]; aa+=a[i]**2; bb+=b[i]**2;
  }
  const result=dot/Math.sqrt(aa*bb);
  if(!Number.isFinite(result)) throw Error("Invalid similarity");
  return Math.max(0,Math.min(1,result));
}
const clean=(s:string)=>s.replace(/\S+@\S+|https?:\/\/\S+|\+?\d[\d ()-]{7,}\d/gi," ").slice(0,500);
export async function rankDetails(ai:Inference,task:string,profiles:Candidate[]){
  const list=profiles.slice().sort((a,b)=>b.score-a.score).slice(0,12);
  if(list.length<2) return [];
  const text=[clean(task),...list.map(p=>p.categories.join(", ")+". "+clean(p.bio))];
  const result=await ai.run("@cf/baai/bge-m3",{text}) as {data:number[][]};
  if(!Array.isArray(result?.data)||result.data.length!==text.length) throw Error("Missing vectors");
  return list.map((p,i)=>({
    id:p.id, rules:0.4*p.score, task:60*cosine(result.data[0],result.data[i+1])
  })).sort((a,b)=>(b.rules+b.task)-(a.rules+a.task));
}

// Preserve the ID-only interface used by the benchmark.
export async function rank(ai:Inference,task:string,profiles:Candidate[]){
  return (await rankDetails(ai,task,profiles)).map(row=>row.id);
}
