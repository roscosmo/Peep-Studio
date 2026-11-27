import {PanelLeftClose,PanelRightClose} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Side = "project" | "inspector";
function limits(side: Side) {
  const viewport = window.innerWidth;
  const other = side === "project" ? ".inspector" : ".project-pane";
  const otherWidth =
    document.querySelector(other)?.getBoundingClientRect().width ?? 0;
  const maximum = Math.max(
    180,
    viewport <= 760 || (side === "inspector" && viewport <= 1100)
      ? viewport - 48
      : viewport - (viewport <= 1100 ? 0 : otherWidth) - 320,
  );
  return {
    minimum: Math.min(side === "project" ? 260 : 280, maximum),
    maximum,
  };
}
function clamp(width: number, side: Side) {
  const { minimum, maximum } = limits(side);
  return Math.max(minimum, Math.min(maximum, width));
}

/** Studio preference only: resizing never sends an authoring/preview command. */
export function InspectorPanel({
  children,
  selectionKey,
  onToggle,
}: {
  children: ReactNode;
  selectionKey: string;onToggle?:()=>void;
}) {
  return (
    <ResizablePanel side="inspector" selectionKey={selectionKey} onToggle={onToggle}>
      {children}
    </ResizablePanel>
  );
}
export function ProjectPanel({ children,onToggle }: { children: ReactNode;onToggle?:()=>void }) {
  return <ResizablePanel side="project" onToggle={onToggle}>{children}</ResizablePanel>;
}
function ResizablePanel({
  children,
  selectionKey,
  side,
  onToggle,
}: {
  children: ReactNode;
  selectionKey?: string;
  side: Side;onToggle?:()=>void;
}) {
  const preferenceKey = `peep-studio.${side === "project" ? "project" : "inspector"}-width`;
  const defaultWidth = side === "project" ? 320 : 390;
  const panel = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    pointer: number;
    startX: number;
    width: number;
  } | null>(null);
  const [width, setWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(preferenceKey));
      return clamp(
        Number.isFinite(saved) && saved > 0 ? saved : defaultWidth,
        side,
      );
    } catch {
      return clamp(defaultWidth, side);
    }
  });
  useLayoutEffect(() => {
    panel.current
      ?.closest<HTMLElement>(".studio")
      ?.style.setProperty(`--${side}-width`, `${width}px`);
  }, [width]);
  useEffect(() => {
    const resized = () => setWidth((value) => clamp(value, side));
    const projectPane = panel.current
      ?.closest(".studio")
      ?.querySelector(side === "project" ? ".inspector" : ".project-pane");
    const observer = new ResizeObserver(resized);
    if (projectPane) observer.observe(projectPane);
    resized();
    window.addEventListener("resize", resized);
    return () => {
      window.removeEventListener("resize", resized);
      observer.disconnect();
    };
  }, []);
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [selectionKey]);
  function remember(value: number) {
    try {
      localStorage.setItem(preferenceKey, String(value));
    } catch {
      /* Resizing still works when storage is unavailable. */
    }
  }
  const { minimum, maximum } = limits(side);
  return (
    <aside
      ref={panel}
      className={(side === "project" ? "project-pane" : "inspector")+(onToggle?" with-panel-heading":"")}
      aria-label={side === "project" ? "Project and emulator" : "Inspector"}
    >
      <div
        className={`pane-resizer ${side}-resizer`}
        role="separator"
        aria-label={`Resize ${side} panel`}
        aria-orientation="vertical"
        aria-valuemin={minimum}
        aria-valuemax={maximum}
        aria-valuenow={width}
        aria-valuetext={`${Math.round(width)} pixels wide`}
        tabIndex={0}
        title={`Resize ${side} panel`}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = {
            pointer: event.pointerId,
            startX: event.clientX,
            width,
          };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (start?.pointer === event.pointerId)
            setWidth(
              clamp(
                start.width +
                  (side === "project" ? 1 : -1) *
                    (event.clientX - start.startX),
                side,
              ),
            );
        }}
        onPointerUp={(event) => {
          const start = drag.current;
          if (start?.pointer !== event.pointerId) return;
          const value = clamp(
            start.width +
              (side === "project" ? 1 : -1) * (event.clientX - start.startX),
            side,
          );
          setWidth(value);
          remember(value);
          drag.current = null;
          event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => {
          drag.current = null;
          remember(width);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(event) => {
          const value =
            event.key === "ArrowLeft"
              ? clamp(width + (side === "project" ? -24 : 24), side)
              : event.key === "ArrowRight"
                ? clamp(width + (side === "project" ? 24 : -24), side)
                : event.key === "Home"
                  ? minimum
                  : event.key === "End"
                    ? maximum
                    : null;
          if (value === null) return;
          event.preventDefault();
          setWidth(value);
          remember(value);
        }}
      />
      {onToggle&&<div className="panel-heading"><span>{side==='project'?'PROJECT':'INSPECTOR'}</span><button title={side==='project'?'Hide project panel':'Hide inspector'} aria-label={side==='project'?'Toggle project panel':'Toggle inspector'} aria-expanded="true" onClick={onToggle}>{side==='project'?<PanelLeftClose size={20}/>:<PanelRightClose size={20}/>}</button></div>}
      <div
        ref={scroll}
        className={side === "project" ? "project-scroll" : "inspector-scroll"}
      >
        {children}
      </div>
    </aside>
  );
}
