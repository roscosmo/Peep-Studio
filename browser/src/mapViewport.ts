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
