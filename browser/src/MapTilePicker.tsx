import {useEffect,useRef,useState} from "react";

type Source={url:string;x?:number;y?:number;width?:number;height?:number};
type Props={columns:number;count:number;tw:number;th:number;zoom:number;stamp:{x:number;y:number;width:number;height:number};single:boolean;sources:Source[];select:(index:number,extend:boolean)=>void};

// Assemble at native resolution once: zoom never splits artwork into independently rounded tiles.
export function MapTilePicker({columns,count,tw,th,zoom,stamp,single,sources,select}:Props){
  const canvas=useRef<HTMLCanvasElement>(null),scroll=useRef<HTMLDivElement>(null);
  const gesture=useRef<{id:number;pan:boolean;x:number;y:number;left:number;top:number}|null>(null);
  const [error,setError]=useState('');
  const signature=JSON.stringify(sources),rows=Math.ceil(count/columns),width=columns*tw,height=rows*th;
  useEffect(()=>{
    let live=true;setError('');
    const entries=JSON.parse(signature) as Source[],cache=new Map<string,Promise<HTMLImageElement>>();
    const load=(url:string)=>{let pending=cache.get(url);if(!pending){pending=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Could not display tilesheet.'));img.src=url;});cache.set(url,pending);}return pending;};
    Promise.all(entries.map(async source=>source.url?await load(source.url):null)).then(images=>{
      if(!live||!canvas.current)return;
      const target=canvas.current;target.width=width;target.height=height;
      const ctx=target.getContext('2d')!;ctx.imageSmoothingEnabled=false;
      images.forEach((img,i)=>{if(!img)return;const s=entries[i];ctx.drawImage(img,s.x??0,s.y??0,s.width??img.width,s.height??img.height,i%columns*tw,Math.floor(i/columns)*th,tw,th);});
    }).catch(e=>{if(live)setError(String(e.message));});
    return()=>{live=false;};
  },[signature,width,height,columns,tw,th]);
  const cw=tw*zoom,ch=th*zoom;
  const finish=(element:HTMLDivElement,id:number)=>{gesture.current=null;if(element.hasPointerCapture(id))element.releasePointerCapture(id);};
  return <>{error&&<p role="alert">{error}</p>}<div className="map-tile-scroll" ref={scroll}
    onPointerDownCapture={e=>{if(e.button!==1)return;e.preventDefault();e.stopPropagation();const el=e.currentTarget;gesture.current={id:e.pointerId,pan:true,x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};el.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{const g=gesture.current;if(!g||g.id!==e.pointerId)return;const el=e.currentTarget;if(g.pan){el.scrollLeft=g.left+g.x-e.clientX;el.scrollTop=g.top+g.y-e.clientY;return;}if(single)return;const r=canvas.current!.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/cw),y=Math.floor((e.clientY-r.top)/ch),i=y*columns+x;if(x>=0&&x<columns&&y>=0&&i<count)select(i,true);}}
    onPointerUp={e=>finish(e.currentTarget,e.pointerId)} onPointerCancel={e=>finish(e.currentTarget,e.pointerId)} onLostPointerCapture={()=>{gesture.current=null;}} onAuxClick={e=>{if(e.button===1)e.preventDefault();}}>
    <div className="map-tiles" style={{width:width*zoom,height:height*zoom}}>
      <canvas ref={canvas} style={{width:width*zoom,height:height*zoom}} aria-hidden="true"/>
      {Array.from({length:count},(_,i)=>{const x=i%columns,y=Math.floor(i/columns),selected=x>=stamp.x&&x<stamp.x+stamp.width&&y>=stamp.y&&y<stamp.y+stamp.height;return <button key={i} aria-label={`Tile ${i+1}`} aria-pressed={selected} style={{left:x*cw,top:y*ch,width:cw,height:ch}}
        onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();select(i,false);const el=scroll.current!;gesture.current={id:e.pointerId,pan:false,x:0,y:0,left:0,top:0};el.setPointerCapture(e.pointerId);}}
        onClick={e=>{if(e.detail===0)select(i,e.shiftKey&&!single);}}/>;})}
      <svg className="tile-grid-overlay" width={width*zoom} height={height*zoom} aria-hidden="true">
        <path d={[...Array.from({length:columns+1},(_,i)=>`M${i*cw} 0V${height*zoom}`),...Array.from({length:rows+1},(_,i)=>`M0 ${i*ch}H${width*zoom}`)].join(' ')} fill="none" stroke="#59776b" strokeOpacity=".35" strokeWidth="1"/>
        <rect x={stamp.x*cw+2} y={stamp.y*ch+2} width={Math.max(0,stamp.width*cw-4)} height={Math.max(0,stamp.height*ch-4)} fill="none" stroke="#102b35" strokeWidth="5"/>
        <rect x={stamp.x*cw+2} y={stamp.y*ch+2} width={Math.max(0,stamp.width*cw-4)} height={Math.max(0,stamp.height*ch-4)} fill="none" stroke="#3bd7ff" strokeWidth="3"/>
      </svg>
    </div>
  </div></>;
}
