const test=require('node:test');
const assert=require('node:assert/strict');
const {placementZoom,fitPlacement,placementZoomStep,bindPlacementNavigation}=require('../dist-test/browser-model/placementViewport.js');
class Viewport extends EventTarget {
 captures=new Set();registrations=[];
 getBoundingClientRect(){return {left:30,top:60,width:900,height:700};}
 setPointerCapture(id){this.captures.add(id);}
 hasPointerCapture(id){return this.captures.has(id);}
 releasePointerCapture(id){this.captures.delete(id);}
 addEventListener(type,listener,options){this.registrations.push({type,options});super.addEventListener(type,listener,options);}
}
function event(element,type,fields={},chrome=false){
 const e=new Event(type,{bubbles:true,cancelable:true});
 Object.assign(e,{pointerId:1,button:0,clientX:250,clientY:200,deltaY:0,ctrlKey:false,...fields});
 Object.defineProperty(e,'target',{value:{closest:()=>chrome?{}:null}});
 element.dispatchEvent(e);return e;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('wheel zoom keeps the device pixel under the mouse fixed after panning',()=>{
 const element=new Viewport();let view={x:-70,y:110,zoom:1.5};const start=view;
 const dispose=bindPlacementNavigation(element,()=>view,v=>view=v,()=>false,()=>{});
 const wheel=event(element,'wheel',{deltaY:-120});assert.ok(wheel.defaultPrevented);assert.equal(view.zoom,1.75);
 const anchor={x:250-30,y:200-60};near((anchor.x-start.x)/start.zoom,(anchor.x-view.x)/view.zoom);near((anchor.y-start.y)/start.zoom,(anchor.y-view.y)/view.zoom);
 event(element,'wheel',{deltaY:120});near(view.x,start.x);near(view.y,start.y);near(view.zoom,start.zoom);
 assert.equal(element.registrations.find(r=>r.type==='wheel').options.passive,false);
 dispose();const before=view;event(element,'wheel',{deltaY:-120});assert.equal(view,before);
});
test('middle drag captures across artwork, moves only the viewport, and ends cleanly',()=>{
 const element=new Viewport();let view={x:180,y:100,zoom:2},active=false,writes=0;
 const dispose=bindPlacementNavigation(element,()=>view,v=>{view=v;writes++;},()=>false,v=>active=v);
 assert.ok(event(element,'pointerdown',{button:1}).defaultPrevented);assert.ok(active);assert.ok(element.hasPointerCapture(1));
 assert.equal(element.registrations.find(r=>r.type==='pointerdown').options,true);
 event(element,'pointermove',{pointerId:2,clientX:500});assert.equal(writes,0);
 event(element,'pointermove',{clientX:350,clientY:240});assert.deepEqual(view,{x:280,y:140,zoom:2});
 assert.ok(event(element,'pointerup',{button:1,clientX:360,clientY:250}).defaultPrevented);assert.deepEqual(view,{x:290,y:150,zoom:2});assert.ok(!active);assert.ok(!element.hasPointerCapture(1));
 const before=writes;event(element,'pointermove',{clientX:600});assert.equal(writes,before);dispose();
});
test('left-button authoring and palette scrolling do not become navigation',()=>{
 const element=new Viewport();let view={x:0,y:0,zoom:1},editing=false,active=false;
 const dispose=bindPlacementNavigation(element,()=>view,v=>view=v,()=>editing,v=>active=v);
 assert.ok(!event(element,'pointerdown').defaultPrevented);event(element,'pointermove',{clientX:500});assert.deepEqual(view,{x:0,y:0,zoom:1});
 assert.ok(!event(element,'wheel',{deltaY:-120},true).defaultPrevented);assert.ok(!event(element,'pointerdown',{button:1},true).defaultPrevented);assert.ok(!active);
 editing=true;event(element,'pointerdown',{button:1});event(element,'wheel',{deltaY:-120});assert.deepEqual(view,{x:0,y:0,zoom:1});
 editing=false;event(element,'pointerdown',{button:1});event(element,'pointercancel');assert.ok(!active);assert.ok(!element.hasPointerCapture(1));
 event(element,'pointerdown',{button:1});dispose();assert.ok(!active);assert.ok(!element.hasPointerCapture(1));
});
test('Fit centres the complete device clear of the palette; button zoom uses the same anchor rule',()=>{
 const view=fitPlacement(900,700);assert.ok(view.x>=110);assert.ok(view.y>=35);assert.ok(view.x+168*view.zoom<=870);assert.ok(view.y+144*view.zoom<=665);
 near(view.x+84*view.zoom,110+760/2);near(view.y+72*view.zoom,350);
 const anchor={x:450,y:350},reset=placementZoom(view,1,anchor);near((anchor.x-view.x)/view.zoom,anchor.x-reset.x);near((anchor.y-view.y)/view.zoom,anchor.y-reset.y);
 assert.equal(placementZoomStep(1,1),1.25);assert.equal(placementZoomStep(.25,-1),.25);assert.equal(placementZoomStep(8,1),8);
 assert.equal(placementZoom(view,100,anchor).zoom,8);assert.equal(placementZoom(view,.01,anchor).zoom,.25);
});
