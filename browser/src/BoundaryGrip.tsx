import {useEffect,useLayoutEffect,useRef,type PointerEvent as ReactPointerEvent} from 'react';
import type {Point} from './model';
import {borderSide} from './flowBorder';
import {BoundaryDrag,boundaryStep} from './boundaryLayout';
import {diagnostics} from './diagnostics';

/** Label is the layout grip; the independent socket core remains the wiring target. */
export function BoundaryGrip(p:{label:string;point:Point;disabled:boolean;iconOnly?:boolean;select?:()=>void;preview:(point:Point|null)=>void;commit:(point:Point)=>void}){
 const drag=useRef(new BoundaryDrag()),element=useRef<HTMLButtonElement|null>(null),cleanup=useRef<(()=>void)|null>(null),clickCleanup=useRef<(()=>void)|null>(null);
 useLayoutEffect(()=>{
  const button=element.current,card=button?.closest('.scene-overview-card') as HTMLElement|null;if(!button||!card)return;
  const contain=()=>{button.style.translate='none';const r=button.getBoundingClientRect(),c=card.getBoundingClientRect(),scale=c.width/card.offsetWidth;
   const dx=Math.max(c.left+8*scale-r.left,Math.min(0,c.right-8*scale-r.right)),dy=Math.max(c.top+8*scale-r.top,Math.min(0,c.bottom-8*scale-r.bottom));
   button.style.translate=`${dx/scale}px ${dy/scale}px`;
  };
  contain();const observer=new ResizeObserver(contain);observer.observe(card);observer.observe(button);return()=>observer.disconnect();
 },[p.point.x,p.point.y,p.label,p.iconOnly]);
 function release(){
  cleanup.current?.();cleanup.current=null;
  clickCleanup.current?.();clickCleanup.current=null;
  const id=drag.current.pointerId;if(id!==undefined)diagnostics.count('layout.socketCancels');drag.current.cancel();
  if(id!==undefined&&element.current?.hasPointerCapture(id))element.current.releasePointerCapture(id);
 }
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&drag.current.pointerId!==undefined){e.preventDefault();e.stopPropagation();release();}};window.addEventListener('keydown',key,true);window.addEventListener('blur',release);return()=>{window.removeEventListener('keydown',key,true);window.removeEventListener('blur',release);release();};},[]);
 useEffect(()=>{if(p.disabled)release();},[p.disabled]);
 function begin(e:ReactPointerEvent<HTMLButtonElement>){
  if(e.button!==0)return;e.preventDefault();e.stopPropagation();release();
  diagnostics.count('layout.socketDrags');const button=e.currentTarget;button.focus();p.select?.();
  const rect=button.closest('.scene-overview-card')!.getBoundingClientRect(),id=e.pointerId;
  drag.current.begin(id,{x:e.clientX,y:e.clientY},p.point,rect,p.preview,p.commit);
  const move=(event:PointerEvent)=>{if(event.pointerId!==id)return;event.preventDefault();event.stopPropagation();drag.current.move(id,{x:event.clientX,y:event.clientY});};
  const end=(event:PointerEvent)=>{
   if(event.pointerId!==id)return;event.preventDefault();event.stopPropagation();
   if(event.type==='pointercancel'){release();return;}
   move(event);cleanup.current?.();cleanup.current=null;drag.current.finish(id);diagnostics.count('layout.socketDrops');
   // The moved socket can end under the released pointer. Consume that generated
   // click so a layout drop cannot start a new click-to-connect wire.
   let frame=0,cleared=false;const clear=()=>{if(cleared)return;cleared=true;window.removeEventListener('click',block,true);cancelAnimationFrame(frame);clickCleanup.current=null;diagnostics.adjustGauge('graph.socketClickGuards',-1);};
   const block=(click:MouseEvent)=>{click.preventDefault();click.stopImmediatePropagation();clear();};
   window.addEventListener('click',block,true);diagnostics.adjustGauge('graph.socketClickGuards',1);frame=requestAnimationFrame(clear);clickCleanup.current=clear;
   if(button.hasPointerCapture(id))button.releasePointerCapture(id);
  };
  window.addEventListener('pointermove',move,{capture:true,passive:false});window.addEventListener('pointerup',end,true);window.addEventListener('pointercancel',end,true);
  diagnostics.adjustGauge('graph.socketGestureListeners',3);
  cleanup.current=()=>{window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',end,true);window.removeEventListener('pointercancel',end,true);diagnostics.adjustGauge('graph.socketGestureListeners',-3);};
  button.setPointerCapture(id);
 }
 return <button ref={element} type="button" className={`boundary-grip scene-boundary-label ${p.iconOnly?'icon-only':''} ${borderSide(p.point)} nodrag nopan nowheel`} style={{left:`${p.point.x*100}%`,top:`${p.point.y*100}%`}} disabled={p.disabled} aria-label={`Move ${p.label} socket`} title={`Move ${p.label} socket`} onDoubleClick={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();p.select?.();}}
 onPointerDown={begin} onLostPointerCapture={()=>{if(drag.current.pointerId!==undefined)release();}}
 onKeyDown={e=>{if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key)){e.preventDefault();e.stopPropagation();p.commit(boundaryStep(p.point,e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1));}}}><svg viewBox="0 0 8 12" aria-hidden="true"><path d="M2 2h0M6 2h0M2 6h0M6 6h0M2 10h0M6 10h0"/></svg>{!p.iconOnly&&<span>{p.label}</span>}</button>;
}
