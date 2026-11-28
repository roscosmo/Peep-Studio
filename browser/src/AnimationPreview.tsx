import {useEffect,useState} from 'react';
import type {AnimationClip,DocumentResult} from './model';
import type {ArtworkSource} from './artworkConversion';
import {MapObjectArtwork} from './MapObjectArtwork';
import {useFrameURLs} from './useFrameURLs';
export function AnimationPreview({clip,doc,sources,colour=false,playing=true}:{clip:AnimationClip;doc:DocumentResult;sources:Record<string,ArtworkSource>;colour?:boolean;playing?:boolean}){
 const [index,setIndex]=useState(0);const signature=JSON.stringify([clip.frame_refs,clip.frame_duration_ms]);
 useEffect(()=>setIndex(0),[clip.animation_id,signature]);
 useEffect(()=>{if(!playing||clip.frame_refs.length<2)return;const timer=setTimeout(()=>setIndex(i=>(i+1)%clip.frame_refs.length),clip.frame_duration_ms[index]??250);return ()=>clearTimeout(timer);},[playing,index,signature]);
 const urls=useFrameURLs((doc.document.compiled_asset_frames??[]).filter(f=>clip.frame_refs.includes(f.frame_id)));
 const frame=doc.document.compiled_asset_frames?.find(f=>f.frame_id===clip.frame_refs[index%clip.frame_refs.length]);
 if(!frame)return <span>Missing frame</span>;
 return <MapObjectArtwork frame={frame} asset={doc.document.assets?.find(a=>a.asset_id===frame.asset_id)} source={sources[frame.asset_id]} colour={colour} ditherURL={urls[frame.frame_id]}/>;
}
