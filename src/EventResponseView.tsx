import { useId, useContext } from "react";
import { canSetMenuOpening } from "./graphicalMenu";
import { MenuNavigationContext } from "./MenuNavigationContext";
import { TransitionActionIcon, type SceneSelection } from "./SceneInspection";
import { machineActionDescription, machineEventName } from "./machineMap";
import { observedResponse, responseConditionLabel, responseEndingLabel, responseGeometry, responseNodeSummary } from "./eventResponse";
import type { PreviewSnapshot, SceneDocument, SceneMachineRoute, StateAction } from "./types";

export function responseActionLabel(scene: SceneDocument, action: StateAction) {
  if (action.kind === "run_flowchart") return `Call ${scene.machine_logic?.flowcharts?.find(c => c.flowchart_id === action.flowchart_ref)?.display_name ?? action.flowchart_ref}`;
  return machineActionDescription(scene, action);
}

/** Inspection of the saved response, with the same action nodules as State paths. */
export function EventResponseCanvas({ scene, route, selection, onSelect, preview = null, onOpenChart }: {
  scene: SceneDocument; route: SceneMachineRoute; selection: SceneSelection;
  onSelect: (selection: SceneSelection) => void; preview?: PreviewSnapshot | null; onOpenChart?: (id: string) => void;
}) {
  const marker = `response-${useId().replaceAll(":", "")}`;
  const response = route.response!;
  const geometry = responseGeometry(response), observed = observedResponse(scene, route, preview);
  const selected = selection.kind === "machineRoute" && selection.id === route.route_id ? selection : undefined;
  const select = (nodeId?: string, actionIndex?: number) => onSelect({ kind: "machineRoute", id: route.route_id, nodeId, actionIndex });
  const root = geometry.input(response.root);
  return <section className="event-response-canvas" style={{ width: geometry.width, height: geometry.height }} aria-label={`${machineEventName(scene, route.event_ref)} response`}>
    <button className="response-heading nodrag" onClick={() => select()}>{machineEventName(scene, route.event_ref)}</button>
    <svg className="response-wires" width={geometry.width} height={geometry.height} aria-hidden="true">
      <defs>{["path", "true", "false"].map(name => <marker key={name} id={`${marker}-${name}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8Z" fill={name === "true" ? "#299c4c" : name === "false" ? "#ee4444" : "#3599de"} /></marker>)}</defs>
      <path d={`M0,${root.y} H${root.x}`} markerEnd={`url(#${marker}-path)`} />
      {geometry.links.filter(link => geometry.cards.has(link.source) && geometry.cards.has(link.target)).map(link => {
        const a = geometry.output(link), b = geometry.input(link.target), middle = link.port === "when_false" ? a.x : a.x + 40;
        const d = link.port === "when_false" ? `M${a.x},${a.y} V${a.y+38} H${b.x-36} V${b.y} H${b.x}` : `M${a.x},${a.y} H${middle} V${b.y} H${b.x}`;
        const chosen = observed?.node_path.includes(link.source) && observed.node_path.includes(link.target)
          && (link.port === "next" || observed.decisions.some(item => item.node_id === link.source && item.port === link.port));
        return <g key={`${link.source}:${link.port}`} className={chosen ? "observed" : undefined}>
          <path d={d} className={link.port} markerEnd={`url(#${marker}-${link.port === "next" ? "path" : link.port === "when_true" ? "true" : "false"})`} />
          {link.label && <text x={a.x + (link.port === "when_false" ? 8 : 6)} y={a.y + (link.port === "when_false" ? 27 : -10)}>{link.label}</text>}
        </g>;
      })}
    </svg>
    {[...geometry.cards.values()].map(card => {
      const { node } = card, active = observed?.node_path.includes(node.node_id);
      const style = { left: card.x, top: card.y, width: card.width, height: card.height };
      if (node.kind === "actions") return <div key={node.node_id} className={`response-actions${active ? " observed" : ""}`} style={style}>
        <svg width={card.width} height={card.height} aria-hidden="true"><path d={`M0,32 H${card.width}`} /></svg>
        {node.actions.map((action, index) => <button key={index} type="button"
          className={`state-transition-token nodrag response-action${selected?.nodeId === node.node_id && selected.actionIndex === index ? " selected" : ""}`}
          style={{ left: index * 190 + 18, top: 16 }}
          data-event-send={["send_event", "emit_output", "interact_ahead"].includes(action.kind) ? JSON.stringify(["machineRoute", route.route_id, node.node_id, index]) : undefined}
          aria-label={`${index + 1}. ${responseActionLabel(scene, action)}`} title={responseActionLabel(scene, action)}
          onClick={event => { event.stopPropagation(); select(node.node_id, index); }}
          onDoubleClick={() => { if (action.kind === "run_flowchart" && action.flowchart_ref) onOpenChart?.(action.flowchart_ref); }}>
          <span className="state-transition-token-symbol"><TransitionActionIcon action={action} /></span><span className="state-transition-token-count">{index + 1}</span>
          <span className="response-action-label">{responseActionLabel(scene, action)}</span>
        </button>)}
        {!node.actions.length && <button className="nodrag response-empty-actions" onClick={() => select(node.node_id)}>No actions</button>}
      </div>;
      return <button key={node.node_id} type="button" style={style} onClick={event => { event.stopPropagation(); select(node.node_id); }}
        className={`nodrag response-node response-${node.kind}${selected?.nodeId === node.node_id ? " selected" : ""}${active ? " observed" : ""}`}>
        {node.kind === "decision" ? <><strong>{node.label || "Condition"}</strong><span className="response-condition">{responseConditionLabel(scene, node.condition)}</span></>
          : <span>{responseEndingLabel(scene, node)}</span>}
      </button>;
    })}
    {!!geometry.problems.length && <p role="alert" className="response-problems">{geometry.problems.join(" ")}</p>}
  </section>;
}

export function EventResponseInspector({ scene, route, selection, onSelect, onOpenMenu, disabled }: {
  scene: SceneDocument; route: SceneMachineRoute; selection: SceneSelection; onSelect?: (selection: SceneSelection) => void;
  onOpenMenu?: (menuId: string) => Promise<boolean>; disabled?: boolean;
}) {
  const navigateMenu = useContext(MenuNavigationContext);
  const node = route.response!.nodes.find(n => selection.kind === "machineRoute" && n.node_id === selection.nodeId);
  const select = (nodeId: string) => onSelect?.({ kind: "machineRoute", id: route.route_id, nodeId });
  const nodes = node ? [node] : route.response!.nodes;
  return <section className="inspector-section event-response-inspector"><h3>{machineEventName(scene, route.event_ref)}</h3>
    <p>While in {route.from_states.map(id => scene.states?.find(s => s.state_id === id)?.display_name ?? id).join(" or ")}</p>
    {onOpenMenu && canSetMenuOpening(scene, route) ? <label>Response action<select aria-label="Response action" disabled={disabled || !scene.menu_component}
      value={route.response?.nodes.some(n => n.kind === "actions" && n.actions.some(a => a.kind === "menu.open")) ? scene.menu_component?.menu_id ?? "" : ""}
      onChange={e => { if (e.target.value) void onOpenMenu(e.target.value); }}><option value="">Add action…</option>{scene.menu_component && <option value={scene.menu_component.menu_id}>Open menu → {scene.menu_component.pages.find(p => p.page_id === scene.menu_component!.root_page)?.title ?? scene.menu_component.menu_id}</option>}</select>
      {!scene.menu_component && <button onClick={() => navigateMenu?.()}>Create Menu component</button>}</label> : <p>Response inspection. Other response graph edits are not available here yet.</p>}
    {nodes.map(n => <section key={n.node_id} className="response-inspector-node">
      <h4><button onClick={() => select(n.node_id)}>{responseNodeSummary(scene, n)}</button></h4>
      {n.kind === "decision" && <><p>{responseConditionLabel(scene, n.condition)}</p>
        <button onClick={() => select(n.when_true.next)}>{n.when_true.label} → {responseNodeSummary(scene, route.response!.nodes.find(item => item.node_id === n.when_true.next) ?? n)}</button>
        <button onClick={() => select(n.when_false.next)}>{n.when_false.label} → {responseNodeSummary(scene, route.response!.nodes.find(item => item.node_id === n.when_false.next) ?? n)}</button></>}
      {n.kind === "actions" && <ol>{n.actions.map((action, index) => <li key={index} className={selection.kind === "machineRoute" && selection.nodeId === n.node_id && selection.actionIndex === index ? "selected" : undefined}>
        <button onClick={() => onSelect?.({ kind: "machineRoute", id: route.route_id, nodeId: n.node_id, actionIndex: index })}>{responseActionLabel(scene, action)}</button>
        {action.kind === "run_flowchart" && <button onClick={() => onSelect?.({ kind: "flowchart", id: action.flowchart_ref! })}>Inspect flowchart</button>}
        <details><summary>Authored fields</summary><pre>{JSON.stringify(action, null, 2)}</pre></details>
      </li>)}</ol>}
      {n.kind === "return" && n.target_state && <button onClick={() => onSelect?.({ kind: "state", id: n.target_state! })}>Go to State</button>}
      <details><summary>Source identity and fields</summary><pre>{JSON.stringify(n, null, 2)}</pre></details>
    </section>)}
    {node && <button onClick={() => onSelect?.({ kind: "machineRoute", id: route.route_id })}>Whole response</button>}
  </section>;
}
