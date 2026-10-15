export type ServiceResult = { ok: true; result: unknown } | { ok: false; error: { code: string; message: string; details?: unknown } };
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
export function serviceClient<T extends Transport>(bridge: T | undefined): T | undefined {
  if (!bridge?.serviceRequestResult) return bridge;
  const cached = clients.get(bridge); if (cached) return cached as T;
  const client = { ...bridge, serviceRequest: async <R,>(operation: string, params: Record<string, unknown>) =>
    unwrapServiceResult<R>(await bridge.serviceRequestResult!(operation, params)) };
  clients.set(bridge, client); return client;
}
