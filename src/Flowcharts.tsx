import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { connectFlowchart, type FlowchartWire } from "./flowchartInteraction";
import { addDisconnectedFlowNode } from "./flowchartInteraction";
import { TransitionActionIcon } from "./SceneInspection";
import { machineActionDescription } from "./machineMap";
import { describeWorldCheck } from "./logicDescriptions";
import { CollisionCondition, canEditCollision } from "./CollisionCondition";
import { destinationLabel } from "./spatialAuthoring";
import type { CanonicalCapabilities } from "./types";
import { flowGeometry } from "./flowchartGeometry";
import { flowchartActionPaths, insertFlowchartAction } from "./flowchartActionPaths";
import { useAutomaticEditor } from "./useAutomaticEditor";
import type { AutomaticEditorContext, AutomaticSaveResult } from "./automaticEditorQueue";
import { ArrowDown, ArrowUp, CornerDownLeft, GitBranch, ListOrdered, Plus, Save, Trash2 } from "lucide-react";
import type { SceneSelection } from "./SceneInspection";
import type { CallableFlowchart, FlowchartCapability, FlowchartNode, PreviewSnapshot, ProjectDocument, SceneDocument } from "./types";
import { FlowchartActions, FlowchartCondition, WriteOwnership, initialPredicate } from "./FlowchartFields";
import { flowchartId, nodeEdges, nodeLabel, nodePosition } from "./flowchartModel";
import type { CanonicalControls } from "./canonicalEditing";

export function FlowchartCanvas({ chart, scene, document, selection, preview, onSelect, disabled, onMove, onEdit, onPlace, actionTool = false, onActionPlaced, zoom = 1 }: {
  actionTool?: boolean; onActionPlaced?: () => void;
  onPlace?: (point: { x: number; y: number }) => void;
  onEdit?: (chart: CallableFlowchart) => void;
  zoom?: number;
  document?: ProjectDocument;
  chart: CallableFlowchart; scene: SceneDocument; selection: SceneSelection; preview: PreviewSnapshot | null;
  onSelect: (selection: SceneSelection) => void; disabled: boolean;
  onMove: (chart: CallableFlowchart) => void;
}) {
  const [drag, setDrag] = useState<{ id: string; startX: number; startY: number; x: number; y: number; originX: number; originY: number } | null>(null);
  const canvas = useRef<HTMLElement>(null);
  const [wire, setWire] = useState<(FlowchartWire & { x: number; y: number; start: { x: number; y: number } }) | null>(null);
  const wireRef = useRef(wire); wireRef.current = wire;
  useEffect(() => { if (disabled) setWire(null); }, [disabled]);
  const connect = (target: string) => {
    if (disabled || !onEdit || !wireRef.current) return;
    const path = flowchartActionPaths(chart).find(item => item.source === wireRef.current!.source && item.index === wireRef.current!.index);
    const tail = path?.actions.at(-1);
    const next = connectFlowchart(chart, tail ? { source: tail.node_id, index: 0 } : wireRef.current, target); setWire(null);
    if (next) onEdit(next);
  };
  const startWire = (event: ReactPointerEvent<HTMLButtonElement>, source: string | null, index: number, start: { x: number; y: number }) => {
    if (event.button !== 0 || disabled || !onEdit) return;
    event.stopPropagation(); event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId);
    const next = { source, index, start, ...start }; wireRef.current = next; setWire(next);
  };
  const moveWire = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!wireRef.current || !canvas.current) return; event.stopPropagation();
    const rect = canvas.current.getBoundingClientRect();
    setWire({ ...wireRef.current, x: (event.clientX - rect.left) / zoom, y: (event.clientY - rect.top) / zoom });
  };
  const endWire = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!wireRef.current) return; event.stopPropagation();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const hit = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-flow-input]");
    if (hit?.dataset.flowChart === chart.flowchart_id) connect(hit.dataset.flowInput!);
    else if (Math.hypot(wireRef.current.x - wireRef.current.start.x, wireRef.current.y - wireRef.current.start.y) > 8) setWire(null);
  };
  const position = (node: FlowchartNode) => drag?.id === node.node_id ? drag : nodePosition(chart, node);
  const geometry = flowGeometry(chart, scene, position);
  const { width, height, entry, paths } = geometry;
  const execution = preview?.scene.scene_id === scene.scene_id ? preview.flowchart_execution : undefined;
  const insertOnPath = (path: typeof paths[number], clientX: number, clientY: number) => {
    if (disabled || !onEdit || !canvas.current) return;
    const rect = canvas.current.getBoundingClientRect(), p = { x: (clientX-rect.left)/zoom, y: (clientY-rect.top)/zoom };
    let fraction = 0, distance = Infinity;
    for (let i=0;i<=100;i++) { const candidate = path.point(i/100), d = Math.hypot(candidate.x-p.x,candidate.y-p.y); if (d < distance) { distance=d;fraction=i/100; } }
    const previous = path.tokens.filter((_, i) => path.fractions[i] < fraction).at(-1);
    const next = previous ? insertFlowchartAction(chart, previous.node.node_id, 0, Math.min(previous.index+1, previous.node.actions.length)) : insertFlowchartAction(chart, path.source, path.index);
    onEdit(next.chart); onSelect({ kind: "flowchart", id: chart.flowchart_id, nodeId: next.id }); onActionPlaced?.();
  };
  return <section ref={canvas} className={`flowchart-canvas${onPlace ? " placing-node" : ""}${wire ? " wiring-node" : ""}`} style={{ width, height }} aria-label={chart.display_name}
    onKeyDownCapture={event => { if (event.key === "Escape") { setWire(null); event.stopPropagation(); } }}
    onClick={event => { event.stopPropagation(); if ((event.target as Element).closest("button")) return; setWire(null);
      if (onPlace && !disabled) { const rect = event.currentTarget.getBoundingClientRect(); onPlace({ x: (event.clientX - rect.left) / zoom, y: (event.clientY - rect.top) / zoom }); } }}>
    <button className="flowchart-heading" onClick={() => onSelect({ kind: "flowchart", id: chart.flowchart_id })}>Chart properties</button>
    <svg className="flowchart-wires" width={width} height={height} aria-hidden="true">
      <defs><marker id={`arrow-${chart.flowchart_id}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="currentColor" /></marker></defs>
      {paths.filter(path => path.targetNode || path.actions.length).map(path => <g key={`${path.source}:${path.index}`}>
        <path d={path.d} markerEnd={path.targetNode ? `url(#arrow-${chart.flowchart_id})` : undefined} />
        <path d={path.d} style={{ stroke: "transparent", strokeWidth: 24, pointerEvents: "stroke", cursor: actionTool ? "copy" : "default" }}
          onClick={event => { event.stopPropagation(); if (actionTool) insertOnPath(path, event.clientX, event.clientY); }}
          onDragOver={event => { if (!disabled && event.dataTransfer.types.includes("application/x-peep-flow-node")) event.preventDefault(); }}
          onDrop={event => { if (event.dataTransfer.getData("application/x-peep-flow-node") !== "actions") return; event.preventDefault(); event.stopPropagation(); insertOnPath(path,event.clientX,event.clientY); }} />
      </g>)}
      {wire && <path className="flowchart-live-wire" d={`M ${wire.start.x} ${wire.start.y} L ${wire.x} ${wire.y}`} />}
    </svg>
    {paths.flatMap(path => path.tokens.map((token, index) => { const p = path.point(path.fractions[index]); return <button
      key={`${path.source}:${path.index}:${token.node.node_id}:${index}`} className={`state-transition-token nodrag${selection.kind === "flowchart" && selection.nodeId === token.node.node_id ? " selected" : ""}`}
      data-event-send={["send_event", "emit_output", "interact_ahead"].includes(token.action.kind) ? JSON.stringify(["flowchart", chart.flowchart_id, token.node.node_id, token.index]) : undefined}
      style={{ position: "absolute", left: p.x-16, top: p.y-16, zIndex: 5 }} title={machineActionDescription(scene, token.action)} aria-label={`Transition action ${index+1}: ${machineActionDescription(scene, token.action)}`}
      onClick={event => { event.stopPropagation(); onSelect({ kind: "flowchart", id: chart.flowchart_id, nodeId: token.node.node_id, actionIndex: token.index }); }}>
      <span className="state-transition-token-symbol"><TransitionActionIcon action={token.action} /></span><span className="state-transition-token-count">{index+1}</span>
      <span className="state-transition-token-tooltip">{index+1}. {machineActionDescription(scene, token.action)}</span>
      <span className="flow-action-description">
        {machineActionDescription(scene, token.action)}
      </span>
    </button>; }))}
    {chart.nodes.filter(node => node.kind === "actions" && (!node.actions.length || node.actions.some(action => action.kind !== "request_render")) && !paths.some(path => path.actions.includes(node))).map(node => <button key={`orphan:${node.node_id}`} className="state-transition-token nodrag"
      style={{ position: "absolute", ...{ left: position(node).x+84, top: position(node).y }, zIndex: 5 }} title="Unconnected action sequence — preserved"
      onClick={() => onSelect({ kind: "flowchart", id: chart.flowchart_id, nodeId: node.node_id })}>?</button>)}
    {chart.nodes.filter(node => node.kind !== "actions").map(node => {
      const point = position(node);
      const card = geometry.cards.get(node.node_id)!;
      const summary = node.kind === "decision" ? `${node.branches.length} conditions` : "Return to caller";
      const visited = execution?.trace.some(step => step.flowchart_id === chart.flowchart_id && step.node_id === node.node_id);
      return <button key={node.node_id} type="button" className={`flowchart-node ${node.kind} ${selection.kind === "flowchart" && selection.id === chart.flowchart_id && selection.nodeId === node.node_id ? "selected" : ""} ${visited ? execution?.rejection ? "rejected" : "evaluated" : ""}`}
        style={{ left: point.x, top: point.y, width: card.width, height: card.height }} title={`${nodeLabel(chart, node)} · drag body to move; use sockets to connect`}
        onClick={() => onSelect({ kind: "flowchart", id: chart.flowchart_id, nodeId: node.node_id })}
        onPointerDown={event => {
          if (disabled || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDrag({ id: node.node_id, startX: event.clientX, startY: event.clientY, originX: point.x, originY: point.y, ...point });
        }} onPointerMove={event => { if (drag?.id === node.node_id) setDrag({ ...drag, x: Math.max(0, drag.originX + (event.clientX - drag.startX) / zoom), y: Math.max(48, drag.originY + (event.clientY - drag.startY) / zoom) }); }}
        onPointerCancel={() => setDrag(null)} onPointerUp={event => {
          if (!drag || drag.id !== node.node_id) return;
          event.currentTarget.releasePointerCapture(event.pointerId);
          if (drag.x !== drag.originX || drag.y !== drag.originY) onMove({ ...chart, layout: { ...chart.layout, [node.node_id]: { x: Math.round(drag.x), y: Math.round(drag.y) } } });
          setDrag(null);
        }}>
        {node.kind === "decision" ? <>
          <svg className="flow-decision-arrows" width={card.width} height={card.height} aria-hidden="true">
            <defs>{["pass", "fail", "entry"].map(kind => <marker key={kind} id={`${chart.flowchart_id}-${node.node_id}-${kind}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={kind === "pass" ? "#299e49" : kind === "fail" ? "#ef3434" : "#242728"} /></marker>)}</defs>
            <path d={`M 20 28 L 52 ${card.rows[0]?.y ?? 48}`} stroke="#242728" markerEnd={`url(#${chart.flowchart_id}-${node.node_id}-entry)`} />
            {card.rows.map((row, i) => <g key={i}>
              <path d={`M ${card.width-62} ${row.y+row.height/2} H ${card.width-14}`} stroke="#299e49" markerEnd={`url(#${chart.flowchart_id}-${node.node_id}-pass)`} />
              <path d={`M ${card.width/2} ${row.y+row.height+6} V ${card.rows[i+1] ? card.rows[i+1].y-8 : card.height-12}`} stroke="#ef3434" markerEnd={`url(#${chart.flowchart_id}-${node.node_id}-fail)`} />
            </g>)}
          </svg>
          {card.rows.map((row, i) => <span key={i} className="flow-condition-row" style={{ left: 52, top: row.y, width: card.width-114, height: row.height }}>{row.text}</span>)}
          <span className="flow-otherwise-caption">Otherwise</span>
        </> : <><CornerDownLeft size={21} /><span><strong>{nodeLabel(chart, node)}</strong><small>{summary}</small></span></>}
      </button>;
    })}
    {onEdit && <button className="flowchart-entry-socket nodrag" style={{ left: entry.x, top: entry.y }} disabled={disabled} aria-label="Flowchart entry output"
      onPointerDown={event => startWire(event, null, 0, entry)} onPointerMove={moveWire} onPointerUp={endWire} onPointerCancel={() => setWire(null)}>Entry ●</button>}
    {onEdit && chart.nodes.filter(node => node.kind !== "actions").map(node => { const point = geometry.input(node); return <button key={`input:${node.node_id}`}
      className={`flowchart-socket input nodrag${node.kind === "decision" ? " decision-entry" : ""}`} style={{ left: point.x, top: point.y }} data-flow-input={node.node_id} data-flow-chart={chart.flowchart_id}
      aria-label={`Connect to ${nodeLabel(chart, node)}`} title="Input: drag an output here, or click output then input" disabled={disabled}
      onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); connect(node.node_id); }} />; })}
    {onEdit && chart.nodes.filter(node => node.kind !== "actions").flatMap(node => nodeEdges(node).map((edge, index) => {
      const start = geometry.output(node, index);
      return <button key={`port:${node.node_id}:${index}`} className="flowchart-socket output nodrag" style={{ left: start.x, top: start.y }}
        disabled={disabled} aria-label={`${nodeLabel(chart, node)}: ${edge.label} output`} title="Drag to a green input socket, or click output then input"
        onPointerDown={event => startWire(event, node.node_id, index, start)} onPointerMove={moveWire} onPointerUp={endWire} onPointerCancel={() => setWire(null)} />;
    }))}
  </section>;
}

export function FlowchartInspector({ scene, document, capability, selection, disabled, saveContext, onSelect, onApply, controls, onDirty, collisionCapability }: {
  collisionCapability?: CanonicalCapabilities["collision_queries"];
  onDirty?: (dirty: boolean) => void;
  controls?: CanonicalControls;
  scene: SceneDocument; document: ProjectDocument; capability: FlowchartCapability; selection: SceneSelection;
  disabled: boolean; onSelect: (selection: SceneSelection) => void;
  saveContext: AutomaticEditorContext;
  onApply: (charts: CallableFlowchart[]) => Promise<AutomaticSaveResult>;
}) {
  const source = scene.machine_logic?.flowcharts;
  const { value: charts, edit: setCharts, error, retry } = useAutomaticEditor(source ?? [], onApply, saveContext, onDirty);
  if (selection.kind !== "flowchart") return null;
  const chart = charts.find(item => item.flowchart_id === selection.id);
  if (!chart) return null;
  const node = chart.nodes.find(item => item.node_id === selection.nodeId);
  const edit = (next: CallableFlowchart) => { setCharts(charts.map(item => item.flowchart_id === chart.flowchart_id ? next : item)); };
  const editNode = (next: FlowchartNode) => edit({ ...chart, nodes: chart.nodes.map(item => item.node_id === next.node_id ? next : item) });
  const targets = (value: string, change: (value: string) => void) => <select aria-label="Next node" disabled={disabled} value={value} onChange={event => change(event.target.value)}><option value="">Unconnected</option>{chart.nodes.filter(item => item.node_id !== node?.node_id).map(item => <option key={item.node_id} value={item.node_id}>{nodeLabel(chart, item)}</option>)}</select>;
  return <section className="inspector-section flowchart-inspector">
    <h3><GitBranch size={16} /> {node?.kind === "decision" ? "If" : node?.kind === "actions" ? "Transition actions" : "Flowchart"}</h3>
    {!node && <>
    <label className="text-field">Name<input aria-label="Flowchart name" disabled={disabled} maxLength={128} value={chart.display_name} onChange={event => edit({ ...chart, display_name: event.target.value })} /></label>
    <label className="select-field">Entry<select disabled={disabled} value={chart.root} onChange={event => edit({ ...chart, root: event.target.value })}><option value="">Unconnected</option>{chart.nodes.map(item => <option key={item.node_id} value={item.node_id}>{nodeLabel(chart, item)}</option>)}</select></label>
    <label className="select-field">Node<select value="" onChange={event => onSelect({ kind: "flowchart", id: chart.flowchart_id, nodeId: event.target.value || undefined })}><option value="">Chart properties</option>{chart.nodes.map(item => <option key={item.node_id} value={item.node_id}>{nodeLabel(chart, item)}</option>)}</select></label>
    </>}
    {node?.kind === "actions" && <FlowchartActions draftMode controls={controls} ownerId={chart.flowchart_id} actions={node.actions} scene={{ ...scene, machine_logic: { ...scene.machine_logic!, flowcharts: charts } }} document={document} kinds={capability.action_kinds} disabled={disabled} limit={capability.maximum_actions_per_node} onChange={actions => editNode({ ...node, actions })} />}
    {node?.kind === "decision" && <>{node.branches.map((branch, index) => <fieldset key={index}><legend>{node.branches.length === 1 ? "Condition" : `When ${index + 1}`}</legend>
      <FlowchartCondition controls={controls} value={branch.when} scene={scene} document={document} disabled={disabled} maxDepth={capability.maximum_predicate_depth} onChange={when => editNode({ ...node, branches: node.branches.map((item, i) => i === index ? { ...item, when } : item) })} />
      {!!branch.world_guards?.length && <div><strong>Also requires all of:</strong>{branch.world_guards.map((guard, i) => guard.kind === "collision.compare" && canEditCollision(collisionCapability)
        ? <CollisionCondition key={i} scene={scene} value={guard} disabled={disabled}
          onChange={next => editNode({ ...node, branches: node.branches.map((b, n) => n === index ? { ...b, world_guards: b.world_guards?.map((g, j) => j === i ? next : g) } : b) })}
          onRemove={() => editNode({ ...node, branches: node.branches.map((b, n) => n === index ? { ...b, world_guards: b.world_guards?.filter((_, j) => j !== i) } : b) })} />
        : ["destination.clear", "destination.blocked"].includes(String(guard.kind)) && controls?.spatial?.destinations ? <fieldset key={i}><legend>Checked cell</legend>
          <select aria-label="Checked destination" disabled={disabled} value={String(guard.destination_ref ?? "")} onChange={e => editNode({ ...node, branches: node.branches.map((b, n) => n === index ? { ...b, world_guards: b.world_guards?.map((g, j) => j === i ? { ...g, destination_ref: e.target.value } : g) } : b) })}><option value="">Choose destination…</option>{scene.machine_logic?.destinations?.map(d => <option key={d.destination_id} value={d.destination_id}>{destinationLabel(scene, d.destination_id)}</option>)}</select>
          <select aria-label="Required cell result" disabled={disabled} value={String(guard.kind)} onChange={e => editNode({ ...node, branches: node.branches.map((b, n) => n === index ? { ...b, world_guards: b.world_guards?.map((g, j) => j === i ? { ...g, kind: e.target.value } : g) } : b) })}><option value="destination.clear">Clear</option><option value="destination.blocked">Blocked</option></select>
          <button disabled={disabled} onClick={() => editNode({ ...node, branches: node.branches.map((b, n) => n === index ? { ...b, world_guards: b.world_guards?.filter((_, j) => j !== i) } : b) })}>Remove check</button>
        </fieldset> : <p key={i}>{describeWorldCheck(guard, scene) ?? JSON.stringify(guard)} <small>(read-only)</small></p>)}</div>}
      {controls?.spatial?.destinations && <button disabled={disabled} onClick={() => editNode({ ...node, branches: node.branches.map((b, n) => n === index ? { ...b, world_guards: [...(b.world_guards ?? []), { kind: "destination.clear", destination_ref: "" }] } : b) })}>Add destination check</button>}
      {canEditCollision(collisionCapability) && <button disabled={disabled} onClick={() => editNode({ ...node, branches: node.branches.map((b, n) => n === index ? { ...b, world_guards: [...(b.world_guards ?? []), { kind: "collision.compare", query_ref: "", operator: "eq", value: false }] } : b) })}>Add collision condition</button>}
      <details><summary>{node.branches.length === 1 ? "True connection" : "Connection / branch order"}</summary>{targets(branch.next, next => editNode({ ...node, branches: node.branches.map((item, i) => i === index ? { ...item, next } : item) }))}
      {node.branches.length > 1 && <div className="flow-inline-tools">{[-1, 1].map(offset => <button key={offset} className="icon-button" title={offset < 0 ? "Move branch up" : "Move branch down"} disabled={disabled || index + offset < 0 || index + offset >= node.branches.length} onClick={() => { const branches = [...node.branches]; [branches[index], branches[index + offset]] = [branches[index + offset]!, branches[index]!]; editNode({ ...node, branches }); }}>{offset < 0 ? <ArrowUp size={14} /> : <ArrowDown size={14} />}</button>)}<button className="icon-button danger" title="Delete branch" disabled={disabled} onClick={() => editNode({ ...node, branches: node.branches.filter((_, i) => i !== index) })}><Trash2 size={14} /></button></div>}</details>
    </fieldset>)}<button className="button secondary" disabled={disabled || node.branches.length >= capability.maximum_branches_per_node} onClick={() => editNode({ ...node, branches: [...node.branches, { when: initialPredicate(scene), next: "" }] })}><Plus size={14} /> Condition</button>
      <details><summary>{node.branches.length === 1 ? "False connection" : "Otherwise connection"}</summary>{targets(node.default, next => editNode({ ...node, default: next }))}</details></>}
    <div className="flow-inline-tools">
    {node && <button className="icon-button danger" title="Delete node" disabled={disabled || node.kind === "return"} onClick={() => {
      if (node.kind === "return") return;
      const successor = "";
      const nodes = chart.nodes.filter(item => item.node_id !== node.node_id).map(item => item.kind === "actions" ? { ...item, next: item.next === node.node_id ? successor : item.next } : item.kind === "decision" ? { ...item, default: item.default === node.node_id ? successor : item.default, branches: item.branches.map(branch => ({ ...branch, next: branch.next === node.node_id ? successor : branch.next })) } : item);
      const layout = { ...chart.layout }; delete layout[node.node_id];
      edit({ ...chart, root: chart.root === node.node_id ? successor : chart.root, nodes, layout }); onSelect({ kind: "flowchart", id: chart.flowchart_id });
    }}><Trash2 size={14} /></button>}</div>
    {!node && <WriteOwnership controls={controls} scene={{ ...scene, machine_logic: { ...scene.machine_logic!, flowcharts: charts } }} document={document} ownerId={chart.flowchart_id} value={chart} disabled={disabled} onChange={writes => edit({ ...chart, ...writes })} />}
    <div className="flow-inline-tools">{node ? <button className="button secondary" onClick={() => onSelect({ kind: "flowchart", id: chart.flowchart_id })}>Chart properties</button> : <button className="button secondary" disabled={disabled} onClick={() => setCharts(charts.filter(item => item.flowchart_id !== chart.flowchart_id))}><Trash2 size={14} /> Delete chart</button>}</div>
    {error && <p role="alert">Edit not stored: {error} Your current fields are retained here. <button onClick={retry}>Retry saving edit</button></p>}
  </section>;
}
