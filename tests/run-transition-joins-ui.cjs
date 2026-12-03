const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
const r=require('node:child_process').spawnSync(require('electron'),['tests/browser-transition-joins.cjs'],{env,stdio:'inherit',windowsHide:true});
if(r.error)console.error(r.error);process.exitCode=r.status??1;
