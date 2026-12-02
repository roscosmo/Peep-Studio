import {replacePlacement} from './placementAuthoring';
import {sceneArtwork,compositionBands,compositionRank} from './artworkStack';
export {sceneArtwork,artworkKind,frontArtworkPosition} from './artworkStack';
import type {Scene,Command} from './model';
/** Move before any row in the front-to-back stack; no destination means the back. */
export function reorderArtwork(scene:Scene,id:string,before?:string):Command[][] {
 const update=(id:string,layer:string,z_order:number):Command[]=>scene.objects.find(o=>o.object_id===id)?.layer===layer
  ?[{kind:'object.set_z_order',scene_id:scene.scene_id,object_id:id,z_order}]
  :replacePlacement(scene,id,{layer,z_order});
 const old=sceneArtwork(scene).reverse(),object=old.find(o=>o.object_id===id);if(!object)throw Error('This artwork no longer exists.');
 const next=old.filter(o=>o.object_id!==id);
 if(before===id)return [];
 const index=before===undefined?next.length:next.findIndex(o=>o.object_id===before);if(index<0)throw Error('The layer destination no longer exists.');
 next.splice(index,0,object);
 if(old.every((o,i)=>o.object_id===next[i]?.object_id))return [];
 // Keep untouched artwork in its authored band. Only the moved row crosses a
 // runtime boundary when its new neighbours require it; opening never migrates source.
 const upper=next[index-1]?compositionRank(next[index-1].layer):compositionBands.length-1;
 const lower=next[index+1]?compositionRank(next[index+1].layer):0;
 const layer=compositionBands[Math.max(lower,Math.min(upper,compositionRank(object.layer)))];
 const peers=next.filter(o=>o.layer===layer||o.object_id===id),at=peers.indexOf(object);
 const above=peers[at-1]?.z_order??256,below=peers[at+1]?.z_order??-1;
 if(above-below>1)return [update(id,layer,Math.floor((above+below)/2))];
 // Create gaps only when adjacent authored orders leave no free slot.
 const stride=Math.max(1,Math.floor(256/peers.length));
 return peers.flatMap((o,i)=>{const z_order=(peers.length-1-i)*stride;return o.layer===layer&&o.z_order===z_order?[]:[update(o.object_id,layer,z_order)];});
}
export function layerCommandBatches(groups:Command[][]){const batches:Command[][]=[];let batch:Command[]=[];for(const group of groups){if(batch.length+group.length>64&&batch.length){batches.push(batch);batch=[];}if(group.length>64){for(let at=0;at<group.length;at+=64)batches.push(group.slice(at,at+64));}else batch.push(...group);}if(batch.length)batches.push(batch);return batches;}
