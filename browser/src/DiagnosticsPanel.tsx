import {useEffect,useState} from 'react';
import {diagnostics,observePerformance} from './diagnostics';
import pin from '../runtime-release.json';

export function diagnosticReport(){return {application:'Peep Studio browser',runtime:{api:pin.api,protocol:pin.protocol,revision:pin.revision},capturedAt:new Date().toISOString(),measurements:diagnostics.snapshot()};}
export function exportDiagnostics(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(diagnosticReport(),null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='peep-studio-diagnostics.json';document.body.append(link);
 try{link.click();}finally{link.remove();URL.revokeObjectURL(url);}
}
export function DiagnosticsPanel(){
 const [report,refresh]=useState(()=>diagnostics.snapshot());
 return <section aria-label="Diagnostics"><h3>Diagnostics</h3>
 <p>Session timings and operation IDs. Export excludes project contents and request values.</p>
 <div className="animation-tools"><button onClick={()=>refresh(diagnostics.snapshot())}>Refresh measurements</button><button onClick={exportDiagnostics}>Export diagnostics</button></div>
 <dl><dt>Queued / executing</dt><dd>{report.totals.waiting} / {report.totals.executing}</dd><dt>Oldest tracked operation</dt><dd>{Math.round(report.totals.oldestTrackedAgeMs)} ms{report.totals.activeDetailsTruncated?' (detail limit reached)':''}</dd><dt>Retained operations</dt><dd>{report.totals.retainedEvents} / {report.limits.events}</dd><dt>Main-thread tasks over 50 ms</dt><dd>{report.gauges['performance.longTaskSupported']?report.counters['mainThread.longTasks']??0:'Not supported by this browser'}</dd></dl>
 <details><summary>Timings and counters</summary><pre style={{maxHeight:300,overflow:'auto',whiteSpace:'pre-wrap'}}>{JSON.stringify({operations:report.operations,counters:report.counters,gauges:report.gauges},null,2)}</pre></details>
 <details><summary>Recent errors ({report.errors.length})</summary>{report.errors.map(e=><p key={e.id}><strong>{e.code??'CLIENT_ERROR'}</strong><br/>{e.id} · {e.operation}<br/>{e.path}</p>)}</details>
 <p>Measurements refresh on request. No polling or per-frame telemetry updates.</p></section>;
}
export function PerformanceTracking(){useEffect(()=>observePerformance(),[]);return null;}
