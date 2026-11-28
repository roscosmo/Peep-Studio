import {frontArtworkPosition} from "./artworkStack";
import {spriteName} from "./spriteNames";
import {nextId,type Scene,type SceneObject,type DocumentResult,type Point,type Command} from "./model";
import {placeObject} from "./visualAuthoring";
import {normalizePrimitiveBounds,shapeKindWithFill} from "../../src/placementGeometry";
export type PlacementTool="select"|"sprite"|"animation"|"text"|"rectangle"|"circle"|"line";
export type PlacementRequest={tool:Exclude<PlacementTool,"select">;start:Point;end:Point;frameId?:string;animationId?:string;filled?:boolean;white?:boolean;textSpec?:import("./fontAuthoring").TextSpec};
export function drawingBounds(start:Point,end:Point){return {x:Math.max(0,Math.min(start.x,end.x)),y:Math.max(0,Math.min(start.y,end.y)),width:Math.max(1,Math.abs(end.x-start.x)),height:Math.max(1,Math.abs(end.y-start.y))};}
export function createPlacement(scene:Scene,doc:DocumentResult,request:PlacementRequest){
 const {tool,start,end}=request;
 if(tool==="sprite"||tool==="animation"){
  const clip=doc.document.animations?.find(a=>a.animation_id===request.animationId);
  if(tool==="animation"&&!clip)throw Error("Choose an animation first.");
  const frame=doc.document.compiled_asset_frames?.find(f=>f.frame_id===(clip?.frame_refs[0]??request.frameId));
  if(!frame)throw Error("Choose a sprite first.");
  const placed=placeObject(scene,{x:Math.max(0,Math.min(168-frame.width,start.x)),y:Math.max(0,Math.min(144-frame.height,start.y))},frame);
  const object=placed.commands[0].object as SceneObject;
  const asset=doc.document.assets?.find(a=>a.frames.some(f=>f.frame_id===frame.frame_id));
  object.display_name=clip?.display_name??(asset?spriteName(asset,asset.frames.findIndex(f=>f.frame_id===frame.frame_id)):"Sprite");
  object.defaults.inverted=request.white??false;
  Object.assign(object,frontArtworkPosition(scene));
  if(clip)placed.commands.push({kind:"object.bind_animation",scene_id:scene.scene_id,object_id:placed.id,animation_ref:clip.animation_id});
  return placed;
 }
 const bounds=drawingBounds(start,end);
 const id=nextId(tool,scene.objects.map(o=>o.object_id));
 let kind=tool==="rectangle"?"outline_rect":tool==="circle"?(bounds.width===bounds.height?"circle":"ellipse"):tool;
 if(request.filled)kind=shapeKindWithFill(kind,true)??kind;
 const b=kind==="text"?{...bounds,width:Math.max(32,bounds.width),height:Math.max(8,bounds.height)}:normalizePrimitiveBounds(kind as Parameters<typeof normalizePrimitiveBounds>[0],bounds);
 const object:SceneObject={object_id:id,display_name:tool==="circle"?"Oval":tool[0].toUpperCase()+tool.slice(1),kind,width:Math.min(168,b.width),height:Math.min(144,b.height),...frontArtworkPosition(scene),defaults:{x:Math.min(b.x,168-b.width),y:Math.min(b.y,144-b.height),visible:true,inverted:request.white??false},
 ...(kind==="text"?{text:request.textSpec?.text??"Text",font_id:"peepshow.system.8x8.basic.v1",scale:request.textSpec?.size??1,alignment:request.textSpec?.alignment??"left" as const}:{}),
 ...(kind==="line"?{line_direction:((end.x-start.x)*(end.y-start.y)<0?"up_right":"down_right") as "up_right"|"down_right"}:{})};
 return {id,commands:[{kind:"object.add",scene_id:scene.scene_id,object}] as Command[]};
}
// Public atomic replacement preserves identity and all authored overrides.
export function replacePlacement(scene:Scene,id:string,changes:Partial<SceneObject>):Command[]{
 const object=scene.objects.find(o=>o.object_id===id);if(!object)throw Error("Artwork no longer exists.");
 const commands:Command[]=[{kind:"object.delete",scene_id:scene.scene_id,object_id:id},{kind:"object.add",scene_id:scene.scene_id,object:{...object,...changes}}];
 for(const state of scene.states)for(const override of state.object_overrides as {object_ref:string;[key:string]:unknown}[]){if(override.object_ref===id){const {object_ref,...properties}=override;commands.push({kind:"object_override.set",scene_id:scene.scene_id,state_id:state.state_id,object_id:id,properties});}}
 return commands;
}
export function setPlacementText(scene:Scene,id:string,changes:Partial<SceneObject>):Command[]{
 const object=scene.objects.find(o=>o.object_id===id);if(!object||object.kind!=="text")throw Error("Text no longer exists.");
 const next={...object,...changes},scale=next.scale??1,lines=typeof next.text==="string"?next.text.split("\n"):[];
 const width=Math.max(next.width,...lines.map(l=>l.length*8*scale)),height=Math.max(next.height,lines.length*8*scale);
 return [{kind:"object.set_text",scene_id:scene.scene_id,object_id:id,text:next.text,font_id:next.font_id,scale,alignment:next.alignment,width,height}];
}
