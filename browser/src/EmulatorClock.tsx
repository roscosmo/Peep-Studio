import {useState} from 'react';
import type {Preview} from './preview';

const preference='peep-studio.debug-clock-draft';
export function localClockInput(date:Date){return `${date.getFullYear().toString().padStart(4,'0')}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}T${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}:${String(date.getSeconds()).padStart(2,'0')}`;}
export function clockText(ms:unknown){return typeof ms==='number'&&Number.isFinite(ms)?new Date(Date.UTC(2000,0,1)+ms).toISOString().slice(0,23).replace('T',' '):'Unavailable';}
export function EmulatorClock({preview,running,busy,inputPending=false,apply}:{preview:Preview|null;running:boolean;busy:boolean;inputPending?:boolean;apply:(value:string|null)=>void}){
 const [draft,setDraft]=useState(()=>{try{return localStorage.getItem(preference)??'2000-01-01T00:00:00';}catch{return '2000-01-01T00:00:00';}});
 const [invalid,setInvalid]=useState(false);
 const change=(value:string)=>{setDraft(value);setInvalid(false);try{localStorage.setItem(preference,value);}catch{/* Testing preference only. */}};
 const pending=!!preview?.debugger?.next;
 const reason=!preview?'Start the preview, then Pause to set its clock.':running?'Pause to change the clock.':pending?'Finish the pending response before changing the clock.':inputPending?'Release emulator inputs and step any queued release before changing the clock.':'';
 const disabled=busy||!!reason;
 const committed=preview?.debugger?.committed;
 const current=committed&&Object.hasOwn(committed,'local_ms')?committed.local_ms:preview?.local_time?.milliseconds_since_2000;
 const candidate=preview?.debugger?.pending;
 const submit=()=>{const value=draft.length===16?draft+':00':draft,date=new Date(value+'Z');if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,19)!==value||value<'2000-01-01T00:00:00'||value>'2099-12-31T23:59:59'){setInvalid(true);return;}apply(value);};
 return <section className="emulator-clock" aria-label="PeepOS system time"><h3>PeepOS system time</h3><output aria-label="Current emulated time">{clockText(current)}</output><small>{preview?(running?'Advancing with playback':'Frozen'):'Preview stopped'}</small>{candidate&&Object.hasOwn(candidate,'local_ms')&&candidate.local_ms!==current&&<p>At this step: <output aria-label="Pending emulated time">{clockText(candidate.local_ms)}</output></p>}
 <label>Test date and time<input aria-label="Test date and time" type="datetime-local" step="1" min="2000-01-01T00:00:00" max="2099-12-31T23:59:59" value={draft} disabled={busy||running||pending} onChange={e=>change(e.target.value)}/></label>
 <div className="field-pair"><button aria-label="Use current time" disabled={busy||running||pending} onClick={()=>change(localClockInput(new Date()))}>Use current time</button><button aria-label="Set emulated time" disabled={disabled||!draft} onClick={submit}>Set time</button></div><button aria-label="Set time unavailable" disabled={disabled} onClick={()=>apply(null)}>Time unavailable</button>
 {reason&&<small>{reason}</small>}{invalid&&<p role="alert">Enter a complete date and time.</p>}<small>Setting time skips crossed calendar occurrences. Play through a deadline to test it. The saved field is a testing preference; it is not applied on restart.</small>
 </section>;
}
