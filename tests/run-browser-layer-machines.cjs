(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:'dist-test/layer-machines',emptyOutDir:true,lib:{entry:'browser/src/layerMachines.ts',formats:['cjs'],fileName:()=> 'model.cjs'}}});
 const result=require('node:child_process').spawnSync(process.execPath,['--test','tests/browser-layer-machines.test.cjs'],{stdio:'inherit',windowsHide:true});process.exitCode=result.status;
})().catch(e=>{console.error(e);process.exitCode=1;});
