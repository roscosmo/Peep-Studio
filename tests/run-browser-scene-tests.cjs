const path=require('node:path');
(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,root:path.resolve('.'),publicDir:false,logLevel:'error',build:{outDir:'dist-test/browser-scene-model',emptyOutDir:true,minify:false,lib:{entry:Object.fromEntries(['sceneBackground','pendingGoTo','authoringFeedback','flowEndpoints','flowAuthoring','sceneExits','model','boundaryLayout','sceneAuthoring','entryThumbnails','graphCrossings','sceneFlowRouting','layout','projectArchive'].map(name=>[name,path.resolve('browser/src/'+name+'.ts')])),formats:['cjs'],fileName:(_format,name)=>name+'.js'}}});
 const r=require('node:child_process').spawnSync(process.execPath,['--test','tests/browser-scene-authoring.test.cjs'],{stdio:'inherit',windowsHide:true});process.exitCode=r.status??1;
})().catch(e=>{console.error(e);process.exitCode=1;});
