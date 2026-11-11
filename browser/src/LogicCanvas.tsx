import { useEffect, useMemo, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  MarkerType,
  useNodesState,
  useReactFlow,
  type Node,
  type NodeProps,
  type Connection,
  type Edge,
} from "@xyflow/react";
import { Plus, ArrowRight } from "lucide-react";
import type { DocumentResult, Scene, Point, Command } from "./model";
import {
  createMachine,
  createState,
  routeDestination,
  connectRoute,
  isSimpleRoute,
} from "./model";
import type { Preview } from "./preview";
import {
  statePositions,
  machineFrame,
  placeMachine,
  type Layout,
} from "./layout";
export type Selection = {
  kind: "scene" | "machine" | "state" | "route" | "entry";
  id: string;
};
export type Tool = "select" | "machine" | "state";
type Data = {
  label: string;
  routes?: { id: string; label: string; status: string }[];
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
          <div className="trigger-row" key={r.id}>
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
            <Handle type="source" position={Position.Right} id={r.id} />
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
const nodeTypes = { machine: MachineNode, state: StateNode, entry: EntryNode };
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
  apply,
  layout,
  move,
  busy,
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
  layout: Layout;
  busy: boolean;
  move: (kind: "state" | "machine", id: string, point: Point) => void;
  apply: (
    build: (scene: Scene, document: DocumentResult) => Command[],
    after?: () => void,
    layoutChange?: (layout: Layout, result: DocumentResult) => Layout,
  ) => void;
}) {
  const flow = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState<CanvasNode>([]);
  const dragStart = useRef<Point | null>(null);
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
            const action = scene.input_actions.find(
              (a) => a.action_id === r.event_ref,
            );
            const destination = routeDestination(r);
            return {
              id: r.route_id,
              label: action
                ? `${action.logical_source.replace("BUTTON_", "").replace("JOY_", "")} · ${action.event_kind ?? "press"}`
                : r.event_ref,
              status: !isSimpleRoute(r)
                ? "Response graph"
                : destination === undefined
                  ? "Not connected"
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
            active: preview?.machines?.some((m) => m.machine_id===machine.machine_id&&m.state_id === id),
            paused,
            add: () => addTrigger(id),
            selectRoute: (routeId) => select({ kind: "route", id: routeId }),
          },
          selected: selection.kind === "state" && selection.id === id,
        });
      }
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
          `${selection.kind === "machine" ? "m" : selection.kind === "state" ? "s" : selection.kind === "entry" ? "e" : "?"}:${selection.id}`,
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
    if (!target || !scene.states.some((s) => s.state_id === target)) return;
    r.from_states.forEach((source) =>
      edges.push({
        id: `route:${r.route_id}`,
        source: `s:${source}`,
        sourceHandle: r.route_id,
        target: `s:${target}`,
        targetHandle: "in",
        type: "smoothstep",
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
    if (tool === "machine") {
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
  function connect(connection: Connection) {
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
    else if (connection.sourceHandle)
      apply((s) => [connectRoute(s, connection.sourceHandle!, target)]);
  }
  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onConnect={connect}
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
          tool === "state" &&
          !(event.target as Element).closest(".machine-handle")
        )
          place(event, node.id.slice(2));
        else
          select({
            kind:
              node.type === "state"
                ? "state"
                : node.type === "entry"
                  ? "entry"
                  : "machine",
            id: node.id.slice(2),
          });
      }}
      onEdgeClick={(_, edge) =>
        select({
          kind: edge.id.startsWith("entry:") ? "entry" : "route",
          id: edge.id.slice(edge.id.indexOf(":") + 1),
        })
      }
      onNodeDragStart={(_, node) => {
        dragStart.current = { ...node.position };
        select({
          kind: node.type === "machine" ? "machine" : "state",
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
        dragStart.current = null;
      }}
      onPaneContextMenu={(event) => event.preventDefault()}
    >
      <Background color="#c8d5cc" gap={22} />
      <Controls showInteractive={false} />
      <div className="canvas-hint">
        {tool === "state"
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
