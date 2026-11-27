import type {Diagnostics} from './diagnostics';
type Measurements=ReturnType<Diagnostics['snapshot']>;
export type CrashCheckpoint={version:1;sessionId:string;capturedAt:string;runtime:{api:number;revision:string};reason:string;measurements:Measurements;samples:{at:string;operations:number;executing:number;waiting:number;gauges:Record<string,number>}[]};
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
   if(JSON.stringify(record).length>MAX_CHARS)throw Error('Diagnostic checkpoint exceeds bound');
   this.storage.setItem(CRASH_KEY,JSON.stringify([...this.read().filter(r=>r.sessionId!==this.sessionId).slice(-1),record]));return true;
  }catch{this.failed=true;return false;}
 }
}
