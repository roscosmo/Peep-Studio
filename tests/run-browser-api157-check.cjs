'use strict';
const path=require('node:path'),{spawnSync}=require('node:child_process');
(async()=>{
 const root=path.resolve(__dirname,'..'),{build}=await import('vite');
 await build({configFile:false,root,publicDir:false,logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/'),'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:'dist-test/browser-host',emptyOutDir:true,lib:{entry:path.join(root,'tests/browser-host-entry.ts'),formats:['es'],fileName:()=> 'host.mjs'}}});
 const env={...process.env,...(process.argv.includes('--workspace')?{STUDIO_TEST_LOGIC_WORKSPACE:'1'}:process.argv.includes('--pending-goto')?{STUDIO_TEST_PENDING_GOTO_ONLY:'1'}:process.argv.includes('--scene-delete-export')?{STUDIO_TEST_SCENE_DELETE_EXPORT:'1'}:{STUDIO_TEST_API157_ONLY:'1'})};delete env.ELECTRON_RUN_AS_NODE;
 const result=spawnSync(require('electron'),[path.join(root,'tests/browser-runtime-check.cjs')],{cwd:root,env,stdio:'inherit',windowsHide:true});
 if(result.error)throw result.error;process.exitCode=result.status??1;
})().catch(error=>{console.error(error);process.exitCode=1;});
