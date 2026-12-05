import {freeEntryPort,portPoint,isStatePort,entrySocket,statePorts} from '../browser/src/stateConnections';
import {readLayout} from '../browser/src/layout';
const box={x:100,y:200,width:300,height:250},check=(v:boolean,m:string)=>{if(!v)throw Error(m);};
for(const point of [{x:240,y:200},{x:400,y:320},{x:250,y:450},{x:100,y:330}]){
 const port=freeEntryPort(point,box),p=portPoint(port,box);
 check(isStatePort(port),'Dynamic port valid');check(Math.hypot(p.x-point.x,p.y-point.y)<3,'Attachment follows border');
 check(JSON.stringify(entrySocket(port,box).center)===JSON.stringify(p),'Wire and handle share position');
 const layout=readLayout({version:1,scenes:{main:{machines:{},states:{},connections:{'entry:main':{target:'idle',port}}}}});
 check(layout.scenes.main.connections?.['entry:main'].port===port,'Saved position roundtrip');
}
const exit={x:250,y:200},p=portPoint(freeEntryPort(exit,box,[exit]),box);
check(Math.hypot(p.x-exit.x,p.y-exit.y)>=18,'Exit clearance');
for(const port of statePorts)check(isStatePort(port.id),'Legacy corner remains valid');
console.log('PASS State border attachment, exit clearance, legacy ports and layout roundtrip');
