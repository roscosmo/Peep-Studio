'use strict';
const path=require('node:path'),{spawnSync}=require('node:child_process');
const env={...process.env,STUDIO_TEST_STATE_TRANSITIONS_UI:'1'};delete env.ELECTRON_RUN_AS_NODE;
const result=spawnSync(require('electron'),[path.join(__dirname,'browser-website.cjs')],{cwd:path.resolve(__dirname,'..'),env,stdio:'inherit',windowsHide:true});
if(result.error)console.error(result.error);process.exitCode=result.status??1;
