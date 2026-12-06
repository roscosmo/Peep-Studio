import {useEffect} from 'react';

const threshold=5,pixelsPerStep=4;
type Drag={input:HTMLInputElement;pointer:number;x:number;y:number;original:string;start:number;step:number;min:number;max:number;active:boolean;preview:string};
const bound=(value:string,fallback:number)=>value.trim()!==''&&Number.isFinite(Number(value))?Number(value):fallback;
/** Remove floating point noise without discarding a field's decimal step. */
function valueAt(d:Drag,x:number){
 const distance=x-d.x,steps=Math.sign(distance)*Math.trunc(Math.max(0,Math.abs(distance)-threshold)/pixelsPerStep);
 const value=Math.max(d.min,Math.min(d.max,d.start+steps*d.step));
 return String(Number(value.toPrecision(15)));
}

/** Delegated pointer editing for existing native number inputs. Preview locally;
 * send the field's normal input/change/blur sequence once, on release. */
export function StudioNumberScrub(){
 useEffect(()=>{
  let drag:Drag|null=null,suppressClick=false,clickTimer:number|undefined;
  const write=(input:HTMLInputElement,value:string)=>Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,value);
  const clear=(d:Drag)=>{document.body.classList.remove('studio-number-scrubbing');if(d.input.hasPointerCapture(d.pointer))d.input.releasePointerCapture(d.pointer);};
  const cancel=()=>{if(!drag)return;const d=drag;drag=null;if(d.active&&d.input.isConnected&&d.input.value===d.preview)write(d.input,d.original);clear(d);};
  const down=(e:PointerEvent)=>{
   if(drag)cancel();
   if(e.button!==0||!e.isPrimary||e.ctrlKey||e.metaKey||e.altKey||e.detail>1)return;
   const input=e.target;if(!(input instanceof HTMLInputElement)||input.type!=='number'||input.disabled||input.readOnly||input.matches(':disabled')||input.dataset.numberScrub==='off')return;
   const rect=input.getBoundingClientRect(),style=getComputedStyle(input),rtl=style.direction==='rtl',stepperWidth=20+parseFloat(rtl?style.paddingLeft:style.paddingRight);
   // Leave the native stepper fully native (including press-and-hold repeat).
   if(rtl?e.clientX<rect.left+stepperWidth:e.clientX>rect.right-stepperWidth)return;
   const min=bound(input.min,-Infinity),max=bound(input.max,Infinity),step=bound(input.step,1);
   if(min>max)return;
   drag={input,pointer:e.pointerId,x:e.clientX,y:e.clientY,original:input.value,start:Number.isFinite(input.valueAsNumber)?input.valueAsNumber:Number.isFinite(min)?min:0,step:step>0?step:1,min,max,active:false,preview:input.value};
  };
  const move=(e:PointerEvent)=>{
   const d=drag;if(!d||e.pointerId!==d.pointer)return;
   if(!d.input.isConnected||d.input.disabled||d.input.readOnly||d.input.matches(':disabled')||d.input.value!==d.preview){cancel();return;}
   if(!d.active){
    if(Math.abs(e.clientY-d.y)>threshold&&Math.abs(e.clientY-d.y)>Math.abs(e.clientX-d.x)){cancel();return;}
    if(Math.abs(e.clientX-d.x)<=threshold)return;
    d.active=true;document.body.classList.add('studio-number-scrubbing');
    // Keep dragging outside the field; synthetic regression pointers have no capture.
    try{d.input.setPointerCapture(e.pointerId);}catch{}
   }
   e.preventDefault();e.stopImmediatePropagation();
   d.preview=valueAt(d,e.clientX);write(d.input,d.preview);
  };
  const up=(e:PointerEvent)=>{
   const d=drag;if(!d||e.pointerId!==d.pointer)return;
   if(e.type==='pointercancel'){cancel();return;}
   if(!d.active){drag=null;return;}
   if(!d.input.isConnected||d.input.disabled||d.input.readOnly||d.input.matches(':disabled')||d.input.value!==d.preview){cancel();return;}
   e.preventDefault();e.stopImmediatePropagation();drag=null;clear(d);suppressClick=true;
   window.clearTimeout(clickTimer);clickTimer=window.setTimeout(()=>{suppressClick=false;},0);
   // A clamped/no-op drag must not create a history entry or reformat the value.
   if(Number(d.preview)===d.start){write(d.input,d.original);return;}
   d.input.dispatchEvent(new Event('input',{bubbles:true}));
   d.input.dispatchEvent(new Event('change',{bubbles:true}));
   d.input.blur();
  };
  const click=(e:MouseEvent)=>{if(suppressClick){suppressClick=false;e.preventDefault();e.stopImmediatePropagation();}};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&drag?.active){e.preventDefault();e.stopImmediatePropagation();cancel();}};
  const visibility=()=>{if(document.hidden)cancel();};
  const blur=(e:FocusEvent)=>{if(e.target===drag?.input)cancel();};
  document.addEventListener('pointerdown',down,true);window.addEventListener('pointermove',move,{capture:true,passive:false});window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',up,true);window.addEventListener('blur',cancel);document.addEventListener('focusout',blur,true);document.addEventListener('keydown',key,true);document.addEventListener('click',click,true);document.addEventListener('visibilitychange',visibility);
  return()=>{cancel();window.clearTimeout(clickTimer);document.removeEventListener('pointerdown',down,true);window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',up,true);window.removeEventListener('blur',cancel);document.removeEventListener('focusout',blur,true);document.removeEventListener('keydown',key,true);document.removeEventListener('click',click,true);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 return null;
}
