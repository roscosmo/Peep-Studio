import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import { Network, GripVertical, Filter, GitBranch } from "lucide-react";
import { describeWorldCheck } from "./logicDescriptions";
import { EventResponseCanvas } from "./EventResponseView";
import { responseGeometry } from "./eventResponse";
import { WorkspaceErrorBoundary } from "./WorkspaceErrorBoundary";
import { ReactFlow, Background, Controls, Handle, Position, Panel, MarkerType, applyNodeChanges, useUpdateNodeInternals,
  type Node, type NodeProps, type Edge, type ReactFlowInstance } from "@xyflow/react";
import { MachineCreationPalette } from "./MachineCreationPalette";
import { logicWorkspaceScene } from "./logicWorkspace";
import { addTriggerSketch, currentTrigger, triggerNames } from "./triggerSketch";
import type { TriggerSketch } from "../electron/studioLayout";
import { addRouteActionDraft } from "./routeActionDraft";
import { addCheckSketch, sketchConnection } from "./checkSketch";
import { machineInputConnection, type MachineInputConnection } from "./machineAuthoring";
import { checkOutcomeConnection, type CheckConnection } from "./machineCheckAuthoring";
import { canInsertCheck, type CheckDraft } from "./machineCheckAuthoring";
import { MachineActionCreator } from "./MachineActionCreator";
import { variableActionSlots, type VariableActionDraft } from "./machineActionAuthoring";
import { availablePhysicalEventKinds, SceneToolIcon } from "./SceneInspection";
import { activeMachineStates, CARD_WIDTH, machineEventName, machineCardPresentation,
  machineMapPositions, machineMapGroupBounds, machineHandlerPresentation, machineSharedCardSize, machineTransitionPaths, machineRoutePaths, isMachineLocalActionPath, machinePathReturnStates, machineActionDescription, formatTimerDuration, stateCardRoutes,
  type CardPresentation, type MachineMapPositions } from "./machineMap";
import type { MapViewport } from "./machineMapPreferences";
import { applyMachineMapZoom, machineMapZoomStyle } from "./machineMapZoom";
import type { SceneLayout } from "../electron/studioLayout";
import { EMPTY_MAP_LAYOUT, arrangedMachineMapLayout, machineLocalActionConnector, captureMapLayout, mapLayoutPositions, moveMapElement, applyMapPathLayout, pathLayoutSignature, relativeMapPoint, refreshMapNodes, routeMovedState } from "./machineMapLayout";
import { FRAME_EDGES, frameRect, frameContents, resizedFrame, resizeFrameNodes, resizeFrameLayout, isMapPanButton, draggedMapViewport, containMachineFrames, machineAtPoint, type FrameEdge } from "./machineMapFrames";
import { decisionNodeId, decisionNodeSize, type MachineDecision } from "./machineDecisions";
import { StateCardNode as SharedStateCard, TimerCard, StateTransitionEdge, TransitionActionIcon, transitionActionTokens, type StateTransitionEdgeData, type StateCardNodeData, type SceneSelection } from "./SceneInspection";
import { PHYSICAL_TRIGGER_EXITS, STATE_GRAPH_ENTRY_HANDLES, stateEntryPortId, stateGuardDescription } from "./stateGraph";
import type { CallableFlowchart, EditorNodePosition, InputAction, PreviewSnapshot, ProjectDocument, SceneDocument, SceneMachineRoute } from "./types";

type StateData = Record<string, unknown> & {
  scene: SceneDocument; stateId: string; active: boolean; initial: boolean; compact: boolean;
  presentation: CardPresentation; selection: SceneSelection; inputs: string[];
  onSelect: (selection: SceneSelection) => void; onAdd: (stateId: string, source?: string) => void;
  canWire?: boolean; eventKinds?: Array<NonNullable<InputAction["event_kind"]>>;
};
type StateNode = Node<StateData, "stateCard">;
type GroupNode = Node<Record<string, unknown> & { name: string; count: number; editable: boolean;
  onResize: (id: string, edge: FrameEdge, event: ReactPointerEvent) => void }, "machineGroup">;
type HandlerData = Record<string, unknown> & { scene: SceneDocument; route: SceneMachineRoute; compact: boolean;
  selection: SceneSelection; onSelect: (selection: SceneSelection) => void };
type HandlerNode = Node<HandlerData, "sharedHandler">;
type EndNode = Node<Record<string, unknown> & { routeId: string; targetScene: string; compact: boolean; onSelect: (selection: SceneSelection) => void }, "sceneDestination">;
type DecisionNode = Node<Record<string, unknown> & { decision: MachineDecision; canWire?: boolean; selected?: boolean; onOpen?: (id: string) => void; onSelect: (selection: SceneSelection) => void }, "decisionPoint">;
type SketchNode = Node<{ name: string; open: () => void; select: () => void }, "checkSketch">;
function CheckSketchNode({ data }: NodeProps<SketchNode>) {
  return <div className="machine-map-decision" style={{ width: 160, height: 100 }} onClick={data.select} onDoubleClick={data.open}>
    <svg className="machine-map-decision-shape" viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="22,2 138,2 158,50 138,98 22,98 2,50" vectorEffect="non-scaling-stroke" /></svg>
    <Handle id="in" type="target" position={Position.Left} /><div style={{ position: "relative" }}><strong>{data.name}</strong><small style={{ display: "block" }}>Draft · double-click to edit</small></div><Handle id="out" type="source" position={Position.Right} />
  </div>;
}
type TriggerNode = Node<{ draft: TriggerSketch; select: () => void }, "triggerDefinition">;
function TriggerDefinitionNode({ data }: NodeProps<TriggerNode>) {
  const draft = data.draft;
  return <div><span className="machine-map-card-grip" title="Drag card"><GripVertical size={18} /></span>
    {draft.kind === "event" ? <div className="machine-map-event-card"><Network size={22} /><button className="nodrag" onClick={data.select}><small>Event</small><strong>{draft.name || "New event"}</strong></button></div>
      : <TimerCard data={{ timer: { id: "definition", bindingId: "definition", eventType: draft.kind, label: draft.name || triggerNames[draft.kind],
        detail: draft.pending ? "Configure timer" : draft.kind === "time.local_schedule" ? "Calendar schedule" : formatTimerDuration(draft.configuration.delay_ms), guardCount: 0, actionCount: 0, x: 0, y: 0 }, showOutput: false, onSelect: data.select }} />}
  </div>;
}
type ActionTailNode = Node<Record<string, unknown>, "actionTail">;
function ActionTail() { return <Handle id="response-in" type="target" position={Position.Left} isConnectable={false} style={{ opacity: 0, pointerEvents: "none" }} />; }
type ResponseGraphNode = Node<Record<string, unknown> & { scene: SceneDocument; route: SceneMachineRoute; selection: SceneSelection;
  preview: PreviewSnapshot | null; onSelect: (selection: SceneSelection) => void; onOpenChart?: (id: string) => void }, "eventResponse">;
function ResponseGraphNodeView({ data }: NodeProps<ResponseGraphNode>) {
  const geometry = responseGeometry(data.route.response!);
  const entry = geometry.input(data.route.response!.root);
  return <><Handle id="response-in" type="target" position={Position.Left} isConnectable={false} style={{ top: entry.y }} />
    <EventResponseCanvas {...data} />
    {[...geometry.cards.values()].filter(card => card.node.kind === "return" && card.node.target_state).map(card =>
      <Handle key={card.node.node_id} id={`end:${card.node.node_id}`} type="source" position={Position.Right} isConnectable={false}
        style={{ left: card.x + card.width, top: card.y + 32, right: "auto" }} />)}
  </>;
}
type SceneEntryNode = Node<{ selected: boolean; canWire: boolean; select: () => void }, "sceneEntry">;
function SceneEntryNodeView({ data }: NodeProps<SceneEntryNode>) {
  return <div className={`state-scene-endpoint boundary entry ${data.selected ? "selected" : ""}`} role="button" tabIndex={0}
    aria-label="Scene entry" onClick={event => { event.currentTarget.focus(); data.select(); }} onKeyDown={event => { if (event.key === "Enter") data.select(); }}>
    <span className="scene-boundary-icon-badge"><SceneToolIcon name="sceneEntry" /></span><strong>Scene entry</strong>
    <Handle className="scene-boundary-local-handle" id="scene-entry-out" type="source" position={Position.Right} isConnectable={data.canWire} />
  </div>;
}
type MapNode = StateNode | GroupNode | HandlerNode | EndNode | DecisionNode | SketchNode | TriggerNode | ActionTailNode | ResponseGraphNode | SceneEntryNode;

export function machineStateCardData(data: StateData): StateCardNodeData {
  const state = data.scene.states?.find(item => item.state_id === data.stateId);
  const routes = stateCardRoutes(data.scene, data.stateId);
  const variables = new Set(routes.flatMap(route => [
    ...(route.guards ?? []).map(guard => guard.variable_ref),
    ...(route.actions ?? route.outcomes?.flatMap(outcome => outcome.actions) ?? [])
      .filter(action => action.kind === "set_variable").map(action => action.variable_ref),
  ]).filter(Boolean));
  const outputs: StateCardNodeData["graphNode"]["outputs"] = routes.map(route => {
    const input = data.scene.input_actions?.find(action => action.action_id === route.event_ref);
    const binding = data.scene.event_bindings?.find(item => item.binding_id === route.event_ref);
    const timer = binding && ["time.scene_elapsed", "time.state_entry_elapsed"].includes(binding.event_type);
    return { id: route.route_id, routeId: route.route_id, label: machineEventName(data.scene, route.event_ref),
      ...(timer ? { presentationKind: "timer" as const, triggerDetail: `${formatTimerDuration(binding.configuration.delay_ms)}${binding.configuration.delay_max_ms === undefined ? "" : `–${formatTimerDuration(binding.configuration.delay_max_ms)}`} · ${binding.configuration.mode === "periodic" ? "periodic" : "one-shot"}`,
        triggerTitle: `${machineHandlerPresentation(data.scene, route).detail}. Shared timer definition; this exit does not restart it.` } : {}),
      logicalSource: input?.logical_source ?? route.event_ref, eventKind: input?.event_kind ?? "press",
      triggerKind: input ? "physical" : "platform",
      exitSide: data.presentation === "inputs" && input ? PHYSICAL_TRIGGER_EXITS[input.logical_source]?.side ?? "right" : "right",
      guardCount: route.response?.nodes.filter(node => node.kind === "decision").length ?? (route.guards ?? []).length,
      actionCount: route.response?.nodes.reduce((count, node) => count + (node.kind === "actions" ? node.actions.length : 0), 0) ?? route.actions?.length ?? 0, effectLabels: [],
      targetState: route.target_state, targetScene: route.target_scene };
  });
  return {
    graphNode: { id: `state:${data.stateId}`, label: state?.display_name ?? data.stateId, isEntry: data.initial,
      variableTouchCount: variables.size, placementOverrideCount: state?.object_overrides?.length ?? 0,
      platformOutputCount: outputs.filter(output => output.triggerKind === "platform").length, outputs, x: 0, y: 0 },
    activeEntryHandles: data.active ? ["entry-top-left", "entry-top-right", "entry-bottom-left", "entry-bottom-right"] : [],
    runtimeActive: data.active, canEdit: data.canWire ?? false, connectable: data.canWire ?? false,
    showInputs: data.presentation === "inputs", compact: data.compact, inputSources: data.inputs,
    joystickPolicy: data.scene.joystick_policy ?? "four_way", physicalEventKinds: data.eventKinds ?? [],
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

function MachineActionConnections({ className, layoutKey, children, onSelect }: {
  className: string; layoutKey: string; children: ReactNode; onSelect: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<string[]>([]);
  useLayoutEffect(() => {
    const host = root.current;
    if (!host) return;
    const update = () => {
      const socket = host.querySelector<HTMLElement>('[data-handleid="timer-out"]');
      const box = host.getBoundingClientRect();
      if (!socket || !box.width || !host.offsetWidth) { setPaths(current => current.length ? [] : current); return; }
      const scale = box.width / host.offsetWidth;
      const center = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return { x: (rect.left + rect.width / 2 - box.left) / scale, y: (rect.top + rect.height / 2 - box.top) / scale };
      };
      const source = center(socket);
      const next = Array.from(host.querySelectorAll('.machine-map-local-action-row')).map(row =>
        machineLocalActionConnector(source, Array.from(row.querySelectorAll('.state-transition-token')).map(center))).filter(Boolean);
      setPaths(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    host.querySelectorAll('.machine-map-time-card, .state-timer-node, .machine-map-event-card, .machine-map-local-action-row').forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [layoutKey]);
  return <div ref={root} className={className}>
    <svg className="machine-map-local-connectors" width="1" height="1" aria-hidden="true">
      {paths.map((d, index) => <path key={index} d={d} className="nodrag nopan" onClick={onSelect} />)}
    </svg>
    {children}
  </div>;
}

export function MachineSharedHandler({ data }: { data: HandlerData }) {
  const { scene, route, selection, onSelect } = data;
  const info = machineHandlerPresentation(scene, route);
  const binding = scene.event_bindings?.find(item => item.binding_id === route.event_ref);
  const elapsed = ["time.scene_elapsed", "time.state_entry_elapsed"].includes(info.eventType);
  const select = () => onSelect({ kind: "machineRoute", id: route.route_id });
  const selected = selection.kind === "machineRoute" && selection.id === route.route_id;
  const summary = route.outcomes ? `${(route.guards ?? []).length} checks / ${route.outcomes.length} weighted outcomes` : undefined;
  const paths = machineRoutePaths(scene, route);
  const hasDestination = paths.some(path => !isMachineLocalActionPath(path));
  const showOutput = hasDestination || paths.some(path => (route.guards ?? []).length > 0 || path.actions.length > 0);
  return <MachineActionConnections onSelect={select} layoutKey={JSON.stringify([route, info.detail, info.scope])}
    className={`machine-map-handler ${elapsed ? "elapsed" : info.kind === "Schedule" ? "schedule" : "event"} ${data.compact ? "compact" : ""}`}>
    <span className="machine-map-card-grip" title="Drag card"><GripVertical size={18} /></span>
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
      {showOutput && <Handle className="machine-map-time-output" id="timer-out" type="source" position={Position.Right} isConnectable={false} />}
    </div> : info.kind === "Schedule" ? <TimerCard selected={selected} data={{
      timer: { id: route.route_id, bindingId: route.event_ref, eventType: info.eventType,
        label: info.label, detail: info.detail, guardCount: (route.guards ?? []).length, actionCount: route.actions?.length ?? 0, x: 0, y: 0 },
      showOutput, summary, onSelect: select,
    }} /> : <div className={`machine-map-event-card ${selected ? "selected" : ""}`}>
      <Network size={22} aria-hidden="true" />
      <button className="nodrag" onClick={select}><small>{info.kind} · on receipt</small><strong>{info.label}</strong></button>
      {showOutput && <Handle id="timer-out" type="source" position={Position.Right} isConnectable={false} />}
    </div>}
    <small className="machine-map-handler-scope" title={`Handled in: ${info.stateNames}. Route: ${route.route_id}`}>{info.scope}</small>
    <div className="machine-map-local-actions">
      {paths.filter(isMachineLocalActionPath).map(path => {
        const tokens = transitionActionTokens((route.guards ?? []), path.actions, {
          actionDescriptions: path.actions.map(action => machineActionDescription(scene, action)),
          guardDescriptions: (route.guards ?? []).map(guard => `${guard.variable_scope ?? "scene"}: ${stateGuardDescription(guard)}`),
        });
        return <div className="machine-map-local-action-row" key={path.id}>
          {path.weight !== undefined && <small>{path.weight}%</small>}
          {tokens.map(token => <button key={token.key} type="button" onClick={select}
            className={`state-transition-token state-transition-${token.kind} nodrag nopan ${selected ? "selected" : ""}`} aria-label={token.description}>
            <span className="state-transition-token-symbol">{token.kind === "condition" ? <Filter size={15} aria-hidden="true" /> : <TransitionActionIcon action={token.action} />}</span>
            <span className="state-transition-token-count">{token.kind === "condition" ? token.count : token.number}</span>
            <span className="state-transition-token-tooltip" role="tooltip">{token.description}</span>
          </button>)}
          {!tokens.length && path.weight !== undefined && <button className="nodrag" onClick={select}>No actions</button>}
        </div>;
      })}
    </div>
  </MachineActionConnections>;
}

export function MachineSceneDestination({ data }: { data: EndNode["data"] }) {
  return <div className={`machine-map-response-end ${data.compact ? "compact" : ""}`}>
    <span className="machine-map-card-grip" title="Drag Scene destination"><GripVertical size={18} /></span>
    <Handle id="response-in" type="target" position={Position.Left} isConnectable={false} />
    <div role="button" tabIndex={0} onClick={() => data.onSelect({ kind: "machineRoute", id: data.routeId })}
      onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); data.onSelect({ kind: "machineRoute", id: data.routeId }); } }}
      title={`Go to Scene ${data.targetScene}. Drag to reposition; select to inspect.`} aria-label={`Go to Scene ${data.targetScene}`}>
      <SceneToolIcon name="goToScene" />
      <small>Go to Scene: {String(data.targetSceneName ?? data.targetScene)}</small>
    </div>
  </div>;
}

function SceneDestinationNode({ data }: NodeProps<EndNode>) { return <MachineSceneDestination data={data} />; }

function SharedHandlerNode({ id, data }: NodeProps<HandlerNode>) {
  const updateNodeInternals = useUpdateNodeInternals();
  useEffect(() => updateNodeInternals(id), [id, data.route, data.compact, updateNodeInternals]);
  return <MachineSharedHandler data={data} />;
}

export function MachineGroupNode({ id, data }: Pick<NodeProps<GroupNode>, "id" | "data">) {
  return <div className="machine-map-group" tabIndex={0} role="group" aria-label={data.name} onClick={event => event.currentTarget.focus()}
    title="Left-drag the box to move it. Drag an edge or corner to resize. Middle-drag anywhere to pan.">
    <header className="machine-map-group-handle"><strong>{data.name}</strong><small>{data.count} States</small></header>
    {data.editable && FRAME_EDGES.map(edge => <button type="button" key={edge} data-edge={edge}
      className="machine-frame-resize nodrag nopan" aria-label={`Resize ${data.name}: ${edge}`} title={`Resize ${edge}`}
      onPointerDown={event => { if (event.button === 0) data.onResize(id, edge, event); }} />)}
  </div>;
}
export function MachineDecisionPoint({ data }: { data: DecisionNode["data"] }) {
  const { decision, onSelect } = data;
  return <div className={`machine-map-decision${data.selected ? " selected" : ""}`} style={decisionNodeSize(decision)}
    role="button" tabIndex={0} aria-label={`Check: ${decision.chart.display_name}`} title="Drag to move; click to select; double-click to open flowchart"
    onClick={event => { if (!(event.target as Element).closest?.(".react-flow__handle")) onSelect({ kind: "flowchart", id: decision.chart.flowchart_id }); }}
    onDoubleClick={event => { if ((event.target as Element).closest?.(".react-flow__handle")) return; event.stopPropagation(); data.onOpen?.(decision.chart.flowchart_id); }}
    onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); data.onOpen?.(decision.chart.flowchart_id); }
      else if (event.key === " ") { event.preventDefault(); onSelect({ kind: "flowchart", id: decision.chart.flowchart_id }); } }}>
    <svg className="machine-map-decision-shape" viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="22,2 138,2 158,50 138,98 22,98 2,50" vectorEffect="non-scaling-stroke" /></svg>
    <span className="machine-map-card-grip" title="Drag decision point"><GripVertical size={18} /></span>
    <Handle id="check-in" type="target" position={Position.Left} isConnectable={false} />
    <div className="machine-map-decision-heading">
      <span><strong title={decision.chart.display_name}>{decision.chart.display_name}</strong></span>
    </div>
    {decision.outcomes.map((outcome, index) => <div key={index} className="machine-map-decision-outcome" style={{ top: 32 + index * 24 }}>
      <span className="machine-map-outcome-label" title={outcome.label}>{outcome.label}</span>
      <Handle id={`outcome:${index}`} type="source" position={Position.Right} isConnectable={data.canWire ?? false} />
    </div>)}
    {decision.rejected?.map((label, index) => <span key={`rejected:${index}`} className="machine-map-rejected"
      style={{ top: 32 + (decision.outcomes.length + index) * 24 }} title={`${label}: no transition; current State remains active`}
      >{label}: no transition</span>)}
  </div>;
}
function DecisionPointNode({ id, data }: NodeProps<DecisionNode>) {
  const updateNodeInternals = useUpdateNodeInternals();
  useEffect(() => updateNodeInternals(id), [id, data.decision, updateNodeInternals]);
  return <MachineDecisionPoint data={data} />;
}
const nodeTypes = { sceneEntry: SceneEntryNodeView, stateCard: StateCardNode, machineGroup: MachineGroupNode, sharedHandler: SharedHandlerNode, sceneDestination: SceneDestinationNode, decisionPoint: DecisionPointNode, checkSketch: CheckSketchNode, triggerDefinition: TriggerDefinitionNode, actionTail: ActionTail, eventResponse: ResponseGraphNodeView };
export const MACHINE_MAP_EDGE_TYPES = { stateTransition: StateTransitionEdge };

export function machineMapEdges(scene: SceneDocument, selection: SceneSelection, onSelect: (selection: SceneSelection) => void,
  compact: boolean, focus: string | null = null, cards: Record<string, CardPresentation> = {}): Edge[] {
  const responses: Edge[] = (scene.machine_logic?.routes ?? []).filter(route => route.response && (focus === null || focus === route.machine_ref)).flatMap(route => [
    ...route.from_states.map(state => ({ id: `response-entry:${route.route_id}:${state}`, source: `state:${state}`, sourceHandle: route.route_id,
      target: `response:${route.route_id}`, targetHandle: "response-in", type: "smoothstep", markerEnd: { type: MarkerType.ArrowClosed, color: "#3599de" }, style: { stroke: "#3599de", strokeWidth: 2.5, strokeDasharray: "7 5" },
      data: { routeId: route.route_id }, onClick: () => onSelect({ kind: "machineRoute", id: route.route_id }) })),
    ...route.response!.nodes.filter(node => node.kind === "return" && node.target_state).map(node => ({
      id: `response-end:${route.route_id}:${node.node_id}`, source: `response:${route.route_id}`, sourceHandle: `end:${node.node_id}`,
      target: `state:${node.kind === "return" ? node.target_state : ""}`, targetHandle: stateEntryPortId("entry-top-left", "left"), type: "smoothstep", markerEnd: { type: MarkerType.ArrowClosed, color: "#3599de" },
      style: { stroke: "#3599de", strokeWidth: 2.5, strokeDasharray: "7 5" }, data: { routeId: route.route_id } })),
  ]);
  return [...responses, ...machineTransitionPaths(scene).filter(path => !isMachineLocalActionPath(path) && (focus === null || path.route.machine_ref === focus)).flatMap(path => {
    const actionOnly = !path.targetState && !path.targetScene && !path.decision;
    const selected = selection.kind === "machineRoute" && selection.id === path.route.route_id;
    const returnStates = machinePathReturnStates(path);
    const visualState = path.targetState ?? returnStates[0];
    const self = path.source.state === visualState && visualState !== undefined;
    const input = scene.input_actions?.find(input => input.action_id === path.route.event_ref);
    const sourceSide = path.source.state && machineCardPresentation(scene, path.source.state, cards[path.source.state]) === "inputs" && input
      ? PHYSICAL_TRIGGER_EXITS[input.logical_source]?.side ?? "right" : "right";
    const side = self ? sourceSide : returnStates.length ? "right" : "left";
    const targetHandle = side === "left" ? "entry-top-left" : side === "bottom" ? "entry-bottom-right" : "entry-top-right";
    const data: StateTransitionEdgeData & { routeId: string; continuation: boolean } = {
      routeId: path.route.route_id, route_id: path.route.route_id, source_state: path.source.state,
      guards: (path.route.guards ?? []), actions: path.decision ? path.actions.slice(0, -1) : path.actions, compact, numberedActions: true,
      continuation: returnStates.length > 0,
      orderedEventLane: self && sourceSide === "right" && !(path.route.guards ?? []).length && path.actions.length > 1 && path.actions.every(a => a.kind === "send_event" || a.kind === "emit_output"),
      hideArrow: actionOnly && !returnStates.length,
      loopClearance: self ? Math.max(100, (path.actions.length + ((path.route.guards ?? []).length ? 1 : 0)) * 40) : undefined,
      actionDescriptions: path.actions.map(action => machineActionDescription(scene, action)),
      guardDescriptions: (path.route.guards ?? []).map(guard => describeWorldCheck(guard as unknown as Record<string, unknown>, scene) ?? `${guard.variable_scope ?? "scene"}: ${stateGuardDescription(guard)}`),
      pathLabel: path.weight === undefined ? undefined : `${path.weight}%`,
      targetHandle: visualState ? targetHandle : undefined, targetSide: side,
      canEdit: false, onSelect: () => onSelect({ kind: "machineRoute", id: path.route.route_id }),
    };
    const edge: Edge = { id: path.id, source: path.source.node, sourceHandle: path.source.handle,
      target: path.decision ? decisionNodeId(path.id) : visualState ? `state:${visualState}` : actionOnly ? `actions:${path.id}` : `end:${path.id}`,
      targetHandle: path.decision ? "check-in" : visualState ? stateEntryPortId(targetHandle, side) : "response-in",
      type: "stateTransition", className: `state-transition-edge${selected ? " selected" : ""}`, selected,
      data, style: { strokeWidth: selected ? 4.8 : 4 } };
    if (!path.decision) return [edge];
    return [edge, ...path.decision.outcomes.map((outcome, index): Edge => ({
      id: `${path.id}:outcome:${index}`, source: decisionNodeId(path.id), sourceHandle: `outcome:${index}`,
      target: `state:${outcome.route.target_state}`, targetHandle: "entry-top-left:left", type: "stateTransition",
      selected: selection.kind === "machineRoute" && selection.id === outcome.route.route_id,
      className: "state-transition-edge", data: { routeId: outcome.route.route_id, route_id: outcome.route.route_id,
        guards: [], actions: outcome.route.actions ?? [], numberedActions: true, targetHandle: "entry-top-left", targetSide: "left",
        // Labels live at the decision socket, not as overlapping text on the wire.
        onSelect: () => onSelect({ kind: "machineRoute", id: outcome.route.route_id }) },
    }))];
  })];
}
const EMPTY_CARDS: Record<string, CardPresentation> = {};
const EMPTY_INPUTS: string[] = [];
const EMPTY_EVENT_KINDS: Array<NonNullable<InputAction["event_kind"]>> = [];

export type MachineMapProps = {
  tracePreview?: boolean;
  triggerKinds?: TriggerSketch["kind"][];
  onOpenChart?: (id: string) => void;
  onInsertAction?: (routeId: string, draft: VariableActionDraft) => Promise<boolean>;
  onInsertCheck?: (routeId: string, draft: CheckDraft, point: EditorNodePosition) => Promise<boolean>;
  checkMaxDepth?: number;
  onConnectCheck?: (connection: CheckConnection) => Promise<boolean>;
  canAuthor?: boolean; canAddMachine?: boolean; canWire?: boolean;
  eventKinds?: Array<NonNullable<InputAction["event_kind"]>>;
  onCreateMachine?: (name: string, point: EditorNodePosition, scope?: "gameplay" | "menu") => Promise<boolean>;
  onCreateState?: (machine: string, name: string, point: EditorNodePosition) => Promise<boolean>;
  onSetSceneEntry?: (stateId: string) => Promise<boolean>;
  onConnectInput?: (connection: MachineInputConnection, kind: NonNullable<InputAction["event_kind"]>, assign: boolean) => Promise<boolean>;
  layout?: SceneLayout;
  canEditLayout?: boolean;
  onApplyLayout?: (layout: SceneLayout) => Promise<boolean>;
  scene: SceneDocument; document?: ProjectDocument; preview: PreviewSnapshot | null;
  selection: SceneSelection; onSelect: (selection: SceneSelection) => void; children?: ReactNode;
  canEditCharts?: boolean; chartLimit?: number; onApplyCharts?: (charts: CallableFlowchart[]) => Promise<boolean>;
  cards?: Record<string, CardPresentation>; inputs?: string[]; viewport?: MapViewport;
  onViewport?: (viewport: MapViewport) => void;
  focusRequest?: { scene: string; machine: string | null; serial: number } | null;
  onAddTrigger?: (stateId: string, source?: string) => void;
};

export function MachineMap(props: MachineMapProps) {
  return <WorkspaceErrorBoundary resetKey={props.scene}><MachineMapContent {...props} /></WorkspaceErrorBoundary>;
}
function MachineMapContent(props: MachineMapProps) {
  const scene = useMemo(() => logicWorkspaceScene(props.scene), [props.scene]);
  const { document, preview, selection, onSelect, children,
    cards = EMPTY_CARDS, inputs = EMPTY_INPUTS, viewport, onViewport, focusRequest, onAddTrigger,
    layout = EMPTY_MAP_LAYOUT, canEditLayout = false, onApplyLayout } = props;
  const { canAuthor = false, canAddMachine = false, canWire = false, eventKinds = EMPTY_EVENT_KINDS } = props;
  const [pendingInput, setPendingInput] = useState<(MachineInputConnection & { kinds: typeof eventKinds; kind: NonNullable<InputAction["event_kind"]>; assign: boolean }) | null>(null);
  const [pendingCheck, setPendingCheck] = useState<CheckConnection | null>(null);
  const [actionTool, setActionTool] = useState(false);
  const [machineTool, setMachineTool] = useState(false);
  const [stateTool, setStateTool] = useState(false);
  useEffect(() => setPendingCheck(null), [scene]);
  useEffect(() => setPendingInput(null), [scene]);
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
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [layoutAttempt, setLayoutAttempt] = useState(0);
  const [movingStateLayout, setMovingStateLayout] = useState<SceneLayout | null>(null);
  const [frontMachine, setFrontMachine] = useState<string | null>(null);
  const resizeGesture = useRef<GroupNode["data"]["onResize"]>(() => {});
  const gestureCleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => gestureCleanup.current?.(), []);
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
    (scene.states ?? []).filter(state => !scene.machine_logic!.machines.some(machine => machine.states.includes(state.state_id))).forEach((state, index) => {
      positions.states[state.state_id] = document?.project?.editor?.state_graph?.scenes?.[scene.scene_id]?.nodes?.[state.state_id] ?? { x: 40, y: 80 + index * 260 };
    });
    return mapLayoutPositions(positions, layout);
  }, [scene, document?.project?.editor, cards, layout]);
  const active = useMemo(() => activeMachineStates(scene, preview), [scene, preview]);
  const onAdd = useCallback((stateId: string, source?: string) => onAddTrigger?.(stateId, source), [onAddTrigger]);
  const groupBounds = useMemo(() => new Map(logic.machines.map(machine => {
    const bounds = machineMapGroupBounds(scene, machine.machine_id, positions, cards);
    const origin = positions.machines[machine.machine_id]!;
    const savedExtras = [...bounds.handlers.map(h => ({ id: `handler:${h.route.route_id}`, ...machineSharedCardSize(scene, h.route) })),
      ...bounds.ends.map(e => ({ id: `end:${e.path.id}`, width: 110, height: 70 })),
      ...bounds.decisions.map(item => ({ id: decisionNodeId(item.path.id), ...decisionNodeSize(item.path.decision!) })),
      ...bounds.responses.map(item => ({ id: `response:${item.route.route_id}`, width: item.width, height: item.height })),
      ...Object.entries(layout.triggers ?? {}).filter(([, draft]) => draft.machine === machine.machine_id).map(([id]) => ({ id: `trigger:${id}`, width: 300, height: 160 }))]
      .flatMap(item => layout.nodes[item.id] ? [{ ...layout.nodes[item.id], width: item.width, height: item.height }] : []);
    const savedSize = layout.frames?.[`machine:${machine.machine_id}`];
    return [machine.machine_id, { ...bounds,
      width: savedSize?.width ?? Math.max(bounds.width, ...savedExtras.map(p => p.x - origin.x + p.width + 30)),
      height: savedSize?.height ?? Math.max(bounds.height, ...savedExtras.map(p => p.y - origin.y + p.height + 30)) }];
  })), [scene, positions, cards, layout]);
  const builtNodes = useMemo(() => {
    const builtNodes: MapNode[] = [];
    if (props.onSetSceneEntry && !props.tracePreview) builtNodes.push({ id: "scene-entry", type: "sceneEntry",
      position: layout.nodes["scene-entry"] ?? { x: 200, y: 20 }, draggable: canEditLayout && !saving,
      data: { selected: selection.kind === "sceneEntry", canWire: !saving, select: () => onSelect({ kind: "sceneEntry" }) } });
    for (const state of scene.states ?? []) if (!logic.machines.some(machine => machine.states.includes(state.state_id))) {
      builtNodes.push({ id: `state:${state.state_id}`, type: "stateCard", position: positions.states[state.state_id]!, selectable: false,
        draggable: canEditLayout && !saving, style: { width: CARD_WIDTH }, data: { scene, stateId: state.state_id, active: false,
          initial: scene.entry_state === state.state_id, compact: false, presentation: "basic", selection, inputs, onSelect, onAdd, canWire: !!props.onSetSceneEntry && !saving, eventKinds } });
    }
    for (const machine of logic.machines) {
      const origin = positions.machines[machine.machine_id]!;
      const hidden = focus !== null && focus !== machine.machine_id;
      const { width, height, handlers, ends, decisions, responses } = groupBounds.get(machine.machine_id)!;
      builtNodes.push({ id: `machine:${machine.machine_id}`, type: "machineGroup", position: origin,
        data: { name: machine.display_name, count: machine.states.length, editable: canEditLayout && !saving,
          onResize: (id, edge, event) => resizeGesture.current(id, edge, event) }, hidden,
        draggable: canEditLayout && !saving, dragHandle: ".machine-map-group", selectable: false,
        style: { width, height }, zIndex: frontMachine === `machine:${machine.machine_id}` ? -1 : -2 });
      for (const id of machine.states) {
        const point = positions.states[id]!;
        builtNodes.push({ id: `state:${id}`, type: "stateCard", parentId: `machine:${machine.machine_id}`,
          position: { x: point.x - origin.x, y: point.y - origin.y }, hidden, selectable: false,
          draggable: canEditLayout && !saving, style: { width: CARD_WIDTH },
          data: { scene, stateId: id, active: active[machine.machine_id] === id, initial: machine.entry_state === id,
            compact: false, presentation: machineCardPresentation(scene, id, cards[id]), selection, inputs, onSelect, onAdd, canWire: (canWire || !!props.onSetSceneEntry) && !saving, eventKinds } });
      }
      for (const handler of handlers) {
        builtNodes.push({ id: `handler:${handler.route.route_id}`, type: "sharedHandler", parentId: `machine:${machine.machine_id}`,
          position: relativeMapPoint(`handler:${handler.route.route_id}`, handler.position, origin, layout), hidden, selectable: false,
          draggable: canEditLayout && !saving, style: machineSharedCardSize(scene, handler.route),
          data: { scene, route: handler.route, compact: false, selection, onSelect } });
      }
      for (const item of responses) {
        const id = `response:${item.route.route_id}`;
        builtNodes.push({ id, type: "eventResponse", parentId: `machine:${machine.machine_id}`, hidden, selectable: false,
          position: relativeMapPoint(id, item.position, origin, layout), draggable: canEditLayout && !saving,
          style: { width: item.width, height: item.height }, data: { scene, route: item.route, selection, preview, onSelect, onOpenChart: props.onOpenChart } });
      }
      for (const end of ends) {
        builtNodes.push({ id: `end:${end.path.id}`, type: "sceneDestination", parentId: `machine:${machine.machine_id}`,
          position: relativeMapPoint(`end:${end.path.id}`, end.position, origin, layout), hidden, selectable: false,
          draggable: canEditLayout && !saving, style: { width: 110 },
          data: { routeId: end.path.route.route_id, targetScene: end.path.targetScene!, targetSceneName: document?.scenes?.find(item => item.scene_id === end.path.targetScene)?.display_name, compact: false, onSelect } });
      }
      for (const item of decisions) {
        const id = decisionNodeId(item.path.id);
        builtNodes.push({ id, type: "decisionPoint", parentId: `machine:${machine.machine_id}`,
          position: relativeMapPoint(id, item.position, origin, layout), hidden, selectable: false,
          draggable: canEditLayout && !saving, style: decisionNodeSize(item.path.decision!),
          data: { decision: item.path.decision!, onSelect, onOpen: props.onOpenChart,
            selected: selection.kind === "flowchart" && selection.id === item.path.decision!.chart.flowchart_id,
            canWire: canWire && !saving && !!props.onConnectCheck } });
      }
    }
    for (const [id, check] of Object.entries(layout.checks ?? {}).filter(([, check]) => !check.definitionOnly && !check.routeId)) builtNodes.push({ id: `sketch:${id}`, type: "checkSketch", position: layout.nodes[`sketch:${id}`] ?? { x: 40, y: 40 }, draggable: canEditLayout && !saving,
      data: { name: check.chart.display_name, open: () => props.onOpenChart?.(id), select: () => onSelect({ kind: "flowchart", id }) } });
    for (const path of machineTransitionPaths(scene).filter(path => path.source.state && !machinePathReturnStates(path).length && !path.targetState && !path.targetScene && !path.decision && (path.actions.length || (path.route.guards ?? []).length))) {
      const point = positions.states[path.source.state!]!, origin = positions.machines[path.route.machine_ref!]!;
      builtNodes.push({ id: `actions:${path.id}`, type: "actionTail", parentId: `machine:${path.route.machine_ref}`, hidden: !!focus && path.route.machine_ref !== focus,
        position: { x: point.x - origin.x + CARD_WIDTH + 100 + path.actions.length * 52, y: point.y - origin.y + 80 }, draggable: false, selectable: false, data: {} });
    }
    for (const [id, draft] of Object.entries(layout.triggers ?? {})) {
      if (!draft.pending && !(draft.kind === "event" ? logic.events.some(event => event.event_id === id) : scene.event_bindings?.some(binding => binding.binding_id === id))) continue;
      const current = currentTrigger(scene, id, draft);
      const origin = current.machine ? positions.machines[current.machine] : undefined;
      const point = layout.nodes[`trigger:${id}`] ?? { x: 40, y: 40 };
      builtNodes.push({ id: `trigger:${id}`, type: "triggerDefinition", position: origin ? { x: point.x - origin.x, y: point.y - origin.y } : point,
        ...(origin ? { parentId: `machine:${current.machine}` } : {}), hidden: !!focus && !!current.machine && current.machine !== focus,
        draggable: canEditLayout && !saving, data: { draft: current, select: () => onSelect({ kind: "triggerDefinition", id }) } });
    }
    return containMachineFrames(builtNodes);
  }, [scene, positions, groupBounds, focus, canEditLayout, saving, active, cards, selection, inputs, onSelect, onAdd, layout, frontMachine, canWire, eventKinds, props.onConnectCheck, props.onOpenChart, props.onSetSceneEntry, props.tracePreview, preview]);
  const [nodes, setNodes] = useState<MapNode[]>(builtNodes);
  const nodesRef = useRef(nodes); nodesRef.current = nodes;
  const dragging = useRef(false);
  const dragStartNodes = useRef<MapNode[]>([]);
  const builtRef = useRef(builtNodes); builtRef.current = builtNodes;
  // Sync data without changing the viewport. Only user gestures or explicit hierarchy focus move the camera.
  useEffect(() => { if (!dragging.current && !saving) setNodes(current => containMachineFrames(refreshMapNodes(current, builtNodes))); }, [builtNodes, saving]);
  const baseEdges = useMemo(() => machineMapEdges(scene, selection, onSelect, false, focus, cards).map(edge => {
    const route = logic.routes.find(item => item.route_id === edge.data?.routeId);
    if (!route || route.response || saving) return edge;
    const id = `route-actions:${route.route_id}`, draft = layout.checks?.[id];
    const actions = draft?.chart.nodes[0].actions;
    return { ...edge, data: { ...edge.data, routeId: route.route_id,
      ...(draft ? { actions: actions.at(-1)?.kind === "run_flowchart" && (edge.data?.actions as unknown[])?.length === (route.actions?.length ?? 0)-1 ? actions.slice(0,-1) : actions,
        onSelect: () => onSelect({ kind: "flowchart", id }) } : {}),
      ...(!canEditLayout || route.outcomes ? {} : {
        actionPlacement: actionTool,
        onInsertActionDrop: (index: number) => { const next = addRouteActionDraft(scene, layout, route.route_id, index); void persistLayout(next.layout).then(ok => { if (ok) onSelect({ kind: "flowchart", id: next.id }); }); setActionTool(false); } }),
    } };
  }), [scene, selection, onSelect, focus, cards, saving, props.onInsertCheck, props.onInsertAction, logic, layout, actionTool, canEditLayout]);
  const persistLayout = useCallback(async (next: SceneLayout) => {
    if (!canEditLayout || saving || !onApplyLayout) return false;
    setSaving(true); setLayoutError("");
    try {
      if (!await onApplyLayout(next)) {
        setNodes(current => refreshMapNodes(current, builtRef.current)); setLayoutError("Layout was not updated. Previous positions have been restored.");
        return false;
      }
      return true;
    } catch (error) {
      setNodes(current => refreshMapNodes(current, builtRef.current)); setLayoutError(error instanceof Error ? error.message : "Layout update failed");
      return false;
    }
    finally { setSaving(false); setLayoutAttempt(value => value + 1); }
  }, [canEditLayout, saving, onApplyLayout]);
  resizeGesture.current = (id, edge, event) => {
    if (!flow || !canEditLayout || saving || event.button !== 0) return;
    event.preventDefault(); event.stopPropagation();
    gestureCleanup.current?.();
    const startNodes = nodesRef.current;
    const node = startNodes.find(item => item.id === id);
    if (!node) return;
    const start = frameRect(node), content = frameContents(startNodes, id);
    const pointer = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
    const pointerId = event.pointerId;
    let current = start;
    dragging.current = true; setFrontMachine(id);
    const move = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      next.preventDefault();
      const point = flow.screenToFlowPosition({ x: next.clientX, y: next.clientY });
      current = resizedFrame(start, edge, point.x - pointer.x, point.y - pointer.y, content);
      setNodes(resizeFrameNodes(startNodes, id, current));
    };
    const cleanup = () => {
      window.removeEventListener("pointermove", move, true); window.removeEventListener("pointerup", finish, true);
      window.removeEventListener("pointercancel", cancel, true); window.removeEventListener("blur", cancel);
      gestureCleanup.current = null; dragging.current = false;
    };
    const finish = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      move(next); cleanup();
      if (JSON.stringify(current) === JSON.stringify(start)) { setNodes(nodes => refreshMapNodes(nodes, builtRef.current)); return; }
      void persistLayout(resizeFrameLayout(startNodes, layout, id, current));
    };
    const cancel = () => { cleanup(); setNodes(nodes => refreshMapNodes(nodes, builtRef.current)); };
    window.addEventListener("pointermove", move, true); window.addEventListener("pointerup", finish, true);
    window.addEventListener("pointercancel", cancel, true); window.addEventListener("blur", cancel);
    gestureCleanup.current = cancel;
  };
  const panAnywhere = (event: ReactPointerEvent) => {
    if (!flow || !isMapPanButton(event.button)) return;
    event.preventDefault(); event.stopPropagation();
    gestureCleanup.current?.();
    const start = flow.getViewport(), x = event.clientX, y = event.clientY, pointerId = event.pointerId;
    let current = start;
    viewportElement.current?.classList.add("is-panning");
    const move = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      next.preventDefault();
      current = draggedMapViewport(start, next.clientX - x, next.clientY - y);
      void flow.setViewport(current);
    };
    const cleanup = () => {
      window.removeEventListener("pointermove", move, true); window.removeEventListener("pointerup", finish, true);
      window.removeEventListener("pointercancel", cancel, true); window.removeEventListener("blur", cancel);
      viewportElement.current?.classList.remove("is-panning"); gestureCleanup.current = null;
    };
    const finish = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      move(next); cleanup(); if (!focusRef.current) onViewport?.(current);
    };
    const cancel = () => { cleanup(); if (!focusRef.current) onViewport?.(current); };
    window.addEventListener("pointermove", move, true); window.addEventListener("pointerup", finish, true);
    window.addEventListener("pointercancel", cancel, true); window.addEventListener("blur", cancel);
    gestureCleanup.current = cancel;
  };
  const edges = useMemo(() => baseEdges.map(edge => {
    const arrangedEdge = applyMapPathLayout(edge, movingStateLayout ?? layout);
    return { ...arrangedEdge, data: { ...arrangedEdge.data, layoutRevision: layoutAttempt,
      canEdit: canEditLayout && !saving, showSectionHandles: edge.selected && selectedPath === edge.id,
      onSelectAction: (actionIndex: number) => { setSelectedPath(edge.id); onSelect({ kind: "flowchart", id: `route-actions:${edge.data?.routeId}`, actionIndex }); },
      onSelect: () => { setSelectedPath(edge.id); const id = `route-actions:${edge.data?.routeId}`; onSelect(layout.checks?.[id] || (edge.data?.actions as unknown[])?.length ? { kind: "flowchart", id } : { kind: "machineRoute", id: String(edge.data?.routeId) }); },
      onSetRouteLayout: (_route: string, _state: string, rails: NonNullable<StateTransitionEdgeData["rails"]>,
        targetHandle: StateTransitionEdgeData["targetHandle"] | null, targetSide: StateTransitionEdgeData["targetSide"] | null,
        tokenPositions: NonNullable<StateTransitionEdgeData["tokenPositions"]>) => {
        const next = captureMapLayout(nodesRef.current, layout);
        next.paths[edge.id] = { signature: pathLayoutSignature(edge), rails, tokenPositions,
          ...(targetHandle ? { targetHandle } : {}), ...(targetSide ? { targetSide } : {}) };
        void persistLayout(next);
      },
    } };
  }), [baseEdges, layout, movingStateLayout, layoutAttempt, canEditLayout, saving, selectedPath, onSelect, persistLayout]);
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
    const points = nodesRef.current.filter(node => node.parentId === `machine:${machine.machine_id}`)
      .map(node => ({ ...frameRect(node), x: origin.x + node.position.x, y: origin.y + node.position.y }));
    const x = Math.min(origin.x, ...points.map(point => point.x));
    const y = Math.min(origin.y, ...points.map(point => point.y));
    const bounds = groupBounds.get(machine.machine_id)!;
    void flow.fitBounds({ x, y,
      width: Math.max(origin.x + bounds.width, ...points.map(point => point.x + point.width)) - x,
      height: Math.max(origin.y + bounds.height, ...points.map(point => point.y + point.height)) - y }, { padding: 0.15 });
  }, [focusRequest, flow]);
  const saveMove = async (node: MapNode) => {
    dragging.current = false;
    if (!onApplyLayout) { setMovingStateLayout(null); setNodes(current => refreshMapNodes(current, builtRef.current)); return; }
    const current = containMachineFrames(nodesRef.current);
    const next = node.parentId ? captureMapLayout(current, layout)
      : moveMapElement(dragStartNodes.current.length ? dragStartNodes.current : nodes, baseEdges, layout, node);
    try { await persistLayout(flow ? routeMovedState(baseEdges, next, node, id => flow.getInternalNode(id)) : next); }
    finally { setMovingStateLayout(null); }
  };
  const arrange = async () => {
    if (!canEditLayout || saving || focus) return;
    const arranged = arrangedMachineMapLayout(scene, cards);
    await persistLayout({ ...arranged, checks: layout.checks, triggers: layout.triggers, nodes: { ...Object.fromEntries(Object.entries(layout.nodes).filter(([id]) => id.startsWith("flowchart:") || id.startsWith("flowchart-node:") || id.startsWith("sketch:") || id.startsWith("trigger:"))), ...arranged.nodes } });
  };
  const insertionPoint = (machineId?: string) => {
    const relevant = nodes.filter(node => machineId ? node.parentId === `machine:${machineId}` : !node.parentId);
    const origin = (machineId ? positions.machines[machineId] : undefined) ?? { x: 0, y: 0 };
    return { x: origin.x + Math.max(40, ...relevant.map(node => node.position.x + (node.measured?.width ?? (Number(node.style?.width) || CARD_WIDTH)) + 100)), y: origin.y + (machineId ? 90 : 40) };
  };
  const pendingOwner = pendingInput && logic.machines.find(machine => machine.states.includes(pendingInput.sourceState));
  const existingInput = pendingInput && scene.input_actions?.find(input => input.logical_source === pendingInput.source && (input.event_kind ?? "press") === pendingInput.kind);
  const otherOwner = !!existingInput && !!logic.input_receivers[existingInput.action_id] && logic.input_receivers[existingInput.action_id] !== pendingOwner?.machine_id;
  const measuredTraceBounds = nodes.map(n => `${n.id}:${n.measured?.width}:${n.measured?.height}`).join("|");
  useEffect(() => {
    const element = viewportElement.current;
    if (!props.tracePreview || !flow || !element) return;
    let frame = 0;
    const fit = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => {
      if (element.clientWidth && element.clientHeight) void flow.fitView({ padding: 0.12, maxZoom: 1, duration: 0 });
    }); };
    const observer = new ResizeObserver(fit); observer.observe(element); fit();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [props.tracePreview, flow, measuredTraceBounds]);
  const placing = useRef(false);
  const placeMachine = async (point: EditorNodePosition) => {
    if (!canAddMachine || saving || placing.current) return;
    placing.current = true;
    try { if (await props.onCreateMachine?.("New machine", point)) setMachineTool(false); }
    catch (error) { setLayoutError(String(error)); }
    finally { placing.current = false; }
  };
  const placeState = async (point: EditorNodePosition, machineId?: string) => {
    if (placing.current) return;
    if (!canAuthor || saving || !machineId) { setLayoutError("Place the State inside a machine box."); return; }
    placing.current = true;
    try { if (await props.onCreateState?.(machineId, "New State", point)) { setStateTool(false); setLayoutError(""); } }
    catch (error) { setLayoutError(String(error)); }
    finally { placing.current = false; }
  };
  return <div className="machine-map-shell" onKeyDownCapture={event => { if (event.key === "Escape") { setActionTool(false); setMachineTool(false); setStateTool(false); } }}>
    <div className="machine-map-toolbar">
      <strong>{focus ? logic.machines.find(machine => machine.machine_id === focus)?.display_name : "All machines"}</strong>
      {focus && <button onClick={returnToMap}>Return to map</button>}
      <button onClick={() => void flow?.fitView({ padding: 0.15, maxZoom: 1 })}>Fit visible</button>
      {selection.kind === "machineRoute" && logic.routes.some(route => route.route_id === selection.id && route.response) && <button
        onClick={() => void flow?.fitView({ nodes: [{ id: `response:${selection.id}` }], padding: 0.12, maxZoom: 1 })}>Fit response</button>}
      <button disabled={!canEditLayout || saving || !!focus} onClick={() => void arrange()}
        title={focus ? "Return to the map to arrange all machines" : "Reset this Scene's arrangement and manual connection bends. One undo restores the previous layout. Preview keeps running."}>Arrange map</button>
      <span>Blue paths: checks → transition actions → State / return · green: active State</span>
      {!!Object.keys(layout.checks ?? {}).length && <details><summary>Run / build: {Object.keys(layout.checks ?? {}).length} item(s) need attention</summary>
        {Object.entries(layout.checks ?? {}).map(([id, draft]) => <div key={id}><button type="button" onClick={() => onSelect({ kind: "flowchart", id })}>{draft.chart.display_name}</button> {draft.problem ?? "Pending validation. Save to check this edit."}</div>)}
      </details>}
      <select aria-label="Open flowchart" value="" onChange={event => { if (event.target.value) props.onOpenChart?.(event.target.value); }}>
        <option value="">Flowcharts…</option>{logic.flowcharts?.map(item => <option key={item.flowchart_id} value={item.flowchart_id}>{item.display_name}</option>)}
      </select>
    </div>
    <div ref={viewportElement} tabIndex={-1} className="machine-map-viewport" style={{ ...machineMapZoomStyle(zoom.current), position: "relative" }}
      onDragOver={event => { if (canEditLayout && ["application/x-peep-machine", "application/x-peep-check", "application/x-peep-trigger"].some(type => event.dataTransfer.types.includes(type))) { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; } }}
      onDrop={event => { if (!canEditLayout || saving || !flow) return;
        if (event.dataTransfer.getData("application/x-peep-machine") === "machine") { event.preventDefault(); event.stopPropagation(); void placeMachine(flow.screenToFlowPosition({ x: event.clientX, y: event.clientY })); return; }
        const kind = event.dataTransfer.getData("application/x-peep-trigger") as TriggerSketch["kind"];
        if (props.triggerKinds?.includes(kind)) {
          event.preventDefault(); event.stopPropagation(); const next = addTriggerSketch(layout, kind, flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }));
          void persistLayout(next.layout).then(ok => { if (ok) onSelect({ kind: "triggerDefinition", id: next.id }); }); return;
        }
        if (event.dataTransfer.getData("application/x-peep-check") !== "check") return;
        event.preventDefault(); event.stopPropagation(); const next = addCheckSketch(layout, flow.screenToFlowPosition({ x: event.clientX, y: event.clientY })); void persistLayout(next.layout); }}
      onPointerDownCapture={event => {
        if (event.button === 0 && (stateTool || machineTool) && flow && !(event.target as Element).closest(".react-flow__panel")) {
          event.preventDefault(); event.stopPropagation();
          const point = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
          if (stateTool) void placeState(point, machineAtPoint(nodesRef.current, point)); else void placeMachine(point);
          return;
        }
        panAnywhere(event);
      }} onAuxClickCapture={event => { if (isMapPanButton(event.button)) { event.preventDefault(); event.stopPropagation(); } }}>
      <ReactFlow<MapNode, Edge> nodes={nodes} edges={[...edges,
        ...(props.onSetSceneEntry && scene.entry_state && !props.tracePreview ? [{ id: "scene-entry-edge", source: "scene-entry", sourceHandle: "scene-entry-out",
          target: `state:${scene.entry_state}`, targetHandle: stateEntryPortId("entry-top-left", "left"), type: "smoothstep",
          style: { stroke: "#309454", strokeWidth: 3 }, markerEnd: { type: MarkerType.ArrowClosed, color: "#309454" } }] : []),
        ...Object.entries(layout.checks ?? {}).flatMap(([id, check]) => [
        ...(check.source ? [{ id: `sketch-in:${id}`, source: `state:${check.source.state}`, sourceHandle: `new-physical-trigger:${check.source.input}`, target: `sketch:${id}`, targetHandle: "in", style: { stroke: "#4dabf7", strokeDasharray: "6 4" } }] : []),
        ...(check.target ? [{ id: `sketch-out:${id}`, source: `sketch:${id}`, sourceHandle: "out", target: `state:${check.target.state}`, targetHandle: check.target.handle, style: { stroke: "#4dabf7", strokeDasharray: "6 4" } }] : [])
      ])]} nodeTypes={nodeTypes} edgeTypes={MACHINE_MAP_EDGE_TYPES} onInit={setFlow}
        defaultViewport={viewport ?? { x: 45, y: 50, zoom: 0.7 }} minZoom={0.1} maxZoom={2}
        zoomOnDoubleClick={false} panOnDrag={false} nodesConnectable={(canWire || !!props.onSetSceneEntry) && !saving} elementsSelectable={false} deleteKeyCode={null}
        isValidConnection={connection => !saving && (connection.source === "scene-entry" ? !!props.onSetSceneEntry && !!scene.states?.some(state => connection.target === `state:${state.state_id}`)
          : canWire && (sketchConnection(scene, layout, connection) !== null || machineInputConnection(scene, connection) !== null || (!!props.onConnectCheck && checkOutcomeConnection(scene, connection) !== null)))}
        onConnect={connection => {
          if (connection.source === "scene-entry" && connection.target?.startsWith("state:") && !saving) { void props.onSetSceneEntry?.(connection.target.slice(6)); return; }
          if (!canWire || saving) return;
          const sketch = sketchConnection(scene, layout, connection); if (sketch) { void persistLayout(sketch); return; }
          const check = props.onConnectCheck && checkOutcomeConnection(scene, connection);
          if (check) { setPendingInput(null); setPendingCheck(check); return; }
          setPendingCheck(null);
          const pending = machineInputConnection(scene, connection);
          const data = nodes.find(node => node.id === connection.source)?.data as StateData | undefined;
          if (!pending || !data || !inputs.includes(pending.source)) return;
          const kinds = availablePhysicalEventKinds(machineStateCardData(data).graphNode, pending.source, eventKinds);
          if (kinds.length === 1) void props.onConnectInput?.(pending, kinds[0], true);
          else if (kinds.length) setPendingInput({ ...pending, kinds, kind: kinds[0]!, assign: true });
        }}
        onNodesChange={changes => setNodes(current => { const next = containMachineFrames(applyNodeChanges(changes, current)); nodesRef.current = next; return next; })}
        onNodeClick={(_event, node) => { if (stateTool || machineTool) return; setFrontMachine(node.parentId ?? node.id); if (node.type === "machineGroup") onSelect({ kind: "machine", id: node.id.slice(8) }); else if (node.type === "stateCard") onSelect({ kind: "state", id: node.data.stateId }); }}
        onEdgeClick={(_event, edge) => { if (edge.id === "scene-entry-edge") { viewportElement.current?.focus(); onSelect({ kind: "sceneEntry" }); return; } setSelectedPath(edge.id); const id = `route-actions:${edge.data?.routeId}`; onSelect(layout.checks?.[id] ? { kind: "flowchart", id } : { kind: "machineRoute", id: String(edge.data?.routeId) }); }}
        onPaneClick={() => { if (!machineTool && !stateTool) onSelect({ kind: "scene" }); }}
        onNodeDragStart={(_event, node) => { dragging.current = true; dragStartNodes.current = nodes; setMovingStateLayout(null); setFrontMachine(node.parentId ?? node.id); }}
        onNodeDrag={(_event, node) => { if (flow && node.type === "stateCard") setMovingStateLayout(routeMovedState(baseEdges, layout, node, id => flow.getInternalNode(id))); }}
        onNodeDragStop={(_event, node) => void saveMove(node)}
        onMove={(_event, view) => paintZoom(view.zoom)} onMoveEnd={(_event, view) => { paintZoom(view.zoom); if (!focusRef.current) onViewport?.(view); }}>
        <Background gap={24} /><Controls showInteractive={false} showFitView={false} />
        {!props.tracePreview && <Panel position="top-left"><MachineCreationPalette machines={logic.machines}
          onPlaceMachine={document?.project?.authoring_mode === "incremental_v1" ? () => { setMachineTool(value => !value); setStateTool(false); setActionTool(false); } : undefined} machineSelected={machineTool}
          onPlaceState={document?.project?.authoring_mode === "incremental_v1" ? () => { setStateTool(value => !value); setMachineTool(false); setActionTool(false); } : undefined} stateSelected={stateTool}
          triggerKinds={props.triggerKinds} onTrigger={kind => { const next = addTriggerSketch(layout, kind, insertionPoint()); void persistLayout(next.layout).then(ok => { if (ok) onSelect({ kind: "triggerDefinition", id: next.id }); }); }}
          canAddCheck={canEditLayout}
          canAddAction={canEditLayout} actionSelected={actionTool} onAction={() => setActionTool(value => !value)}
          selectedMachine={selection.kind === "machine" ? selection.id : selection.kind === "state" ? logic.machines.find(machine => machine.states.includes(selection.id))?.machine_id : focus ?? undefined}
          disabled={!canAuthor || saving} canAddMachine={canAddMachine && !focus}
          hasExecutionScopes={!!logic.execution_scopes}
          onMachine={(name, scope) => props.onCreateMachine?.(name, insertionPoint(), scope) ?? Promise.resolve(false)}
          onState={(machine, name) => props.onCreateState?.(machine, name, insertionPoint(machine)) ?? Promise.resolve(false)} /></Panel>}
        {pendingCheck && <Panel position="top-center" className="state-graph-trigger-panel">
          <strong>Connect this check outcome to {scene.states?.find(state => state.state_id === pendingCheck.targetState)?.display_name}?</strong>
          <p>This changes its destination, including every use of this flowchart. Other outcomes are unchanged.</p>
          <button className="button primary" disabled={!canWire || saving} onClick={() => void props.onConnectCheck?.(pendingCheck).then(ok => { if (ok) setPendingCheck(null); })}>Connect outcome</button>
          <button className="button secondary" onClick={() => setPendingCheck(null)}>Cancel</button>
        </Panel>}
        {pendingInput && <Panel position="top-center" className="state-graph-trigger-panel">
          <strong>Create transition: {scene.states?.find(state => state.state_id === pendingInput.sourceState)?.display_name} → {scene.states?.find(state => state.state_id === pendingInput.targetState)?.display_name}</strong>
          <label>Input event<select aria-label="Connection input event" disabled={!canWire} value={pendingInput.kind}
            onChange={event => setPendingInput({ ...pendingInput, kind: event.target.value as typeof pendingInput.kind, assign: false })}>
            {pendingInput.kinds.map(kind => <option key={kind}>{kind}</option>)}
          </select></label>
          {otherOwner && <p role="alert">This input belongs to another machine. Its receiver must be changed explicitly in the Scene inspector.</p>}
          <button className="button primary" disabled={!canWire || !!otherOwner} onClick={() => {
            void props.onConnectInput?.(pendingInput, pendingInput.kind, true).then(ok => { if (ok) setPendingInput(null); });
          }}>Create transition</button>
          <button className="button secondary" disabled={!canWire} onClick={() => setPendingInput(null)}>Cancel</button>
        </Panel>}
      </ReactFlow>
    </div>
    {layoutError && <div role="alert">{layoutError}</div>}
    <details className="machine-map-resources"><summary>Scene schedules, activation and presentation selectors</summary>
      <div>{logic.routes.filter(route => route.machine_ref === null).map(route => <button key={route.route_id} onClick={() => onSelect({ kind: "machineRoute", id: route.route_id })}>{machineEventName(scene, route.event_ref)}</button>)}
        {(logic.scene_activated || logic.time_reconcile) && <button onClick={() => onSelect({ kind: "scene" })}>Activation / clock reconciliation</button>}
      </div>{children}
    </details>
  </div>;
}
