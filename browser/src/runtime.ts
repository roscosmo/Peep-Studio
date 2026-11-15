import pin from "../runtime-release.json";
export class PublicError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(`${code}: ${message}`);
  }
}
export class BrowserRuntime {
  private sequence = 0;
  private pending = new Map<
    number,
    { resolve: (v: any) => void; reject: (e: Error) => void }
  >();
  private tail: Promise<unknown> = Promise.resolve();
  private worker: Worker;
  private failure: Error | null = null;
  private failureListeners = new Set<(error: Error) => void>();
  constructor() {
    this.worker = new Worker(
      new URL(`${import.meta.env.BASE_URL}peepos/${pin.revision}/worker.js`, location.href),
      { type: "module" },
    );
    this.worker.onmessage = ({ data }) => {
      const pending = this.pending.get(data.id);
      if (!pending) return;
      this.pending.delete(data.id);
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
    for (const p of this.pending.values()) p.reject(error);
    this.pending.clear();
    for (const listener of this.failureListeners) listener(error);
  }
  onFailure(listener: (error: Error) => void): () => void {
    this.failureListeners.add(listener);
    if (this.failure) listener(this.failure);
    return () => {
      this.failureListeners.delete(listener);
    };
  }
  private send(kind: string, request?: unknown): Promise<any> {
    const job = this.tail.then(
      () =>
        new Promise((resolve, reject) => {
          if (this.failure) {
            reject(this.failure);
            return;
          }
          const id = ++this.sequence;
          this.pending.set(id, { resolve, reject });
          this.worker.postMessage({ id, kind, request });
        }),
    );
    this.tail = job.catch(() => undefined);
    return job;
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
    return result.hello;
  }
  async rpc<T = any>(
    operation: string,
    params: Record<string, unknown> = {},
  ): Promise<T> {
    const envelope = await this.send("rpc", {
      protocol_version: 1,
      id: crypto.randomUUID(),
      operation,
      params,
    });
    if (!envelope.ok)
      throw new PublicError(
        envelope.error.code,
        envelope.error.message,
        envelope.error.details,
      );
    return envelope.result;
  }
  transport<T = any>(
    operation: string,
    params: Record<string, unknown> = {},
  ): Promise<T> {
    return this.send("transport", { operation, ...params });
  }
  close() {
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
