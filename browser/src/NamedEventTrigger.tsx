import {useState} from 'react';
import {graphCommand,nextId,type Scene,type Command} from './model';
export function addNamedEventTrigger(scene:Scene,stateId:string,eventId:string,name:string):Command[]{
 const graph=structuredClone(scene.machine_logic),owner=graph.machines.find(m=>m.states.includes(stateId));
 if(!owner)throw Error('Assign this State to a machine before adding an event receiver.');
 const events=graph.events as {event_id:string;display_name?:string}[];
 const label=name.trim();
 if(!eventId&&!label)throw Error('Name the event.');
 if(eventId&&!events.some(e=>e.event_id===eventId))throw Error('This event no longer exists.');
 const existing=events.find(e=>(e.display_name??e.event_id).toLowerCase()===label.toLowerCase());
 const id=eventId||existing?.event_id||nextId('event',events.map(e=>e.event_id));
 if(graph.routes.some(r=>r.machine_ref===owner.machine_id&&r.event_ref===id&&r.from_states.includes(stateId)))throw Error('This State already receives that event.');
 if(!events.some(e=>e.event_id===id))events.push({event_id:id,display_name:label});
 graph.routes.push({route_id:nextId('response',graph.routes.map(r=>r.route_id)),machine_ref:owner.machine_id,event_ref:id,from_states:[stateId],trigger_scope:'state',response:{root:'unconnected',nodes:[{node_id:'destination',kind:'return'}]}});
 return [graphCommand(scene,graph)];
}
export function NamedEventTrigger({scene,stateId,busy,edit,done}:{scene:Scene;stateId:string;busy:boolean;edit:(build:(s:Scene)=>Command[],after:()=>void)=>void;done:()=>void}){
 const [event,setEvent]=useState(''),[name,setName]=useState('');
 return <details><summary>Named event</summary><label>Event<select aria-label="Named event" value={event} disabled={busy} onChange={e=>setEvent(e.target.value)}><option value="">New event</option>{(scene.machine_logic.events as {event_id:string;display_name?:string}[]).map(e=><option key={e.event_id} value={e.event_id}>{e.display_name??e.event_id}</option>)}</select></label>{!event&&<label>Name<input aria-label="New event name" value={name} maxLength={96} onChange={e=>setName(e.target.value)}/></label>}<button disabled={busy||(!event&&!name.trim())} onClick={()=>edit(s=>addNamedEventTrigger(s,stateId,event,name),done)}>Add event trigger</button></details>;
}
