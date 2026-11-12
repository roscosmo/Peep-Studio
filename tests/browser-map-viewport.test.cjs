const test=require("node:test"),assert=require("node:assert/strict");
const {frameQueue,prepareMapCanvas}=require("../dist-test/browser-model/mapViewport.js");
function clock(){let serial=0;const pending=new Map();return {pending,request:fn=>{pending.set(++serial,fn);return serial;},cancel:id=>pending.delete(id),tick(){const work=[...pending.values()];pending.clear();work.forEach(fn=>fn());}};}
test("a burst of map navigation events draws only the latest position once per frame",()=>{
 const time=clock(),queue=frameQueue(time.request,time.cancel),seen=[];
 for(let i=0;i<10000;i++)queue.schedule(()=>seen.push(i));
 assert.equal(time.pending.size,1);assert.deepEqual(seen,[]);time.tick();assert.deepEqual(seen,[9999]);
 queue.schedule(()=>seen.push(10000));time.tick();assert.deepEqual(seen,[9999,10000]);
});
test("switching maps or unmounting cancels queued navigation and drawing",()=>{
 const time=clock(),queue=frameQueue(time.request,time.cancel),seen=[];
 queue.schedule(()=>seen.push("old map"));queue.cancel();time.tick();assert.deepEqual(seen,[]);
 queue.schedule(()=>{seen.push("new map");queue.schedule(()=>seen.push("next frame"));});
 time.tick();assert.deepEqual(seen,["new map"]);time.tick();assert.deepEqual(seen,["new map","next frame"]);
});
test("pan and zoom reuse the canvas buffer, clear stale pixels, and resize only when needed",()=>{
 let width=0,height=0,resizes=0;const calls=[];
 const ctx={setTransform:(...args)=>calls.push(["transform",...args]),clearRect:(...args)=>calls.push(["clear",...args])};
 const canvas={get width(){return width;},set width(v){width=v;resizes++;},get height(){return height;},set height(v){height=v;resizes++;},getContext:()=>ctx};
 for(let i=0;i<100;i++)assert.equal(prepareMapCanvas(canvas,800,600,2),ctx);
 assert.equal(resizes,2);assert.equal(width,1600);assert.equal(height,1200);
 assert.equal(calls.length,200);assert.deepEqual(calls[0],["transform",1,0,0,1,0,0]);assert.deepEqual(calls[1],["clear",0,0,1600,1200]);
 prepareMapCanvas(canvas,900,600,2);assert.equal(resizes,3);
 prepareMapCanvas(canvas,900,600,1);assert.equal(resizes,5);
});
