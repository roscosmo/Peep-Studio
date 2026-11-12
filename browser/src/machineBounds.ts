import type { Bounds } from "./stateConnections";
export function expandMachineFrame(frame: Bounds, content?: Bounds): Bounds {
  if (!content) return frame;
  const x = Math.min(frame.x, content.x),
    y = Math.min(frame.y, content.y);
  return {
    x,
    y,
    width: Math.max(frame.x + frame.width, content.x + content.width) - x,
    height: Math.max(frame.y + frame.height, content.y + content.height) - y,
  };
}
export function containsMachineContent(
  frame: Bounds,
  content?: Bounds,
): boolean {
  return (
    frame.width >= 240 &&
    frame.height >= 160 &&
    (!content ||
      (frame.x <= content.x + 0.5 &&
        frame.y <= content.y + 0.5 &&
        frame.x + frame.width >= content.x + content.width - 0.5 &&
        frame.y + frame.height >= content.y + content.height - 0.5))
  );
}
