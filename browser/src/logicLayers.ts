import type {Scene} from './model';
import type { Layout } from './layout';

/** Editor-only membership. States, machines and their positions are shared. */
export type LogicLayers = {
  layers: { id: string; name: string }[];
  routes: Record<string, string>;
  placements?: Record<string, string>;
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
        !Array.isArray(v.layers) || !v.layers.length || v.layers.length > 64 ||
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
      if (!/^[fa]:[a-z][a-z0-9_.-]*$/.test(node) || !v.layers.some(l => l.id === id)) throw Error('Invalid placement layer');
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
  }
  return result;
}

export function moveTriggerLayer(layout: Layout, scene: string, route: string, layer: string, document?:Scene): Layout {
  const value = layersFor(layout, scene);
  if (!value.layers.some(l => l.id === layer)) throw Error('Layer no longer exists');
  const response=document?.machine_logic.routes.find(r=>r.route_id===route),input=document?.input_actions.find(i=>i.action_id===response?.event_ref);
  const inputs=value.inputs?structuredClone(value.inputs):undefined;
  if(inputs&&input)for(const state of response?.from_states??[]){const key=input.logical_source+':'+(input.event_kind??'press');if(inputs[state]?.[key])inputs[state][key]=[layer];}
  return { ...layout, logicLayers: { ...layout.logicLayers, [scene]: { ...value,...(inputs?{inputs}:{}), routes: { ...value.routes, [route]: layer } } } };
}
export function moveControlLayer(layout: Layout, scene: string, state: string, control: string, layer: string): Layout {
  const value = layersFor(layout, scene);
  if (!value.layers.some(l => l.id === layer)) throw Error('Layer no longer exists');
  const inputs=value.inputs?structuredClone(value.inputs):undefined;
  if(inputs?.[state]?.[control.slice(6)])inputs[state][control.slice(6)]=[layer];
  return { ...layout, logicLayers: { ...layout.logicLayers, [scene]: { ...value,...(inputs?{inputs}:{}), controls: { ...value.controls, [state]: { ...value.controls?.[state], [control]: layer } } } } };
}
export function placeOnLogicLayer(layout: Layout, scene: string, node: string, layer: string): Layout {
  const value = layersFor(layout, scene);
  return { ...layout, logicLayers: { ...layout.logicLayers, [scene]: { ...value, placements: { ...value.placements, [node]: layer } } } };
}
export function removeLogicLayer(value: LogicLayers, id: string): LogicLayers {
  if (id === 'base') return value;
  const reassign = (rows: Record<string, string>) => Object.fromEntries(Object.entries(rows).map(([key, layer]) => [key, layer === id ? 'base' : layer]));
  return {
    layers: value.layers.filter(l => l.id !== id), routes: reassign(value.routes),
    ...(value.placements ? { placements: reassign(value.placements) } : {}),
    ...(value.inputs?{inputs:Object.fromEntries(Object.entries(value.inputs).map(([state,inputs])=>[state,Object.fromEntries(Object.entries(inputs).map(([key,layers])=>[key,[...new Set(layers.map(layer=>layer===id?'base':layer))]]))]))}:{}),
    ...(value.controls ? { controls: Object.fromEntries(Object.entries(value.controls).map(([state, controls]) => [state, reassign(controls)])) } : {}),
  };
}
