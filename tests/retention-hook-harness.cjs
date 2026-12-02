// Component-function retention probe. Models hook lifetimes without mounting or
// automating Studio. Engine/DOM/React scheduler behavior still needs separate evidence.
const React=require('react');
const internals=React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
const same=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
function makeHarness(component){
 const slots=[],effects=[];let index=0,dirty=false;
 function effect(fn,deps){const cell=slots[index++]??={};if(!same(cell.deps,deps)){cell.deps=deps;effects.push(()=>{cell.cleanup?.();cell.cleanup=fn();});}}
 const dispatcher={
  useState(initial){const cell=slots[index++]??={value:typeof initial==='function'?initial():initial};cell.set??=value=>{const next=typeof value==='function'?value(cell.value):value;if(!Object.is(next,cell.value)){cell.value=next;dirty=true;}};return [cell.value,cell.set];},
  useRef(initial){return slots[index++]??={current:initial};},
  useMemo(fn,deps){const cell=slots[index++]??={};if(!same(cell.deps,deps)){cell.value=fn();cell.deps=deps;}return cell.value;},
  useCallback(fn,deps){return this.useMemo(()=>fn,deps);},useEffect:effect,useLayoutEffect:effect,
 };
 return {slots,render(props){const previous=internals.H;let output,passes=0;try{do{if(++passes>20)throw Error('Component did not settle');dirty=false;index=0;internals.H=dispatcher;output=component(props);while(effects.length)effects.shift()();}while(dirty);return output;}finally{internals.H=previous;}},unmount(){for(const cell of slots)cell?.cleanup?.();slots.length=0;effects.length=0;}};
}
module.exports={makeHarness};
