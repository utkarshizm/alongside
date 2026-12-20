import { createRoot } from "react-dom/client";
import Home from "./page";
import "./globals.css";

const root=createRoot(document.getElementById("root")!)
if(new URLSearchParams(location.search).get("demo")==="1"){
  root.render(<p role="status">Opening demo…</p>)
  import("./GuestDemo").then(({default:Demo})=>root.render(<Demo/>))
    .catch(()=>root.render(<p role="alert">Demo unavailable. <a href="/">Return to Alongside</a></p>))
}else root.render(<Home />)
