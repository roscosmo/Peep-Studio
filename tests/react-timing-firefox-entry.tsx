// Isolated browser API/component fixture. Never opens or operates Studio.
import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {observeReactTiming} from '../browser/src/diagnostics';
const tick=()=>new Promise(r=>setTimeout(r,25));
function TimingProbe({generation,values}:{generation:number;values:number[]}){return <span>{generation}:{values[0]}</span>;}
const isReact=(e:PerformanceEntry)=>{const d=(e as PerformanceMeasure).detail?.devtools;return d?.track==='Components ⚛'||d?.trackGroup==='Scheduler ⚛';};
(async()=>{
 try{
  const root=createRoot(document.getElementById('root')!);let generation=0;
  const render=(count:number)=>{for(let i=0;i<count;i++){generation++;flushSync(()=>root.render(<TimingProbe generation={generation} values={[generation,2,3]}/>));}};
  render(2500);await tick();const baseline=performance.getEntriesByType('measure').filter(isReact).length;
  let released=0;const stop=observeReactTiming(n=>released+=n);if(!stop)throw Error('Measure observation unavailable');
  performance.measure('studio-custom-control',{start:0,end:1,detail:{keep:true}});
  for(let i=0;i<20;i++){render(500);await tick();}
  root.unmount();await tick();await tick();
  const remaining=performance.getEntriesByType('measure').filter(isReact).length,custom=performance.getEntriesByName('studio-custom-control').length;stop();
  await fetch('/report',{method:'POST',body:JSON.stringify({userAgent:navigator.userAgent,actualReactDevelopmentRenderer:true,baselineReactMeasures:baseline,updatesAfterCleanup:10000,remainingReactMeasures:remaining,releasedMeasures:released,customMeasureCount:custom})});
 }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({error:String(error)})});}
})();
