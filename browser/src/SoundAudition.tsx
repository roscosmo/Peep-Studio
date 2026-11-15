import {useEffect,useRef,useState} from 'react';
import {getBrowserSession} from './browserSession';
import {fromBase64} from './runtime';
export function SoundAudition({cue,revision,source:readSource}:{cue:string;revision:number;source?:()=>Promise<{wav_base64:string;volume:number}>}){
 const audio=useRef<AudioContext|null>(null),voice=useRef<AudioBufferSourceNode|null>(null),generation=useRef(0);const [playing,setPlaying]=useState(false),[error,setError]=useState('');
 function stop(){generation.current++;voice.current?.stop();voice.current=null;setPlaying(false);}
 useEffect(()=>{stop();return ()=>{generation.current++;voice.current?.stop();voice.current=null;void audio.current?.close();audio.current=null;};},[cue,revision]);
 async function play(){if(playing){stop();return;}setError('');setPlaying(true);const token=++generation.current;
 try{audio.current??=new AudioContext();const context=audio.current;await context.resume();const result=readSource?await readSource():await getBrowserSession().runtime.rpc('project.audio_audition',{project_revision:revision,cue_id:cue,scope_host:{version:1}}).then(r=>({wav_base64:r.audio.wav_base64,volume:r.cue.volume}));const buffer=await context.decodeAudioData(fromBase64(result.wav_base64).buffer);if(token!==generation.current)return;const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;gain.gain.value=result.volume/255;source.connect(gain).connect(context.destination);voice.current=source;source.onended=()=>{source.disconnect();gain.disconnect();if(token===generation.current){voice.current=null;setPlaying(false);}};source.start();}catch(e){if(token===generation.current){setPlaying(false);setError(String(e));}}}
 return <><button type="button" disabled={!cue} onClick={()=>void play()}>{playing?'Stop sound':'Play sound'}</button>{error&&<p role="alert">{error}</p>}</>;
}
