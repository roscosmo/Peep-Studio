const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
function unmount(slots){for(const cell of slots)cell?.cleanup?.();slots.length=0;}
function checkNodeCallbacks(overview,graphProps,events){
 if(!overview){
  graphProps().nodes.find(n=>n.id==='s:start').data.add('BUTTON_A');
  graphProps().nodes.find(n=>n.id==='f:flow').data.graph.select('end');
  graphProps().nodes.find(n=>n.id==='f:flow').data.graph.moveSocket('out',{x:1,y:.5});
  assert.deepEqual(events,[['trigger','start','BUTTON_A'],['select',{kind:'flow',id:'flow',nodeId:'end'}],['move','flow','flow.socket.out',{x:1,y:.5}]]);
  const node=graphProps().nodes.find(n=>n.id==='s:start');graphProps().onNodeDragStart({},node);graphProps().onNodeDragStop({}, {...node,position:{x:320,y:120}});assert.deepEqual(events.at(-1),['move','state','start',{x:320,y:120}]);
 }else{
  graphProps().nodes.find(n=>n.id==='main').data.commit('main:entry',{x:0,y:.7});assert.deepEqual(events.at(-1),['port','main:entry',{x:0,y:.7}]);
 }
}
async function main(){
 if(!global.gc)throw Error('Run with --expose-gc');
 const {build}=await import('vite'),overview=process.argv.includes('--overview'),baseline=process.argv.includes('--baseline'),name=overview?'SceneOverview':'LogicCanvas',label=(overview?'scenes':'logic')+'-'+(baseline?'baseline':'fixed');
 await build({configFile:false,root:path.resolve('.'),publicDir:false,logLevel:'error',plugins:baseline?[{name:'retention-baseline',load(id){if(id===path.resolve('browser/src/'+name+'.tsx').replaceAll('\\','/'))return fs.readFileSync('dist-test/browser/'+name+'-retention-baseline.tsx','utf8');}}]:[],resolve:{alias:[{find:/^@xyflow\/react$/,replacement:path.resolve('tests/graph-retention-flow-shim.ts')}]},define:{'import.meta.env.BASE_URL':JSON.stringify('/')},build:{outDir:'dist-test/graph-retention',emptyOutDir:true,minify:false,lib:{entry:path.resolve('browser/src/'+name+'.tsx'),formats:['cjs'],fileName:()=> 'canvas.cjs'},rollupOptions:{external:[/^react(?:\/|$)/,/^react-dom(?:\/|$)/]}}});
 const React=require('react'),mod=require('../dist-test/graph-retention/canvas.cjs'),component=overview?mod.SceneOverview({}).props.children.type:mod.LogicCanvas;
 const saved=React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE.H;
 let index=0,dirty=false,output,props;const slots=[],pending=[],frames=new Map();let frame=0;
 const same=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
 function effect(fn,deps){const cell=slots[index++]??={};if(!same(cell.deps,deps)){cell.deps=deps;pending.push(()=>{cell.cleanup?.();cell.cleanup=fn();});}}
 const dispatcher={
  useState(initial){const cell=slots[index++]??={value:typeof initial==='function'?initial():initial};cell.set??=(value)=>{const next=typeof value==='function'?value(cell.value):value;if(!Object.is(next,cell.value)){cell.value=next;dirty=true;}};return [cell.value,cell.set];},
  useRef(initial){return slots[index++]??={current:initial};},
  useMemo(fn,deps){const cell=slots[index++]??={};if(!same(cell.deps,deps)){cell.value=fn();cell.deps=deps;}return cell.value;},
  useCallback(fn,deps){return this.useMemo(()=>fn,deps);},useEffect:effect,useLayoutEffect:effect,
 };
 global.window=new EventTarget();global.requestAnimationFrame=fn=>{frames.set(++frame,fn);return frame;};global.cancelAnimationFrame=id=>frames.delete(id);global.MutationObserver=class{observe(){}disconnect(){}};
 function render(){let passes=0;do{if(++passes>20)throw Error('Render did not settle');dirty=false;index=0;React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE.H=dispatcher;output=component(props);while(pending.length)pending.shift()();}while(dirty);}
 const noop=()=>{},state={state_id:'start',display_name:'Start',object_overrides:[]};
 const scene={scene_id:'main',display_name:'Main',objects:[],states:[state],input_actions:[],machine_logic:{model:'machines',seed:1,machines:[{machine_id:'m',display_name:'Machine',states:['start'],entry_state:'start',variable_writes:[],object_writes:[]}],routes:[],events:[],input_receivers:{},timer_receivers:{},flowcharts:[{flowchart_id:'flow',display_name:'Flow',parameters:[],outputs:[{output_id:'out',label:'Out'}],root:'end',nodes:[{node_id:'end',kind:'return',output_ref:'out'}]}]}};
 const document={project_revision:1,document:{project:{execution_semantics:'terminal_order_v1',entry_scene:'main'},scenes:[scene],assets:[],variables:[]}};
 function layout(i){return overview?{positions:{main:{x:i,y:0}},ports:{},probe:Array.from({length:4000},(_,j)=>({x:j,y:i}))}:{version:1,scenes:{main:{machines:{m:{x:0,y:0}},states:{start:{x:i,y:100}},flows:{},wireRoutes:{}}},probe:Array.from({length:4000},(_,j)=>({x:j,y:i}))};}
 props={document,scene,tool:'select',selection:{kind:'scene',id:'main'},preview:null,paused:false,layout:layout(0),busy:false,focusConnection:null,...Object.fromEntries(['setTool','select','addTrigger','addAction','placeWorkspaceAction','dropWorkspaceAction','dropAttachedAction','dropFlowAction','deleteTransition','apply','move','pinEntry','positionActions','positionWire','resize','placeGoToDraft'].map(k=>[k,noop]))};
 if(overview)props={doc:document,drafts:{},selected:'main',busy:false,inspector:null,cache:{get:()=>undefined},view:{current:undefined},layout:layout(0),...Object.fromEntries(['createDestination','renameDraft','removeDraft','configureDraft','choose','open','showUse','selectStart','attachMap','showNode','renameExit','create','move','port','edit','thumbnails'].map(k=>[k,noop]))};
 const originalDocument=JSON.stringify(document);
 const refs=[],documents=[];render();await new Promise(r=>setImmediate(r));global.gc();const before=process.memoryUsage().heapUsed;
 function update(i){const current={...document,document:{...document.document,probe:Array.from({length:1000},(_,j)=>({x:j,y:i}))}};props={...props,layout:layout(i),[overview?'doc':'document']:current};refs.push(new WeakRef(props.layout));documents.push(new WeakRef(current));render();}
 for(let i=1;i<=300;i++)update(i);
 await new Promise(r=>setImmediate(r));global.gc();await new Promise(r=>setImmediate(r));global.gc();
 const live=refs.reduce((n,r)=>n+!!r.deref(),0),retained=process.memoryUsage().heapUsed-before;
 function graphProps(element=output){if(Array.isArray(element?.props?.nodes))return element.props;for(const child of [element?.props?.children].flat()){const found=child&&graphProps(child);if(found)return found;}}
 const liveDocuments=documents.reduce((n,r)=>n+!!r.deref(),0);
 const result={label,iterations:refs.length,syntheticPointsPerLayout:4000,syntheticPointsPerDocument:1000,liveLayoutGenerations:live,liveDocumentGenerations:liveDocuments,retainedHeapBytes:retained,renderedNodes:graphProps().nodes.length};
 // Use real returned node callbacks; no DOM or Studio application is mounted.
 const events=[];props={...props,move:(...args)=>events.push(['move',...args]),select:(...args)=>events.push(['select',...args]),addTrigger:(...args)=>events.push(['trigger',...args]),port:(...args)=>events.push(['port',...args]),layout:layout(301)};render();
 checkNodeCallbacks(overview,graphProps,events);
 assert.equal(JSON.stringify(document),originalDocument,'Presentation callbacks must not mutate source');
 fs.mkdirSync('dist-test/browser',{recursive:true});fs.writeFileSync('dist-test/browser/graph-retention-'+label+'.json',JSON.stringify(result,null,2));console.log(result);
 global.retentionHarness={slots,output,props};React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE.H=saved;
 if(process.argv.includes('--snapshot')){await new Promise(r=>setImmediate(r));global.gc();require('node:v8').writeHeapSnapshot(path.resolve('dist-test/browser/graph-retention-'+label+'.heapsnapshot'));}
 if(process.argv.includes('--assert')){assert.ok(live<=3,'Old layout generations retained by editor callbacks');assert.ok(liveDocuments<=3,'Old project documents retained by editor callbacks');assert.ok(retained<8*1024*1024,'Unbounded retained graph heap');}
 unmount(slots);pending.length=0;frames.clear();output=null;props=null;delete global.retentionHarness;
 await new Promise(r=>setImmediate(r));global.gc();await new Promise(r=>setImmediate(r));global.gc();
 if(process.argv.includes('--unmount-snapshot'))require('node:v8').writeHeapSnapshot(path.resolve('dist-test/browser/graph-unmount.heapsnapshot'));
 if(!baseline){
  const afterUnmount=refs.reduce((n,r)=>n+!!r.deref(),0),documentsAfterUnmount=documents.reduce((n,r)=>n+!!r.deref(),0);
  assert.equal(afterUnmount,0,'Unmounted graph still retains layout generations');assert.equal(documentsAfterUnmount,0,'Unmounted graph still retains project documents');
  Object.assign(result,{callbackChecksPassed:true,sourceUnchanged:true,liveLayoutsAfterUnmount:afterUnmount,liveDocumentsAfterUnmount:documentsAfterUnmount});
  fs.writeFileSync('dist-test/browser/graph-retention-'+label+'.json',JSON.stringify(result,null,2));console.log('PASS callback arguments, source preservation and complete layout/document release on unmount');
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
