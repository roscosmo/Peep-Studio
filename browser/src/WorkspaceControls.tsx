import {createContext,useContext,useLayoutEffect,useRef,useState,type ReactNode,type ButtonHTMLAttributes} from 'react';
import {createPortal} from 'react-dom';

type Slots={left:HTMLElement|null;view:HTMLElement|null;zoom:HTMLElement|null};
const ControlsContext=createContext<Slots|null>(null);
export const toolIcon=(name:string)=>`${import.meta.env.BASE_URL}tool-icons/${name}.png`;
export function ToolIcon({name}:{name:string}){return <img className="workspace-tool-icon" src={toolIcon(name)} alt=""/>;}

export function WorkspaceSeparator({className=''}:{className?:string}){return <span className={`workspace-separator ${className}`.trim()} role="separator" aria-orientation="vertical"/>;}

/** Same geometry and state treatment in every workspace; popover forms stay local. */
export function WorkspaceButton({className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>){return <button {...props} className={`workspace-tool ${className}`.trim()}/>;}

/** Shared presentation only. Workspace adapters retain gestures and authoring semantics. */
export function WorkspaceChrome({children,enabled=true}:{children:ReactNode;enabled?:boolean}){
 const [left,setLeft]=useState<HTMLDivElement|null>(null),[view,setView]=useState<HTMLDivElement|null>(null),[zoom,setZoom]=useState<HTMLDivElement|null>(null);
 const [viewOpen,setViewOpen]=useState(false),[leftOpen,setLeftOpen]=useState(false);
 const root=useRef<HTMLDivElement>(null),right=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{if(!root.current||!right.current)return;const measure=()=>root.current?.style.setProperty('--workspace-view-width',`${right.current?.getBoundingClientRect().width??0}px`);const observer=new ResizeObserver(measure);observer.observe(right.current);measure();return()=>observer.disconnect();},[]);
 return <div ref={root} className={`workspace-chrome${enabled?'':' controls-disabled'}`} onKeyDown={e=>{if(e.key==='Escape'&&(viewOpen||leftOpen)){setViewOpen(false);setLeftOpen(false);e.stopPropagation();}}}><ControlsContext.Provider value={{left,view,zoom}}>{children}
  <div className="workspace-panel workspace-panel-left" aria-label="Workspace controls" data-left-open={leftOpen}><button className="workspace-tool workspace-left-toggle workspace-tool-text" aria-label="Workspace tools" aria-expanded={leftOpen} onClick={()=>{setLeftOpen(v=>!v);setViewOpen(false);}}>Tools</button><div className="workspace-left-options" ref={setLeft}/></div>
  <div className="workspace-panel workspace-panel-view" aria-label="View controls" data-view-open={viewOpen} ref={right}>
   <button className="workspace-tool workspace-view-toggle workspace-tool-text" aria-label="View" aria-expanded={viewOpen} onClick={()=>{setViewOpen(v=>!v);setLeftOpen(false);}}>View</button><div className="workspace-view-content"><div className="workspace-view-options" ref={setView}/>
   <div className="workspace-zoom-slot" ref={setZoom}/></div>
  </div>
 </ControlsContext.Provider></div>;
}
export function WorkspaceControl({side='left',children}:{side?:keyof Slots;children:ReactNode}){
 const slots=useContext(ControlsContext),content=<div className={`workspace-control-chunk workspace-control-${side}`} onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}>{children}</div>;
 return slots?(slots[side]?createPortal(content,slots[side]!):null):<div className={`workspace-panel workspace-panel-fallback workspace-panel-${side}`}>{content}</div>;
}
export function ZoomControls({zoom,out,inside,reset,fit,label='Canvas zoom',outLabel='Zoom out',inLabel='Zoom in'}:{zoom:number;out:()=>void;inside:()=>void;reset?:()=>void;fit?:()=>void;label?:string;outLabel?:string;inLabel?:string}){
 return <div className="workspace-zoom" role="group" aria-label={label}>
  <WorkspaceButton aria-label={outLabel} title={outLabel} onClick={out}><ToolIcon name="zoom_out"/></WorkspaceButton>
  {reset?<WorkspaceButton className="workspace-zoom-value" aria-label={`Zoom ${Math.round(zoom*100)} percent. Reset to 100 percent`} title="Reset to 100%" onClick={reset}>{Math.round(zoom*100)}%</WorkspaceButton>:<output className="workspace-zoom-value workspace-tool-text">{Math.round(zoom*100)}%</output>}
  <WorkspaceButton aria-label={inLabel} title={inLabel} onClick={inside}><ToolIcon name="zoom_in"/></WorkspaceButton>
  {fit&&<WorkspaceButton aria-label="Fit" title="Fit view" onClick={fit}><ToolIcon name="zoom_fit"/></WorkspaceButton>}
 </div>;
}
