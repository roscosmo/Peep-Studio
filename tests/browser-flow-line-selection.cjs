'use strict';
// Select an actual visible segment with pointer input, avoiding nodes and arrows.
module.exports=async function(w,id){
 const p=await w.webContents.executeJavaScript(`(()=>{const segments=[...document.querySelectorAll('[data-flow-segment="'+${JSON.stringify(id)}+'"]')].sort((a,b)=>b.getTotalLength()-a.getTotalLength());for(const e of segments)for(const t of [.5,.25,.75]){const q=e.getPointAtLength(e.getTotalLength()*t),p=new DOMPoint(q.x,q.y).matrixTransform(e.getScreenCTM()),hit=document.elementFromPoint(p.x,p.y)?.closest('[data-flow-segment],[data-flow-edge]');if(hit?.getAttribute('data-flow-segment')===${JSON.stringify(id)}||hit?.getAttribute('data-flow-edge')===${JSON.stringify(id)})return {x:Math.round(p.x),y:Math.round(p.y)};}return null;})()`);
 if(!p)throw Error('No visible transition segment: '+id);
 w.webContents.sendInputEvent({type:'mouseMove',...p});w.webContents.sendInputEvent({type:'mouseDown',...p,button:'left',clickCount:1});w.webContents.sendInputEvent({type:'mouseUp',...p,button:'left',clickCount:1});
 await new Promise(resolve=>setTimeout(resolve,180));
};
