import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {Point,SceneObject} from './model';

export type PlacementMove=(id:string,point:Point)=>Promise<number|undefined>;
type PendingMove={scope:string;token:number;point:Point;revision?:number};

/** Keep the drop preview until its own authoring response has reached the view. */
export function usePlacementMoves(scope:string,revision:number,objects:SceneObject[],move:PlacementMove){
 const [pending,setPending]=useState<Record<string,PendingMove>>({});
 const sequence=useRef(0),currentScope=useRef(scope),mounted=useRef(true);currentScope.current=scope;
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useLayoutEffect(()=>{
  const ids=new Set(objects.map(object=>object.object_id));
  const finished=Object.entries(pending).filter(([id,entry])=>entry.scope!==scope||!ids.has(id)||entry.revision!==undefined&&revision>=entry.revision);
  if(!finished.length)return;
  setPending(current=>{const next={...current};for(const [id,entry] of finished)if(current[id]===entry)delete next[id];return next;});
 },[scope,revision,objects,pending]);
 const position=(object:SceneObject):Point=>{
  const entry=pending[object.object_id];
  return entry?.scope===scope&&(entry.revision===undefined||revision<entry.revision)?entry.point:object.defaults;
 };
 const submit=(id:string,point:Point)=>{
  const token=++sequence.current;
  setPending(current=>({...current,[id]:{scope,token,point}}));
  void (async()=>{
   let committed:number|undefined;
   try{committed=await move(id,point);}catch{/* The caller reports failure; remove its provisional position. */}
   if(!mounted.current||currentScope.current!==scope)return;
   setPending(current=>{
    if(current[id]?.token!==token)return current;
    const next={...current};
    if(committed===undefined)delete next[id];else next[id]={...current[id],revision:committed};
    return next;
   });
  })();
 };
 return {position,submit};
}
