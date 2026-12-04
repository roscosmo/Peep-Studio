import type {SpriteAsset,SpriteFrame} from './model';

export const artworkCategories = [
  {id:'sheets',label:'Sprite sheets'},
  {id:'sprites',label:'Sprites'},
  {id:'screen',label:'Screen artwork'},
] as const;
export type ArtworkCategory = typeof artworkCategories[number]['id'];

// The pinned display and Scene canvas use a 168 by 144 logical viewport.
// Classify converted frames, never the dimensions of the original source PNG.
export function artworkCategory(asset:SpriteAsset,frames:ReadonlyMap<string,Pick<SpriteFrame,'width'|'height'>>):ArtworkCategory {
  if(asset.frames.length>1)return 'sheets';
  const source=asset.frames[0],size=source&&(frames.get(source.frame_id)??source.source_rect);
  if(size&&(size.width>168||size.height>144||(size.width===168&&size.height===144)))return 'screen';
  return 'sprites';
}
