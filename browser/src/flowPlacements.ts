import type {Scene, Logic} from "./model";

// Read-only inventory: embedded definitions are authored flows too. Never synthesize
// shared links: actor duplication can remove their original definition identity.
export function flowPlacements(scene: Scene): {flowchart_id: string}[] {
  const behaviors = (scene.machine_logic?.instance_behaviors as {behaviors?: {machine_logic: Logic}[]}|undefined)?.behaviors ?? [];
  const ids = new Set<string>();
  for (const graph of [scene.machine_logic, ...behaviors.map(b => b.machine_logic)]) {
    if(!graph)continue;
    for (const link of graph.flowchart_links ?? []) ids.add(link.flowchart_id);
    for (const flow of graph.flowcharts ?? []) if (Array.isArray(flow.parameters) && Array.isArray(flow.outputs)) ids.add(flow.flowchart_id);
  }
  return [...ids].map(flowchart_id => ({flowchart_id}));
}
