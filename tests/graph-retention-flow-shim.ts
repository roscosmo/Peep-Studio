// Hook-only harness: the real Studio component runs in Node, without a DOM or UI automation.
export * from '../node_modules/@xyflow/react/dist/esm/index.mjs';
import {useState,useCallback} from 'react';
import {applyNodeChanges} from '../node_modules/@xyflow/react/dist/esm/index.mjs';
const api={getNode:()=>undefined,getNodes:()=>[],getEdges:()=>[],screenToFlowPosition:(p:unknown)=>p,fitView:async()=>{},setViewport:async()=>{}};
const store={getState:()=>({connection:{inProgress:false},cancelConnection:()=>{}})};
const viewport={x:0,y:0,zoom:1};
export const useReactFlow=()=>api;
export const useViewport=()=>viewport;
export const useStoreApi=()=>store;
export const useNodesInitialized=()=>false;
export const useUpdateNodeInternals=()=>()=>{};
export function useNodesState(initial:unknown[]){const [nodes,setNodes]=useState(initial);const onChange=useCallback((changes:any[])=>setNodes(old=>applyNodeChanges(changes,old as any)),[]);return [nodes,setNodes,onChange];}
