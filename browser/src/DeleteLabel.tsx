import type {ReactNode} from 'react';
import {toolIcon} from './WorkspaceControls';
/** Shared content only: callers retain their deletion guards and handlers. */
export function DeleteLabel({icon,children,secondaryIcon}:{icon:string;children:ReactNode;secondaryIcon?:string}){
 return <span className="context-delete-label"><img src={toolIcon('delete')} alt=""/><img src={toolIcon(icon)} alt=""/><span>{children}</span>{secondaryIcon&&<img src={toolIcon(secondaryIcon)} alt=""/>}</span>;
}
