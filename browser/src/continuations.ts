/** Public call edges can carry returned-value bindings alongside their destination. */
export function continuationNext(edge:unknown):string {
 if(typeof edge==='string')return edge;
 if(edge&&typeof edge==='object'&&typeof (edge as {next?:unknown}).next==='string')return (edge as {next:string}).next;
 return '';
}
export function retargetContinuation(edge:unknown,next:string):string|Record<string,unknown>{
 return edge&&typeof edge==='object'&&!Array.isArray(edge)?{...edge,next}:next;
}
