import {useMemo} from 'react';
import {AnimationTimelinePreview} from './AnimationTimelinePreview';
import type {AnimationClip,DocumentResult} from './model';
import type {ArtworkSource} from './artworkConversion';
import {MapObjectArtwork} from './MapObjectArtwork';
import {useFrameURLs} from './useFrameURLs';
export function AnimationPreview({clip,doc,sources,colour=false,playing=true}:{clip:AnimationClip;doc:DocumentResult;sources:Record<string,ArtworkSource>;colour?:boolean;playing?:boolean}){
 const signature=JSON.stringify(clip.frame_refs);
 const previewFrames=useMemo(()=>{const refs=new Set(clip.frame_refs);return (doc.document.compiled_asset_frames??[]).filter(f=>refs.has(f.frame_id));},[doc.document.compiled_asset_frames,signature]);
 const urls=useFrameURLs(previewFrames);
 return <AnimationTimelinePreview identity={JSON.stringify([clip.animation_id,clip.frame_refs])} durations={clip.frame_refs.map((_,index)=>clip.frame_duration_ms[index]??250)} playing={playing}>{index=>{
  const frame=doc.document.compiled_asset_frames?.find(f=>f.frame_id===clip.frame_refs[index]);
  return frame?<MapObjectArtwork frame={frame} asset={doc.document.assets?.find(a=>a.asset_id===frame.asset_id)} source={sources[frame.asset_id]} colour={colour} ditherURL={urls[frame.frame_id]}/>:"Missing frame";
 }}</AnimationTimelinePreview>;
}
