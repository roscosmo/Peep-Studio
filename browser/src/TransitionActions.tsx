import {toolIcon} from './WorkspaceControls';
export function TransitionActions({labels,move,busy=false}:{labels:string[];move:(index:number,direction:-1|1)=>void;busy?:boolean}){
 return <div className="transition-actions"><h3>Actions</h3>{labels.length?<ol>{labels.map((label,index)=><li key={index}><img src={toolIcon('action')} alt=""/><span>{label}</span>{([-1,1] as const).map(direction=>{const name=direction===-1?'earlier':'later';return <button key={direction} title={`Move action ${name}`} aria-label={`Move action ${index+1} ${name}`} disabled={busy||(direction===-1?index===0:index===labels.length-1)} onClick={()=>move(index,direction)}><img src={toolIcon('action_'+name)} alt=""/></button>;})}</li>)}</ol>:<p>No actions on this transition.</p>}</div>;
}
