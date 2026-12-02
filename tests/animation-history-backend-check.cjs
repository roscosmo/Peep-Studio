const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {AuthoringSidecar}=require('../dist-electron/authoringSidecar');
const {StudioProjectSession}=require('../dist-electron/studioProjectSession');
const {newProjectParameters}=require('../dist-test/src/projectCreation');
const {nativeTilesPng}=require('../dist-electron/nativeMaps');
const {LocalEditHistory}=require('../dist-test/src/useLocalEditHistory');
const {firmwareRoot}=require('./backend-paths.cjs');
const b=new AuthoringSidecar(firmwareRoot,()=>{}),session=new StudioProjectSession((op,p)=>b.requestResult(op,p));
const root=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'studio-animation-history-')),'Animation.peepproj');let current;
async function call(op,params={}){const r=await session.request(op,{...(current&&op!=='project.load'?{project_revision:current.project_revision}:{}),...params});assert(r.ok,JSON.stringify(r));if(r.result.document)current=r.result;return r.result;}
(async()=>{try{
 const hello=await call('service.hello');await call('project.create',newProjectParameters(root,hello));
 const assetPath='assets/sheet.png';fs.mkdirSync(path.join(root,'assets'),{recursive:true});fs.writeFileSync(path.join(root,assetPath),nativeTilesPng(16));
 const png=fs.readFileSync(path.join(root,assetPath));
 await call('project.apply_commands',{commands:[{kind:'asset.upsert',asset:{asset_id:'sheet',asset_type:'masked_1bpp',source_format:'png',source_path:assetPath,
  frames:[0,1].map(n=>({frame_id:`sheet_${n}`,source_rect:{x:n*16,y:0,width:16,height:16},pivot_x:0,pivot_y:0}))}}]});
 const imported=structuredClone(current.document),revision=current.project_revision;
 const catalog=path.join(root,current.document.project.asset_sources[0]);
 const readCatalog=()=>fs.existsSync(catalog)?fs.readFileSync(catalog,'utf8'):null,disk=readCatalog();
 const app=fs.readFileSync(path.resolve(__dirname,'../src/App.tsx'),'utf8');
 const code=app.slice(app.indexOf('  const startAssetAnimation ='),app.indexOf('  const createNormalizedAnimation ='));
 let selected,cleared=false;
 const context={canAuthorAnimations:true,busy:null,combineFrameIds:['sheet_0','sheet_1'],
  compiledAssetFrameById:new Map(imported.compiled_asset_frames.map(f=>[f.frame_id,f])),animationPolicies:['loop'],animationNameCapability:null,animationClips:[],nextAnimationId:()=> 'walk',
  setAnimationNormalizeDraft(){},selectAssetRecord(v){selected=v;},setCombineFrameIds(v){cleared=v.length===0;},setMessage(){},
  applySceneObjectCommands:async commands=>{await call('project.apply_commands',{commands});return true;}};
 vm.runInNewContext(code+'\nglobalThis.create=startAssetAnimation;',context);await context.create();
 assert.deepEqual(structuredClone(selected),{kind:'animation',clipId:'walk'});assert(cleared);assert(current.project_revision!==revision);
 assert.deepEqual(current.document.assets,imported.assets);assert.equal(current.document.animations.length,1);
 const created=structuredClone(current.document);
 await call('project.undo');assert.deepEqual(current.document,imported,'first Undo removes the animation, not its source import');
 await call('project.redo');assert.deepEqual(current.document,created);
 // Save is explicit: neither creation nor history writes the asset catalog or PNG.
 assert.equal(readCatalog(),disk);assert.deepEqual(fs.readFileSync(path.join(root,assetPath)),png);
 await call('project.save');await call('project.load',{path:root});assert.deepEqual(current.document,created);
 // A rejected creation must keep the selection so the author can correct/retry it.
 cleared=false;selected=null;context.applySceneObjectCommands=async()=>false;await context.create();assert.equal(selected,null);assert(!cleared);
 // Mixed sizes remain a preparation step. Undo/redo its form before reaching import history.
 const normalization=new LocalEditHistory(null);context.compiledAssetFrameById.set('sheet_1',{...context.compiledAssetFrameById.get('sheet_1'),width:32});
 context.setAnimationNormalizeDraft=v=>normalization.edit(v);context.setAssetSelection=()=>{};
 await context.create();assert(normalization.value);assert(normalization.step('project.undo'));assert.equal(normalization.value,null);assert(normalization.step('project.redo'));assert.equal(normalization.value.frameIds.length,2);
 assert.deepEqual(current.document.assets,imported.assets);
 console.log('Actual animation toolbar + public backend: source-preserving creation, first Undo, Redo, rejection, mixed-size preparation, explicit Save/reopen and unchanged PNG passed.');
}finally{b.stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
