/** Repeatable development regression; never opens or modifies the author's project. */
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
function run(executable,args,env=process.env){const result=spawnSync(executable,args,{cwd:root,env,stdio:'inherit',windowsHide:true});if(result.error)throw result.error;if(result.status!==0)process.exit(result.status??1);}
for(const script of ['scripts/install-browser-runtime.cjs','scripts/sync-peepos-contract.cjs'])run(process.execPath,[script,'--verify']);
run(process.execPath,['node_modules/typescript/bin/tsc','-p','browser/tsconfig.json']);
for(const script of ['tests/run-checked-edges.cjs','tests/run-output-actions.cjs','tests/run-checked-conversion.cjs','tests/run-movement-editing.cjs','tests/run-debug-movement-adapter.cjs'])run(process.execPath,[script]);
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
run(require('electron'),['tests/browser-checked-movement.cjs'],env);
run(require('electron'),['tests/browser-movement-editor.cjs'],env);
