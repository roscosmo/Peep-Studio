import {useEffect,useRef,useState,type ReactNode,type PointerEvent as ReactPointerEvent} from 'react';
import {borderPoint} from './flowBorder';
import type {Point} from './model';
export type FlowSocketState={kind:'entry'|'exit';connected:boolean};
export type SocketRender=(id:string,p:Point,internal?:{onPointerDown:(e:ReactPointerEvent)=>void;'data-flow-input'?:string;'data-flow-wire-source'?:boolean;'data-flow-wire-target'?:'valid'|'invalid'},state?:FlowSocketState)=>ReactNode;
export function FlowSocket({id,label,position,move,render,internal,changed,direct,connected}:{id:string;label:string;position:Point;move:(p:Point)=>void;render:SocketRender;internal?:Parameters<SocketRender>[2];changed?:(p:Point)=>void;direct?:boolean;connected:boolean}){
 const ring=useRef<HTMLButtonElement>(null),cleanup=useRef<()=>void>(()=>{}),[draft,setDraft]=useState<Point|null>(null);
 useEffect(()=>()=>cleanup.current(),[]);
 useEffect(()=>{setDraft(null);},[position.x,position.y]);
 const p=draft??position;
 return <>{!direct&&<button ref={ring} type="button" className="flow-socket-grip nodrag nopan" aria-label={`Move ${label} socket`} title={`Move ${label} socket`} style={{left:`${p.x*100}%`,top:`${p.y*100}%`}} onPointerDown={e=>{
  if(e.button!==0)return;e.preventDefault();e.stopPropagation();const box=ring.current!.parentElement!.getBoundingClientRect(),pointer=e.pointerId;let next=position;
  const cancel=()=>{cleanup.current();setDraft(null);changed?.(position);};
  const update=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;event.preventDefault();next=borderPoint({x:(event.clientX-box.left)/box.width,y:(event.clientY-box.top)/box.height});setDraft(next);changed?.(next);};
  const finish=(event:PointerEvent)=>{if(event.pointerId!==pointer)return;if(event.type==='pointercancel'){cancel();return;}cleanup.current();move(next);setDraft(null);};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel();}};
  cleanup.current();window.addEventListener('pointermove',update,{passive:false});window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);window.addEventListener('keydown',key,true);window.addEventListener('blur',cancel);cleanup.current=()=>{window.removeEventListener('pointermove',update);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',finish);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',cancel);};
 }}/>}{render(id,p,internal,{kind:id==='in'?'entry':'exit',connected})}</>;
}
