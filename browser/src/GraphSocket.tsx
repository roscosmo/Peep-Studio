import {Handle,Position} from '@xyflow/react';
import type {ComponentProps} from 'react';
/** SVG face and independent HTML hit target; no rounded CSS canvas surface. */
export function GraphSocket({kind='entry',className='',...props}:ComponentProps<typeof Handle>&{kind?:'entry'|'output'}){
 const horizontal=props.position===Position.Top||props.position===Position.Bottom;
 return <Handle tabIndex={0} role="button" aria-label={props.type==='target'?'Connect to entry':'Connect from exit'} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();e.currentTarget.click();}}} {...props} className={`graph-socket graph-socket-${kind} ${className}`}><svg className="graph-socket-face" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><ellipse cx={14} cy={14} rx={kind==='output'?7:horizontal?11:7} ry={kind==='output'?7:horizontal?7:11}/></svg></Handle>;
}
