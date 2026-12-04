import {useEffect,useRef,useState,type ReactNode} from 'react';

// Only this small surface re-renders on a playback tick. Hidden previews own no timer.
export function AnimationTimelinePreview({identity,durations,playing=true,children}:{identity:string;durations:number[];playing?:boolean;children:(index:number)=>ReactNode}){
 const host=useRef<HTMLSpanElement>(null);
 const [visible,setVisible]=useState(false),[pageVisible,setPageVisible]=useState(()=>!document.hidden);
 useEffect(()=>{
  const update=()=>setPageVisible(!document.hidden);
  update();document.addEventListener('visibilitychange',update);
  return()=>document.removeEventListener('visibilitychange',update);
 },[]);
 useEffect(()=>{
  const element=host.current;if(!element)return;
  const observer=new IntersectionObserver(entries=>setVisible(entries.some(entry=>entry.isIntersecting&&entry.intersectionRect.width>0&&entry.intersectionRect.height>0)));
  observer.observe(element);
  return()=>observer.disconnect();
 },[]);
 const [index,setIndex]=useState(0);const signature=JSON.stringify([identity,durations]);
 useEffect(()=>setIndex(0),[signature]);
 useEffect(()=>{if(!playing||!visible||!pageVisible||durations.length<2)return;const timer=setTimeout(()=>setIndex(i=>(i+1)%durations.length),durations[index]??250);return ()=>clearTimeout(timer);},[playing,visible,pageVisible,index,signature]);
 return <span ref={host} className="animation-preview-artwork">{children(index%Math.max(1,durations.length))}</span>;
}
