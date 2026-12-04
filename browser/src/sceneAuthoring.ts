import type {Command,DocumentResult,Scene,Point,Logic} from './model';
import {defaultSceneExitPoint,freeSceneExitPoint} from './sceneExits';
export type SceneOverview={positions:Record<string,Point>;ports:Record<string,Point>};
/** Resolve editor focus only; never choose or change the package entry. */
export function editingSceneId(doc:DocumentResult|null,requested:string):string{return doc?.document.scenes.find(s=>s.scene_id===requested)?.scene_id??doc?.document.scenes[0]?.scene_id??'';}
export const emptySceneLogic=():Logic=>({model:'scene_machines_v1',seed:1,machines:[],routes:[],events:[],input_receivers:{},timer_receivers:{}});
/** View-only fallback. Never persisted merely because a Scene is selected. */
export function sceneEditingView(scene:Scene):Scene{return scene.machine_logic?scene:{...scene,machine_logic:emptySceneLogic()};}
export function newSceneCommand():Command{return {kind:'scene.add',display_name:'New Scene',scene_schema_version:2};}
export function deleteSceneCommand(doc:DocumentResult,id:string):Command{
 if(!doc.document.scenes.some(s=>s.scene_id===id))throw Error('Choose an existing Scene to delete.');
 return {kind:'scene.delete',scene_id:id};
}
/** Author-approved New Scene default. Never use this to repair loaded source. */
export function newSceneFoundation(scene:Scene):Command[]{
 if(scene.states.length||scene.machine_logic?.machines.length)throw Error('The new Scene already contains logic.');
 return [
  {kind:'scene.set_joystick_profile',scene_id:scene.scene_id,joystick_profile:'neutral_gesture_v1'},
  {kind:'state.add',scene_id:scene.scene_id,state:{state_id:'start',display_name:'Start',object_overrides:[]}},
  {kind:'scene.machine.set',scene_id:scene.scene_id,machine:{machine_id:'main',display_name:'Main',states:['start'],entry_state:'start',variable_writes:[],object_writes:[]}},
 ];
}
export function renameScene(scene:Scene,name:string):Command{
 const display_name=name.trim();if(!display_name||display_name.length>96)throw Error('Scene name must contain 1–96 characters.');
 return {kind:'scene.rename',scene_id:scene.scene_id,display_name};
}
export function setPackageEntry(doc:DocumentResult,id:string):Command{
 if(!doc.document.scenes.some(s=>s.scene_id===id))throw Error('Choose an existing Scene for package entry.');
 return {kind:'project.set_entry_scene',scene_id:id};
}
export function addedScene(before:DocumentResult,after:DocumentResult):Scene{
 const ids=new Set(before.document.scenes.map(s=>s.scene_id));
 const fresh=after.document.scenes.filter(s=>!ids.has(s.scene_id));
 if(fresh.length!==1)throw Error('Scene creation returned an unexpected result. Inspect the project before retrying.');
 return fresh[0];
}
export function scenePosition(overview:SceneOverview|undefined,id:string,index:number):Point{return overview?.positions[id]??{x:320+(index%3)*480,y:80+Math.floor(index/3)*380};}
export function readSceneOverview(source:unknown):SceneOverview{
 const value=source as SceneOverview;if(!value||typeof value!=='object'||!value.positions||!value.ports)throw Error('Invalid Scene overview layout.');
 const result:SceneOverview={positions:{},ports:{}};
 for(const field of ['positions','ports'] as const)for(const [id,p] of Object.entries(value[field])){
  if(id==='__proto__'||id.length>512||!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>100000||Math.abs(p.y)>100000)throw Error('Invalid Scene overview position.');
  if(field==='ports'&&(p.x<0||p.x>1||p.y<0||p.y>1||(p.x!==0&&p.x!==1&&p.y!==0&&p.y!==1)))throw Error('Scene socket must stay on its boundary.');
  result[field][id]={x:p.x,y:p.y};
 }return result;
}

export type SceneLink={id:string;source:string;target:string;label:string};
/** Only authored exits/transitions appear; never synthesize gameplay connections. */
export function sceneLinks(doc:DocumentResult):SceneLink[]{
 const result:SceneLink[]=[];
 for(const s of doc.document.scenes){
  const exits=(s.scene_exits??[]) as {scene_exit_id:string;display_name:string;target_scene:string}[];
  for(const e of exits)result.push({id:`exit:${s.scene_id}:${e.scene_exit_id}`,source:s.scene_id,target:e.target_scene,label:e.display_name});
  for(const r of s.machine_logic?.routes??[])for(const n of r.response?.nodes??[]){
   if(n.kind!=='return'||typeof n.target_scene!=='string'||n.scene_exit_ref)continue;
   result.push({id:`response:${s.scene_id}:${r.route_id}:${n.node_id}`,source:s.scene_id,target:n.target_scene,label:s.input_actions.find(i=>i.action_id===r.event_ref)?.logical_source.replace('BUTTON_','')??r.event_ref});
  }
 }return result;
}
/** Keep existing endpoints still when neighbouring exits are added or removed. */
export function maintainScenePorts(overview:SceneOverview|undefined,before:DocumentResult,after:DocumentResult):SceneOverview|undefined{
 const previous=sceneLinks(before),next=sceneLinks(after);
 if(!overview&&!previous.length&&!next.length)return undefined;
 const ports={...overview?.ports};
 for(const scene of before.document.scenes)previous.filter(e=>e.source===scene.scene_id).forEach((e,i)=>{ports[scene.scene_id+':'+e.id]??=defaultSceneExitPoint(i);});
 for(const scene of after.document.scenes){
  const links=next.filter(e=>e.source===scene.scene_id),occupied=[ports[scene.scene_id+':entry']??{x:0,y:.5},...links.flatMap(e=>ports[scene.scene_id+':'+e.id]?[ports[scene.scene_id+':'+e.id]]:[])];
  links.forEach((e,i)=>{const key=scene.scene_id+':'+e.id;if(ports[key])return;const point=defaultSceneExitPoint(i),p=occupied.some(q=>Math.hypot(q.x-point.x,q.y-point.y)<.08)?freeSceneExitPoint(occupied)??point:point;ports[key]=p;occupied.push(p);});
 }
 const valid=new Set([...after.document.scenes.map(s=>s.scene_id+':entry'),...next.map(e=>e.source+':'+e.id)]);
 return {positions:{...overview?.positions},ports:Object.fromEntries(Object.entries(ports).filter(([key])=>valid.has(key)))};
}
