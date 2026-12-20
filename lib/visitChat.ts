export type Visit = {tier:string;category:string;area:string;duration:number}
export const blank:Visit={tier:"",category:"",area:"",duration:0}

const words=["zero","one","two","three","four","five","six","seven","eight"]
const hindiAreas:Record<string,string>={"South Delhi":"दक्षिण दिल्ली","Central Delhi":"मध्य दिल्ली","East Delhi":"पूर्वी दिल्ली","West Delhi":"पश्चिम दिल्ली",Noida:"नोएडा",Gurugram:"गुरुग्राम"}
const hindiHours=["","एक","दो","","चार","","छह","","आठ"]
// Only replace explicit visit fields. Preserve ambiguous text for human review.
export function syncDescription(text:string, before:Visit, after:Visit){
  if(before.area && after.area && before.area!==after.area){
    if(hindiAreas[before.area] && hindiAreas[after.area])
      text=text.replaceAll(hindiAreas[before.area],hindiAreas[after.area])
    const escaped=before.area.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")
    text=text.replace(new RegExp("\\b"+escaped+"\\b","gi"),after.area)
  }
  if(before.duration && after.duration && before.duration!==after.duration){
    const n=before.duration
    if(hindiHours[n] && hindiHours[after.duration]){
      const hindi=new RegExp("(?<![\\p{L}\\p{M}\\d])(?:"+hindiHours[n]+"|"+n+")\\s*घंट(?:े|ा)","gu")
      text=text.replace(hindi,hindiHours[after.duration]+(after.duration===1?" घंटा":" घंटे"))
    }
    const pattern=new RegExp("\\b(?:"+n+"|"+words[n]+")[ -]*(?:hours?|hrs?)\\b","gi")
    text=text.replace(pattern,after.duration+(after.duration===1?" hour":" hours"))
  }
  return text
}

export function replyFor(d:Visit,hindi:boolean){
  if(!d.category||!d.tier)return hindi?"किस काम में मदद चाहिए?":"What would you like help buying or preparing?"
  if(!d.area)return hindi?"किस इलाके में मिलना है?":"Which area should we plan for?"
  if(!d.duration)return hindi?"कितने घंटे चाहिए?":"How many hours would you like?"
  return hindi?"आपका ड्राफ़्ट तैयार है। कुछ बदलना है?":"Your draft is ready. You can edit it below or tell me what to change."
}

export function mergeBasic(previous:Visit, guess:Visit, message:string, areas:string[]){
  const area=areas.find(a=>message.toLowerCase().includes(a.toLowerCase()))
  const length=message.match(/\b(\d+|one|two|three|four|five|six|seven|eight)\s*(?:hours?|hrs?)\b/i)
  const n=length?Number(length[1])||words.indexOf(length[1].toLowerCase()):0
  const task=/wedding|shaadi|bridal|fabric|diwali|festival|birthday|party|grocery|groceries|furniture|laptop|phone|computer|appliance|compare|coordinate|errand|shopping/i.test(message)
  return {
    tier:(!previous.tier||task)?guess.tier:previous.tier,
    category:(!previous.category||task)?guess.category:previous.category,
    area:area||previous.area,
    duration:length?([1,2,4,6,8].includes(n)?n:0):previous.duration
  }
}
