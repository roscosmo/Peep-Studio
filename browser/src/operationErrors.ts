export function operationError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
  const flowPreparationFailed = (code === 'AUDIO_AUDITION_FAILED' || message.startsWith('AUDIO_AUDITION_FAILED:'))
    && message.includes('callable graph');
  const backendUnavailable =
    code === "BROWSER_BACKEND_UNAVAILABLE" ||
    message.startsWith("BROWSER_BACKEND_UNAVAILABLE:");
  const sessionLost =
    code === "PROJECT_NOT_LOADED" ||
    message.startsWith("PROJECT_NOT_LOADED:") ||
    backendUnavailable;
  const runBlocked =
    code === "PREVIEW_NOT_READY" || message.startsWith("PREVIEW_NOT_READY:");
  const targetBlocked = ['TARGET_AUTHORING_UNSUPPORTED','PREVIEW_TARGET_UNSUPPORTED'].some(value=>code===value||message.startsWith(value+':'));
  return {
    message,
    sessionLost,
    backendUnavailable,
    showProblems: runBlocked || flowPreparationFailed || targetBlocked,
    title: sessionLost
      ? "The project session is no longer loaded"
      : targetBlocked ? "This content is unsupported for the selected target" : flowPreparationFailed ? "A flowchart connection prevents Run" : "The operation could not be completed",
    guidance: sessionLost
      ? "Editing is unavailable until a project is loaded again. Reopen a saved project to continue."
      : targetBlocked ? "Review the authored path in Problems. Existing content can be saved, inspected or removed; a rejected edit leaves the project unchanged." : flowPreparationFailed ? "Logic validation failed while preparing preview sounds. Check the flowchart connections; the original backend error is shown below." : "",
  };
}
