const {app,BrowserWindow}=require('electron'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const out=path.resolve('dist-test/inspector-housekeeping');app.setPath('userData',path.join(out,'profile'));app.setPath('crashDumps',path.join(out,'crashes'));app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{let server,w;let failed=false;try{
 const {createServer}=await import('vite');server=await createServer({configFile:'browser/vite.config.mts',cacheDir:path.join(out,'vite'),plugins:[{name:'inspector-fixture',configureServer(s){s.middlewares.use('/inspector-fixture',(_,res)=>{res.setHeader('Content-Type','text/html');res.end('<html><body><script type="module">import RefreshRuntime from "/@react-refresh";RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>type=>type;window.__vite_plugin_react_preamble_installed__=true;</script><div id="fixture"></div></body></html>');});}}],server:{host:'127.0.0.1',port:0,open:false}});await server.listen();
 w=new BrowserWindow({show:false,width:920,height:950,webPreferences:{offscreen:true,backgroundThrottling:false}});await w.loadURL(server.resolvedUrls.local[0]+'inspector-fixture');const js=s=>w.webContents.executeJavaScript(s);
 const reactUrl=(await server.transformRequest('/src/SceneProperties.tsx')).code.match(/from ["']([^"']*deps\/react\.js[^"']*)/)[1],clientUrl=(await server.transformRequest('/src/main.tsx')).code.match(/from ["']([^"']*deps\/react-dom_client\.js[^"']*)/)[1];
 await js(`(async()=>{
 await import('/src/styles.css');const reactModule=await import(${JSON.stringify(reactUrl)}),React=reactModule.default??reactModule,client=await import(${JSON.stringify(clientUrl)}),createRoot=client.createRoot??client.default.createRoot;
 const {FlowCanvas}=await import('/src/FlowCanvas.tsx');const {SceneProperties}=await import('/src/SceneProperties.tsx'),{FlowNodeProperties}=await import('/src/FlowNodeProperties.tsx');const h=React.createElement,root=createRoot(document.querySelector('#fixture'));
 const {setTargetAuthoring}=await import('/src/targetCapabilities.ts');const yes={author_save:true,strict_preview:true,build_supported:true,installed_runtime:true};setTargetAuthoring({version:1,contexts:{ordinary_response:yes,shared_behavior:yes,typed_callable_flow:yes},actions:{},conditions:{variable_world_facing_collision_distance_destination:{ordinary_response:yes,shared_behavior:yes},probability:{ordinary_response:yes,shared_behavior:yes},machine_state_and_local_time_in_ordinary_responses:yes}});
 const scene={scene_id:'main' ,display_name:'Main',joystick_profile:'neutral_gesture_v1',background:{mode:'white'},states:[{state_id:'start',display_name:'Start'}],objects:[],input_actions:[],machine_logic:{machines:[{machine_id:'main',display_name:'Main',states:['start'],entry_state:'start'}],routes:[],events:[],world_references:[{reference_id:'player_facing',semantic:'facing',target:{owner_id:'player',property_id:'Facing'}}]},world:{entities:[{entity_id:'player',display_name:'Player'},{entity_id:'other',display_name:'Other'}],map:null}};
 const doc={document:{scenes:[scene],project:{package_variables:[{variable_id:'score',value_type:'int32'}]},map_assets:[]}};
 let definition={flowchart_id:'test',display_name:'Test',layout:{responseLocal:true},parameters:[],outputs:[],root:'check',nodes:[{node_id:'check',kind:'decision',condition:{kind:'destination.clear',destination_ref:'unconfigured'},when_true:{next:'unconnected'},when_false:{next:'unconnected'}}]};
 window.renderFixture=()=>root.render(h('div',{style:{display:'flex',gap:24,padding:16}},h('aside',{className:'inspector',style:{width:410}},h(SceneProperties,{scene,doc,busy:false,backgroundAllowed:true,edit:()=>{},attachMap:()=>{scene.background={mode:'map'};window.renderFixture();},setBackground:mode=>{scene.background={mode};window.renderFixture();},selectStart:()=>{},selectExit:()=>{}})),h('aside',{className:'inspector',style:{width:410}},h('fieldset',{className:'flow-properties-fields'},h(FlowNodeProperties,{definition,nodeId:'check',scene,document:doc,change:d=>{definition=d;window.renderFixture();},edit:()=>{},remove:()=>{}})))));
 window.showFlowSockets=()=>root.render(h('div',{className:'flow-expanded flow-stable',style:{width:720,height:420,margin:30}},h(FlowCanvas,{definition:{flowchart_id:'sockets',display_name:'Socket styles',parameters:[],root:'unconnected',outputs:[{output_id:'out',label:'Out'}],nodes:[{node_id:'check',kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'score'},operator:'eq',value:0},when_true:{label:'True',next:'end'},when_false:{label:'False',next:'unconnected'}},{node_id:'end',kind:'return',output_ref:'out'},
 {node_id:'cell',kind:'decision',condition:{kind:'destination.clear',destination_ref:'ahead'},when_true:{label:'Clear',next:'unconnected'},when_false:{label:'Blocked',next:'unconnected'}},
 {node_id:'property',kind:'decision',condition:{kind:'property.compare',property_ref:'health',operator:'gt',value:0},when_true:{label:'True',next:'unconnected'},when_false:{label:'False',next:'unconnected'}},
 {node_id:'group',kind:'target',actor_ref:'player',group_ref:'enemies',when_found:{label:'Found',next:'unconnected'},when_missing:{label:'Missing',next:'unconnected'}}]},labels:{check:'score = 0',cell:'Player / right / clear',property:'Player / Health > 0',group:'Enemies ahead of Player · 3 cells'},positions:{},select:()=>{},change:()=>{},place:()=>{},move:()=>{}})));
 window.showMachineState=()=>{definition={...definition,layout:{responseLocal:true},nodes:[{node_id:'check',kind:'decision',condition:{machine_ref:'main',state_ref:'start'},when_true:{next:'unconnected'},when_false:{next:'unconnected'}}]};window.renderFixture();};
 window.showUnconfigured=()=>{definition={...definition,layout:{responseLocal:true},nodes:[{node_id:'check',kind:'decision',condition:{binding:{variable_scope:'package',variable_ref:'unconfigured'},operator:'eq',value:0},when_true:{next:'unconnected'},when_false:{next:'unconnected'}}]};window.renderFixture();};
 window.renderFixture();})()`);
 const wait=async expression=>{for(let i=0;i<100;i++){if(await js(expression))return;await new Promise(r=>setTimeout(r,50));}throw Error('Timeout '+expression);};
 await wait(`!!document.querySelector('[aria-label="Scene map"]')`);
 assert.equal(await js(`document.querySelector('[aria-label="Scene map"]').disabled`),true);
 assert.deepEqual(await js(`[...document.querySelector('[aria-label="Check type"]').options].filter(o=>!o.disabled).map(o=>o.value)`),['variable','probability']);
 assert.equal(await js(`document.querySelector('[aria-label="Check type"]').value`),'cell');
 assert.equal(await js(`document.querySelector('[aria-label="Check type"] option:checked').disabled`),true);
 assert.equal(await js(`!!(document.querySelector('[aria-label="Scene background"]').compareDocumentPosition(document.querySelector('[aria-label="Scene map"]'))&Node.DOCUMENT_POSITION_FOLLOWING)`),true);
 await js(`(()=>{const e=document.querySelector('[aria-label="Scene background"]');e.value='map';e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(`!document.querySelector('[aria-label="Scene map"]').disabled`);
 await js(`document.querySelector('[aria-label="Scene background"]').value='map';document.querySelector('[aria-label="Scene background"]').dispatchEvent(new Event('change',{bubbles:true}));`);
 const box=await js(`(()=>{const r=document.querySelector('.condition-checkbox input').getBoundingClientRect();return {width:r.width,height:r.height};})()`);assert.deepEqual(box,{width:18,height:18});
 await js(`(()=>{const e=document.querySelector('[aria-label="Direction"]');e.value='left';e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(`!!document.querySelector('img[src$="facing_west.png"]')`);
 for(const theme of ['light','dark']){
  await js(`document.documentElement.dataset.theme='${theme}'`);
  await wait(`[...document.images].every(i=>i.complete&&i.naturalWidth>0)`);
  await js(`new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))`);
  fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,theme+'.png'),(await w.webContents.capturePage()).toPNG());
 }
 await js(`(()=>{const e=document.querySelector('[aria-label="Check type"]');e.value='variable';e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(`!!document.querySelector('[aria-label="Variable"]')`);
 assert.equal(await js(`!!document.querySelector('img[src$="variables.png"]')`),true);
 assert.equal(await js(`document.querySelector('[aria-label="Check type"]').closest('.inspector-identity').querySelector('img').getAttribute('src').endsWith('/condition.png')`),true);
 for(const icon of ['comparison','value'])await wait(`!!document.querySelector('img[src$="${icon}.png"]')?.naturalWidth`);

 for(const [type,field,icons] of [['find','Search group',['condition','object','groups','range']],['property','Property',['property']]]){
  await js(`(()=>{const e=document.querySelector('[aria-label="Check type"]');e.value=${JSON.stringify(type)};e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await wait(`!!document.querySelector('[aria-label="${field}"]')`);
  for(const icon of icons)await wait(`!!document.querySelector('img[src$="${icon}.png"]')?.naturalWidth`);
  if(type==='find'){
   assert.equal(await js(`!!document.querySelector('[aria-label="Search from"]')`),true);
   assert.equal(await js(`document.querySelector('[aria-label="Check type"] option:checked').textContent`),'Check group in range');
   assert.equal(await js(`document.querySelector('[aria-label="Range in cells"]').value`),'1');
  }
 }
 await js(`window.showUnconfigured()`);
 await wait(`document.querySelector('[aria-label="Check type"]').value===''`);
 assert.equal(await js(`document.querySelector('[aria-label="Check type"] option:checked').textContent`),'Unconfigured');
 assert.equal(await js(`!!document.querySelector('[aria-label="Variable"]')`),false);
 await js(`(()=>{const e=document.querySelector('[aria-label="Check type"]');e.value='variable';e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(`!!document.querySelector('[aria-label="Variable"]')`);
 assert.equal(await js(`document.querySelector('[aria-label="Check type"]').value`),'variable');

 const select=async(label,value)=>{await js(`(()=>{const e=document.querySelector('[aria-label="${label}"]');e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));})()`);await new Promise(r=>setTimeout(r,50));};
 for(const type of ['facing','distance','probability','machineState']){
  if(type==='machineState'){await js('window.showMachineState()');await wait(`document.querySelector('[aria-label="Check type"]').value==='machineState'`);}else await select('Check type',type);
  assert.equal(await js(`document.querySelector('[aria-label="Check type"]').value`),type);
  assert.equal(await js(`document.querySelector('.flow-properties-fields h2').textContent`),'Condition');
  if(type==='facing'){await select('Facing','player_facing');await select('Direction','up_right');assert.equal(await js(`document.querySelector('[aria-label="Direction"]').value`),'up_right');}
  if(type==='distance'){await select('From object','player');await select('To object','other');await select('Distance metric','straight_line_radius');assert.equal(await js(`document.querySelector('[aria-label="Distance · cells"]').min`),'0');}
  if(type==='probability'){assert.equal(await js(`document.querySelector('[aria-label="Chance · percent"]').max`),'100');await wait(`!!document.querySelector('img[src$="probability.png"]')?.naturalWidth`);}
  if(type==='machineState'){assert.equal(await js(`document.querySelector('[aria-label="Check type"] option[value="machineState"]').disabled`),true);await select('Machine','main');await select('State','start');assert.equal(await js(`document.querySelector('[aria-label="State"]').value`),'start');}
  await js(`document.documentElement.dataset.theme='dark';new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))`);
  fs.writeFileSync(path.join(out,'condition-'+type+'.png'),(await w.webContents.capturePage()).toPNG());
 }
 await select('Check type','cell');await select('Object','player');await select('Cell is','blocked');assert.equal(await js(`document.querySelector('[aria-label="Cell location"] option[value="actor_relative"]').disabled`),true);
 await select('Cell location','cell');assert.equal(await js(`!!document.querySelector('[aria-label="Column"]')`),true);
 await select('Cell location','adjacent');await select('Direction','facing');assert.equal(await js(`document.querySelector('[aria-label="Direction"]').value`),'facing');
 await js(`window.showFlowSockets()`);
 await wait(`!!document.querySelector('[data-flow-node="check"]')`);
 for(const theme of ['light','dark']){
  await js(`document.documentElement.dataset.theme='${theme}'`);
  const style=await js(`(()=>{const get=selector=>getComputedStyle(document.querySelector(selector));const entry=get('[data-flow-input="check"].flow-inner-socket'),active=get('[data-flow-output="check:when_true"]'),unused=get('[data-flow-output="check:when_false"]'),boundary=get('[data-flow-socket="in"]');return {entry:entry.fill,outline:entry.stroke,active:active.fill,unused:unused.fill,exitOutline:active.stroke,boundary:boundary.backgroundColor,border:boundary.borderTopColor,dash:get('[data-flow-node="check"]').strokeDasharray};})()`);
  assert.deepEqual(style,{entry:'rgb(64, 192, 87)',outline:'rgb(44, 49, 46)',active:'rgb(250, 82, 82)',unused:'rgb(255, 201, 201)',exitOutline:'rgb(44, 49, 46)',boundary:'rgb(64, 192, 87)',border:'rgb(44, 49, 46)',dash:'none'});
  await js(`new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))`);
  fs.writeFileSync(path.join(out,'sockets-'+theme+'.png'),(await w.webContents.capturePage()).toPNG());
 }
 console.log('PASS Scene field order, disabled map, condition artwork, direction updates, checkbox geometry and both themes');
 }catch(e){failed=true;console.error(e);}finally{w?.destroy();await server?.close();app.exit(failed?1:0);}});
