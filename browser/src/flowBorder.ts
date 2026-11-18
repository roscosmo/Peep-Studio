import type {Point,FlowDefinition} from './model';
export type BorderSide='left'|'right'|'top'|'bottom';
export function borderPoint(p:Point):Point {
 const x=Math.max(0,Math.min(1,p.x)),y=Math.max(0,Math.min(1,p.y));
 const distances=[x,1-x,y,1-y],side=distances.indexOf(Math.min(...distances));
 return side===0?{x:0,y}:side===1?{x:1,y}:side===2?{x,y:0}:{x,y:1};
}
export function borderSide(p:Point):BorderSide{return p.x===0?'left':p.x===1?'right':p.y===0?'top':'bottom';}
export function flowSocket(def:FlowDefinition,id:string,saved:Record<string,Point>={}):Point {
 if(saved[id])return borderPoint(saved[id]);
 if(id==='in')return {x:0,y:.5};
 if(id==='blocked')return {x:.5,y:1};
 const outputs=def.outputs.filter(o=>o.output_id!=='blocked'),i=outputs.findIndex(o=>o.output_id===id);
 return {x:1,y:(Math.max(0,i)+1)/(outputs.length+1)};
}
