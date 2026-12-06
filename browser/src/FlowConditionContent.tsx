import type {FlowDefinition} from './model';
import {checkType} from './flowConditions';
import {toolIcon} from './WorkspaceControls';

const identities={variable:{icon:'variables',label:'Variable'},cell:{icon:'check_cell',label:'Cell clear'},property:{icon:'property',label:'Property'},find:{icon:'find_object',label:'Group in range'},facing:{icon:'facing',label:'Facing'},distance:{icon:'range',label:'Distance'},probability:{icon:'probability',label:'Probability'},machineState:{icon:'state',label:'Machine State'}};
/** Shared SVG content; socket positions and the condition's hit surface stay fixed. */
export function FlowConditionContent({node,definition,check,unfinished}:{node:FlowDefinition['nodes'][number];definition:FlowDefinition;check:string;unfinished:boolean}){
 const type=checkType(node,definition),predicate=node.condition as Record<string,unknown>|undefined;
 const identity=unfinished?{icon:'unconfigured',label:'Unconfigured'}:
  node.kind==='destination.check'?identities.cell:predicate?.kind==='destination.blocked'?{icon:'check_cell',label:'Cell blocked'}:type?identities[type]:
  predicate?.machine_ref?{icon:'machine',label:'Machine State'}:
  predicate&&(Object.hasOwn(predicate,'time_available')||Object.hasOwn(predicate,'time_of_day_range'))?{icon:'condition',label:'Local time'}:
  {icon:'condition',label:'Condition'};
 const words=check.split(/\s+/),lines:string[]=[];let row='';
 for(const word of words){if(row&&(row+' '+word).length>18){lines.push(row);row=word;}else row=row?row+' '+word:word;}
 if(row)lines.push(row);
 const displayed=lines.slice(0,2).map((line,i)=>line.length>18?line.slice(0,17)+'…':i===1&&lines.length>2?line.slice(0,17)+'…':line);
 return <g data-flow-condition-content="" pointerEvents="none">
  <image data-flow-unconfigured={unfinished?'':undefined} href={toolIcon(identity.icon)} x={12} y={12} width={32} height={32}/>
  <text data-flow-condition-type="" x={54} y={unfinished?31:17} fontSize={unfinished?13:10} fontWeight="600" fill="var(--flow-condition-text)">{identity.label}</text>
  {!unfinished&&<text data-flow-condition-check="" x={54} y={34} fontSize={11} fill="var(--flow-condition-text)">{displayed.map((line,i)=><tspan key={i} x={54} y={34+i*13}>{line}</tspan>)}</text>}
 </g>;
}
