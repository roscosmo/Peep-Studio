import type {DocumentResult,Point,Scene} from './model';
import type {Layout} from './layout';
import type {StagedAction} from './stagedActions';
import {flowPlacements} from './flowPlacements';
import {definitionFor} from './flowAuthoring';
import {flowMinimumSize,flowActionScale,FLOW_SCALE} from './flowGeometry';

export type FlowWorkspaceFrame={id:string;x:number;y:number;width:number;height:number};
/** The same saved/minimum frame used by FlowNode, independent of zoom/detail. */
export function flowWorkspaceFrames(doc:DocumentResult,scene:Scene,layout:Layout):FlowWorkspaceFrame[]{
 const positions=layout.scenes[scene.scene_id]?.flows??{};
 return flowPlacements(scene).map((link,index)=>{
  const id=link.flowchart_id,definition=definitionFor(doc,scene,id),point=positions[id]??{x:760+index*380,y:240},size=positions[id+'.size'];
  const local=Object.fromEntries(Object.entries(positions).filter(([key])=>key.startsWith(id+'.node.')).map(([key,p])=>[key.slice((id+'.node.').length),p]));
  const minimum=definition?flowMinimumSize(definition,local):{width:100,height:60};
  return {id,...point,width:Math.max(minimum.width,size?.x??300),height:Math.max(minimum.height,size?.y??180)};
 });
}
export function flowAtPoint(frames:FlowWorkspaceFrame[],point:Point,preferred?:string){
 const contains=(f:FlowWorkspaceFrame)=>point.x>=f.x&&point.x<=f.x+f.width&&point.y>=f.y&&point.y<=f.y+f.height;
 return frames.find(f=>f.id===preferred&&contains(f))??frames.filter(contains).sort((a,b)=>a.width*a.height-b.width*b.height).at(0);
}
/** Recover old marker-only drafts geometrically without changing saved source.
 * An orphan outside every Flow is displayed at normal State-action size. */
export function stagedActionView(draft:StagedAction,frames:FlowWorkspaceFrame[]){
 const oldScale=flowActionScale(draft.context),center={x:draft.position.x+15*oldScale,y:draft.position.y+15*oldScale};
 const parent=draft.flowId?frames.find(f=>f.id===draft.flowId):draft.context==='typed_callable_flow'?flowAtPoint(frames,center):undefined;
 const scale=parent?FLOW_SCALE:1;
 return {flowId:parent?.id,scale,position:{x:center.x-15*scale,y:center.y-15*scale}};
}
/** Placement is editor ownership only; never add a runtime caller or machine. */
export function positionStagedAction(draft:StagedAction,center:Point,frames:FlowWorkspaceFrame[],preferred?:string):StagedAction{
 const parent=flowAtPoint(frames,center,preferred),scale=parent?FLOW_SCALE:1,next=structuredClone(draft);
 next.position={x:center.x-15*scale,y:center.y-15*scale};
 if(parent){next.flowId=parent.id;next.context='typed_callable_flow';}
 else {delete next.flowId;delete next.context;}
 return next;
}
