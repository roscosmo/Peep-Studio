import {NodeResizer,useViewport} from '@xyflow/react';
import type {ComponentProps,CSSProperties,PointerEvent} from 'react';

/** Invisible screen-sized grips; the panel border itself supplies hover feedback. */
export function PanelResizer(props:ComponentProps<typeof NodeResizer>){
 const {zoom}=useViewport();
 const style={'--panel-resize-hit':`${10/zoom}px`,'--panel-resize-corner':`${18/zoom}px`,'--panel-resize-cue':`${36/zoom}px`,'--panel-resize-stroke':`${3/zoom}px`} as CSSProperties;
 function hover(e:PointerEvent<HTMLDivElement>){
  const grip=(e.target as Element).closest<HTMLElement>('.panel-resize-edge');if(!grip)return;
  const rect=grip.getBoundingClientRect(),vertical=grip.classList.contains('left')||grip.classList.contains('right');
  grip.style.setProperty('--panel-resize-hover',`${(vertical?e.clientY-rect.top:e.clientX-rect.left)/zoom}px`);
 }
 return <div className="panel-resize-controls" onPointerMove={hover}><NodeResizer {...props} autoScale={false} handleClassName="panel-resize-corner" lineClassName="panel-resize-edge" handleStyle={style} lineStyle={style}/></div>;
}
