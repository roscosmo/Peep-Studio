'use strict';
const path=require('node:path'),{spawnSync}=require('node:child_process');
(async()=>{
 const root=path.resolve(__dirname,'..'),{build}=await import('vite');
 await build({configFile:false,root,publicDir:false,logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/'),'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:'dist-test/input-policy-host',emptyOutDir:true,lib:{entry:path.join(__dirname,'browser-input-policy.tsx'),formats:['es'],fileName:()=> 'host.mjs'}}});
 await build({configFile:path.join(root,'browser/vite.config.mts'),publicDir:false,logLevel:'error',build:{outDir:path.join(root,'dist-test/debugger-site'),emptyOutDir:true}});
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=spawnSync(require('electron'),[path.join(__dirname,'browser-input-policy.cjs')],{cwd:root,env,stdio:'inherit',windowsHide:true});
 if(result.error)throw result.error;process.exitCode=result.status??1;
})().catch(e=>{console.error(e);process.exitCode=1;});
