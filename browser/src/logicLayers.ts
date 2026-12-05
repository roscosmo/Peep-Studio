import type {Scene} from './model';
import type { Layout } from './layout';

/** Editor-only membership. States, machines and their positions are shared. */
export type LogicLayers = {
  stateOwners?:Record<string,string>;
  machineLayers?: Record<string, {id:string;name:string}[]>;
  layers: { id: string; name: string }[];
  routes: Record<string, string>;
  placements?: Record<string, string>;
  placementMachines?:Record<string,string>;
  inputs?: Record<string, Record<string, string[]>>;
  controls?: Record<string, Record<string, string>>;
};
export const defaultLogicLayers = (): LogicLayers => ({ layers: [{ id: 'base', name: 'Main' }], routes: {} });
export const layersFor = (layout: Layout, scene: string) => layout.logicLayers?.[scene] ?? defaultLogicLayers();
export const routeLayer = (layout: Layout, scene: string, route: string) => layersFor(layout, scene).routes[route] ?? 'base';

export const controlLayer = (layout: Layout, scene: string, state: string, control: string) => layersFor(layout, scene).controls?.[state]?.[control] ?? 'base';

export function readLogicLayers(value: unknown): Record<string, LogicLayers> {
  if (value === undefined) return {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid Logic layers');
  const result: Record<string, LogicLayers> = {};
  for (const [scene, v] of Object.entries(value as Record<string, LogicLayers>)) {
    if (!/^[a-z][a-z0-9_.-]{0,63}$/.test(scene) || scene === '__proto__' || !v ||
        !Array.isArray(v.layers) || !v.layers.length || v.layers.length > 4096 ||
        v.layers.some(l => !l || !/^(layer_[0-9]+|base)$/.test(l.id) || typeof l.name !== 'string' || !l.name.trim() || l.name.length > 64) ||
        !v.layers.some(l => l.id === 'base') || new Set(v.layers.map(l => l.id)).size !== v.layers.length ||
        !v.routes || typeof v.routes !== 'object' || Array.isArray(v.routes) ||
        (v.placements !== undefined && (!v.placements || typeof v.placements !== 'object' || Array.isArray(v.placements)))) {
      throw Error('Invalid Logic layers');
    }
    for (const [route, id] of Object.entries(v.routes)) {
      if (!/^[a-z][a-z0-9_.-]*$/.test(route) || route === '__proto__' || !v.layers.some(l => l.id === id)) throw Error('Invalid trigger layer');
    }
    for (const [node, id] of Object.entries(v.placements ?? {})) {
      if (!/^[fax]:[a-z][a-z0-9_.-]*$/.test(node) || !v.layers.some(l => l.id === id)) throw Error('Invalid placement layer');
    }
    if (v.controls !== undefined) {
      if (!v.controls || typeof v.controls !== 'object' || Array.isArray(v.controls)) throw Error('Invalid control layers');
      for (const [state, controls] of Object.entries(v.controls)) {
        if (!/^[a-z][a-z0-9_.-]*$/.test(state) || !controls || typeof controls !== 'object' || Array.isArray(controls)) throw Error('Invalid control layers');
        for (const [control, layer] of Object.entries(controls)) {
          if (!/^draft:(BUTTON_(A|B|L|R|START)|JOY_(UP|DOWN|LEFT|RIGHT|UP_LEFT|UP_RIGHT|DOWN_LEFT|DOWN_RIGHT)):(press|short_press|hold|release|repeat)$/.test(control) || !v.layers.some(l => l.id === layer)) throw Error('Invalid control layer');
        }
      }
    }
    if(v.inputs!==undefined&&(!v.inputs||typeof v.inputs!=='object'||Array.isArray(v.inputs)))throw Error('Invalid input visibility');
    if(v.inputs)for(const [state,inputs]of Object.entries(v.inputs)){
      if(!/^[a-z][a-z0-9_.-]*$/.test(state)||!inputs||typeof inputs!=='object'||Array.isArray(inputs))throw Error('Invalid input visibility');
      for(const [key,layers]of Object.entries(inputs))if(!/^(BUTTON_[ABLR]|JOY_(UP|DOWN|LEFT|RIGHT|UP_LEFT|UP_RIGHT|DOWN_LEFT|DOWN_RIGHT)):(press|short_press|hold|release|repeat)$/.test(key)||!Array.isArray(layers)||layers.some(id=>!v.layers.some(l=>l.id===id)))throw Error('Invalid input visibility');
    }
    result[scene] = {
      layers: v.layers.map(l => ({ id: l.id, name: l.name.trim() })), routes: { ...v.routes },
      ...(v.placements ? { placements: { ...v.placements } } : {}),
      ...(v.inputs?{inputs:structuredClone(v.inputs)}:{}),
      ...(v.controls ? { controls: structuredClone(v.controls) } : {}),
    };
    if(v.stateOwners!==undefined){if(!v.stateOwners||typeof v.stateOwners!=='object'||Array.isArray(v.stateOwners)||Object.entries(v.stateOwners).some(([state,owner])=>!/^[a-z][a-z0-9_.-]*$/.test(state)||state==='__proto__'||typeof owner!=='string'||!/^[a-z][a-z0-9_.-]*$/.test(owner)))throw Error('Invalid editor State owners');result[scene].stateOwners={...v.stateOwners};}
    if(v.placementMachines!==undefined){if(!v.placementMachines||typeof v.placementMachines!=='object'||Array.isArray(v.placementMachines)||Object.entries(v.placementMachines).some(([key,id])=>!/^([fax]):[a-z][a-z0-9_.-]*$/.test(key)||typeof id!=='string'||!/^([a-z][a-z0-9_.-]*)?$/.test(id)))throw Error('Invalid placement machine');result[scene].placementMachines={...v.placementMachines};}
    if(v.machineLayers!==undefined){
      if(!v.machineLayers||typeof v.machineLayers!=='object'||Array.isArray(v.machineLayers))throw Error('Invalid machine layers');
      result[scene].machineLayers={};
      for(const [machine,rows] of Object.entries(v.machineLayers)){
        if(!/^[a-z][a-z0-9_.-]*$/.test(machine)||machine==='__proto__'||!Array.isArray(rows)||!rows.length||rows.length>64||!rows.some(l=>l.id==='base')||new Set(rows.map(l=>l.id)).size!==rows.length||rows.some(l=>!v.layers.some(g=>g.id===l.id)||typeof l.name!=='string'||!l.name.trim()||l.name.length>64))throw Error('Invalid machine layers');
        result[scene].machineLayers[machine]=rows.map(l=>({id:l.id,name:l.name.trim()}));
      }
    }
  }
  return result;
}

export function moveTriggerLayer(layout: Layout, scene: string, route: string, layer: string, document?:Scene): Layout {
  const value = layersFor(layout, scene);
  if (!value.layers.some(l => l.id === layer)) throw Error('Layer no longer exists');
  const responseOwner=document?.machine_logic.routes.find(r=>r.route_id===route);const owner=responseOwner?.machine_ref==='studio.workspace'&&document?stateMachine(document,responseOwner.from_states[0],layout):responseOwner?.machine_ref;if(document&&owner&&!machineLayersFor(layout,document,owner).some(l=>l.id===layer))throw Error('Layer does not belong to this machine');
  const response=document?.machine_logic.routes.find(r=>r.route_id===route),input=document?.input_actions.find(i=>i.action_id===response?.event_ref);
  const inputs=value.inputs?structuredClone(value.inputs):undefined;
  if(inputs&&input)for(const state of response?.from_states??[]){const key=input.logical_source+':'+(input.event_kind??'press');if(inputs[state]?.[key])inputs[state][key]=[layer];}
  return { ...layout, logicLayers: { ...layout.logicLayers, [scene]: { ...value,...(inputs?{inputs}:{}), routes: { ...value.routes, [route]: layer } } } };
}
export function moveControlLayer(layout: Layout, scene: string, state: string, control: string, layer: string, document?:Scene): Layout {
  const value = layersFor(layout, scene);
  if (!value.layers.some(l => l.id === layer)) throw Error('Layer no longer exists');
  const inputs=value.inputs?structuredClone(value.inputs):undefined;
  if(document&&!machineLayersFor(layout,document,stateMachine(document,state,layout)).some(l=>l.id===layer))throw Error('Layer does not belong to this machine');
  if(inputs?.[state]?.[control.slice(6)])inputs[state][control.slice(6)]=[layer];
  return { ...layout, logicLayers: { ...layout.logicLayers, [scene]: { ...value,...(inputs?{inputs}:{}), controls: { ...value.controls, [state]: { ...value.controls?.[state], [control]: layer } } } } };
}
export function placeOnLogicLayer(layout: Layout, scene: string, node: string, layer: string, machine?:string): Layout {
  const value = layersFor(layout, scene);
  return { ...layout, logicLayers: { ...layout.logicLayers, [scene]: { ...value,...(machine!==undefined?{placementMachines:{...value.placementMachines,[node]:machine}}:{}), placements: { ...value.placements, [node]: layer } } } };
}
export function removeLogicLayer(value: LogicLayers, id: string): LogicLayers {
  if (id === 'base') return value;
  const reassign = (rows: Record<string, string>) => Object.fromEntries(Object.entries(rows).map(([key, layer]) => [key, layer === id ? 'base' : layer]));
  return {
    ...value,
    layers: value.layers.filter(l => l.id !== id), routes: reassign(value.routes),
    ...(value.placements ? { placements: reassign(value.placements) } : {}),
    ...(value.inputs?{inputs:Object.fromEntries(Object.entries(value.inputs).map(([state,inputs])=>[state,Object.fromEntries(Object.entries(inputs).map(([key,layers])=>[key,[...new Set(layers.map(layer=>layer===id?'base':layer))]]))]))}:{}),
    ...(value.controls ? { controls: Object.fromEntries(Object.entries(value.controls).map(([state, controls]) => [state, reassign(controls)])) } : {}),
  };
}

/** Legacy membership is projected by actual ownership without rewriting authored source. */
export function machineLayersFor(layout:Layout,scene:Scene,machine:string){
 const value=layersFor(layout,scene.scene_id);
 if(!machine)return value.layers;
 const saved=value.machineLayers?.[machine];if(saved)return saved;
 const states=new Set(editorMachineStates(scene,layout,machine)),used=new Set(['base']);
 for(const r of scene.machine_logic.routes)if((r.machine_ref==='studio.workspace'?stateMachine(scene,r.from_states[0],layout):r.machine_ref)===machine)used.add(value.routes[r.route_id]??'base');
 for(const state of states){for(const id of Object.values(value.controls?.[state]??{}))used.add(id);for(const ids of Object.values(value.inputs?.[state]??{}))for(const id of ids)used.add(id);}
 for(const [node,owner]of Object.entries(value.placementMachines??{}))if(owner===machine)used.add(value.placements?.[node]??'base');
 return value.layers.filter(l=>used.has(l.id));
}
export function stateMachine(scene:Scene,state:string,layout?:Layout){return scene.machine_logic.machines.find(m=>m.states.includes(state))?.machine_id??(layout?.logicLayers?.[scene.scene_id]?.stateOwners?.[state]??'');}
export function editorMachineStates(scene:Scene,layout:Layout,machine:string){return scene.states.filter(s=>stateMachine(scene,s.state_id,layout)===machine).map(s=>s.state_id);}
export function editorOwnedScene(scene:Scene,layout:Layout):Scene{return {...scene,machine_logic:{...scene.machine_logic,machines:scene.machine_logic.machines.map(m=>({...m,states:editorMachineStates(scene,layout,m.machine_id)}))}};}
export function assignEditorState(layout:Layout,scene:string,state:string,machine:string):Layout{const value=layersFor(layout,scene);return {...layout,logicLayers:{...layout.logicLayers,[scene]:{...value,stateOwners:{...value.stateOwners,[state]:machine}}}};}

export function setMachineLayers(layout:Layout,scene:Scene,machine:string,rows:{id:string;name:string}[]):Layout{
 const value=structuredClone(layersFor(layout,scene.scene_id));
 // Materialize every existing machine before altering the shared legacy registry.
 value.machineLayers=Object.fromEntries(scene.machine_logic.machines.map(m=>[m.machine_id,machineLayersFor(layout,scene,m.machine_id)]));
 const removed=new Set(machineLayersFor(layout,scene,machine).filter(l=>!rows.some(r=>r.id===l.id)).map(l=>l.id));
 if(removed.has('base'))throw Error('Main layer cannot be removed');
 value.machineLayers[machine]=rows;
 for(const row of rows)if(!value.layers.some(l=>l.id===row.id))value.layers.push(row);
 for(const [node,owner]of Object.entries(value.placementMachines??{}))if(owner===machine&&removed.has(value.placements?.[node]??'base'))value.placements![node]='base';
 const states=new Set(editorMachineStates(scene,layout,machine));
 for(const r of scene.machine_logic.routes)if((r.machine_ref==='studio.workspace'?stateMachine(scene,r.from_states[0],layout):r.machine_ref)===machine&&removed.has(value.routes[r.route_id]))value.routes[r.route_id]='base';
 for(const state of states){for(const [key,id]of Object.entries(value.controls?.[state]??{}))if(removed.has(id))value.controls![state][key]='base';for(const [key,ids]of Object.entries(value.inputs?.[state]??{}))value.inputs![state][key]=[...new Set(ids.map(id=>removed.has(id)?'base':id))];}
 return {...layout,logicLayers:{...layout.logicLayers,[scene.scene_id]:value}};
}
