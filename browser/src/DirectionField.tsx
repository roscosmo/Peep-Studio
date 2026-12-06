import {InspectorIdentity} from './InspectorIdentity';

const directions:Record<string,string>={up:'north',right:'east',down:'south',left:'west',up_left:'northwest',up_right:'northeast',down_left:'southwest',down_right:'southeast'};
export function DirectionField({value,change,diagonals=false,facing=false,label='Direction',disabled=false}:{value:string;change:(value:string)=>void;diagonals?:boolean;facing?:boolean;label?:string;disabled?:boolean}){
 const choices=[...(facing?['facing']:[]),'up','right','down','left',...(diagonals?['up_left','up_right','down_left','down_right']:[])];
 return <InspectorIdentity icon={directions[value]?'facing_'+directions[value]:'facing'} kind={label}><select aria-label={label} disabled={disabled} value={value} onChange={e=>change(e.target.value)}>{choices.map(direction=><option key={direction} value={direction}>{direction==='facing'?'Object’s current facing':direction.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase())}</option>)}</select></InspectorIdentity>;
}
