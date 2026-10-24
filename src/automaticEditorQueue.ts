export type AutomaticSaveResult = { ok: true; revision: string } | { ok: false; error: string };
export type AutomaticEditorContext = { revision: string; ready: boolean };
export type AutomaticEditorState<T> = { value: T; error: string; pending: boolean };
type Save<T> = (value: T) => Promise<AutomaticSaveResult>;

export const authoringRevision = (project: { project_revision: number; studio_layout_revision?: number }) =>
  `${project.project_revision}:${project.studio_layout_revision ?? 0}`;

// One request at a time. A successful response is not a committed React render:
// wait for its revision AND an idle callback before consuming another user edit.
// Failures stop here; only another edit or explicit Retry can submit again.
export class AutomaticEditorQueue<T> {
  state: AutomaticEditorState<T>;
  private listener?: (state: AutomaticEditorState<T>) => void;
  private committed?: AutomaticEditorContext & { source: T; save: Save<T> };
  private queued?: { value: T };
  private running = false;
  private awaitingRevision: string | undefined;

  constructor(source: T) { this.state = { value: source, error: "", pending: false }; }

  subscribe(listener: (state: AutomaticEditorState<T>) => void) {
    this.listener = listener;
    listener(this.state);
    return () => { this.listener = undefined; };
  }

  commit(source: T, save: Save<T>, context: AutomaticEditorContext) {
    this.committed = { ...context, source, save };
    if (!this.state.pending && JSON.stringify(source) !== JSON.stringify(this.state.value)) {
      this.publish({ value: source, error: "", pending: false });
    }
    this.pump();
  }

  edit(value: T) {
    this.queued = { value };
    this.publish({ value, error: "", pending: true });
    this.pump();
  }

  retry() { this.edit(this.state.value); }

  private publish(next: AutomaticEditorState<T>) {
    this.state = next;
    this.listener?.(next);
  }

  private pump() {
    const context = this.committed;
    if (!this.listener || !context || this.running || this.state.error || !context.ready) return;
    if (this.awaitingRevision !== undefined) {
      if (context.revision !== this.awaitingRevision) return;
      this.awaitingRevision = undefined;
      if (!this.queued) {
        this.publish({ value: context.source, error: "", pending: false });
        return;
      }
    }
    const next = this.queued;
    if (!next) return;
    this.queued = undefined;
    this.running = true;
    void this.save(next.value, context.save);
  }

  private async save(value: T, save: Save<T>) {
    try {
      const result = await save(value);
      if (!result.ok) throw new Error(result.error);
      this.awaitingRevision = result.revision;
    } catch (error) {
      this.publish({ ...this.state, pending: true,
        error: (error instanceof Error ? error.message : String(error)) || "The edit could not be stored." });
    } finally {
      this.running = false;
    }
    this.pump();
  }
}
