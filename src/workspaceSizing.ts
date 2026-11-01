// Keep the canvas usable, but let the inspector use the remaining window width.
export function inspectorResizeWidth(requested: number, workspaceWidth: number, projectWidth: number) {
  return Math.max(320, Math.min(requested, workspaceWidth - projectWidth - 12 - 180));
}
