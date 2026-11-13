import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Play, Pause, Square } from "lucide-react";
import type { Preview } from "./preview";
import { fromBase64 } from "./runtime";
import "./EmulatorDock.css";

type Status = {
  mode: "idle" | "running" | "paused" | "stopped" | "error";
  reason: string;
};
type Props = {
  problemCount?:number;
  showProblems?:()=>void;
  preview: Preview | null;
  status: Status;
  running: boolean;
  busy: boolean;
  canRun: boolean;
  sceneName: string;
  states: { machine: string; state: string; id: string }[];
  run: () => void;
  pause: () => void;
  stop: () => void;
  hide: () => void;
  input: (source: string, down: boolean) => void;
  held: (source: string) => boolean;
  releaseInputs: () => void;
};

function Frame({ preview }: { preview: Preview | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const f = preview?.framebuffer;
    if (!f || !canvas.current) return;
    const context = canvas.current.getContext("2d")!;
    canvas.current.width = f.width;
    canvas.current.height = f.height;
    const bytes = fromBase64(f.data_base64);
    const pixels = context.createImageData(f.width, f.height);
    for (let y = 0; y < f.height; y++)
      for (let x = 0; x < f.width; x++) {
        const n = (y * f.width + x) * 4;
        const black = bytes[y * f.row_stride_bytes + (x >> 3)] & (128 >> x % 8);
        pixels.data[n] =
          pixels.data[n + 1] =
          pixels.data[n + 2] =
            black ? 15 : 245;
        pixels.data[n + 3] = 255;
      }
    context.putImageData(pixels, 0, 0);
  }, [preview]);
  return (
    <canvas ref={canvas} className="device-frame" aria-label="Device preview" />
  );
}

/** Presentation only. The page-owned PreviewHost keeps running when this hides. */
export function EmulatorDock(props: Props) {
  const [expanded, setExpanded] = useState(true);
  const release = useRef(props.releaseInputs);
  release.current = props.releaseInputs;
  useEffect(() => () => release.current(), []);
  function input(source: string, label: string, className: string) {
    const up = () => {
      if (props.held(source)) props.input(source, false);
    };
    return (
      <button
        key={source}
        className={`device-input ${className}`}
        disabled={!props.running}
        aria-label={
          source.startsWith("JOY_")
            ? `Joystick ${source.slice(4).toLowerCase()}`
            : `Button ${label}`
        }
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          props.input(source, true);
        }}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        onKeyDown={(event) => {
          if ((event.key === " " || event.key === "Enter") && !event.repeat)
            props.input(source, true);
        }}
        onKeyUp={(event) => {
          if (event.key === " " || event.key === "Enter") up();
        }}
      >
        {label}
      </button>
    );
  }
  const paused = props.status.mode === "paused";
  return (
    <section
      className="device-dock"
      id="device-emulator"
      aria-label="Device emulator"
    >
      <div className="device-screen">
        {props.preview?.framebuffer ? (
          <Frame preview={props.preview} />
        ) : (
          <div className="device-placeholder">Stopped</div>
        )}
      </div>
      <div className={`device-controls ${expanded ? "" : "collapsed"}`}>
        <button
          className="device-collapse"
          aria-expanded={expanded}
          aria-controls="device-input-controls"
          title={
            expanded ? "Collapse device controls" : "Expand device controls"
          }
          aria-label={
            expanded ? "Collapse device controls" : "Expand device controls"
          }
          onClick={() => {
            if (expanded) props.releaseInputs();
            setExpanded(!expanded);
          }}
        >
          {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
        {expanded && (
          <div className="device-directions" id="device-input-controls">
            {input("JOY_UP", "↑", "direction-up")}
            {input("JOY_LEFT", "←", "direction-left")}
            {input("JOY_RIGHT", "→", "direction-right")}
            {input("JOY_DOWN", "↓", "direction-down")}
          </div>
        )}
        <div className="device-center">
          <div className="device-transport">
            <button
              disabled={props.busy || !props.canRun}
              onClick={props.running ? props.pause : props.run}
            >
              {props.running ? <Pause size={14} /> : <Play size={14} />}
              {props.running ? "Pause" : paused ? "Resume" : "Run"}
            </button>
            <button
              disabled={props.busy || (!props.running && !paused)}
              onClick={props.stop}
            >
              <Square size={13} />
              Stop
            </button>
          </div>
          {expanded && input("BUTTON_START", "START", "start")}
        </div>
        {expanded && (
          <div className="device-buttons">
            {input("BUTTON_L", "L", "shoulder left")}
            {input("BUTTON_R", "R", "shoulder right")}
            {input("BUTTON_B", "B", "face")}
            {input("BUTTON_A", "A", "face")}
          </div>
        )}
      </div>
      <div
        className="device-status"
        data-mode={props.status.mode}
        role="status"
      >
        {props.status.mode==='error'&&props.status.reason==='Cannot run'?<button onClick={props.showProblems}>Cannot run · {props.problemCount??0} problem{props.problemCount===1?'':'s'}</button>:<><span>{props.sceneName}</span>
        <span>
          {props.status.mode === "running"
            ? "Running"
            : props.status.mode === "idle"
              ? "Ready"
              : props.status.reason}
        </span></>}
      </div>
      {!!props.states.length && (
        <details className="device-state-details">
          <summary>
            {props.running || paused ? "Active States" : "Last States"}
          </summary>
          <dl>
            {props.states.map((state) => (
              <div key={state.id}>
                <dt>{state.machine}</dt>
                <dd>{state.state}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </section>
  );
}
