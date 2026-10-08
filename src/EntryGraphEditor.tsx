import { useEffect, useMemo, useState } from "react";
import { GitBranch, Plus, Trash2 } from "lucide-react";
import { EditableActionList, EditableGuardList } from "./SceneInspection";
import type { AssetRecord, AudioCueRecord, EntryGraph, EntryGraphCapability, EntryGraphNode, StateRoute, StateVariable, StateRecord } from "./types";

function nextId(nodes: EntryGraphNode[], base: string): string {
  const ids = new Set(nodes.map(node => node.node_id));
  let id = base, index = 2;
  while (ids.has(id)) id = `${base}_${index++}`;
  return id;
}

export function EntryGraphEditor({ sceneId, graph, states, variables, audioCues, assets, capability, disabled, trace, onApply, onClear }: {
  sceneId: string; graph?: EntryGraph; states: StateRecord[]; variables: StateVariable[];
  audioCues: AudioCueRecord[]; assets: AssetRecord[]; capability: EntryGraphCapability;
  disabled: boolean; trace?: string[];
  onApply: (graph: EntryGraph) => Promise<boolean>; onClear: () => Promise<boolean>;
}) {
  const initial = useMemo<EntryGraph>(() => graph ?? { root: "entry", nodes: [
    { node_id: "entry", kind: "state", state_ref: states[0]?.state_id ?? "" },
  ] }, [graph, states]);
  const [draft, setDraft] = useState(initial);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { setDraft(initial); setDirty(false); }, [initial]);
  const ids = draft.nodes.map(node => node.node_id);
  const updateNode = (nodeId: string, next: EntryGraphNode) => {
    setDraft(current => ({ ...current, nodes: current.nodes.map(node => node.node_id === nodeId ? next : node) })); setDirty(true);
  };
  const removeNode = (nodeId: string) => {
    if (draft.nodes.length <= 1) return;
    const nodes = draft.nodes.filter(node => node.node_id !== nodeId);
    setDraft({ ...draft, root: draft.root === nodeId ? nodes[0]!.node_id : draft.root, nodes }); setDirty(true);
  };
  const addNode = (kind: EntryGraphNode["kind"]) => {
    const nodeId = nextId(draft.nodes, kind);
    const node: EntryGraphNode = kind === "state"
      ? { node_id: nodeId, kind, state_ref: states[0]?.state_id ?? "" }
      : kind === "actions"
        ? { node_id: nodeId, kind, actions: [], next: draft.nodes[0]?.node_id ?? nodeId }
        : { node_id: nodeId, kind, branches: [{ guards: [], next: draft.nodes[0]?.node_id ?? nodeId }], default: draft.nodes[0]?.node_id ?? nodeId };
    setDraft(current => ({ ...current, nodes: [...current.nodes, node] })); setDirty(true);
  };
  const graphComplete = draft.nodes.length > 0 && ids.includes(draft.root) && draft.nodes.every(node => {
    if (node.kind === "state") return states.some(state => state.state_id === node.state_ref);
    if (node.kind === "actions") return ids.includes(node.next);
    return node.branches.length > 0 && node.branches.every(branch => branch.guards.length > 0 && ids.includes(branch.next)) && ids.includes(node.default);
  });

  return <section className="inspector-section entry-graph-editor">
    <h3><GitBranch size={14} /> Fresh scene entry</h3>
    <p className={capability.runtime && capability.export ? "field-help" : "audio-import-warning"}>
      {capability.runtime && capability.export
        ? "Runs once whenever this scene opens fresh. Local state changes and resume do not rerun it."
        : "Host preview only. This graph runs only on fresh scene entry and blocks export for the selected device profile."}
    </p>
    <label className="select-field">First node<select value={draft.root} disabled={disabled}
      onChange={event => { setDraft({ ...draft, root: event.target.value }); setDirty(true); }}>
      {draft.nodes.map(node => <option key={node.node_id} value={node.node_id}>{node.node_id}</option>)}
    </select></label>
    {draft.nodes.map(node => <EntryNode key={node.node_id} sceneId={sceneId} node={node} ids={ids} states={states} variables={variables}
      audioCues={audioCues} assets={assets} capability={capability} disabled={disabled} active={trace?.includes(node.node_id) === true}
      onChange={next => updateNode(node.node_id, next)} onDelete={() => removeNode(node.node_id)} />)}
    <div className="timer-toolbar">
      <button className="button secondary" disabled={disabled || draft.nodes.length >= capability.maximum_nodes} onClick={() => addNode("actions")}><Plus size={13} /> Effects</button>
      <button className="button secondary" disabled={disabled || draft.nodes.length >= capability.maximum_nodes} onClick={() => addNode("decision")}><Plus size={13} /> Decision</button>
      <button className="button secondary" disabled={disabled || draft.nodes.length >= capability.maximum_nodes} onClick={() => addNode("state")}><Plus size={13} /> State</button>
    </div>
    {!graphComplete && <p className="field-error">Every decision needs a condition and fallback; every path must point to an existing node and end at a state.</p>}
    <div className="timer-toolbar">
      {graph && <button className="button secondary" disabled={disabled} onClick={() => void onClear()}><Trash2 size={13} /> Clear graph</button>}
      <button className="button primary" disabled={disabled || !dirty || !graphComplete} onClick={() => void onApply(draft).then(ok => { if (ok) setDirty(false); })}>Apply entry graph</button>
    </div>
  </section>;
}

function EntryNode({ sceneId, node, ids, states, variables, audioCues, assets, capability, disabled, active, onChange, onDelete }: {
  sceneId: string; node: EntryGraphNode; ids: string[]; states: StateRecord[]; variables: StateVariable[]; audioCues: AudioCueRecord[];
  assets: AssetRecord[]; capability: EntryGraphCapability; disabled: boolean; active: boolean;
  onChange: (node: EntryGraphNode) => void; onDelete: () => void;
}) {
  const heading = <div className="variable-row-heading"><strong>{node.node_id}</strong><span>{node.kind}</span>
    <button className="icon-button danger" disabled={disabled} onClick={onDelete}><Trash2 size={13} /></button></div>;
  if (node.kind === "state") return <div className={`variable-editor-row ${active ? "selected" : ""}`}>{heading}
    <label className="select-field">Open state<select value={node.state_ref} disabled={disabled}
      onChange={event => onChange({ ...node, state_ref: event.target.value })}>{states.map(state => <option key={state.state_id} value={state.state_id}>{state.display_name}</option>)}</select></label></div>;
  if (node.kind === "actions") {
    const route = { route_id: node.node_id, from_states: [], guards: [], actions: node.actions, target_state: "" } as StateRoute;
    return <div className={`variable-editor-row ${active ? "selected" : ""}`}>{heading}
      <EditableActionList sceneObjects sceneId={sceneId} route={route} variables={variables} targetElements={[]} waitingVisuals={[]}
        assets={assets} audioCues={audioCues} localActionsAllowed canAddActions={node.actions.length < capability.maximum_actions_per_node}
        canEdit={!disabled} allowedActionKinds={capability.action_kinds} routeActionKinds={["play_sfx"]}
        onSetRouteAction={async (_s, _r, index, action) => onChange({ ...node, actions: node.actions.map((item, i) => i === index ? action as never : item) })}
        onAddRouteAction={async (_s, _r, index, action) => { const actions = [...node.actions]; actions.splice(index, 0, action as never); onChange({ ...node, actions }); }}
        onDeleteRouteAction={async (_s, _r, index) => onChange({ ...node, actions: node.actions.filter((_item, i) => i !== index) })}
        onMoveRouteAction={async (_s, _r, index, target) => { const actions = [...node.actions]; actions.splice(target, 0, ...actions.splice(index, 1)); onChange({ ...node, actions }); }} />
      <NodeTarget label="Then" value={node.next} ids={ids} disabled={disabled} onChange={next => onChange({ ...node, next })} /></div>;
  }
  return <div className={`variable-editor-row ${active ? "selected" : ""}`}>{heading}
    {node.branches.map((branch, index) => {
      const route = { route_id: `${node.node_id}.${index}`, from_states: [], guards: branch.guards, actions: [], target_state: "" } as StateRoute;
      const setGuards = (guards: typeof branch.guards) => onChange({ ...node, branches: node.branches.map((item, i) => i === index ? { ...item, guards } : item) });
      return <div key={index}><EditableGuardList sceneId={sceneId} route={route} variables={variables}
        guardLimit={capability.maximum_guards_per_branch} canEdit={!disabled}
        onSetRouteGuard={async (_s, _r, guardIndex, variable_ref, operator, value, variable_scope) => {
          const guards = [...branch.guards]; guards[guardIndex] = { variable_scope, variable_ref, operator, value }; setGuards(guards);
        }} onAddRouteGuard={async (_s, _r, guardIndex, guard) => { const guards = [...branch.guards]; guards.splice(guardIndex, 0, guard as never); setGuards(guards); }}
        onDeleteRouteGuard={async (_s, _r, guardIndex) => setGuards(branch.guards.filter((_g, i) => i !== guardIndex))}
        onMoveRouteGuard={async (_s, _r, guardIndex, target) => { const guards = [...branch.guards]; guards.splice(target, 0, ...guards.splice(guardIndex, 1)); setGuards(guards); }} />
        <NodeTarget label="Go to" value={branch.next} ids={ids} disabled={disabled} onChange={next => onChange({ ...node, branches: node.branches.map((item, i) => i === index ? { ...item, next } : item) })} /></div>;
    })}
    <button className="button secondary" disabled={disabled || node.branches.length >= capability.maximum_branches_per_decision}
      onClick={() => onChange({ ...node, branches: [...node.branches, { guards: [], next: ids[0] ?? "" }] })}><Plus size={13} /> Branch</button>
    <NodeTarget label="Fallback" value={node.default} ids={ids} disabled={disabled} onChange={value => onChange({ ...node, default: value })} />
  </div>;
}

function NodeTarget({ label, value, ids, disabled, onChange }: { label: string; value: string; ids: string[]; disabled: boolean; onChange: (value: string) => void }) {
  return <label className="select-field">{label}<select value={value} disabled={disabled} onChange={event => onChange(event.target.value)}>
    {ids.map(id => <option key={id} value={id}>{id}</option>)}
  </select></label>;
}
