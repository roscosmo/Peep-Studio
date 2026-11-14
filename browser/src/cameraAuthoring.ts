import type {Command,Point,Scene} from "./model";
import {mapBinding,type MapAsset} from "./mapAuthoring";
import {gridEntities} from "./gridAuthoring";
export type Camera={mode:"manual"|"follow";position?:Point;target_ref?:string;offset?:Point;clamp?:boolean};
export const sceneCamera=(scene:Scene)=>mapBinding(scene)?.camera as Camera|undefined;
export function setCamera(scene:Scene,camera:Camera):Command{
 const map=mapBinding(scene);if(!map)throw Error("Attach a map to this Scene before configuring its camera.");
 const point=camera.mode==="manual"?camera.position:camera.offset;
 if(point&&!Object.values(point).every(n=>Number.isInteger(n)&&n>=-2147483648&&n<=2147483647))throw Error("Camera positions must be whole pixels.");
 if(camera.mode==="follow"&&!gridEntities(scene).some(e=>e.entity_id===camera.target_ref))throw Error("Choose an object in this Scene.");
 return {kind:"scene.map.attach",scene_id:scene.scene_id,map:{...map,camera}};
}
export function followCamera(scene:Scene,target:string):Camera{
 const map=mapBinding(scene)!;
 return {mode:"follow",target_ref:target,offset:{x:Math.floor(map.cell_width/2),y:Math.floor(map.cell_height/2)},clamp:sceneCamera(scene)?.clamp!==false};
}
export function cameraCenter(scene:Scene,camera=sceneCamera(scene)):Point{
 const map=mapBinding(scene),entity=gridEntities(scene).find(e=>e.entity_id===camera?.target_ref);
 return camera?.mode==="follow"?{x:(entity?.position.x??0)*(map?.cell_width??1)+(camera.offset?.x??0),y:(entity?.position.y??0)*(map?.cell_height??1)+(camera.offset?.y??0)}:camera?.position??{x:0,y:0};
}
export function cameraViewport(scene:Scene,map:MapAsset,camera=sceneCamera(scene)){
 const center=cameraCenter(scene,camera),width=168,height=144;
 let x=center.x-width/2,y=center.y-height/2;
 if(camera?.clamp!==false){x=Math.max(0,Math.min(x,Math.max(0,map.snapshot.width*map.snapshot.tilewidth-width)));y=Math.max(0,Math.min(y,Math.max(0,map.snapshot.height*map.snapshot.tileheight-height)));}
 return {x,y,width,height};
}
