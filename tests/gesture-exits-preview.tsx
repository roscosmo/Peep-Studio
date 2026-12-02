import '@xyflow/react/dist/style.css';
import React from 'react';
import {createRoot} from 'react-dom/client';
import {ReactFlowProvider} from '@xyflow/react';
import {StateCard} from '../browser/src/StateCard';
import '../browser/src/StateCard.css';
const sources=['BUTTON_L','BUTTON_R','BUTTON_A','BUTTON_B'];
const events=['press','short_press','hold','release','repeat'];
const routes=sources.flatMap(source=>events.map(event=>({id:source+':'+event,source,event,label:source+' '+event,status:'',unfinished:false})));
const root=createRoot(document.getElementById('root')!);
let visible=routes.map(r=>r.id);
function render(){root.render(<ReactFlowProvider><div style={{padding:100,background:'#edf2ee',minHeight:500}}><StateCard id="state" data={{label:'Idle',routes,visibleRouteIds:visible,editable:true,add:()=>{},selectRoute:(id,additive)=>{(window as any).gestureSelection={id,additive};}}}/></div></ReactFlowProvider>);}
(window as any).showGestures=(ids:string[])=>{visible=ids;render();};render();
