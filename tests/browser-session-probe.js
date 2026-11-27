// Test-only instrumentation installed before Studio mounts. No payload capture.
(()=>{
 const counters={timerCallbacks:0,rafCallbacks:0,resizeCallbacks:0,mutationCallbacks:0},timers=new Map(),frames=new Set(),listeners=new Set(),callbackIds=new WeakMap(),targetIds=new WeakMap();let serial=0;
 const targetId=target=>{if(!targetIds.has(target))targetIds.set(target,++serial);return targetIds.get(target);};
 const callbackId=callback=>{if(!callbackIds.has(callback))callbackIds.set(callback,++serial);return callbackIds.get(callback);};
 const add=EventTarget.prototype.addEventListener,remove=EventTarget.prototype.removeEventListener;
 EventTarget.prototype.addEventListener=function(type,callback,options){
  if((this===window||this===document)&&callback&&!options?.once){const key=targetId(this)+':'+type+':'+Boolean(typeof options==='boolean'?options:options?.capture)+':'+callbackId(callback);listeners.add(key);if(options?.signal)add.call(options.signal,'abort',()=>listeners.delete(key),{once:true});}
  return add.call(this,type,callback,options);
 };
 EventTarget.prototype.removeEventListener=function(type,callback,options){if((this===window||this===document)&&callback){const id=callbackIds.get(callback);if(id)listeners.delete(targetId(this)+':'+type+':'+Boolean(typeof options==='boolean'?options:options?.capture)+':'+id);}return remove.call(this,type,callback,options);};
 for(const [name,clear,kind]of [['setTimeout','clearTimeout','timeout'],['setInterval','clearInterval','interval']]){
  const native=window[name].bind(window),cancel=window[clear].bind(window);
  window[name]=function(callback,delay,...args){if(typeof callback!=='function')return native(callback,delay,...args);let id;id=native((...values)=>{if(kind==='timeout')timers.delete(id);counters.timerCallbacks++;return callback(...values);},delay,...args);timers.set(id,kind);return id;};
  window[clear]=id=>{timers.delete(id);return cancel(id);};
 }
 const raf=requestAnimationFrame.bind(window),cancelRaf=cancelAnimationFrame.bind(window);
 window.requestAnimationFrame=callback=>{let id;id=raf(time=>{frames.delete(id);counters.rafCallbacks++;callback(time);});frames.add(id);return id;};
 window.cancelAnimationFrame=id=>{frames.delete(id);cancelRaf(id);};
 const observerIds={resize:new Set(),mutation:new Set()},observerRefs=new Map(),observerSites=new Map();
 const registry=new FinalizationRegistry(({id,kind})=>{observerIds[kind].delete(id);observerRefs.delete(id);observerSites.delete(id);counters[kind+'Finalized']=(counters[kind+'Finalized']??0)+1;});
 for(const [name,kind]of [['ResizeObserver','resize'],['MutationObserver','mutation']]){const Native=window[name];if(!Native)continue;window[name]=class extends Native{
  constructor(callback){super((...args)=>{counters[kind+'Callbacks']++;callback(...args);});this.probeId=++serial;this.probeTargets=new Set();observerRefs.set(this.probeId,new WeakRef(this));observerSites.set(this.probeId,(new Error().stack??'').split('\n').slice(1,5).join('\n'));registry.register(this,{id:this.probeId,kind});}
  observe(target,...args){this.probeTargets.add(targetId(target));observerIds[kind].add(this.probeId);return super.observe(target,...args);}
  disconnect(){this.probeTargets.clear();observerIds[kind].delete(this.probeId);return super.disconnect();}
  unobserve(target){this.probeTargets.delete(targetId(target));if(!this.probeTargets.size)observerIds[kind].delete(this.probeId);return super.unobserve(target);}
 };}
 globalThis[Symbol.for('peep-studio.session-probe.v1')]={snapshot:()=>({windowDocumentListeners:listeners.size,timeouts:[...timers.values()].filter(k=>k==='timeout').length,intervals:[...timers.values()].filter(k=>k==='interval').length,pendingAnimationFrames:frames.size,resizeObservers:observerIds.resize.size,mutationObservers:observerIds.mutation.size,observerSites:[...observerSites].filter(([id])=>observerIds.resize.has(id)||observerIds.mutation.has(id)).slice(-64).map(([id,stack])=>({id,alive:!!observerRefs.get(id)?.deref(),stack})),...counters})};
})();
