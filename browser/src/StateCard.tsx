import {useDashMotion} from './GraphRoutePaint';
import {freeEntryPort,portPoint,type StatePort} from './stateConnections';
import {joystickSectorClip} from './joystickArtwork';
import {toolIcon} from './WorkspaceControls';
import { Fragment, useId, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Handle, Position, useUpdateNodeInternals, useConnection } from "@xyflow/react";
import { Plus } from "lucide-react";
import {
  controlWidth,
  routeControl,
  cardHeight,
  controls,
  outputPoint,
  rowRoutes,
  roundedPath,
  statePorts,
  STATE_WIDTH,
  type CardRoute,
} from "./stateConnections";
import "./StateCard.css";
export type StateCardData = {
  eightWay?:boolean;
  freeEntries?:StatePort[];
  previewEntry?:(entry:string,point:{x:number;y:number}|null)=>void;
  moveEntry?:(entry:string,point:{x:number;y:number})=>void;
  visibleRouteIds?:string[];
  label: string;
  routes: CardRoute[];
  connectedEntries?: string[];
  active?: boolean;
  paused?: boolean;
  editable?: boolean;
  selectedRoute?: string;
  selectedRouteIds?: string[];
  add: (source?: string) => void;
  selectRoute: (id: string, additive?: boolean) => void;
};
const side = {
  top: Position.Top,
  bottom: Position.Bottom,
  left: Position.Left,
  right: Position.Right,
};
function StateInputStem({route,source,selected,path,select}:{route:string;source:string;selected:boolean;path:string;select:(additive:boolean)=>void}){
  const motion=useDashMotion(selected,1);
  return <><path ref={motion} data-stem-route={route} data-stem-source={source} className={selected?'chosen':undefined} d={path} fill="none"/><path className="peep-stem-hit nodrag nopan" data-stem-hit={route} d={path} fill="none" onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();select(e.shiftKey||e.ctrlKey||e.metaKey);}}/></>;
}
export function StateCard({
  id,
  data,
  selected,
}: {
  id: string;
  data: StateCardData;
  selected?: boolean;
}) {
  const inputMaskId='input-mask-'+useId().replace(/:/g,'');
  const unavailable=(source:string)=>!data.eightWay&&source.startsWith('JOY_')&&source.slice(4).includes('_');
  const visible=(routeId:string)=>{const route=data.routes.find(r=>r.id===routeId);return (!data.visibleRouteIds||data.visibleRouteIds.includes(routeId))&&!(route&&unavailable(route.source)&&routeId.startsWith('draft:'));};
  const visibleRoutes=data.routes.filter(r=>visible(r.id));
  const height = cardHeight(data.routes),
    rows = rowRoutes(data.routes);
  const update = useUpdateNodeInternals();
  const cardRef=useRef<HTMLDivElement>(null),connection=useConnection();
  const [borderPreview,setBorderPreview]=useState<{x:number;y:number;side:keyof typeof side}|null>(null);
  useEffect(()=>{
    if(!connection.inProgress){setBorderPreview(null);return;}
    const track=(event:MouseEvent|TouchEvent)=>{
      const rect=cardRef.current?.getBoundingClientRect(),client='touches' in event?event.touches[0]:event;if(!rect||!client)return;
      const box={x:0,y:0,width:STATE_WIDTH,height},point={x:(client.clientX-rect.left)*STATE_WIDTH/rect.width,y:(client.clientY-rect.top)*height/rect.height};
      const port=freeEntryPort(point,box,data.routes.map(r=>outputPoint(r.id,data.routes,box))),p=portPoint(port,box);
      setBorderPreview(Math.hypot(p.x-point.x,p.y-point.y)<=12*STATE_WIDTH/rect.width?{...p,side:port.split(':')[1] as keyof typeof side}:null);
    };
    window.addEventListener('mousemove',track,true);window.addEventListener('touchmove',track,{capture:true,passive:true});
    return()=>{window.removeEventListener('mousemove',track,true);window.removeEventListener('touchmove',track,true);};
  },[connection.inProgress,height,data.routes]);
  useLayoutEffect(()=>{update(id);},[id,borderPreview?.x,borderPreview?.y,borderPreview?.side,update]);

  useEffect(() => {
    update(id);
  }, [
    id,
    height,
    data.visibleRouteIds?.join('|'),
    data.freeEntries?.join('|'),
    data.routes.map((r) => r.id + ":" + r.source + ":" + r.event).join("|"),
    update,
  ]);
  const chosen=(id:string)=>data.selectedRoute===id||!!data.selectedRouteIds?.includes(id);

  const box = { x: 0, y: 0, width: STATE_WIDTH, height };
  // Absolute children start inside the 3px border. Place socket centres on
  // the border stroke itself, accounting for both sides of the border box.
  const outputSocket=(routeId:string)=>{
    const p=outputPoint(routeId,data.routes,box);
    return {...p,x:p.side==='left'?-1.5:p.side==='right'?STATE_WIDTH-4.5:p.x,
      y:p.side==='top'?-1.5:p.side==='bottom'?height-4.5:p.y};
  };
  const dragCleanup=useRef<()=>void>(()=>{});
  useEffect(()=>()=>dragCleanup.current(),[]);
  const entryDrag=(entry:string)=>({
    onPointerDown:(e:React.PointerEvent<HTMLElement>)=>{
      if(!data.editable)return;e.preventDefault();e.stopPropagation();dragCleanup.current();
      const element=e.currentTarget,card=element.closest('.peep-state')!,originalStyle=element.getAttribute('style');
      const move=(event:PointerEvent)=>{
        const rect=card.getBoundingClientRect(),box={x:0,y:0,width:STATE_WIDTH,height},point={x:(event.clientX-rect.left)*STATE_WIDTH/rect.width,y:(event.clientY-rect.top)*height/rect.height};
        const p=portPoint(freeEntryPort(point,box,data.routes.map(r=>outputPoint(r.id,data.routes,box))),box);
        Object.assign(element.style,{left:p.x+'px',top:p.y+'px',right:'auto',bottom:'auto',transform:'translate(-50%,-50%)'});
        data.previewEntry?.(entry,{x:event.clientX,y:event.clientY});
      };
      const cleanup=()=>{window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',cancel,true);window.removeEventListener('blur',cancel);};
      const cancel=()=>{cleanup();if(originalStyle===null)element.removeAttribute('style');else element.setAttribute('style',originalStyle);data.previewEntry?.(entry,null);};
      const up=(event:PointerEvent)=>{cleanup();data.moveEntry?.(entry,{x:event.clientX,y:event.clientY});};
      dragCleanup.current=cleanup;
      window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',cancel,true);window.addEventListener('blur',cancel);
    }
  });
  return (
    <div
      ref={cardRef}
      className={`peep-state ${selected ? "selected" : ""} ${data.active ? "runtime-active" : ""}`}
      style={{ height }}
      aria-label={data.label}
      aria-current={data.active ? "step" : undefined}
    >
      {[
        "entry-top-left",
        "entry-top-right",
        "entry-bottom-left",
        "entry-bottom-right",
      ].filter(c=>data.connectedEntries?.includes(c)).map((c) => (
        <span
          key={c}
          title="Drag entry along the State border" {...entryDrag(c)} className={`state-entry-zone nodrag nopan ${c} ${data.connectedEntries?.includes(c) ? "connected" : ""}`}
        />
      ))}
      {borderPreview&&<Handle id={'entry-border:'+borderPreview.side} type="target" isConnectableStart={false} position={side[borderPreview.side]} isConnectable={data.editable} className="state-border-cursor" aria-label={`${data.label} entry at cursor`} style={{left:borderPreview.x,top:borderPreview.y}}/>}
      {statePorts.map((p) => (
        <Handle
          key={p.id}
          id={p.id}
          type="target" isConnectableStart={false}
          position={side[p.side]}
          isConnectable={data.editable&&!connection.inProgress}
          className="peep-entry nodrag nopan"
          {...entryDrag(p.corner)}
          aria-label={`${data.label} ${p.corner.replace("entry-", "")} entry (${p.side})`}
          style={{
            left: p.corner.includes("right") ? STATE_WIDTH + p.x : p.x,
            top: p.corner.includes("bottom") ? height + p.y : p.y,
          }}
        />
      ))}
      {data.freeEntries?.map(port=>{const point=portPoint(port,{x:0,y:0,width:STATE_WIDTH,height}),entrySide=port.split(':')[1] as keyof typeof side;return <Fragment key={port}><span className="state-free-entry-grip nodrag nopan" title="Drag entry along the State border" style={{left:point.x,top:point.y}} {...entryDrag(port)}/><Handle key={port} id={port} type="target" isConnectableStart={false} position={side[entrySide]} isConnectable={data.editable} className="peep-entry free-state-entry nodrag nopan" {...entryDrag(port)} aria-label={`${data.label} border entry`} style={{left:point.x,top:point.y}}/></Fragment>;})}
      <svg
        className="peep-stems"
        style={{width:STATE_WIDTH,height}}
        viewBox={`0 0 ${STATE_WIDTH} ${height}`}
        aria-hidden="true"
      >
        <defs><filter id={inputMaskId} colorInterpolationFilters="sRGB"><feFlood floodColor="var(--state-card-background)"/><feComposite in2="SourceAlpha" operator="in"/></filter><filter id={inputMaskId+'-badge'} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="1" result="badgeAlpha"/><feFlood floodColor="var(--state-card-background)"/><feComposite in2="badgeAlpha" operator="in"/></filter></defs>
        {visibleRoutes.map((r) => {
          const c=routeControl(r,visibleRoutes);
          if(!c)return null;
          if (!r||!visible(r.id)) return null;
          const p = outputSocket(r.id);
          const cy=c.y<0?height+c.y:c.y;
          // Offset sockets turn outside the button cluster, never through a neighbour.
          const points=p.side==='bottom'&&p.x!==c.x
            ? [{x:c.x,y:cy},{x:p.x,y:cy},p]
            : p.side==='left'&&p.y!==cy
              ? [{x:c.x,y:cy},{x:c.x,y:p.y},p]
              : [{x:c.x,y:cy},p];
          return <StateInputStem key={r.id} route={r.id} source={c.source} selected={chosen(r.id)} path={roundedPath(points,6)} select={additive=>data.selectRoute(r.id,additive)}/>;
        })}
      </svg>
      <strong className="peep-state-name">{data.label}</strong>
      {data.active && (
        <span className="peep-state-runtime">
          {data.paused ? "Paused" : "Active"}
        </span>
      )}
      {controls.map(c => {
          const existing=visibleRoutes.filter(r=>r.source===c.source);
          if(!existing.length)return null;
          return (
            <button
              key={c.source}
              data-input-source={c.source}
              data-input-unavailable={unavailable(c.source)}
              aria-pressed={existing.some(r=>chosen(r.id))}
              className={`peep-input nodrag nopan ${c.source.startsWith("JOY") ? "direction" : ""} ${existing.some((r) => !r.id.startsWith("draft:")) ? "authored" : ""} ${existing.some((r) => chosen(r.id)) ? "chosen" : ""}`}
              style={{
                left: c.x,
                top: c.y < 0 ? height + c.y : c.y,
                width: controlWidth(c.source),
              }}
              disabled={!data.editable && !existing.length}
              title={
                existing.length
                  ? existing.map((r) => r.label).join(" / ")
                  : `Add ${c.source.replace("BUTTON_", "").replace("JOY_", "")} trigger`
              }
              aria-label={
                existing.length
                  ? existing.map((r) => r.label).join(" / ")
                  : `Add ${c.source} trigger`
              }
              onClick={(e) => {
                e.stopPropagation();
                if (existing.length) data.selectRoute(existing[0].id,e.shiftKey||e.ctrlKey||e.metaKey);
                else data.add(c.source);
              }}
            >
              {c.source.startsWith('JOY_')?(()=>{
                const eightWay=!!data.eightWay||unavailable(c.source);
                const angle=['RIGHT','DOWN_RIGHT','DOWN','DOWN_LEFT','LEFT','UP_LEFT','UP','UP_RIGHT'].indexOf(c.source.slice(4))*Math.PI/4,half=eightWay?Math.PI/8:Math.PI/4;
                const points=[8,50].flatMap(radius=>Array.from({length:33},(_,i)=>{const a=angle-half+2*half*i/32;return {x:50+Math.cos(a)*radius,y:50+Math.sin(a)*radius};}));
                const left=Math.min(...points.map(p=>p.x))-2,top=Math.min(...points.map(p=>p.y))-2,right=Math.max(...points.map(p=>p.x))+2,bottom=Math.max(...points.map(p=>p.y))+2;
                return <>{[true,false].map(mask=><svg key={String(mask)} className={mask?"peep-input-mask":"peep-input-artwork"} style={mask?{filter:`url(#${inputMaskId})`}:undefined} viewBox={`${left} ${top} ${right-left} ${bottom-top}`} aria-hidden="true"><image href={toolIcon(eightWay?'joystick_8_direction':'joystick_4_direction')} width="100" height="100" style={{clipPath:joystickSectorClip(c.source,eightWay)}}/></svg>)}</>;
              })():<><img className="peep-input-mask" style={{filter:`url(#${inputMaskId})`}} src={toolIcon(c.source.toLowerCase())} alt="" draggable={false}/><img className="peep-input-artwork" src={toolIcon(c.source.toLowerCase())} alt="" draggable={false}/></>}

            </button>
          );
        })}
      {rows.map((r, i) => visible(r.id)&&(
        <button
          key={r.id}
          aria-pressed={chosen(r.id)}
          className={`peep-trigger nodrag nopan ${chosen(r.id) ? "chosen" : ""}`}
          style={{ top: 80 + i * 48 }}
          onClick={(e) => {
            e.stopPropagation();
            data.selectRoute(r.id,e.shiftKey||e.ctrlKey||e.metaKey);
          }}
        >
          {r.label}
          {r.status && <small>{r.status}</small>}
        </button>
      ))}
      {data.routes.filter(r=>visible(r.id)).map((r) => {
        const p = outputSocket(r.id);
        const control=routeControl(r,data.routes);
        const gestureIcon=toolIcon('input_'+(r.event==='short_press'?'short':r.event==='hold'?'long':r.event==='release'?'release':r.event==='repeat'?'repeat':'press'));
        const badge=control?{left:control.x+controlWidth(control.source)*.35,top:(control.y<0?height+control.y:control.y)+9.8}:undefined;
        return (
          <Fragment key={r.id}>
          <Handle
            id={r.id}
            type="source"
            position={side[p.side]}
            isConnectable={data.editable}
            onClick={e=>{e.stopPropagation();data.selectRoute(r.id,e.shiftKey||e.ctrlKey||e.metaKey);}}
            className={`peep-output ${routeControl(r,data.routes)?"gesture-socket":""} ${r.id.startsWith("draft:") ? "inactive" : "active"} ${r.unfinished ? "unfinished" : ""} ${chosen(r.id) ? "chosen" : ""}`}
            aria-label={`${data.label}: ${r.label} output`}
            title={r.label}
            style={{ left: p.x, top: p.y }}
          />          {routeControl(r,data.routes)&&<button className={`peep-gesture-exit nodrag nopan ${chosen(r.id)?'chosen':''} side-${p.side}`} data-input-unused={r.id.startsWith('draft:')} data-input-unavailable={unavailable(r.source)} style={badge} title={r.label+(unavailable(r.source)?' · Unavailable in four-way mode':'')} aria-label={`${r.label} gesture`} aria-pressed={chosen(r.id)} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();data.selectRoute(r.id,e.shiftKey||e.ctrlKey||e.metaKey);}}><img className="peep-gesture-mask" style={{filter:`url(#${inputMaskId}-badge)`}} src={gestureIcon} alt="" draggable={false}/><img className="peep-gesture-artwork" src={gestureIcon} alt="" draggable={false}/></button>}
          </Fragment>
        );
      })}
      <button
        className="peep-add nodrag nopan"
        style={{ top: 80 + rows.length * 48 }}
        disabled={!data.editable}
        onClick={(e) => {
          e.stopPropagation();
          data.add();
        }}
      >
        <Plus size={13} /> Add trigger
      </button>
    </div>
  );
}
