const {spawnSync}=require('node:child_process');
(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,publicDir:false,logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/')},build:{outDir:'dist-test/diagnostic-context',emptyOutDir:true,lib:{entry:'tests/browser-diagnostic-context.test.tsx',formats:['cjs'],fileName:()=> 'test.cjs'},rollupOptions:{external:[/^node:/,/^react(?:\/|$)/,/^react-dom(?:\/|$)/]}}});
 const result=spawnSync(process.execPath,['--test','dist-test/diagnostic-context/test.cjs'],{stdio:'inherit',windowsHide:true});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
})().catch(error=>{console.error(error);process.exitCode=1;});
