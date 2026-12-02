(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,publicDir:false,logLevel:'error',define:{'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:'dist-test/gesture-exits-ui',emptyOutDir:true,lib:{entry:'tests/gesture-exits-preview.tsx',formats:['iife'],name:'GesturePreview',fileName:()=> 'preview.js'}}});
 const fs=require('node:fs');fs.writeFileSync('dist-test/gesture-exits-ui/index.html','<link rel="stylesheet" href="peep-studio.css"><div id="root"></div><script src="preview.js"></script>');
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),['tests/gesture-exits-ui.cjs'],{env,stdio:'inherit',windowsHide:true});process.exitCode=r.status??1;
})();
