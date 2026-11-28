import type {Point} from './model';
import {dataCueText,type FlowDatum} from './flowData';
export type LabelRect={x:number;y:number;width:number;height:number};
export const FLOW_DATA_LABEL_HEIGHT=16;
export const flowDataLabelWidth=(data:FlowDatum[])=>Math.min(248,dataCueText(data).length*5+18);
const overlap=(a:LabelRect,b:LabelRect)=>a.x<b.x+b.width+6&&a.x+a.width+6>b.x&&a.y<b.y+b.height+6&&a.y+a.height+6>b.y;
/** Route fraction (thousandths) and signed normal distance are editor layout.
 * Legacy +/-1 values retain the original automatic distance on that side. */
export function flowLabelAttachment(points:Point[],p:Point){
 let best=Infinity,walked=0,result={x:500,y:-1};
 const total=points.slice(1).reduce((s,b,i)=>s+Math.hypot(b.x-points[i].x,b.y-points[i].y),0);
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(!length)continue;const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(length*length))),x=a.x+t*dx,y=a.y+t*dy,distance=Math.hypot(p.x-x,p.y-y);if(distance<best){best=distance;const normal=((p.x-x)*-dy+(p.y-y)*dx)/length;result={x:Math.round((walked+t*length)/(total||1)*1000),y:(normal<0?-1:1)*Math.max(2,Math.round(Math.abs(normal)))};}walked+=length;}
 return result;
}
export function attachedFlowDataLabel(points:Point[],data:FlowDatum[],saved:Point){
 const width=flowDataLabelWidth(data),height=FLOW_DATA_LABEL_HEIGHT,total=points.slice(1).reduce((s,b,i)=>s+Math.hypot(b.x-points[i].x,b.y-points[i].y),0);let left=total*Math.max(0,Math.min(1,saved.x/1000));
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(!length)continue;if(left<=length||i===points.length-1){const t=Math.min(1,left/length),anchor={x:a.x+dx*t,y:a.y+dy*t},side=saved.y<0?-1:1,nx=-dy/length*side,ny=dx/length*side,gap=Math.abs(saved.y)>1?Math.abs(saved.y):8+Math.abs(nx)*width/2+Math.abs(ny)*height/2,center={x:anchor.x+nx*gap,y:anchor.y+ny*gap},rect={x:center.x-width/2,y:center.y-height/2,width,height};return {rect,anchor,x:center.x,y:center.y,attachment:saved};}left-=length;}
 return null;
}
/** Try only placements attached to this route. Never search unrelated blank space. */
export function placeFlowDataLabel(points:Point[],data:FlowDatum[],size:{width:number;height:number},obstacles:LabelRect[],reserved:LabelRect[]=[],saved?:Point){
 if(saved)return attachedFlowDataLabel(points,data,saved);
 let best:ReturnType<typeof attachedFlowDataLabel>=null,cost=Infinity,walked=0;
 const total=points.slice(1).reduce((s,b,i)=>s+Math.hypot(b.x-points[i].x,b.y-points[i].y),0);
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(!length)continue;for(const t of [.5,.3,.7])for(const side of [-1,1]){const candidate=attachedFlowDataLabel(points,data,{x:(walked+length*t)/(total||1)*1000,y:side});if(!candidate)continue;const r=candidate.rect,outside=r.x<12||r.y<44||r.x+r.width>size.width-12||r.y+r.height>size.height-12,collisions=[...obstacles,...reserved].filter(o=>overlap(r,o)).length,score=Number(outside)*100000+collisions*10000+Math.abs(t-.5)*10+(side===1?1:0)-Math.min(length,1000)*.01;if(score<cost){best=candidate;cost=score;}}walked+=length;}
 return best;
}
