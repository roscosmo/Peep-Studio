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
  lowerPanel,
  headingActions,
  headingTitle,
  propertiesActive,
}: {
  children: ReactNode;
  selectionKey: string;onToggle?:()=>void;
  lowerPanel?: ReactNode;
  headingActions?:ReactNode;headingTitle?:string;propertiesActive?:boolean;
}) {
  return (
    <ResizablePanel side="inspector" selectionKey={selectionKey} onToggle={onToggle} lowerPanel={lowerPanel} headingActions={headingActions} headingTitle={headingTitle} propertiesActive={propertiesActive}>
      {children}
    </ResizablePanel>
  );
}
export function ProjectPanel({ children,onToggle,dock }: { children: ReactNode;onToggle?:()=>void;dock?:ReactNode }) {
  return <ResizablePanel side="project" onToggle={onToggle} dock={dock}>{children}</ResizablePanel>;
}
function ResizablePanel({
  dock,
  children,
  selectionKey,
  side,
  onToggle,
  lowerPanel,
  headingActions,
  headingTitle,
  propertiesActive,
}: {
  children: ReactNode;
  selectionKey?: string;
  side: Side;onToggle?:()=>void;dock?:ReactNode;
  lowerPanel?: ReactNode;
  headingActions?:ReactNode;headingTitle?:string;propertiesActive?:boolean;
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
      {onToggle&&side==='project'?<div className="panel-heading hierarchy-heading"><button title="Hide hierarchy" aria-label="Toggle project panel" aria-expanded="true" onClick={onToggle}><img className="panel-toggle-icon" src={`${import.meta.env.BASE_URL}tool-icons/hierarchy.png`} alt=""/></button><span>HIERARCHY</span></div>:onToggle&&<div className="panel-heading"><span>{side==='project'?'PROJECT':headingTitle??'INSPECTOR'}</span><div className="panel-heading-actions">{headingActions}<button title={side==='project'?'Hide project panel':'Hide inspector'} aria-label={side==='project'?'Toggle project panel':'Toggle inspector'} aria-expanded="true" aria-pressed={side==='inspector'?propertiesActive:undefined} onClick={onToggle}><img className="panel-toggle-icon" src={`${import.meta.env.BASE_URL}tool-icons/${side==='project'?'hierarchy':'inspector'}.png`} alt=""/></button></div></div>}
      {lowerPanel ? <InspectorSplit selectionKey={selectionKey} lowerPanel={lowerPanel}>{children}</InspectorSplit> : <div
        ref={scroll}
        className={side === "project" ? "project-scroll" : "inspector-scroll"}
      >
        {children}
      </div>}
      {dock}
    </aside>
  );
}

const splitPreference = "peep-studio.scene-inspector-split";
function InspectorSplit({children, lowerPanel, selectionKey}: {children: ReactNode; lowerPanel: ReactNode; selectionKey?: string}) {
  const container = useRef<HTMLDivElement>(null);
  const properties = useRef<HTMLDivElement>(null);
  const drag = useRef<{pointer: number; y: number; ratio: number} | null>(null);
  const [ratio, setRatio] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(splitPreference));
      return saved > 0 && saved < 1 ? saved : .56;
    } catch { return .56; }
  });
  function contentHeight() {
    const element=container.current;
    const divider=element?parseFloat(getComputedStyle(element).getPropertyValue('--panel-divider-width')):6;
    return Math.max(1,(element?.clientHeight??600)-(divider||6));
  }
  function bounded(value: number) {
    const available = contentHeight();
    const minimum = Math.min(144, available / 3) / available;
    return Math.max(minimum, Math.min(1 - minimum, value));
  }
  function remember(value: number) {
    try { localStorage.setItem(splitPreference, String(value)); } catch { /* Optional preference. */ }
  }
  useLayoutEffect(() => { if (properties.current) properties.current.scrollTop = 0; }, [selectionKey]);
  useEffect(() => {
    const observer = new ResizeObserver(() => setRatio(value => bounded(value)));
    if (container.current) observer.observe(container.current);
    function valueAt(y: number) {
      const start = drag.current!;
      return bounded(start.ratio + (y - start.y) / contentHeight());
    }
    const move = (event: PointerEvent) => {
      if (drag.current?.pointer === event.pointerId) setRatio(valueAt(event.clientY));
    };
    const up = (event: PointerEvent) => {
      if (drag.current?.pointer !== event.pointerId) return;
      const value = valueAt(event.clientY);
      drag.current = null;
      setRatio(value); remember(value);
    };
    const cancel = () => {
      if (drag.current) { setRatio(bounded(drag.current.ratio)); drag.current = null; }
    };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && drag.current) { event.preventDefault(); cancel(); } };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
    window.addEventListener("keydown", key);
    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("keydown", key);
    };
  }, []);
  return <div ref={container} className="inspector-split" style={{gridTemplateRows: `minmax(0, ${ratio}fr) var(--panel-divider-width) minmax(0, ${1-ratio}fr)`}}>
    <div ref={properties} className="inspector-scroll inspector-properties" role="region" aria-label="Properties">{children}</div>
    <div className="inspector-splitter" role="separator" aria-label="Resize properties and layers" aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio*100)} aria-valuetext={`${Math.round(ratio*100)} percent properties`} tabIndex={0}
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.preventDefault(); event.currentTarget.focus();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {pointer: event.pointerId, y: event.clientY, ratio};
      }}
      onLostPointerCapture={() => { if (drag.current) { setRatio(bounded(drag.current.ratio)); drag.current = null; } }}
      onKeyDown={event => {
        const step = 24 / contentHeight();
        const next = event.key === "ArrowUp" ? ratio-step : event.key === "ArrowDown" ? ratio+step : event.key === "Home" ? 0 : event.key === "End" ? 1 : null;
        if (next === null) return;
        event.preventDefault(); event.stopPropagation(); const value=bounded(next); setRatio(value); remember(value);
      }}/>
    <section className="inspector-layers" aria-label="Layers"><div className="layers-heading">Layers</div><div className="inspector-scroll scene-layer-scroll">{lowerPanel}</div></section>
  </div>;
}
