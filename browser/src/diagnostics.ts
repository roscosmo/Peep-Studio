/** React 19.2's development renderer emits rich User Timing details per render.
 * The browser owns those structured clones until clearMeasures is called. Keep
 * numeric diagnostics, not a second retained copy of component/prop details.
 */
export function observeReactTiming(released:(count:number)=>void):(()=>void)|undefined{
 if(typeof PerformanceObserver==='undefined'||!PerformanceObserver.supportedEntryTypes?.includes('measure')||typeof performance.clearMeasures!=='function')return;
 const clear=(entries:PerformanceEntry[])=>{
  const names=new Set<string>();let count=0;
  for(const entry of entries){
   const detail=(entry as PerformanceMeasure).detail as {devtools?:{track?:unknown;trackGroup?:unknown}}|null;
   if(detail?.devtools?.track==='Components ⚛'||detail?.devtools?.trackGroup==='Scheduler ⚛'){names.add(entry.name);count++;}
  }
  for(const name of names)performance.clearMeasures(name);
  if(count)released(count);
 };
 const observer=new PerformanceObserver(list=>clear(list.getEntries()));
 // Never copy an already-bloated timeline into an observer on hot reload.
 // A fresh page is required to qualify the fix; only new batches are observed.
 observer.observe({type:'measure',buffered:false});
 return ()=>{clear(observer.takeRecords());observer.disconnect();};
}

/** Bounded, payload-free session telemetry. Never serializes requests/documents. */
export type TraceMeta={parentId?:string;revision?:number;path?:string};
type Event={id:string;parentId?:string;operation:string;revision?:number;path?:string;queuedAt:number;queueMs:number;durationMs:number;outcome:'ok'|'error'|'cancelled';code?:string;metrics?:Record<string,number>};
type Active={operation:string;queuedAt:number;startedAt?:number;parentId?:string;metrics:Record<string,number>};
type ResourceSample={atMs:number;workspace?:string;gauges:Record<string,number>;counters:Record<string,number>};
type Incident={id:number;at:string;observedAtMs:number;lastAtMs:number;durationMs:number;workspace?:string;signals:string[];occurrences:number;operations:Event[];active:ReturnType<Diagnostics['activeDetails']>;before:Event[];after:Event[];resources:ResourceSample[];faults:ClientFault[];scripts:{source:string;durationMs:number}[]};
const metricKeys=new Set(['elapsedMs','commandCount','replyFramebufferChars','replyObjects','replyInstances','replyMachines','replyTimerEvents','replyAudioCommands','replyDebugSteps','replyDebugQueued','replyDebugLocations']);
const resourceKeys=/^(?:memory\.|worker\.|preview\.|audio\.|history\.|thumbnails\.|performance\.|reactTiming\.|page\.|session\.|context\.|input\.|mainThread\.|flow\.renders$|logic\.|graph\.|framebuffer\.|semantic\.|layout\.)/;
const incidentListeners=new Set<()=>void>();
export function onDiagnosticIncident(listener:()=>void){incidentListeners.add(listener);return ()=>{incidentListeners.delete(listener);};}
type Aggregate={count:number;errors:number;totalMs:number;maxMs:number;samples:number[]};
export type ClientFault={code:string;kind:string;at:string;frames:string[];category?:'memory-exhaustion'|'stack-overflow'|'resize-observer-loop'|'script-error'|'other';errorObjectAvailable?:boolean};
const faultKey=Symbol.for('peep-studio.client-faults.v1');
const faultScope=globalThis as unknown as {[key:symbol]:ClientFault[]|undefined};
export function clientFaults(){return (faultScope[faultKey]??=[]).map(f=>({...f,frames:[...f.frames]}));}
/** Keep frontend code locations, never exception messages, request values or filesystem paths. */
export function codeLocation(source:string,line?:number,column?:number){
 const match=source.match(/^https?:\/\/[^/\s)]+\/([^\s)]+)$/);if(!match)return undefined;
 const path=match[1].split(/[?#]/)[0].match(/(?:^|\/)((?:src|assets|node_modules|peepos)\/[a-zA-Z0-9_./@-]+\.(?:tsx?|jsx?|mjs))$/)?.[1];
 if(!path||path.split('/').includes('..'))return undefined;
 return path.slice(0,144)+(typeof line==='number'&&Number.isFinite(line)&&line>=0?':'+Math.floor(line)+(typeof column==='number'&&Number.isFinite(column)&&column>=0?':'+Math.floor(column):''):'');
}
export function recordClientFault(code:string,error:unknown,componentStack='',location?:{filename:string;lineno:number;colno:number;message?:string}){
 try{
  const value=error as {name?:unknown;stack?:unknown;message?:unknown},name=typeof value?.name==='string'?value.name:'Error';
  const kind=/^[A-Za-z]{0,24}Error$/.test(name)?name:'Error',stack=(typeof value?.stack==='string'?value.stack:'')+'\n'+componentStack,frames:string[]=[];
  for(const line of stack.slice(0,8192).split('\n')){const hit=line.match(/(https?:\/\/[^\s)]+?):(\d+):(\d+)/);if(!hit)continue;const frame=codeLocation(hit[1],Number(hit[2]),Number(hit[3]));if(frame&&!frames.includes(frame))frames.push(frame);if(frames.length===12)break;}
  const fallback=location&&codeLocation(location.filename,location.lineno,location.colno);if(fallback&&!frames.includes(fallback)&&frames.length<12)frames.push(fallback);
  const message=(typeof value?.message==='string'?value.message:typeof error==='string'?error:location?.message??'').slice(0,2048);
  const category:ClientFault['category']=/out of memory|allocation size overflow|array buffer allocation failed/i.test(message)?'memory-exhaustion':/too much recursion|maximum call stack/i.test(message)?'stack-overflow':/ResizeObserver loop/i.test(message)?'resize-observer-loop':/^Script error\.?$/.test(message)?'script-error':'other';
  const faults=faultScope[faultKey]??=[];faults.push({code:/^[A-Z_]{1,40}$/.test(code)?code:'CLIENT_ERROR',kind,at:new Date().toISOString(),frames,category,errorObjectAvailable:typeof error==='object'&&error!==null});if(faults.length>10)faults.shift();
 }catch{/* Fault reporting must not create another exception. */}
}
export class Diagnostics {
 private sequence=0;
 private events:Event[]=[];
 private errors:Event[]=[];
 private active=new Map<string,Active>();
 private incidents:Incident[]=[];
 private incidentSequence=0;
 private resources:ResourceSample[]=[];
 private lastSample=-Infinity;
 private workspace:string|undefined;
 private aggregates=new Map<string,Aggregate>();
 private counters:Record<string,number>={};
 private gauges:Record<string,number>={};
 private waiting=0;
 private executing=0;
 private now:()=>number;
 readonly capacity:number;
 constructor(now:()=>number=()=>performance.now(),capacity=300){this.now=now;this.capacity=Number.isFinite(capacity)?Math.max(1,Math.min(1000,Math.floor(capacity))):300;}
 count(name:string,amount=1){const workspace=name.match(/^view\.workspace\.(assets|map|logic|scene|scenes)$/)?.[1];if(workspace)this.workspace=workspace;if(Object.hasOwn(this.counters,name)||Object.keys(this.counters).length<64)this.counters[name]=(this.counters[name]??0)+amount;}
 gauge(name:string,value:number){if(Object.hasOwn(this.gauges,name)||Object.keys(this.gauges).length<64)this.gauges[name]=value;}
 maxGauge(name:string,value:number){this.gauge(name,Math.max(this.gauges[name]??0,value));}
 adjustGauge(name:string,delta:number){this.gauge(name,Math.max(0,(this.gauges[name]??0)+delta));}
 private activeDetails(){const now=this.now();return [...this.active].map(([id,a])=>({id,operation:a.operation,parentId:a.parentId,phase:a.startedAt===undefined?'queued':'executing',ageMs:Math.max(0,now-a.queuedAt),executionMs:a.startedAt===undefined?0:Math.max(0,now-a.startedAt),metrics:{...a.metrics}}));}
 private resourceSnapshot():ResourceSample{return {atMs:this.now(),workspace:this.workspace,gauges:Object.fromEntries(Object.entries(this.gauges).filter(([key])=>resourceKeys.test(key))),counters:Object.fromEntries(Object.entries(this.counters).filter(([key])=>resourceKeys.test(key)))};}
 sampleResources(force=false){
  const now=this.now();if(!force&&now-this.lastSample<5000)return;this.lastSample=now;
  const sample=this.resourceSnapshot();
  this.resources.push(sample);if(this.resources.length>24)this.resources.shift();
  for(const incident of this.incidents)if(now>incident.observedAtMs&&now<=incident.lastAtMs+10000){incident.resources.push(sample);if(incident.resources.length>4)incident.resources.splice(2,1);}
 }
 /** Preserve the worst episode plus the latest five, independently of preview traffic. */
 incident(signal:'event-loop'|'input-queue'|'input-frame'|'long-task'|'long-frame'|'slow-operation',durationMs:number,event?:Event,scripts:{sourceURL:string;duration:number}[]=[]){
  if(!Number.isFinite(durationMs)||durationMs<500)return;
  const now=this.now();this.count('diagnostics.incidentSignals');
  let incident=this.incidents.at(-1);
  let created=false;
  if(!incident||now-incident.lastAtMs>1000||now-incident.observedAtMs>5000){
   incident={id:++this.incidentSequence,at:new Date().toISOString(),observedAtMs:now,lastAtMs:now,durationMs,workspace:this.workspace,signals:[],occurrences:0,operations:[],active:this.activeDetails().slice(0,16),before:this.events.slice(-12),after:[],resources:[...this.resources.slice(-2),this.resourceSnapshot()],faults:clientFaults().slice(-2),scripts:[]};
   this.incidents.push(incident);
   created=true;
  }
  incident.lastAtMs=now;incident.durationMs=Math.max(incident.durationMs,durationMs);incident.occurrences++;
  if(!incident.signals.includes(signal))incident.signals.push(signal);
  if(event){incident.operations.push(event);if(incident.operations.length>8){const weakest=incident.operations.reduce((a,b)=>Math.max(a.durationMs,a.queueMs)<=Math.max(b.durationMs,b.queueMs)?a:b);incident.operations.splice(incident.operations.indexOf(weakest),1);}}
  for(const script of scripts.slice(0,8)){const source=codeLocation(script.sourceURL);if(source&&Number.isFinite(script.duration)&&script.duration>=0&&incident.scripts.length<8)incident.scripts.push({source,durationMs:script.duration});}
  if(this.incidents.length>6){const worst=this.incidents.reduce((a,b)=>a.durationMs>=b.durationMs?a:b);const drop=this.incidents.findIndex(i=>i!==worst);this.incidents.splice(drop,1);}
  if(created)for(const listener of incidentListeners){try{listener();}catch{/* Diagnostics must never interrupt authoring. */}}
 }
 measure<T>(operation:string,work:()=>T,meta:TraceMeta={}):T{const trace=this.begin(operation,meta);trace.start();try{const result=work();trace.finish();return result;}catch(error){trace.finish('error','CLIENT_ERROR');throw error;}}
 begin(operation:string,meta:TraceMeta={}){
  operation=operation.slice(0,96);
  const id=`op-${++this.sequence}`,queuedAt=this.now();let started:number|undefined,finished=false;
  // Call sites supply authored paths only; reject filesystem-like paths.
  const path=meta.path&&/^(scenes|project|assets|maps)\[?[a-zA-Z0-9_.\[\]:-]*$/.test(meta.path)?meta.path.slice(0,240):undefined;
  const metrics:Record<string,number>={};
  this.waiting++;if(this.active.size<128)this.active.set(id,{operation,queuedAt,parentId:meta.parentId,metrics});
  this.gauge('queue.highWater',Math.max(this.gauges['queue.highWater']??0,this.waiting));
  const start=()=>{if(started!==undefined||finished)return;started=this.now();const active=this.active.get(id);if(active)active.startedAt=started;this.waiting--;this.executing++;};
  return {id,start,metrics:(values:Record<string,number>)=>{for(const [key,value] of Object.entries(values))if(metricKeys.has(key)&&Number.isFinite(value)&&value>=0)metrics[key]=value;},finish:(outcome:Event['outcome']='ok',code?:string)=>{
   if(finished)return;finished=true;const ended=this.now();this.active.delete(id);
   if(started===undefined)this.waiting--;else this.executing--;
   const event:Event={id,parentId:meta.parentId,operation:operation.slice(0,96),revision:meta.revision,path,queuedAt,queueMs:(started??ended)-queuedAt,durationMs:started===undefined?0:ended-started,outcome,code:code?.match(/^[A-Z][A-Z0-9_]{0,79}$/)?.[0],...(Object.keys(metrics).length?{metrics:{...metrics}}:{})};
   for(const incident of this.incidents)if(ended<=incident.lastAtMs+10000){incident.after.push(event);if(incident.after.length>12)incident.after.shift();}
   if(outcome!=='cancelled')this.incident('slow-operation',Math.max(event.queueMs,event.durationMs),event);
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
  return {version:1,captureVersion:2,clock:{timeOriginMs:typeof performance==='undefined'?undefined:performance.timeOrigin,nowMs:now},limits:{events:this.capacity,errors:50,activeDetails:128,samplesPerOperation:128,operationGroups:64,incidents:6,resourceSamples:24},
   totals:{operations:this.sequence,retainedEvents:this.events.length,waiting:this.waiting,executing:this.executing,oldestTrackedAgeMs:this.active.size?Math.max(0,now-Math.min(...[...this.active.values()].map(a=>a.queuedAt))):0,activeDetailsTruncated:this.waiting+this.executing>this.active.size},
   activeOperations:this.activeDetails(),
   incidents:structuredClone(this.incidents),resourceSamples:structuredClone(this.resources),
   counters:{...this.counters},gauges:{...this.gauges},
   operations:Object.fromEntries([...this.aggregates].map(([key,a])=>{const samples=[...a.samples].sort((x,y)=>x-y);return [key,{count:a.count,errors:a.errors,meanMs:a.totalMs/a.count,maxMs:a.maxMs,p50Ms:samples[Math.floor((samples.length-1)*.5)],p95Ms:samples[Math.floor((samples.length-1)*.95)]}];})),
   clientFaults:clientFaults(),errors:this.errors.map(e=>({...e,...(e.metrics?{metrics:{...e.metrics}}:{})})),events:this.events.map(e=>({...e,...(e.metrics?{metrics:{...e.metrics}}:{})}))};
 }
}
const key=Symbol.for('peep-studio.diagnostics.v1');
const scope=globalThis as unknown as {[key:symbol]:Diagnostics|undefined};
export const diagnostics=scope[key]??(scope[key]=new Diagnostics());

/** One observer per mounted app, reference counted across development rebinds. */
let owners=0,observer:PerformanceObserver|undefined,frameObserver:PerformanceObserver|undefined,heartbeat:ReturnType<typeof setInterval>|undefined,removeVisibility:(()=>void)|undefined;
/** Optional Chromium heap estimate only; never label it total Firefox/worker memory. */
export function sampleBrowserMemory(){
 try{
  const memory=(performance as Performance&{memory?:{usedJSHeapSize:number;totalJSHeapSize:number;jsHeapSizeLimit:number}}).memory;
  const supported=!!memory&&[memory.usedJSHeapSize,memory.totalJSHeapSize,memory.jsHeapSizeLimit].every(v=>Number.isFinite(v)&&v>=0);
  diagnostics.gauge('memory.pageHeapSupported',supported?1:0);
  if(supported){diagnostics.gauge('memory.pageHeapUsedBytes',memory!.usedJSHeapSize);diagnostics.gauge('memory.pageHeapTotalBytes',memory!.totalJSHeapSize);diagnostics.gauge('memory.pageHeapLimitBytes',memory!.jsHeapSizeLimit);}
 }catch{diagnostics.gauge('memory.pageHeapSupported',0);}
}
/** Timer delay also works where PerformanceObserver longtask is unavailable.
 * Hidden tabs and visibility transitions are excluded from stall measurements. */
export function recordEventLoopDelay(expected:number,now:number,visible:boolean){
 const delay=Math.max(0,now-expected);if(!visible)return;
 diagnostics.gauge('mainThread.lastTimerDelayMs',delay);
 diagnostics.maxGauge('mainThread.maxTimerDelayMs',delay);
 if(delay>=100){diagnostics.count('mainThread.delayedHeartbeats');diagnostics.count('mainThread.timerDelayMs',delay);}
 diagnostics.incident?.('event-loop',delay);
}
/** Passive page-wide input timing; no key, pointer, element or request values. */
export function observeInputFrames(){
 if(typeof window==='undefined'||typeof document==='undefined')return ()=>{};
 let frame=0,stamp=0,trace:ReturnType<Diagnostics['begin']>|undefined;
 const cancel=()=>{if(frame)cancelAnimationFrame(frame);frame=0;trace?.finish('cancelled');trace=undefined;};
 const input=(event:{timeStamp:number})=>{
  if(document.hidden)return;const now=performance.now(),delay=now-event.timeStamp;
  if(delay>=0&&delay<600000)diagnostics.maxGauge('input.maxQueueDelayMs',delay);
  if(delay>=0&&delay<600000)diagnostics.incident?.('input-queue',delay);
  if(frame)return;stamp=delay>=0&&delay<600000?event.timeStamp:now;
  trace=diagnostics.begin('ui.inputToFrame');trace.start();
  frame=requestAnimationFrame(()=>{frame=0;const elapsed=Math.max(0,performance.now()-stamp);diagnostics.gauge('input.lastFrameDelayMs',elapsed);diagnostics.maxGauge('input.maxFrameDelayMs',elapsed);diagnostics.incident?.('input-frame',elapsed);trace?.finish();trace=undefined;});
 };
 const visibility=()=>{if(document.hidden)cancel();};
 window.addEventListener('pointerdown',input,{capture:true,passive:true});window.addEventListener('keydown',input,{capture:true,passive:true});document.addEventListener('visibilitychange',visibility);
 diagnostics.gauge('performance.inputMonitors',1);
 return()=>{cancel();window.removeEventListener('pointerdown',input,{capture:true});window.removeEventListener('keydown',input,{capture:true});document.removeEventListener('visibilitychange',visibility);diagnostics.gauge('performance.inputMonitors',0);};
}
let releaseInputFrames:(()=>void)|undefined;
let releaseReactTiming:(()=>void)|undefined;
export function observePerformance(){
 owners++;
 if(owners===1){releaseReactTiming=observeReactTiming(count=>diagnostics.count('reactTiming.releasedMeasures',count));diagnostics.gauge('performance.reactMeasureObservers',releaseReactTiming?1:0);diagnostics.gauge('reactTiming.cleanupVersion',1);}
 if(owners===1&&typeof document!=='undefined'){
  releaseInputFrames=observeInputFrames();diagnostics.gauge('session.ageMs',performance.now());diagnostics.gauge('page.visible',document.hidden?0:1);
  let expected=performance.now()+1000,visible=!document.hidden;
  const visibility=()=>{visible=!document.hidden;diagnostics.gauge('page.visible',visible?1:0);expected=performance.now()+1000;};
  document.addEventListener('visibilitychange',visibility);removeVisibility=()=>document.removeEventListener('visibilitychange',visibility);
  sampleBrowserMemory();diagnostics.sampleResources?.(true);
  heartbeat=setInterval(()=>{const now=performance.now();diagnostics.gauge('session.ageMs',now);sampleBrowserMemory();recordEventLoopDelay(expected,now,visible&&!document.hidden);diagnostics.sampleResources?.();expected=now+1000;},1000);
  diagnostics.gauge('performance.heartbeats',1);
 }
 if(owners===1&&typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('longtask')){
  observer=new PerformanceObserver(list=>{for(const entry of list.getEntries()){diagnostics.count('mainThread.longTasks');diagnostics.count('mainThread.longTaskMs',entry.duration);diagnostics.maxGauge('mainThread.longestTaskMs',entry.duration);if(!document.hidden)diagnostics.incident?.('long-task',entry.duration);}});
  observer.observe({type:'longtask',buffered:false});
 }
 if(owners===1&&typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')){
  frameObserver=new PerformanceObserver(list=>{for(const entry of list.getEntries()){
   if(document.hidden||entry.duration<500)continue;
   // Source paths only. Invoker/function names may contain authored DOM values.
   const scripts=(entry as PerformanceEntry&{scripts?:{sourceURL:string;duration:number}[]}).scripts??[];
   diagnostics.incident?.('long-frame',entry.duration,undefined,scripts);
  }});frameObserver.observe({type:'long-animation-frame',buffered:false});
 }
 diagnostics.gauge('performance.longFrameSupported',typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')?1:0);
 diagnostics.gauge('performance.observers',(observer?1:0)+(frameObserver?1:0));
 diagnostics.gauge('performance.longTaskSupported',typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('longtask')?1:0);
 let released=false;return ()=>{if(released)return;released=true;owners--;if(!owners){releaseReactTiming?.();releaseReactTiming=undefined;diagnostics.gauge('performance.reactMeasureObservers',0);releaseInputFrames?.();releaseInputFrames=undefined;clearInterval(heartbeat);heartbeat=undefined;removeVisibility?.();removeVisibility=undefined;diagnostics.gauge('performance.heartbeats',0);observer?.disconnect();observer=undefined;frameObserver?.disconnect();frameObserver=undefined;diagnostics.gauge('performance.observers',0);}};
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
