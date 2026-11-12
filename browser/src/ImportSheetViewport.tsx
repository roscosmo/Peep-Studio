import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const levels = Array.from({length: 32}, (_, i) => (i + 1) / 4);
export function sheetZoomStep(zoom: number, direction: number) {
  return direction > 0
    ? levels.find(value => value > zoom + .001) ?? 8
    : [...levels].reverse().find(value => value < zoom - .001) ?? .25;
}
type Point = {x: number; y: number};
export function ImportSheetViewport({zoom, onZoom, children}: {
  zoom: number; onZoom: (zoom: number) => void; children: ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState<Point>({x: 8, y: 8});
  const position = useRef(offset), scale = useRef(zoom);
  const changeScale = useRef(onZoom);
  changeScale.current = onZoom;
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{center: Point; distance: number} | null>(null);
  function move(next: Point) { position.current = next; setOffset(next); }
  function change(next: number, origin: Point, destination = origin) {
    next = Math.max(.25, Math.min(8, next));
    move({
      x: destination.x - (origin.x - position.current.x) * next / scale.current,
      y: destination.y - (origin.y - position.current.y) * next / scale.current,
    });
    scale.current = next;
    changeScale.current(next);
  }
  // The visible +/- controls zoom around the viewport centre too.
  useLayoutEffect(() => {
    if (zoom !== scale.current && viewport.current)
      change(zoom, {x: viewport.current.clientWidth / 2, y: viewport.current.clientHeight / 2});
  }, [zoom]);
  useEffect(() => {
    const element = viewport.current!;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (!event.deltaY) return;
      const rect = element.getBoundingClientRect();
      const point = {x: event.clientX - rect.left, y: event.clientY - rect.top};
      // Trackpad pinch is delivered as ctrl+wheel in Chromium; touch uses pointers below.
      change(event.ctrlKey ? scale.current * Math.exp(-event.deltaY * .01)
        : sheetZoomStep(scale.current, event.deltaY < 0 ? 1 : -1), point);
    };
    element.addEventListener("wheel", wheel, {passive: false});
    return () => element.removeEventListener("wheel", wheel);
  }, []);
  function currentGesture() {
    const points = [...pointers.current.values()];
    if (!points.length) return null;
    if (points.length === 1) return {center: points[0], distance: 0};
    const [a,b] = points;
    return {center: {x:(a.x+b.x)/2, y:(a.y+b.y)/2}, distance: Math.hypot(a.x-b.x,a.y-b.y)};
  }
  function point(event: React.PointerEvent): Point {
    const rect = viewport.current!.getBoundingClientRect();
    return {x:event.clientX-rect.left,y:event.clientY-rect.top};
  }
  function release(event: React.PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    gesture.current = currentGesture();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  return <div ref={viewport} className="import-sheet-viewport" aria-label="Spritesheet import viewport"
    onPointerDown={event=>{
      if(event.button!==0 && event.button!==1)return;
      event.preventDefault();pointers.current.set(event.pointerId,point(event));
      gesture.current=currentGesture();event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event=>{
      if(!pointers.current.has(event.pointerId))return;
      pointers.current.set(event.pointerId,point(event));
      const before=gesture.current, next=currentGesture();
      if(before&&next){
        if(before.distance>0&&next.distance>0)change(scale.current*next.distance/before.distance,before.center,next.center);
        else move({x:position.current.x+next.center.x-before.center.x,y:position.current.y+next.center.y-before.center.y});
      }
      gesture.current=next;
    }}
    onPointerUp={release} onPointerCancel={release}
    onLostPointerCapture={event=>{pointers.current.delete(event.pointerId);gesture.current=currentGesture();}}>
    <div className="import-sheet-position" style={{transform:`translate(${offset.x}px, ${offset.y}px)`}}>{children}</div>
  </div>;
}
