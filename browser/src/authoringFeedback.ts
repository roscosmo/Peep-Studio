import {collisionOccupancyCount,gridDestinations,gridEntities} from "./gridAuthoring";
import {
  linearResponse,
  type DocumentResult,
  type Issue,
  type Route,
  type Scene,
  type Command,
} from "./model";
import { definitionFor, editableFlow, isGridFlow } from "./flowAuthoring";

export type UnfinishedConnection = {
  sceneId: string;
  routeId: string;
  flowId?: string;
  stateIds: string[];
  location: string;
  trigger: string;
  title: string;
  guidance: string;
  technical: Issue[];
};
export function triggerLabel(scene: Scene, route: Route) {
  const input = scene.input_actions.find(
    (i) => i.action_id === route.event_ref,
  );
  if (input) {
    const source = input.logical_source
      .replace("BUTTON_", "")
      .replace("JOY_", "");
    const name =
      source.length === 1 ? source : source[0] + source.slice(1).toLowerCase();
    const event = input.event_kind ?? "press";
    return `${name} ${event === "press" ? "pressed" : event === "release" ? "released" : event}`;
  }
  const event = (
    (scene.machine_logic.events??[]) as { event_id?: string; display_name?: string }[]
  ).find((e) => e.event_id === route.event_ref);
  return event?.display_name ?? route.event_ref;
}
export function unfinishedConnection(
  scene: Scene,
  route: Route,
): UnfinishedConnection | null {
  const chain = linearResponse(route);
  if (!chain || chain.connected) return null;
  const machine = scene.machine_logic.machines.find(
    (m) => m.machine_id === route.machine_ref,
  );
  const stateIds = route.from_states;
  const states = stateIds.map(
    (id) => scene.states.find((s) => s.state_id === id)?.display_name ?? id,
  );
  const trigger = triggerLabel(scene, route);
  return {
    sceneId: scene.scene_id,
    routeId: route.route_id,
    stateIds,
    trigger,
    location: [
      scene.display_name,
      machine?.display_name ?? route.machine_ref,
      states.join(", ") || "Any State",
    ].join(" / "),
    flowId: chain.calls[0]?.flowchart_ref as string | undefined,
    title: chain.calls.length
      ? `${trigger}: the flowchart's Pass output has no destination yet`
      : `${trigger} has no destination yet`,
    guidance: chain.calls.length
      ? "Drag the flowchart’s Pass output to a State, or choose a destination or Stay in the trigger inspector. Existing actions are retained."
      : chain.actions.length
        ? "Choose a destination State or Stay in the inspector. Your actions are still on this response."
        : "Drag the highlighted output to a State in this machine, or choose a destination in the inspector. Choose Stay explicitly if it should remain in the current State.",
    technical: [],
  };
}
export function issueTarget(document: DocumentResult, issue: Issue) {
  const location = `${issue.path ?? ""} ${issue.message}`;
  const scene = document.document.scenes.find(
    (s) =>
      location.includes(`scene[${s.scene_id}]`) ||
      location.includes(`scenes[${s.scene_id}]`),
  );
  if (!scene) return null;
  const route = scene.machine_logic?.routes.find((r) =>
    location.includes(`routes[${r.route_id}]`),
  );
  return route ? { sceneId: scene.scene_id, routeId: route.route_id } : null;
}
export function sceneForIssue(document:DocumentResult,issue:Issue){
 const location=`${issue.path??''} ${issue.message}`;
 return document.document.scenes.find(s=>location.includes(`scene[${s.scene_id}]`)||location.includes(`scenes[${s.scene_id}]`));
}
/** Explain a reported readiness failure from the current authored Scene, never fix it implicitly. */
export function describeSceneIssue(document:DocumentResult,issue:Issue):ObjectReferenceIssue{
 const scene=sceneForIssue(document,issue);if(!scene)return issue;
 if(issue.code==='AUTHORING_MACHINE_REQUIRED'||/Connect at least one machine initial State before Run/i.test(issue.message)){
  const machines=scene.machine_logic?.machines??[];
  const machine=machines.find(m=>m.states.some(id=>scene.states.some(s=>s.state_id===id)))??machines[0];
  if(!machine)return {...issue,message:`${scene.display_name}: add a machine before Run.`,guidance:'In Logic, place a Machine, add a State inside it, then connect its Start marker to that State.',readiness:{sceneId:scene.scene_id,kind:'machine'},technical:[issue]};
  if(!machine.states.some(id=>scene.states.some(s=>s.state_id===id)))return {...issue,message:`${scene.display_name} / ${machine.display_name}: add a State before Run.`,guidance:'Place a State inside this machine, then connect its Start marker to that State.',readiness:{sceneId:scene.scene_id,machineId:machine.machine_id,kind:'state'},technical:[issue]};
  return {...issue,message:`${scene.display_name} / ${machine.display_name}: connect an initial State before Run.`,guidance:'Connect this machine’s Start marker to one of its States.',readiness:{sceneId:scene.scene_id,machineId:machine.machine_id,kind:'entry'},technical:[issue]};
 }
 return {...issue,message:`${scene.display_name}: ${issue.message}`,technical:[issue]};
}
export function authoringFeedback(document: DocumentResult | null) {
  const unfinished: UnfinishedConnection[] = [];
  const errors: ObjectReferenceIssue[] = [];
  if (!document) return { unfinished, errors };
  errors.push(...missingObjectReferences(document),...missingArtworkReferences(document),...collisionCheckIssues(document));
  for (const scene of document.document.scenes) {
    for (const route of scene.machine_logic?.routes ?? []) {
      const item = unfinishedConnection(scene, route);
      if (item) unfinished.push(item);
      for (const call of linearResponse(route)?.calls ?? []) {
        const def = definitionFor(document, scene, String(call.flowchart_ref));
        const args = call.arguments as Record<string, unknown>;
        if (
          !editableFlow(def) ||
          !def?.parameters.length ||
          (isGridFlow(def)?args?.cell:args?.value) !== undefined
        )
          continue;
        unfinished.push({
          sceneId: scene.scene_id,
          routeId: route.route_id,
          flowId: String(call.flowchart_ref),
          stateIds: route.from_states,
          location: `${scene.display_name} / ${def.display_name}`,
          trigger: triggerLabel(scene, route),
          title: `${def.display_name} needs ${isGridFlow(def)?"a checked cell":"a variable"}`,
          guidance: isGridFlow(def)?"Choose the object and adjacent cell in the flowchart inspector.":
            "Choose the variable to check in the flowchart inspector, or create one there. The check and its connections are kept while you configure it.",
          technical: [],
        });
      }
    }
  }
  const seen = new Set<string>();
  for (const issue of [
    ...(document.issues ?? []),
    ...(document.execution_issues ?? []),
    ...(document.target_issues ?? []),
  ]) {
    const key = JSON.stringify([issue.code, issue.path, issue.message]);
    if (seen.has(key)) continue;
    seen.add(key);
    if (/frame does not exist/i.test(issue.message)) {
      const matches=errors.filter(e=>e.artwork && (!issue.path || issue.path==='scenes' ||
        issue.path.includes(`scenes[${e.artwork.sceneId}]`)&&(!issue.path.includes('objects[')||issue.path.includes(`objects[${e.artwork.objectId}]`))));
      if(matches.length){for(const match of matches)(match.technical??=[]).push(issue);continue;}
    }
    if (/collision query actor must have exactly one occupancy declaration/i.test(issue.message)) {
      const matches=errors.filter(e=>e.collision && issue.message.startsWith(`${e.collision.destinationId}:`) &&
        (!issue.path || issue.path==='scenes' || issue.path.includes(`scenes[${e.collision.sceneId}]`)));
      if(matches.length){for(const match of matches)(match.technical??=[]).push(issue);continue;}
    }
    const target = issueTarget(document, issue);
    const missingBinding =
      /Arguments must bind each declared parameter exactly once/i.test(
        issue.message,
      );
    const item = unfinished.find(
      (u) =>
        u.sceneId === target?.sceneId &&
        u.routeId === target.routeId &&
        (missingBinding
          ? (u.title.endsWith("needs a variable")||u.title.endsWith("needs a checked cell"))
          : !(u.title.endsWith("needs a variable")||u.title.endsWith("needs a checked cell"))),
    );
    // Translate only the known missing-link diagnostic. Other failures on the
    // same response stay visible, even when that response is also unfinished.
    if (
      item &&
      issue.code === "TERMINAL_ORDER_UNAVAILABLE" &&
      (missingBinding ||
        /: unknown root$|: unknown edge destination 'unconnected'$|Output continuation must name a caller node$/i.test(
          issue.message,
        ))
    )
      item.technical.push(issue);
    else {
      const explained=describeSceneIssue(document,issue);
      const existing=explained.readiness&&errors.find(e=>e.readiness&&JSON.stringify(e.readiness)===JSON.stringify(explained.readiness));
      if(existing)existing.technical=[...(existing.technical??[]),...(explained.technical??[issue])];
      else errors.push(explained);
    }
  }
  return { unfinished, errors };
}

export type ObjectReferenceIssue = Issue & {guidance?:string;readiness?:{sceneId:string;machineId?:string;kind:'machine'|'state'|'entry'};collision?:{sceneId:string;routeId:string;flowId:string;entityId:string;destinationId:string};artwork?:{sceneId:string;objectId:string;entityId?:string;stateId?:string};technical?:Issue[];reference?:{sceneId:string;machineId:string;routeId?:string;nodeId?:string;index?:number;objectId:string;ownership:boolean}};
export function missingObjectReferences(document:DocumentResult):ObjectReferenceIssue[]{
 const issues:ObjectReferenceIssue[]=[];
 for(const scene of document.document.scenes){
  const objects=new Set((scene.objects??[]).map(o=>o.object_id));
  for(const machine of scene.machine_logic?.machines??[]){
   for(const write of (machine.object_writes??[]) as {object_ref:string;properties:string[]}[]){
    if(objects.has(write.object_ref)&&write.properties?.length)continue;
    issues.push({code:'STUDIO_OBJECT_OWNERSHIP_INVALID',message:`${scene.display_name} / ${machine.display_name}: ${objects.has(write.object_ref)?'empty property permission':'permission references missing artwork'} “${write.object_ref}”`,
     path:`scenes[${scene.scene_id}].machines[${machine.machine_id}].object_writes[${write.object_ref}]`,
     reference:{sceneId:scene.scene_id,machineId:machine.machine_id,objectId:write.object_ref,ownership:true}});
   }
  }
  for(const route of scene.machine_logic?.routes??[]){
   const machine=scene.machine_logic.machines.find(m=>m.machine_id===route.machine_ref);
   const states=route.from_states.map(id=>scene.states.find(s=>s.state_id===id)?.display_name??id).join(', ')||'Any State';
   for(const node of route.response?.nodes??[]){
    (Array.isArray(node.actions)?node.actions:[]).forEach((a:Record<string,unknown>,index:number)=>{
     if(typeof a.object_ref!=='string'||objects.has(a.object_ref))return;
     issues.push({code:'STUDIO_ACTION_OBJECT_MISSING',message:`${scene.display_name} / ${machine?.display_name??route.machine_ref} / ${states} / ${triggerLabel(scene,route)}: action ${index+1} references missing artwork “${a.object_ref}”`,
      path:`scenes[${scene.scene_id}].routes[${route.route_id}].response.nodes[${node.node_id}].actions[${index}]`,
      reference:{sceneId:scene.scene_id,machineId:route.machine_ref,routeId:route.route_id,nodeId:node.node_id,index,objectId:a.object_ref,ownership:false}});
    });
   }
  }
 }
 return issues;
}
export function removeInvalidObjectPermission(scene:Scene,machineId:string,objectId:string):Command{
 const machine=scene.machine_logic.machines.find(m=>m.machine_id===machineId);
 if(!machine)throw Error('Machine no longer exists.');
 const exists=scene.objects.some(o=>o.object_id===objectId);
 return {kind:'scene.machine.set',scene_id:scene.scene_id,machine:{...machine,object_writes:machine.object_writes.filter(w=>{
  const write=w as {object_ref:string;properties:string[]};
  return write.object_ref!==objectId||(exists&&!!write.properties?.length);
 })}};
}

export function missingArtworkReferences(document:DocumentResult):ObjectReferenceIssue[]{
 const frames=new Set((document.document.assets??[]).flatMap(a=>a.frames.map(f=>f.frame_id)));
 const issues:ObjectReferenceIssue[]=[];
 for(const scene of document.document.scenes){
  for(const object of scene.objects??[]){
   if(object.kind!=='sprite')continue;
   const variants=[{stateId:undefined as string|undefined,ref:object.defaults.visual_ref},
    ...scene.states.flatMap(state=>(state.object_overrides as {object_ref:string;visual_ref?:string}[]??[])
     .filter(o=>o.object_ref===object.object_id&&o.visual_ref).map(o=>({stateId:state.state_id,ref:o.visual_ref})))];
   for(const variant of variants){
    if(!variant.ref||frames.has(variant.ref))continue;
    const entity=(scene.world as {entities?:{entity_id:string;visual_ref?:string;visual_bindings?:{object_ref:string}[]}[]}|undefined)?.entities?.find(e=>e.visual_ref===object.object_id||e.visual_bindings?.some(b=>b.object_ref===object.object_id));
    issues.push({code:'STUDIO_SPRITE_MISSING',message:`${object.display_name??object.object_id} — missing sprite`,
     path:`scenes[${scene.scene_id}].objects[${object.object_id}]${variant.stateId?`.states[${variant.stateId}]`:'.defaults'}.visual_ref`,
     artwork:{sceneId:scene.scene_id,objectId:object.object_id,entityId:entity?.entity_id,stateId:variant.stateId},
     technical:[{code:'MISSING_FRAME',message:`Missing sprite: ${variant.ref}`,path:scene.display_name}]});
   }
  }
 }
 return issues;
}

export function collisionCheckIssues(document:DocumentResult):ObjectReferenceIssue[]{
  const issues:ObjectReferenceIssue[]=[];
  for(const scene of document.document.scenes){
    for(const route of scene.machine_logic?.routes??[]){
      for(const call of route.response?.nodes??[]){
        if(call.kind!=="call")continue;
        const flowId=String(call.flowchart_ref);
        const def=definitionFor(document,scene,flowId);
        if(!isGridFlow(def))continue;
        const cell=(call.arguments as {cell?:string}|undefined)?.cell;
        const destination=gridDestinations(scene).find(d=>d.destination_id===cell);
        const object=gridEntities(scene).find(o=>o.entity_id===destination?.entity_ref);
        if(!destination||!object)continue;
        const count=collisionOccupancyCount(scene,object.entity_id);
        if(count===1)continue;
        issues.push({code:"STUDIO_COLLISION_OCCUPANCY",message:`${object.display_name} — ${count===0?"enable collision occupancy":"repair duplicate collision occupancy"} for ${def?.display_name??"Cell clear"} (${destination.cell.direction}, ${triggerLabel(scene,route)})`,
          path:`scenes[${scene.scene_id}].routes[${route.route_id}].response.nodes[${call.node_id}]`,
          collision:{sceneId:scene.scene_id,routeId:route.route_id,flowId,entityId:object.entity_id,destinationId:destination.destination_id}});
      }
    }
  }
  return issues;
}
