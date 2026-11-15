import type {SpriteAsset} from "./model";

// Older imports stored the original sheet name on every numbered frame.
function generatedPrefix(asset:SpriteAsset):string|undefined {
 const first=asset.frames[0]?.display_name;
 if(!first?.endsWith(' · 1'))return;
 const prefix=first.slice(0,-4);
 if(asset.frames.every((f,i)=>f.display_name===`${prefix} · ${i+1}`))return prefix;
}
export function spriteName(asset:SpriteAsset,index:number):string {
 const frame=asset.frames[index];
 return generatedPrefix(asset)!==undefined||!frame?.display_name?.trim()
  ?`${asset.display_name??asset.asset_id} · ${index+1}`:frame.display_name;
}
export function renameSprite(asset:SpriteAsset,id:string,name:string):SpriteAsset {
 const generated=generatedPrefix(asset)!==undefined;
 return {...asset,frames:asset.frames.map(f=>{
  const next={...f};
  if(generated)delete next.display_name;
  if(f.frame_id===id){if(name.trim())next.display_name=name.trim();else delete next.display_name;}
  return next;
 })};
}
