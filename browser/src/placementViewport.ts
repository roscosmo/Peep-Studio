export type PlacementView={x:number;y:number;zoom:number};
export type ViewPoint={x:number;y:number};
export function placementZoom(view:PlacementView,zoom:number,anchor:ViewPoint):PlacementView{
 const next=Math.max(.25,Math.min(8,zoom));
 return {x:anchor.x-(anchor.x-view.x)*next/view.zoom,y:anchor.y-(anchor.y-view.y)*next/view.zoom,zoom:next};
}
export function placementZoomStep(zoom:number,direction:number){
 return Math.max(.25,Math.min(8,(direction>0?Math.floor(zoom*4+.001)+1:Math.ceil(zoom*4-.001)-1)/4));
}
export function fitPlacement(width:number,height:number):PlacementView{
 const availableWidth=Math.max(1,width-140),availableHeight=Math.max(1,height-104);
 const zoom=Math.max(.25,Math.min(6,Math.min(availableWidth/168,availableHeight/144)));
 return {x:110+(availableWidth-168*zoom)/2,y:80+(availableHeight-144*zoom)/2,zoom};
}
// Navigation never receives an authoring callback or a backend client.
export function bindPlacementNavigation(element:HTMLElement,read:()=>PlacementView,write:(view:PlacementView)=>void,editing:()=>boolean,panning:(active:boolean)=>void){
 let pan:{id:number;start:ViewPoint;view:PlacementView}|null=null;
 const excluded=(event:Event)=>!!(event.target as Element|null)?.closest?.('.palette, .canvas-zoom, .canvas-options');
 const stop=(event:Event)=>{event.preventDefault();event.stopPropagation();};
 const wheel=(event:WheelEvent)=>{
  if(excluded(event))return;stop(event);if(editing()||pan||!event.deltaY)return;
  const rect=element.getBoundingClientRect(),view=read();
  write(placementZoom(view,event.ctrlKey?view.zoom*Math.exp(-event.deltaY*.01):placementZoomStep(view.zoom,event.deltaY<0?1:-1),{x:event.clientX-rect.left,y:event.clientY-rect.top}));
 };
 const down=(event:PointerEvent)=>{
  if(event.button!==1||excluded(event)||editing()||pan)return;
  stop(event);pan={id:event.pointerId,start:{x:event.clientX,y:event.clientY},view:read()};
  element.setPointerCapture(event.pointerId);panning(true);
 };
 const move=(event:PointerEvent)=>{
  if(!pan||event.pointerId!==pan.id)return;stop(event);
  write({...pan.view,x:pan.view.x+event.clientX-pan.start.x,y:pan.view.y+event.clientY-pan.start.y});
 };
 const finish=()=>{if(!pan)return;const id=pan.id;pan=null;panning(false);if(element.hasPointerCapture(id))element.releasePointerCapture(id);};
 const up=(event:PointerEvent)=>{if(!pan||event.pointerId!==pan.id)return;move(event);finish();};
 const cancel=(event:PointerEvent)=>{if(pan?.id===event.pointerId){stop(event);finish();}};
 const aux=(event:MouseEvent)=>{if(event.button===1&&!excluded(event))stop(event);};
 element.addEventListener('wheel',wheel,{passive:false});
 element.addEventListener('pointerdown',down,true);
 element.addEventListener('pointermove',move,true);
 element.addEventListener('pointerup',up,true);
 element.addEventListener('pointercancel',cancel,true);
 element.addEventListener('lostpointercapture',cancel,true);
 element.addEventListener('auxclick',aux);
 return()=>{finish();element.removeEventListener('wheel',wheel);element.removeEventListener('pointerdown',down,true);element.removeEventListener('pointermove',move,true);element.removeEventListener('pointerup',up,true);element.removeEventListener('pointercancel',cancel,true);element.removeEventListener('lostpointercapture',cancel,true);element.removeEventListener('auxclick',aux);};
}
