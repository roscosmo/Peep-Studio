import {useRef} from 'react';
import {frameURL} from './VisualWorkspace';
import {diagnostics} from './diagnostics';
import type {SpriteFrame} from './model';

/** Cache only the current component's frames; ordinary property edits reuse pixels. */
export function useFrameURLs(frames:readonly SpriteFrame[]){
 const cache=useRef(new Map<string,{frame:SpriteFrame;url:string}>()),urls=useRef<Record<string,string>>({});
 const live=new Set(frames.map(frame=>frame.frame_id));let changed=false;
 for(const id of cache.current.keys())if(!live.has(id)){cache.current.delete(id);changed=true;}
 for(const frame of frames){
  const old=cache.current.get(frame.frame_id)?.frame;
  if(!old||old.width!==frame.width||old.height!==frame.height||old.row_stride_bytes!==frame.row_stride_bytes||old.opaque!==frame.opaque||old.pixels_base64!==frame.pixels_base64||old.mask_base64!==frame.mask_base64){
   cache.current.set(frame.frame_id,{frame,url:frameURL(frame)});diagnostics.count('artwork.thumbnailRenders');changed=true;
  }
 }
 if(changed)urls.current=Object.fromEntries([...cache.current].map(([id,value])=>[id,value.url]));
 return urls.current;
}
