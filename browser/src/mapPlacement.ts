import type {DocumentResult,Scene,SpriteFrame} from './model';
import {mapBinding,type MapAsset} from './mapAuthoring';
import {cameraViewport} from './cameraAuthoring';
import {gridEntities} from './gridAuthoring';
import {facingArtwork} from './facingAuthoring';
import {drawNativeMap,paintMapTile,prepareMapCanvas} from './mapViewport';
type Alignment={horizontal?:'left'|'center'|'right';vertical?:'top'|'middle'|'bottom';nudge_x?:number;nudge_y?:number;offset_x?:number;offset_y?:number};
export type MapPlacementVisual={id:string;frame:SpriteFrame;x:number;y:number;inverted:boolean;z:number};
export type MapPlacementInput={map:MapAsset;camera:{x:number;y:number;width:number;height:number};colour:string;layers:number[];visuals:MapPlacementVisual[];worldVisible:boolean;warnings:string[]};
/** Authored presentation only. No gameplay is advanced or inferred here. */
export function mapPlacementInput(doc:DocumentResult,scene:Scene):MapPlacementInput{
 const binding=mapBinding(scene),map=doc.document.map_assets?.find(m=>m.asset_id===binding?.asset_ref);
 if(!binding||!map)throw Error('Attach a map to this Scene.');
 const visibility=(binding as typeof binding&{visibility?:{world?:boolean;layers?:{layer_ref:number;visible:boolean}[];groups?:{visible?:boolean;members:{entity_ref:string}[]}[]}}).visibility;
 const frames=doc.document.compiled_asset_frames??[],visuals:MapPlacementVisual[]=[],warnings:string[]=[];
 for(const entity of gridEntities(scene)){
  if(visibility?.groups?.some(g=>g.visible===false&&g.members.some(m=>m.entity_ref===entity.entity_id)))continue;
  const primary={object_ref:entity.visual_ref,...((entity as typeof entity&{visual_alignment?:Alignment}).visual_alignment??{})};
  const bindings=[...(primary.object_ref?[primary]:[]),...entity.visual_bindings??[]] as ({object_ref:string}&Alignment)[];
  for(const visual of bindings){
   const object=scene.objects.find(o=>o.object_id===visual.object_ref);if(!object||!object.defaults.visible)continue;
   const direction=visual.object_ref===entity.visual_ref?facingArtwork(scene,entity):undefined;
   const clip=doc.document.animations?.find(c=>c.animation_id===(direction?.animation_ref??object.animation_ref));
   const frame=frames.find(f=>f.frame_id===(direction?.visual_ref??clip?.frame_refs[0]??object.defaults.visual_ref));if(!frame){warnings.push('Artwork unavailable for '+entity.display_name+'.');continue;}
   const align=(remaining:number,mode:string|undefined)=>mode==='center'||mode==='middle'?Math.floor(remaining/2):mode==='right'||mode==='bottom'?remaining:0;
   const x=visual.offset_x??(align(binding.cell_width-frame.width,visual.horizontal)+(visual.nudge_x??0));
   const y=visual.offset_y??(align(binding.cell_height-frame.height,visual.vertical)+(visual.nudge_y??0));
   visuals.push({id:object.object_id,frame,x:entity.position.x*binding.cell_width+x,y:entity.position.y*binding.cell_height+y,inverted:object.defaults.inverted??false,z:object.z_order});
  }
 }
 return {map,camera:cameraViewport(scene,map),colour:binding.base_colour??map.base_colour??'white',worldVisible:visibility?.world!==false,warnings,layers:binding.background_layers.filter(id=>visibility?.layers?.find(l=>l.layer_ref===id)?.visible??map.snapshot.layers.find(l=>l.id===id)?.visible!==false),visuals:visuals.sort((a,b)=>a.z-b.z)};
}
/** Reuse the Map editor's native-resolution tile composition at the authored camera. */
export function paintMapPlacement(canvas:HTMLCanvasElement,scratch:HTMLCanvasElement,input:MapPlacementInput,tiles:Record<string,CanvasImageSource>,frames:Record<string,CanvasImageSource>){
 const ctx=prepareMapCanvas(canvas,168,144,1);ctx.imageSmoothingEnabled=false;ctx.fillStyle=input.colour;ctx.fillRect(0,0,168,144);
 if(!input.worldVisible)return;
 const {map,camera}=input,s=map.snapshot,view={x:-camera.x,y:-camera.y,zoom:1};
 const bounds={left:Math.max(0,Math.floor(camera.x/s.tilewidth)),top:Math.max(0,Math.floor(camera.y/s.tileheight)),right:Math.min(s.width,Math.ceil((camera.x+168)/s.tilewidth)),bottom:Math.min(s.height,Math.ceil((camera.y+144)/s.tileheight))};
 drawNativeMap(ctx,scratch,view,1,bounds,s.tilewidth,s.tileheight,(native,left,top,right,bottom)=>{
  for(const id of input.layers){const layer=s.layers.find(l=>l.id===id);if(!layer||layer.type!=='tilelayer')continue;for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)paintMapTile(native,s,tiles,layer.data?.[y*s.width+x]??0,x*s.tilewidth,y*s.tileheight);}
 });
 for(const visual of input.visuals){const image=frames[visual.frame.frame_id];if(!image)continue;ctx.save();ctx.filter=visual.inverted?'invert(1)':'none';ctx.drawImage(image,visual.x-camera.x,visual.y-camera.y);ctx.restore();}
}
