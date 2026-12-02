import { useRef, useState, type PointerEvent } from "react";
import type { PaintCell } from "./nativeMapTools";
export type MapSelectionItem = { x: number; y: number; width: number; height: number; tile?: number; id?: number; movable?: boolean; deletable?: boolean };
export function movedTileCells(items: MapSelectionItem[], dx: number, dy: number): PaintCell[] {
  const cells = new Map<string, PaintCell>();
  for (const p of items) cells.set(`${p.x},${p.y}`, { x: p.x, y: p.y, tile: 0 });
  for (const p of items) cells.set(`${p.x + dx},${p.y + dy}`, { x: p.x + dx, y: p.y + dy, tile: p.tile });
  return [...cells.values()];
}
export function MapBoxSelection({ items, columns, rows, tw, th, zoom, disabled, onMove, onSelect, onDelete }: {
  items: MapSelectionItem[]; columns: number; rows: number; tw: number; th: number; zoom: number; disabled: boolean;
  onMove: (items: MapSelectionItem[], dx: number, dy: number) => Promise<void>; onSelect?: (id: number) => void;
  onDelete?: (items: MapSelectionItem[]) => Promise<void>;
}) {
  const [selected, setSelected] = useState<MapSelectionItem[]>([]);
  const [box, setBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [delta, setDelta] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const drag = useRef<{ id: number; x: number; y: number; move: boolean; selectOnly: boolean; items: MapSelectionItem[] } | null>(null);
  const point = (e: PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); return {
    x: Math.max(0, Math.min(columns - 1, Math.floor((e.clientX - r.left) / r.width * columns))),
    y: Math.max(0, Math.min(rows - 1, Math.floor((e.clientY - r.top) / r.height * rows))) }; };
  const contains = (p: MapSelectionItem, x: number, y: number) => x >= p.x && y >= p.y && x < p.x + p.width && y < p.y + p.height;
  const update = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return null;
    if (d.selectOnly) return null;
    const p = point(e);
    if (!d.move) { const b = { x: Math.min(p.x, d.x), y: Math.min(p.y, d.y), width: Math.abs(p.x - d.x) + 1, height: Math.abs(p.y - d.y) + 1 }; setBox(b); return b; }
    const dx = Math.max(-Math.min(...d.items.map(i => i.x)), Math.min(p.x - d.x, columns - Math.max(...d.items.map(i => i.x + i.width))));
    const dy = Math.max(-Math.min(...d.items.map(i => i.y)), Math.min(p.y - d.y, rows - Math.max(...d.items.map(i => i.y + i.height))));
    const next = { x: dx, y: dy }; setDelta(next); return next;
  };
  const cancel = () => { drag.current = null; setBox(null); setDelta({ x: 0, y: 0 }); };
  return <svg width={columns * tw} height={rows * th} viewBox={`0 0 ${columns * tw} ${rows * th}`} tabIndex={0}
    aria-label="Map layer selection" style={{ cursor: busy ? "wait" : "default", outline: "none" }}
    onKeyDown={e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); }
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      e.preventDefault(); e.stopPropagation();
      if (e.repeat || disabled || busy || drag.current || !onDelete) return;
      const current = items.filter(i => selected.some(s => i.id !== undefined ? i.id === s.id : i.x === s.x && i.y === s.y && i.tile === s.tile));
      if (!current.length) return;
      if (current.some(item => item.deletable === false)) { setError("Some selected objects cannot be deleted from this workspace yet."); return; }
      setBusy(true); setError("");
      void onDelete(current).then(() => setSelected([])).catch(e => setError(String(e))).finally(() => setBusy(false));
    }}
    onPointerDown={e => {
      if (e.button !== 0) return;
      e.stopPropagation(); e.preventDefault(); if (disabled || busy) return;
      e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); setError("");
      const p = point(e), hit = [...items].reverse().find(i => contains(i, p.x, p.y));
      const group = items.filter(i => selected.some(s => i.id !== undefined ? i.id === s.id : i.x === s.x && i.y === s.y && i.tile === s.tile));
      const hitSelected = hit?.id !== undefined ? group.some(i => i.id === hit.id) : group.some(i => contains(i, p.x, p.y));
      const moving = hitSelected ? group : hit?.id !== undefined ? [hit] : [];
      // Shift-drag starts a fresh box even over painted cells.
      const selectOnly = !e.shiftKey && moving.some(item => item.movable === false);
      const move = !e.shiftKey && moving.length > 0 && !selectOnly;
      if (move || selectOnly) { setSelected(moving); if (hit?.id !== undefined) onSelect?.(hit.id); }
      else { setSelected([]); setBox({ ...p, width: 1, height: 1 }); }
      drag.current = { id: e.pointerId, ...p, move, selectOnly, items: moving };
    }} onPointerMove={e => { if (drag.current) { e.stopPropagation(); update(e); } }}
    onPointerUp={e => {
      const d = drag.current; if (!d) return; e.stopPropagation(); const result = update(e); drag.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      if (!d.move && result && "width" in result) {
        const b = result as { x: number; y: number; width: number; height: number };
        setSelected(items.filter(i => i.x < b.x + b.width && i.y < b.y + b.height && i.x + i.width > b.x && i.y + i.height > b.y)); setBox(null);
      } else if (d.move && result && (result.x || result.y)) {
        setBusy(true); void onMove(d.items, result.x, result.y).then(() => setSelected(d.items.map(i => ({ ...i, x: i.x + result.x, y: i.y + result.y }))))
          .catch(e => setError(String(e))).finally(() => { setBusy(false); setDelta({ x: 0, y: 0 }); });
      } else setDelta({ x: 0, y: 0 });
    }} onPointerCancel={cancel} onLostPointerCapture={() => { if (drag.current) cancel(); }}>
    <rect width="100%" height="100%" fill="transparent" />
    {selected.map((p, i) => <rect key={i} x={(p.x + delta.x) * tw} y={(p.y + delta.y) * th} width={p.width * tw} height={p.height * th}
      pointerEvents="none" fill="#00bcd4" fillOpacity={.18} stroke="#008fa3" strokeWidth={1.5 / zoom} />)}
    {box && <rect x={box.x * tw} y={box.y * th} width={box.width * tw} height={box.height * th} pointerEvents="none" fill="#00bcd4" fillOpacity={.12} stroke="#008fa3" strokeDasharray={`${4 / zoom} ${3 / zoom}`} strokeWidth={1 / zoom} />}
    {error && <text x={4} y={16 / zoom} fontSize={12 / zoom} fill="#b00020" role="alert">{error}</text>}
  </svg>;
}
