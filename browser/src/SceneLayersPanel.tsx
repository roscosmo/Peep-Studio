import {useEffect,useRef,useState} from 'react';
import {ChevronUp,ChevronDown,GripVertical} from 'lucide-react';
import {Artwork} from './SceneArtwork';
import {sceneArtwork,artworkKind} from './sceneLayers';
import {useFrameURLs} from './useFrameURLs';
import type {DocumentResult,Scene} from './model';
type Drop={before?:string};
export function SceneLayers({doc,scene,selected,busy,choose,reorder,visible,remove,textIds=[]}:{doc:DocumentResult;scene:Scene;selected:string;busy:boolean;choose:(id:string)=>void;reorder:(id:string,before?:string)=>void;visible:(id:string,value:boolean)=>void;remove:(id:string)=>void;textIds?:string[]}){
 const rows=sceneArtwork(scene).reverse(),[drag,setDrag]=useState<{id:string;pointer:number;startY:number;moved:boolean;drop?:Drop}|null>(null);
 const liveDrag=useRef<typeof drag>(null);const changeDrag=(value:typeof drag)=>{liveDrag.current=value;setDrag(value);};
 const frameKey=[...new Set(rows.flatMap(o=>o.defaults.visual_ref?[o.defaults.visual_ref]:[]))].sort().join('|');
 const ids=new Set(frameKey.split('|')),urls=useFrameURLs((doc.document.compiled_asset_frames??[]).filter(f=>ids.has(f.frame_id)));
 function target(x:number,y:number):Drop|undefined {
  const hit=document.elementFromPoint(x,y),list=hit?.closest('.scene-layer-list');if(!list||!panel.current?.contains(list))return;
  const row=hit?.closest<HTMLElement>('[data-layer-item]');
  if(!row)return {before:y<(list.firstElementChild?.getBoundingClientRect().top??y)?rows[0]?.object_id:undefined};
  const id=row.dataset.layerItem!;if(id===liveDrag.current?.id)return {before:id};
  const r=row.getBoundingClientRect(),peers=rows.filter(o=>o.object_id!==liveDrag.current?.id);
  return {before:y<r.y+r.height/2?id:peers[peers.findIndex(o=>o.object_id===id)+1]?.object_id};
 }
 useEffect(()=>{if(busy)changeDrag(null);},[busy]);
 const panel=useRef<HTMLElement>(null),latest=useRef({target,reorder});latest.current={target,reorder};
 useEffect(()=>{
  const move=(e:PointerEvent)=>{const current=liveDrag.current;if(!current||current.pointer!==e.pointerId)return;const scroll=panel.current?.closest<HTMLElement>('.inspector-scroll');if(scroll){const r=scroll.getBoundingClientRect();if(e.clientY<r.top+36)scroll.scrollTop-=12;else if(e.clientY>r.bottom-36)scroll.scrollTop+=12;}changeDrag({...current,moved:current.moved||Math.abs(e.clientY-current.startY)>4,drop:latest.current.target(e.clientX,e.clientY)});};
  const up=(e:PointerEvent)=>{const current=liveDrag.current;if(!current||current.pointer!==e.pointerId)return;const drop=latest.current.target(e.clientX,e.clientY)??current.drop;changeDrag(null);if(current.moved&&drop&&drop.before!==current.id)latest.current.reorder(current.id,drop.before);};
  const cancel=()=>changeDrag(null),key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&liveDrag.current){e.preventDefault();cancel();}};
  window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',cancel);window.addEventListener('blur',cancel);window.addEventListener('keydown',key);
  return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel);window.removeEventListener('keydown',key);};
 },[]);
 return <section ref={panel} className="scene-layers">
 <div className={drag?.drop&&!drag.drop.before?'scene-layer-list drop-at-end':'scene-layer-list'} role="list" aria-label="Artwork layers">
 {rows.map((object,index)=>{const name=object.display_name??object.object_id,kind=textIds.includes(object.object_id)?'Text':artworkKind(object);return <div key={object.object_id} data-layer-item={object.object_id} role="listitem" className={`scene-layer-row${selected===object.object_id?' selected':''}${drag?.id===object.object_id?' dragging':''}${drag?.drop?.before===object.object_id?' drop-before':''}`}>
 <button className="layer-grip" aria-label={`Reorder ${name}`} title="Drag to reorder" disabled={busy} onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.focus();choose(object.object_id);changeDrag({id:object.object_id,pointer:e.pointerId,startY:e.clientY,moved:false});}}><GripVertical size={16}/></button>
 <button className="layer-select" aria-pressed={selected===object.object_id} aria-label={`Select ${name}`} onClick={()=>choose(object.object_id)}><svg className="scene-layer-thumbnail" viewBox={`0 0 ${object.width} ${object.height}`} aria-hidden="true"><Artwork object={object} urls={urls}/></svg><span><strong>{name}</strong><small>{kind}</small></span></button>
 <div className="layer-row-tools"><button title="Move forward" aria-label={`Move ${name} forward`} disabled={busy||index===0} onClick={()=>reorder(object.object_id,rows[index-1]?.object_id)}><ChevronUp size={16}/></button><button title="Move backward" aria-label={`Move ${name} backward`} disabled={busy||index===rows.length-1} onClick={()=>reorder(object.object_id,rows[index+2]?.object_id)}><ChevronDown size={16}/></button><button title={object.defaults.visible?'Hide artwork':'Show artwork'} aria-label={`${object.defaults.visible?'Hide':'Show'} ${name}`} disabled={busy} onClick={()=>visible(object.object_id,!object.defaults.visible)}><img className="scene-layer-visibility-icon" src={`${import.meta.env.BASE_URL}tool-icons/${object.defaults.visible?'visible':'visible-not'}.png`} alt=""/></button><button title="Delete artwork" aria-label={`Delete ${name}`} disabled={busy} onClick={()=>remove(object.object_id)}><img className="scene-layer-visibility-icon" src={`${import.meta.env.BASE_URL}tool-icons/delete.png`} alt=""/></button></div>
 </div>;})}{!rows.length&&<p className="layer-empty">No artwork</p>}</div>
 </section>;
}
