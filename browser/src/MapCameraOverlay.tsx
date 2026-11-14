import {useEffect,useRef,useState} from "react";
import type {Point,Scene} from "./model";
import type {MapAsset} from "./mapAuthoring";
import {cameraViewport,sceneCamera} from "./cameraAuthoring";
export function MapCameraOverlay({scene,map,view,busy,picking,editable,move}:{scene:Scene;map:MapAsset;view:Point&{zoom:number};busy:boolean;picking:boolean;editable:boolean;move:(p:Point)=>Promise<boolean>}){
 const [pending,setPending]=useState<Point|null>(null);
 const camera=sceneCamera(scene),frame=cameraViewport(scene,map,pending?{mode:"manual",position:pending,clamp:camera?.clamp}:camera),drag=useRef<{x:number;y:number;left:number;top:number}|null>(null),[delta,setDelta]=useState<Point>({x:0,y:0});
 useEffect(()=>{drag.current=null;setDelta({x:0,y:0});setPending(null);},[scene.scene_id,map.asset_id]);
 useEffect(()=>{if(pending&&camera?.mode==="manual"&&camera.position?.x===pending.x&&camera.position?.y===pending.y)setPending(null);},[camera,pending]);
 if(!camera)return null;
 const movable=editable&&!pending&&camera.mode==="manual"&&!picking&&!busy;
 return <div className={`map-camera ${movable?"movable":""}`} aria-label="Camera viewport" role="group" style={{left:view.x+(frame.x+delta.x)*view.zoom,top:view.y+(frame.y+delta.y)*view.zoom,width:frame.width*view.zoom,height:frame.height*view.zoom,pointerEvents:movable?"auto":"none"}}
 onPointerDown={e=>{if(!movable||e.button!==0)return;e.preventDefault();e.stopPropagation();drag.current={x:e.clientX,y:e.clientY,left:frame.x,top:frame.y};e.currentTarget.setPointerCapture(e.pointerId);}}
 onPointerMove={e=>{if(drag.current){e.stopPropagation();setDelta({x:Math.round((e.clientX-drag.current.x)/view.zoom),y:Math.round((e.clientY-drag.current.y)/view.zoom)});}}}
 onPointerUp={e=>{const d=drag.current;if(!d)return;e.stopPropagation();drag.current=null;const x=Math.round((e.clientX-d.x)/view.zoom),y=Math.round((e.clientY-d.y)/view.zoom);setDelta({x:0,y:0});if(x||y){const position={x:d.left+frame.width/2+x,y:d.top+frame.height/2+y};setPending(position);void move(position).then(ok=>{if(!ok)setPending(current=>current===position?null:current);},()=>setPending(current=>current===position?null:current));}e.currentTarget.releasePointerCapture(e.pointerId);}}
 onPointerCancel={()=>{drag.current=null;setDelta({x:0,y:0});}}><span>Camera</span></div>;
}
