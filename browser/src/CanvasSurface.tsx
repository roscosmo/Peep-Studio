/** SVG surfaces avoid rounded CSS border artefacts under fractional canvas zoom. */
export function CanvasSurface({ radius = 16 }: { radius?: number }) {
  return (
    <svg className="canvas-surface" aria-hidden="true" focusable="false">
      <rect className="canvas-surface-selection" x="-4" y="-4" rx={radius + 4} />
      <rect className="canvas-surface-body" x="1" y="1" rx={radius} />
    </svg>
  );
}
