'use strict';
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const env={...process.env,STUDIO_TEST_CONDITION_JOINS_UI:'1'};
delete env.ELECTRON_RUN_AS_NODE;
const result=spawnSync(require('electron'),[path.join(root,'tests/browser-website.cjs')],{cwd:root,env,stdio:'inherit',windowsHide:true});
if(result.error)console.error(result.error);
process.exitCode=result.status??1;
