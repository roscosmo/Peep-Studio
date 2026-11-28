// Runs isolated GUI suites in order; their Chromium profiles must not overlap.
const path=require('node:path'),{spawnSync}=require('node:child_process');
for(const file of ['run-browser-header-ui.cjs','run-browser-theme-ui.cjs','run-browser-fonts-ui.cjs','run-browser-background-ui.cjs','run-browser-placement-layers-ui.cjs','run-browser-placement-inspectors-ui.cjs','run-browser-placement-snap-ui.cjs','run-browser-placement-drag-ui.cjs']){
 const result=spawnSync(process.execPath,[path.join(__dirname,file)],{cwd:path.resolve(__dirname,'..'),env:process.env,stdio:'inherit',windowsHide:true});
 if(result.error)console.error(result.error);
 if(result.status!==0){process.exitCode=result.status??1;break;}
}
