import type {Layout} from './layout';
import type {Scene} from './model';
import {layersFor,routeLayer,controlLayer} from './logicLayers';
import {controllerRoutes,cardRoutes,controls,type CardRoute} from './stateConnections';
import {eventLabels,inputSources,inputEvents} from './inputPolicy';
export function stateInputRoutes(scene:Scene,layout:Layout,state:string,routes:CardRoute[]){
 const settings=layersFor(layout,scene.scene_id);
 const result=controllerRoutes(routes,[...layout.scenes[scene.scene_id]?.exposed?.[state]??[],...Object.keys(settings.controls?.[state]??{}).map(k=>k.slice(6))],scene.joystick_policy==='eight_way');
 for(const [key,layers] of Object.entries(settings.inputs?.[state]??{})){
  if(!layers.length)continue;
  const [source,event]=key.split(':');
  if(!result.some(r=>r.source===source&&(r.event??'press')===event))result.push({id:'draft:'+key,source,event,label:(controls.find(c=>c.source===source)?.label??source)+' '+eventLabels[event],status:'',unfinished:false});
 }
 return result;
}
export function inputLayers(scene:Scene,layout:Layout,state:string,key:string):string[]{
 const saved=layersFor(layout,scene.scene_id).inputs?.[state]?.[key];if(saved)return saved;
 const [source,event]=key.split(':');
 const routes=stateInputRoutes(scene,layout,state,cardRoutes(scene,state)).filter(r=>r.source===source&&(r.event??'press')===event);
 return [...new Set(routes.map(r=>r.id.startsWith('draft:')?controlLayer(layout,scene.scene_id,state,r.id):routeLayer(layout,scene.scene_id,r.id)))];
}
export function toggleInputLayer(scene:Scene,layout:Layout,state:string,key:string,layer:string,exclusive=false):Layout{
 const value=layersFor(layout,scene.scene_id),before=inputLayers(scene,layout,state,key);
 const initial=Object.fromEntries(inputSources(scene).flatMap(source=>inputEvents(scene,source).map(event=>{const key=source+':'+event;return [key,inputLayers(scene,layout,state,key)];})));
 const visible=exclusive?[layer]:before.includes(layer)?before.filter(id=>id!==layer):[...before,layer];
 return {...layout,logicLayers:{...layout.logicLayers,[scene.scene_id]:{...value,inputs:{...value.inputs,[state]:{...initial,...value.inputs?.[state],[key]:visible}}}}};
}
export function inputRouteVisible(scene:Scene,layout:Layout,state:string,id:string,layer:string){
 if(id.startsWith('draft:'))return inputLayers(scene,layout,state,id.slice(6)).includes(layer);
 const route=scene.machine_logic.routes.find(r=>r.route_id===id),input=scene.input_actions.find(i=>i.action_id===route?.event_ref);
 if(!input)return routeLayer(layout,scene.scene_id,id)===layer;
 return (state?[state]:route?.from_states.length?route.from_states:layout.logicWorkspaces?.[scene.scene_id]?.detachedSources?.[id]??[]).some(s=>inputLayers(scene,layout,s,input.logical_source+':'+(input.event_kind??'press')).includes(layer));
}
