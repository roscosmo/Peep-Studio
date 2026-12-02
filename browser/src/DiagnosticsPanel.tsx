import {CrashRecorder} from './crashDiagnostics';
import {useEffect,useState} from 'react';
import {diagnostics,observePerformance,clientFaults,recordClientFault,onDiagnosticIncident} from './diagnostics';
import pin from '../runtime-release.json';

// Hot reload can retain a diagnostics instance created before active-operation detail existed.
function measurements(){const report=diagnostics.snapshot();return {...report,captureVersion:report.captureVersion??1,incidents:report.incidents??[],resourceSamples:report.resourceSamples??[],activeOperations:report.activeOperations??[],clientFaults:clientFaults()};}
export function diagnosticReport(){const report=measurements();return {application:'Peep Studio browser',runtime:{api:pin.api,protocol:pin.protocol,revision:pin.revision},capturedAt:new Date().toISOString(),browser:typeof navigator==='undefined'?undefined:navigator.userAgent.slice(0,256),capabilities:{pageHeapEstimate:!!report.gauges['memory.pageHeapSupported'],allocationStacks:false,workerExecutionTiming:false},measurements:report};}
function downloadReport(report:unknown,name:string){
 const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);
 try{link.click();}finally{link.remove();URL.revokeObjectURL(url);}
}
export function exportDiagnostics(){downloadReport(diagnosticReport(),'peep-studio-diagnostics.json');}
let recorder:CrashRecorder|undefined;
function crashRecorder(){if(!recorder){try{recorder=new CrashRecorder(localStorage,crypto.randomUUID(),()=>({runtime:{api:pin.api,revision:pin.revision},measurements:measurements()}));}catch{diagnostics.count('diagnostics.storageUnavailable');}}return recorder;}
export function recoveredDiagnostics(){return crashRecorder()?.recovered??[];}
export function checkpointDiagnostics(reason:string){const saved=crashRecorder()?.checkpoint(reason);diagnostics.gauge('diagnostics.checkpointAvailable',saved?1:0);return saved;}
export function DiagnosticsPanel(){
 const recovered=recoveredDiagnostics();
 const [report,refresh]=useState(measurements);
 return <section aria-label="Diagnostics"><h3>Diagnostics</h3>
 <p>Session timings and operation IDs. Export excludes project contents and request values.</p>
 <div className="animation-tools"><button onClick={()=>refresh(measurements())}>Refresh measurements</button><button onClick={exportDiagnostics}>Export diagnostics</button></div>
 <p>Stall capture {report.captureVersion>=2?'active':'requires a browser refresh after saving'}. Retained episodes: {report.incidents.length}. Page heap estimate: {report.gauges['memory.pageHeapSupported']?'available (excludes separate worker heaps)':'unavailable in this browser'}.</p>
 <p>React timing cleanup: {report.gauges['performance.reactMeasureObservers']?'active':'inactive'}. Entries released: {report.counters['reactTiming.releasedMeasures']??0}.</p>
 {report.incidents.length>0&&<details><summary>Retained stalls ({report.incidents.length})</summary><pre style={{maxHeight:300,overflow:'auto',whiteSpace:'pre-wrap'}}>{JSON.stringify(report.incidents,null,2)}</pre></details>}
 {recovered.length>0&&<details><summary>Previous session diagnostics ({recovered.length})</summary><p>Last recorded timings before the previous session ended. This is not project recovery.</p>{recovered.map(r=><p key={r.sessionId}>{r.capturedAt} · {r.reason} <button onClick={()=>downloadReport(r,'peep-studio-previous-diagnostics.json')}>Export previous session</button></p>)}</details>}
 <dl><dt>Window age</dt><dd>{((report.gauges['session.ageMs']??0)/60000).toFixed(1)} minutes</dd><dt>Slowest input to next frame</dt><dd>{Math.round(report.gauges['input.maxFrameDelayMs']??0)} ms</dd><dt>Queued / executing</dt><dd>{report.totals.waiting} / {report.totals.executing}</dd><dt>Oldest tracked operation</dt><dd>{Math.round(report.totals.oldestTrackedAgeMs)} ms{report.totals.activeDetailsTruncated?' (detail limit reached)':''}</dd><dt>Retained operations</dt><dd>{report.totals.retainedEvents} / {report.limits.events}</dd><dt>Main-thread tasks over 50 ms</dt><dd>{report.gauges['performance.longTaskSupported']?report.counters['mainThread.longTasks']??0:'Not supported by this browser'}</dd><dt>Largest visible-tab timer delay</dt><dd>{Math.round(report.gauges['mainThread.maxTimerDelayMs']??0)} ms</dd></dl>
 <details open={report.activeOperations.length>0}><summary>Active operations ({report.activeOperations.length})</summary>{report.activeOperations.map(a=><p key={a.id}>{a.id} · {a.operation} · {a.phase} · {Math.round(a.ageMs)} ms</p>)}</details>
 <details><summary>Timings and counters</summary><pre style={{maxHeight:300,overflow:'auto',whiteSpace:'pre-wrap'}}>{JSON.stringify({operations:report.operations,counters:report.counters,gauges:report.gauges},null,2)}</pre></details>
 <details><summary>Recent errors ({report.errors.length})</summary>{report.errors.map(e=><p key={e.id}><strong>{e.code??'CLIENT_ERROR'}</strong><br/>{e.id} · {e.operation}<br/>{e.path}</p>)}</details>
 <details><summary>Frontend fault locations ({report.clientFaults.length})</summary>{report.clientFaults.map((f,i)=><p key={i}>{f.code} · {f.kind}<br/>{f.frames.join(' · ')}</p>)}</details>
 <p>Measurements refresh on request. No polling or per-frame telemetry updates.</p></section>;
}
export function PerformanceTracking(){useEffect(()=>{
 const release=observePerformance();checkpointDiagnostics('session-start');
 const releaseIncidents=onDiagnosticIncident(()=>checkpointDiagnostics('stall'));
 const timer=setInterval(()=>checkpointDiagnostics('periodic'),5000);
 const pagehide=()=>checkpointDiagnostics('page-hidden');
 const error=(event:ErrorEvent)=>{recordClientFault('UNCAUGHT_ERROR',event.error,'',event);diagnostics.count('ui.uncaughtErrors');checkpointDiagnostics('uncaught-error');};
 const rejection=(event:PromiseRejectionEvent)=>{recordClientFault('UNHANDLED_REJECTION',event.reason);diagnostics.count('ui.unhandledRejections');checkpointDiagnostics('unhandled-rejection');};
 window.addEventListener('pagehide',pagehide);window.addEventListener('error',error);window.addEventListener('unhandledrejection',rejection);
 return()=>{clearInterval(timer);releaseIncidents();window.removeEventListener('pagehide',pagehide);window.removeEventListener('error',error);window.removeEventListener('unhandledrejection',rejection);release();};
 },[]);return null;}
