import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {FlowCanvas} from '../browser/src/FlowCanvas';
import type {FlowDefinition,Point} from '../browser/src/model';
import type {WireLayout} from '../browser/src/transitionRouting';

const condition=(id:string,yes:string,no:string)=>({node_id:id,kind:'decision',label:id,condition:{binding:{variable_scope:'package',variable_ref:'score'},operator:'eq',value:0},when_true:{label:'True',next:yes},when_false:{label:'False',next:no}});
const fixture={flowchart_id:'merge_flow',display_name:'Merge',parameters:[],outputs:[{output_id:'left',label:'Left'},{output_id:'right',label:'Right'},{output_id:'extra',label:'Extra'}],root:'root',nodes:[condition('root','one','two'),condition('one','old','old'),condition('two','new','new'),condition('three','extra_end','unconnected'),{node_id:'old',kind:'actions',actions:[{kind:'set_variable',value:7}],next:'left_end'},{node_id:'new',kind:'actions',actions:[{kind:'set_variable',value:9}],next:'right_end'},{node_id:'left_end',kind:'return',output_ref:'left'},{node_id:'right_end',kind:'return',output_ref:'right'},{node_id:'extra_end',kind:'return',output_ref:'extra'}]} as FlowDefinition;
export function mountFixture(){
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:99999;background:white;padding:20px';document.body.append(host);
 function Fixture(){const [def,setDef]=useState(fixture),[positions,setPositions]=useState<Record<string,Point>>({root:{x:40,y:60},one:{x:220,y:80},two:{x:220,y:230},three:{x:30,y:330},'join:old':{x:470,y:120},'join:new':{x:470,y:280}}),[routes,setRoutes]=useState<Record<string,WireLayout>>({});
  (window as unknown as {fixtureFlow:FlowDefinition;fixtureReset:()=>void}).fixtureFlow=def;
  (window as unknown as {fixtureReset:()=>void}).fixtureReset=()=>{setDef(structuredClone(fixture));setPositions({root:{x:40,y:60},one:{x:220,y:80},two:{x:220,y:230},three:{x:30,y:330},'join:old':{x:470,y:120},'join:new':{x:470,y:280}});setRoutes({});};
  return <FlowCanvas feedback={message=>{(window as unknown as {fixtureError:string}).fixtureError=message;}} definition={def} positions={positions} routes={routes} select={()=>{}} change={(next,_s,extra,wires)=>{setDef(next);if(extra)setPositions(old=>({...old,...Object.fromEntries(Object.entries(extra).map(([id,point])=>[id.replace(/^join\./,'join:').replace(/^join-direction\./,'join-direction:'),point]))}));if(wires)setRoutes(old=>({...old,...wires}));}} move={(id,point)=>setPositions(old=>({...old,[id.replace(/^join\./,'join:').replace(/^join-direction\./,'join-direction:')]:point}))} place={()=>{}} commitRoute={(id,wire)=>setRoutes(old=>({...old,[id]:wire}))}/>;
 }
 createRoot(host).render(<Fixture/>);
}
