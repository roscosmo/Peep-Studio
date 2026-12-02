const assert=require('node:assert/strict'),fs=require('node:fs');
const {performance,PerformanceObserver}=require('node:perf_hooks');
const {observeReactTiming}=require('../browser/src/diagnostics.ts');
const tick=()=>new Promise(r=>setImmediate(r));
async function collect(){await tick();global.gc();await tick();global.gc();}
function live(refs){return refs.reduce((n,r)=>n+!!r.deref(),0);}
function emit(count,refs){for(let i=0;i<count;i++){const entry=performance.measure('react-probe-'+i%10,{start:0,end:1,detail:{devtools:{track:'Components ⚛',properties:Array.from({length:64},(_,j)=>['Changed '+j,'value '+i])}}});refs.push(new WeakRef(entry.detail));}}
(async()=>{
 assert.ok(global.gc,'Run with --expose-gc');global.PerformanceObserver=PerformanceObserver;
 const baseline=[];emit(5000,baseline);await collect();const before=live(baseline);assert.equal(before,5000,'Native User Timing timeline must retain baseline details');
 let released=0;const stop=observeReactTiming(n=>released+=n),controlled=[];assert.ok(stop);
 performance.measure('studio-custom-control',{start:0,end:1,detail:{keep:true}});
 for(let i=0;i<40;i++){emit(500,controlled);await tick();}
 await collect();const remaining=performance.getEntriesByType('measure').filter(m=>m.name.startsWith('react-probe-')).length;
 assert.equal(remaining,0);assert.equal(live(baseline),0);assert.equal(live(controlled),0);assert.equal(performance.getEntriesByName('studio-custom-control').length,1);assert.equal(released,20000);
 stop();performance.clearMeasures('studio-custom-control');
 const report={nativeTimeline:true,baselineMeasures:5000,baselineLiveDetails:before,postFixMeasuresEmitted:20000,postFixTimelineReactMeasures:remaining,postFixLiveDetails:0,oldLiveDetailsAfterCleanup:0,customMeasurePreserved:true,limits:'Native Node perf_hooks timeline with React 19.2-shaped details; Firefox-native verification is separate.'};
 fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/react-timing-retention.json',JSON.stringify(report,null,2));console.log(report);
})().catch(error=>{console.error(error);process.exitCode=1;});
