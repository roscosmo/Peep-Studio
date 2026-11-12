"use strict";
// Isolated canvas fixture. Does not load or drive Studio or any user project.
const {app,BrowserWindow}=require("electron");
const path=require("node:path");
const {prepareMapCanvas,drawNativeMap}=require("../dist-test/browser-model/mapViewport.js");
app.setPath("userData",path.resolve(__dirname,"../dist-test/map-seams-profile"));
app.setPath("crashDumps",path.resolve(__dirname,"../dist-test/map-seams-crashes"));
app.commandLine.appendSwitch("disable-gpu");
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{sandbox:true}});
 await win.loadURL("about:blank");
 const result=await win.webContents.executeJavaScript(`(()=>{
 const prepareMapCanvas=${prepareMapCanvas.toString()};
 const drawNativeMap=${drawNativeMap.toString()};
 let cases=0,maxBuffer=0;
 for(const zoom of [.0625,.25,.75,1,1.25,1.5,2.25])for(const dpr of [1,1.25,2])for(const translucent of [false,true]){
   const out=document.createElement('canvas'),scratch=document.createElement('canvas'),tile=document.createElement('canvas');
   tile.width=tile.height=16;const tc=tile.getContext('2d');tc.fillStyle='#204060';tc.fillRect(0,0,16,16);
   const view={x:7.37,y:9.63,zoom};
   const ctx=prepareMapCanvas(out,700,600,dpr);
   ctx.fillStyle='white';ctx.fillRect(0,0,out.width,out.height);
   drawNativeMap(ctx,scratch,view,dpr,{left:0,top:0,right:70,bottom:66},16,16,(native,l,t,r,b)=>{
     maxBuffer=Math.max(maxBuffer,scratch.width,scratch.height);
     if(native.getTransform().a!==1||native.getTransform().d!==1)throw Error('Tiles scaled before compositing');
     for(let y=t;y<b;y++)for(let x=l;x<r;x++)native.drawImage(tile,x*16,y*16);
     if(translucent){native.fillStyle='#ff000080';for(let y=t;y<b;y++)for(let x=l;x<r;x++)native.fillRect(x*16,y*16,16,16);}
   });
   maxBuffer=Math.max(maxBuffer,scratch.width,scratch.height);
   const pixels=ctx.getImageData(0,0,out.width,out.height).data;
   const x0=Math.ceil(view.x*dpr+3),y0=Math.ceil(view.y*dpr+3);
   const x1=Math.min(out.width-1,Math.floor((view.x+70*16*zoom)*dpr-3));
   const y1=Math.min(out.height-1,Math.floor((view.y+66*16*zoom)*dpr-3));
   const expected=Array.from(pixels.slice((y0*out.width+x0)*4,(y0*out.width+x0)*4+4));
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)for(let c=0;c<4;c++)if(Math.abs(pixels[(y*out.width+x)*4+c]-expected[c])>1)throw Error('Seam at '+[zoom,dpr,translucent,x,y]);
   cases++;
 }
 if(maxBuffer>544)throw Error('Unbounded native buffer');
 return {cases,maxBuffer};
 })()`);
 console.log('Map pixel checks passed:',result);
 win.destroy();app.quit();
}).catch(error=>{console.error(error);app.exit(1);});
