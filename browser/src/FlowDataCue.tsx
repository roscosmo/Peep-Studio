import type {PointerEvent} from 'react';
import type {Point} from './model';
import {flowDataLabelWidth,FLOW_DATA_LABEL_HEIGHT} from './flowDataLabels';
import {dataCueText,dataCueDescription,type FlowDatum} from './flowData';
export function FlowDataCue({data,x,y,edge,anchor,onPointerDown,onPointerEnter,onPointerLeave}:{data:FlowDatum[];x:number;y:number;edge?:string;anchor?:Point;onPointerDown?:(event:PointerEvent<SVGGElement>)=>void;onPointerEnter?:()=>void;onPointerLeave?:()=>void}){
 if(!data.length)return null;const text=dataCueText(data),width=flowDataLabelWidth(data),height=FLOW_DATA_LABEL_HEIGHT;
 return <g data-flow-data-cue={data.map(d=>d.id).join(' ')} data-flow-data-label="" data-flow-data-edge={edge} transform={`translate(${x-width/2},${y-height/2})`} pointerEvents={onPointerDown?"auto":"none"} onPointerDown={onPointerDown} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} style={{cursor:onPointerDown?"grab":undefined}} className="flow-data-cue"><title>{dataCueDescription(data)}</title><rect width={width} height={height} rx="4"/><path d="M4 8h7"/><text x="14" y="11">{text.length>45?text.slice(0,43)+'...':text}</text></g>;
}
