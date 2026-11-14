import {linearResponse,graphCommand,type Scene,type Route,type DocumentResult,type Command,type Logic} from "./model";
import {gridDestinations,destinationLabel} from "./gridAuthoring";
import {behaviorSelection} from "./behaviorAuthoring";
import {isGridFlow} from "./flowAuthoring";

// Only a successful check on this path can supply a checked movement destination.
export function checkedCells(doc:DocumentResult,scene:Scene,route:Route,nodeId:string){
 const chain=linearResponse(route);
 if(!chain?.afterActions.some(n=>n.node_id===nodeId))return [];
 const owner=behaviorSelection(scene,route.route_id)?.behavior;
 let id:unknown;
 if(chain.decision&&(chain.decision.condition as {kind?:string})?.kind==="destination.clear")
   id=(chain.decision.condition as {destination_ref?:unknown}).destination_ref;
 else if(chain.calls[0]){
   const call=chain.calls[0],link=(owner?.machine_logic.flowchart_links??scene.machine_logic.flowchart_links)?.find(l=>l.flowchart_id===call.flowchart_ref);
   const def=doc.document.project.flowchart_definitions?.find(d=>d.flowchart_id===link?.definition_ref);
   if(isGridFlow(def))id=(call.arguments as {cell?:unknown})?.cell;
 }
 if(typeof id!=="string")return [];
 const local=owner?.destinations?.find(d=>d.destination_id===id);
 if(local)return [{id,label:"Self · "+local.cell.direction}];
 return gridDestinations(scene).some(d=>d.destination_id===id)?[{id,label:destinationLabel(scene,id)}]:[];
}

// Conservative reference sweep: unknown authored fields count as references too.
// Do not clean on load, or on transactions we cannot fully project.
export function cleanUnusedCells(doc:DocumentResult,scene:Scene,commands:Command[]):Command[]{
 const allowed=new Set(["scene.response.set","scene.machines.set","scene.flowchart.unlink","scene.flowchart.link","project.flowchart.set","scene.entity.set"]);
 if(!commands.length||commands.some(c=>!allowed.has(c.kind as string)||c.scene_id&&c.scene_id!==scene.scene_id))return commands;
 const graph=structuredClone(scene.machine_logic);
 let next:Logic=graph;
 const snapshot=structuredClone(doc);
 for(const c of commands){
   if(c.kind==="scene.machines.set")next=structuredClone(c.machine_logic as Logic);
   if(c.kind==="scene.response.set"){const r=c.route as Route;next.routes=[...next.routes.filter(x=>x.route_id!==r.route_id),r];}
   if(c.kind==="scene.flowchart.unlink")next.flowchart_links=next.flowchart_links?.filter(l=>l.flowchart_id!==c.flowchart_id);
   if(c.kind==="scene.flowchart.link")next.flowchart_links=[...(next.flowchart_links??[]).filter(l=>l.flowchart_id!==c.flowchart_id),{flowchart_id:c.flowchart_id as string,definition_ref:c.definition_ref as string}];
   if(c.kind==="project.flowchart.set"){const d=c.definition as NonNullable<typeof snapshot.document.project.flowchart_definitions>[number];snapshot.document.project.flowchart_definitions=[...(snapshot.document.project.flowchart_definitions??[]).filter(f=>f.flowchart_id!==d.flowchart_id),d];}
 }
 snapshot.document.scenes.find(s=>s.scene_id===scene.scene_id)!.machine_logic=next;
 const referenced=new Set<string>();
 const visit=(v:unknown):void=>{
   if(typeof v==="string")referenced.add(v);
   else if(Array.isArray(v))v.forEach(visit);
   else if(v&&typeof v==="object")for(const [key,value] of Object.entries(v))if(key!=="destinations")visit(value);
 };
 visit(snapshot.document);
 for(const c of commands)if(c.kind==="scene.entity.set")visit(c.changes);
 const old=gridDestinations({...scene,machine_logic:next});
 const kept=old.filter(d=>referenced.has(d.destination_id));
 if(kept.length===old.length)return commands;
 return [...commands,graphCommand(scene,{...next,destinations:kept})];
}
