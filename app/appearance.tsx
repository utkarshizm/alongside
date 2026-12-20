"use client";
import {tr} from "../lib/locale"
import {Language} from "./Language"
import {resolveTheme} from "../lib/progress"

import {useEffect,useRef,useState} from "react";
import {Check,Monitor,Moon,Settings,Sun,X} from "lucide-react";

type Appearance = "light" | "dark" | "system";
const options = [
  {value:"light",label:"Light",Icon:Sun},
  {value:"dark",label:"Dark",Icon:Moon},
  {value:"system",label:"System",Icon:Monitor},
] as const;

export function AppearanceSettings(){
  const [appearance,setAppearance]=useState<Appearance>("system");
  const [reduce,setReduce]=useState(false);
  const [open,setOpen]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const root=document.documentElement;
    const saved=root.dataset.appearance;
    if(saved==="light"||saved==="dark"||saved==="system")setAppearance(saved);
    setReduce(root.dataset.motion==="reduced");
  },[]);
  useEffect(()=>{
    const media=window.matchMedia("(prefers-color-scheme: dark)");
    const apply=()=>{
      const root=document.documentElement;
      const pref=root.dataset.appearance||"system";
      root.dataset.theme=pref==="dark"||(pref==="system"&&media.matches)?"dark":"light";
    };
    media.addEventListener("change",apply);apply();
    return ()=>media.removeEventListener("change",apply);
  },[]);
  useEffect(()=>{
    const el=dialog.current;
    if(open&&el&&!el.open)el.showModal();
    if(!open&&el?.open)el.close();
  },[open]);
  function select(value:Appearance,button:HTMLButtonElement){
    const root=document.documentElement
    const next=resolveTheme(value,matchMedia("(prefers-color-scheme: dark)").matches)
    const doc=document as unknown as {startViewTransition?:(apply:()=>void)=>{finished:Promise<void>}}
    if(root.dataset.reveal)return
    const apply=()=>{
      root.dataset.appearance=value
      root.dataset.theme=next
      setAppearance(value)
      try{localStorage.setItem("alongsideAppearance",value)}catch{}
    }
    if(!doc.startViewTransition||reduce||matchMedia("(prefers-reduced-motion: reduce)").matches||next===root.dataset.theme)return apply()
    const r=button.getBoundingClientRect()
    root.style.setProperty("--tap-x",r.left+r.width/2+"px")
    root.style.setProperty("--tap-y",r.top+r.height/2+"px")
    root.dataset.reveal="on"
    const done=()=>{delete root.dataset.reveal}
    try{void doc.startViewTransition(apply).finished.then(done,()=>{done();apply()})}
    catch{done();apply()}
  }
  function toggleReduce(){
    const value=!reduce;
    document.documentElement.dataset.motion=value?"reduced":"system";
    setReduce(value);
    try{localStorage.setItem("alongsideMotion",value?"reduced":"system")}catch{}
  }
  function close(){setOpen(false);dialog.current?.close();trigger.current?.focus({preventScroll:true})}
  return <>
    <button ref={trigger} type="button" className="icon-button settings-trigger" aria-label={tr("Settings")} title={tr("Settings")} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><Settings size={21}/></button>
    <dialog ref={dialog} className="glass settings-dialog" aria-labelledby="settings-title" onCancel={e=>{e.preventDefault();close()}} onClose={()=>setOpen(false)} onClick={e=>{if(e.target===dialog.current){const r=dialog.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
      <div className="modal-head"><div className="small-icon"><Settings size={23}/></div><button type="button" className="icon-button" aria-label={tr("Close settings")} onClick={close}><X/></button></div>
      <h2 id="settings-title">{tr("Settings")}</h2>
      <p>{tr("Make Alongside feel like yours.")}</p>
      <Language/><div className="appearance-heading"><h3>{tr("Appearance")}</h3><span>{tr("Saved on this device")}</span></div>
      <div className="appearance-options" role="group" aria-label={tr("Appearance")}>
        {options.map(({value,label,Icon})=><button type="button" className={"appearance-option "+(appearance===value?"chosen":"")} key={value} onClick={e=>select(value,e.currentTarget)} aria-pressed={appearance===value}>
          <span className={"theme-preview preview-"+value} aria-hidden="true"><i/><i/><i/><i/></span>
          <span className="appearance-option-label"><Icon size={17}/>{tr(label)}{appearance===value&&<Check className="appearance-check" size={17}/>}</span>
        </button>)}
      </div>
      <p className="appearance-hint">{tr("System follows your device's light or dark appearance.")}</p>
      <div className="motion-setting"><div><h3>{tr("Reduce motion")}</h3><p>{tr("Minimize animations and transitions. Your device's accessibility preference is always respected.")}</p></div><button type="button" className={"motion-switch "+(reduce?"on":"")} role="switch" aria-label={tr("Reduce motion")} aria-checked={reduce} onClick={toggleReduce}><span/></button></div>
      <button type="button" className="btn primary wide" onClick={close}>{tr("Done")}</button>
    </dialog>
  </>
}
