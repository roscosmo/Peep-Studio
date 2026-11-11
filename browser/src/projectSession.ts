/** A cached document is editable only while its backend session is available. */
export type ProjectSession<T> =
  | { phase: "empty" }
  | { phase: "loading"; label: string }
  | { phase: "lost"; reason: string }
  | { phase: "editing" | "choosing"; document: T };

export type ProjectSessionEvent<T> =
  | { type: "choose" | "return" }
  | { type: "loading"; label: string }
  | { type: "loaded" | "updated"; document: T }
  | { type: "lost"; reason: string };

export function sessionDocument<T>(session: ProjectSession<T>): T | null {
  return "document" in session ? session.document : null;
}

export function canRunProjectOperation<T>(
  session: ProjectSession<T>,
  queuedGeneration: number,
  currentGeneration: number,
): boolean {
  return (
    sessionDocument(session) !== null && queuedGeneration === currentGeneration
  );
}

export function projectSessionTransition<T>(
  session: ProjectSession<T>,
  event: ProjectSessionEvent<T>,
): ProjectSession<T> {
  switch (event.type) {
    case "choose":
      return session.phase === "editing"
        ? { ...session, phase: "choosing" }
        : session;
    case "return":
      return session.phase === "choosing"
        ? { ...session, phase: "editing" }
        : session;
    case "loading":
      return { phase: "loading", label: event.label };
    case "loaded":
      return { phase: "editing", document: event.document };
    case "updated":
      return "document" in session
        ? { ...session, document: event.document }
        : session;
    case "lost":
      return { phase: "lost", reason: event.reason };
  }
}
