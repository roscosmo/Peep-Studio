import { eventConnections, type LogicAddress } from "./eventConnections";
import type { SceneDocument } from "./types";
import type { SceneSelection } from "./SceneInspection";
export function EventConnectionsInspector({ scene, scope, selection, onNavigate }: {
  scene: SceneDocument; scope: string | null; selection: SceneSelection; onNavigate: (target: LogicAddress) => void;
}) {
  const links = eventConnections(scene);
  const matches = (address: LogicAddress) => {
    if (address.scope !== scope) return false;
    if (selection.kind === "machineRoute" || selection.kind === "flowchart") return address.kind === selection.kind && address.id === selection.id;
    if (selection.kind === "machine" || selection.kind === "state") {
      const logic = scope ? (scene.machine_logic?.instance_behaviors?.behaviors.find(d => d.behavior_id === scope)?.machine_logic as SceneDocument["machine_logic"]) : scene.machine_logic;
      const route = logic?.routes.find(r => address.kind === "machineRoute" && r.route_id === address.id);
      return !!route && (selection.kind === "machine" ? route.machine_ref === selection.id : route.from_states.includes(selection.id));
    }
    return true;
  };
  const relevant = links.filter(link => matches(link.source) || matches(link.target));
  return <section className="inspector-section"><h3>Event and flow connections</h3>
    <small>Authored links, not a live execution trace. Query candidates are possible recipients, not broadcasts.</small>
    {!relevant.length && <p>No connected calls for this selection.</p>}
    {relevant.map((link, index) => <div key={index} className="inspector-section">
      <button onClick={() => onNavigate(link.source)}>{link.source.scope ?? "Scene"} · {link.source.id}</button>
      <p>{link.label}</p>
      <button onClick={() => onNavigate(link.target)}>Go to {link.target.scope ?? "Scene"} · {link.target.id}</button>
    </div>)}
  </section>;
}
