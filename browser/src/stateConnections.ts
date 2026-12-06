import {diagonalInputs,eventLabels} from './inputPolicy';
import {incomingArrow,type EntrySocket} from './graphArrowGeometry';
import type { Point, Scene } from "./model";
export type Side = "top" | "right" | "bottom" | "left";
export const STATE_WIDTH = 300;
// Corner locations and entry sides follow desktop SceneInspection's State card.
export const statePorts = [
  {
    id: "entry-top-left:top",
    corner: "entry-top-left",
    side: "top",
    x: 8,
    y: 0,
  },
  {
    id: "entry-top-left:left",
    corner: "entry-top-left",
    side: "left",
    x: 0,
    y: 9,
  },
  {
    id: "entry-top-right:top",
    corner: "entry-top-right",
    side: "top",
    x: -8,
    y: 0,
  },
  {
    id: "entry-top-right:right",
    corner: "entry-top-right",
    side: "right",
    x: 0,
    y: 9,
  },
  {
    id: "entry-bottom-left:bottom",
    corner: "entry-bottom-left",
    side: "bottom",
    x: 8,
    y: 0,
  },
  {
    id: "entry-bottom-left:left",
    corner: "entry-bottom-left",
    side: "left",
    x: 0,
    y: -9,
  },
  {
    id: "entry-bottom-right:bottom",
    corner: "entry-bottom-right",
    side: "bottom",
    x: -8,
    y: 0,
  },
  {
    id: "entry-bottom-right:right",
    corner: "entry-bottom-right",
    side: "right",
    x: 0,
    y: -9,
  },
] as const;
export type StatePort = (typeof statePorts)[number]["id"] | `entry-free-${number}:${Side}`;
export const isStatePort = (id: unknown): id is StatePort =>
  statePorts.some((p) => p.id === id) || typeof id==='string'&&/^entry-free-(0|[1-9][0-9]{0,3}|10000):(top|bottom|left|right)$/.test(id);
export type Bounds = Point & { width: number; height: number };
export function portPoint(id: StatePort, box: Bounds): Point {
  if(id.startsWith('entry-free-')){const [value,side]=id.slice(11).split(':'),t=Number(value)/10000;return {x:box.x+(side==='left'?0:side==='right'?box.width:t*box.width),y:box.y+(side==='top'?0:side==='bottom'?box.height:t*box.height)};}
  const p = statePorts.find((p) => p.id === id)!;
  return {
    x: box.x + (p.corner.includes("right") ? box.width : 0) + p.x,
    y: box.y + (p.corner.includes("bottom") ? box.height : 0) + p.y,
  };
}
export const controls: {
  source: string;
  label: string;
  side: Side;
  x: number;
  y: number;
  socketX?: number;
}[] = [
  { source: "BUTTON_L", label: "L", side: "top", x: 60, y: 26 },
  { source: "BUTTON_R", label: "R", side: "top", x: 240, y: 26 },
  { source: "JOY_UP", label: "↑", side: "left", x: 84, y: -98 },
  { source: "JOY_LEFT", label: "←", side: "left", x: 48, y: -64 },
  { source: "JOY_RIGHT", label: "→", side: "bottom", x: 120, y: -64 },
  { source: "JOY_DOWN", label: "↓", side: "bottom", x: 84, y: -30 },
  { source: "JOY_UP_LEFT", label: "↖", side: "left", x: 48, y: -98 },
  { source: "JOY_UP_RIGHT", label: "↗", side: "bottom", x: 120, y: -98, socketX: 164 },
  { source: "JOY_DOWN_LEFT", label: "↙", side: "bottom", x: 48, y: -30 },
  { source: "JOY_DOWN_RIGHT", label: "↘", side: "bottom", x: 120, y: -30 },
  { source: "BUTTON_START", label: "START", side: "bottom", x: 174, y: -98 },
  { source: "BUTTON_A", label: "A", side: "right", x: 252, y: -76 },
  { source: "BUTTON_B", label: "B", side: "bottom", x: 222, y: -30 },
];
export type CardRoute = {
  event?: string;
  id: string;
  label: string;
  source: string;
  status: string;
  unfinished: boolean;
};
// Controller exposure is presentation only. Existing physical responses also reveal it.
export function controllerRoutes(
  routes: CardRoute[],
  exposed: string[] = [],
  diagonal = false,
): CardRoute[] {
  if (
    !exposed.length &&
    !routes.some((r) => controls.some((c) => c.source === r.source))
  )
    return routes;
  const result = [...routes];
  for (const c of controls) {
    if (!diagonal && diagonalInputs.some(d=>d.source===c.source)) continue;
    if (c.source === 'BUTTON_START') continue;
    if (result.some((r) => r.source === c.source)) continue;
    const value =
      exposed.find((v) => v.startsWith(`${c.source}:`)) ?? `${c.source}:press`;
    const event = value.split(":")[1];
    result.push({
      id: `draft:${value}`,
      event,
      source: c.source,
      label: `${c.label} ${eventLabels[event]??event}`,
      status: "",
      unfinished: false,
    });
  }
  return result;
}
export function rowRoutes(routes: CardRoute[]) {
 return routes.filter(r=>!controls.some(c=>c.source===r.source));
}
export const gestureOrder=['press','short_press','hold','release','repeat'];
export function routeControl(route:CardRoute,_routes:CardRoute[]){
 return controls.find(c=>c.source===route.source);
}
export const cardHeight = (routes: CardRoute[]) => (routes.some(r=>controls.some(c=>c.source===r.source))?250:130)+rowRoutes(routes).length*48;
export function cardRoutes(scene: Scene, stateId: string): CardRoute[] {
  return scene.machine_logic.routes
    .filter((r) => r.from_states.includes(stateId))
    .map((r) => ({
      id: r.route_id,
      event:scene.input_actions.find(a=>a.action_id===r.event_ref)?.event_kind??'press',
      label: r.route_id,
      source:
        scene.input_actions.find((a) => a.action_id === r.event_ref)
          ?.logical_source ?? "",
      status: "",
      unfinished: false,
    }));
}
export function outputPoint(
  routeId: string,
  routes: CardRoute[],
  box: Bounds,
): Point & { side: Side } {
  const row = rowRoutes(routes).findIndex((r) => r.id === routeId);
  if (row >= 0)
    return { x: box.x + box.width, y: box.y + 99 + row * 48, side: "right" };
  const r = routes.find((r) => r.id === routeId);
  const c = r?routeControl(r,routes):undefined;
  if (!c)
    return { x: box.x + box.width, y: box.y + box.height / 2, side: "right" };
  const hasDiagonals=true;
  const socketY=hasDiagonals&&c.y<0&&c.source==='JOY_UP'?-126:c.y;
  const socketX=hasDiagonals&&c.source==='JOY_RIGHT'?144:c.socketX??c.x;
    const y = socketY < 0 ? box.height + socketY : socketY;
  // Each physical input has a stable exit, independent of its visible gesture.
  return {
    x: box.x + (c.side === "left" ? 0 : c.side === "right" ? box.width : socketX),
    y: box.y + (c.side === "top" ? 0 : c.side === "bottom" ? box.height : y),
    side: c.side,
  };
}
// Walk the expanded perimeter so a self-loop never cuts through its own State.
export function loopPoints(
  source: Point,
  target: Point,
  from: Side,
  to: Side,
  box: Bounds,
  clearance = 44,
): Point[] {
  const l = Math.min(box.x, source.x, target.x) - clearance,
    r = Math.max(box.x + box.width, source.x, target.x) + clearance;
  const t = Math.min(box.y, source.y, target.y) - clearance,
    b = Math.max(box.y + box.height, source.y, target.y) + clearance;
  const escape = (p: Point, s: Side): Point => ({
    x: s === "left" ? l : s === "right" ? r : p.x,
    y: s === "top" ? t : s === "bottom" ? b : p.y,
  });
  const a = escape(source, from),
    z = escape(target, to);
  const order: Side[] = ["top", "right", "bottom", "left"];
  const corners = [
    { x: r, y: t },
    { x: r, y: b },
    { x: l, y: b },
    { x: l, y: t },
  ];
  function walk(direction: 1 | -1) {
    let i = order.indexOf(from);
    const end = order.indexOf(to);
    const points = [source, a];
    while (i !== end) {
      points.push(corners[direction === 1 ? i : (i + 3) % 4]);
      i = (i + direction + 4) % 4;
    }
    return [...points, z, target];
  }
  const length = (ps: Point[]) =>
    ps
      .slice(1)
      .reduce(
        (n, p, i) => n + Math.abs(p.x - ps[i].x) + Math.abs(p.y - ps[i].y),
        0,
      );
  const cw = walk(1),
    ccw = walk(-1);
  return length(cw) <= length(ccw) ? cw : ccw;
}
export function nearestPort(
  source: Point & { side?: Side },
  box: Bounds,
  self = false,
): StatePort {
  let best = statePorts[0].id as StatePort,
    distance = Infinity;
  for (const p of statePorts) {
    const target = portPoint(p.id, box);
    const points = self
      ? loopPoints(source, target, source.side ?? "right", p.side, box)
      : [source, target];
    const score = points
      .slice(1)
      .reduce(
        (n, v, i) =>
          n + Math.abs(v.x - points[i].x) + Math.abs(v.y - points[i].y),
        0,
      );
    if (score < distance) {
      distance = score;
      best = p.id;
    }
  }
  return best;
}
export function canConnectState(
  scene: Scene,
  source: string,
  sourceHandle: string | null | undefined,
  target: string,
): boolean {
  if (
    !target.startsWith("s:") ||
    !["s:", "e:", "f:"].some((prefix) => source.startsWith(prefix))
  )
    return false;
  const id = target.slice(2);
  const targetOwner=scene.machine_logic.machines.find(m=>m.states.includes(id));
  if(!scene.states.some(s=>s.state_id===id))return false;
  if (source.startsWith("e:"))
    return !!scene.machine_logic.machines.find(m=>m.machine_id===source.slice(2))&&(!targetOwner||targetOwner.machine_id===source.slice(2));
  if(source.startsWith('s:')&&sourceHandle?.startsWith('draft:')){const owner=scene.machine_logic.machines.find(m=>m.states.includes(source.slice(2)));return scene.states.some(s=>s.state_id===source.slice(2))&&(!owner||!targetOwner||owner===targetOwner);}
  const route = source.startsWith("s:")
    ? scene.machine_logic.routes.find(
        (r) =>
          r.route_id === sourceHandle &&
          r.from_states.includes(source.slice(2)),
      )
    : scene.machine_logic.routes.find((r) =>
        r.response?.nodes.some(
          (n) => n.kind === "call" && n.flowchart_ref === source.slice(2),
        ),
      );
  return (
    !!route &&
    (!targetOwner||route.machine_ref==='studio.workspace'||targetOwner.machine_id===route.machine_ref)
  );
}

export function roundedPath(points: Point[], radius = 12): string {
  if (!points.length) return "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      b = points[i],
      c = points[i + 1];
    const before = Math.hypot(b.x - a.x, b.y - a.y),
      after = Math.hypot(c.x - b.x, c.y - b.y);
    if (!before || !after) continue;
    const r = Math.min(radius, before / 2, after / 2);
    path += ` L ${b.x + ((a.x - b.x) * r) / before} ${b.y + ((a.y - b.y) * r) / before} Q ${b.x} ${b.y} ${b.x + ((c.x - b.x) * r) / after} ${b.y + ((c.y - b.y) * r) / after}`;
  }
  const end = points.at(-1)!;
  return path + ` L ${end.x} ${end.y}`;
}

export function connectedEntryCorners(
  nodeId: string,
  edges: { target: string; targetHandle?: string | null }[],
): string[] {
  return [
    ...new Set(
      edges
        .filter((e) => e.target === nodeId && isStatePort(e.targetHandle))
        .map((e) => e.targetHandle!.split(":")[0]),
    ),
  ];
}
export function controlWidth(source: string): number {
  return source === "BUTTON_START"
    ? 62
    : source === "BUTTON_L" || source === "BUTTON_R"
      ? 40
      : 30;
}

export function freeEntryPort(point:Point,box:Bounds,exits:Point[]=[]):StatePort{
 const candidates: {port:StatePort;distance:number}[]=[];
 // The rounded corners belong to the border too. Retain their existing
 // two-sided capsule representation instead of clamping all drops 12px away.
 for(const corner of statePorts){const p=portPoint(corner.id,box);if(!exits.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<18))candidates.push({port:corner.id,distance:(p.x-point.x)**2+(p.y-point.y)**2});}
 for(const side of ['top','right','bottom','left'] as Side[]){
  const horizontal=side==='top'||side==='bottom',length=horizontal?box.width:box.height,wanted=horizontal?point.x-box.x:point.y-box.y;
  for(let offset=12;offset<=length-12;offset+=2){
   const port=`entry-free-${Math.round(offset/length*10000)}:${side}` as StatePort,p=portPoint(port,box);
   if(exits.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<18))continue;
   candidates.push({port,distance:(p.x-point.x)**2+(p.y-point.y)**2});
  }
 }
 return candidates.sort((a,b)=>a.distance-b.distance)[0]?.port??nearestPort(point,box);
}
function entryDropDistance(point:Point,box:Bounds,port:StatePort):number{
 if(port.startsWith('entry-free-')){const p=portPoint(port,box);return Math.max(0,Math.hypot(point.x-p.x,point.y-p.y)-1.5);}
 const left=port.includes('-left:'),top=port.startsWith('entry-top'),x=box.x+(left?0:box.width-12),y=box.y+(top?0:box.height-12);
 // A corner is one rounded authoring target, approached from either adjoining
 // edge. Its hit region must not vanish as screen-space tolerance shrinks.
 return Math.max(0,Math.hypot(Math.max(x-point.x,0,point.x-x-12),Math.max(y-point.y,0,point.y-y-12))-1.5);
}
export function stateEntryDrop(point:Point,box:Bounds,exits:Point[]=[],tolerance=12){
 const port=freeEntryPort(point,box,exits),distance=entryDropDistance(point,box,port);
 return distance<=tolerance?{port,point:portPoint(port,box),distance}:null;
}
export function entrySocket(port:string,box:Bounds,count=1){
 if(port.startsWith('entry-free-')){const vertical=port.endsWith(':left')||port.endsWith(':right'),length=Math.min(96,16+12*Math.max(0,count-1));return {center:portPoint(port as StatePort,box),width:vertical?16:length,height:vertical?length:16,rotation:0};}
 const top=port.startsWith('entry-top'),left=port.includes('-left:');
 return {center:{x:box.x+(left?8:box.width-8),y:box.y+(top?9:box.height-9)},width:20,height:29,rotation:(top===left?30:-30)*Math.PI/180};
}

export const entryGroupKey=(port:string)=>port.startsWith('entry-free-')?port:port.split(':')[0];
export type StateEntryGroup={id:string;port:StatePort;members:{id:string;port:StatePort}[]};
/** Saved pins may outlive a disconnected response. Only real incoming edges
 * create visible entries; shared pins group presentation, never runtime logic. */
export function stateEntryGroups(target:string,edges:{id:string;target:string;targetHandle?:string|null}[]):StateEntryGroup[]{
 const groups=new Map<string,StateEntryGroup>();
 for(const edge of edges){if(edge.target!==target||!isStatePort(edge.targetHandle))continue;const port=edge.targetHandle,id=entryGroupKey(port),group=groups.get(id)??{id,port,members:[]};group.members.push({id:edge.id,port});groups.set(id,group);}
 return [...groups.values()];
}
export function snapEntryPort(point:Point,box:Bounds,groups:StateEntryGroup[],exits:Point[]=[],tolerance=18):StatePort{
 const natural=freeEntryPort(point,box,exits),corner=!natural.startsWith('entry-free-')&&entryDropDistance(point,box,natural)===0;
 let nearest:StatePort|undefined,distance=tolerance;
 for(const group of groups){const socket=entrySocket(group.port,box,group.members.length),dx=point.x-socket.center.x,dy=point.y-socket.center.y,r=socket.rotation,x=dx*Math.cos(r)+dy*Math.sin(r),y=-dx*Math.sin(r)+dy*Math.cos(r),vertical=socket.height>=socket.width,along=vertical?y:x,cross=vertical?x:y,stem=Math.abs(socket.height-socket.width)/2,radius=Math.min(socket.width,socket.height)/2,d=Math.max(0,Math.hypot(cross,along-Math.max(-stem,Math.min(stem,along)))-radius);if(corner&&group.port.startsWith('entry-free-')&&d>0)continue;if(d<=distance){nearest=!group.port.startsWith('entry-free-')&&entryGroupKey(group.port)===entryGroupKey(natural)?natural:group.port;distance=d;}}
 return nearest??natural;
}

/** Insert a connection or whole ordered block where it is dropped along the
 * capsule. Normal approach distance never decides above/below or left/right. */
export function entryInsertionOrder(socket:EntrySocket,side:Side,existing:string[],moving:string[],point:Point):string[]{
 const block=[...new Set(moving)],others=[...new Set(existing)].filter(id=>!block.includes(id)),axis=side==='left'||side==='right'?'y':'x';
 let best=[...block,...others],distance=Infinity;
 for(let index=0;index<=others.length;index++){
  const order=[...others.slice(0,index),...block,...others.slice(index)],at=block.reduce((sum,id)=>sum+incomingArrow(socket,side,order,id).tip[axis],0)/Math.max(1,block.length),delta=Math.abs(point[axis]-at);
  if(delta<distance){distance=delta;best=order;}
 }
 return best;
}
