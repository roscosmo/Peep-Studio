const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
app.setPath('userData',path.resolve('dist-test/group-delete-profile'));app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{try{
 const w=new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false,partition:'group-delete'}});await w.loadURL('http://localhost:5174');
 const fixture=JSON.parse(fs.readFileSync('dist-test/browser/callable-duplicate-acceptance.json','utf8'));
 const result=await w.webContents.executeJavaScript(`(async()=>{
 const {BrowserRuntime}=await import('/src/runtime.ts'),{deleteMapObjects}=await import('/src/mapObjects.ts'),g=await import('/src/gameplayGroups.ts'),b=await import('/src/behaviorAuthoring.ts');
 const r=new BrowserRuntime();try{
 await r.initialize();const imp=await r.transport('project.import',{data_base64:${JSON.stringify(fixture.archive)}});let d=await r.rpc('project.load',{path:imp.root});
 const scene=()=>d.document.scenes[0],apply=async commands=>d=await r.rpc('project.apply_commands',{project_revision:d.project_revision,commands});
 const first=b.behaviors(scene()).instances[0].entity.owner_id;await apply(g.duplicateEnemy(scene(),first,{x:7,y:7}));
 const members=b.behaviors(scene()).instances.map(i=>({entity_ref:i.entity.owner_id,instance_ref:i.instance_id}));if(members.length!==3)throw Error('Expected three instances');
 const input=b.behaviors(scene()).behaviors[0].interface.inputs[0];
 const group=(id,ms)=>({group_id:id,display_name:id,input_ref:input,members:ms});
 await apply([g.setGroup(scene(),group('forward',members)),g.setGroup(scene(),group('reverse',[...members].reverse())),g.setGroup(scene(),group('single',[members[1]])),g.setGroup(scene(),group('untouched',[members[0]]))]);
 const before=JSON.stringify(d.document),groups=g.gameplayGroups(scene()),deleted=members[1].entity_ref;
 const expected=groups.map(group=>({...group,members:group.members.filter(m=>m.entity_ref!==deleted)}));
 const commands=deleteMapObjects(scene(),[deleted]);if(commands.length!==4)throw Error('Only affected groups should be updated');await apply(commands);
 if(JSON.stringify(g.gameplayGroups(scene()))!==JSON.stringify(expected))throw Error('Membership/order mismatch');
 if(b.objectBehavior(scene(),deleted)||(scene().world?.entities??[]).some(e=>e.entity_id===deleted))throw Error('Deleted object/instance survived');
 const after=JSON.stringify(d.document);d=await r.rpc('project.undo',{project_revision:d.project_revision});if(JSON.stringify(d.document)!==before)throw Error('Single undo did not restore entire deletion');
 d=await r.rpc('project.redo',{project_revision:d.project_revision});if(JSON.stringify(d.document)!==after)throw Error('Redo mismatch');
 await r.rpc('project.save',{project_revision:d.project_revision});const archive=await r.transport('project.export',{root:imp.root});const reopened=await r.transport('project.import',{data_base64:archive.data_base64});d=await r.rpc('project.load',{path:reopened.root});if(JSON.stringify(d.document)!==after)throw Error('Save/reopen changed source');
 await apply(deleteMapObjects(scene(),[members[0].entity_ref,members[2].entity_ref]));if(g.gameplayGroups(scene()).some(g=>g.members.length))throw Error('Multi-delete left members');
 return {passed:true,checks:['multiple groups','remaining order','empty group preserved','unaffected group preserved','single undo','redo','save/reopen','multi-delete']};
 }finally{r.close();}})()`);
 fs.writeFileSync('dist-test/browser/group-delete.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));app.exit(0);
 }catch(e){console.error(e);app.exit(1);}});
