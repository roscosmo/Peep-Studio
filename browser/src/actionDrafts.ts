import {cloneLayout} from './layout';
import {projectGroupActions,serializeGroupActions} from './gameplayGroups';
import {nextId,type Scene,type Route,type Command} from './model';
import type {Layout} from './layout';
export type DraftEntries=Record<string,{index:number;action:Record<string,unknown>}[]>;
export function withActionDrafts(scene:Scene,layout:Layout):Scene{
 scene=projectGroupActions(scene);
 const drafts=layout.scenes[scene.scene_id]?.actionDrafts;if(!drafts)return scene;
 return {...scene,machine_logic:{...scene.machine_logic,routes:scene.machine_logic.routes.map(r=>({...r,response:r.response?{...r.response,nodes:r.response.nodes.map(n=>{
  const entries=drafts[r.route_id+':'+n.node_id];if(!entries||n.kind!=='actions')return n;
  const actions=[...(n.actions as Record<string,unknown>[])];
  for(const d of entries)actions.splice(d.index,0,{...d.action,_studioDraft:true});
  return {...n,actions};
 })}:undefined}))}};
}
export function extractActionDrafts(scene:Scene,commands:Command[],layout:Layout){
 const next=cloneLayout(layout),entries=next.scenes[scene.scene_id]??={machines:{},states:{}};
 const drafts=entries.actionDrafts??={};
 const actionRemap:Record<string,{nodeId:string;index:number}>={};
 const strip=(r:Route,replace:boolean)=>{
  if(replace)for(const key of Object.keys(drafts))if(key.startsWith(r.route_id+':'))delete drafts[key];
  // Keep a group operation in its own public node, including when an action is
  // changed to a group in an existing multi-action block. Split before extracting
  // drafts so their positions cannot jump across the group on save/reopen.
  if(r.response){const used=r.response.nodes.map(n=>n.node_id);
   r.response.nodes=r.response.nodes.flatMap(n=>{
    if(n.kind!=='actions'||!Array.isArray(n.actions)||n.actions.length<2||!n.actions.some(a=>['studio.group','send_input','input.apply'].includes(a.kind)))return [n];
    const nodes:typeof r.response.nodes=n.actions.map((action,index)=>{const nodeId=index?nextId('action',used):n.node_id;used.push(nodeId);actionRemap[r.route_id+':'+n.node_id+':'+index]={nodeId,index:0};return {...n,node_id:nodeId,actions:[action]};});
    nodes.forEach((node,index)=>node.next=nodes[index+1]?.node_id??n.next);return nodes;
   });
  }
  for(const n of r.response?.nodes??[]){
   if(n.kind!=='actions'||!Array.isArray(n.actions))continue;
   const values=n.actions as Record<string,unknown>[],pending=values.flatMap((action,index)=>action._studioDraft===true?[{index,action:structuredClone(action)}]:[]);
   if(pending.length)drafts[r.route_id+':'+n.node_id]=pending;
   n.actions=values.filter(a=>a._studioDraft!==true);
  }
 };
 const clean=structuredClone(commands);
 for(const c of clean){
  if(c.kind==='scene.response.set')strip(c.route as Route,true);
  if(c.kind==='scene.machines.set')for(const r of (c.machine_logic as Scene['machine_logic']).routes)strip(r,false);
 }
 return {commands:serializeGroupActions(clean),layout:next,actionRemap};
}
