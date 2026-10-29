import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronRight } from "lucide-react";
import { FramebufferCanvas } from "./FramebufferCanvas";
import type { PreviewSnapshot } from "./types";
import "./EmulatorPanel.css";

const directions = [
  { source: "JOY_UP", label: "Up", Icon: ArrowUp, position: "up" },
  { source: "JOY_LEFT", label: "Left", Icon: ArrowLeft, position: "left" },
  { source: "JOY_RIGHT", label: "Right", Icon: ArrowRight, position: "right" },
  { source: "JOY_DOWN", label: "Down", Icon: ArrowDown, position: "down" },
];

export function EmulatorPanel({ preview, sceneName, playing, onReset, onTogglePlaying, onAdvance, onInput, onShell, onCollapsedChange, mode = "docked" }: {
  preview: PreviewSnapshot | null;
  sceneName: string;
  playing: boolean;
  onReset: () => void;
  onTogglePlaying: () => void;
  onAdvance: () => void;
  onInput: (source: string, eventKind?: "press" | "release", generation?: number) => void;
  onShell?: () => void;
  onCollapsedChange?: (collapsed: boolean) => void;
  mode?: "docked" | "popout";
}) {
  const [collapsed, setCollapsed] = useState(false);
  const id = useId();
  const available = preview !== null;
  const held = useRef(new Set<string>());
  const inputRef = useRef(onInput); inputRef.current = onInput;
  const generationRef = useRef(preview?.scope_input?.generation); generationRef.current = preview?.scope_input?.generation;
  const press = (source: string) => {
    if (held.current.has(source)) return;
    held.current.add(source); onInput(source, "press", generationRef.current);
  };
  const release = (source: string) => {
    if (held.current.delete(source)) inputRef.current(source, "release", generationRef.current);
  };
  useEffect(() => {
    const releaseAll = () => { for (const source of [...held.current]) release(source); };
    window.addEventListener("blur", releaseAll);
    return () => { window.removeEventListener("blur", releaseAll); releaseAll(); };
  }, []);
  const inputHandlers = (source: string) => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId); press(source);
    },
    onPointerUp: () => release(source), onPointerCancel: () => release(source),
    onLostPointerCapture: () => release(source), onBlur: () => release(source),
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === " " || event.key === "Enter") { event.preventDefault(); press(source); }
    },
    onKeyUp: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === " " || event.key === "Enter") { event.preventDefault(); release(source); }
    },
  });
  useEffect(() => {
    onCollapsedChange?.(collapsed);
  }, [collapsed, onCollapsedChange]);
  const transport = (
    <div className="emulator-transport" aria-label="Preview playback">
      <button className="emulator-system-control control-reset" type="button" onClick={onReset} disabled={!available} title="Reset preview" aria-label="Reset preview">RESET</button>
      <button className="emulator-system-control control-play" type="button" onClick={onTogglePlaying} disabled={!available}
        title={playing ? "Pause preview" : "Play preview"} aria-label={playing ? "Pause preview" : "Play preview"}>
        {playing ? "PAUSE" : "PLAY"}
      </button>
      <button className="emulator-system-control control-step" type="button" onClick={onAdvance} disabled={!available} title="Advance 250 ms" aria-label="Advance 250 ms">STEP</button>
      {preview?.scope_input && onShell && <button type="button" onClick={onShell}
        title="Simulate shell interruption and resume with current held inputs">{preview.scope_input.system_preempted ? "RESUME GAME" : "SHELL"}</button>}
    </div>
  );
  return (
    <section className={`emulator-panel ${collapsed ? "collapsed" : "expanded"} ${mode === "popout" ? "popout" : "docked"}`} aria-label={`Device emulator: ${sceneName}`}>
      <div className="emulator-display"><FramebufferCanvas framebuffer={preview?.framebuffer ?? null} /></div>
      <div className="emulator-controls" id={`${id}-controls`}>
        <button className="emulator-collapse" type="button" aria-expanded={!collapsed}
          aria-controls={`${id}-controls`}
          title={collapsed ? "Expand emulator controls" : "Collapse emulator controls"}
          aria-label={collapsed ? "Expand emulator controls" : "Collapse emulator controls"}
          onClick={() => setCollapsed((value) => !value)}>
          {collapsed ? <ChevronRight size={18} /> : <ChevronDown size={18} />}
        </button>
        {collapsed ? (
          <div className="emulator-compact-transport">
            {transport}
          </div>
        ) : (
          <>
            <div className="emulator-joystick" aria-label="Joystick cardinal inputs">
              {directions.map(({ source, label, Icon, position }) => (
                <button key={source} type="button" className={`emulator-direction direction-${position}`}
                  title={`Joystick ${label.toLowerCase()}`} aria-label={`Joystick ${label.toLowerCase()}`}
                  disabled={!available} {...inputHandlers(source)}><Icon size={16} /></button>
              ))}
            </div>
            <div className="emulator-center">
              {transport}
              <button className="emulator-start" type="button" title="Start" aria-label="Start" disabled={!available} onClick={() => onInput("BUTTON_START")}>START</button>
            </div>
            <div className="emulator-buttons" aria-label="Device buttons">
              {["L", "R", "B", "A"].map((label) => (
                <button type="button" key={label} className={`emulator-button button-${label.toLowerCase()}`}
                  title={`Button ${label}`} aria-label={`Button ${label}`} disabled={!available}
                  {...inputHandlers(`BUTTON_${label}`)}>{label}</button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
