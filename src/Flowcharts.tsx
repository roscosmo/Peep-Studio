import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, CornerDownLeft, GitBranch, ListOrdered, Plus, Save, Trash2 } from "lucide-react";
import type { SceneSelection } from "./SceneInspection";
import type { CallableFlowchart, FlowchartCapability, FlowchartNode, PreviewSnapshot, ProjectDocument, SceneDocument } from "./types";
import { FlowchartActions, FlowchartCondition, WriteOwnership, initialPredicate } from "./FlowchartFields";
import { flowchartId, nodeEdges, nodeLabel, nodePosition } from "./flowchartModel";
import type { CanonicalControls } from "./canonicalEditing";

export function FlowchartCanvas({ chart, scene, document, selection, preview, onSelect, disabled, onMove }: {
  document?: ProjectDocument;
  chart: CallableFlowchart; scene: SceneDocument; selection: SceneSelection; preview: PreviewSnapshot | null;
  onSelect: (selection: SceneSelection) => void; disabled: boolean;
  onMove: (chart: CallableFlowchart) => void;
}) {
  const [drag, setDrag] = useState<{ id: string; startX: number; startY: number; x: number; y: number; originX: number; originY: number } | null>(null);
  const position = (node: FlowchartNode) => drag?.id === node.node_id ? drag : nodePosition(chart, node);
  const width = Math.max(770, ...chart.nodes.map(node => position(node).x + 240));
  const height = Math.max(220, ...chart.nodes.map(node => position(node).y + 120));
  const execution = preview?.scene.scene_id === scene.scene_id ? preview.flowchart_execution : undefined;
  return <section className="flowchart-canvas" style={{ width, height }} aria-label={chart.display_name} onClick={event => event.stopPropagation()}>
    <button className="flowchart-heading" onClick={() => onSelect({ kind: "flowchart", id: chart.flowchart_id })}><GitBranch size={20} /> {chart.display_name}</button>
    <svg className="flowchart-wires" width={width} height={height} aria-hidden="true">
      <defs><marker id={`arrow-${chart.flowchart_id}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="currentColor" /></marker></defs>
      {chart.nodes.flatMap(node => nodeEdges(node).map((edge, index) => {
        const target = chart.nodes.find(item => item.node_id === edge.target); if (!target) return null;
        const from = position(node); const to = position(target);
        const sx = from.x + 100; const sy = from.y + 74; const tx = to.x + 100; const ty = to.y;
        const bend = Math.max(sy + 24 + index * 17, (sy + ty) / 2);
        return <g key={`${node.node_id}-${index}`}><path d={`M ${sx} ${sy} C ${sx} ${bend}, ${tx} ${bend}, ${tx} ${ty}`} markerEnd={`url(#arrow-${chart.flowchart_id})`} /><text x={sx + 7} y={sy + 18 + index * 17}>{edge.label}</text></g>;
      }))}
    </svg>
    {chart.nodes.map(node => {
      const point = position(node);
      const appearance = node.kind === "actions" && node.actions.find(action => action.kind === "object.select_visual");
      const clip = appearance ? document?.animations?.find(item => item.animation_id === appearance.animation_ref) : undefined;
      const summary = clip?.display_name ?? (node.kind === "actions" ? `${node.actions.length} ${node.actions.length === 1 ? "action" : "actions"}` : node.kind === "decision" ? `${node.branches.length} conditions` : "Return to caller");
      const visited = execution?.trace.some(step => step.flowchart_id === chart.flowchart_id && step.node_id === node.node_id);
      return <button key={node.node_id} type="button" className={`flowchart-node ${node.kind} ${selection.kind === "flowchart" && selection.id === chart.flowchart_id && selection.nodeId === node.node_id ? "selected" : ""} ${visited ? execution?.rejection ? "rejected" : "evaluated" : ""}`}
        style={{ left: point.x, top: point.y }} title={nodeLabel(chart, node)}
        onClick={() => onSelect({ kind: "flowchart", id: chart.flowchart_id, nodeId: node.node_id })}
        onPointerDown={event => {
          if (disabled || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDrag({ id: node.node_id, startX: event.clientX, startY: event.clientY, originX: point.x, originY: point.y, ...point });
        }} onPointerMove={event => { if (drag?.id === node.node_id) setDrag({ ...drag, x: Math.max(0, drag.originX + event.clientX - drag.startX), y: Math.max(48, drag.originY + event.clientY - drag.startY) }); }}
        onPointerCancel={() => setDrag(null)} onPointerUp={event => {
          if (!drag || drag.id !== node.node_id) return;
          event.currentTarget.releasePointerCapture(event.pointerId);
          if (drag.x !== drag.originX || drag.y !== drag.originY) onMove({ ...chart, layout: { ...chart.layout, [node.node_id]: { x: Math.round(drag.x), y: Math.round(drag.y) } } });
          setDrag(null);
        }}>
        {node.kind === "decision" ? <GitBranch size={21} /> : node.kind === "actions" ? <ListOrdered size={21} /> : <CornerDownLeft size={21} />}
        <span><strong>{nodeLabel(chart, node)}</strong><small>{chart.root === node.node_id ? "Entry" : summary}</small></span>
      </button>;
    })}
  </section>;
}

export function FlowchartInspector({ scene, document, capability, selection, disabled, onSelect, onApply, controls }: {
  controls?: CanonicalControls;
  scene: SceneDocument; document: ProjectDocument; capability: FlowchartCapability; selection: SceneSelection;
  disabled: boolean; onSelect: (selection: SceneSelection) => void;
  onApply: (charts: CallableFlowchart[]) => Promise<boolean>;
}) {
  const source = scene.machine_logic?.flowcharts;
  const [charts, setCharts] = useState(source ?? []);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { setCharts(source ?? []); setDirty(false); }, [source, scene.scene_id]);
  if (selection.kind !== "flowchart") return null;
  const chart = charts.find(item => item.flowchart_id === selection.id);
  if (!chart) return null;
  const node = chart.nodes.find(item => item.node_id === selection.nodeId);
  const edit = (next: CallableFlowchart) => { setCharts(charts.map(item => item.flowchart_id === chart.flowchart_id ? next : item)); setDirty(true); };
  const editNode = (next: FlowchartNode) => edit({ ...chart, nodes: chart.nodes.map(item => item.node_id === next.node_id ? next : item) });
  const targets = (value: string, change: (value: string) => void) => <select aria-label="Next node" disabled={disabled} value={value} onChange={event => change(event.target.value)}>{chart.nodes.filter(item => item.node_id !== node?.node_id).map(item => <option key={item.node_id} value={item.node_id}>{nodeLabel(chart, item)}</option>)}</select>;
  return <section className="inspector-section flowchart-inspector">
    <h3><GitBranch size={16} /> Flowchart</h3>
    <label className="text-field">Name<input aria-label="Flowchart name" disabled={disabled} maxLength={128} value={chart.display_name} onChange={event => edit({ ...chart, display_name: event.target.value })} /></label>
    <label className="select-field">Entry<select disabled={disabled} value={chart.root} onChange={event => edit({ ...chart, root: event.target.value })}>{chart.nodes.map(item => <option key={item.node_id} value={item.node_id}>{nodeLabel(chart, item)}</option>)}</select></label>
    <label className="select-field">Node<select value={node?.node_id ?? ""} onChange={event => onSelect({ kind: "flowchart", id: chart.flowchart_id, nodeId: event.target.value || undefined })}><option value="">Chart properties</option>{chart.nodes.map(item => <option key={item.node_id} value={item.node_id}>{nodeLabel(chart, item)}</option>)}</select></label>
    {node?.kind === "actions" && <><FlowchartActions controls={controls} ownerId={chart.flowchart_id} actions={node.actions} scene={{ ...scene, machine_logic: { ...scene.machine_logic!, flowcharts: charts } }} document={document} kinds={capability.action_kinds} disabled={disabled} limit={capability.maximum_actions_per_node} onChange={actions => editNode({ ...node, actions })} /><label>Next{targets(node.next, next => editNode({ ...node, next }))}</label></>}
    {node?.kind === "decision" && <>{node.branches.map((branch, index) => <fieldset key={index}><legend>When {index + 1}</legend>
      <FlowchartCondition controls={controls} value={branch.when} scene={scene} document={document} disabled={disabled} maxDepth={capability.maximum_predicate_depth} onChange={when => editNode({ ...node, branches: node.branches.map((item, i) => i === index ? { ...item, when } : item) })} />
      {targets(branch.next, next => editNode({ ...node, branches: node.branches.map((item, i) => i === index ? { ...item, next } : item) }))}
      <div className="flow-inline-tools">{[-1, 1].map(offset => <button key={offset} className="icon-button" title={offset < 0 ? "Move branch up" : "Move branch down"} disabled={disabled || index + offset < 0 || index + offset >= node.branches.length} onClick={() => { const branches = [...node.branches]; [branches[index], branches[index + offset]] = [branches[index + offset]!, branches[index]!]; editNode({ ...node, branches }); }}>{offset < 0 ? <ArrowUp size={14} /> : <ArrowDown size={14} />}</button>)}<button className="icon-button danger" title="Delete branch" disabled={disabled || node.branches.length <= 1} onClick={() => editNode({ ...node, branches: node.branches.filter((_, i) => i !== index) })}><Trash2 size={14} /></button></div>
    </fieldset>)}<button className="button secondary" disabled={disabled || node.branches.length >= capability.maximum_branches_per_node} onClick={() => editNode({ ...node, branches: [...node.branches, { when: initialPredicate(scene), next: node.default }] })}><Plus size={14} /> Condition</button>
      <label>Otherwise{targets(node.default, next => editNode({ ...node, default: next }))}</label></>}
    <div className="flow-inline-tools"><select aria-label="Add node" disabled={disabled || charts.reduce((sum, item) => sum + item.nodes.length, 0) >= capability.maximum_total_nodes} value="" onChange={event => {
      const id = flowchartId("node");
      const next: FlowchartNode = event.target.value === "actions" ? { node_id: id, kind: "actions", actions: [], next: chart.root } : { node_id: id, kind: "decision", branches: [{ when: initialPredicate(scene), next: chart.root }], default: chart.root };
      edit({ ...chart, root: id, nodes: [next, ...chart.nodes] }); onSelect({ kind: "flowchart", id: chart.flowchart_id, nodeId: id });
    }}><option value="">Add entry node...</option><option value="actions">Actions</option><option value="decision">Decision</option></select>
    {node && <button className="icon-button danger" title="Delete node" disabled={disabled || node.kind === "return"} onClick={() => {
      if (node.kind === "return") return;
      const successor = node.kind === "actions" ? node.next : node.default;
      const nodes = chart.nodes.filter(item => item.node_id !== node.node_id).map(item => item.kind === "actions" ? { ...item, next: item.next === node.node_id ? successor : item.next } : item.kind === "decision" ? { ...item, default: item.default === node.node_id ? successor : item.default, branches: item.branches.map(branch => ({ ...branch, next: branch.next === node.node_id ? successor : branch.next })) } : item);
      const layout = { ...chart.layout }; delete layout[node.node_id];
      edit({ ...chart, root: chart.root === node.node_id ? successor : chart.root, nodes, layout }); onSelect({ kind: "flowchart", id: chart.flowchart_id });
    }}><Trash2 size={14} /></button>}</div>
    <WriteOwnership controls={controls} scene={{ ...scene, machine_logic: { ...scene.machine_logic!, flowcharts: charts } }} document={document} ownerId={chart.flowchart_id} value={chart} disabled={disabled} onChange={writes => edit({ ...chart, ...writes })} />
    <div className="flow-inline-tools"><button className="button secondary" disabled={disabled} onClick={() => { setCharts(charts.filter(item => item.flowchart_id !== chart.flowchart_id)); setDirty(true); void onApply(charts.filter(item => item.flowchart_id !== chart.flowchart_id)).then(ok => { if (ok) onSelect({ kind: "scene" }); else setCharts(charts); }); }}><Trash2 size={14} /> Delete chart</button>
      <button className="button primary" disabled={disabled || !dirty} onClick={() => void onApply(charts).then(ok => { if (ok) setDirty(false); })}><Save size={14} /> Apply flowcharts</button></div>
  </section>;
}
