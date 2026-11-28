import {objectEntity} from './gridAuthoring';
import type {Scene,SceneObject} from './model';

/** Runtime composition bands stay an implementation detail of the artwork stack. */
export const compositionBands=['BACKGROUND','SCENE','UI'] as const;
export const compositionRank=(layer:string)=>compositionBands.indexOf(layer as typeof compositionBands[number]);
/** Bottom to top, preserving existing authored composition on load. */
export function sceneArtwork(scene:Scene){return (scene.objects??[]).filter(o=>!objectEntity(scene,o.object_id)).sort((a,b)=>compositionRank(a.layer)-compositionRank(b.layer)||a.z_order-b.z_order);}
export function frontArtworkPosition(scene:Scene):Pick<SceneObject,'layer'|'z_order'>{
 const top=sceneArtwork(scene).at(-1);
 return {layer:top?.layer??'SCENE',z_order:Math.min(255,(top?.z_order??-1)+1)};
}
export function artworkKind(object:SceneObject){return object.kind==='sprite'?(object.animation_ref?'Animation':'Sprite'):object.kind==='text'?'Text':object.kind.includes('rect')?'Rectangle':object.kind==='line'?'Line':'Oval';}
