"use strict";
const path=require('node:path'),{spawnSync}=require('node:child_process');
(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,root:path.resolve('.'),publicDir:false,logLevel:'error',build:{outDir:'dist-test/graph-crossings',emptyOutDir:true,minify:false,lib:{entry:path.resolve('tests/browser-graph-crossings.test.tsx'),formats:['cjs'],fileName:()=> 'test.cjs'},rollupOptions:{external:[/^node:/,/^react(?:\/|$)/,/^react-dom(?:\/|$)/]}}});
 const result=spawnSync(process.execPath,['--test','dist-test/graph-crossings/test.cjs'],{stdio:'inherit',windowsHide:true});process.exitCode=result.status??1;
})().catch(error=>{console.error(error);process.exitCode=1;});
