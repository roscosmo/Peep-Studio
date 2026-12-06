const {app,BrowserWindow}=require('electron'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const out=path.resolve('dist-test/availability-ui');app.setPath('userData',path.join(out,'profile'));app.setPath('crashDumps',path.join(out,'crashes'));app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{let server,w,failed=false;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.join(out,'vite'),plugins:[{name:'availability-fixture',configureServer(s){s.middlewares.use('/availability-fixture',(_,res)=>{res.setHeader('Content-Type','text/html');res.end('<html><body><script type="module">import R from "/@react-refresh";R.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>t=>t;window.__vite_plugin_react_preamble_installed__=true;</script><div id="fixture"></div></body></html>');});}}],server:{host:'127.0.0.1',port:0,open:false}});await server.listen();
 w=new BrowserWindow({show:false,width:560,height:1000,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]+'availability-fixture');const js=async s=>{const result=await w.webContents.executeJavaScript('(async()=>{try{return {value:await eval('+JSON.stringify(s)+')}}catch(e){return {error:e.stack??String(e)}}})()');if(result.error)throw Error(result.error);return result.value;};
 const reactUrl=(await server.transformRequest('/src/SceneProperties.tsx')).code.match(/from ["']([^"']*deps\/react\.js[^"']*)/)[1],clientUrl=(await server.transformRequest('/src/main.tsx')).code.match(/from ["']([^"']*deps\/react-dom_client\.js[^"']*)/)[1];
 await js(`(async()=>{
 await import('/src/styles.css');const R=await import(${JSON.stringify(reactUrl)}),React=R.default??R,C=await import(${JSON.stringify(clientUrl)}),root=(C.createRoot??C.default.createRoot)(document.querySelector('#fixture')),h=React.createElement;
 const {BrowserRuntime}=await import('/src/runtime.ts');window.runtime=new BrowserRuntime();await window.runtime.initialize();
 const {FlowConditionFields}=await import('/src/FlowConditionFields.tsx'),{FlowActionFields}=await import('/src/FlowActionFields.tsx'),{ActionInspector}=await import('/src/VisualInspector.tsx'),{StagedActionInspector}=await import('/src/StagedActionInspector.tsx'),{changeCheckType}=await import('/src/flowConditions.ts'),{setFlowAction}=await import('/src/flowActions.ts');
 window.edits=0;let mode='white',view='condition',shared=false,kind='unconfigured',definition,route,staged;
 const scene={scene_id:'main',display_name:'Main',background:{mode},objects:[],states:[{state_id:'start',display_name:'Start'}],variables:[],event_bindings:[],input_actions:[],world:{entities:[]},machine_logic:{machines:[{machine_id:'main',display_name:'Main',states:['start'],entry_state:'start',object_writes:[],variable_writes:[]}],events:[],routes:[],flowcharts:[],instance_behaviors:{version:3,behaviors:[{behavior_id:'actor',properties:[],collision_queries:[],states:[],interface:{inputs:[],outputs:[]},machine_logic:{machines:[{machine_id:'self',display_name:'Actor',states:[]}],events:[],routes:[],flowcharts:[]}}],instances:[],bridges:[]}}};
 const doc={document:{project:{package_variables:[]},scenes:[scene],audio_cues:[],compiled_asset_frames:[],animations:[],map_assets:[]}};
 const edit=make=>{window.edits++;const commands=make(scene,doc);for(const c of commands){if(c.kind==='scene.response.set'){route=c.route;scene.machine_logic.routes=[route];}if(c.kind==='scene.machines.set'){scene.machine_logic=c.machine_logic;definition=scene.machine_logic.flowcharts.find(f=>f.flowchart_id==='test')??definition;}}render();};
 const render=()=>{scene.background={mode};const context=shared?'shared_behavior':'ordinary_response';let content;
 if(view==='condition')content=h(FlowConditionFields,{definition,nodeId:'check',scene,document:doc,newVariable:()=>{},change:d=>{window.edits++;definition=d;render();}});
 if(view==='flow')content=h(FlowActionFields,{definition,nodeId:'action',scene,document:doc,actionContext:context,behaviorId:shared?'actor':undefined,edit});
 if(view==='transition')content=h(ActionInspector,{document:doc,scene,route,nodeId:'action',index:0,selectAction:()=>{},edit});
 if(view==='staged')content=h(StagedActionInspector,{doc,scene,id:'draft',machineId:shared?'behavior.actor.self':'main',draft:staged,change:value=>{window.edits++;staged={...staged,value};render();}});
 root.render(h('aside',{className:'inspector',style:{width:440,padding:20}},content));};
 window.configure=(next)=>{({mode,view,shared=false,kind='unconfigured'}=next);const action={kind:kind==='unconfigured'&&view!=='flow'?'studio.unconfigured':kind,_studioDraft:true};definition={flowchart_id:'test',display_name:'Test',layout:{responseLocal:true},parameters:[],outputs:[],root:view==='condition'?'check':'action',nodes:view==='condition'?[{node_id:'check',kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'unconfigured'},operator:'eq',value:0},when_true:{next:'unconnected'},when_false:{next:'unconnected'}}]:[{node_id:'action',kind:'actions',actions:[action],next:'unconnected'}]};if(view==='condition'&&kind!=='unconfigured')definition=changeCheckType(definition,'check',kind);scene.machine_logic.flowcharts=[definition];route={route_id:shared?'behavior.actor.route':'route',machine_ref:shared?'behavior.actor.self':'main',from_states:['start'],event_ref:'press',response:{root:'action',nodes:[{node_id:'action',kind:'actions',actions:[action],next:'unconnected'}]}};scene.machine_logic.routes=[route];staged={position:{x:0,y:0},value:action,...(next.legacy?{context:'typed_callable_flow'}:{})};render();};
 window.setBackground=value=>{mode=value;render();};window.snapshot=()=>JSON.stringify({definition,route,staged});window.configure({mode:'white',view:'condition'});
 })()`);
 const wait=async expression=>{for(let i=0;i<150;i++){if(await js(expression))return;await new Promise(r=>setTimeout(r,40));}throw Error('Timeout '+expression);};
 const settle=()=>js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const configure=async p=>{await js(`window.configure(${JSON.stringify(p)})`);await settle();};
 const options=label=>js(`[...document.querySelector('[aria-label="${label}"]').options].filter(o=>!o.disabled&&o.value!=='unconfigured').map(o=>({id:o.value,label:o.textContent,group:o.parentElement.label??''}))`);
 const ids=async label=>(await options(label)).map(o=>o.id);
 const choose=async(label,value)=>{await js(`(()=>{const e=document.querySelector('[aria-label="${label}"]');e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));})()`);await settle();};
 await wait(`!!document.querySelector('[aria-label="Check type"]')`);
 for(const mode of ['white','black']){await configure({mode,view:'condition'});assert.deepEqual(await ids('Check type'),['variable','probability']);}
 await configure({mode:'map',view:'condition',kind:'cell'});const preserved=await js('window.snapshot()'),editCount=await js('window.edits');
 assert.deepEqual(await ids('Check type'),['variable','property','cell','facing','distance','probability','find']);assert.match(await js('document.body.innerText'),/Attach a map/);
 await js(`window.setBackground('white')`);await settle();assert.equal(await js(`document.querySelector('[aria-label="Check type"]').value`),'cell');assert.equal(await js(`document.querySelector('[aria-label="Check type"] option:checked').disabled`),true);assert.match(await js('document.body.innerText'),/Map scene/);assert.ok(await js(`document.querySelector('[aria-label="Cell location"]')!==null`));
 await js(`window.setBackground('map')`);await settle();assert.equal(await js('window.snapshot()'),preserved);assert.equal(await js('window.edits'),editCount);
 for(const mode of ['white','black','map']){
  let common;
  for(const view of ['transition','staged']){
   await configure({mode,view});const initial=await options('Action');if(common)assert.deepEqual(initial,common);common=initial;
   assert.ok(initial.some(o=>o.id==='play_sfx'));assert.ok(initial.some(o=>o.id==='send_event'));assert.ok(initial.some(o=>o.id==='object.move_by'));
   assert.equal(initial.some(o=>o.id==='facing.set'),mode==='map');assert.ok(!initial.some(o=>o.id==='camera.follow'));assert.ok(!initial.some(o=>o.id==='visibility.world'));
   await choose('Action','play_sfx');assert.deepEqual(await options('Action'),initial);assert.match(await js('document.body.innerText'),/Import a sound in Assets/);
   await choose('Action','set_variable');assert.deepEqual(await options('Action'),initial);assert.match(await js('document.body.innerText'),/Variables workspace/);
   await choose('Action','send_event');assert.deepEqual(await options('Action'),initial);assert.match(await js('document.body.innerText'),/Receiver/);
   if(mode==='map'){await choose('Action','movement.start');assert.deepEqual(await options('Action'),initial);await choose('Action','play_sfx');assert.equal(await js(`document.querySelector('[aria-label="Action"]').value`),'play_sfx');}
  }
  await configure({mode,view:'flow'});assert.deepEqual((await options('Action')),common.filter(o=>!['movement.start','studio.group'].includes(o.id)));
 }
 await configure({mode:'map',view:'staged',legacy:true});const legacy=await options('Action');assert.ok(legacy.some(o=>o.id==='movement.start'));await choose('Action','set_variable');assert.deepEqual(await options('Action'),legacy);
 for(const view of ['transition','staged','flow']){
  await configure({mode:'map',view,shared:true});const initial=await options('Action');assert.ok(!initial.some(o=>o.id==='object.move_by'));assert.ok(!initial.some(o=>o.id==='set_variable'));assert.ok(initial.some(o=>o.id==='property.set'));
  await choose('Action','property.set');assert.deepEqual(await options('Action'),initial);await choose('Action','property.add');assert.deepEqual(await options('Action'),initial);
 }
 await configure({mode:'white',view:'transition',kind:'destination.move'});assert.equal(await js(`document.querySelector('[aria-label="Action"] option:checked').disabled`),true);assert.match(await js('document.body.innerText'),/Map scene/);
 for(const theme of ['light','dark']){await js(`document.documentElement.dataset.theme='${theme}'`);await settle();fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,theme+'.png'),(await w.webContents.capturePage()).toPNG());}
 await js('window.runtime.close()');console.log('PASS API168 discovery, mounted condition preservation and action menu parity across Scene/context/editor changes');
 }catch(e){failed=true;console.error(e);}finally{w?.destroy();await server?.close();app.exit(failed?1:0);}});
