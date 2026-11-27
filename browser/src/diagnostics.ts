/** Bounded, payload-free session telemetry. Never serializes requests/documents. */
export type TraceMeta={parentId?:string;revision?:number;path?:string};
type Event={id:string;parentId?:string;operation:string;revision?:number;path?:string;queuedAt:number;queueMs:number;durationMs:number;outcome:'ok'|'error'|'cancelled';code?:string};
type Aggregate={count:number;errors:number;totalMs:number;maxMs:number;samples:number[]};
export type ClientFault={code:string;kind:string;at:string;frames:string[]};
const faultKey=Symbol.for('peep-studio.client-faults.v1');
const faultScope=globalThis as unknown as {[key:symbol]:ClientFault[]|undefined};
export function clientFaults(){return (faultScope[faultKey]??=[]).map(f=>({...f,frames:[...f.frames]}));}
/** Keep frontend code locations, never exception messages, request values or filesystem paths. */
export function recordClientFault(code:string,error:unknown,componentStack=''){
 try{
  const value=error as {name?:unknown;stack?:unknown},name=typeof value?.name==='string'?value.name:'Error';
  const kind=/^[A-Za-z]{0,24}Error$/.test(name)?name:'Error',stack=(typeof value?.stack==='string'?value.stack:'')+'\n'+componentStack,frames:string[]=[];
  for(const line of stack.slice(0,8192).split('\n')){const hit=line.match(/https?:\/\/[^/\s)]+\/([^\s)]+?):(\d+):(\d+)/);if(!hit)continue;const path=hit[1].split('?')[0].match(/(?:^|\/)((?:src|assets|node_modules)\/[a-zA-Z0-9_./@-]+\.(?:tsx?|jsx?))$/)?.[1];if(!path)continue;const frame=path.slice(0,144)+':'+hit[2]+':'+hit[3];if(!frames.includes(frame))frames.push(frame);if(frames.length===12)break;}
  const faults=faultScope[faultKey]??=[];faults.push({code:/^[A-Z_]{1,40}$/.test(code)?code:'CLIENT_ERROR',kind,at:new Date().toISOString(),frames});if(faults.length>10)faults.shift();
 }catch{/* Fault reporting must not create another exception. */}
}
export class Diagnostics {
 private sequence=0;
 private events:Event[]=[];
 private errors:Event[]=[];
 private active=new Map<string,{operation:string;queuedAt:number;startedAt?:number;parentId?:string}>();
 private aggregates=new Map<string,Aggregate>();
 private counters:Record<string,number>={};
 private gauges:Record<string,number>={};
 private waiting=0;
 private executing=0;
 private now:()=>number;
 readonly capacity:number;
 constructor(now:()=>number=()=>performance.now(),capacity=300){this.now=now;this.capacity=Number.isFinite(capacity)?Math.max(1,Math.min(1000,Math.floor(capacity))):300;}
 count(name:string,amount=1){if(Object.hasOwn(this.counters,name)||Object.keys(this.counters).length<64)this.counters[name]=(this.counters[name]??0)+amount;}
 gauge(name:string,value:number){if(Object.hasOwn(this.gauges,name)||Object.keys(this.gauges).length<64)this.gauges[name]=value;}
 maxGauge(name:string,value:number){this.gauge(name,Math.max(this.gauges[name]??0,value));}
 adjustGauge(name:string,delta:number){this.gauge(name,Math.max(0,(this.gauges[name]??0)+delta));}
 measure<T>(operation:string,work:()=>T,meta:TraceMeta={}):T{const trace=this.begin(operation,meta);trace.start();try{const result=work();trace.finish();return result;}catch(error){trace.finish('error','CLIENT_ERROR');throw error;}}
 begin(operation:string,meta:TraceMeta={}){
  operation=operation.slice(0,96);
  const id=`op-${++this.sequence}`,queuedAt=this.now();let started:number|undefined,finished=false;
  // Call sites supply authored paths only; reject filesystem-like paths.
  const path=meta.path&&/^(scenes|project|assets|maps)\[?[a-zA-Z0-9_.\[\]:-]*$/.test(meta.path)?meta.path.slice(0,240):undefined;
  this.waiting++;if(this.active.size<128)this.active.set(id,{operation,queuedAt,parentId:meta.parentId});
  this.gauge('queue.highWater',Math.max(this.gauges['queue.highWater']??0,this.waiting));
  const start=()=>{if(started!==undefined||finished)return;started=this.now();const active=this.active.get(id);if(active)active.startedAt=started;this.waiting--;this.executing++;};
  return {id,start,finish:(outcome:Event['outcome']='ok',code?:string)=>{
   if(finished)return;finished=true;const ended=this.now();this.active.delete(id);
   if(started===undefined)this.waiting--;else this.executing--;
   const event:Event={id,parentId:meta.parentId,operation:operation.slice(0,96),revision:meta.revision,path,queuedAt,queueMs:(started??ended)-queuedAt,durationMs:started===undefined?0:ended-started,outcome,code:code?.match(/^[A-Z][A-Z0-9_]{0,79}$/)?.[0]};
   if(this.events.length===this.capacity)this.events.shift();this.events.push(event);
   if(outcome==='error'){if(this.errors.length===50)this.errors.shift();this.errors.push(event);}
   const key=this.aggregates.has(operation)||this.aggregates.size<63?operation:'other';
   const a=this.aggregates.get(key)??{count:0,errors:0,totalMs:0,maxMs:0,samples:[]};
   a.count++;if(outcome==='error')a.errors++;a.totalMs+=event.durationMs;a.maxMs=Math.max(a.maxMs,event.durationMs);
   if(a.samples.length===128)a.samples.shift();a.samples.push(event.durationMs);this.aggregates.set(key,a);
  }};
 }
 snapshot(){
  const now=this.now();
  return {version:1,limits:{events:this.capacity,errors:50,activeDetails:128,samplesPerOperation:128,operationGroups:64},
   totals:{operations:this.sequence,retainedEvents:this.events.length,waiting:this.waiting,executing:this.executing,oldestTrackedAgeMs:this.active.size?Math.max(0,now-Math.min(...[...this.active.values()].map(a=>a.queuedAt))):0,activeDetailsTruncated:this.waiting+this.executing>this.active.size},
   activeOperations:[...this.active].map(([id,a])=>({id,operation:a.operation,parentId:a.parentId,phase:a.startedAt===undefined?'queued':'executing',ageMs:Math.max(0,now-a.queuedAt),executionMs:a.startedAt===undefined?0:Math.max(0,now-a.startedAt)})),
   counters:{...this.counters},gauges:{...this.gauges},
   operations:Object.fromEntries([...this.aggregates].map(([key,a])=>{const samples=[...a.samples].sort((x,y)=>x-y);return [key,{count:a.count,errors:a.errors,meanMs:a.totalMs/a.count,maxMs:a.maxMs,p50Ms:samples[Math.floor((samples.length-1)*.5)],p95Ms:samples[Math.floor((samples.length-1)*.95)]}];})),
   clientFaults:clientFaults(),errors:this.errors.map(e=>({...e})),events:this.events.map(e=>({...e}))};
 }
}
const key=Symbol.for('peep-studio.diagnostics.v1');
const scope=globalThis as unknown as {[key:symbol]:Diagnostics|undefined};
export const diagnostics=scope[key]??(scope[key]=new Diagnostics());

/** One observer per mounted app, reference counted across development rebinds. */
let owners=0,observer:PerformanceObserver|undefined,heartbeat:ReturnType<typeof setInterval>|undefined,removeVisibility:(()=>void)|undefined;
/** Timer delay also works where PerformanceObserver longtask is unavailable.
 * Hidden tabs and visibility transitions are excluded from stall measurements. */
export function recordEventLoopDelay(expected:number,now:number,visible:boolean){
 const delay=Math.max(0,now-expected);if(!visible)return;
 diagnostics.gauge('mainThread.lastTimerDelayMs',delay);
 diagnostics.maxGauge('mainThread.maxTimerDelayMs',delay);
 if(delay>=100){diagnostics.count('mainThread.delayedHeartbeats');diagnostics.count('mainThread.timerDelayMs',delay);}
}
/** Passive page-wide input timing; no key, pointer, element or request values. */
export function observeInputFrames(){
 if(typeof window==='undefined'||typeof document==='undefined')return ()=>{};
 let frame=0,stamp=0,trace:ReturnType<Diagnostics['begin']>|undefined;
 const cancel=()=>{if(frame)cancelAnimationFrame(frame);frame=0;trace?.finish('cancelled');trace=undefined;};
 const input=(event:{timeStamp:number})=>{
  if(document.hidden)return;const now=performance.now(),delay=now-event.timeStamp;
  if(delay>=0&&delay<600000)diagnostics.maxGauge('input.maxQueueDelayMs',delay);
  if(frame)return;stamp=delay>=0&&delay<600000?event.timeStamp:now;
  trace=diagnostics.begin('ui.inputToFrame');trace.start();
  frame=requestAnimationFrame(()=>{frame=0;const elapsed=Math.max(0,performance.now()-stamp);diagnostics.gauge('input.lastFrameDelayMs',elapsed);diagnostics.maxGauge('input.maxFrameDelayMs',elapsed);trace?.finish();trace=undefined;});
 };
 const visibility=()=>{if(document.hidden)cancel();};
 window.addEventListener('pointerdown',input,{capture:true,passive:true});window.addEventListener('keydown',input,{capture:true,passive:true});document.addEventListener('visibilitychange',visibility);
 diagnostics.gauge('performance.inputMonitors',1);
 return()=>{cancel();window.removeEventListener('pointerdown',input,{capture:true});window.removeEventListener('keydown',input,{capture:true});document.removeEventListener('visibilitychange',visibility);diagnostics.gauge('performance.inputMonitors',0);};
}
let releaseInputFrames:(()=>void)|undefined;
export function observePerformance(){
 owners++;
 if(owners===1&&typeof document!=='undefined'){
  releaseInputFrames=observeInputFrames();diagnostics.gauge('session.ageMs',performance.now());diagnostics.gauge('page.visible',document.hidden?0:1);
  let expected=performance.now()+1000,visible=!document.hidden;
  const visibility=()=>{visible=!document.hidden;diagnostics.gauge('page.visible',visible?1:0);expected=performance.now()+1000;};
  document.addEventListener('visibilitychange',visibility);removeVisibility=()=>document.removeEventListener('visibilitychange',visibility);
  heartbeat=setInterval(()=>{const now=performance.now();diagnostics.gauge('session.ageMs',now);recordEventLoopDelay(expected,now,visible&&!document.hidden);expected=now+1000;},1000);
  diagnostics.gauge('performance.heartbeats',1);
 }
 if(owners===1&&typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('longtask')){
  observer=new PerformanceObserver(list=>{for(const entry of list.getEntries()){diagnostics.count('mainThread.longTasks');diagnostics.count('mainThread.longTaskMs',entry.duration);diagnostics.maxGauge('mainThread.longestTaskMs',entry.duration);}});
  observer.observe({type:'longtask',buffered:false});
 }
 diagnostics.gauge('performance.observers',observer?1:0);
 diagnostics.gauge('performance.longTaskSupported',typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('longtask')?1:0);
 let released=false;return ()=>{if(released)return;released=true;owners--;if(!owners){releaseInputFrames?.();releaseInputFrames=undefined;clearInterval(heartbeat);heartbeat=undefined;removeVisibility?.();removeVisibility=undefined;diagnostics.gauge('performance.heartbeats',0);observer?.disconnect();observer=undefined;diagnostics.gauge('performance.observers',0);}};
}

export function authoredPath(params:Record<string,unknown>):string|undefined{
 const command=Array.isArray(params.commands)?params.commands[0] as Record<string,unknown>:params;
 if(typeof command?.scene_id!=='string')return typeof command?.asset_id==='string'?`assets[${command.asset_id}]`:undefined;
 const base=`scenes[${command.scene_id}]`;
 const entry=['state_id','machine_id','route_id','entity_id','object_id'].find(k=>typeof command[k]==='string');
 if(entry)return `${base}.${entry}[${command[entry]}]`;
 for(const [field,id] of [['route','route_id'],['state','state_id'],['machine','machine_id'],['object','object_id'],['group','group_id']]){const value=command[field] as Record<string,unknown>|undefined;if(typeof value?.[id]==='string')return `${base}.${field}[${value[id]}]`;}
 return base;
}
