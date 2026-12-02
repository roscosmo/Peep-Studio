import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {useDebugPresentationClock} from '../browser/src/debugPresentation';
import type {DocumentResult} from '../browser/src/model';
import type {Preview} from '../browser/src/preview';

export async function debuggerClockCheck(doc:DocumentResult,snapshot:Preview){
 const div=document.createElement('div');document.body.append(div);const root=createRoot(div),checks:string[]=[];
 let elapsed=new Map<number,number>(),renders=0;
 function Probe({preview}:{preview:Preview|null}){elapsed=useDebugPresentationClock(doc,preview);renders++;return null;}
 const draw=(preview:Preview|null)=>flushSync(()=>root.render(createElement(Probe,{preview})));
 const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
 const check=(v:unknown,label:string)=>{if(!v)throw Error(label);checks.push(label);};
 try{
  draw(snapshot);await wait(100);const first=Math.max(...elapsed.values());check(first>=60,'presentation clock advances without gameplay input');
  draw(structuredClone(snapshot));await wait(40);check(Math.max(...elapsed.values())>=first,'inspection does not restart a presentation audition');
  await wait(200);const finished=renders;await wait(70);check(renders===finished,'finite audition stops scheduling frames at its end');
  draw(null);await wait(30);const stopped=renders;await wait(90);check(!elapsed.size&&renders===stopped,'Stop cancels the audition clock');
  draw(snapshot);await wait(30);draw({...snapshot,debugger:{...snapshot.debugger!,outcome:'aborted'}});await wait(30);const aborted=renders;await wait(70);check(!elapsed.size&&renders===aborted,'Abort cancels the audition clock');
  return checks;
 }finally{flushSync(()=>root.unmount());div.remove();}
}
