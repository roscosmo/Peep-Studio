import {useMemo,useRef} from 'react';

// Construct outside the rendering component's lexical scope. A callback stored
// in node data must not retain the render that happened to construct it.
function forward<T extends (...args:any[])=>any>(latest:{current:T}):T{
 return function(this:unknown,...args:Parameters<T>){return latest.current.apply(this,args);} as T;
}
export function useLiveCallback<T extends (...args:any[])=>any>(callback:T):T{
 const latest=useRef(callback);latest.current=callback;
 return useMemo(()=>forward(latest),[latest]);
}
