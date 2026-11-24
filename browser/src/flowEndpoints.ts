import type {Command, Logic, Route} from './model';
import {linearResponse} from './model';
import {finishGraphFlowEnds} from './flowEnds';

/** Remove only unused, empty implementation endpoints, never authored nodes.
 * Count references from every node (even disconnected drafts and unknown fields).
 * Includes the ordinary and reusable-trigger endpoint names.
 * A plain unfinished trigger still needs its destination placeholder. */
export function cleanFlowEndpoints(route: Route): Route {
  const response = route.response;
  if (!response?.nodes.some(n=>n.kind==='call')) return route;
  const path=linearResponse(route),unfinishedEnd=path&&!path.connected?path.terminal.node_id:undefined;
  const references = new Set<string>([response.root]);
  const visit = (value: unknown): void => {
    if (typeof value==='string') references.add(value);
    else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value==='object')
      for (const [key,child] of Object.entries(value)) if (key!=='node_id') visit(child);
  };
  response.nodes.forEach(visit);
  const nodes = response.nodes.filter(n=>!(n.kind==='return'
    && /^(destination|end|clear_end|blocked_end|output_end_[0-9]+)$/.test(n.node_id)
    && Object.keys(n).every(k=>k==='node_id'||k==='kind')
    && !references.has(n.node_id)&&n.node_id!==unfinishedEnd));
  return nodes.length===response.nodes.length ? route : {...route,response:{...response,nodes}};
}
export function cleanFlowGraphEndpoints(graph: Logic): Logic {
  const copy = structuredClone(graph);
  finishGraphFlowEnds(copy);
  copy.routes = copy.routes.map(cleanFlowEndpoints);
  const instances = copy.instance_behaviors as {behaviors?:{machine_logic:Logic}[]}|undefined;
  for (const behavior of instances?.behaviors??[])
    behavior.machine_logic = cleanFlowGraphEndpoints(behavior.machine_logic);
  return copy;
}
export function cleanFlowEndpointCommands(commands: Command[]): Command[] {
  return commands.map(command=>command.kind==='scene.response.set'
    ? {...command,route:cleanFlowEndpoints(command.route as Route)}
    : command.kind==='scene.machines.set'
      ? {...command,machine_logic:cleanFlowGraphEndpoints(command.machine_logic as Logic)}
      : command);
}
