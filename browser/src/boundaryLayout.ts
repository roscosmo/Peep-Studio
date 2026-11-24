import type {Point} from './model';
import {borderPoint,borderSide} from './flowBorder';
export function boundaryPointer(client:Point,rect:{left:number;top:number;width:number;height:number}):Point{
 const p=borderPoint({x:(client.x-rect.left)/rect.width,y:(client.y-rect.top)/rect.height});
 return p.x===0||p.x===1?{x:p.x,y:Math.max(.08,Math.min(.92,p.y))}:{x:Math.max(.08,Math.min(.92,p.x)),y:p.y};
}
export function boundaryStep(p:Point,direction:number):Point{
 const s=borderSide(p),t=s==='top'?p.x:s==='right'?1+p.y:s==='bottom'?3-p.x:4-p.y;
 const n=((t+direction*.04)%4+4)%4;
 return n<1?{x:n,y:0}:n<2?{x:1,y:n-1}:n<3?{x:3-n,y:1}:{x:0,y:4-n};
}


/** One gesture previews freely and produces at most one committed layout change. */
export class BoundaryDrag {
 private gesture:{id:number;start:Point;next:Point;rect:{left:number;top:number;width:number;height:number};moved:boolean;preview:(point:Point|null)=>void;commit:(point:Point)=>void}|null=null;
 get pointerId(){return this.gesture?.id;}
 begin(id:number,start:Point,point:Point,rect:{left:number;top:number;width:number;height:number},preview:(point:Point|null)=>void,commit:(point:Point)=>void){this.cancel();this.gesture={id,start,next:point,rect,moved:false,preview,commit};}
 move(id:number,point:Point){const g=this.gesture;if(!g||g.id!==id||Math.hypot(point.x-g.start.x,point.y-g.start.y)<4)return;g.moved=true;g.next=boundaryPointer(point,g.rect);g.preview(g.next);}
 finish(id:number){const g=this.gesture;if(!g||g.id!==id)return;this.gesture=null;g.preview(null);if(g.moved)g.commit(g.next);}
 cancel(){const g=this.gesture;this.gesture=null;if(g)g.preview(null);}
}
