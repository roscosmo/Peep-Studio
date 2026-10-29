import { useEffect, useMemo, useRef, useState } from "react";
import { ReactFlow, Background, Controls, Panel, NodeResizer, applyNodeChanges, useViewport, type Node, type NodeProps, type ReactFlowInstance } from "@xyflow/react";
import { FlowchartCanvas } from "./Flowcharts";
import { arrangeFlowchart } from "./flowchartPresentation";
import { flowGeometry } from "./flowchartGeometry";
import { newFlowchart } from "./flowchartModel";
import { addDisconnectedFlowNode } from "./flowchartInteraction";
import { displayedFlowchart, flowchartGroupId, movedFlowchartLayout } from "./flowchartWorkspaceLayout";
import type { SceneLayout } from "../electron/studioLayout";
import type { SceneSelection } from "./SceneInspection";
import type { CallableFlowchart, SceneDocument, ProjectDocument, PreviewSnapshot } from "./types";
type ChartNode = Node<{ chart: CallableFlowchart; scene: SceneDocument; document: ProjectDocument; preview: PreviewSnapshot | null;
  frame: { x: number; y: number; width: number; height: number }; offset: { x: number; y: number }; canResize: boolean;
  onResizeStart: () => void;
  onResizeEnd: (frame: { x: number; y: number; width: number; height: number }, offset: { x: number; y: number }) => void;
  selection: SceneSelection; disabled: boolean; onSelect: (selection: SceneSelection) => void; onMove: (chart: CallableFlowchart) => void;
  tool: "decision" | "actions" | null; onPlaced: () => void;
  onEdit: (chart: CallableFlowchart) => void }, "flowchartGroup">;
function placeChartNode(data: ChartNode["data"], kind: "decision" | "actions", point: { x: number; y: number }) {
  if (data.disabled || kind === "actions") return;
  const { id, chart } = addDisconnectedFlowNode(data.chart, kind, { x: Math.max(0, point.x), y: Math.max(100, point.y) });
  data.onEdit(chart);
  data.onSelect({ kind: "flowchart", id: data.chart.flowchart_id, nodeId: id }); data.onPlaced();
}
function ChartGroup({ data }: NodeProps<ChartNode>) {
  const { zoom } = useViewport();
  const resizeStart = useRef({ frame: data.frame, offset: data.offset });
  const [offset, setOffset] = useState(data.offset);
  useEffect(() => setOffset(data.offset), [data.offset.x, data.offset.y]);
  return <div className="flowchart-workspace-group machine-map-group">
    <NodeResizer isVisible={data.canResize} minWidth={320} minHeight={160}
      handleClassName="flowchart-frame-corner" lineClassName="flowchart-frame-edge"
      onResizeStart={() => { resizeStart.current = { frame: data.frame, offset: data.offset }; data.onResizeStart(); }}
      onResize={(_event, frame) => setOffset({ x: resizeStart.current.offset.x + resizeStart.current.frame.x - frame.x, y: resizeStart.current.offset.y + resizeStart.current.frame.y - frame.y })}
      onResizeEnd={(_event, frame) => data.onResizeEnd(frame, { x: resizeStart.current.offset.x + resizeStart.current.frame.x - frame.x, y: resizeStart.current.offset.y + resizeStart.current.frame.y - frame.y })} />
    <div className="flowchart-group-grip machine-map-group-handle" title="Drag to move this flowchart">⠿ {data.chart.display_name}</div>
    <div className="nodrag flowchart-frame-content" style={{ left: offset.x, top: offset.y + 36 }} onDragOver={event => { if (!data.disabled && event.dataTransfer.types.includes("application/x-peep-flow-node")) event.preventDefault(); }}
      onDrop={event => {
        const kind = event.dataTransfer.getData("application/x-peep-flow-node"); if (data.disabled || !["decision", "actions"].includes(kind)) return;
        event.preventDefault(); event.stopPropagation(); const rect = event.currentTarget.getBoundingClientRect();
        placeChartNode(data, kind as "decision" | "actions", { x: (event.clientX - rect.left) / zoom, y: (event.clientY - rect.top) / zoom });
      }}><FlowchartCanvas {...data} actionTool={data.tool === "actions"} onActionPlaced={data.onPlaced} zoom={zoom} onPlace={data.tool === "decision" ? point => placeChartNode(data, "decision", point) : undefined} /></div>
  </div>;
}
const nodeTypes = { flowchartGroup: ChartGroup };
const emptyLayout: SceneLayout = { nodes: {}, paths: {} };
export function FlowchartsWorkspace({ scene, document, preview, selection, onSelect, layout = emptyLayout, onApplyLayout,
  canMove, canEdit, limit, onApply, focusRequest, viewport, onViewport, pendingEdits = false }: {
  pendingEdits?: boolean;
  viewport?: { x: number; y: number; zoom: number }; onViewport?: (view: { x: number; y: number; zoom: number }) => void;
  scene: SceneDocument; document: ProjectDocument; preview: PreviewSnapshot | null; selection: SceneSelection; onSelect: (selection: SceneSelection) => void;
  layout?: SceneLayout; onApplyLayout: (layout: SceneLayout) => Promise<boolean>; canMove: boolean; canEdit: boolean; limit: number;
  onApply: (charts: CallableFlowchart[]) => Promise<boolean>; focusRequest: { id: string; serial: number } | null;
}) {
  const [flow, setFlow] = useState<ReactFlowInstance<ChartNode> | null>(null);
  const [saving, setSaving] = useState(false), [error, setError] = useState("");
  const [tool, setTool] = useState<"decision" | "actions" | null>(null);
  const dragging = useRef(false);
  const charts = scene.machine_logic?.flowcharts ?? [];
  const save = async (next: SceneLayout) => {
    if (!canMove || saving) return;
    setSaving(true); setError("");
    try { if (!await onApplyLayout(next)) setError("Layout was not saved; previous positions restored."); }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
    finally { setSaving(false); }
  };
  const built = useMemo(() => {
    let rowY = 40, rowHeight = 0, rowX = 40;
    return charts.map((chart, index) => {
      const displayed = displayedFlowchart(chart, layout);
      const geometry = flowGeometry(displayed, scene);
      const groupId = flowchartGroupId(chart.flowchart_id);
      const offset = layout.nodes[`${groupId}:origin`] ?? { x: 0, y: 0 };
      const width = layout.frames?.[groupId]?.width ?? geometry.width;
      const height = layout.frames?.[groupId]?.height ?? geometry.height + 36;
      if (index > 0 && index % 2 === 0) { rowY += rowHeight + 80; rowHeight = 0; rowX = 40; }
      const position = layout.nodes[flowchartGroupId(chart.flowchart_id)] ?? { x: rowX, y: rowY };
      rowX += width + 80;
      rowHeight = Math.max(rowHeight, height);
      return { id: flowchartGroupId(chart.flowchart_id), type: "flowchartGroup" as const, position, style: { width, height },
        dragHandle: ".flowchart-group-grip", draggable: canMove && !saving, selectable: false,
        data: { chart: displayed, scene, document, selection, preview, onSelect, disabled: !canMove || !canEdit || saving || pendingEdits,
          frame: { ...position, width, height }, offset, canResize: canMove && !saving,
          onResizeStart: () => { dragging.current = true; },
          onResizeEnd: (frame: ChartNode["data"]["frame"], nextOffset: ChartNode["data"]["offset"]) => { dragging.current = false; void save({ ...layout,
            nodes: { ...layout.nodes, [groupId]: { x: frame.x, y: frame.y }, [`${groupId}:origin`]: nextOffset },
            frames: { ...layout.frames, [groupId]: { width: frame.width, height: frame.height } } }); },
          tool, onPlaced: () => setTool(null),
          onMove: (next: CallableFlowchart) => { void save(movedFlowchartLayout(layout, next)); },
          onEdit: (next: CallableFlowchart) => { if (pendingEdits) { setError("An edit is still being stored. Try again when it finishes."); return; } if (canEdit) void onApply(charts.map(item => item.flowchart_id === next.flowchart_id ? next : item)); } } };
    });
  }, [scene, document, selection, preview, layout, canMove, saving, onSelect, onApplyLayout, canEdit, onApply, pendingEdits, tool]);
  const [nodes, setNodes] = useState<ChartNode[]>(built);
  useEffect(() => { if (!dragging.current) setNodes(built); }, [built]);
  const focused = useRef<number | null>(null);
  useEffect(() => {
    if (!flow || !focusRequest || focused.current === focusRequest.serial || !charts.some(chart => chart.flowchart_id === focusRequest.id)) return;
    if (!flow.getNode(flowchartGroupId(focusRequest.id))?.measured?.width) return;
    const frame = requestAnimationFrame(() => {
      focused.current = focusRequest.serial;
      void flow.fitView({ nodes: [{ id: flowchartGroupId(focusRequest.id) }], padding: 0.15, maxZoom: 1 });
    });
    return () => cancelAnimationFrame(frame);
  }, [flow, focusRequest, charts, nodes]);
  return <div className="machine-map-shell" onKeyDownCapture={event => { if (event.key === "Escape") setTool(null); }}>
    <div className="machine-map-toolbar"><strong>All flowcharts · {scene.display_name}</strong>
      <button onClick={() => void flow?.fitView({ padding: 0.15, maxZoom: 1 })}>Fit all</button>
      <button disabled={!canMove || saving || selection.kind !== "flowchart"} onClick={() => {
        if (selection.kind !== "flowchart") return;
        const chart = charts.find(c => c.flowchart_id === selection.id);
        if (chart) {
          const next = movedFlowchartLayout(layout, arrangeFlowchart(chart, scene));
          const id = flowchartGroupId(chart.flowchart_id);
          next.frames = { ...next.frames }; delete next.frames[id];
          next.nodes = { ...next.nodes, [`${id}:origin`]: { x: 0, y: 0 } };
          void save(next);
        }
      }}>Arrange selected flowchart</button>
      <span>{tool === "actions" ? "Click a transition line to insert an unconfigured action. Escape cancels." : tool ? "Click to place an unconnected condition. Escape cancels." : "Drag red output → green input to connect · drag node body to move · middle-drag to pan"}</span>
    </div>
    {selection.kind === "flowchart" && layout.checks?.[selection.id] && <div className="machine-map-toolbar">
      <span>Edits are kept automatically. Finish incomplete wiring or fields before running or building.</span>
      {!layout.checks[selection.id].definitionOnly && (["source", "target"] as const).map(field => <button key={field} disabled={!canMove || saving || pendingEdits} onClick={() => {
        const check = { ...layout.checks![selection.id] }; delete check[field]; void save({ ...layout, checks: { ...layout.checks, [selection.id]: check } });
      }}>Disconnect {field === "source" ? "input" : "output"}</button>)}
      {!layout.checks[selection.id].definitionOnly && !layout.checks[selection.id].routeId && <button disabled={!canMove || saving || pendingEdits} onClick={() => { const checks = { ...layout.checks }; delete checks[selection.id]; void save({ ...layout, checks }); }}>Delete check</button>}
    </div>}
    {!charts.length && <p>No flowcharts in this Scene. Create one to begin.</p>}
    <div className="machine-map-viewport"><ReactFlow<ChartNode> nodes={nodes} nodeTypes={nodeTypes} onInit={setFlow}
      defaultViewport={viewport ?? { x: 30, y: 30, zoom: 0.7 }} onMoveEnd={(_event, view) => onViewport?.(view)} minZoom={0.1} maxZoom={2} panOnDrag={[1]} zoomOnDoubleClick={false}
      nodesConnectable={false} elementsSelectable={false} deleteKeyCode={null}
      onPaneClick={event => {
        if (!tool) { onSelect({ kind: "scene" }); return; }
        if (!flow) return;
        const node = selection.kind === "flowchart" ? nodes.find(item => item.data.chart.flowchart_id === selection.id) : nodes.length === 1 ? nodes[0] : undefined;
        if (!node) { setError("Select the flowchart to add to, or click inside its box."); return; }
        const point = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
        placeChartNode(node.data, tool, { x: point.x - node.position.x - node.data.offset.x, y: point.y - node.position.y - 36 - node.data.offset.y });
      }}
      onNodesChange={changes => setNodes(current => applyNodeChanges(changes, current))}
      onNodeDragStart={() => { dragging.current = true; }}
      onNodeDragStop={(_event, node) => { dragging.current = false; void save({ ...layout, nodes: { ...layout.nodes, [node.id]: node.position } }); }}>
      <Panel position="top-left"><div role="toolbar" aria-label="Flowchart creation tools" className="scene-flow-tool-palette flowchart-canvas-palette">
        {(["decision", "actions"] as const).map(kind => <button key={kind} aria-label={kind === "decision" ? "Condition tool" : "Action tool"}
          title={kind === "decision" ? "Condition: click then place, or drag" : "Action: click then place, or drag"} aria-pressed={tool === kind}
          draggable={canEdit && !saving && !pendingEdits} disabled={!canEdit || saving || pendingEdits}
          onClick={() => setTool(current => current === kind ? null : kind)} onDragStart={event => event.dataTransfer.setData("application/x-peep-flow-node", kind)}>
          <svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><polygon points={kind === "decision" ? "7,2 19,2 25,12 19,22 7,22 1,12" : "13,1 25,12 13,23 1,12"} fill={kind === "decision" ? "#dbeaff" : "#e7eeea"} stroke="#759ac5" strokeWidth="2" /></svg>
        </button>)}
        <button aria-label="New flowchart" title="New flowchart" disabled={!canEdit || saving || pendingEdits || charts.length >= limit} onClick={() => {
          const next = { ...newFlowchart(), root: "", nodes: [] }; void onApply([...charts, next]).then(ok => { if (ok) onSelect({ kind: "flowchart", id: next.flowchart_id }); });
        }}>＋</button>
      </div></Panel>
      <Background gap={24} /><Controls showInteractive={false} />
    </ReactFlow></div>
    {error && <div role="alert">{error}</div>}
  </div>;
}
