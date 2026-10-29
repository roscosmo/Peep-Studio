export type ServiceResult = { ok: true; result: unknown } | { ok: false; error: { code: string; message: string; details?: unknown } };
import { browserScopeAudioOwner, ScopePreviewConsumer, type ScopeSnapshot } from "./scopePreviewConsumer";
export class ServiceRequestError extends Error {
  constructor(readonly code: string, message: string, readonly details?: unknown) { super(message); }
}
export function unwrapServiceResult<T>(result: ServiceResult): T {
  if (!result.ok) throw new ServiceRequestError(result.error.code, result.error.message, result.error.details);
  return result.result as T;
}
type Transport = {
  serviceRequest<T>(operation: string, params: Record<string, unknown>): Promise<T>;
  serviceRequestResult?(operation: string, params: Record<string, unknown>): Promise<ServiceResult>;
};
const clients = new WeakMap<object, Transport>();
const previewListeners = new WeakMap<object, Set<(snapshot: ScopeSnapshot) => void>>();
export function subscribeCommittedPreview(client: object | undefined, listener: (snapshot: ScopeSnapshot) => void): () => void {
  const listeners = client && previewListeners.get(client);
  listeners?.add(listener);
  return () => { listeners?.delete(listener); };
}
export function serviceClient<T extends Transport>(bridge: T | undefined): T | undefined {
  if (!bridge?.serviceRequestResult) return bridge;
  const cached = clients.get(bridge); if (cached) return cached as T;
  const listeners = new Set<(snapshot: ScopeSnapshot) => void>();
  const consumer = new ScopePreviewConsumer(async (operation, params) =>
    unwrapServiceResult(await bridge.serviceRequestResult!(operation, params)), browserScopeAudioOwner(),
    snapshot => { for (const listener of listeners) listener(snapshot); });
  const client = { ...bridge, serviceRequest: async <R,>(operation: string, params: Record<string, unknown>) =>
    await consumer.request(operation, params) as R };
  previewListeners.set(client, listeners);
  clients.set(bridge, client); return client;
}
