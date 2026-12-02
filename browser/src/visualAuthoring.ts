import {continuationNext,retargetContinuation} from './continuations';
import {completeSend,targetRecipients} from './targetAuthoring';
import {hasTransitionFields} from './actionKinds';
import {isCompleteAction,claimFlowActionWrites,type FlowAction} from './flowActions';
import {inputArguments,recipientArguments,propertyChoices,bindProperty} from "./objectProperties";
import {facingChoices,facingWriteCommands} from "./facingAuthoring";
import {gameplayGroups,groupInputs} from './gameplayGroups';
import {behaviorSelection,behaviors} from './behaviorAuthoring';
import {gridDestinations,gridEntities,destinationLabel,objectEntity,setGridPosition} from "./gridAuthoring";
import {
  nextId,
  linearResponse,
  routeDestination,
  type Scene,
  type Point,
  type Command,
  type Route,
  type SpriteAsset,
  type SpriteFrame,
} from "./model";

export function spriteAsset(
  id: string,
  name: string,
  path: string,
  width: number,
  height: number,
): SpriteAsset {
  return {
    asset_id: id,
    display_name: name,
    asset_type: "masked_1bpp",
    source_format: "png",
    source_path: path,
    frames: [
      {
        frame_id: `${id}.frame`,
        source_rect: { x: 0, y: 0, width, height },
        pivot_x: 0,
        pivot_y: 0,
      },
    ],
  };
}
export type SheetSlice = { width: number; height: number; marginX: number; marginY: number; spacingX: number; spacingY: number };
export function sheetRects(width: number, height: number, slice: SheetSlice) {
  for (const [key, value] of Object.entries(slice)) {
    if (!Number.isSafeInteger(value) || value < (key === "width" || key === "height" ? 1 : 0))
      throw Error("Frame sizes must be positive whole numbers; margins and spacing cannot be negative.");
  }
  if (slice.width > 168 || slice.height > 144) throw Error("Each frame must fit within 168 × 144 pixels.");
  const columns = Math.floor((width - 2 * slice.marginX + slice.spacingX) / (slice.width + slice.spacingX));
  const rows = Math.floor((height - 2 * slice.marginY + slice.spacingY) / (slice.height + slice.spacingY));
  if (columns < 1 || rows < 1) throw Error("No complete frames fit these settings.");
  if (columns * rows > 65535) throw Error("Too many frames. Increase the frame size.");
  return Array.from({length: columns * rows}, (_, i) => ({
    x: slice.marginX + (i % columns) * (slice.width + slice.spacingX),
    y: slice.marginY + Math.floor(i / columns) * (slice.height + slice.spacingY),
    width: slice.width, height: slice.height,
  }));
}
export function sheetAsset(id: string, name: string, path: string, width: number, height: number, slice: SheetSlice): SpriteAsset {
  return {...spriteAsset(id, name, path, width, height), frames: sheetRects(width, height, slice).map((rect, i) => ({
    frame_id: `${id}.frame_${i + 1}`, source_rect: rect, pivot_x: 0, pivot_y: 0,
  }))};
}
export function rectangularFrames(frames: SpriteAsset["frames"], first: string, last: string): string[] {
  const a = frames.find(f => f.frame_id === first)?.source_rect;
  const b = frames.find(f => f.frame_id === last)?.source_rect;
  if (!a || !b) return [last];
  return frames.filter(f => f.source_rect && f.source_rect.x >= Math.min(a.x,b.x) && f.source_rect.x <= Math.max(a.x,b.x) && f.source_rect.y >= Math.min(a.y,b.y) && f.source_rect.y <= Math.max(a.y,b.y)).map(f => f.frame_id);
}
export function placeObject(scene: Scene, point: Point, frame?: SpriteFrame) {
  const id = nextId(
    "object",
    (scene.objects ?? []).map((o) => o.object_id),
  );
  const unresolved = nextId("unassigned_sprite", []);
  return {
    id,
    commands: [
      {
        kind: "object.add",
        scene_id: scene.scene_id,
        object: {
          object_id: id,
          display_name: "New object",
          kind: "sprite",
          width: frame?.width ?? 16,
          height: frame?.height ?? 16,
          z_order: Math.min(255, scene.objects?.length ?? 0),
          layer: "SCENE",
          defaults: {
            x: Math.round(point.x),
            y: Math.round(point.y),
            visible: true,
            visual_ref: frame?.frame_id ?? unresolved,
          },
        },
      },
    ] as Command[],
  };
}
export function objectProperties(
  scene: Scene,
  id: string,
  properties: Record<string, unknown>,
): Command {
  return {
    kind: "object.set_defaults",
    scene_id: scene.scene_id,
    object_id: id,
    properties,
  };
}
export function assignSprite(
  scene: Scene,
  id: string,
  frame: SpriteFrame,
): Command[] {
  const object = scene.objects.find((o) => o.object_id === id);
  if (!object) throw Error("Object no longer exists.");
  if (object.kind !== "sprite")
    throw Error(
      "This object is not a sprite. Its definition has been preserved.",
    );
  if (object.width === frame.width && object.height === frame.height)
    return [objectProperties(scene, id, { visual_ref: frame.frame_id })];
  // There is no object-size setter. Compose existing public commands atomically,
  // retaining the exact identity, defaults, bindings and per-State overrides.
  const commands: Command[] = [
    { kind: "object.delete", scene_id: scene.scene_id, object_id: id },
    {
      kind: "object.add",
      scene_id: scene.scene_id,
      object: {
        ...object,
        width: frame.width,
        height: frame.height,
        defaults: { ...object.defaults, visual_ref: frame.frame_id },
      },
    },
  ];
  for (const state of scene.states) {
    for (const override of state.object_overrides as {
      object_ref: string;
      [key: string]: unknown;
    }[]) {
      if (override.object_ref !== id) continue;
      const { object_ref: _, ...properties } = override;
      if (Object.keys(properties).length)
        commands.push({
          kind: "object_override.set",
          scene_id: scene.scene_id,
          state_id: state.state_id,
          object_id: id,
          properties,
        });
    }
  }
  return commands;
}
export type MoveAction = {
  move_ref?:string;
  arguments?:Record<string,number|boolean>;argument_ref?:string;operation?:'set'|'add'|'subtract';
  value?:number|boolean;
  group_ref?:string;
  _studioDraft?: boolean;
  reference_ref?:string;property_ref?:string;direction?:string;
  cue_ref?:string;
  effect?:"shake"|"invert";duration_ms?:number;step_ms?:number;amplitude?:number;animation_ref?:string;end_policy?:"restore"|"hold_last";
  kind: string;
  instance_ref?:string; machine_ref?:string; target_ref?:string; event_ref?:string;
  object_ref?: string;
  destination_ref?: string;
  dx?: number;
  dy?: number;
  x?: number;
  y?: number;
};
type ResponseNode = NonNullable<Route["response"]>["nodes"][number];
// Edit the primary action path (optionally after one Pass/Blocked flow).
// Other branching graphs remain intact.
export function actionChain(
  route: Route,
): { nodes: ResponseNode[]; terminal: ResponseNode } | null {
  const chain = linearResponse(route);
  return chain ? { nodes: chain.actions, terminal: chain.terminal } : null;
}
export type ActionPhase="before"|"after"|"blocked"|`output:${string}`;
export function actionPhaseForEdge(id?:string):ActionPhase {
  if(id?.startsWith('output:'))return `output:${id.split(':' ).slice(2).join(':')}`;
  return id?.startsWith('flow-in:')||id?.startsWith('check:')?'before':id?.startsWith('blocked:')||id?.startsWith('when_false:')?'blocked':'after';
}
// Resolve only the selected segment; unfinished sibling outputs do not gate edits.
function actionSegment(route:Route,phase:ActionPhase) {
  const response=route.response;
  if(!response)return null;
  const byId=new Map(response.nodes.map(n=>[n.node_id,n]));
  const walk=(start:string)=>{
    const nodes:ResponseNode[]=[],seen=new Set<string>();let next=start;
    while(byId.get(next)?.kind==='actions'){
      if(seen.has(next))throw Error("This action path contains a cycle.");
      seen.add(next);const node=byId.get(next)!;nodes.push(node);
      if(typeof node.next!=='string')throw Error("This action has no outgoing connection.");
      next=node.next;
    }
    return {nodes,next};
  };
  const prefix=walk(response.root),branch=byId.get(prefix.next);
  if(!branch||!['call','decision','target'].includes(branch.kind))return phase==='blocked'?null:{...prefix,branch:undefined,key:undefined};
  if(phase==='before')return {...prefix,branch:undefined,key:undefined};
  const key=branch.kind==='call'?(phase.startsWith('output:')?phase.slice(7):phase==='blocked'?'blocked':'out'):branch.kind==='target'?(phase==='blocked'?'when_missing':'when_found'):(phase==='blocked'?'when_false':'when_true');
  const start=branch.kind==='call'?continuationNext((branch.continuations as Record<string,unknown>)[key]):(branch[key] as {next:string}|undefined)?.next;
  return typeof start==='string'?{...walk(start),branch,key}:null;
}
export function actionPhase(route:Route,nodeId:string):ActionPhase { for(const n of route.response?.nodes??[])if(n.kind==='call')for(const output of Object.keys(n.continuations as Record<string,string>)){
  if(output==='out'||output==='blocked')continue;
  const phase:ActionPhase=`output:${output}`;
  if(actionSegment(route,phase)?.nodes.some(n=>n.node_id===nodeId))return phase;
 }
  if(actionSegment(route,'blocked')?.nodes.some(n=>n.node_id===nodeId))return 'blocked';
  const prefix=actionSegment(route,'before');
  return prefix?.nodes.some(n=>n.node_id===nodeId)&&route.response?.nodes.some(n=>n.node_id===prefix.next&&['call','decision','target'].includes(n.kind))?'before':'after';
}
export function moveActions(route:Route,phase?:ActionPhase) {
  const candidates=phase?actionSegment(route,phase)?.nodes??[]:[
    ...(actionSegment(route,'before')?.nodes??[]),
    ...(actionSegment(route,'after')?.nodes??[]),
    ...(actionSegment(route,'blocked')?.nodes??[]),
    ...(route.response?.nodes.filter(n=>n.kind==='actions')??[]),
  ];
  const nodes=[...new Map(candidates.map(n=>[n.node_id,n])).values()];
  return nodes.flatMap(n=>(n.actions as Record<string,unknown>[]).map((action,index)=>({nodeId:n.node_id,index,action})));
}
export function addMoveAction(scene: Scene, routeId: string, insertion?:number,phase:ActionPhase="after") {
  const route = scene.machine_logic.routes.find((r) => r.route_id === routeId)!;
  const segment=actionSegment(route,phase);
  if(!segment)throw Error("Select a transition line to place the action.");
  const id = nextId(
    "action",
    route.response!.nodes.map((n) => n.node_id),
  );
  const placeholder:Record<string,unknown>={kind:"studio.unconfigured",_studioDraft:true};
  const response = structuredClone(route.response!);
  const actions=moveActions(route,phase);
  if(insertion!==undefined&&(!Number.isInteger(insertion)||insertion<0||insertion>actions.length))throw Error("Invalid action position.");
  const before=insertion===undefined?undefined:actions[insertion];
  if(before){
    const node=response.nodes.find(n=>n.node_id===before.nodeId)!;
    (node.actions as Record<string,unknown>[]).splice(before.index,0,placeholder);
    return {id:before.nodeId,index:before.index,commands:[{kind:"scene.response.set",scene_id:scene.scene_id,route:{...route,response}}] as Command[]};
  }
  const last=segment.nodes.at(-1);
  const next=segment.next;
  if(last)response.nodes.find(n=>n.node_id===last.node_id)!.next=id;
  else if(segment.branch&&segment.key){
    const node=response.nodes.find(n=>n.node_id===segment.branch!.node_id)!;
    if(node.kind==='call')(node.continuations as Record<string,unknown>)[segment.key]=retargetContinuation((node.continuations as Record<string,unknown>)[segment.key],id);
    else (node[segment.key] as {next:string}).next=id;
  }else response.root=id;
  response.nodes.push({
    node_id: id,
    kind: "actions",
    actions: [placeholder],
    next,
  });
  return {
    id,
    index:0,
    commands: [
      {
        kind: "scene.response.set",
        scene_id: scene.scene_id,
        route: { ...route, response },
      },
    ] as Command[],
  };
}
export function updateMoveAction(
  scene: Scene,
  routeId: string,
  nodeId: string,
  index: number,
  action: MoveAction,
): Command[] {
  const route = scene.machine_logic.routes.find((r) => r.route_id === routeId)!;
  const response = structuredClone(route.response!);
  const node = response.nodes.find((n) => n.node_id === nodeId);
  if (!node || !Array.isArray(node.actions) || !node.actions[index])
    throw Error("Action no longer exists.");
  if((node.actions[index] as Record<string,unknown>)._studioDraft===true||action._studioDraft===true){
    const selected=['send_event','send_input'].includes(action.kind)?behaviors(scene).instances.find(i=>i.instance_id===action.instance_ref):undefined;
    const complete=action.kind==='property.set'?propertyChoices(scene,routeId).some(p=>p.name===action.property_ref&&!p.missing.length&&(p.type==='boolean'?typeof action.value==='boolean':Number.isInteger(action.value))):action.kind==='input.apply'?!!action.argument_ref&&!!propertyChoices(scene,routeId).find(p=>p.name===action.property_ref&&!p.missing.length&&p.type===inputArguments(scene,routeId)[action.argument_ref!])&&(['set','add','subtract'].includes(action.operation??'')&&(inputArguments(scene,routeId)[action.argument_ref!]==='int32'||action.operation==='set')):action.kind==='send_input'?completeSend(scene,route,action,nodeId): ['object.play_effect','object.play_clip','object.cancel_clip'].includes(action.kind)?!!action.object_ref&&(action.kind!=='object.play_clip'||!!action.animation_ref):action.kind==='play_sfx'?!!action.cue_ref:action.kind==='facing.set'?facingChoices(scene,routeId).some(c=>c.id===(action.property_ref??action.reference_ref))&&['left','right','up','down'].includes(action.direction??''):action.kind==='studio.group'?!!(scene.gameplay_groups as {groups:{group_id:string}[]}|undefined)?.groups.some(g=>g.group_id===action.group_ref):action.kind==="send_event"?action.machine_ref?isCompleteAction(action as FlowAction):!!selected&&!!behaviors(scene).behaviors.find(b=>b.behavior_id===selected.behavior_ref)?.interface.inputs.includes(action.event_ref??""):
      action.kind==="destination.move"?gridDestinations(scene).some(d=>d.destination_id===action.destination_ref)||!!behaviorSelection(scene,routeId)?.behavior.destinations?.some(d=>d.destination_id===action.destination_ref):
      (action.kind==="object.move_by"||action.kind==="object.set_position")?scene.objects.some(o=>o.object_id===action.object_ref):isCompleteAction(action as FlowAction);
    action={...action};if(complete)delete action._studioDraft;else action._studioDraft=true;
  }
  node.actions[index] = action;
  if(route.machine_ref==='studio.workspace')return [{kind:'scene.response.set',scene_id:scene.scene_id,route:{...route,response}}];
  if(action._studioDraft)return [{kind:"scene.response.set",scene_id:scene.scene_id,route:{...route,response}}];
  const commands: Command[] = ['input.apply','property.set'].includes(action.kind)?bindProperty(scene,routeId,action.property_ref!):action.kind==='facing.set'?facingWriteCommands(scene,routeId,action):[];
  if((!hasTransitionFields(action.kind)||!route.machine_ref.startsWith("behavior.")&&["object.play_clip","object.cancel_clip","object.play_effect"].includes(action.kind))&&isCompleteAction(action as FlowAction))commands.push(...claimFlowActionWrites(scene,{flowchart_id:'studio_action_bindings',display_name:'Action',parameters:[],outputs:[],root:'action',nodes:[{node_id:'action',kind:'actions',actions:[action]}]},routeId));
  if(action.kind==="destination.move"){
    const destination=gridDestinations(scene).find(d=>d.destination_id===action.destination_ref);
    const entity=gridEntities(scene).find(e=>e.entity_id===destination?.entity_ref);
    if(entity&&!behaviorSelection(scene,routeId)){
      if(entity.position_writer&&entity.position_writer!==route.machine_ref)throw Error("Another machine controls this object's grid position.");
      commands.push({kind:"scene.entity.set",scene_id:scene.scene_id,entity_id:entity.entity_id,changes:{position_writer:route.machine_ref}});
    }
  }
  if ((action.kind==="object.move_by"||action.kind==="object.set_position")&&scene.objects.some((o) => o.object_id === action.object_ref)) {
    const machine = scene.machine_logic.machines.find(
      (m) => m.machine_id === route.machine_ref,
    )!;
    const properties =
      action.kind === "object.move_by"
        ? ["x", "y"]
        : ["x", "y"].filter((p) => p in action);
    for (const other of scene.machine_logic.machines) {
      if (other.machine_id === machine.machine_id) continue;
      if (
        (
          other.object_writes as { object_ref: string; properties: string[] }[]
        ).some(
          (w) =>
            w.object_ref === action.object_ref &&
            w.properties.some((p) => properties.includes(p)),
        )
      )
        throw Error(
          `${other.display_name} already controls this object's position. Its binding has been preserved.`,
        );
    }
    const writes = structuredClone(machine.object_writes) as {
      object_ref: string;
      properties: string[];
    }[];
    const existing = writes.find((w) => w.object_ref === action.object_ref);
    if (existing)
      existing.properties = [
        ...new Set([...existing.properties, ...properties]),
      ];
    else writes.push({ object_ref: action.object_ref!, properties });
    commands.push({
      kind: "scene.machine.set",
      scene_id: scene.scene_id,
      machine: { ...machine, object_writes: writes },
    });
  }
  commands.push({
    kind: "scene.response.set",
    scene_id: scene.scene_id,
    route: { ...route, response },
  });
  return commands;
}
export function removeMoveAction(
  scene: Scene,
  routeId: string,
  nodeId: string,
  index: number,
): Command[] {
  const route = scene.machine_logic.routes.find((r) => r.route_id === routeId)!;
  const response = structuredClone(route.response!);
  const node = response.nodes.find((n) => n.node_id === nodeId)!;
  (node.actions as unknown[]).splice(index, 1);
  if (!(node.actions as unknown[]).length) {
    if (response.root === nodeId) response.root = node.next as string;
    response.nodes.forEach((n) => {
      if (n.next === nodeId) n.next = node.next;
      if(n.kind==="decision"||n.kind==="target")for(const key of n.kind==="target"?["when_found","when_missing"]:["when_true","when_false"]){const edge=n[key] as {next:string};if(edge.next===nodeId)edge.next=node.next as string;}
      if (n.kind === "call")
        for (const [key, value] of Object.entries(
          n.continuations as Record<string, string>,
        )) {
          if (continuationNext(value) === nodeId)
            (n.continuations as Record<string, unknown>)[key] =
              retargetContinuation(value,node.next as string);
        }
    });
    response.nodes = response.nodes.filter((n) => n.node_id !== nodeId);
  }
  return [
    {
      kind: "scene.response.set",
      scene_id: scene.scene_id,
      route: { ...route, response },
    },
  ];
}
export function moveLabel(action: Record<string, unknown>, scene: Scene) {
  if(action._studioDraft||action.kind==='unconfigured'||action.kind==='studio.unconfigured')return "Unconfigured action";
  if(action.kind==="object.play_effect")return action.effect==="invert"?"Invert":"Shake";
  if(action.kind==="object.play_clip")return "Play clip";
  if(action.kind==="object.cancel_clip")return "Cancel clip";
  if(action.kind==="play_sfx")return "Play SFX";
  if(action.kind==='studio.group'){const g=gameplayGroups(scene).find(g=>g.group_id===action.group_ref);return g?`${g.display_name} → ${groupInputs(scene,g).find(i=>i.id===g.input_ref)?.name??g.input_ref}`:'Missing group';}
  if(action.kind==='property.set')return `${action.property_ref??'Choose property'} = ${action.value??'?'}`;
  if(action.kind==='input.apply'){const value=`Received ${action.argument_ref??'value'}`,property=String(action.property_ref??'property');return action.operation==='subtract'?`Subtract ${value} from ${property}`:action.operation==='add'?`Add ${value} to ${property}`:`Set ${property} to ${value}`;}
  if(action.kind==='send_event'||action.kind==='send_input'){const i=behaviors(scene).instances.find(i=>i.instance_id===action.instance_ref),b=behaviors(scene).behaviors.find(b=>b.behavior_id===i?.behavior_ref)??scene.machine_logic.routes.filter(r=>r.response?.nodes.some(n=>Array.isArray(n.actions)&&n.actions.some(candidate=>candidate===action||JSON.stringify(candidate)===JSON.stringify(action)))).flatMap(r=>targetRecipients(scene,r,action as MoveAction))[0],e=(b?.machine_logic.events as {event_id:string;display_name:string}[]|undefined)?.find(e=>e.event_id===action.event_ref);return `${action.target_ref?'Found object':gridEntities(scene).find(x=>x.entity_id===i?.entity.owner_id)?.display_name??'Choose object'} → ${e?.display_name??(action.target_ref?action.event_ref:'Choose event')}${action.kind==='send_input'&&action.arguments&&Object.keys(action.arguments as object).length?` (${Object.entries(action.arguments as Record<string,unknown>).map(([name,value])=>`${name}=${String(value)}`).join(', ')})`:''}`;}

  if(action.kind==="facing.set")return `Face ${String(action.direction??"")} · ${facingChoices(scene).find(c=>c.id===action.reference_ref)?.label??action.property_ref??"Choose object"}`;
  if(action.kind==="movement.start")return "Animated Move";
  if(action.kind==="destination.move")return `Move ${destinationLabel(scene,String(action.destination_ref??""))} · 1 cell`;
  const object = scene.objects.find((o) => o.object_id === action.object_ref);
  if (!object) return "Choose object";
  const name = object.display_name ?? object.object_id;
  return action.kind === "object.move_by"
    ? `Move ${name} · ${action.dx ?? 0} right, ${action.dy ?? 0} up`
    : action.kind === "object.set_position"
      ? `Place ${name} · ${action.x ?? "—"}, ${action.y ?? "—"}`
      : String(action.kind);
}

export function movePlacedObject(scene:Scene,id:string,p:{x:number;y:number}):Command[]{
  const entity=objectEntity(scene,id),map=(scene.world as {map?:{cell_width:number;cell_height:number}}|undefined)?.map;
  if(entity&&map)return [setGridPosition(scene,entity.entity_id,{x:Math.round(p.x/map.cell_width),y:Math.round(p.y/map.cell_height)})];
  return [objectProperties(scene,id,p)];
}

export function reorderActionTo(scene: Scene, routeId: string, phase: ActionPhase, from: number, to: number) {
  const route = scene.machine_logic.routes.find(r => r.route_id === routeId)!;
  const slots = moveActions(route, phase);
  if (![from,to].every(i => Number.isInteger(i) && i >= 0 && i < slots.length)) throw Error("Invalid action order.");
  const ordered = slots.map(a => a.action);
  const [moved] = ordered.splice(from, 1); ordered.splice(to, 0, moved);
  const response = structuredClone(route.response!);
  slots.forEach((slot,i) => { (response.nodes.find(n=>n.node_id===slot.nodeId)!.actions as Record<string,unknown>[])[slot.index] = ordered[i]; });
  return {target:slots[to],commands:[{kind:"scene.response.set",scene_id:scene.scene_id,route:{...route,response}}] as Command[]};
}

export function reorderAction(scene: Scene, routeId: string, nodeId: string, index: number, direction: -1 | 1) {
  const route = scene.machine_logic.routes.find(r => r.route_id === routeId)!;
  const phase=actionPhase(route,nodeId);
  const actions = moveActions(route,phase);
  const from = actions.findIndex(a => a.nodeId === nodeId && a.index === index);
  const target = actions[from + direction];
  if (from < 0 || !target) throw Error("Action cannot move further in this response.");
  const response = structuredClone(route.response!);
  const a = response.nodes.find(n => n.node_id === nodeId)!.actions as Record<string, unknown>[];
  const b = response.nodes.find(n => n.node_id === target.nodeId)!.actions as Record<string, unknown>[];
  [a[index], b[target.index]] = [b[target.index], a[index]];
  return {target, commands: [{kind:"scene.response.set", scene_id:scene.scene_id, route:{...route,response}}] as Command[]};
}

// Source-pixel grid geometry, independent of output/dither scale.
export function sheetGrid(width:number,height:number,slice:SheetSlice){
  return {columns:(width-2*slice.marginX+slice.spacingX)/(slice.width+slice.spacingX),
    rows:(height-2*slice.marginY+slice.spacingY)/(slice.height+slice.spacingY)};
}
export function sliceFromCount(width:number,height:number,slice:SheetSlice,axis:"columns"|"rows",count:number):SheetSlice{
  if(!Number.isSafeInteger(count)||count<1)throw Error("Rows and columns must be positive whole numbers.");
  return axis==="columns"?{...slice,width:(width-2*slice.marginX-(count-1)*slice.spacingX)/count}
    :{...slice,height:(height-2*slice.marginY-(count-1)*slice.spacingY)/count};
}
export function validateSheetGrid(width:number,height:number,slice:SheetSlice){
  if(!Number.isInteger(slice.width)||!Number.isInteger(slice.height))throw Error("Rows and columns must divide the sheet into whole pixels, including gaps and borders.");
  const grid=sheetGrid(width,height,slice);
  if(!Number.isInteger(grid.columns)||!Number.isInteger(grid.rows))throw Error("Tile dimensions leave unused pixels. Adjust the tile size, gaps or outer border.");
  return grid;
}

// Preview geometry must remain available even when the cuts are not importable.
export function sheetCutGuides(width:number,height:number,slice:SheetSlice){
  function cuts(extent:number,size:number,gap:number,margin:number){
    if(!Number.isFinite(size)||size<=0||gap<0||margin<0)return [];
    const stride=size+gap, count=Math.min(65535,Math.ceil((extent-margin)/stride));
    const values=new Set<number>();
    for(let i=0;i<count;i++)for(const x of [margin+i*stride,margin+i*stride+size])
      if(x>=0&&x<=extent)values.add(x);
    return [...values];
  }
  return {vertical:cuts(width,slice.width,slice.spacingX,slice.marginX),
    horizontal:cuts(height,slice.height,slice.spacingY,slice.marginY)};
}

export function editSheetCount(width:number,height:number,slice:SheetSlice,axis:"columns"|"rows",text:string){
  const count=Number(text);
  const valid=text.trim()!==""&&Number.isSafeInteger(count)&&count>=1;
  return {text,valid,slice:valid?sliceFromCount(width,height,slice,axis,count):slice};
}
