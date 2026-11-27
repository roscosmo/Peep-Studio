import { useEffect, useRef, useState } from "react";
import { List, Map as MapIcon, Play, Pause, Square } from "lucide-react";
import type { Preview } from "./preview";
import { fromBase64 } from "./runtime";
import "./EmulatorDock.css";
import {diagnostics} from './diagnostics';

type Panel = {floating:boolean;x:number;y:number;width:number;height:number};
const panelKey="peep-studio.emulator-panel";
function constrain(p:Panel):Panel{
 const width=Math.min(Math.max(260,p.width),window.innerWidth),height=Math.min(Math.max(320,p.height),Math.max(100,window.innerHeight-76));
 return {...p,width,height,x:Math.max(0,Math.min(p.x,window.innerWidth-width)),y:Math.max(76,Math.min(p.y,window.innerHeight-height))};
}
function readPanel():Panel{
 const fallback={floating:false,x:340,y:100,width:340,height:480};
 try{const p=JSON.parse(localStorage.getItem(panelKey)??'null');if(p&&typeof p.floating==='boolean'&&['x','y','width','height'].every(k=>Number.isFinite(p[k])))return constrain(p);}catch{}
 return constrain(fallback);
}
type Status = {
  mode: "idle" | "running" | "paused" | "stopped" | "error";
  reason: string;
};
type Props = {
  liveMap:boolean;
  toggleLiveMap:()=>void;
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
  const image=useRef<ImageData|null>(null);
  const f=preview?.framebuffer;
  useEffect(() => {
    if (!f || !canvas.current) return;
    diagnostics.measure('ui.framebuffer.decodeAndDraw',()=>{
    if(!canvas.current)return;
    const context = canvas.current.getContext("2d")!;
    if(canvas.current.width!==f.width)canvas.current.width=f.width;
    if(canvas.current.height!==f.height)canvas.current.height=f.height;
    const bytes = fromBase64(f.data_base64);
    if(!image.current||image.current.width!==f.width||image.current.height!==f.height){image.current=context.createImageData(f.width,f.height);diagnostics.count('framebuffer.pixelAllocations');}
    const pixels=image.current;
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
    diagnostics.count('framebuffer.devicePaints');
    });
  }, [f?.data_base64,f?.width,f?.height,f?.row_stride_bytes]);
  return (
    <canvas ref={canvas} className="device-frame" aria-label="Device preview" />
  );
}

/** Presentation only. The page-owned PreviewHost keeps running when this hides. */
export function EmulatorDock(props: Props) {
  const [panel,setPanel]=useState(readPanel);
  const drag=useRef<{x:number;y:number;panel:Panel;edge:string}|null>(null);
  useEffect(()=>{try{localStorage.setItem(panelKey,JSON.stringify(panel));}catch{}},[panel]);
  useEffect(()=>{const resize=()=>setPanel(p=>constrain(p));window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[]);
  function begin(event:React.PointerEvent<HTMLElement>,edge:string){
    if(event.button!==0||!panel.floating)return;
    event.preventDefault();event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);
    drag.current={x:event.clientX,y:event.clientY,panel,edge};
  }
  function move(event:React.PointerEvent<HTMLElement>){
    const d=drag.current;if(!d)return;const dx=event.clientX-d.x,dy=event.clientY-d.y,p={...d.panel};
    if(d.edge==='move'){p.x+=dx;p.y+=dy;}else{
      if(d.edge.includes('e'))p.width+=dx;if(d.edge.includes('s'))p.height+=dy;
      if(d.edge.includes('w')){p.width=Math.max(260,p.width-dx);p.x=d.panel.x+d.panel.width-p.width;}
      if(d.edge.includes('n')){p.height=Math.max(320,p.height-dy);p.y=d.panel.y+d.panel.height-p.height;}
    }
    setPanel(constrain(p));
  }
  const end=()=>{drag.current=null;};
  const [showStates, setShowStates] = useState(false);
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
      className={`device-dock ${panel.floating?"device-floating":""}`}
      style={panel.floating?{left:panel.x,top:panel.y,width:panel.width,height:panel.height}:undefined}
      id="device-emulator"
      aria-label="Device emulator"
    >
      <header className="device-panel-header" onPointerDown={e=>{if(!(e.target as HTMLElement).closest('button'))begin(e,'move');}} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        <div className="device-header-playback">
          <button title={props.running?'Pause':paused?'Resume':'Run'} aria-label={props.running?'Pause':paused?'Resume':'Run'} disabled={props.busy||!props.canRun} onClick={props.running?props.pause:props.run}>{props.running?<Pause size={16}/>:<Play size={16}/>}</button>
          <button title="Stop" aria-label="Stop" disabled={props.busy||(!props.running&&!paused)} onClick={props.stop}><Square size={16}/></button>
        </div>
        <span className="device-header-drag"/>
        <button title="Live map" aria-label="Live map" aria-pressed={props.liveMap} onClick={props.toggleLiveMap}><MapIcon size={16}/></button>
        <button title="Active States" aria-label="Active States" aria-expanded={showStates} onClick={()=>setShowStates(!showStates)}><List size={16}/></button>
        <button onClick={()=>setPanel(p=>constrain({...p,floating:!p.floating}))}>{panel.floating?'Dock':'Float'}</button>
      </header>
      {panel.floating&&['n','s','e','w','ne','nw','se','sw'].map(edge=><div key={edge} className={`device-resize device-resize-${edge}`} onPointerDown={e=>begin(e,edge)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}/>)}
      <div className="device-panel-content">
      <div className="device-screen">
        {props.preview?.framebuffer ? (
          <Frame preview={props.preview} />
        ) : (
          <div className="device-placeholder">Stopped</div>
        )}
      </div>
      <div className="device-controls device-input-strip">
        <div className="device-directions">
          {input("JOY_UP","↑","direction-up")}{input("JOY_LEFT","←","direction-left")}{input("JOY_RIGHT","→","direction-right")}{input("JOY_DOWN","↓","direction-down")}
        </div>
        <div className="device-center">{input("BUTTON_START","START","start")}</div>
        <div className="device-buttons">
          {input("BUTTON_L","L","shoulder left")}{input("BUTTON_R","R","shoulder right")}{input("BUTTON_B","B","face")}{input("BUTTON_A","A","face")}
        </div>
      </div>
      {props.status.mode==='error'&&<div className="device-status" role="alert">{props.status.reason==='Cannot run'?<button onClick={props.showProblems}>Cannot run · {props.problemCount??0} problems</button>:props.status.reason}</div>}
      {showStates&&<div className="device-state-details"><dl>{props.states.map(state=><div key={state.id}><dt>{state.machine}</dt><dd>{state.state}</dd></div>)}</dl></div>}
      </div>
    </section>
  );
}
