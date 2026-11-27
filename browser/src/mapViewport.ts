import type {MapAsset} from './mapAuthoring';
// Coalesce view/render work without dropping the latest pointer position.
export function frameQueue(request:(callback:()=>void)=>number,cancel:(id:number)=>void) {
  let handle:number|null=null,latest:(()=>void)|null=null;
  return {
    schedule(work:()=>void) {
      latest=work;
      if(handle!==null)return;
      handle=request(()=>{handle=null;const run=latest;latest=null;run?.();});
    },
    cancel() {if(handle!==null)cancel(handle);handle=null;latest=null;},
  };
}
export function prepareMapCanvas(canvas:HTMLCanvasElement,width:number,height:number,dpr:number) {
  const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(height*dpr));
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  const context=canvas.getContext("2d")!;
  context.setTransform(1,0,0,1,0,0);
  context.clearRect(0,0,w,h);
  return context;
}

// Composite tiles at native resolution before scaling. Bounded regions include a
// halo for filtering; integer device-pixel clips partition their shared edges.
export function drawNativeMap(
  target:CanvasRenderingContext2D, scratch:HTMLCanvasElement,
  view:{x:number;y:number;zoom:number}, dpr:number,
  bounds:{left:number;top:number;right:number;bottom:number},
  tileWidth:number,tileHeight:number,
  paint:(context:CanvasRenderingContext2D,left:number,top:number,right:number,bottom:number)=>void,
) {
  const stepX=Math.max(1,Math.floor(512/tileWidth)),stepY=Math.max(1,Math.floor(512/tileHeight));
  const scale=dpr*view.zoom,offsetX=dpr*view.x,offsetY=dpr*view.y;
  for(let top=bounds.top;top<bounds.bottom;top+=stepY)for(let left=bounds.left;left<bounds.right;left+=stepX){
    const right=Math.min(bounds.right,left+stepX),bottom=Math.min(bounds.bottom,top+stepY);
    const l=Math.max(bounds.left,left-1),t=Math.max(bounds.top,top-1);
    const r=Math.min(bounds.right,right+1),b=Math.min(bounds.bottom,bottom+1);
    const ctx=prepareMapCanvas(scratch,(r-l)*tileWidth,(b-t)*tileHeight,1);
    ctx.imageSmoothingEnabled=false;
    ctx.setTransform(1,0,0,1,-l*tileWidth,-t*tileHeight);
    paint(ctx,l,t,r,b);
    const x=Math.round(offsetX+left*tileWidth*scale),y=Math.round(offsetY+top*tileHeight*scale);
    const endX=Math.round(offsetX+right*tileWidth*scale),endY=Math.round(offsetY+bottom*tileHeight*scale);
    target.save();
    target.setTransform(1,0,0,1,0,0);
    target.beginPath();target.rect(x,y,endX-x,endY-y);target.clip();
    target.imageSmoothingEnabled=view.zoom<1;
    target.drawImage(scratch,offsetX+l*tileWidth*scale,offsetY+t*tileHeight*scale,scratch.width*scale,scratch.height*scale);
    target.restore();
  }
}

export function paintMapTile(ctx:CanvasRenderingContext2D,s:MapAsset['snapshot'],images:Record<string,CanvasImageSource>,tile:number,x:number,y:number){
 if(!tile)return;
 const sheet=s.tilesets.find(t=>tile>=t.firstgid&&tile<t.firstgid+t.tilecount);if(!sheet)return;
 const image=images[sheet.image],index=tile-sheet.firstgid;if(!image)return;
 ctx.drawImage(image,(sheet.margin??0)+(index%sheet.columns)*(sheet.tilewidth+(sheet.spacing??0)),(sheet.margin??0)+Math.floor(index/sheet.columns)*(sheet.tileheight+(sheet.spacing??0)),sheet.tilewidth,sheet.tileheight,x,y,s.tilewidth,s.tileheight);
}
