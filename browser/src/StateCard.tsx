import { useEffect } from "react";
import { Handle, Position, useUpdateNodeInternals } from "@xyflow/react";
import { Plus } from "lucide-react";
import {
  controlWidth,
  cardHeight,
  controls,
  outputPoint,
  rowRoutes,
  statePorts,
  STATE_WIDTH,
  type CardRoute,
} from "./stateConnections";
import "./StateCard.css";
export type StateCardData = {
  label: string;
  routes: CardRoute[];
  connectedEntries?: string[];
  active?: boolean;
  paused?: boolean;
  editable?: boolean;
  selectedRoute?: string;
  add: (source?: string) => void;
  selectRoute: (id: string) => void;
};
const side = {
  top: Position.Top,
  bottom: Position.Bottom,
  left: Position.Left,
  right: Position.Right,
};
export function StateCard({
  id,
  data,
  selected,
}: {
  id: string;
  data: StateCardData;
  selected?: boolean;
}) {
  const height = cardHeight(data.routes),
    rows = rowRoutes(data.routes);
  const update = useUpdateNodeInternals();
  useEffect(() => {
    update(id);
  }, [
    id,
    height,
    data.routes.map((r) => r.id + ":" + r.source).join("|"),
    update,
  ]);
  const box = { x: 0, y: 0, width: STATE_WIDTH, height };
  return (
    <div
      className={`peep-state ${selected ? "selected" : ""} ${data.active ? "runtime-active" : ""}`}
      style={{ height }}
      aria-label={data.label}
      aria-current={data.active ? "step" : undefined}
    >
      {[
        "entry-top-left",
        "entry-top-right",
        "entry-bottom-left",
        "entry-bottom-right",
      ].map((c) => (
        <span
          key={c}
          className={`state-entry-zone ${c} ${data.connectedEntries?.includes(c) ? "connected" : ""}`}
        />
      ))}
      {statePorts.map((p) => (
        <Handle
          key={p.id}
          id={p.id}
          type="target"
          position={side[p.side]}
          isConnectable={data.editable}
          className="peep-entry"
          aria-label={`${data.label} ${p.corner.replace("entry-", "")} entry (${p.side})`}
          style={{
            left: p.corner.includes("right") ? STATE_WIDTH + p.x : p.x,
            top: p.corner.includes("bottom") ? height + p.y : p.y,
          }}
        />
      ))}
      <svg
        className="peep-stems"
        viewBox={`0 0 ${STATE_WIDTH} ${height}`}
        aria-hidden="true"
      >
        {controls.map((c) => {
          const r = data.routes.find(
            (r) => r.source === c.source && !rows.includes(r),
          );
          if (!r) return null;
          const p = outputPoint(r.id, data.routes, box);
          return (
            <line
              key={c.source}
              x1={
                c.x +
                (p.side === "right"
                  ? controlWidth(c.source) / 2
                  : p.side === "left"
                    ? -controlWidth(c.source) / 2
                    : 0)
              }
              y1={
                (c.y < 0 ? height + c.y : c.y) +
                (p.side === "top" ? -14 : p.side === "bottom" ? 14 : 0)
              }
              x2={p.x}
              y2={p.y}
            />
          );
        })}
      </svg>
      <strong className="peep-state-name">{data.label}</strong>
      {data.active && (
        <span className="peep-state-runtime">
          {data.paused ? "Paused" : "Active"}
        </span>
      )}
      {controls
        .filter((c) => data.routes.some((r) => r.source === c.source))
        .map((c) => {
          const existing = data.routes.filter((r) => r.source === c.source);
          return (
            <button
              key={c.source}
              className={`peep-input nodrag nopan ${c.source.startsWith("JOY") ? "direction" : ""} ${existing.some((r) => !r.id.startsWith("draft:")) ? "authored" : ""} ${existing.some((r) => r.id === data.selectedRoute) ? "chosen" : ""}`}
              style={{
                left: c.x,
                top: c.y < 0 ? height + c.y : c.y,
                width: controlWidth(c.source),
              }}
              disabled={!data.editable && !existing.length}
              title={
                existing.length
                  ? existing.map((r) => r.label).join(" / ")
                  : `Add ${c.source.replace("BUTTON_", "").replace("JOY_", "")} trigger`
              }
              aria-label={
                existing.length
                  ? existing.map((r) => r.label).join(" / ")
                  : `Add ${c.source} trigger`
              }
              onClick={(e) => {
                e.stopPropagation();
                if (existing.length) data.selectRoute(existing[0].id);
                else data.add(c.source);
              }}
            >
              <svg
                className="peep-input-face"
                viewBox={`0 0 ${controlWidth(c.source)} 28`}
                aria-hidden="true"
              >
                <rect
                  x="1"
                  y="1"
                  width={controlWidth(c.source) - 2}
                  height="26"
                  rx="13"
                />
              </svg>
              <span>{c.label}</span>
            </button>
          );
        })}
      {rows.map((r, i) => (
        <button
          key={r.id}
          className={`peep-trigger nodrag nopan ${data.selectedRoute === r.id ? "chosen" : ""}`}
          style={{ top: 98 + i * 48 }}
          onClick={(e) => {
            e.stopPropagation();
            data.selectRoute(r.id);
          }}
        >
          {r.label}
          {r.status && <small>{r.status}</small>}
        </button>
      ))}
      {data.routes.map((r) => {
        const p = outputPoint(r.id, data.routes, box);
        return (
          <Handle
            key={r.id}
            id={r.id}
            type="source"
            position={side[p.side]}
            isConnectable={data.editable}
            className={`peep-output ${r.id.startsWith("draft:") ? "inactive" : "active"} ${r.unfinished ? "unfinished" : ""} ${data.selectedRoute === r.id ? "chosen" : ""}`}
            aria-label={`${data.label}: ${r.label} output`}
            title={r.label}
            style={{ left: p.x, top: p.y }}
          />
        );
      })}
      <button
        className="peep-add nodrag nopan"
        style={{ top: 98 + rows.length * 48 }}
        disabled={!data.editable}
        onClick={(e) => {
          e.stopPropagation();
          data.add();
        }}
      >
        <Plus size={13} /> Add trigger
      </button>
    </div>
  );
}
