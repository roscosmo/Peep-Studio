// Zoom changes paint only. Never change card dimensions, sockets or graph data.
function fade(zoom: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (zoom - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function machineMapZoomStyle(zoom: number) {
  const details = fade(zoom, 0.3, 0.8);
  const actions = fade(zoom, 0.4, 0.9);
  return {
    "--map-detail-opacity": String(details),
    "--map-detail-visibility": details === 0 ? "hidden" : "visible",
    "--map-action-opacity": String(actions),
    "--map-action-visibility": actions === 0 ? "hidden" : "visible",
  };
}

export function applyMachineMapZoom(style: Pick<CSSStyleDeclaration, "setProperty">, zoom: number) {
  for (const [name, value] of Object.entries(machineMapZoomStyle(zoom))) style.setProperty(name, value);
}
