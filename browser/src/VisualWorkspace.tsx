import { useEffect, useMemo, useRef, useState } from "react";
import { fromBase64, toBase64 } from "./runtime";
import type { DocumentResult, Scene, SpriteFrame, Point } from "./model";

export function frameURL(frame: SpriteFrame) {
  const canvas = document.createElement("canvas");
  canvas.width = frame.width;
  canvas.height = frame.height;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(frame.width, frame.height);
  const bits = fromBase64(frame.pixels_base64),
    mask = fromBase64(frame.mask_base64);
  for (let y = 0; y < frame.height; y++)
    for (let x = 0; x < frame.width; x++) {
      const byte = y * frame.row_stride_bytes + (x >> 3),
        bit = 128 >> x % 8,
        i = (y * frame.width + x) * 4;
      image.data[i] =
        image.data[i + 1] =
        image.data[i + 2] =
          bits[byte] & bit ? 0 : 255;
      image.data[i + 3] = frame.opaque || mask[byte] & bit ? 255 : 0;
    }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
// Image conversion is authoring, never a game renderer. Keep the complete sheet and alpha.
export async function preparePNG(file: File) {
  if (file.size > 16 * 1024 * 1024)
    throw Error("Choose a PNG smaller than 16 MiB.");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 16 * 1024 * 1024)
      throw Error(
        "Choose an image with at most 16 million pixels.",
      );
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < data.data.length; i += 4) {
      const value =
        data.data[i] * 0.2126 +
          data.data[i + 1] * 0.7152 +
          data.data[i + 2] * 0.0722 <
        128
          ? 0
          : 255;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = value;
      data.data[i + 3] = data.data[i + 3] ? 255 : 0;
    }
    ctx.putImageData(data, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error("Could not prepare PNG."))),
        "image/png",
      ),
    );
    return {
      width: canvas.width,
      height: canvas.height,
      data_base64: toBase64(new Uint8Array(await blob.arrayBuffer())),
    };
  } finally {
    bitmap.close();
  }
}
export { AssetsWorkspace } from "./AssetsWorkspace";
export function PlacementWorkspace({
  doc,
  scene,
  selected,
  select,
  tool,
  setTool,
  place,
  move,
  busy,
}: {
  doc: DocumentResult;
  scene: Scene;
  selected: string;
  select: (id: string) => void;
  tool: "select" | "object";
  setTool: (tool: "select" | "object") => void;
  place: (point: Point) => void;
  move: (id: string, point: Point) => void;
  busy: boolean;
}) {
  const [zoom, setZoom] = useState(3),
    [snap, setSnap] = useState(true);
  const [drag, setDrag] = useState<{
    id: string;
    start: Point;
    origin: Point;
    point: Point;
  } | null>(null);
  const svg = useRef<SVGSVGElement>(null),
    area = useRef<HTMLDivElement>(null);
  const frames = doc.document.compiled_asset_frames ?? [];
  const urls = useMemo(
    () => Object.fromEntries(frames.map((f) => [f.frame_id, frameURL(f)])),
    [frames],
  );
  const fit = () => {
    if (area.current)
      setZoom(
        Math.max(
          0.5,
          Math.min(
            6,
            Math.floor(
              Math.min(
                (area.current.clientWidth - 140) / 168,
                (area.current.clientHeight - 90) / 144,
              ) * 2,
            ) / 2,
          ),
        ),
      );
  };
  useEffect(() => {
    fit();
  }, []);
  const point = (e: React.PointerEvent) => {
    const bounds = svg.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - bounds.left) * 168) / bounds.width,
      y: ((e.clientY - bounds.top) * 144) / bounds.height,
    };
  };
  const rounded = (p: Point) => ({
    x: Math.round(p.x / (snap ? 8 : 1)) * (snap ? 8 : 1),
    y: Math.round(p.y / (snap ? 8 : 1)) * (snap ? 8 : 1),
  });
  return (
    <div className="placement-workspace">
      <div className="canvas-options placement-options">
        <label className="check-field"><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/>Snap 8 px</label>
      </div>
      <div className="canvas-zoom" role="group" aria-label="Canvas zoom">
        <button aria-label="Zoom out" onClick={()=>setZoom(z=>Math.max(.5,z-.5))}>−</button>
        <button aria-label={`Zoom ${Math.round(zoom*100)} percent. Reset to 100 percent`} title="Reset to 100%" onClick={()=>setZoom(1)}>{Math.round(zoom*100)}%</button>
        <button aria-label="Zoom in" onClick={()=>setZoom(z=>Math.min(8,z+.5))}>+</button>
        <button onClick={fit}>Fit</button>
      </div>
      <div className="placement-scroll" ref={area}>
        <nav className="palette" aria-label="Scene tools">
          <button
            className={tool === "select" ? "chosen" : ""}
            title="Select"
            aria-label="Select"
            aria-pressed={tool === "select"}
            onClick={() => setTool("select")}
          >
            <img
              src={`${import.meta.env.BASE_URL}tool-icons/select.png`}
              alt=""
            />
            <span>Select</span>
          </button>
          <button
            disabled={busy}
            className={tool === "object" ? "chosen" : ""}
            title="Object"
            aria-label="Object"
            aria-pressed={tool === "object"}
            onClick={() => setTool("object")}
          >
            <img
              src={`${import.meta.env.BASE_URL}tool-icons/object.png`}
              alt=""
            />
            <span>Object</span>
          </button>
        </nav>
        <svg
          ref={svg}
          className="device-canvas"
          viewBox="0 0 168 144"
          style={{ width: 168 * zoom, height: 144 * zoom }}
          onPointerDown={(e) => {
            if (busy) return;
            if (e.target === e.currentTarget) {
              if (tool === "object") {
                setTool("select");
                place(rounded(point(e)));
              } else select("");
            }
          }}
          onPointerMove={(e) => {
            if (drag) {
              const p = point(e);
              setDrag({
                ...drag,
                point: rounded({
                  x: drag.origin.x + p.x - drag.start.x,
                  y: drag.origin.y + p.y - drag.start.y,
                }),
              });
            }
          }}
          onPointerUp={() => {
            if (drag) {
              if (
                drag.point.x !== drag.origin.x ||
                drag.point.y !== drag.origin.y
              )
                move(drag.id, drag.point);
              setDrag(null);
            }
          }}
          onPointerCancel={() => setDrag(null)}
        >
          {[...(scene.objects ?? [])]
            .sort((a, b) => a.z_order - b.z_order)
            .map((o) => {
              const p = drag?.id === o.object_id ? drag.point : o.defaults;
              const frame = frames.find(
                (f) => f.frame_id === o.defaults.visual_ref,
              );
              const w = frame?.width ?? o.width,
                h = frame?.height ?? o.height;
              return (
                <g
                  key={o.object_id}
                  transform={`translate(${p.x} ${p.y})`}
                  opacity={o.defaults.visible ? 1 : 0.4}
                  onPointerDown={(e) => {
                    if (busy) return;
                    e.stopPropagation();
                    setTool("select");
                    select(o.object_id);
                    svg.current!.setPointerCapture(e.pointerId);
                    setDrag({
                      id: o.object_id,
                      start: point(e),
                      origin: { x: o.defaults.x, y: o.defaults.y },
                      point: { x: o.defaults.x, y: o.defaults.y },
                    });
                  }}
                >
                  {frame ? (
                    <image href={urls[frame.frame_id]} width={w} height={h} />
                  ) : (
                    <rect
                      width={w}
                      height={h}
                      fill="#e6eaf0"
                      stroke="#80948b"
                      strokeDasharray="2 1"
                    />
                  )}
                  <rect
                    width={w}
                    height={h}
                    fill="transparent"
                    stroke={
                      selected === o.object_id ? "#2685c0" : "transparent"
                    }
                    strokeWidth={1 / zoom}
                    style={{ cursor: "move" }}
                  />
                </g>
              );
            })}
        </svg>
      </div>
    </div>
  );
}
