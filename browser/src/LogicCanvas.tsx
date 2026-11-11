import { useEffect, useMemo, useRef } from "react";
import {
  ReactFlow,
  Background,
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
  Controls,
  Handle,
  Position,
  MarkerType,
  useNodesState,
  useNodesInitialized,
  useReactFlow,
  useViewport,
  useUpdateNodeInternals,
  type Node,
  type NodeProps,
  type Connection,
  type Edge,
} from "@xyflow/react";
import { triggerLabel, unfinishedConnection } from "./authoringFeedback";
import { moveActions, moveLabel } from "./visualAuthoring";
import {
  addCondition,
  attachFlow,
  conditionLabel,
  definitionFor,
  editableFlow,
  placeFlow,
  uses,
} from "./flowAuthoring";
import { Plus, ArrowRight } from "lucide-react";
import type { DocumentResult, Scene, Point, Command } from "./model";
import {
  createMachine,
  createState,
  routeDestination,
  connectRoute,
  isSimpleRoute,
  linearResponse,
} from "./model";
import type { Preview } from "./preview";
import {
  statePositions,
  machineFrame,
  placeMachine,
  moveItem,
  type Layout,
} from "./layout";
export type Selection = {
  kind:
    | "scene"
    | "machine"
    | "state"
    | "route"
    | "entry"
    | "asset"
    | "object"
    | "flow"
    | "action";
  nodeId?: string;
  index?: number;
  id: string;
};
export type Tool =
  | "select"
  | "machine"
  | "state"
  | "action"
  | "flow"
  | "condition";
type Data = {
  label: string;
  routes?: { id: string; label: string; status: string; unfinished: boolean }[];
  active?: boolean;
  paused?: boolean;
  selectedRoute?: string;
  add?: () => void;
  selectRoute?: (id: string) => void;
  tool?: Tool;
  [key: string]: unknown;
};
type CanvasNode = Node<Data>;
function MachineNode({ data }: NodeProps<CanvasNode>) {
  return (
    <div className="machine-frame">
      <header className="machine-handle">
        <span className="node-kind">Machine</span>
        <strong>{data.label}</strong>
      </header>
      <span className="machine-hint">
        {data.tool === "state" ? "Click here to place a State" : ""}
      </span>
    </div>
  );
}
function StateNode({ data, selected }: NodeProps<CanvasNode>) {
  return (
    <div
      className={`state-card ${selected ? "selected" : ""} ${data.active ? "active" : ""}`}
    >
      <Handle type="target" position={Position.Left} id="in" />
      <header>
        <span className="node-kind">
          {data.active
            ? data.paused
              ? "Active State · paused"
              : "Active State"
            : "State"}
        </span>
        <strong>{data.label}</strong>
      </header>
      <div className="trigger-list">
        {data.routes?.map((r) => (
          <div
            className={`trigger-row ${r.unfinished ? "unfinished-trigger" : ""}`}
            key={r.id}
          >
            <button
              className={`nodrag ${data.selectedRoute === r.id ? "selected-trigger" : ""}`}
              onClick={(event) => {
                event.stopPropagation();
                data.selectRoute?.(r.id);
              }}
            >
              {r.label}
              <small>{r.status}</small>
            </button>
            <Handle
              type="source"
              position={Position.Right}
              id={r.id}
              className={
                r.unfinished && data.selectedRoute === r.id
                  ? "connect-this-output"
                  : ""
              }
              aria-label={`${data.label}: ${r.label} output`}
            />
          </div>
        ))}
      </div>
      <button
        className="add-trigger nodrag"
        onClick={(event) => {
          event.stopPropagation();
          data.add?.();
        }}
      >
        <Plus size={14} /> Add trigger
      </button>
    </div>
  );
}
function EntryNode() {
  return (
    <div className="entry-node">
      <ArrowRight size={18} />
      <span>Initial State</span>
      <Handle type="source" position={Position.Right} id="entry" />
    </div>
  );
}
function FlowNode({ id, data, selected }: NodeProps<CanvasNode>) {
  const { zoom } = useViewport();
  const detailed = selected && zoom >= 0.85;
  const update = useUpdateNodeInternals();
  useEffect(() => {
    update(id);
  }, [detailed, data.label, data.hasCheck, id, update]);
  return (
    <div
      className={`flow-card ${selected ? "selected" : ""} ${detailed ? "detailed" : ""}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        id="in"
        aria-label={`${data.label} input`}
      />
      <header>
        <span className="node-kind">
          Flowchart · {data.hasCheck ? "condition" : "blank"}
        </span>
        <strong>{data.label}</strong>
      </header>
      {detailed ? (
        <div className="flow-inside">
          <span className="flow-in-arrow">→</span>
          <button
            className="flow-check nodrag nopan"
            onClick={(e) => {
              e.stopPropagation();
              (data.editCheck as () => void)?.();
            }}
          >
            {data.hasCheck ? String(data.checkLabel) : "Add condition"}
          </button>
          {!!data.hasCheck && (
            <>
              <span className="flow-true">True →</span>
              <div className="flow-false">↓ False</div>
              <div className="flow-blocked">
                Blocked <small>No State change</small>
              </div>
            </>
          )}
        </div>
      ) : (
        <small className="flow-summary">{String(data.checkLabel)}</small>
      )}
      <span className="flow-out-label">{data.hasCheck ? "Pass" : "Out"}</span>
      <Handle
        type="source"
        position={Position.Right}
        id="out"
        aria-label={`${data.label} ${data.hasCheck ? "Pass" : "Out"} output`}
      />
      {!detailed && !!data.hasCheck && (
        <div className="flow-blocked compact">False → Blocked</div>
      )}
      {!data.wired && (
        <small className="flow-unwired">Input not connected</small>
      )}
    </div>
  );
}
const nodeTypes = {
  machine: MachineNode,
  state: StateNode,
  entry: EntryNode,
  flow: FlowNode,
};
type ActionEdgeData = {
  actions: { label: string; selected: boolean; select: () => void }[];
  self: boolean;
};
function ActionEdge(props: EdgeProps<Edge<ActionEdgeData>>) {
  const { sourceX: sx, sourceY: sy, targetX: tx, targetY: ty, data } = props;
  const [normal] = getSmoothStepPath(props);
  const path = data?.self
    ? `M ${sx} ${sy} L ${sx + 180} ${sy} L ${sx + 180} ${sy + 120} L ${tx - 40} ${sy + 120} L ${tx - 40} ${ty} L ${tx} ${ty}`
    : normal;
  const ref = useRef<SVGPathElement>(null);
  const [points, setPoints] = useNodesState<Node>([]);
  useEffect(() => {
    if (!ref.current) return;
    const length = ref.current.getTotalLength();
    setPoints(
      (data?.actions ?? []).map((_, i) => {
        const p = ref.current!.getPointAtLength(
          (length * (i + 1)) / ((data?.actions.length ?? 0) + 1),
        );
        return { id: String(i), position: { x: p.x, y: p.y }, data: {} };
      }),
    );
  }, [path, data?.actions.length]);
  return (
    <>
      <BaseEdge {...props} path={path} />
      <path d={path} ref={ref} fill="none" stroke="none" />
      <EdgeLabelRenderer>
        {data?.actions.map((a, i) => (
          <div
            key={i}
            className="wire-action nodrag nopan"
            style={{
              transform: `translate(-50%,-50%) translate(${points[i]?.position.x ?? sx}px,${points[i]?.position.y ?? sy}px)`,
            }}
          >
            <button
              aria-label={`Action ${i + 1}: ${a.label}`}
              title={a.label}
              className={a.selected ? "chosen" : ""}
              onClick={(e) => {
                e.stopPropagation();
                a.select();
              }}
            >
              <span>{i + 1}</span>
            </button>
            <small>{a.label}</small>
          </div>
        ))}
      </EdgeLabelRenderer>
    </>
  );
}
const edgeTypes = { actions: ActionEdge };
export function LogicCanvas({
  document,
  scene,
  tool,
  selection,
  preview,
  paused,
  setTool,
  select,
  addTrigger,
  addAction,
  apply,
  layout,
  move,
  busy,
  focusConnection,
}: {
  document: DocumentResult;
  scene: Scene;
  tool: Tool;
  selection: Selection;
  preview: Preview | null;
  paused: boolean;
  setTool: (tool: Tool) => void;
  select: (s: Selection) => void;
  addTrigger: (state: string) => void;
  addAction: (routeId: string) => void;
  layout: Layout;
  busy: boolean;
  focusConnection: { routeId: string; flowId?: string; token: number } | null;
  move: (kind: "state" | "machine" | "flow", id: string, point: Point) => void;
  apply: (
    build: (scene: Scene, document: DocumentResult) => Command[],
    after?: () => void,
    layoutChange?: (layout: Layout, result: DocumentResult) => Layout,
  ) => void;
}) {
  const flow = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState<CanvasNode>([]);
  const dragStart = useRef<Point | null>(null);
  const nodesInitialized = useNodesInitialized();
  const focused = useRef<number | null>(null);
  useEffect(() => {
    if (
      !focusConnection ||
      !nodesInitialized ||
      focused.current === focusConnection.token
    )
      return;
    const route = scene.machine_logic.routes.find(
      (r) => r.route_id === focusConnection.routeId,
    );
    if (!route) return;
    const targets = (
      focusConnection.flowId
        ? ["f:" + focusConnection.flowId]
        : route.from_states.map((id) => "s:" + id)
    )
      .map((id) => flow.getNode(id))
      .filter((n): n is Node => !!n);
    if (!targets.length) return;
    const frame = requestAnimationFrame(() => {
      focused.current = focusConnection.token;
      void flow.fitView({
        nodes: targets,
        padding: 0.65,
        minZoom: 0.7,
        maxZoom: 1.2,
        duration: 200,
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusConnection, nodesInitialized, scene, flow]);
  const editable =
    document.document.project.execution_semantics === "terminal_order_v1";
  const positions = useMemo(
    () => statePositions(document, scene, layout),
    [document, scene, layout],
  );
  useEffect(() => {
    const next: CanvasNode[] = [];
    scene.machine_logic.machines.forEach((machine, index) => {
      const frame = machineFrame(document, scene, layout, machine.machine_id);
      const left = frame.x,
        top = frame.y,
        right = left + frame.width,
        bottom = top + frame.height;
      next.push({
        id: `m:${machine.machine_id}`,
        type: "machine",
        position: { x: left, y: top },
        style: { width: right - left, height: bottom - top },
        data: { label: machine.display_name, tool },
        dragHandle: ".machine-handle",
        selected:
          selection.kind === "machine" && selection.id === machine.machine_id,
      });
      next.push({
        id: `e:${machine.machine_id}`,
        type: "entry",
        parentId: `m:${machine.machine_id}`,
        position: { x: 25, y: 75 },
        draggable: false,
        data: { label: "Initial State" },
        selected:
          selection.kind === "entry" && selection.id === machine.machine_id,
      });
      for (const id of machine.states) {
        const state = scene.states.find((s) => s.state_id === id);
        if (!state) continue;
        const routes = scene.machine_logic.routes
          .filter((r) => r.from_states.includes(id))
          .map((r) => {
            const destination = routeDestination(r);
            return {
              id: r.route_id,
              label: triggerLabel(scene, r),
              unfinished: !!unfinishedConnection(scene, r),
              status: !isSimpleRoute(r)
                ? "Response graph"
                : destination === undefined
                  ? "Connect output →"
                  : destination === null
                    ? "Stay"
                    : "",
            };
          });
        next.push({
          id: `s:${id}`,
          type: "state",
          parentId: `m:${machine.machine_id}`,
          position: { x: positions[id].x - left, y: positions[id].y - top },
          data: {
            label: state.display_name,
            routes,
            selectedRoute:
              selection.kind === "route" ? selection.id : undefined,
            active: preview?.machines?.some(
              (m) => m.machine_id === machine.machine_id && m.state_id === id,
            ),
            paused,
            add: () => addTrigger(id),
            selectRoute: (routeId) => select({ kind: "route", id: routeId }),
          },
          selected: selection.kind === "state" && selection.id === id,
        });
      }
    });
    (scene.machine_logic.flowchart_links ?? []).forEach((link, i) => {
      const def = definitionFor(document, scene, link.flowchart_id);
      const instance = uses(scene, link.flowchart_id)[0];
      next.push({
        id: "f:" + link.flowchart_id,
        type: "flow",
        position: layout.scenes[scene.scene_id]?.flows?.[link.flowchart_id] ?? {
          x: 760 + i * 380,
          y: 240,
        },
        data: {
          label: def?.display_name ?? "Missing flowchart",
          hasCheck: !!def?.parameters.length,
          checkLabel: conditionLabel(def, instance?.call),
          wired: !!instance,
          editCheck: () => {
            select({ kind: "flow", id: link.flowchart_id });
            if (def && editableFlow(def) && !def.parameters.length)
              apply((_s, d) => addCondition(d, def.flowchart_id));
          },
        },
        selected:
          selection.kind === "flow" && selection.id === link.flowchart_id,
      });
    });
    setNodes(next);
  }, [document, tool, layout]);
  useEffect(() => {
    setNodes((previous) =>
      previous.map((node) =>
        node.type === "state"
          ? {
              ...node,
              data: {
                ...node.data,
                active: preview?.machines?.some(
                  (m) =>
                    m.machine_id === node.parentId?.slice(2) &&
                    m.state_id === node.id.slice(2),
                ),
                paused,
              },
            }
          : node,
      ),
    );
  }, [preview, paused, document, setNodes]);
  useEffect(() => {
    setNodes((previous) =>
      previous.map((node) => ({
        ...node,
        data: {
          ...node.data,
          selectedRoute: selection.kind === "route" ? selection.id : undefined,
        },
        selected:
          node.id ===
          `${selection.kind === "machine" ? "m" : selection.kind === "state" ? "s" : selection.kind === "entry" ? "e" : selection.kind === "flow" ? "f" : "?"}:${selection.id}`,
      })),
    );
  }, [selection, setNodes]);
  const edges: Edge[] = [];
  scene.machine_logic.machines.forEach((m) => {
    if (m.entry_state && scene.states.some((s) => s.state_id === m.entry_state))
      edges.push({
        id: `entry:${m.machine_id}`,
        source: `e:${m.machine_id}`,
        sourceHandle: "entry",
        target: `s:${m.entry_state}`,
        targetHandle: "in",
        type: "smoothstep",
        selected: selection.kind === "entry" && selection.id === m.machine_id,
        style: {
          stroke: "#62a98d",
          strokeWidth:
            selection.kind === "entry" && selection.id === m.machine_id ? 4 : 2,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#62a98d" },
      });
  });
  scene.machine_logic.routes.forEach((r) => {
    const target = routeDestination(r);
    const call = linearResponse(r)?.calls[0];
    const alias = call?.flowchart_ref as string | undefined;
    const shownFlow =
      alias &&
      scene.machine_logic.flowchart_links?.some(
        (l) => l.flowchart_id === alias,
      );
    if (shownFlow)
      r.from_states.forEach((source) =>
        edges.push({
          id: `flow-in:${r.route_id}:${source}`,
          source: "s:" + source,
          sourceHandle: r.route_id,
          target: "f:" + alias,
          targetHandle: "in",
          type: "smoothstep",
          style: { stroke: "#4c9ce5", strokeWidth: 2.5 },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#4c9ce5" },
        }),
      );
    if (
      target === undefined ||
      (target && !scene.states.some((s) => s.state_id === target))
    )
      return;
    (shownFlow ? r.from_states.slice(0, 1) : r.from_states).forEach((source) =>
      edges.push({
        id: `route:${r.route_id}:${source}`,
        source: shownFlow ? "f:" + alias : `s:${source}`,
        sourceHandle: shownFlow ? "out" : r.route_id,
        target: `s:${target ?? source}`,
        targetHandle: "in",
        type: "actions",
        data: {
          self: !shownFlow && (target === null || target === source),
          actions: moveActions(r).map((a) => ({
            label: moveLabel(a.action, scene),
            selected:
              selection.kind === "action" &&
              selection.id === r.route_id &&
              selection.nodeId === a.nodeId &&
              selection.index === a.index,
            select: () =>
              select({
                kind: "action",
                id: r.route_id,
                nodeId: a.nodeId,
                index: a.index,
              }),
          })),
        },
        style: {
          stroke: "#4c9ce5",
          strokeWidth:
            selection.kind === "route" && selection.id === r.route_id ? 4 : 2.5,
        },
        selected: selection.kind === "route" && selection.id === r.route_id,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#4c9ce5" },
      }),
    );
  });
  function place(event: React.MouseEvent, machine?: string) {
    const point = flow.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    if (tool === "flow") {
      placeNewFlow(point);
    } else if (tool === "machine") {
      setTool("select");
      let id = "";
      apply(
        (s) => {
          const added = createMachine(s);
          id = added.id;
          return added.commands;
        },
        () => select({ kind: "machine", id }),
        (current) => placeMachine(current, scene.scene_id, id, point),
      );
    } else if (tool === "state" && machine) {
      setTool("select");
      let id = "";
      apply(
        (s) => {
          const added = createState(s, machine, point);
          id = added.id;
          return added.commands;
        },
        () => select({ kind: "state", id }),
      );
    } else select({ kind: "scene", id: scene.scene_id });
  }
  function placeNewFlow(point: Point, routeId?: string) {
    setTool("select");
    let id = "";
    apply(
      (s, d) => {
        const added = placeFlow(d, s);
        id = added.id;
        return [
          ...added.commands,
          ...(routeId ? attachFlow(s, id, added.definition, routeId) : []),
        ];
      },
      () => select({ kind: "flow", id }),
      (l, d) =>
        moveItem(
          l,
          d,
          d.document.scenes.find((s) => s.scene_id === scene.scene_id)!,
          "flow",
          id,
          point,
        ),
    );
  }
  function connect(connection: Connection) {
    if (
      connection.target?.startsWith("f:") &&
      connection.source?.startsWith("s:") &&
      connection.sourceHandle
    ) {
      const alias = connection.target.slice(2);
      apply((s, d) =>
        attachFlow(
          s,
          alias,
          definitionFor(d, s, alias)!,
          connection.sourceHandle!,
        ),
      );
      return;
    }
    if (!connection.target?.startsWith("s:")) return;
    const target = connection.target.slice(2);
    if (connection.source?.startsWith("e:"))
      apply((s) => [
        {
          kind: "scene.machine.set_entry",
          scene_id: s.scene_id,
          machine_id: connection.source!.slice(2),
          state_id: target,
        },
      ]);
    else if (connection.source?.startsWith("f:")) {
      apply((s) => {
        const instance = uses(s, connection.source!.slice(2))[0];
        if (!instance)
          throw Error("Connect a trigger to this flowchart input first.");
        return [connectRoute(s, instance.route.route_id, target)];
      });
    } else if (connection.sourceHandle)
      apply((s) => [connectRoute(s, connection.sourceHandle!, target)]);
  }
  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodesChange={onNodesChange}
      onConnect={connect}
      isValidConnection={(c) =>
        !!c.target &&
        !!c.source &&
        (c.target.startsWith("s:")
          ? c.source.startsWith("s:") ||
            c.source.startsWith("e:") ||
            c.source.startsWith("f:")
          : c.target.startsWith("f:") &&
            c.source.startsWith("s:") &&
            uses(scene, c.target.slice(2)).length === 0)
      }
      deleteKeyCode={null}
      minZoom={0.25}
      maxZoom={2.5}
      fitView
      fitViewOptions={{ padding: 0.18 }}
      panOnDrag={tool === "select" ? [0, 1, 2] : [1, 2]}
      nodesDraggable={editable && !busy && tool === "select"}
      nodesConnectable={editable}
      onPaneClick={(event) => place(event)}
      onNodeClick={(event, node) => {
        if (
          node.type === "machine" &&
          (tool === "state" || tool === "flow") &&
          !(event.target as Element).closest(".machine-handle")
        )
          place(event, node.id.slice(2));
        else if (node.type === "flow" && tool === "condition") {
          const alias = node.id.slice(2);
          select({ kind: "flow", id: alias });
          if (!definitionFor(document, scene, alias)?.parameters.length)
            apply((s, d) =>
              addCondition(d, definitionFor(d, s, alias)!.flowchart_id),
            );
        } else
          select({
            kind:
              node.type === "state"
                ? "state"
                : node.type === "entry"
                  ? "entry"
                  : node.type === "flow"
                    ? "flow"
                    : "machine",
            id: node.id.slice(2),
          });
      }}
      onEdgeClick={(event, edge) => {
        const id = edge.id.split(":")[1];
        if (tool === "flow" && edge.id.startsWith("route:")) {
          placeNewFlow(
            flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }),
            id,
          );
        } else if (tool === "action" && edge.id.startsWith("route:")) {
          setTool("select");
          addAction(id);
        } else
          select({
            kind: edge.id.startsWith("entry:") ? "entry" : "route",
            id,
          });
      }}
      onNodeDragStart={(_, node) => {
        dragStart.current = { ...node.position };
        select({
          kind:
            node.type === "machine"
              ? "machine"
              : node.type === "flow"
                ? "flow"
                : "state",
          id: node.id.slice(2),
        });
      }}
      onNodeDragStop={(_, node) => {
        if (
          dragStart.current &&
          node.position.x === dragStart.current.x &&
          node.position.y === dragStart.current.y
        ) {
          dragStart.current = null;
          return;
        }
        if (node.type === "state") {
          const parent = flow.getNode(node.parentId!);
          move("state", node.id.slice(2), {
            x: node.position.x + (parent?.position.x ?? 0),
            y: node.position.y + (parent?.position.y ?? 0),
          });
        } else if (node.type === "machine")
          move("machine", node.id.slice(2), node.position);
        else if (node.type === "flow")
          move("flow", node.id.slice(2), node.position);
        dragStart.current = null;
      }}
      onPaneContextMenu={(event) => event.preventDefault()}
    >
      <Background color="#c8d5cc" gap={22} />
      <Controls showInteractive={false} />
      <div className="canvas-hint">
        {tool === "flow"
          ? "Click empty space for an unwired flowchart, or a transition to insert before its actions"
          : tool === "condition"
            ? "Click a blank flowchart to add its first condition"
            : tool === "action"
              ? "Click a transition line to place an action"
              : tool === "state"
                ? "Click inside a machine to place a State"
                : tool === "machine"
                  ? "Click the canvas to place a machine"
                  : "Drag an output to an input · drag the background to pan"}
      </div>
      <button
        className="fit-button"
        onClick={() => flow.fitView({ padding: 0.18, duration: 200 })}
      >
        Fit view
      </button>
    </ReactFlow>
  );
}
