import type {NodeProps,Node} from '@xyflow/react';
import {Position} from '@xyflow/react';
import {CanvasSurface} from './CanvasSurface';
import {GraphSocket} from './GraphSocket';
export function SceneExitNode({data,selected}:NodeProps<Node>){return <div className={`scene-local-exit ${selected?'selected':''}`}><CanvasSurface radius={14}/><GraphSocket id="in" type="target" isConnectable={!data.pending} position={Position.Left}/><small>Go to Scene</small><strong>{String(data.label)}</strong><span>{String(data.destination)}</span></div>;}
