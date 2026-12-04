import {useReactFlow,useViewport} from '@xyflow/react';
import {WorkspaceControl,ZoomControls} from './WorkspaceControls';
export function GraphZoomControls(){
 const flow=useReactFlow(),viewport=useViewport();
 return <WorkspaceControl side="zoom"><ZoomControls zoom={viewport.zoom} out={()=>void flow.zoomOut()} inside={()=>void flow.zoomIn()} reset={()=>void flow.zoomTo(1)} fit={()=>void flow.fitView({padding:.18,maxZoom:1,duration:200})}/></WorkspaceControl>;
}
