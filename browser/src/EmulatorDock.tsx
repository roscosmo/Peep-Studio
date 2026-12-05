import {createPortal} from 'react-dom';
import {DeviceControls} from './DeviceControls';
import {joystickSectorClip,joystickDirectionAtPoint} from './joystickArtwork';
import {toolIcon} from './WorkspaceControls';
import {eightWay} from './inputPolicy';
import { useEffect, useRef, useState } from "react";

import type { Preview } from "./preview";
import { fromBase64 } from "./runtime";
import "./EmulatorDock.css";
import {diagnostics} from './diagnostics';
import type {DebugMode} from './debugger';
import type {DocumentResult} from './model';
import {paintDebugVisual} from './debugVisual';
import {mapBinding,resourcePath} from './mapAuthoring';
import {useDebugPresentationClock} from './debugPresentation';

type Panel = {floating:boolean;x:number;y:number;width:number;height:number};
const panelKey="peep-studio.emulator-panel";
const minimumPanel={width:180,height:220};
function constrain(p:Panel):Panel{
 const width=Math.min(Math.max(minimumPanel.width,p.width),window.innerWidth),height=Math.max(minimumPanel.height,Math.ceil((width-12)*144/168)+Math.ceil(Math.min(280,width-12)*.55)+58);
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
  sceneId?:string;
  document?:DocumentResult|null;
  readImage?:(path:string)=>Promise<string>;
  problemCount?:number;
  showProblems?:()=>void;
  preview: Preview | null;
  status: Status;
  running: boolean;
  busy: boolean;
  canRun: boolean;
  run: () => void;
  pause: () => void;
  pauseNext: () => void;
  pauseNextArmed:boolean;
  stop: () => void;
  hide: () => void;
  joystick?:(source:string|null)=>void;
  input: (source: string, down: boolean) => void;
  held: (source: string) => boolean;
  releaseInputs: () => void;
  debugStep?:(mode:DebugMode)=>void;
  debugInputReady?:boolean;
  debugReleasePending?:boolean;
};

function Frame({ preview,document:doc,readImage }: Pick<Props,'preview'|'document'|'readImage'>) {
  const elapsed=useDebugPresentationClock(doc,preview),clockKey=JSON.stringify([...elapsed]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const image=useRef<ImageData|null>(null);
  const tileCache=useRef(new Map<string,Promise<HTMLImageElement>>());
  useEffect(()=>{tileCache.current.clear();},[doc?.project_revision]);
  const f=preview?.framebuffer;
  useEffect(() => {
    let live=true;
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
    // Prepare map artwork at debugger startup, before a short effect's clock starts.
    if(doc&&preview?.debugger){
      const scene=doc.document.scenes.find(s=>s.scene_id===preview.scene?.scene_id)!;
      const map=doc.document.map_assets?.find(m=>m.asset_id===mapBinding(scene)?.asset_ref);
      void (async()=>{
        const tiles:Record<string,HTMLImageElement>={};
        for(const tile of map?.snapshot.tilesets??[]){
          const path=resourcePath(map!.source_path,tile.image);let promise=tileCache.current.get(path);
          if(!promise){if(!readImage)return;promise=readImage(path).then(url=>new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Debug artwork unavailable'));image.src=url;}));tileCache.current.set(path,promise);if(tileCache.current.size>32)tileCache.current.delete(tileCache.current.keys().next().value!);}
          tiles[tile.image]=await promise;
        }
        if(!live||!canvas.current)return;
        paintDebugVisual(canvas.current,doc,preview,tiles,elapsed);
      })().catch(()=>{if(live)diagnostics.count('debug.visualPreviewFailures');});
    }
    return()=>{live=false;};
  }, [f?.data_base64,f?.width,f?.height,f?.row_stride_bytes,preview?.debugger,doc,clockKey]);
  return (
    <canvas ref={canvas} className="device-frame" aria-label="Device preview" />
  );
}

/** Presentation only. The page-owned PreviewHost keeps running when this hides. */
export function EmulatorDock(props: Props) {
  const [showDebug,setShowDebug]=useState(false);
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
      if(d.edge.includes('e'))p.width+=dx;if(d.edge.includes('s')&&!d.edge.includes('e')&&!d.edge.includes('w'))p.width+=dy*168/144;
      if(d.edge.includes('w')){p.width=Math.max(minimumPanel.width,p.width-dx);p.x=d.panel.x+d.panel.width-p.width;}
      if(d.edge.includes('n')){if(!d.edge.includes('e')&&!d.edge.includes('w'))p.width=Math.max(minimumPanel.width,p.width-dy*168/144);p.height=constrain(p).height;p.y=d.panel.y+d.panel.height-p.height;}
    }
    setPanel(constrain(p));
  }
  const end=()=>{drag.current=null;};
  const release = useRef(props.releaseInputs);
  release.current = props.releaseInputs;
  useEffect(() => () => release.current(), []);
  const stick=useRef<string|null>(null);
  const inputPointers=useRef(new Map<string,number>());
  const inputKeys=useRef(new Set<string>());
  useEffect(()=>{const clear=()=>{inputPointers.current.clear();inputKeys.current.clear();stick.current=null;};window.addEventListener('blur',clear);return()=>window.removeEventListener('blur',clear);},[]);
  useEffect(()=>{if(!props.preview||(stick.current&&!props.held(stick.current)))stick.current=null;});
  const neutralProfile=props.preview?.joystick_input?.profile==='neutral_gesture_v1';
  function changeStick(source:string|null){if(stick.current===source)return;stick.current=source;props.joystick?.(source);}
  function input(source: string, label: string, className: string) {
    const up = () => {
      if(source.startsWith("JOY_")&&neutralProfile){changeStick(null);return;}
      if (props.held(source)) props.input(source, false);
    };
    const pointerKey=source.startsWith('JOY_')?'joystick':source;
    const endPointer=(event:React.PointerEvent<HTMLButtonElement>)=>{
      if(inputPointers.current.get(pointerKey)!==event.pointerId)return;
      inputPointers.current.delete(pointerKey);up();
    };
    return (
      <button
        key={source}
        className={`device-input ${className}`}
        style={source.startsWith("JOY_")?{clipPath:joystickSectorClip(source,diagonals)}:undefined}
        aria-pressed={props.held(source)}
        disabled={!props.running&&!(props.debugInputReady&&!props.busy)&&!props.held(source)}
        aria-label={
          source.startsWith("JOY_")
            ? `Joystick ${source.slice(4).toLowerCase()}`
            : `Button ${label}`
        }
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          if(inputPointers.current.has(pointerKey))return;
          event.preventDefault();
          inputPointers.current.set(pointerKey,event.pointerId);
          event.currentTarget.setPointerCapture(event.pointerId);
          if(source.startsWith("JOY_")&&neutralProfile)changeStick(source);else props.input(source, true);
        }}
        onPointerMove={event=>{
          if(!neutralProfile||!source.startsWith('JOY_')||inputPointers.current.get(pointerKey)!==event.pointerId)return;
          const box=event.currentTarget.parentElement!.getBoundingClientRect();
          changeStick(joystickDirectionAtPoint(event.clientX,event.clientY,box,diagonals));
        }}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
        onBlur={()=>{if(inputKeys.current.delete(source))up();}}
        onKeyDown={(event) => {
          if (event.key !== " " && event.key !== "Enter") return;
          event.preventDefault();
          if (!event.repeat) {
            inputKeys.current.add(source);
            if(source.startsWith("JOY_")&&neutralProfile)changeStick(source);else props.input(source, true);
          }
        }}
        onKeyUp={(event) => {
          if (event.key === " " || event.key === "Enter") {event.preventDefault();inputKeys.current.delete(source);up();}
        }}
      >
        <img src={toolIcon(source.startsWith('JOY_')?(diagonals?'joystick_8_direction':'joystick_4_direction'):source.toLowerCase())} alt="" draggable={false}/>
      </button>
    );
  }
  const directionScene=props.document?.document.scenes.find(s=>s.scene_id===(props.preview?.scene?.scene_id??props.sceneId));
  const diagonals=eightWay(directionScene);
  const paused = props.status.mode === "paused";
  const pending=!!props.preview?.debugger?.next||props.debugReleasePending;
  const active=props.running||props.pauseNextArmed;
  const playLabel=active?'Pause':'Play';
  const content = (
    <section
      className={`device-dock ${panel.floating?"device-floating":""}`}
      style={{backgroundImage:`url("${import.meta.env.BASE_URL}emulator_bg.png")`,...(panel.floating?{left:panel.x,top:panel.y,width:panel.width,height:panel.height}:{})}}
      id="device-emulator"
      aria-label="Device emulator"
    >
      <header className="device-panel-header" onPointerDown={e=>{if(!(e.target as HTMLElement).closest('button'))begin(e,'move');}} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        <div className="device-header-playback">
          <button title={playLabel} aria-label={playLabel} disabled={props.busy||!props.canRun} onClick={active?props.pause:props.run}>{<img src={toolIcon(active?"emulator_pause":"emulator_play")} alt=""/>}</button>

          <button title="Stop" aria-label="Stop" disabled={props.busy||(!props.running&&!paused)} onClick={props.stop}><img src={toolIcon("emulator_stop")} alt=""/></button>
        </div>
        <button title="Debug controls" aria-label="Debug controls" aria-expanded={showDebug} aria-pressed={showDebug} onClick={()=>setShowDebug(v=>!v)}><img src={toolIcon("debug")} alt=""/></button>
        <span className="device-header-drag" role="status" title={props.pauseNextArmed?'Running until next trigger':props.running?'Playing':paused?'Paused · time frozen':'Stopped'}>{props.pauseNextArmed?'Armed':props.running?'Playing':paused?'Paused':'Stopped'}</span>
        <div className="device-header-window-controls">
        <button title={panel.floating?'Dock emulator':'Float emulator'} aria-label={panel.floating?'Dock emulator':'Float emulator'} onClick={()=>setPanel(p=>constrain({...p,floating:!p.floating}))}><img src={toolIcon(panel.floating?'emulator_redock':'emulator_undock')} alt=""/></button>
        <button title="Close emulator" aria-label="Close emulator" onClick={props.hide}><img src={toolIcon("emulator_close")} alt=""/></button>
        </div>
        {showDebug&&<div className="device-header-debug">          <button title="Run until the next input or timer trigger" aria-label="Pause next" aria-pressed={props.pauseNextArmed} disabled={props.busy||!props.preview||!!pending||props.pauseNextArmed} onClick={props.pauseNext}><img src={toolIcon("emulator_pause_next_trigger")} alt=""/></button>
          <button title={pending?'Step one logic operation':props.preview?'No pending logic to step':'Pause at Scene entry'} aria-label="Logic step" disabled={!props.debugStep||props.busy||props.running||!props.canRun||(!!props.preview&&!pending)} onClick={()=>props.debugStep?.('logic')}><img src={toolIcon("emulator_step_logic")} alt=""/></button>
          <button title="Step to the next State boundary" aria-label="State step" disabled={!props.debugStep||props.busy||props.running||!pending} onClick={()=>props.debugStep?.('state')}><img src={toolIcon("emulator_step_state")} alt=""/></button>
        </div>}
      </header>
      {panel.floating&&['n','s','e','w','ne','nw','se','sw'].map(edge=><div key={edge} className={`device-resize device-resize-${edge}`} onPointerDown={e=>begin(e,edge)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}/>)}
      <div className="device-panel-content">
      <div className="device-screen">
        {(active || paused) && props.preview?.framebuffer ? (
          <Frame preview={props.preview} document={props.document} readImage={props.readImage} />
        ) : (
          <img className="device-frame device-bootscreen" src={`${import.meta.env.BASE_URL}peepshow-bootscreen.png`} alt="Peepshow bootscreen" />
        )}
      </div>
      <DeviceControls diagonals={diagonals} input={input} artwork />
      {props.status.mode==='error'&&<div className="device-status" role="alert">{props.status.reason==='Cannot run'?<button onClick={props.showProblems}>Cannot run · {props.problemCount??0} problems</button>:props.status.reason}</div>}
      </div>
    </section>
  );
  return panel.floating?createPortal(content,document.body):content;
}
