import {useId,useMemo} from "react";
import type {ArtworkSource} from "./artworkConversion";
import type {SpriteAsset,SpriteFrame} from "./model";
import {fromBase64} from "./runtime";

// Source rectangles use converted-sheet pixels; scale the original once before cropping.
export function MapObjectArtwork({frame,asset,source,colour,ditherURL}:{frame:SpriteFrame;asset?:SpriteAsset;source?:ArtworkSource;colour:boolean;ditherURL:string}) {
  const cropId=useId();
  const sheet=useMemo(()=>{
    if(!source)return null;
    try {
      const bytes=fromBase64(source.source_base64.slice(0,32));
      if(bytes.length<24)return null;
      const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
      const width=header.getUint32(16),height=header.getUint32(20);
      if(!width||!height)return null;
      return {width,height,url:`data:image/png;base64,${source.source_base64}`,scale:source.settings.scale};
    } catch {return null;}
  },[source]);
  const authored=asset?.frames.find(f=>f.frame_id===frame.frame_id);
  if(!colour||!sheet||!authored)return <img src={ditherURL} alt="" draggable={false}/>;
  const rect=authored.source_rect??{x:0,y:0,width:frame.width,height:frame.height};
  return <svg aria-hidden="true" width="100%" height="100%" viewBox={`${rect.x} ${rect.y} ${rect.width} ${rect.height}`} style={{display:"block",pointerEvents:"none",overflow:"hidden"}}>
    <defs><clipPath id={cropId}><rect x={rect.x} y={rect.y} width={rect.width} height={rect.height}/></clipPath></defs>
    <g clipPath={`url(#${cropId})`}><image href={sheet.url} width={sheet.width} height={sheet.height} transform={`scale(${sheet.scale})`} style={{imageRendering:"pixelated"}}/></g>
  </svg>;
}
