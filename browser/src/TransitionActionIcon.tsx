import {Compass,GitBranch,Network,Hourglass,RotateCcw,X,Volume2,Eye,Move,Image,Play,ExternalLink,LogOut,Route} from "lucide-react";
// Match the desktop SceneInspection action symbols. Keep browser actions independent of desktop code.
export function TransitionActionIcon({kind}:{kind:string}){
 if(kind==='studio.unconfigured')return <span>?</span>;
 if(['set_variable','property.set','property.add','input.apply'].includes(kind))return <span>Xy</span>;
 const Icon=kind==='facing.set'?Compass:kind==='run_flowchart'?GitBranch:
 ['studio.group','send_event','send_input','emit_output'].includes(kind)?Network:
 kind==='start_timer'?Hourglass:kind==='restart_timer'?RotateCcw:kind==='cancel_timer'?X:
 kind==='play_sfx'?Volume2:
 ['set_element_visibility','object.set_visibility'].includes(kind)?Eye:
 ['set_element_position','object.set_position','object.move_by','destination.move'].includes(kind)?Move:
 ['set_element_frame','object.set_frame','object.clear_frame'].includes(kind)?Image:
 kind==='set_element_waiting_animation'?Play:
 kind==='transition_scene'?ExternalLink:kind==='exit_to_shell'?LogOut:Route;
 return <Icon size={16} aria-hidden="true"/>;
}
