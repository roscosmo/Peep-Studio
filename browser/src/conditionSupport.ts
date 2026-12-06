import type {DocumentResult,Issue} from './model';

/** API168 advertises this ordinary predicate but returns True for a false
 * machine-State test. Preserve authored source; never pretend its preview works.
 * Remove this qualification guard only after the public-worker reproduction passes. */
export function conditionPreviewIssues(document:DocumentResult):Issue[]{
 return document.document.scenes.flatMap(scene=>(scene.machine_logic?.routes??[]).flatMap(route=>(route.response?.nodes??[]).filter(n=>n.kind==='decision'&&typeof (n.condition as any)?.machine_ref==='string'&&(n.condition as any).machine_ref!=='unconfigured').map(n=>({code:'STUDIO_MACHINE_STATE_PREVIEW_UNAVAILABLE',path:`scenes[${scene.scene_id}].machine_logic.routes[${route.route_id}].response.nodes[${n.node_id}]`,message:'This Machine State check is preserved, but the current runtime can choose the wrong branch. Preview needs the runtime correction before this check can run reliably.'}))));
}
