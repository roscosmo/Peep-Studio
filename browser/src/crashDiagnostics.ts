import type {Diagnostics} from './diagnostics';
type Measurements=ReturnType<Diagnostics['snapshot']>;
export type CrashCheckpoint={version:1;sessionId:string;capturedAt:string;runtime:{api:number;revision:string};reason:string;contextReduced?:boolean;measurements:Measurements;samples:{at:string;operations:number;executing:number;waiting:number;gauges:Record<string,number>}[]};
export const CRASH_KEY='peep-studio.diagnostic-checkpoints.v1';
const MAX_CHARS=192*1024;
/** Two bounded diagnostic records only. No project save, request or document data. */
export class CrashRecorder{
 readonly recovered:CrashCheckpoint[];
 private samples:CrashCheckpoint['samples']=[];
 failed=false;
 private storage:Pick<Storage,'getItem'|'setItem'>;
 private sessionId:string;
 private capture:()=>{runtime:CrashCheckpoint['runtime'];measurements:Measurements};
 private now:()=>string;
 constructor(storage:Pick<Storage,'getItem'|'setItem'>,sessionId:string,capture:()=>{runtime:CrashCheckpoint['runtime'];measurements:Measurements},now:()=>string=()=>new Date().toISOString()){
  this.storage=storage;this.sessionId=sessionId;this.capture=capture;this.now=now;
  this.recovered=this.read().filter(r=>r.sessionId!==sessionId);
 }
 private read():CrashCheckpoint[]{try{const raw=this.storage.getItem(CRASH_KEY);if(!raw||raw.length>MAX_CHARS*2+3)return [];const parsed=JSON.parse(raw);return Array.isArray(parsed)?parsed.filter(r=>r?.version===1&&typeof r.sessionId==='string'&&r.measurements?.version===1&&Array.isArray(r.samples)).slice(-2):[];}catch{return [];}}
 checkpoint(reason='periodic'){
  if(this.failed)return false;
  try{const {runtime,measurements:full}=this.capture(),capturedAt=this.now();
   const measurements={...full,events:full.events.slice(-60),errors:full.errors.slice(-20),activeOperations:(full.activeOperations??[]).slice(0,64)};
   this.samples.push({at:capturedAt,operations:full.totals.operations,executing:full.totals.executing,waiting:full.totals.waiting,gauges:{...full.gauges}});if(this.samples.length>24)this.samples.shift();
   const record:CrashCheckpoint={version:1,sessionId:this.sessionId,capturedAt,runtime,reason,measurements,samples:[...this.samples]};
   if(JSON.stringify(record).length>MAX_CHARS){
    // Prefer the independently retained slow operations over routine traffic.
    // A dense but valid incident must not disable the crash recorder.
    record.contextReduced=true;record.samples=record.samples.slice(-6);
    measurements.events=measurements.events.slice(-20);measurements.activeOperations=measurements.activeOperations.slice(0,16);
    measurements.resourceSamples=(measurements.resourceSamples??[]).slice(-6);
    measurements.incidents=(measurements.incidents??[]).map(i=>({...i,before:i.before.slice(-6),after:i.after.slice(-6),active:i.active.slice(0,8),resources:i.resources.length>1?[i.resources[0],i.resources.at(-1)!]:i.resources,faults:i.faults.slice(-1)}));
   }
   while(JSON.stringify(record).length>MAX_CHARS&&measurements.incidents.length>1){
    const worst=measurements.incidents.reduce((a,b)=>a.durationMs>=b.durationMs?a:b);
    measurements.incidents.splice(measurements.incidents.findIndex(i=>i!==worst),1);
   }
   if(JSON.stringify(record).length>MAX_CHARS)throw Error('Diagnostic checkpoint exceeds bound');
   this.storage.setItem(CRASH_KEY,JSON.stringify([...this.read().filter(r=>r.sessionId!==this.sessionId).slice(-1),record]));return true;
  }catch{this.failed=true;return false;}
 }
}
