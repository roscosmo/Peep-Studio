import {nextId, type Command, type Scene} from "./model";
import {mapBinding} from "./mapAuthoring";
export type GridEntity={entity_id:string;display_name:string;position:{x:number;y:number};properties?:{name:string;type:string;value:unknown}[];visual_ref:string|null;position_writer:string|null;visual_bindings?:{object_ref:string;offset_x:number;offset_y:number}[]};
export type GridDestination={destination_id:string;entity_ref:string;cell:{kind:"adjacent";direction:string};include_actors:boolean};
export const gridEntities=(scene:Scene):GridEntity[] => (scene.world as {entities?:GridEntity[]}|undefined)?.entities??[];
export const gridDestinations=(scene:Scene):GridDestination[] => (scene.machine_logic.destinations as GridDestination[]|undefined)??[];
export const objectEntity=(scene:Scene,id:string)=>gridEntities(scene).find(e=>e.visual_ref===id||e.visual_bindings?.some(b=>b.object_ref===id));
export function placeOnGrid(scene:Scene,objectId:string):Command[]{
  const map=mapBinding(scene),object=scene.objects.find(o=>o.object_id===objectId);
  if(!map||!object)throw Error("Attach a map to this Scene first.");
  if(objectEntity(scene,objectId))return [];
  const entityId=nextId("entity",gridEntities(scene).map(e=>e.entity_id));
  return [{kind:"scene.entity.add",scene_id:scene.scene_id,entity_id:entityId,display_name:object.display_name??objectId,position:{x:Math.floor(object.defaults.x/map.cell_width),y:Math.floor(object.defaults.y/map.cell_height)}},
    {kind:"scene.entity.set",scene_id:scene.scene_id,entity_id:entityId,changes:{visual_ref:objectId}},
    {kind:"scene.map.attach",scene_id:scene.scene_id,map:{...map,occupancy:[...map.occupancy,{entity_ref:entityId}]}}];
}
export function setGridPosition(scene:Scene,id:string,position:{x:number;y:number}):Command{
  return {kind:"scene.entity.set",scene_id:scene.scene_id,entity_id:id,changes:{position}};
}
export function gridObjectLabel(scene:Scene,entity:GridEntity){
  return entity.display_name;
}
export function destinationLabel(scene:Scene,id?:string){
  const d=gridDestinations(scene).find(d=>d.destination_id===id);
  if(!d)return "Choose checked cell";
  const e=gridEntities(scene).find(e=>e.entity_id===d.entity_ref);
  return `${e?gridObjectLabel(scene,e):d.entity_ref} · ${d.cell.direction}`;
}
export function setGridDestination(scene:Scene,id:string,entityId:string,direction:string,includeObjects:boolean):Command{
  if(!gridEntities(scene).some(e=>e.entity_id===entityId))throw Error("Choose an object with a Map grid position.");
  if(!["left","right","up","down"].includes(direction))throw Error("Choose a direction.");
  const destination:GridDestination={destination_id:id,entity_ref:entityId,cell:{kind:"adjacent",direction},include_actors:includeObjects};
  return {kind:"scene.machines.set",scene_id:scene.scene_id,machine_logic:{...scene.machine_logic,destinations:[...gridDestinations(scene).filter(d=>d.destination_id!==id),destination]}};
}
export function bindGridCheck(scene:Scene,alias:string,entityId:string,direction:string,includeObjects:boolean):Command[]{
  const routes=scene.machine_logic.routes.filter(r=>r.response?.nodes.some(n=>n.kind==="call"&&n.flowchart_ref===alias));
  if(!routes.length)throw Error("Connect the flowchart input first.");
  const call=routes[0].response!.nodes.find(n=>n.kind==="call"&&n.flowchart_ref===alias)!;
  const old=(call.arguments as {cell?:string})?.cell;
  const id=old??nextId("cell",gridDestinations(scene).map(d=>d.destination_id));
  return [setGridDestination(scene,id,entityId,direction,includeObjects),...routes.map(route=>{
    const response=structuredClone(route.response!);
    response.nodes.filter(n=>n.kind==="call"&&n.flowchart_ref===alias).forEach(n=>n.arguments={cell:id});
    return {kind:"scene.response.set",scene_id:scene.scene_id,route:{...route,response}};
  })];
}

export function collisionOccupancyCount(scene:Scene,entityId:string):number{
  return (mapBinding(scene)?.occupancy??[]).filter(o=>(o as {entity_ref:string}).entity_ref===entityId).length;
}
