const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {makeHarness}=require('./retention-hook-harness.cjs');
const tick=()=>new Promise(r=>setImmediate(r));
async function collect(){await tick();global.gc();await tick();global.gc();}
function count(refs){return refs.reduce((n,r)=>n+!!r.deref(),0);}
function frameElement(element){if(element?.type?.name==='Frame')return element;for(const child of [element?.props?.children].flat()){const hit=child&&frameElement(child);if(hit)return hit;}}
function unmount(a,b){a.unmount();b.unmount();}
async function main(){
 assert.ok(global.gc,'Run with --expose-gc');
 const {build}=await import('vite');await build({configFile:false,root:path.resolve('.'),publicDir:false,logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/')},build:{outDir:'dist-test/preview-retention',emptyOutDir:true,minify:false,lib:{entry:path.resolve('tests/preview-retention-entry.ts'),formats:['cjs'],fileName:()=> 'probe.cjs'},rollupOptions:{external:[/^react(?:\/|$)/,/^react-dom(?:\/|$)/]}}});
 const {EmulatorDock,PreviewHost}=require('../dist-test/preview-retention/probe.cjs');
 const noop=()=>{};global.window=new EventTarget();window.innerWidth=1400;window.innerHeight=1000;global.localStorage={getItem:()=>null,setItem:noop};global.requestAnimationFrame=()=>1;global.cancelAnimationFrame=noop;
 let generation=0;const snapshots=[];
 function snapshot(){generation++;const value={project_revision:1,preview_revision:generation,scene:{scene_id:'main'},machines:[],objects:Array.from({length:500},(_,i)=>({object_id:'item_'+i,effective:{x:generation,y:i,width:8,height:8,visible:true}})),framebuffer:{width:128,height:64,row_stride_bytes:16,data_base64:Buffer.alloc(1024,generation%256).toString('base64')}};snapshots.push(new WeakRef(value));return value;}
 const host=new PreviewHost({rpc:async()=>snapshot()});host.snapshot=snapshot();
 await collect();const hostBefore=process.memoryUsage().heapUsed;
 for(let i=0;i<5000;i++){await host.advance(16);if(i%100===0)await tick();}
 await collect();const hostLive=count(snapshots),hostHeap=process.memoryUsage().heapUsed-hostBefore;
 assert.equal(hostLive,1,'PreviewHost retained prior normal-playback snapshots');await host.stop();await collect();assert.equal(count(snapshots),0,'Stop retained old client snapshots');
 const dock=makeHarness(EmulatorDock),props={preview:null,status:{mode:'running',reason:''},running:true,busy:false,canRun:true,pauseNextArmed:false,run:noop,pause:noop,pauseNext:noop,stop:noop,hide:noop,input:noop,held:()=>false,releaseInputs:noop};
 const frames=[];let frame;
 // A real reusable ImageData-sized buffer; count both allocation and painting.
 let pixelAllocations=0,paints=0;const context={createImageData:(width,height)=>{pixelAllocations++;return {width,height,data:new Uint8ClampedArray(width*height*4)};},putImageData:()=>{paints++;}};
 const canvas={width:128,height:64,getContext:()=>context};
 function update(){const preview=snapshot();frames.push(new WeakRef(preview));const element=frameElement(dock.render({...props,preview}));if(!frame){frame=makeHarness(element.type);frame.render(element.props);frame.slots.find(s=>Object.hasOwn(s,'current')&&s.current===null).current=canvas;}frame.render(element.props);}
 update();await collect();const uiBefore=process.memoryUsage().heapUsed;
 for(let i=0;i<5000;i++){update();if(i%100===0)await tick();}
 await collect();const uiLive=count(frames),uiHeap=process.memoryUsage().heapUsed-uiBefore;
 // A mount-lifetime listener may hold the initial props as well as the current
 // snapshot. It must not grow with ticks, and both must release on unmount.
 assert.ok(uiLive<=2,'Emulator components retained an accumulating playback history');assert.equal(pixelAllocations,1,'Framebuffer allocation must be reused');assert.ok(paints>=5000);
 unmount(dock,frame);frame=null;await collect();assert.equal(count(frames),0,'Unmount retained emulator snapshots');
 const result={hostAdvances:5000,objectsPerSnapshot:500,hostLiveSnapshots:hostLive,hostRetainedHeapBytes:hostHeap,liveHostSnapshotsAfterStop:0,uiUpdates:5000,uiLiveSnapshots:uiLive,uiRetainedHeapBytes:uiHeap,pixelAllocations,framebufferPaints:paints,liveSnapshotsAfterUnmount:0,limits:'Node component-function hooks with fake transport/canvas. Does not test the full mounted editor, Firefox engine/DOM or backend preview disposal.'};
 assert.ok(hostHeap<8*1024*1024);assert.ok(uiHeap<8*1024*1024);fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/preview-retention.json',JSON.stringify(result,null,2));console.log(result);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
