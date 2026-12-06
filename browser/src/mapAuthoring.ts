import type { Command, Scene, SpriteAsset, SpriteFrame, DocumentResult } from "./model";
export type TileCell = {x:number;y:number;tile:number};
export type TileSet = {firstgid:number;name?:string;image:string;imagewidth:number;imageheight:number;tilewidth:number;tileheight:number;columns:number;tilecount:number;margin?:number;spacing?:number};
export type MapAsset = {asset_id:string;source_path:string;source_kind?:string;base_colour?:"white"|"black";snapshot:{width:number;height:number;tilewidth:number;tileheight:number;tilesets:TileSet[];layers:{id:number;name:string;type:string;data?:number[];visible?:boolean}[]}};
export type MapBinding = {asset_ref:string;background_layers:number[];collision_layer:number;cell_width:number;cell_height:number;occupancy:unknown[];camera:Record<string,unknown>;base_colour?:"white"|"black"};
export const mapBinding = (scene?:Scene) => (scene?.world as {map?:MapBinding}|undefined)?.map;
export function attachMap(scene:Scene,map:MapAsset):Command {
  return {kind:"scene.map.attach",scene_id:scene.scene_id,map:{...(mapBinding(scene)??{occupancy:[],camera:{mode:"manual",position:{x:0,y:0},clamp:true}}),asset_ref:map.asset_id,background_layers:[1,2],collision_layer:3,cell_width:map.snapshot.tilewidth,cell_height:map.snapshot.tileheight}};
}
export function resourcePath(source:string,image:string) {
  const parts=source.split('/').slice(0,-1);
  if(image.startsWith('/')||image.includes('\\')||image.includes(':'))throw Error('Invalid map artwork path.');
  for(const p of image.split('/')){if(p==='..'){if(!parts.length)throw Error('Artwork path leaves the project.');parts.pop();}else if(p&&p!=='.')parts.push(p);}
  return parts.join('/');
}
export function relativeResource(source:string,path:string){const a=source.split('/').slice(0,-1),b=path.split('/');while(a.length&&b.length&&a[0]===b[0]){a.shift();b.shift();}return [...a.map(()=> '..'),...b].join('/');}
export function sheetCompatible(map:MapAsset,asset:SpriteAsset){return asset.frames.length>0&&asset.frames.every(f=>f.source_rect?.width===map.snapshot.tilewidth&&f.source_rect?.height===map.snapshot.tileheight);}
export function sheetColumns(asset:SpriteAsset){return Math.max(1,new Set(asset.frames.map(f=>f.source_rect?.x??0)).size);}
// A library ID can be deleted/reused; only an exact artwork revision may reuse baked tiles.
export async function mapArtworkKey(asset:SpriteAsset, frames:SpriteFrame[]):Promise<string>{
  const byId=new Map(frames.map(f=>[f.frame_id,f]));
  const content=asset.frames.map(f=>{
    const compiled=byId.get(f.frame_id);
    if(!compiled)throw Error('The selected sheet has an unavailable frame.');
    return [f.source_rect,compiled.width,compiled.height,compiled.row_stride_bytes,compiled.pixels_base64,compiled.mask_base64,compiled.opaque];
  });
  const bytes=new TextEncoder().encode(JSON.stringify([asset.source_path,content]));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return `studio.asset:${asset.asset_id}@${Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')}`;
}
export function mapSheet(map:MapAsset,asset:SpriteAsset,key?:string){
  if(!key?.startsWith(`studio.asset:${asset.asset_id}@`))return undefined;
  return map.snapshot.tilesets.find(t=>t.name===key);
}
export function addMapSheet(map:MapAsset,asset:SpriteAsset,path:string,key:string):TileSet{
  if(!sheetCompatible(map,asset))throw Error(`Choose frames sized ${map.snapshot.tilewidth} × ${map.snapshot.tileheight}.`);
  if(!key.startsWith(`studio.asset:${asset.asset_id}@`))throw Error('Missing map artwork identity.');
  const columns=sheetColumns(asset),old=mapSheet(map,asset,key);
  return {name:key,firstgid:old?.firstgid??Math.max(1,...map.snapshot.tilesets.map(t=>t.firstgid+t.tilecount)),image:relativeResource(map.source_path,path),imagewidth:columns*map.snapshot.tilewidth,imageheight:Math.ceil(asset.frames.length/columns)*map.snapshot.tileheight,tilewidth:map.snapshot.tilewidth,tileheight:map.snapshot.tileheight,columns,tilecount:asset.frames.length};
}
export function resizeMap(map:MapAsset,width:number,height:number):Command{
  const s=map.snapshot,layers=s.layers.filter(l=>l.type==='tilelayer');
  if(![width,height].every(n=>Number.isInteger(n)&&n>0&&n<=65535)||width*height*layers.length>1048576)throw Error('Map dimensions exceed the supported cell limit.');
  return {kind:'map.update',asset_id:map.asset_id,width,height,layers:layers.map(l=>{
    if(l.data?.some((v,i)=>v!==0&&(i%s.width>=width||Math.floor(i/s.width)>=height)))throw Error('Erase artwork and collision in the cropped area before shrinking.');
    const data=Array(width*height).fill(0);for(let y=0;y<Math.min(height,s.height);y++)for(let x=0;x<Math.min(width,s.width);x++)data[y*width+x]=l.data?.[y*s.width+x]??0;
    return {layer_id:l.id,data};
  })};
}
export function lineCells(a:{x:number;y:number},b:{x:number;y:number}){
  const cells=[];let x=a.x,y=a.y;const dx=Math.abs(b.x-x),dy=-Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1;let error=dx+dy;
  while(true){cells.push({x,y});if(x===b.x&&y===b.y)break;const e=error*2;if(e>=dy){error+=dy;x+=sx;}if(e<=dx){error+=dx;y+=sy;}}return cells;
}
export function floodCells(data:number[],width:number,height:number,x:number,y:number,tile:number):TileCell[]{
  if(x<0||y<0||x>=width||y>=height||data[y*width+x]===tile)return[];
  const old=data[y*width+x],seen=new Set<number>(),queue=[y*width+x],out:TileCell[]=[];
  for(let head=0;head<queue.length;head++){const i=queue[head];if(seen.has(i))continue;seen.add(i);if(data[i]!==old)continue;const px=i%width,py=Math.floor(i/width);out.push({x:px,y:py,tile});if(px)queue.push(i-1);if(px+1<width)queue.push(i+1);if(py)queue.push(i-width);if(py+1<height)queue.push(i+width);}
  return out;
}
export function paintCommands(map:string,layer:number,cells:TileCell[]):Command[]{
  if(!cells.length)return[];
  // Keep each request comfortably below the public 1 MiB transport limit.
  if(cells.length>18000)throw Error('This stroke is too large. Paint a smaller region.');
  return [{kind:'map.paint',asset_id:map,layer_id:layer,cells}];
}

// Generated map copies preserve painted cells, but are never independent brushes.
export function mapPaintingSheets(map:MapAsset|undefined){
  return map?.snapshot.tilesets.filter(t=>!t.name?.startsWith('studio.asset:')&&t.name!=='studio.basic:solid')??[];
}
export function resolveMapBrush(map:MapAsset|undefined,assets:SpriteAsset[],sheet:string){
  const asset=assets.find(a=>a.asset_id===sheet&&map&&sheetCompatible(map,a));
  const tileset=asset?undefined:mapPaintingSheets(map).find(t=>String(t.firstgid)===sheet);
  return {asset,tileset};
}

/** One undoable authoring operation: a blank map and its mandatory camera. */
export function defaultSceneMap(document:DocumentResult,scene:Scene){
 const used=new Set([...(document.document.map_assets??[]),...(document.document.assets??[])].map(a=>a.asset_id));
 let n=1;while(used.has(`map_${n}`))n++;
 const id=`map_${n}`,width=32,height=24,tilewidth=16,tileheight=16;
 const map:MapAsset={asset_id:id,source_path:'',snapshot:{width,height,tilewidth,tileheight,tilesets:[],layers:[]}};
 return {id,commands:[{kind:'map.create',asset_id:id,width,height,tile_width:tilewidth,tile_height:tileheight,base_colour:'white'},attachMap(scene,map),{kind:'scene.background.set',scene_id:scene.scene_id,mode:'map'}] as Command[]};
}
