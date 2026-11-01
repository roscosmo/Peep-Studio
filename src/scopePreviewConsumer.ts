/** Host-side input/audio ownership only. All game execution remains in PeepOS. */
export type ScopeAudioCommand = { cue_id: string; volume: number; audio_scope: string; audio_epoch: number; audio_sequence: number };
export type ScopeSnapshot = {
  project_revision: number; preview_revision: number;
  scope_input?: { generation: number; system_preempted?: boolean };
  scope_audio?: { epochs: Record<string, number>; admission: Record<string, boolean>; pending_stop?: { token: number; scopes: string[] } | null };
  scope_menu?: { pending?: { token: number } | null };
  audio_commands?: ScopeAudioCommand[];
};
export type ScopeAudioOwner = {
  play(command: ScopeAudioCommand, wav: string): Promise<void>;
  stop(scopes: string[]): Promise<boolean>;
};
type Request = (operation: string, params: Record<string, unknown>) => Promise<unknown>;

export class ScopePreviewConsumer {
  private tail: Promise<unknown> = Promise.resolve();
  private snapshot: ScopeSnapshot | null = null;
  private held = new Set<string>();
  private capable = false;
  private menuCapable = false;
  private menuProject = false;
  private scopedProject = false;
  private lastSequence = 0;
  private audioCache = new Map<string, string>();
  private audioCacheRevision: number | undefined;
  constructor(private raw: Request, private audio: ScopeAudioOwner,
    private publishCommitted?: (snapshot: ScopeSnapshot) => void) {}

  request(operation: string, params: Record<string, unknown>): Promise<unknown> {
    // Capture the event generation BEFORE waiting for another transaction.
    const captured = { ...params };
    if (operation === "project.preview_input") {
      captured.focus_generation ??= this.snapshot?.scope_input?.generation;
      if (params.logical_source !== "BUTTON_START") {
        if (params.event_kind === "release") this.held.delete(String(params.logical_source));
        else this.held.add(String(params.logical_source));
      }
    }
    const job = this.tail.then(() => this.execute(operation, captured));
    this.tail = job.catch(() => undefined);
    return job;
  }

  private async call(operation: string, params: Record<string, unknown> = {}): Promise<ScopeSnapshot> {
    const result = await this.raw(operation, { project_revision: this.snapshot!.project_revision,
      preview_revision: this.snapshot!.preview_revision, ...params }) as ScopeSnapshot;
    this.snapshot = result;
    return result;
  }

  private async stopPending(): Promise<void> {
    const stop = this.snapshot?.scope_audio?.pending_stop;
    if (!stop) return;
    const success = await this.audio.stop(stop.scopes);
    await this.call("project.preview_audio_stop_complete", { audio_token: stop.token, success });
    if (!success) throw new Error("Preview audio could not be stopped. The focus change was not completed.");
  }

  private async settle(): Promise<void> {
    if (!this.snapshot?.scope_input) return;
    await this.call("project.preview_suspend");
    await this.stopPending();
  }

  private async finish(): Promise<ScopeSnapshot> {
    await this.stopPending();
    const pending = this.snapshot?.scope_menu?.pending;
    if (pending) await this.call("project.preview_menu_finish", { menu_token: pending.token,
      focus_generation: this.snapshot!.scope_input!.generation, held_sources: [...this.held] });
    // The backend has committed the selection/focus. Publish it before decoding
    // sound; audio still runs in the serialized owner transaction below.
    if (!this.snapshot?.scope_menu?.pending) this.publishCommitted?.(this.snapshot!);
    // Taking commands is destructive. Never retry it or play diagnostic copies.
    const taken = await this.call("project.preview_audio_take");
    for (const command of taken.audio_commands ?? []) {
      if (command.audio_sequence <= this.lastSequence) continue;
      this.lastSequence = command.audio_sequence;
      if (!taken.scope_audio?.admission[command.audio_scope]
        || taken.scope_audio.epochs[command.audio_scope] !== command.audio_epoch) continue;
      if (this.audioCacheRevision !== taken.project_revision) {
        this.audioCache.clear(); this.audioCacheRevision = taken.project_revision;
      }
      let wav = this.audioCache.get(command.cue_id);
      if (wav === undefined) {
        const result = await this.raw("project.audio_audition", { project_revision: taken.project_revision,
          scope_host: { version: 1 }, cue_id: command.cue_id }) as { audio: { wav_base64: string } };
        wav = result.audio.wav_base64;
        this.audioCache.set(command.cue_id, wav);
      }
      await this.audio.play(command, wav);
    }
    return this.snapshot!;
  }

  private async execute(operation: string, params: Record<string, unknown>): Promise<unknown> {
    const sessionOperation = operation.startsWith("project.preview_") && !["project.preview_state", "project.preview_scene_base"].includes(operation);
    const replacing = ["project.load", "project.create", "project.apply_commands", "project.undo", "project.redo",
      "project.preview_reset", "project.object_migration_apply", "service.shutdown"].includes(operation);
    if (replacing) { await this.settle(); this.snapshot = null; }
    if (operation === "project.preview_reset" && (this.scopedProject || this.menuProject)) {
      if ((this.scopedProject && !this.capable) || (this.menuProject && !this.menuCapable)) throw new Error("This backend does not advertise the required menu preview adapter v1.");
      params = { ...params, scope_host: { version: 1 } };
    }
    if (this.snapshot?.scope_input && sessionOperation) {
      if (params.project_revision !== undefined && params.project_revision !== this.snapshot.project_revision)
        throw new Error("Preview input belongs to an earlier project revision. Run the current project first.");
      params = { ...params, project_revision: this.snapshot.project_revision, preview_revision: this.snapshot.preview_revision };
      if (operation === "project.preview_resume") params = { ...params,
        focus_generation: this.snapshot.scope_input.generation, held_sources: [...this.held] };
    } else if (operation === "project.preview_input") {
      delete params.focus_generation;
    }
    try {
      const result = await this.raw(operation, params);
      // Revision numbers may be reused after project replacement or reconnect.
      if (["project.load", "project.create", "service.hello", "service.shutdown"].includes(operation)) {
        this.audioCache.clear(); this.audioCacheRevision = undefined;
      }
      const record = (result ?? {}) as Record<string, any>;
      if (operation === "service.hello") this.capable = record.scene_machines?.execution_scopes?.preview_adapter?.version === 1
        && record.scene_machines.execution_scopes.preview_adapter.host_preview === true;
      if (operation === "service.hello") this.menuCapable = record.menu_component?.preview_adapter?.version === 1 && record.menu_component.preview_adapter.host_preview === true;
      if (record.document) {
        this.scopedProject = record.document.scenes?.some((scene: any) => !!scene.machine_logic?.execution_scopes) === true;
        this.menuProject = record.document.scenes?.some((scene: any) => !!scene.menu_component) === true;
      }
      if (record.scope_input && sessionOperation) {
        this.snapshot = result as ScopeSnapshot;
        if (operation === "project.preview_reset") {
          this.lastSequence = 0;
          await this.call("project.preview_input_snapshot", { focus_generation: this.snapshot.scope_input!.generation, held_sources: [...this.held] });
        }
        if (operation === "project.preview_suspend" || this.snapshot.scope_input?.system_preempted) { await this.stopPending(); return this.snapshot; }
        await this.finish();
        if (operation === "project.preview_input") await this.call("project.preview_input_snapshot", {
          focus_generation: this.snapshot!.scope_input!.generation, held_sources: [...this.held] });
        return this.snapshot;
      }
      return result;
    } catch (error) {
      // Stop local voices on any failure. No assumed acknowledgement or replay.
      if (sessionOperation || /BACKEND_DISCONNECTED|BACKEND_EXITED/.test(String(error))) await this.audio.stop(["gameplay", "menu"]);
      throw error;
    }
  }
}

export function browserScopeAudioOwner(): ScopeAudioOwner {
  const voices = new Map<HTMLAudioElement, string>();
  return {
    async play(command, wav) {
      if (command.volume <= 0) return;
      const voice = new Audio(`data:audio/wav;base64,${wav}`);
      voice.volume = Math.max(0, Math.min(1, command.volume / 255));
      voices.set(voice, command.audio_scope);
      voice.addEventListener("ended", () => voices.delete(voice), { once: true });
      try { await voice.play(); } catch (error) { voice.pause(); voices.delete(voice); throw error; }
    },
    async stop(scopes) {
      let stopped = true;
      for (const [voice, scope] of voices) if (scopes.includes(scope)) {
        try {
          voice.pause();
          voice.removeAttribute("src");
          voice.load();
          if (!voice.paused) stopped = false;
          else voices.delete(voice);
        } catch { stopped = false; }
      }
      return stopped;
    },
  };
}
