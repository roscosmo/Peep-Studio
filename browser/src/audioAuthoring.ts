import type {Command,DocumentResult} from './model';
export type AudioCue={cue_id:string;display_name?:string;asset_ref:string;priority:number;volume:number};
export type AudioAsset={asset_id:string;asset_type:string;source_path:string;source_format:string};
export type AudioSupport={sample_rate_hz:number;maximum_assets:number;maximum_cues:number;maximum_bank_bytes:number;maximum_duration_ms:number|null;asset_commands:string[];cue_commands:string[];audition_operation:string};
export function audioImportCommands(d:DocumentResult,id:string,path:string,name:string,support:AudioSupport):Command[]{
 if(!support.asset_commands.includes('audio_asset.upsert')||!support.cue_commands.includes('audio_cue.upsert'))throw Error('This runtime does not support sound import.');
 if((d.document.audio_assets?.length??0)>=support.maximum_assets||(d.document.audio_cues?.length??0)>=support.maximum_cues)throw Error('The project has reached the sound asset limit.');
 return [{kind:'audio_asset.upsert',audio_asset:{asset_id:id,asset_type:'sampled_sfx',source_path:path,source_format:'wav'}},{kind:'audio_cue.upsert',audio_cue:{cue_id:id,display_name:name.trim()||'Sound',asset_ref:id,priority:96,volume:200}}];
}
export function deleteSound(d:DocumentResult,cue:AudioCue):Command[]{
 const commands:Command[]=[{kind:'audio_cue.delete',cue_id:cue.cue_id}];
 if(!d.document.audio_cues?.some(c=>c.cue_id!==cue.cue_id&&c.asset_ref===cue.asset_ref))commands.push({kind:'audio_asset.delete',asset_id:cue.asset_ref});
 return commands;
}
export function pcmWave(samples:Float32Array,rate:number){
 const bytes=new Uint8Array(44+samples.length*2),v=new DataView(bytes.buffer);const text=(offset:number,s:string)=>{for(let i=0;i<s.length;i++)bytes[offset+i]=s.charCodeAt(i);};
 text(0,'RIFF');v.setUint32(4,bytes.length-8,true);text(8,'WAVE');text(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,samples.length*2,true);
 samples.forEach((x,i)=>v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,x))*(x<0?32768:32767)),true));return bytes;
}
export function trimSamples(buffer:AudioBuffer,start:number,end:number,normalize:boolean,db:number){
 const a=Math.max(0,Math.round(start*buffer.sampleRate/1000)),b=Math.min(buffer.length,Math.round(end*buffer.sampleRate/1000));if(b<=a)throw Error('Choose a non-empty sound range.');
 const samples=new Float32Array(b-a);for(let ch=0;ch<buffer.numberOfChannels;ch++){const input=buffer.getChannelData(ch);for(let i=0;i<samples.length;i++)samples[i]+=input[a+i]/buffer.numberOfChannels;}
 let peak=0;for(const x of samples)peak=Math.max(peak,Math.abs(x));const gain=normalize&&peak?Math.pow(10,db/20)/peak:1;for(let i=0;i<samples.length;i++)samples[i]*=gain;return samples;
}
export function waveformPeaks(buffer:AudioBuffer){const peaks=new Array<number>(600).fill(0),step=buffer.length/600;for(let i=0;i<buffer.length;i++){let x=0;for(let ch=0;ch<buffer.numberOfChannels;ch++)x=Math.max(x,Math.abs(buffer.getChannelData(ch)[i]));const n=Math.min(599,Math.floor(i/step));peaks[n]=Math.max(peaks[n],x);}return peaks;}
