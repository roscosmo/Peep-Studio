import {addNamedEventTrigger} from '../browser/src/NamedEventTrigger';
import {BrowserRuntime} from '../browser/src/runtime';
import {PreviewHost} from '../browser/src/preview';
import {addTrigger,type DocumentResult} from '../browser/src/model';
export async function api166Input(expectedApi=168){
 const runtime=new BrowserRuntime(),host=new PreviewHost(runtime),checks:string[]=[];
 const check=(v:unknown,m:string)=>{if(!v)throw Error(m);checks.push(m);};
 try{
 const hello=await runtime.initialize();check(hello.service_api_version===expectedApi,'Running worker API'+expectedApi);
 const {root}=await runtime.transport<{root:string}>('project.allocate');let doc=await runtime.rpc<DocumentResult>('project.create',{path:root,execution_semantics:'terminal_order_v1'});
 const apply=async(commands:unknown[])=>doc=await runtime.rpc<DocumentResult>('project.apply_commands',{project_revision:doc.project_revision,commands});
 const originalProfile=doc.document.scenes[0].joystick_profile;
 await apply([{kind:'scene.set_joystick_policy',scene_id:'main',joystick_policy:'four_way'},{kind:'scene.set_joystick_profile',scene_id:'main',joystick_profile:'neutral_gesture_v1'}]);
 doc=await runtime.rpc<DocumentResult>('project.undo',{project_revision:doc.project_revision});check(doc.document.scenes[0].joystick_profile===originalProfile,'Undo preserves the original legacy profile');
 doc=await runtime.rpc<DocumentResult>('project.redo',{project_revision:doc.project_revision});check(doc.document.scenes[0].joystick_profile==='neutral_gesture_v1'&&doc.document.scenes[0].joystick_policy==='four_way','Redo restores direction and gesture settings together');
 for(const variable_id of ['short','long','release','stick'])await apply([{kind:'package_variable.add',variable:{variable_id,value_type:'int32',initial:0,minimum:0,maximum:100}}]);
 for(const source of ['BUTTON_A','BUTTON_B','BUTTON_L','BUTTON_R','JOY_UP','JOY_RIGHT','JOY_DOWN','JOY_LEFT'])for(const kind of source.startsWith('JOY_')?['press']:['short_press','hold','release']){
 const added=addTrigger(doc.document.scenes[0],'start',source,kind);await apply(added.commands);const route=doc.document.scenes[0].machine_logic.routes.find(r=>r.route_id===added.id)!;
 const variable_ref=source.startsWith('JOY_')?'stick':kind==='short_press'?'short':kind==='hold'?'long':'release';
 await apply([{kind:'scene.response.set',scene_id:'main',route:{...route,response:{root:'count',nodes:[{node_id:'count',kind:'actions',actions:[{kind:'set_variable',variable_scope:'package',variable_ref,operation:'add',value:1}],next:'end'},{node_id:'end',kind:'return',target_state:'start'}]}}}]);
 }
 const graph=structuredClone(doc.document.scenes[0].machine_logic);graph.machines[0].variable_writes=['short','long','release','stick'].map(variable_ref=>({scope:'package',variable_ref}));await apply([{kind:'scene.machines.set',scene_id:'main',machine_logic:graph}]);
 if(doc.execution_issues?.length)throw Error(JSON.stringify(doc.execution_issues));
 await host.start(doc,'main');
 const value=async(name:string)=>{await host.pauseForDebug();const result=(host.snapshot!.debugger!.committed.package_variables as any)[name];await host.play();return result;};
 for(const source of ['BUTTON_A','BUTTON_B','BUTTON_L','BUTTON_R']){
 const beforeShort=await value('short'),beforeLong=await value('long'),beforeRelease=await value('release');
 await host.input(source,true,host.capture(source,true));check((host.snapshot?.next_update_ms??1000)<=1000,source+' exposes the upcoming gesture deadline');await host.advance(999);await host.input(source,false,host.capture(source,false));check((host.snapshot?.input_events?.length??0)>=2,source+' retains ordered Short/Release event results');
 check(await value('short')===beforeShort+1&&await value('long')===beforeLong,source+' short only before threshold');
 await host.input(source,true,host.capture(source,true));await host.advance(1000);
 check(await value('long')===beforeLong+1,source+' long while held at threshold');
 await host.input(source,false,host.capture(source,false));
 check(await value('short')===beforeShort+1&&await value('release')===beforeRelease+2,source+' release after long without short');
 }
 const beforeFocus=await value('short');
 await host.input('BUTTON_A',true,host.capture('BUTTON_A',true));await host.pause();host.capture('BUTTON_A',true);await host.resume();await host.input('BUTTON_A',false,host.capture('BUTTON_A',false));
 check(await value('short')===beforeFocus,'Held button across suspension/focus handoff cannot generate Short Press');
 const oldFocus=host.capture('BUTTON_A',true);await host.pause();host.capture('BUTTON_A',false);await host.resume();await host.input('BUTTON_A',true,oldFocus);await host.advance(1000);check(await value('long')===4,'Stale queued button-down does not become a new-focus gesture');
 await host.input('BUTTON_A',true,host.capture('BUTTON_A',true));await host.pauseForDebug();await host.advance(5000);
 check((host.snapshot!.debugger!.committed.package_variables as any).long===4,'Pause Everything freezes the button deadline');
 await host.debugInput('BUTTON_A',false,host.capture('BUTTON_A',false),true);await host.play();
 check(await value('short')===beforeFocus+1,'Release after frozen time remains a short gesture');
 const send=async(source:string|null)=>host.sampleStick(source,host.captureStick(source));
 await send(null);const baseline=await value('stick');
 for(const source of ['JOY_UP','JOY_RIGHT','JOY_DOWN','JOY_LEFT'])await send(source);
 check(await value('stick')===baseline+1,'Perimeter rotation delivers one gesture');
 await send(null);await send('JOY_UP');check(await value('stick')===baseline+2,'Neutral rearms one new gesture');await send(null);
 await send('JOY_UP');const beforeTransfer=await value('stick');await host.pause();host.captureStick('JOY_UP');await host.resume();await send('JOY_RIGHT');check(await value('stick')===beforeTransfer,'Held joystick cannot manufacture a gesture after focus changes');await send(null);await send('JOY_RIGHT');check(await value('stick')===beforeTransfer+1,'Actual neutral rearms joystick after focus handoff');await send(null);
 await host.stop();await host.start(doc,'main','logic');await host.stepDebug('run');await send('JOY_UP');check(!!host.snapshot?.debugger?.next||((host.snapshot?.debugger?.committed.package_variables as any)?.stick===1),'Debugger startup establishes actual neutral before first joystick input');await send(null);await host.play();await send('JOY_RIGHT');check(await value('stick')===2,'Release during a pending debug response rearms without input backlog');await send(null);
 await host.pauseNext();await host.debugInput('BUTTON_A',true,host.capture('BUTTON_A',true),true);await host.advanceDebugWait(1000);
 check(!!host.snapshot?.debugger?.next,'Pause Next stops at generated Long Press');
 await host.debugInput('BUTTON_A',false,host.capture('BUTTON_A',false),true);await host.play();
 await host.stop();await runtime.rpc('project.build_package',{project_revision:doc.project_revision});checks.push('Button gestures and neutral joystick authoring build');
 await apply(addNamedEventTrigger(doc.document.scenes[0],'start','','Turn complete'));
 const receiver=doc.document.scenes[0].machine_logic.routes.at(-1)!;
 const receiverEvent=receiver.event_ref;
 await runtime.rpc('project.save',{project_revision:doc.project_revision});checks.push('Unwired named-event receiver can be saved');
 await apply([{kind:'scene.response.set',scene_id:'main',route:{...receiver,response:{root:'count',nodes:[{node_id:'count',kind:'actions',actions:[{kind:'set_variable',variable_scope:'package',variable_ref:'stick',operation:'add',value:1}],next:'end'},{node_id:'end',kind:'return',target_state:'start'}]}}}]);
 const binding=doc.document.scenes[0].input_actions.find(i=>i.logical_source==='BUTTON_A'&&i.event_kind==='short_press')!;
 const sender=structuredClone(doc.document.scenes[0].machine_logic.routes.find(r=>r.event_ref===binding.action_id)!);
 sender.response!.nodes.find(n=>n.node_id==='count')!.actions!.push({kind:'send_event',machine_ref:'main',event_ref:receiverEvent});
 await apply([{kind:'scene.response.set',scene_id:'main',route:sender}]);
 await host.start(doc,'main');await host.input('BUTTON_A',true,host.capture('BUTTON_A',true));await host.input('BUTTON_A',false,host.capture('BUTTON_A',false));check(await value('stick')===1,'Authored named event receives Send Event and executes its response');await host.stop();
 await runtime.rpc('project.save',{project_revision:doc.project_revision});const archive=await runtime.transport<{data_base64:string}>('project.export',{root});
 const fresh=new BrowserRuntime();try{await fresh.initialize();const imported=await fresh.transport<{root:string}>('project.import',{data_base64:archive.data_base64});const reopened=await fresh.rpc<DocumentResult>('project.load',{path:imported.root});check(JSON.stringify(reopened.document.scenes)===JSON.stringify(doc.document.scenes),'Both joystick settings and all button bindings survive fresh-worker Save/reopen');await fresh.rpc('project.build_package',{project_revision:reopened.project_revision});checks.push('Reopened API166 controller builds');}finally{fresh.close();}
 return {checks,hello};
 }finally{await host.stop();runtime.close();}
}
