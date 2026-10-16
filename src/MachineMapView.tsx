import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Network, ExternalLink } from "lucide-react";
import { ReactFlow, Background, Controls, Handle, Position, applyNodeChanges, useUpdateNodeInternals,
  type Node, type NodeProps, type Edge, type ReactFlowInstance } from "@xyflow/react";
import { FlowchartCanvas } from "./Flowcharts";
import { newFlowchart } from "./flowchartModel";
import { activeMachineStates, arrangeMachineMap, CARD_WIDTH, machineEventName, machineCardPresentation,
  machineMapPositions, machineMapGroupBounds, machineHandlerPresentation, machineRouteReferences, machineTransitionPaths, machinePathReturnStates, machineActionDescription, formatTimerDuration, stateMachineRoutes, stateCardRoutes,
  type CardPresentation, type MachineMapPositions } from "./machineMap";
import type { MapViewport } from "./machineMapPreferences";
import { applyMachineMapZoom, machineMapZoomStyle } from "./machineMapZoom";
import { StateCardNode as SharedStateCard, TimerCard, StateTransitionEdge, type StateTransitionEdgeData, type StateCardNodeData, type SceneSelection } from "./SceneInspection";
import { PHYSICAL_TRIGGER_EXITS, STATE_GRAPH_ENTRY_HANDLES, stateEntryPortId, stateGuardDescription } from "./stateGraph";
import type { CallableFlowchart, EditorNodePosition, PreviewSnapshot, ProjectDocument, SceneDocument, SceneMachineRoute } from "./types";

type StateData = Record<string, unknown> & {
  scene: SceneDocument; stateId: string; active: boolean; initial: boolean; compact: boolean;
  presentation: CardPresentation; selection: SceneSelection; inputs: string[];
  onSelect: (selection: SceneSelection) => void; onAdd: (stateId: string, source?: string) => void;
};
type StateNode = Node<StateData, "stateCard">;
type GroupNode = Node<Record<string, unknown> & { name: string; count: number; width: number; height: number; laneX?: number }, "machineGroup">;
type HandlerData = Record<string, unknown> & { scene: SceneDocument; route: SceneMachineRoute; compact: boolean;
  selection: SceneSelection; onSelect: (selection: SceneSelection) => void };
type HandlerNode = Node<HandlerData, "sharedHandler">;
type EndNode = Node<Record<string, unknown> & { routeId: string; targetScene: string; compact: boolean; onSelect: (selection: SceneSelection) => void }, "sceneDestination">;
type ReturnNode = Node<Record<string, unknown>, "returnJunction">;
type MapNode = StateNode | GroupNode | HandlerNode | EndNode | ReturnNode;

export function machineStateCardData(data: StateData): StateCardNodeData {
  const state = data.scene.states?.find(item => item.state_id === data.stateId);
  const routes = stateCardRoutes(data.scene, data.stateId);
  const variables = new Set(routes.flatMap(route => [
    ...route.guards.map(guard => guard.variable_ref),
    ...(route.actions ?? route.outcomes?.flatMap(outcome => outcome.actions) ?? [])
      .filter(action => action.kind === "set_variable").map(action => action.variable_ref),
  ]).filter(Boolean));
  const outputs: StateCardNodeData["graphNode"]["outputs"] = routes.map(route => {
    const input = data.scene.input_actions?.find(action => action.action_id === route.event_ref);
    return { id: route.route_id, routeId: route.route_id, label: machineEventName(data.scene, route.event_ref),
      logicalSource: input?.logical_source ?? route.event_ref, eventKind: input?.event_kind ?? "press",
      triggerKind: input ? "physical" : "platform",
      exitSide: data.presentation === "inputs" && input ? PHYSICAL_TRIGGER_EXITS[input.logical_source]?.side ?? "right" : "right",
      guardCount: route.guards.length, actionCount: route.actions?.length ?? 0, effectLabels: [],
      targetState: route.target_state, targetScene: route.target_scene };
  });
  return {
    graphNode: { id: `state:${data.stateId}`, label: state?.display_name ?? data.stateId, isEntry: data.initial,
      variableTouchCount: variables.size, placementOverrideCount: state?.object_overrides?.length ?? 0,
      platformOutputCount: outputs.filter(output => output.triggerKind === "platform").length, outputs, x: 0, y: 0 },
    activeEntryHandles: data.active ? ["entry-top-left", "entry-top-right", "entry-bottom-left", "entry-bottom-right"] : [],
    runtimeActive: data.active, canEdit: false, connectable: false,
    showInputs: data.presentation === "inputs", compact: data.compact, inputSources: data.inputs,
    joystickPolicy: data.scene.joystick_policy ?? "four_way", physicalEventKinds: [],
    selectedRouteId: data.selection.kind === "machineRoute" ? data.selection.id : null,
    hasPeepOSTriggers: true, peepOSTriggerOpen: false,
    onSelectState: () => data.onSelect({ kind: "state", id: data.stateId }),
    onSelectRoute: routeId => data.onSelect({ kind: "machineRoute", id: routeId }),
    onOpenPeepOSTriggers: () => data.onAdd(data.stateId),
    onCreatePhysicalTrigger: source => data.onAdd(data.stateId, source),
  };
}

export function MachineStateCard({ data }: { data: StateData }) {
  return <SharedStateCard data={machineStateCardData(data)}
    selected={data.selection.kind === "state" && data.selection.id === data.stateId} />;
}

function StateCardNode({ data }: NodeProps<StateNode>) {
  return <MachineStateCard data={data} />;
}

export function MachineSharedHandler({ data }: { data: HandlerData }) {
  const { scene, route, selection, onSelect } = data;
  const info = machineHandlerPresentation(scene, route);
  const binding = scene.event_bindings?.find(item => item.binding_id === route.event_ref);
  const elapsed = ["time.scene_elapsed", "time.state_entry_elapsed"].includes(info.eventType);
  const select = () => onSelect({ kind: "machineRoute", id: route.route_id });
  const selected = selection.kind === "machineRoute" && selection.id === route.route_id;
  const summary = route.outcomes ? `${route.guards.length} checks / ${route.outcomes.length} weighted outcomes` : undefined;
  return <div className={`machine-map-handler ${elapsed ? "elapsed" : info.kind === "Schedule" ? "schedule" : "event"} ${data.compact ? "compact" : ""}`}>
    {elapsed ? <div className={`machine-map-time-card ${selected ? "selected" : ""}`}>
      {STATE_GRAPH_ENTRY_HANDLES.map(handle => <span key={handle} className={`state-entry-zone ${handle}`} aria-hidden="true" />)}
      <small className="machine-map-time-mode">COUNTDOWN · {binding?.configuration.mode === "periodic" ? "PERIODIC" : "ONE-SHOT"}</small>
      <button className="machine-map-time-name nodrag" onClick={select}>{info.label}</button>
      <button className="machine-map-time-display nodrag" onClick={select} title="Configured duration, not live time remaining">
        <span>{formatTimerDuration(binding?.configuration.delay_ms)}</span>
        {binding?.configuration.delay_max_ms !== undefined && <span className="machine-map-time-maximum">to {formatTimerDuration(binding.configuration.delay_max_ms)}</span>}
      </button>
      <small className="machine-map-time-detail">Configured {binding?.configuration.delay_max_ms !== undefined ? "random range" : "duration"} · {info.eventType === "time.state_entry_elapsed" ? "on State entry" : binding?.configuration.start_policy === "action" ? "started by action" : "on Scene entry"}</small>
      <button className="machine-map-time-edit nodrag" onClick={select}>Edit expiry checks / actions</button>
      <Handle className="machine-map-time-output" id="timer-out" type="source" position={Position.Right} isConnectable={false} />
    </div> : info.kind === "Schedule" ? <TimerCard selected={selected} data={{
      timer: { id: route.route_id, bindingId: route.event_ref, eventType: info.eventType,
        label: info.label, detail: info.detail, guardCount: route.guards.length, actionCount: route.actions?.length ?? 0, x: 0, y: 0 },
      showOutput: true, summary, onSelect: select,
    }} /> : <div className={`machine-map-event-card ${selected ? "selected" : ""}`}>
      <Network size={22} aria-hidden="true" />
      <button className="nodrag" onClick={select}><small>{info.kind} · on receipt</small><strong>{info.label}</strong></button>
      <Handle id="timer-out" type="source" position={Position.Right} isConnectable={false} />
    </div>}
    <small className="machine-map-handler-scope" title={`Handled in: ${info.stateNames}. Route: ${route.route_id}`}>{info.scope}</small>
  </div>;
}

export function MachineSceneDestination({ data }: { data: EndNode["data"] }) {
  return <div className={`machine-map-response-end ${data.compact ? "compact" : ""}`}>
    <Handle id="response-in" type="target" position={Position.Left} isConnectable={false} />
    <button className="nodrag" onClick={() => data.onSelect({ kind: "machineRoute", id: data.routeId })}
      title={`Exit to Scene ${data.targetScene}`}>
      <ExternalLink size={28} />
      <small>Scene: {data.targetScene}</small>
    </button>
  </div>;
}

function SceneDestinationNode({ data }: NodeProps<EndNode>) { return <MachineSceneDestination data={data} />; }

// Invisible bend in a shared action path, not a new authored node or an endpoint.
export function MachineReturnJunction() {
  return <div className="machine-map-return-junction" aria-hidden="true">
    <Handle id="return-in" type="target" position={Position.Left} isConnectable={false} />
    <Handle id="return-out" type="source" position={Position.Left} isConnectable={false} />
  </div>;
}

function SharedHandlerNode({ id, data }: NodeProps<HandlerNode>) {
  const updateNodeInternals = useUpdateNodeInternals();
  useEffect(() => updateNodeInternals(id), [id, data.route, data.compact, updateNodeInternals]);
  return <MachineSharedHandler data={data} />;
}

function MachineGroupNode({ data }: NodeProps<GroupNode>) {
  return <div className="machine-map-group" style={{ width: data.width, height: data.height }}>
    <header className="machine-map-group-handle"><strong>{data.name}</strong><small>{data.count} States · drag to move machine</small></header>
    {data.laneX !== undefined && <strong className="machine-map-lane-title" style={{ left: data.laneX }}>Timers · schedules · events</strong>}
  </div>;
}
const nodeTypes = { stateCard: StateCardNode, machineGroup: MachineGroupNode, sharedHandler: SharedHandlerNode, sceneDestination: SceneDestinationNode, returnJunction: MachineReturnJunction };
export const MACHINE_MAP_EDGE_TYPES = { stateTransition: StateTransitionEdge };

export function machineMapEdges(scene: SceneDocument, selection: SceneSelection, onSelect: (selection: SceneSelection) => void,
  compact: boolean, focus: string | null = null, cards: Record<string, CardPresentation> = {}): Edge[] {
  return machineTransitionPaths(scene).filter(path => focus === null || path.route.machine_ref === focus).flatMap(path => {
    const selected = selection.kind === "machineRoute" && selection.id === path.route.route_id;
    const returnStates = machinePathReturnStates(path);
    const sharedReturn = returnStates.length > 1;
    const visualState = path.targetState ?? (sharedReturn ? undefined : returnStates[0]);
    const self = path.source.state === visualState && visualState !== undefined;
    const input = scene.input_actions?.find(input => input.action_id === path.route.event_ref);
    const sourceSide = path.source.state && machineCardPresentation(scene, path.source.state, cards[path.source.state]) === "inputs" && input
      ? PHYSICAL_TRIGGER_EXITS[input.logical_source]?.side ?? "right" : "right";
    const side = self ? sourceSide : returnStates.length ? "right" : "left";
    const targetHandle = side === "left" ? "entry-top-left" : side === "bottom" ? "entry-bottom-right" : "entry-top-right";
    const data: StateTransitionEdgeData & { routeId: string; continuation: boolean } = {
      routeId: path.route.route_id, route_id: path.route.route_id, source_state: path.source.state,
      guards: path.route.guards, actions: path.actions, compact, numberedActions: true,
      continuation: returnStates.length > 0, hideArrow: sharedReturn,
      loopClearance: self ? Math.max(100, (path.actions.length + (path.route.guards.length ? 1 : 0)) * 40) : undefined,
      actionDescriptions: path.actions.map(action => machineActionDescription(scene, action)),
      guardDescriptions: path.route.guards.map(guard => `${guard.variable_scope ?? "scene"}: ${stateGuardDescription(guard)}`),
      pathLabel: [path.weight === undefined ? "" : `${path.weight}%`, !sharedReturn && returnStates.length ? "Continue" : ""].filter(Boolean).join(" · ") || undefined,
      targetHandle: visualState ? targetHandle : undefined, targetSide: sharedReturn ? "left" : side,
      canEdit: false, onSelect: () => onSelect({ kind: "machineRoute", id: path.route.route_id }),
    };
    const edge: Edge = { id: path.id, source: path.source.node, sourceHandle: path.source.handle,
      target: visualState ? `state:${visualState}` : sharedReturn ? `return:${path.id}` : `end:${path.id}`,
      targetHandle: visualState ? stateEntryPortId(targetHandle, side) : sharedReturn ? "return-in" : "response-in",
      type: "stateTransition", className: `state-transition-edge${selected ? " selected" : ""}`, selected,
      data, style: { strokeWidth: selected ? 4.8 : 4 } };
    if (!sharedReturn) return [edge];
    return [edge, ...returnStates.map(state => ({
      ...edge, id: `${path.id}:continue:${state}`, source: `return:${path.id}`, sourceHandle: "return-out",
      target: `state:${state}`, targetHandle: stateEntryPortId("entry-top-right", "right"),
      data: { ...data, guards: [], actions: [], guardDescriptions: [], actionDescriptions: [], hideArrow: false,
        targetHandle: "entry-top-right", targetSide: "right",
        pathLabel: `Continue if ${scene.states?.find(item => item.state_id === state)?.display_name ?? state} is active` },
    }))];
  });
}
const EMPTY_CARDS: Record<string, CardPresentation> = {};
const EMPTY_INPUTS: string[] = [];

export type MachineMapProps = {
  scene: SceneDocument; document?: ProjectDocument; preview: PreviewSnapshot | null;
  selection: SceneSelection; onSelect: (selection: SceneSelection) => void; children?: ReactNode;
  canEditCharts?: boolean; chartLimit?: number; onApplyCharts?: (charts: CallableFlowchart[]) => Promise<boolean>;
  cards?: Record<string, CardPresentation>; inputs?: string[]; viewport?: MapViewport;
  onViewport?: (viewport: MapViewport) => void;
  focusRequest?: { scene: string; machine: string | null; serial: number } | null;
  onAddTrigger?: (stateId: string, source?: string) => void;
  canMoveStates?: boolean; canMoveMachines?: boolean;
  canArrange?: boolean;
  onArrange?: (positions: MachineMapPositions) => Promise<boolean>;
  onMove?: (positions: MachineMapPositions, kind: "state" | "machine", id: string, position: EditorNodePosition) => Promise<boolean>;
};

export function MachineMap(props: MachineMapProps) {
  const { scene, document, preview, selection, onSelect, children, canEditCharts = false, chartLimit = 0, onApplyCharts,
    cards = EMPTY_CARDS, inputs = EMPTY_INPUTS, viewport, onViewport, focusRequest, onAddTrigger, canMoveStates = false, canMoveMachines = false, onMove, canArrange = false, onArrange } = props;
  const logic = scene.machine_logic!;
  const [flow, setFlow] = useState<ReactFlowInstance<MapNode, Edge> | null>(null);
  const viewportElement = useRef<HTMLDivElement>(null);
  const zoom = useRef(viewport?.zoom ?? 0.7);
  const paintZoom = useCallback((value: number) => {
    if (zoom.current === value) return;
    zoom.current = value;
    if (viewportElement.current) applyMachineMapZoom(viewportElement.current.style, value);
  }, []);
  const [focus, setFocus] = useState<string | null>(null);
  const focusRef = useRef<string | null>(null);
  const previousViewport = useRef<MapViewport | null>(null);
  const lastFocus = useRef<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [layoutError, setLayoutError] = useState("");
  const defaults = useRef<MachineMapPositions | null>(null);
  const positions = useMemo(() => {
    const positions = machineMapPositions(scene, document?.project?.editor, cards);
    defaults.current ??= structuredClone(positions);
    for (const [id, point] of Object.entries(positions.machines)) {
      defaults.current.machines[id] ??= point;
      if (!scene.machine_logic?.layout?.[id]) positions.machines[id] = defaults.current.machines[id]!;
    }
    // Keep unsaved defaults stable while choosing card presentation or receiving preview snapshots.
    for (const [id, point] of Object.entries(positions.states)) {
      defaults.current.states[id] ??= point;
      if (!document?.project?.editor?.state_graph?.scenes?.[scene.scene_id]?.nodes?.[id]) positions.states[id] = defaults.current.states[id]!;
    }
    return positions;
  }, [scene, document?.project?.editor, cards]);
  const active = useMemo(() => activeMachineStates(scene, preview), [scene, preview]);
  const onAdd = useCallback((stateId: string, source?: string) => onAddTrigger?.(stateId, source), [onAddTrigger]);
  const chart = selection.kind === "flowchart" ? logic.flowcharts?.find(item => item.flowchart_id === selection.id) : undefined;
  const groupBounds = useMemo(() => new Map(logic.machines.map(machine => [machine.machine_id,
    machineMapGroupBounds(scene, machine.machine_id, positions, cards)])), [scene, positions, cards]);
  const builtNodes = useMemo(() => {
    const builtNodes: MapNode[] = [];
    for (const machine of logic.machines) {
      const origin = positions.machines[machine.machine_id]!;
      const hidden = focus !== null && focus !== machine.machine_id;
      const { width, height, handlers, ends, returns, laneX } = groupBounds.get(machine.machine_id)!;
      builtNodes.push({ id: `machine:${machine.machine_id}`, type: "machineGroup", position: origin,
        data: { name: machine.display_name, count: machine.states.length, height, width, laneX: handlers.length ? laneX : undefined }, hidden,
        draggable: canMoveMachines && !saving, dragHandle: ".machine-map-group-handle", selectable: false,
        style: { width: 340, height: 48 }, zIndex: -1 });
      for (const id of machine.states) {
        const point = positions.states[id]!;
        builtNodes.push({ id: `state:${id}`, type: "stateCard", parentId: `machine:${machine.machine_id}`,
          position: { x: point.x - origin.x, y: point.y - origin.y }, hidden, selectable: false,
          draggable: canMoveStates && !saving, style: { width: CARD_WIDTH },
          data: { scene, stateId: id, active: active[machine.machine_id] === id, initial: machine.entry_state === id,
            compact: false, presentation: machineCardPresentation(scene, id, cards[id]), selection, inputs, onSelect, onAdd } });
      }
      for (const handler of handlers) {
        builtNodes.push({ id: `handler:${handler.route.route_id}`, type: "sharedHandler", parentId: `machine:${machine.machine_id}`,
          position: handler.position, hidden, selectable: false, draggable: false, style: { width: 300 },
          data: { scene, route: handler.route, compact: false, selection, onSelect } });
      }
      for (const end of ends) {
        builtNodes.push({ id: `end:${end.path.id}`, type: "sceneDestination", parentId: `machine:${machine.machine_id}`,
          position: end.position, hidden, selectable: false, draggable: false, style: { width: 110 },
          data: { routeId: end.path.route.route_id, targetScene: end.path.targetScene!, compact: false, onSelect } });
      }
      for (const point of returns) {
        builtNodes.push({ id: `return:${point.path.id}`, type: "returnJunction", parentId: `machine:${machine.machine_id}`,
          position: point.position, hidden, selectable: false, draggable: false, focusable: false, style: { width: 2, height: 2, pointerEvents: "none" }, data: {} });
      }
    }
    return builtNodes;
  }, [scene, positions, groupBounds, focus, canMoveMachines, canMoveStates, saving, active, cards, selection, inputs, onSelect, onAdd]);
  const [nodes, setNodes] = useState<MapNode[]>(builtNodes);
  const dragging = useRef(false);
  const builtRef = useRef(builtNodes); builtRef.current = builtNodes;
  // Sync data without changing the viewport. Only user gestures or explicit hierarchy focus move the camera.
  useEffect(() => { if (!dragging.current && !saving) setNodes(builtNodes); }, [builtNodes, saving]);
  const edges = useMemo(() => machineMapEdges(scene, selection, onSelect, false, focus, cards),
    [scene, selection, onSelect, focus, cards]);
  const returnToMap = () => {
    focusRef.current = null;
    setFocus(null);
    if (flow && previousViewport.current) { void flow.setViewport(previousViewport.current); onViewport?.(previousViewport.current); }
    previousViewport.current = null;
  };
  useEffect(() => {
    if (!flow || !focusRequest || focusRequest.scene !== scene.scene_id || lastFocus.current === focusRequest.serial) return;
    lastFocus.current = focusRequest.serial;
    if (!focusRequest.machine) { returnToMap(); return; }
    const machine = logic.machines.find(item => item.machine_id === focusRequest.machine);
    if (!machine) return;
    previousViewport.current ??= flow.getViewport();
    focusRef.current = machine.machine_id;
    setFocus(machine.machine_id);
    // Explicit hierarchy action only; backend preview and selection are deliberately absent dependencies.
    const origin = positions.machines[machine.machine_id]!;
    const points = machine.states.map(id => positions.states[id]!);
    const x = Math.min(origin.x, ...points.map(point => point.x));
    const y = Math.min(origin.y, ...points.map(point => point.y));
    const bounds = machineMapGroupBounds(scene, machine.machine_id, positions, cards);
    void flow.fitBounds({ x, y, width: origin.x + bounds.width - x, height: origin.y + bounds.height - y }, { padding: 0.15 });
  }, [focusRequest, flow]);
  const selectedRoute = selection.kind === "machineRoute" ? logic.routes.find(route => route.route_id === selection.id) : undefined;
  const selectedRoutes = selectedRoute ? [selectedRoute] : selection.kind === "state" ? stateMachineRoutes(scene, selection.id) : [];
  const refs = selectedRoutes.flatMap(route => machineRouteReferences(scene, route).map(ref => ({ ...ref, route })));
  const saveMove = async (node: MapNode) => {
    dragging.current = false;
    if (node.type === "sharedHandler" || node.type === "sceneDestination" || node.type === "returnJunction") return;
    if (!onMove) { setNodes(builtRef.current); return; }
    const kind = node.type === "machineGroup" ? "machine" : "state";
    const id = node.id.slice(node.id.indexOf(":") + 1);
    const parent = node.parentId ? positions.machines[node.parentId.slice(8)] : undefined;
    const point = { x: node.position.x + (parent?.x ?? 0), y: node.position.y + (parent?.y ?? 0) };
    setSaving(true); setLayoutError("");
    try { if (!await onMove(positions, kind, id, point)) setLayoutError("Layout was not saved. The previous positions have been restored."); }
    catch { setLayoutError("Layout was not saved. The previous positions have been restored."); }
    finally { setSaving(false); }
  };
  const arrange = async () => {
    if (!canArrange || saving || !onArrange || focus || chart) return;
    setSaving(true); setLayoutError("");
    try {
      if (!await onArrange(arrangeMachineMap(scene, cards))) setLayoutError("Arrangement was not saved. Existing positions have been kept.");
    } catch (error) { setLayoutError(error instanceof Error ? error.message : "Arrangement was not saved."); }
    finally { setSaving(false); }
  };
  return <div className="machine-map-shell">
    <div className="machine-map-toolbar">
      <strong>{focus ? logic.machines.find(machine => machine.machine_id === focus)?.display_name : "All machines"}</strong>
      {focus && <button onClick={returnToMap}>Return to map</button>}
      <button onClick={() => void flow?.fitView({ padding: 0.15, maxZoom: 1 })}>Fit visible</button>
      <button disabled={!canArrange || saving || !!focus || !!chart} onClick={() => void arrange()}
        title={focus ? "Return to the map to arrange all machines" : "Replace this Scene's machine and State positions. One undo restores the previous layout. This edit ends the backend preview."}>Arrange map</button>
      <span>Blue paths: checks → transition actions → State / return · green: active State</span>
      <select aria-label="Open flowchart" value={chart?.flowchart_id ?? ""} onChange={event => onSelect(event.target.value ? { kind: "flowchart", id: event.target.value } : { kind: "scene" })}>
        <option value="">Flowcharts…</option>{logic.flowcharts?.map(item => <option key={item.flowchart_id} value={item.flowchart_id}>{item.display_name}</option>)}
      </select>
      <button disabled={!canEditCharts || (logic.flowcharts?.length ?? 0) >= chartLimit} onClick={() => {
        const next = newFlowchart(); void onApplyCharts?.([...(logic.flowcharts ?? []), next]).then(ok => { if (ok) onSelect({ kind: "flowchart", id: next.flowchart_id }); });
      }}>＋ Flowchart</button>
    </div>
    <div ref={viewportElement} className="machine-map-viewport" style={{ ...machineMapZoomStyle(zoom.current), display: chart ? "none" : undefined }}>
      <ReactFlow<MapNode, Edge> nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={MACHINE_MAP_EDGE_TYPES} onInit={setFlow}
        defaultViewport={viewport ?? { x: 45, y: 50, zoom: 0.7 }} minZoom={0.1} maxZoom={2}
        zoomOnDoubleClick={false} nodesConnectable={false} elementsSelectable={false} deleteKeyCode={null}
        onNodesChange={changes => setNodes(current => applyNodeChanges(changes, current))}
        onNodeClick={(_event, node) => { if (node.type === "stateCard") onSelect({ kind: "state", id: node.data.stateId }); }}
        onEdgeClick={(_event, edge) => onSelect({ kind: "machineRoute", id: String(edge.data?.routeId) })}
        onPaneClick={() => onSelect({ kind: "scene" })}
        onNodeDragStart={() => { dragging.current = true; }} onNodeDragStop={(_event, node) => void saveMove(node)}
        onMove={(_event, view) => paintZoom(view.zoom)} onMoveEnd={(_event, view) => { paintZoom(view.zoom); if (!focusRef.current) onViewport?.(view); }}>
        <Background gap={24} /><Controls showInteractive={false} showFitView={false} />
      </ReactFlow>
    </div>
    {chart && <div className="machine-map-chart"><button onClick={() => onSelect({ kind: "scene" })}>← Back to machine map</button>
      <FlowchartCanvas chart={chart} scene={scene} document={document} selection={selection} preview={preview} onSelect={onSelect} disabled={!canEditCharts}
        onMove={next => { void onApplyCharts?.(logic.flowcharts!.map(item => item.flowchart_id === next.flowchart_id ? next : item)); }} /></div>}
    {layoutError && <div role="alert">{layoutError}</div>}
    {!chart && (selectedRoutes.length > 0) && <div className="machine-map-references">
      <strong>Selected {selectedRoute ? "trigger" : "State"}</strong>
      {refs.map((ref, index) => <button key={index} className={ref.kind} title={`On ${machineEventName(scene, ref.route.event_ref)}${ref.route.guards.length ? " — subject to checks" : ""}`} onClick={() => ref.kind === "call"
        ? onSelect({ kind: "flowchart", id: ref.id }) : onSelect({ kind: "machineRoute", id: ref.route.route_id })}>{ref.label}</button>)}
      {selectedRoute && <span>{selectedRoute.outcomes ? "Weighted outcomes — inspect branches and actions" : selectedRoute.target_scene ? `Exit Scene → ${document?.scenes?.find(s => s.scene_id === selectedRoute.target_scene)?.display_name ?? selectedRoute.target_scene}` : selectedRoute.target_state ? "Changes State in this machine" : "Handles event without a State transition"}</span>}
    </div>}
    {!chart && selectedRoute && <div className="machine-map-action-detail">
      {selectedRoute.guards.length > 0 && <p>Only if {selectedRoute.guards.map(stateGuardDescription).join(" and ")}</p>}
      {(selectedRoute.outcomes ?? [{ actions: selectedRoute.actions ?? [] }]).map((branch, index) => <div key={index}>
        <strong>{"weight" in branch ? `${branch.weight}% branch — transition actions` : "Transition actions"}</strong>
        <ol>{branch.actions.map((action, actionIndex) => <li key={actionIndex}>{machineActionDescription(scene, action)}</li>)}</ol>
        {!branch.actions.length && <small>No transition actions</small>}
      </div>)}
    </div>}
    <details className="machine-map-resources"><summary>Scene schedules, activation and presentation selectors</summary>
      <div>{logic.routes.filter(route => route.machine_ref === null).map(route => <button key={route.route_id} onClick={() => onSelect({ kind: "machineRoute", id: route.route_id })}>{machineEventName(scene, route.event_ref)}</button>)}
        {(logic.scene_activated || logic.time_reconcile) && <button onClick={() => onSelect({ kind: "scene" })}>Activation / clock reconciliation</button>}
      </div>{children}
    </details>
  </div>;
}
