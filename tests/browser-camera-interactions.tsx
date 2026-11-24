// Mounted component fixture; never opens or edits a user's Studio project.
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {MapWorkspace} from "../browser/src/MapWorkspace";
import type {DocumentResult} from "../browser/src/model";
export async function cameraInteractionCheck(input:DocumentResult,png:string){
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;width:1300px;height:700px;background:white';document.body.append(host);
 host.innerHTML='<style>.map-stage{position:relative;width:950px;height:650px}.map-stage>canvas{position:absolute;inset:0}.map-object,.map-camera{position:absolute}.map-camera{border:2px solid cyan;z-index:3}.palette{position:absolute;left:0;top:0}.palette img{width:32px}.canvas-options,.canvas-zoom{position:absolute;right:0}.map-camera span{position:absolute;bottom:100%}</style>';
 const mount=document.createElement('div'),inspector=document.createElement('div');inspector.style.cssText='position:absolute;left:960px;top:0;width:320px';host.append(mount,inspector);
 let deferred=false,finish:((ok:boolean)=>void)|undefined;
 const commands:any[]=[];const root=createRoot(mount);const memory={world:{view:{x:100,y:70,zoom:1}}};
 function Fixture(){const [doc,setDoc]=useState(input),[selected,select]=useState(false);
 return <MapWorkspace doc={doc} sceneId="main" focusCamera={selected} focusToken={selected} selectCamera={()=>select(true)} names={{}} chosen="world" choose={()=>select(false)} chooseScene={()=>{}} openScene={()=>{}} showInspector={()=>{}} inspector={inspector} commit={async build=>{const next=await build(doc);commands.push(...next);if(deferred&&!await new Promise<boolean>(resolve=>{finish=resolve;}))return false;const copy=structuredClone(doc);for(const c of next){if(c.kind==='scene.map.attach')(copy.document.scenes[0].world as any).map=c.map;else if(c.kind==='scene.entity.set'){const entity=(copy.document.scenes[0].world as any).entities.find((o:any)=>o.entity_id===c.entity_id);Object.assign(entity,c.changes);}else throw Error('Unexpected UI command');}setDoc(copy);return true;}} rename={()=>{}} readImage={async()=>`data:image/png;base64,${png}`} writeImage={async()=>''} memory={memory} busy={false} artworkSources={{}}/>;
 }
 const tick=()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
 const find=(selector:string)=>{const e=host.querySelector<HTMLElement>(selector);if(!e)throw Error('Missing control '+selector);return e;};
 const click=async(selector:string)=>{find(selector).click();await tick();};
 const change=async(selector:string,value:string)=>{const e=find(selector) as HTMLSelectElement;e.value=value;e.dispatchEvent(new Event('change',{bubbles:true}));await tick();};
 try{root.render(<Fixture/>);await tick();await click('.map-palette button[aria-label="Camera"]');
 if(commands.length)throw Error('Selecting camera authored source');find('.map-camera');
 await change('select[aria-label="Camera mode"]','follow');await click('[aria-label="Pick camera target on map"]');
 const object=find('.map-object');object.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:1,clientX:430,clientY:320}));await tick();
 if(commands.at(-1)?.map.camera.target_ref!==(input.document.scenes[0].world as any).entities[0].entity_id)throw Error('Eyedropper failed');
 await change('select[aria-label="Camera mode"]','manual');const box=find('.map-camera');box.setPointerCapture=()=>{};box.releasePointerCapture=()=>{};
 const before=commands.length;for(const [type,x,y] of [['pointerdown',300,200],['pointermove',324,216],['pointerup',324,216]] as const)box.dispatchEvent(new PointerEvent(type,{bubbles:true,button:0,pointerId:2,clientX:x,clientY:y}));await tick();
 if(commands.length!==before+1)throw Error('Camera drag must make one transaction');
 if(commands.at(-1).map.camera.position.x!==352||commands.at(-1).map.camera.position.y!==264)throw Error('Camera drag used wrong coordinates: '+JSON.stringify(commands.at(-1).map.camera));

 const pointer=(element:HTMLElement,type:string,x:number,y:number)=>element.dispatchEvent(new PointerEvent(type,{bubbles:true,button:0,pointerId:2,clientX:x,clientY:y}));
 // Slow transaction: release must retain the drop position, success must not add the delta twice.
 deferred=true;let viewport=find('.map-camera'),left=parseFloat(viewport.style.left);
 viewport.setPointerCapture=()=>{};viewport.releasePointerCapture=()=>{};
 pointer(viewport,'pointerdown',300,200);pointer(viewport,'pointermove',320,200);await tick();pointer(viewport,'pointerup',320,200);await tick();
 if(parseFloat(viewport.style.left)!==left+20)throw Error('Camera snapped back while pending');
 finish!(true);await tick();if(parseFloat(viewport.style.left)!==left+20)throw Error('Camera jumped on acknowledgement');
 left=parseFloat(viewport.style.left);pointer(viewport,'pointerdown',300,200);pointer(viewport,'pointerup',320,200);await tick();finish!(false);await tick();
 if(parseFloat(viewport.style.left)!==left)throw Error('Failed camera edit did not roll back');
 // Visibility is selection-independent and does not author source.
 deferred=false;const beforeToggle=commands.length;
 await click('[aria-label="Select"]');if(find('.map-camera').style.pointerEvents!=='none')throw Error('Passive camera intercepts selection');
 await click('button[aria-label="Camera"]:not(.map-palette button)');if(host.querySelector('.map-camera'))throw Error('Viewport toggle did not hide');
 await click('button[aria-label="Camera"]:not(.map-palette button)');find('.map-camera');if(commands.length!==beforeToggle)throw Error('Viewport visibility authored source');
 await click('[aria-label="Objects"]');await click('[aria-label="Select"]');
 const actor=find('.map-object'),stage=find('.map-stage');stage.setPointerCapture=()=>{};stage.hasPointerCapture=()=>false;
 const actorLeft=parseFloat(actor.style.left),actorTop=parseFloat(actor.style.top);deferred=true;
 pointer(actor,'pointerdown',actorLeft+4,actorTop+4);pointer(stage,'pointermove',actorLeft+20,actorTop+4);await tick();pointer(stage,'pointerup',actorLeft+20,actorTop+4);await tick();
 if(parseFloat(actor.style.left)!==actorLeft+16)throw Error('Object snapped back while pending');
 finish!(true);await tick();if(parseFloat(actor.style.left)!==actorLeft+16)throw Error('Object jumped on acknowledgement');
 pointer(actor,'pointerdown',actorLeft+20,actorTop+4);pointer(stage,'pointerup',actorLeft+36,actorTop+4);await tick();finish!(false);await tick();
 if(parseFloat(actor.style.left)!==actorLeft+16)throw Error('Failed object edit did not roll back');
 return {selectedWithoutEdit:true,picked:true,dragged:true,delayedDrops:true,failedDrops:true,visibilityToggle:true,commands:commands.length};
 }finally{root.unmount();host.remove();}
}
