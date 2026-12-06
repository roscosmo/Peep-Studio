import pin from "../runtime-release.json";
import {setTargetAuthoring,setBehaviorPresentation} from './targetCapabilities';
import {diagnostics,authoredPath,type TraceMeta} from './diagnostics';
export class PublicError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details?: unknown,
    readonly operationId?: string,
  ) {
    super(`${code}: ${message}`);
  }
}
export class BrowserRuntime {
  projectRoot:string|undefined;
  private sequence = 0;
  private pending = new Map<
    number,
    { resolve: (v: any) => void; reject: (e: Error) => void }
  >();
  private tail: Promise<unknown> = Promise.resolve();
  private worker: Worker;
  private failure: Error | null = null;
  private closed=false;
  private failureListeners = new Set<(error: Error) => void>();
  constructor() {
    this.worker = new Worker(
      new URL(`${import.meta.env.BASE_URL}peepos/${pin.revision}/worker.js`, location.href),
      { type: "module" },
    );
    diagnostics.count('worker.created');
    diagnostics.adjustGauge('worker.instances',1);
    this.worker.onmessage = ({ data }) => {
      const pending = this.pending.get(data.id);
      if (!pending) return;
      this.pending.delete(data.id);diagnostics.adjustGauge('worker.pendingRequests',-1);
      data.error
        ? pending.reject(new PublicError(data.error.code, data.error.message))
        : pending.resolve(data.result);
    };
    this.worker.onerror = (event) =>
      this.fail(
        new PublicError(
          "BROWSER_BACKEND_UNAVAILABLE",
          `Browser backend stopped: ${event.message}`,
        ),
      );
    this.worker.onmessageerror = () =>
      this.fail(
        new PublicError(
          "BROWSER_BACKEND_UNAVAILABLE",
          "Browser backend returned an unreadable message.",
        ),
      );
  }
  private fail(error: Error) {
    if (this.failure) return;
    this.failure = error;
    if(!this.closed)diagnostics.count('worker.failures');
    for (const p of this.pending.values()) p.reject(error);
    diagnostics.adjustGauge('worker.pendingRequests',-this.pending.size);this.pending.clear();
    for (const listener of this.failureListeners) listener(error);
  }
  onFailure(listener: (error: Error) => void): () => void {
    this.failureListeners.add(listener);
    diagnostics.adjustGauge('worker.failureListeners',1);
    if (this.failure) listener(this.failure);
    return () => {
      if(this.failureListeners.delete(listener))diagnostics.adjustGauge('worker.failureListeners',-1);
    };
  }
  private send(kind: string, request?: unknown, meta:TraceMeta={}): Promise<any> {
    const body=request as {operation?:string;params?:Record<string,unknown>}|undefined;
    const operation=body?.operation??kind;
    const trace=diagnostics.begin(`${kind}.${operation}`,{...meta,revision:typeof body?.params?.project_revision==='number'?body.params.project_revision:meta.revision,path:body?.params?authoredPath(body.params):meta.path});
    const params=body?.params;
    if(operation==='project.preview_advance'||operation==='project.preview_debug'){
      if(typeof params?.elapsed_ms==='number')trace.metrics?.({elapsedMs:params.elapsed_ms});
    }
    if(Array.isArray(params?.commands))trace.metrics?.({commandCount:params.commands.length});
    const job = this.tail.then(
      () =>
        new Promise((resolve, reject) => {
          trace.start();
          if (this.failure) {
            reject(this.failure);
            return;
          }
          const id = ++this.sequence;
          if(operation==='project.apply_commands')diagnostics.count('semantic.requests');
          if(operation==='project.build_package')diagnostics.count('build.requests');
          if(operation==='project.preview_reset')diagnostics.count('preview.resets');
          if(operation==='project.scene_thumbnails')diagnostics.count('thumbnail.requests');
          if(/^project\.render/.test(operation))diagnostics.count('framebuffer.renderRequests');
          this.pending.set(id, { resolve, reject });diagnostics.adjustGauge('worker.pendingRequests',1);
          try{this.worker.postMessage({ id, kind, request });}catch(error){if(this.pending.delete(id))diagnostics.adjustGauge('worker.pendingRequests',-1);reject(error);}
        }),
    );
    const measured=job.then((result:any)=>{
      if(kind==='rpc'&&result.ok===false)throw new PublicError(result.error.code,result.error.message,result.error.details,trace.id);
      if(kind==='rpc'&&operation.startsWith('project.preview_')){
        // Fixed numeric shape only: never stringify, traverse, or retain the payload.
        const reply=result.result;
        if(reply&&typeof reply==='object'){
          const metrics:Record<string,number>={};
          for(const [field,key] of [['objects','replyObjects'],['instances','replyInstances'],['machines','replyMachines'],['timer_events','replyTimerEvents'],['audio_commands','replyAudioCommands']] as const)if(Array.isArray(reply[field]))metrics[key]=reply[field].length;
          if(typeof reply.framebuffer?.data_base64==='string')metrics.replyFramebufferChars=reply.framebuffer.data_base64.length;
          for(const [field,key] of [['executed','replyDebugSteps'],['queued_deliveries','replyDebugQueued'],['locations','replyDebugLocations']] as const)if(Array.isArray(reply.debugger?.[field]))metrics[key]=reply.debugger[field].length;
          trace.metrics?.(metrics);
          for(const [key,value] of Object.entries(metrics)){diagnostics.gauge('preview.'+key,value);diagnostics.maxGauge('preview.max'+key.slice(5),value);}
        }
      }
      trace.finish();return result;
    }).catch(error=>{trace.finish('error',error instanceof PublicError?error.code:'CLIENT_ERROR');if(error instanceof PublicError&&!error.operationId)throw new PublicError(error.code,error.message.replace(error.code+': ',''),error.details,trace.id);throw error;});
    this.tail = measured.catch(() => undefined);
    return measured;
  }
  async initialize() {
    const result = await this.send("init");
    if (
      result.hello.service_api_version !== pin.api ||
      result.hello.protocol_version !== pin.protocol ||
      result.manifest.backend_source_commit !== pin.revision ||
      result.manifest.contract_snapshot_revision !== pin.revision
    )
      throw Error("Browser runtime does not match the pinned contracts.");
    setTargetAuthoring(result.hello.target_authoring);
    setBehaviorPresentation(result.hello.scene_machines?.instance_behaviors?.presentation);
    return result.hello;
  }
  async rpc<T = any>(
    operation: string,
    params: Record<string, unknown> = {},
    trace:TraceMeta={},
  ): Promise<T> {
    const envelope = await this.send("rpc", {
      protocol_version: 1,
      id: crypto.randomUUID(),
      operation,
      params,
    },trace);
    if (!envelope.ok)
      throw new PublicError(
        envelope.error.code,
        envelope.error.message,
        envelope.error.details,
      );
    if((operation==='project.load'||operation==='project.create')&&typeof params.path==='string')this.projectRoot=params.path;
    return envelope.result;
  }
  transport<T = any>(
    operation: string,
    params: Record<string, unknown> = {},
  ): Promise<T> {
    return this.send("transport", { operation, ...params });
  }
  close() {
    if(this.closed)return;this.closed=true;
    diagnostics.count('worker.closed');
    diagnostics.adjustGauge('worker.instances',-1);
    this.worker.terminate();
    this.fail(
      new PublicError("BROWSER_BACKEND_UNAVAILABLE", "Browser backend closed."),
    );
  }
}
export function fromBase64(data: string) {
  return Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
}
export function toBase64(data: Uint8Array) {
  let result = "";
  for (let i = 0; i < data.length; i += 32768)
    result += String.fromCharCode(...data.subarray(i, i + 32768));
  return btoa(result);
}
