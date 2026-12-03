import {createContext,useContext,useState,useCallback,type Dispatch,type SetStateAction} from 'react';
// Drafts remain session-only; the supplied store persists only validated view preferences.
export type WorkspaceMemory=Map<string,unknown>;
export const WorkspaceMemoryContext=createContext<WorkspaceMemory|null>(null);
export function useWorkspaceState<T>(key:string,initial:T|(()=>T)):[T,Dispatch<SetStateAction<T>>]{
 const shared=useContext(WorkspaceMemoryContext);
 const [local]=useState(()=>new Map<string,unknown>());
 const memory=shared??local;
 const [,render]=useState(0);
 if(!memory.has(key))memory.set(key,typeof initial==='function'?(initial as ()=>T)():initial);
 const set=useCallback<Dispatch<SetStateAction<T>>>(value=>{
  const previous=memory.get(key) as T;
  const next=typeof value==='function'?(value as (old:T)=>T)(previous):value;
  memory.set(key,next);
  if(!Object.is(previous,next))render(n=>n+1);
 },[memory,key]);
 return [memory.get(key) as T,set];
}
const fileKeys=new WeakMap<File,number>();let fileSerial=0;
export function workspaceFileKey(file:File){if(!fileKeys.has(file))fileKeys.set(file,++fileSerial);return fileKeys.get(file)!;}
