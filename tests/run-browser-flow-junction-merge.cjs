const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
const result=require('node:child_process').spawnSync(require('electron'),['tests/browser-flow-junction-merge.cjs'],{env,stdio:'inherit',windowsHide:true});if(result.error)console.error(result.error);process.exitCode=result.status??1;
