import {flowPorts} from './flowGraph';
import {continuationNext} from './continuations';
/** Upgrade a cloned graph using public checked-value forms. Does not reorder,
 * recheck, inline calls or change definition/call identities. */
export function captureMovementGraph(source:any):any {
 const graph=structuredClone(source);
 for(const b of graph.instance_behaviors?.behaviors??[]){const nested=captureMovementGraph({...b.machine_logic,animated_moves:b.animated_moves});delete nested.animated_moves;b.machine_logic=nested;}
 const definitions=new Map<string,any>((graph.flowcharts??[]).map((d:any)=>[d.flowchart_id,d]));
 const signatures=new Map<string,{parameter:string;output:string;value:string}>();
 for(const d of definitions.values()){
  const check=d.nodes.find((n:any)=>n.node_id===d.root),c=check?.condition;
  if(check?.kind==='destination.check'&&check.destination_ref?.parameter_ref){const end=d.nodes.find((n:any)=>n.node_id===check.when_clear.next);const value=Object.keys(end?.values??{}).find(k=>end.values[k]?.checked_destination_ref===check.when_clear.value_id);if(end?.output_ref&&value)signatures.set(d.flowchart_id,{parameter:check.destination_ref.parameter_ref,output:end.output_ref,value});continue;}
  if(check?.kind!=='decision'||c?.kind!=='destination.clear'||!c.destination_ref?.parameter_ref)continue;
  const yes=d.nodes.find((n:any)=>n.node_id===check.when_true?.next),no=d.nodes.find((n:any)=>n.node_id===check.when_false?.next);
  if(d.nodes.length!==3||yes?.kind!=='return'||no?.kind!=='return'||!yes.output_ref||!no.output_ref)continue;
  const value='checked_cell';
  const output=d.outputs.find((o:any)=>o.output_id===yes.output_ref);if(!output||output.values)continue;
  output.values=[{value_id:value,type:'checked_destination'}];
  yes.values={[value]:{checked_destination_ref:value}};
  check.kind='destination.check';check.destination_ref=c.destination_ref;check.when_clear={...check.when_true,value_id:value};check.when_blocked=check.when_false;delete check.condition;delete check.when_true;delete check.when_false;
  signatures.set(d.flowchart_id,{parameter:c.destination_ref.parameter_ref,output:yes.output_ref,value});
 }
 let used=signatures.size>0;
 for(const route of graph.routes??[]){const response=route.response;if(!response)continue;
  const captures=new Map<string,{destination:string;value:string;start:string;source:string;port:string}>();
  const ids=new Set<string>();const scan=(v:any)=>{if(typeof v==='string')ids.add(v);else if(v&&typeof v==='object')Object.values(v).forEach(scan);};scan(response);
  const fresh=()=>{let i=1;while(ids.has('checked_cell_'+i))i++;const id='checked_cell_'+i;ids.add(id);return id;};
  for(const n of response.nodes){
   if(n.kind==='decision'&&n.condition?.kind==='destination.clear'&&typeof n.condition.destination_ref==='string'){
    const value=fresh(),destination=n.condition.destination_ref;
    n.kind='destination.check';n.destination_ref=destination;n.when_clear={...n.when_true,value_id:value};n.when_blocked=n.when_false;delete n.condition;delete n.when_true;delete n.when_false;used=true;
   }
   if(n.kind==='destination.check'&&typeof n.destination_ref==='string')captures.set(n.node_id,{destination:n.destination_ref,value:n.when_clear.value_id,start:n.when_clear.next,source:n.node_id,port:'when_clear'});
   if(n.kind==='call'){
    const sig=signatures.get(n.flowchart_ref);if(!sig)continue;
    const destination=n.arguments?.[sig.parameter],edge=n.continuations?.[sig.output];if(typeof destination!=='string'||!edge)continue;
    const value=(typeof edge==='object'?edge.bindings?.[sig.value]:undefined)??fresh();n.continuations[sig.output]={...(typeof edge==='object'?edge:{}),next:continuationNext(edge),bindings:{...(edge.bindings??{}),[sig.value]:value}};
    captures.set(n.node_id,{destination,value,start:continuationNext(edge),source:n.node_id,port:'continuation:'+sig.output});
   }
  }
  // Require a capture on every incoming path, not merely one reachable branch.
  const dominates=(capture:{source:string;port:string},target:string)=>{const pending=[response.root],seen=new Set<string>();while(pending.length){const id=pending.pop()!;if(seen.has(id))continue;if(id===target)return false;seen.add(id);const n=response.nodes.find((n:any)=>n.node_id===id);if(n)pending.push(...flowPorts(n).filter(p=>id!==capture.source||p.id!==capture.port).map(p=>p.next));}return true;};
  const reaches=(start:string,target:string)=>{const pending=[start],seen=new Set<string>();while(pending.length){const id=pending.pop()!;if(id===target)return true;if(seen.has(id))continue;seen.add(id);const n=response.nodes.find((n:any)=>n.node_id===id);if(n)pending.push(...flowPorts(n).map(p=>p.next));}return false;};
  for(const n of response.nodes)for(let i=0;i<(n.actions??[]).length;i++){
   const a=n.actions[i],move=a.kind==='movement.start'?graph.animated_moves?.moves?.find((m:any)=>m.move_id===a.move_ref):undefined;
   if(a.kind!=='destination.move'&&!move)continue;
   const destination=move?.destination_ref??a.destination_ref;
   const candidates=[...captures.values()].filter(c=>c.destination===destination&&reaches(c.start,n.node_id)&&dominates(c,n.node_id));
   // Prefer a later check if one capture dominates another capture's path.
   const nearest=candidates.filter(c=>!candidates.some(other=>other!==c&&reaches(c.start,other.start)&&!reaches(other.start,c.start)));
   if(nearest.length!==1)continue;
   const checked_destination={checked_destination_ref:nearest[0].value};
   n.actions[i]=move?{kind:'movement.start_checked',checked_destination,duration_ms:move.duration_ms,completion:structuredClone(move.completion),...(move.clip?{clip:structuredClone(move.clip)}:{})}:{kind:'destination.move_checked',checked_destination};used=true;
  }
 }
 if(used)graph.checked_destinations={version:1};
 return graph;
}
