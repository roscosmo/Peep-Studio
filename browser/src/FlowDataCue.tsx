import type {PointerEvent} from 'react';
import type {Point} from './model';
import {flowDataLabelWidth} from './flowDataLabels';
import {dataCueText,dataCueDescription,type FlowDatum} from './flowData';
export function FlowDataCue({data,x,y,edge,anchor,onPointerDown}:{data:FlowDatum[];x:number;y:number;edge?:string;anchor?:Point;onPointerDown?:(event:PointerEvent<SVGGElement>)=>void}){
 if(!data.length)return null;const text=dataCueText(data),width=flowDataLabelWidth(data);
 return <g data-flow-data-cue={data.map(d=>d.id).join(' ')} data-flow-data-label="" data-flow-data-edge={edge} transform={`translate(${x-width/2},${y-24})`} pointerEvents={onPointerDown?"auto":"none"} onPointerDown={onPointerDown} style={{cursor:onPointerDown?"grab":undefined}} className="flow-data-cue"><title>{dataCueDescription(data)}</title><path className="flow-data-leader" pointerEvents="none" d={anchor?`M${anchor.x-x+width/2} ${anchor.y-y+24}L${Math.max(0,Math.min(width,anchor.x-x+width/2))} ${Math.max(0,Math.min(19,anchor.y-y+24))}`:undefined}/><rect width={width} height="19" rx="5"/><path d="M5 9.5h8"/><text x="17" y="13">{text.length>45?text.slice(0,43)+'...':text}</text></g>;
}
