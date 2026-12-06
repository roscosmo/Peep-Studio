const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const probe=process.argv.includes('--probe-machine-state')?'machine-state':process.argv.includes('--probe-cell-offset')?'cell-offset':'';
const out=path.resolve('dist-test/first-pass-conditions');app.setPath('userData',path.join(out,'profile'));app.setPath('crashDumps',path.join(out,'crashes'));app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{let server,w;let failed=false;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.join(out,'vite'),server:{host:'127.0.0.1',port:0,open:false}});await server.listen();
 w=new BrowserWindow({show:false,width:1400,height:950,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]);
 const result=await w.webContents.executeJavaScript(`(async()=>{
 const {BrowserRuntime}=await import('/src/runtime.ts'),c=await import('/src/flowConditions.ts'),{projectConditionBindings}=await import('/src/flowConditionProjection.ts'),{publishOrdinaryFlows}=await import('/src/ordinaryFlows.ts'),{defaultSceneMap,relativeResource}=await import('/src/mapAuthoring.ts'),{newSceneFoundation}=await import('/src/sceneAuthoring.ts'),{addTrigger}=await import('/src/model.ts'),{setObjectCollision}=await import('/src/mapObjects.ts'),{facingCommands}=await import('/src/facingAuthoring.ts');
 const runtime=new BrowserRuntime(),fresh=new BrowserRuntime(),checks=[];let doc,root;const check=(v,label)=>{if(!v)throw Error(label);checks.push(label);};
 const apply=async commands=>{doc=await runtime.rpc('project.apply_commands',{project_revision:doc.project_revision,commands});if(!doc.document)throw Error('Missing document: '+JSON.stringify(doc));};
 try{
 await runtime.initialize();await fresh.initialize();({root}=await runtime.transport('project.allocate'));doc=await runtime.rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
 const old=doc.document.scenes.map(s=>s.scene_id);await apply([{kind:'scene.add',display_name:'Checks',scene_schema_version:2}]);const id=doc.document.scenes.find(s=>!old.includes(s.scene_id)).scene_id,scene=()=>doc.document.scenes.find(s=>s.scene_id===id);
 await apply([...newSceneFoundation(scene()),{kind:'project.set_entry_scene',scene_id:id},...old.map(scene_id=>({kind:'scene.delete',scene_id}))]);
 await apply(defaultSceneMap(doc,scene()).commands);
 const map=doc.document.map_assets[0],canvas=document.createElement('canvas');canvas.width=32;canvas.height=16;const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,32,16);const image='imports/check-map.png';await runtime.transport('file.write',{root,path:image,data_base64:canvas.toDataURL('image/png').split(',')[1]});
 await apply([{kind:'map.tilesets.set',asset_id:map.asset_id,tilesets:[{name:'Test tiles',firstgid:1,image:relativeResource(map.source_path,image),imagewidth:32,imageheight:16,tilewidth:16,tileheight:16,columns:2,tilecount:2}]}]);
 await apply([{kind:'scene.entity.add',scene_id:id,entity_id:'player',display_name:'Player',position:{x:1,y:1}},{kind:'scene.entity.add',scene_id:id,entity_id:'other',display_name:'Other',position:{x:2,y:1}}]);
 await apply([setObjectCollision(scene(),'player',true)]);await apply([setObjectCollision(scene(),'other',true)]);await apply(facingCommands(scene(),'player','right'));
 await apply([{kind:'state.add',scene_id:id,state:{state_id:'quiet',display_name:'Quiet',object_overrides:[]}},{kind:'state.add',scene_id:id,state:{state_id:'alert',display_name:'Alert',object_overrides:[]}},{kind:'scene.machine.set',scene_id:id,machine:{machine_id:'observer',display_name:'Observer',states:['quiet','alert'],entry_state:'quiet',variable_writes:[],object_writes:[]}},{kind:'state.add',scene_id:id,state:{state_id:'hit',display_name:'Yes',object_overrides:[]}},{kind:'state.add',scene_id:id,state:{state_id:'miss',display_name:'No',object_overrides:[]}},{kind:'scene.machine.set',scene_id:id,machine:{...scene().machine_logic.machines[0],states:['start','hit','miss']}}]);
 const trigger=addTrigger(scene(),'start','BUTTON_A','press');await apply(trigger.commands);
 const original=structuredClone(scene().machine_logic),base={flowchart_id:'test',display_name:'One-off check',layout:{responseLocal:true},parameters:[],outputs:[{output_id:'yes',label:'Yes'},{output_id:'no',label:'No'}],root:'check',nodes:[{node_id:'check',kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'unconfigured'},operator:'eq',value:0},when_true:{label:'True',next:'yes'},when_false:{label:'False',next:'no'}},{node_id:'yes',kind:'return',output_ref:'yes'},{node_id:'no',kind:'return',output_ref:'no'}]};
 const execute=async(def,label,expected)=>{
  const graph=structuredClone(original);graph.flowcharts=[def];const route=graph.routes.find(r=>r.route_id===trigger.id);route.response={root:'call',nodes:[{node_id:'call',kind:'call',flowchart_ref:'test',arguments:{},continuations:{yes:'hit',no:'miss'}},{node_id:'hit',kind:'return',target_state:'hit'},{node_id:'miss',kind:'return',target_state:'miss'}]};
  projectConditionBindings(scene(),{...scene(),machine_logic:graph},graph);const published=publishOrdinaryFlows(graph);check(!published.graph.routes[0].response.nodes.some(n=>n.kind==='call'),label+' uses ordinary response nodes');
  await apply([{kind:'scene.machines.set',scene_id:id,machine_logic:published.graph}]);
  const issues=[...doc.execution_issues??[],...doc.target_issues??[]];check(!issues.length,label+' validates: '+JSON.stringify(issues));
  const reset=await runtime.rpc('project.preview_reset',{project_revision:doc.project_revision,scene_id:id});
  check(reset.machines.find(m=>m.machine_id==='main').state_id==='start',label+' reset enters Start');
  const frame=await runtime.rpc('project.preview_input',{project_revision:doc.project_revision,preview_revision:reset.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
  const state=frame.machines?.find(m=>m.machine_id==='main')?.state_id??frame.scene?.active_states?.main??frame.scene?.state_id;
  if(state!==expected)throw Error(label+' expected '+expected+' got '+state+' '+JSON.stringify({machines:frame.machines,scene:frame.scene,machine_execution:frame.machine_execution,source:doc.document.scenes[0].machine_logic}).slice(0,5000));check(state===expected,label+' follows '+expected+' branch (got '+state+')');
  return {graph:published.graph,records:published.records};
 };
 if(${JSON.stringify(probe)}==='machine-state'){const bad=c.changeCheckType(base,'check','machineState');bad.nodes[0].condition={machine_ref:'observer',state_ref:'alert'};await execute(bad,'Fresh Machine State false','miss');return {checks};}
 if(${JSON.stringify(probe)}==='cell-offset'){let offset=c.changeCheckType(base,'check','cell');offset=c.configureCellSpec(scene(),offset,'check','player',{kind:'actor_relative',x:1,y:0},true,true);await execute(offset,'Object-relative Cell offset','hit');return {checks};}
 let def=c.changeCheckType(base,'check','probability');def.nodes[0].chance_percent=100;await execute(def,'100% probability','hit');def.nodes[0].chance_percent=0;await execute(def,'0% probability','miss');
 const ref=c.conditionFacingChoices(scene(),base)[0];def=c.changeCheckType(base,'check','facing');def.nodes[0].condition={kind:'facing.compare',reference_ref:ref.id,operator:'eq',direction:'right'};await execute(def,'Facing right','hit');def.nodes[0].condition.direction='left';await execute(def,'Facing left','miss');
 for(const metric of ['cardinal_steps','eight_direction_steps','straight_line_radius']){
  def=c.changeCheckType(base,'check','distance');def=c.configureDistance(scene(),def,'check',{entity_ref:'player',target_ref:'other',radius:1,metric});await execute(def,'Distance '+metric,'hit');def=c.configureDistance(scene(),def,'check',{radius:0});await execute(def,'Distance outside '+metric,'miss');
 }
 let last;
 for(const [spec,blocked,expected]of [[{kind:'adjacent',direction:'right'},true,'hit'],[{kind:'adjacent',direction:'left'},false,'hit'],[{kind:'cell',x:2,y:1},true,'hit'],[{kind:'adjacent',direction:'facing',facing_ref:ref.id},true,'hit']]){
  def=c.changeCheckType(base,'check','cell');def=c.configureCellSpec(scene(),def,'check','player',spec,true,blocked);last=await execute(def,'Cell '+JSON.stringify(spec)+(blocked?' blocked':' clear'),expected);
 }
 const savedBefore=JSON.stringify(scene().machine_logic);await runtime.rpc('project.save',{project_revision:doc.project_revision});const archive=await runtime.transport('project.export',{root});const imported=await fresh.transport('project.import',{data_base64:archive.data_base64});const reopened=await fresh.rpc('project.load',{path:imported.root});check(JSON.stringify(reopened.document.scenes[0].machine_logic)===savedBefore,'Public Save/reopen retains condition program');
 const history=await runtime.rpc('project.undo',{project_revision:doc.project_revision});check(history.document,'Undo retains editable document');doc=await runtime.rpc('project.redo',{project_revision:history.project_revision});check(JSON.stringify(scene().machine_logic)===savedBefore,'Redo restores the authored condition');
 const built=await runtime.rpc('project.build_package',{project_revision:doc.project_revision});check(!!built,'Public build accepts first-pass condition program');
 return {checks,api:168};
 }finally{runtime.close();fresh.close();}
 })()`);
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2));console.log('PASS '+result.checks.length+' first-pass public-worker checks');
 }catch(e){failed=true;fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,(probe||'execution')+'-failure.txt'),String(e));console.error(e);}finally{w?.destroy();await server?.close();app.exit(failed?1:0);}});
