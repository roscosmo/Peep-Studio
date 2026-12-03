(async()=>{
 const {build}=await import('vite');
 await build({configFile:false,publicDir:false,logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/')},build:{outDir:'dist-test/flow-facing',emptyOutDir:true,lib:{entry:'tests/browser-flow-facing.test.tsx',formats:['cjs'],fileName:()=> 'facing.test.cjs'},rollupOptions:{external:[/^node:/,/^react(?:\/|$)/,/^react-dom(?:\/|$)/]}}});
 const {spawnSync}=require('node:child_process');const r=spawnSync(process.execPath,['--test','dist-test/flow-facing/facing.test.cjs'],{stdio:'inherit',windowsHide:true});process.exitCode=r.status??1;
})().catch(e=>{console.error(e);process.exitCode=1;});
