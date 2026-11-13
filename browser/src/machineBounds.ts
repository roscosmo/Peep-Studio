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

// React Flow needs node dimensions, not just CSS width/height, to keep a
// regenerated machine visible while its children/edges are being measured.
export function machineNodeDimensions(frame: Bounds) {
  return {width:frame.width,height:frame.height,
    measured:{width:frame.width,height:frame.height},
    style:{width:frame.width,height:frame.height}};
}
