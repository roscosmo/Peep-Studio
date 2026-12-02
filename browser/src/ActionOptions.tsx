import {Children,Fragment,isValidElement,type ReactNode,type ReactElement} from 'react';
const groups=['Events and interaction','Movement and facing','Appearance and animation','Audio','Timers','Variables and properties','Camera and map','Other actions'];
function group(kind:string){
 if(['send_input','send_event','emit_output','studio.group','interact_ahead'].includes(kind))return groups[0];
 if(['facing.set','destination.move','object.move_by','object.set_position','movement.start','projectile.launch'].includes(kind)||kind.startsWith('world.'))return groups[1];
 if(kind.startsWith('object.')||kind==='scene.set_inversion'||kind==='presentation.start'||kind==='request_render')return groups[2];
 if(kind==='play_sfx')return groups[3];
 if(kind.endsWith('_timer'))return groups[4];
 if(kind==='set_variable'||kind.startsWith('property.')||kind==='input.apply')return groups[5];
 if(kind.startsWith('camera.')||kind.startsWith('visibility.'))return groups[6];
 return groups[7];
}
/** Group existing eligible options without changing values or capability filtering. */
export function ActionOptions({children}:{children:ReactNode}){
 const options:ReactElement<{value?:string;children?:ReactNode}>[]=[];
 const collect=(nodes:ReactNode)=>Children.forEach(nodes,node=>{if(!isValidElement<{value?:string;children?:ReactNode}>(node))return;if(node.type===Fragment)collect(node.props.children);else options.push(node);});
 collect(children);
 return <>{groups.map(label=>{const items=options.filter(o=>group(String(o.props.value))===label);return items.length?<optgroup key={label} label={label}>{items}</optgroup>:null;})}</>;
}
