const path=require('node:path'),{spawnSync}=require('node:child_process');
const env={...process.env,STUDIO_TEST_FONTS:'1'};if(process.argv.includes('--verify-system-font')){env.STUDIO_GENERATE_FONT='1';env.STUDIO_VERIFY_FONT='1';}if(process.argv.includes('--inspectors-only'))env.STUDIO_TEST_FONT_INSPECTORS_ONLY='1';delete env.ELECTRON_RUN_AS_NODE;
const result=spawnSync(require('electron'),[path.join(__dirname,'browser-website.cjs')],{cwd:path.resolve(__dirname,'..'),env,stdio:'inherit',windowsHide:true});if(result.error)console.error(result.error);process.exitCode=result.status??1;
