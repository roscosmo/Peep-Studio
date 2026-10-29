import { useMemo, useState } from "react";
import { MachineMap } from "./MachineMapView";
import type { SceneSelection } from "./SceneInspection";
import type { SceneDocument, SceneMachineLogic } from "./types";
import { describeWorldAction, describeWorldCheck } from "./logicDescriptions";

// A display projection only: never submit this synthetic Scene to the service.
export function behaviorScene(scene: SceneDocument, behavior: Record<string, unknown>): SceneDocument {
  return { ...scene, scene_id: `${scene.scene_id}:behavior:${String(behavior.behavior_id)}`,
    display_name: String(behavior.behavior_id), states: behavior.states as SceneDocument["states"],
    machine_logic: behavior.machine_logic as SceneMachineLogic, objects: [], event_bindings: [], input_actions: [] };
}

export function AuthoredRecord({ value }: { value: unknown }) {
  if (value === null || typeof value !== "object") return <span>{String(value)}</span>;
  if (Array.isArray(value)) return value.length ? <ol>{value.map((item, index) => <li key={index}><AuthoredRecord value={item} /></li>)}</ol> : <span>None</span>;
  const record = value as Record<string, unknown>;
  const description = typeof record.kind === "string" ? describeWorldAction(record as { kind: string }) ?? describeWorldCheck(record) : null;
  return <>{description && <p>{description}</p>}<dl>{Object.entries(value).map(([key, item]) => <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd><AuthoredRecord value={item} /></dd></div>)}</dl></>;
}

export function DungeonExplorer({ scene }: { scene: SceneDocument }) {
  const source = scene.machine_logic?.instance_behaviors;
  const [chosen, setChosen] = useState("");
  const [selection, setSelection] = useState<SceneSelection>({ kind: "scene" });
  const behavior = source?.behaviors.find(item => item.behavior_id === chosen) ?? source?.behaviors[0];
  const projected = useMemo(() => behavior ? behaviorScene(scene, behavior) : null, [scene, behavior]);
  const routes = projected?.machine_logic?.routes ?? [];
  const selectedRoute = selection.kind === "machineRoute" ? routes.find(route => route.route_id === selection.id) : undefined;
  const instances = source?.instances.filter(item => item.behavior_ref === behavior?.behavior_id) ?? [];
  const instanceIds = new Set(instances.map(item => item.instance_id));
  const bridges = source?.bridges.filter(item => instanceIds.has(item.instance_ref) ||
    ((item.query as { eligible?: unknown[] } | undefined)?.eligible ?? []).some(id => instanceIds.has(id))) ?? [];
  return <details className="dungeon-explorer"><summary>Explore world and shared behavior logic</summary>
    <p>Read-only exploration of the complete authored source. No simulation or behavior changes. Scene logic remains in the States map below.</p>
    {behavior && <>
      <label>Shared behavior <select value={String(behavior.behavior_id)} onChange={event => { setChosen(event.target.value); setSelection({ kind: "scene" }); }}>
        {source!.behaviors.map(item => <option key={String(item.behavior_id)} value={String(item.behavior_id)}>{String(item.behavior_id)}</option>)}
      </select></label>
      <div className="dungeon-explorer-body"><div className="dungeon-explorer-map">
        <MachineMap key={projected!.scene_id} scene={projected!} preview={null} selection={selection} onSelect={setSelection} />
      </div><aside>
        <h3>Ordered event routes</h3>
        <p>Select a route to see its complete checks and ordered actions. Missing destination means no State change, not re-entry.</p>
        {routes.map((route, index) => <button key={route.route_id} aria-pressed={selectedRoute === route} onClick={() => setSelection({ kind: "machineRoute", id: route.route_id })}>{index + 1}. {route.route_id}</button>)}
        {selectedRoute && <AuthoredRecord value={selectedRoute} />}
        {selection.kind === "state" && <AuthoredRecord value={projected!.states?.find(state => state.state_id === selection.id)} />}
      </aside></div>
      <details><summary>Instances of {String(behavior.behavior_id)} and incoming Scene events</summary><AuthoredRecord value={{ instances, bridges }} /></details>
      <details><summary>Local properties and collision queries</summary><AuthoredRecord value={Object.fromEntries(Object.entries(behavior).filter(([key]) => !["machine_logic", "states"].includes(key)))} /></details>
      <details><summary>Complete shared definition</summary><AuthoredRecord value={behavior} /></details>
    </>}
    <details><summary>Map layers, collision and occupancy</summary><AuthoredRecord value={scene.machine_logic?.map_scene} /></details>
    <details><summary>World references and presentation positions</summary><AuthoredRecord value={{ references: scene.machine_logic?.world_references, positions: scene.machine_logic?.world_positions, selectors: scene.machine_logic?.presentation_selectors }} /></details>
    <details><summary>Complete Scene logic — events, checks, actions and destinations</summary><AuthoredRecord value={scene.machine_logic ? Object.fromEntries(Object.entries(scene.machine_logic).filter(([key]) => key !== "instance_behaviors")) : {}} /></details>
  </details>;
}
