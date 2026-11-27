import {useEffect,useMemo,useRef,useState} from 'react';
import type {DocumentResult,Scene} from './model';
import {mapPlacementInput,paintMapPlacement} from './mapPlacement';
import {resourcePath} from './mapAuthoring';
import {frameURL} from './VisualWorkspace';
import {diagnostics} from './diagnostics';
export function MapPlacementBackground({doc,scene,projectKey,readImage,status}:{doc:DocumentResult;scene:Scene;projectKey:string;readImage:(path:string)=>Promise<string>;status:(message:string)=>void}){
 const input=useMemo(()=>{try{return {value:mapPlacementInput(doc,scene),error:''};}catch(e){return {value:null,error:(e as Error).message};}},[doc.document,scene]);
 // Exclude screen-space artwork, selection, zoom and drag state from this identity.
 const key=useMemo(()=>JSON.stringify([projectKey,input]),[projectKey,input]);
 const latest=useRef({input,readImage,status});latest.current={input,readImage,status};
 const cache=useRef(new Map<string,{promise:Promise<HTMLImageElement>;bytes:number}>());
 const [frame,setFrame]=useState({key:'',url:''});
 useEffect(()=>{let live=true;const {input,readImage,status}=latest.current;
  const image=(id:string,source:()=>Promise<string>|string)=>{
   let entry=cache.current.get(id);if(entry){cache.current.delete(id);cache.current.set(id,entry);return entry.promise;}
   const record={promise:null as unknown as Promise<HTMLImageElement>,bytes:0};
   record.promise=Promise.resolve().then(source).then(url=>new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>{record.bytes=image.naturalWidth*image.naturalHeight*4;let bytes=[...cache.current.values()].reduce((sum,item)=>sum+item.bytes,0);while(cache.current.size>32||bytes>32*1024*1024){const first=cache.current.keys().next().value!;bytes-=cache.current.get(first)!.bytes;cache.current.delete(first);}diagnostics.gauge('placement.mapImageBytes',bytes);resolve(image);};image.onerror=()=>{cache.current.delete(id);reject(Error('Could not read map artwork.'));};image.src=url;}));
   cache.current.set(id,record);while(cache.current.size>32)cache.current.delete(cache.current.keys().next().value!);diagnostics.count('placement.mapImageDecodes');return record.promise;
  };
  if(!input.value){status(input.error);setFrame({key,url:''});return;}
  status('Loading map…');const value=input.value;
  void (async()=>{const tiles=Object.fromEntries(await Promise.all(value.map.snapshot.tilesets.map(async tile=>[tile.image,await image(projectKey+':'+resourcePath(value.map.source_path,tile.image),()=>readImage(resourcePath(value.map.source_path,tile.image)))] as const)));
   const frames=Object.fromEntries(await Promise.all(value.visuals.map(async visual=>[visual.frame.frame_id,await image(projectKey+':frame:'+JSON.stringify(visual.frame),()=>frameURL(visual.frame))] as const)));
   if(!live)return;const canvas=document.createElement('canvas'),scratch=document.createElement('canvas');
   diagnostics.measure('placement.mapPaint',()=>paintMapPlacement(canvas,scratch,value,tiles,frames));diagnostics.count('placement.mapPaints');const url=canvas.toDataURL();canvas.width=canvas.height=scratch.width=scratch.height=1;
   if(live){setFrame({key,url});status(value.warnings.join(' '));}
  })().catch(e=>{if(live){setFrame({key,url:''});status((e as Error).message);}});
  return()=>{live=false;};
 },[key]);
 useEffect(()=>()=>{cache.current.clear();diagnostics.gauge('placement.mapImageBytes',0);},[]);
 return frame.key===key&&frame.url?<image className="placement-map-image" href={frame.url} x={0} y={0} width={168} height={144} pointerEvents="none"/>:null;
}
