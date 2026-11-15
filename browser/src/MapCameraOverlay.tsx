import {useEffect,useRef,useState} from "react";
import type {Point,Scene} from "./model";
import type {MapAsset} from "./mapAuthoring";
import {cameraViewport,sceneCamera} from "./cameraAuthoring";
export function MapCameraOverlay({scene,map,view,busy,picking,editable,move,runtimeFrame,select,colour="#24c7db",thickness=2}:{select?:()=>void;colour?:string;thickness?:number;runtimeFrame?:{x:number;y:number;width:number;height:number};scene:Scene;map:MapAsset;view:Point&{zoom:number};busy:boolean;picking:boolean;editable:boolean;move:(p:Point)=>Promise<boolean>}){
 const [pending,setPending]=useState<Point|null>(null);
 const camera=sceneCamera(scene),frame=runtimeFrame??cameraViewport(scene,map,pending?{mode:"manual",position:pending,clamp:camera?.clamp}:camera),drag=useRef<{x:number;y:number;left:number;top:number}|null>(null),[delta,setDelta]=useState<Point>({x:0,y:0});
 useEffect(()=>{drag.current=null;setDelta({x:0,y:0});setPending(null);},[scene.scene_id,map.asset_id]);
 useEffect(()=>{if(pending&&camera?.mode==="manual"&&camera.position?.x===pending.x&&camera.position?.y===pending.y)setPending(null);},[camera,pending]);
 if(!camera)return null;
 const rgb=colour.replace('#',''),brightness=(parseInt(rgb.slice(0,2),16)*299+parseInt(rgb.slice(2,4),16)*587+parseInt(rgb.slice(4,6),16)*114)/1000;
 const labelStyle={backgroundColor:colour,color:brightness>150?'#111111':'#ffffff',left:-thickness,marginBottom:thickness};
 const movable=editable&&!pending&&camera.mode==="manual"&&!picking&&!busy;
 return <div className={`map-camera ${movable?"movable":""}`} aria-label="Camera viewport" role="group" style={{borderColor:colour,borderWidth:thickness,left:view.x+(frame.x+delta.x)*view.zoom-thickness,top:view.y+(frame.y+delta.y)*view.zoom-thickness,width:frame.width*view.zoom+thickness*2,height:frame.height*view.zoom+thickness*2,pointerEvents:movable?"auto":"none"}}
 onPointerDown={e=>{if(!movable||e.button!==0)return;e.preventDefault();e.stopPropagation();drag.current={x:e.clientX,y:e.clientY,left:frame.x,top:frame.y};e.currentTarget.setPointerCapture(e.pointerId);}}
 onPointerMove={e=>{if(drag.current){e.stopPropagation();setDelta({x:Math.round((e.clientX-drag.current.x)/view.zoom),y:Math.round((e.clientY-drag.current.y)/view.zoom)});}}}
 onPointerUp={e=>{const d=drag.current;if(!d)return;e.stopPropagation();drag.current=null;const x=Math.round((e.clientX-d.x)/view.zoom),y=Math.round((e.clientY-d.y)/view.zoom);setDelta({x:0,y:0});if(x||y){const position={x:d.left+frame.width/2+x,y:d.top+frame.height/2+y};setPending(position);void move(position).then(ok=>{if(!ok)setPending(current=>current===position?null:current);},()=>setPending(current=>current===position?null:current));}e.currentTarget.releasePointerCapture(e.pointerId);}}
 onPointerCancel={()=>{drag.current=null;setDelta({x:0,y:0});}}>{select?<button type="button" className="map-camera-label" aria-label="Select camera" style={{...labelStyle,pointerEvents:"auto"}} onPointerDown={e=>{if(e.button===0)e.stopPropagation();}} onClick={e=>{e.stopPropagation();select();}}>Camera</button>:<span style={labelStyle}>Camera</span>}</div>;
}
