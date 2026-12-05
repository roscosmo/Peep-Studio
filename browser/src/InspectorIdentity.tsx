import machineArtwork from '../../assets/machine.png';
import type {ReactNode} from 'react';
import {toolIcon} from './WorkspaceControls';

/** Selected item identity. Existing inputs keep their rename/validation behaviour. */
export function InspectorIdentity({icon,kind,name,children}:{icon:string;kind:string;name?:string;children?:ReactNode}){
 return <header className="inspector-identity"><img src={icon==='machine'?machineArtwork:toolIcon(icon)} alt=""/><div className="inspector-identity-text"><h2>{kind}</h2>{(children||name)&&<div className="inspector-identity-name">{children||<strong>{name}</strong>}</div>}</div></header>;
}
