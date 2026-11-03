import { useEffect, useId, useMemo, useRef, useState } from "react";
import { selectedEventConnections, groupEventDeliveries, type LogicAddress } from "./eventConnections";
import { sharedDefinitions, sharedScene, sharedPreview } from "./sharedBehavior";
import { SceneMachinesGraph } from "./SceneMachines";
import { FlowchartCanvas } from "./Flowcharts";
import { arrangeFlowchart } from "./flowchartPresentation";
import { flowGeometry } from "./flowchartGeometry";
import { machineMapPositions, machineMapGroupBounds } from "./machineMap";
import { bindEventContext } from "./eventRouting";
import { observedResponse } from "./eventResponse";
import { WorkspaceErrorBoundary } from "./WorkspaceErrorBoundary";
import type { SceneDocument, PreviewSnapshot } from "./types";
import type { SceneSelection } from "./SceneInspection";

const sendKey = (a: LogicAddress) => JSON.stringify([a.kind, a.id, a.nodeId ?? "", a.actionIndex]);
function FittedFlowTrace({ scene, address }: { scene: SceneDocument; address: LogicAddress }) {
  const host = useRef<HTMLDivElement>(null), [width, setWidth] = useState(600);
  const [selection, setSelection] = useState<SceneSelection>({ kind: "flowchart", id: address.id, nodeId: address.nodeId, actionIndex: address.actionIndex });
  useEffect(() => { if (!host.current) return; const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width)); resize.observe(host.current); return () => resize.disconnect(); }, []);
  const source = scene.machine_logic?.flowcharts?.find(c => c.flowchart_id === address.id);
  if (!source) return <p>Flowchart unavailable: {address.id}</p>;
  const chart = arrangeFlowchart(source, scene), geometry = flowGeometry(chart, scene), zoom = Math.min(1, Math.max(0.1, (width - 24) / geometry.width));
  return <div ref={host} className="trace-chart-scroll"><div style={{ width: geometry.width * zoom, height: geometry.height * zoom }}><div style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}><FlowchartCanvas chart={chart} scene={scene} selection={selection} preview={null} onSelect={setSelection} disabled onMove={() => {}} zoom={zoom} /></div></div></div>;
}
function revealedScene(scene: SceneDocument, address: LogicAddress) {
  const definition = sharedDefinitions(scene).find(d => d.behavior_id === address.scope);
  return definition ? sharedScene(scene, definition, address.instanceId) : scene;
}
function BehaviorPreview({ scene, address, preview, receiving = false }: { scene: SceneDocument; address: LogicAddress; preview: PreviewSnapshot | null; receiving?: boolean }) {
  const display = useMemo(() => revealedScene(scene, address), [scene, address.scope, address.instanceId]);
  const [selection, setSelection] = useState<SceneSelection>(receiving ? { kind: "scene" } : { kind: address.kind, id: address.id, nodeId: address.nodeId, actionIndex: address.actionIndex });
  useEffect(() => setSelection(receiving ? { kind: "scene" } : { kind: address.kind, id: address.id, nodeId: address.nodeId, actionIndex: address.actionIndex }), [receiving, address.kind, address.id, address.nodeId, address.actionIndex]);
  if (address.kind === "flowchart") {
    const source = display.machine_logic?.flowcharts?.find(c => c.flowchart_id === address.id);
    if (!source) return <p>Flowchart unavailable: {address.id}</p>;
    return <FittedFlowTrace scene={display} address={address} />;
  }
  const route = display.machine_logic?.routes.find(r => r.route_id === address.id);
  if (!route || !display.machine_logic) return <p>Handler unavailable: {address.id}</p>;
  // One full machine per receiver; alternative handlers remain local routes.
  const local = { ...display, machine_logic: { ...display.machine_logic,
    machines: display.machine_logic.machines.filter(m => m.machine_id === route.machine_ref), routes: display.machine_logic.routes.filter(r => r.machine_ref === route.machine_ref) } };
  if (address.scope) bindEventContext(local, scene, address.scope, address.instanceId);
  const definition = sharedDefinitions(scene).find(d => d.behavior_id === address.scope);
  const live = definition ? sharedPreview(scene, definition, preview, address.instanceId) : preview?.scene.scene_id === scene.scene_id ? preview : null;
  const reported = preview?.scene.scene_id === scene.scene_id ? preview.machine_execution?.trace.filter(t => t.result === "applied" && (address.instanceId ? t.instance_id === address.instanceId : t.machine_id === route.machine_ref) && t.event_id === route.event_ref).at(-1) : undefined;
  const observed = local.machine_logic.routes.find(r => r.event_ref === route.event_ref && observedResponse(local, r, live));
  const chosen = observed?.route_id ?? (!route.response && typeof reported?.route_id === "string" && local.machine_logic.routes.some(r => r.route_id === reported.route_id) ? reported.route_id : undefined);
  const bounds = route.machine_ref ? machineMapGroupBounds(local, route.machine_ref, machineMapPositions(local)) : { width: 700, height: 400 };
  return <><p className="trace-preview-status">{live ? chosen ? `Live preview: chosen response ${chosen}` : "Live preview: actual State shown; chosen response not reported." : "Authoring: possible responses only—none is executing."}</p>
    <div className="trace-machine-canvas" style={{ aspectRatio: `${bounds.width} / ${bounds.height}` }}><SceneMachinesGraph tracePreview scene={local} preview={live} selection={chosen ? { kind: "machineRoute", id: chosen } : selection} onSelect={setSelection} /></div>
  </>;
}

export function EventRouteOverlay(props: Parameters<typeof EventRouteOverlayContent>[0]) {
  return <WorkspaceErrorBoundary resetKey={props.selection}><EventRouteOverlayContent {...props} /></WorkspaceErrorBoundary>;
}
function EventRouteOverlayContent({ scene, scope, selection, instanceId, onClear, preview = null }: {
  scene: SceneDocument; scope: string | null; selection: SceneSelection; instanceId?: string; onClear: () => void; preview?: PreviewSnapshot | null;
}) {
  const links = useMemo(() => selectedEventConnections(scene, scope, selection, instanceId), [scene, scope, selection, instanceId]);
  const incoming = selection.kind === "machineRoute" && !selection.nodeId && selection.actionIndex === undefined;
  const groups = useMemo(() => groupEventDeliveries(links, incoming), [links, incoming]);
  const preferredWidth = useMemo(() => Math.max(420, ...groups.map(({ link }) => {
    const address = incoming ? link.source : link.target, display = revealedScene(scene, address);
    const route = display.machine_logic?.routes.find(r => r.route_id === address.id);
    if (!route?.machine_ref) return 700;
    return Math.min(900, machineMapGroupBounds(display, route.machine_ref, machineMapPositions(display)).width * 0.85 + 28);
  })), [groups, scene, incoming]);
  const host = useRef<HTMLElement>(null), marker = useId().replaceAll(":", "");
  const [lines, setLines] = useState<Array<{ x1: number; y1: number; x2: number; y2: number }>>([]);
  useEffect(() => {
    const pane = host.current?.closest<HTMLElement>(".state-graph-pane");
    if (!pane || !links.length) { setLines([]); return; }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const bounds = pane.getBoundingClientRect();
      const find = (root: Element, attr: string, value: string, main = false) => [...root.querySelectorAll<HTMLElement>(`[${attr}]`)].find(e => e.getAttribute(attr) === value && (!main || !e.closest(".event-behavior-trace")));
      const next = groups.flatMap(({ link }, index) => {
        const card = host.current?.querySelector<HTMLElement>(`[data-trace-card="${index}"]`);
        if (!card) return [];
        const visible = (element: HTMLElement | undefined) => {
          if (!element) return undefined;
          const clip = element.closest<HTMLElement>(".trace-chart-scroll, .react-flow");
          if (!clip) return element;
          const r = element.getBoundingClientRect(), c = clip.getBoundingClientRect();
          return r.right > c.left && r.left < c.right && r.bottom > c.top && r.top < c.bottom ? element : undefined;
        };
        const send = visible(incoming ? find(card, "data-event-send", sendKey(link.source)) : find(pane, "data-event-send", sendKey(link.source), true));
        const receive = incoming ? visible(find(pane, "data-event-handler", link.target.id, true)) : card.querySelector<HTMLElement>(".trace-receiving-event") ?? card;
        // An explicit receiver/sender card is the visible fallback while its
        // canvas mounts or if the matching handler is outside the viewport.
        const from = send ?? (incoming ? card : null), to = receive ?? (!incoming ? card : null);
        if (!from || !to) return [];
        const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
        return [{ x1: a.left + a.width / 2 - bounds.left, y1: a.top + a.height / 2 - bounds.top,
          x2: b.left - bounds.left, y2: b.top + Math.min(b.height / 2, 40) - bounds.top }];
      });
      setLines(old => JSON.stringify(old) === JSON.stringify(next) ? old : next);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const mutation = new MutationObserver(schedule); mutation.observe(pane, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "class"] });
    const resize = new ResizeObserver(schedule); resize.observe(pane);
    pane.addEventListener("scroll", schedule, true); window.addEventListener("resize", schedule); schedule();
    return () => { cancelAnimationFrame(frame); mutation.disconnect(); resize.disconnect(); pane.removeEventListener("scroll", schedule, true); window.removeEventListener("resize", schedule); };
  }, [groups, incoming]);
  if (!links.length) return null;
  return <>
    <svg className="event-delivery-overlay" aria-hidden="true"><defs><marker id={marker} markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9Z" fill="#008e91" /></marker></defs>
      {lines.map((l, i) => <path key={i} d={`M${l.x1},${l.y1} C${l.x1+80},${l.y1} ${l.x2-80},${l.y2} ${l.x2},${l.y2}`} markerEnd={`url(#${marker})`} />)}
    </svg>
    <aside ref={host} className="event-behavior-trace" style={{ width: preferredWidth }} aria-label="Revealed event behavior">
      <header><strong>{incoming ? "Sender behavior" : "Receiving behavior"}</strong><button onClick={onClear}>Close trace</button></header>
      <p>Teal connections deliver events. Blue paths are local State responses—not message destinations.</p>
      {groups.map(({ link, alternatives, key }, i) => {
        const address = incoming ? link.source : link.target;
        return <section key={key} data-trace-card={i} className="event-revealed-behavior" tabIndex={0}>
          <h4><button className="trace-locate-behavior" onClick={event => {
            const card = event.currentTarget.closest("[data-trace-card]");
            const attr = incoming ? "data-event-send" : "data-event-handler";
            const value = incoming ? sendKey(link.source) : link.target.id;
            const element = [...(card?.querySelectorAll<HTMLElement>(`[${attr}]`) ?? [])].find(e => e.getAttribute(attr) === value);
            element?.scrollIntoView({ block: "nearest", inline: "center" }); element?.focus({ preventScroll: true });
          }}>{incoming ? link.sourceName ?? address.id : link.destination?.label ?? link.label} · Locate</button></h4>
          <small className="trace-receiving-event">{incoming ? "Selected sending action" : `Receiving event: ${link.destination?.event ?? address.id} · One delivery → one matching response`}{link.destination?.candidate ? " · query candidate" : ""}</small>
          {!incoming && <p className="trace-response-alternatives">{alternatives.length} conditional response alternatives—not {alternatives.length} deliveries.</p>}
          {incoming && !!link.checks?.length && <p className="trace-cause">Sends when: {link.checks.join(" OR ")}</p>}
          <BehaviorPreview scene={scene} address={address} preview={preview} receiving={!incoming} />
        </section>;
      })}
    </aside>
  </>;
}
