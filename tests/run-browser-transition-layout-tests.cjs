'use strict';
const path=require('node:path'),{spawnSync}=require('node:child_process');
(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,root:path.resolve('.'),publicDir:false,logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/')},build:{outDir:'dist-test/transition-layout',emptyOutDir:true,minify:false,lib:{entry:Object.fromEntries(['layout','projectArchive'].map(name=>[name,path.resolve('browser/src/'+name+'.ts')])),formats:['cjs'],fileName:(_format,name)=>name+'.js'}}});
 const result=spawnSync(process.execPath,['--test','tests/browser-transition-layout.test.cjs'],{stdio:'inherit',windowsHide:true});process.exitCode=result.status??1;
})().catch(error=>{console.error(error);process.exitCode=1;});
