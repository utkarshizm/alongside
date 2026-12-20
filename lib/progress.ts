const steps=["Requested","Offered","Awaiting confirmation","Confirmed","In progress","Completed"]
export function visitSteps(status:string){
  return steps.includes(status)?steps:["Requested",status]
}
export function resolveTheme(choice:string,dark:boolean){
  return choice==="dark"||(choice==="system"&&dark)?"dark":"light"
}
