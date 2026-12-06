const {spawnSync}=require('node:child_process');const env={...process.env,STUDIO_TEST_FLOW_DRAFT_ACTIONS_UI:'1'};delete env.ELECTRON_RUN_AS_NODE;
const r=spawnSync(require('electron'),['tests/browser-website.cjs'],{env,stdio:'inherit',windowsHide:true});process.exitCode=r.status??1;
