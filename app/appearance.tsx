"use client";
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
  function select(value:Appearance){
    const root=document.documentElement;
    root.dataset.appearance=value;
    root.dataset.theme=value==="dark"||(value==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light";
    setAppearance(value);
    try{localStorage.setItem("alongsideAppearance",value)}catch{}
  }
  function toggleReduce(){
    const value=!reduce;
    document.documentElement.dataset.motion=value?"reduced":"system";
    setReduce(value);
    try{localStorage.setItem("alongsideMotion",value?"reduced":"system")}catch{}
  }
  function close(){setOpen(false);dialog.current?.close();trigger.current?.focus({preventScroll:true})}
  return <>
    <button ref={trigger} type="button" className="icon-button settings-trigger" aria-label="Settings" title="Settings" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><Settings size={21}/></button>
    <dialog ref={dialog} className="glass settings-dialog" aria-labelledby="settings-title" onCancel={e=>{e.preventDefault();close()}} onClose={()=>setOpen(false)} onClick={e=>{if(e.target===dialog.current){const r=dialog.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
      <div className="modal-head"><div className="small-icon"><Settings size={23}/></div><button type="button" className="icon-button" aria-label="Close settings" onClick={close}><X/></button></div>
      <h2 id="settings-title">Settings</h2>
      <p>Make Alongside feel like yours.</p>
      <div className="appearance-heading"><h3>Appearance</h3><span>Saved on this device</span></div>
      <div className="appearance-options" role="group" aria-label="Appearance">
        {options.map(({value,label,Icon})=><button type="button" className={"appearance-option "+(appearance===value?"chosen":"")} key={value} onClick={()=>select(value)} aria-pressed={appearance===value}>
          <span className={"theme-preview preview-"+value} aria-hidden="true"><i/><i/><i/><i/></span>
          <span className="appearance-option-label"><Icon size={17}/>{label}{appearance===value&&<Check className="appearance-check" size={17}/>}</span>
        </button>)}
      </div>
      <p className="appearance-hint">System follows your device's light or dark appearance.</p>
      <div className="motion-setting"><div><h3>Reduce motion</h3><p>Minimize animations and transitions. Your device's accessibility preference is always respected.</p></div><button type="button" className={"motion-switch "+(reduce?"on":"")} role="switch" aria-label="Reduce motion" aria-checked={reduce} onClick={toggleReduce}><span/></button></div>
      <button type="button" className="btn primary wide" onClick={close}>Done</button>
    </dialog>
  </>
}
