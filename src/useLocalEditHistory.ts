import { useCallback, useMemo, useRef, useState, type SetStateAction } from "react";

export type HistoryOperation = "project.undo" | "project.redo";
export type EditorHistory = { canUndo: boolean; canRedo: boolean; step: (operation: HistoryOperation) => boolean; clear: () => void };

/** Unapplied form edits precede the committed transaction in the user's history. */
export class LocalEditHistory<T> {
  private past: T[] = [];
  private future: T[] = [];
  constructor(public value: T) {}
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }
  edit(next: T) {
    if (JSON.stringify(next) === JSON.stringify(this.value)) return false;
    this.past = [...this.past.slice(-99), this.value]; this.value = next; this.future = []; return true;
  }
  reset(next: T) { this.value = next; this.past = []; this.future = []; }
  step(operation: HistoryOperation) {
    if (operation === "project.undo") {
      if (!this.past.length) return false;
      this.future.push(this.value); this.value = this.past.pop()!;
    } else {
      if (!this.future.length) return false;
      this.past.push(this.value); this.value = this.future.pop()!;
    }
    return true;
  }
}

export function useLocalEditHistory<T>(initial: T) {
  const ref = useRef<LocalEditHistory<T> | null>(null);
  ref.current ??= new LocalEditHistory(initial);
  const [revision, refresh] = useState(0);
  const edit = useCallback((next: SetStateAction<T>) => {
    const history = ref.current!;
    const value = typeof next === "function" ? (next as (value: T) => T)(history.value) : next;
    if (history.edit(value)) refresh(n => n + 1);
  }, []);
  const reset = useCallback((next: T) => { ref.current!.reset(next); refresh(n => n + 1); }, []);
  const step = useCallback((operation: HistoryOperation) => {
    const handled = ref.current!.step(operation);
    if (handled) refresh(n => n + 1);
    return handled;
  }, []);
  const clear = useCallback(() => reset(ref.current!.value), [reset]);
  const scope = useMemo<EditorHistory>(() => ({ canUndo: ref.current!.canUndo, canRedo: ref.current!.canRedo, step, clear }), [revision, step, clear]);
  return { value: ref.current.value, edit, reset, scope };
}
