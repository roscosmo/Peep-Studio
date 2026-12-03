import {useState,type ReactNode} from "react";
import {ChevronRight} from "lucide-react";

export function HierarchyBranch({label,icon,selected=false,onSelect,actions,children,defaultOpen=true}:{defaultOpen?:boolean;label:string;icon?:ReactNode;selected?:boolean;onSelect?:()=>void;actions?:ReactNode;children:ReactNode}){
 const [open,setOpen]=useState(defaultOpen);
 return <div className="hierarchy-branch">
  <div className={`hierarchy-branch-row ${selected?'tree-selected':''}`}>
   <button className="hierarchy-disclosure" aria-label={`${open?'Collapse':'Expand'} ${label}`} aria-expanded={open} onClick={()=>setOpen(v=>!v)}><ChevronRight size={14} style={{transform:open?'rotate(90deg)':undefined}}/></button>
   <button className="hierarchy-branch-name" onClick={onSelect??(()=>setOpen(v=>!v))}>{icon}{label}</button>
   {actions}
  </div>
  <div className="hierarchy-branch-children" hidden={!open}>{children}</div>
 </div>;
}
