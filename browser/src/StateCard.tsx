import { Fragment, useEffect } from "react";
import { Handle, Position, useUpdateNodeInternals } from "@xyflow/react";
import { Plus } from "lucide-react";
import {
  controlWidth,
  routeControl,
  cardHeight,
  controls,
  outputPoint,
  rowRoutes,
  roundedPath,
  statePorts,
  STATE_WIDTH,
  type CardRoute,
} from "./stateConnections";
import "./StateCard.css";
export type StateCardData = {
  visibleRouteIds?:string[];
  label: string;
  routes: CardRoute[];
  connectedEntries?: string[];
  active?: boolean;
  paused?: boolean;
  editable?: boolean;
  selectedRoute?: string;
  selectedRouteIds?: string[];
  add: (source?: string) => void;
  selectRoute: (id: string, additive?: boolean) => void;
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
  const visibleRoutes=data.routes.filter(r=>!data.visibleRouteIds||data.visibleRouteIds.includes(r.id));
  const height = cardHeight(data.routes),
    rows = rowRoutes(data.routes);
  const update = useUpdateNodeInternals();
  useEffect(() => {
    update(id);
  }, [
    id,
    height,
    data.visibleRouteIds?.join('|'),
    data.routes.map((r) => r.id + ":" + r.source + ":" + r.event).join("|"),
    update,
  ]);
  const chosen=(id:string)=>data.selectedRoute===id||!!data.selectedRouteIds?.includes(id);
  const visible=(id:string)=>!data.visibleRouteIds||data.visibleRouteIds.includes(id);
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
        {visibleRoutes.map((r) => {
          const c=routeControl(r,visibleRoutes);
          if(!c)return null;
          if (!r||!visible(r.id)) return null;
          const p = outputPoint(r.id, data.routes, box);
          const cy=c.y<0?height+c.y:c.y;
          // Offset sockets turn outside the button cluster, never through a neighbour.
          const points=p.side==='bottom'&&p.x!==c.x
            ? [{x:c.x+controlWidth(c.source)/2,y:cy},{x:p.x,y:cy},p]
            : p.side==='left'&&p.y!==cy
              ? [{x:c.x,y:cy-14},{x:c.x,y:p.y},p]
              : [{x:c.x+(p.side==='right'?controlWidth(c.source)/2:p.side==='left'?-controlWidth(c.source)/2:0),y:cy+(p.side==='top'?-14:p.side==='bottom'?14:0)},p];
          return <path key={r.id} d={roundedPath(points,6)} fill="none" />;
        })}
      </svg>
      <strong className="peep-state-name">{data.label}</strong>
      {data.active && (
        <span className="peep-state-runtime">
          {data.paused ? "Paused" : "Active"}
        </span>
      )}
      {controls.map(c => {
          const existing=visibleRoutes.filter(r=>r.source===c.source);
          if(!existing.length)return null;
          return (
            <button
              key={c.source}
              data-input-source={c.source}
              aria-pressed={existing.some(r=>chosen(r.id))}
              className={`peep-input nodrag nopan ${c.source.startsWith("JOY") ? "direction" : ""} ${existing.some((r) => !r.id.startsWith("draft:")) ? "authored" : ""} ${existing.some((r) => chosen(r.id)) ? "chosen" : ""}`}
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
                if (existing.length) data.selectRoute(existing[0].id,e.shiftKey||e.ctrlKey||e.metaKey);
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
      {rows.map((r, i) => visible(r.id)&&(
        <button
          key={r.id}
          aria-pressed={chosen(r.id)}
          className={`peep-trigger nodrag nopan ${chosen(r.id) ? "chosen" : ""}`}
          style={{ top: 80 + i * 48 }}
          onClick={(e) => {
            e.stopPropagation();
            data.selectRoute(r.id,e.shiftKey||e.ctrlKey||e.metaKey);
          }}
        >
          {r.label}
          {r.status && <small>{r.status}</small>}
        </button>
      ))}
      {data.routes.filter(r=>visible(r.id)).map((r) => {
        const p = outputPoint(r.id, data.routes, box);
        return (
          <Fragment key={r.id}>
          <Handle
            id={r.id}
            type="source"
            position={side[p.side]}
            isConnectable={data.editable}
            onClick={e=>{e.stopPropagation();data.selectRoute(r.id,e.shiftKey||e.ctrlKey||e.metaKey);}}
            className={`peep-output ${routeControl(r,data.routes)?"gesture-socket":""} ${r.id.startsWith("draft:") ? "inactive" : "active"} ${r.unfinished ? "unfinished" : ""} ${chosen(r.id) ? "chosen" : ""}`}
            aria-label={`${data.label}: ${r.label} output`}
            title={r.label}
            style={{ left: p.x, top: p.y }}
          />          {routeControl(r,data.routes)&&<button className={`peep-gesture-exit nodrag nopan ${chosen(r.id)?'chosen':''} side-${p.side}`} style={{left:p.x,top:p.y}} aria-label={`${r.label} gesture`} aria-pressed={chosen(r.id)} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();data.selectRoute(r.id,e.shiftKey||e.ctrlKey||e.metaKey);}}>{r.event==='short_press'?'Short':r.event==='hold'?'Long':r.event==='release'?'Release':r.event==='repeat'?'Repeat':'Press'}</button>}
          </Fragment>
        );
      })}
      <button
        className="peep-add nodrag nopan"
        style={{ top: 80 + rows.length * 48 }}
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
