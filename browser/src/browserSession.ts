import pin from "../runtime-release.json";
import { BrowserRuntime } from "./runtime";
import { PreviewHost } from "./preview";

export type BrowserSession = {
  readonly revision: string;
  readonly runtime: BrowserRuntime;
  readonly preview: PreviewHost;
  readonly ready: Promise<unknown>;
};

// The page owns its worker, not a React effect. Fast Refresh can rerun effects
// and replace this module while retaining the editor's document and history.
// Keep the matching worker, initialization promise and preview consumer together.
// This is memory only: no autosave, project replay, or hidden source restoration.
const sessionKey = Symbol.for("peep-studio.browser-session.v1");
export function getBrowserSession(): BrowserSession {
  const page = globalThis as unknown as {
    [key: symbol]: BrowserSession | undefined;
  };
  const existing = page[sessionKey];
  if (existing) {
    if (existing.revision !== pin.revision)
      throw Error(
        "The configured backend version changed. Save or download using the current session, then refresh the browser and reopen your project.",
      );
    return existing;
  }
  const runtime = new BrowserRuntime();
  const session: BrowserSession = {
    revision: pin.revision,
    runtime,
    preview: new PreviewHost(runtime),
    ready: runtime.initialize(),
  };
  page[sessionKey] = session;
  // Page teardown/BFCache must silence locally, without waiting on the worker.
  globalThis.addEventListener('pagehide',()=>session.preview.silence());
  return session;
}
