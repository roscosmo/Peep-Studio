export type ActionPathHit=import('./stagedActions').ActionTarget&{client:{x:number;y:number};distance:number;order?:number};
/** Read actual SVG geometry so bends, self loops and fractional zoom agree with the visible path. */
export function nearestActionPath(root:Element,client:{x:number;y:number},radius=22,ignore?:{alias:string;nodeId:string},eligible?:(edgeId:string)=>boolean):ActionPathHit|null{
 let best:ActionPathHit|null=null;
 for(const path of root.querySelectorAll<SVGPathElement>('.react-flow__edge .react-flow__edge-path,.flow-internal:not(.flow-overview) [data-flow-edge]')){
  const internal=path.getAttribute('data-flow-edge'),alias=path.closest('.react-flow__node-flow')?.getAttribute('data-id')?.slice(2),edgeId=internal&&alias?'internal:'+alias+':'+internal:path.closest('[data-id]')?.getAttribute('data-id');if(!edgeId||eligible&&!eligible(edgeId)||(!internal&&!/^(output|route|scene-ending|pending-scene|flow-in|blocked|check|when_true|when_false):/.test(edgeId)))continue;
  if(internal&&!path.hasAttribute('data-flow-actions')&&ignore&&alias===ignore.alias&&(internal.split(':')[0]===ignore.nodeId||path.getAttribute('data-flow-to')===ignore.nodeId))continue;
  const actions: {nodeId:string;fraction:number}[]=JSON.parse(path.getAttribute('data-flow-actions')??'[]');
  const bounds=path.getBoundingClientRect();if(client.x<bounds.left-radius||client.x>bounds.right+radius||client.y<bounds.top-radius||client.y>bounds.bottom+radius)continue;
  const matrix=path.getScreenCTM();if(!matrix)continue;const length=path.getTotalLength(),samples=Math.max(80,Math.min(3000,Math.ceil(length/3)));
  for(let i=0;i<=samples;i++){const local=path.getPointAtLength(length*i/samples),p={x:matrix.a*local.x+matrix.c*local.y+matrix.e,y:matrix.b*local.x+matrix.d*local.y+matrix.f},distance=Math.hypot(p.x-client.x,p.y-client.y);if(distance<=radius&&(!best||distance<best.distance))best={edgeId,fraction:i/samples,order:internal?actions.filter(a=>a.nodeId!==ignore?.nodeId&&a.fraction<i/samples).length+1:undefined,client:{x:p.x,y:p.y},distance,...(internal&&alias?{flow:{alias,source:actions.filter(a=>a.nodeId!==ignore?.nodeId&&a.fraction<i/samples).at(-1)?.nodeId??internal.split(':')[0],port:actions.some(a=>a.nodeId!==ignore?.nodeId&&a.fraction<i/samples)?'next':internal.split(':').slice(1).join(':'),point:{x:local.x,y:local.y}}}:{})};}
 }
 return best;
}
