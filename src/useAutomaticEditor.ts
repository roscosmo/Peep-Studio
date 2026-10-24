import { useLayoutEffect, useRef, useState } from "react";
import { AutomaticEditorQueue, type AutomaticEditorContext, type AutomaticSaveResult } from "./automaticEditorQueue";

export function useAutomaticEditor<T>(source: T, save: (value: T) => Promise<AutomaticSaveResult>,
  context: AutomaticEditorContext, onPending?: (pending: boolean) => void) {
  const [queue] = useState(() => new AutomaticEditorQueue(source));
  const [state, setState] = useState(queue.state);
  const pendingRef = useRef(onPending);
  useLayoutEffect(() => { pendingRef.current = onPending; });
  useLayoutEffect(() => queue.subscribe(next => {
    setState(next);
    pendingRef.current?.(next.pending);
  }), [queue]);
  // Publish callbacks only after a commit, never from a speculative render.
  useLayoutEffect(() => { queue.commit(source, save, context); });
  return { ...state, edit: (value: T) => queue.edit(value), retry: () => queue.retry() };
}
