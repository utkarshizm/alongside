import {useSyncExternalStore} from "react"
import {locale,setLocale,subscribe} from "../lib/locale"
export const useLocale=()=>useSyncExternalStore(subscribe,locale,()=>"en" as const)
export function Language(){
 const hi=useLocale()==="hi"
 return <button type="button" className="lang-switch" lang={hi?"en":"hi"} aria-label={hi?"Switch to English":"हिन्दी में देखें"} onClick={()=>setLocale(hi?"en":"hi")}>{hi?"English":"हिन्दी"}</button>
}
