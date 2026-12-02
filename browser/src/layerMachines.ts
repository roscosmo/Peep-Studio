/** Filter configured machines by layer, but keep triggerless drafts available to author. */
export function unusedLayerMachines(nodes:ReadonlyArray<{id:string;parentId?:string;type?:string;data:Record<string,unknown>}>,visible:(route:string,state:string)=>boolean){
 const used=new Set<string>(),configured=new Set<string>();
 for(const node of nodes){
  if(node.type!=='state'||!node.parentId)continue;
  const routes=(node.data.routes??[]) as {id:string}[];
  if(routes.length)configured.add(node.parentId);
  if(routes.some(route=>visible(route.id,node.id.slice(2))))used.add(node.parentId);
 }
 return new Set(nodes.filter(node=>node.type==='machine'&&configured.has(node.id)&&!used.has(node.id)).map(node=>node.id));
}
