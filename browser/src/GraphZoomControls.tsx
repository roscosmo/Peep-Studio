import {useReactFlow,useViewport} from '@xyflow/react';
export function GraphZoomControls(){
 const flow=useReactFlow(),viewport=useViewport();
 return <div className="canvas-zoom nodrag nopan" role="group" aria-label="Canvas zoom">
  <button aria-label="Zoom out" onClick={()=>flow.zoomOut()}>−</button>
  <button aria-label={`Zoom ${Math.round(viewport.zoom*100)} percent. Reset to 100 percent`} title="Reset to 100%" onClick={()=>flow.zoomTo(1)}>{Math.round(viewport.zoom*100)}%</button>
  <button aria-label="Zoom in" onClick={()=>flow.zoomIn()}>+</button>
  <button onClick={()=>flow.fitView({padding:.18,maxZoom:1,duration:200})}>Fit</button>
 </div>;
}
