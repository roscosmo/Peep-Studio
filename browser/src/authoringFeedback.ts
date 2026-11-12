import {
  linearResponse,
  type DocumentResult,
  type Issue,
  type Route,
  type Scene,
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
    scene.machine_logic.events as { event_id?: string; display_name?: string }[]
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
  return { sceneId: scene.scene_id, routeId: route?.route_id };
}
export function authoringFeedback(document: DocumentResult | null) {
  const unfinished: UnfinishedConnection[] = [];
  const errors: Issue[] = [];
  if (!document) return { unfinished, errors };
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
  ]) {
    const key = JSON.stringify([issue.code, issue.path, issue.message]);
    if (seen.has(key)) continue;
    seen.add(key);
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
    else errors.push(issue);
  }
  return { unfinished, errors };
}
