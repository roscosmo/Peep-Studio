'use strict';
const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist-test','graph-gallery');
(async()=>{
 if(!out.startsWith(root+path.sep))throw Error('Gallery output must stay inside Studio');
 const {build}=await import('vite');
 await build({configFile:false,root,publicDir:false,cacheDir:path.join(root,'dist-test','graph-gallery-cache'),logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/'),'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:out,emptyOutDir:true,minify:false,lib:{entry:path.join(root,'tests','browser-graph-gallery.tsx'),formats:['es'],fileName:()=> 'gallery.js',cssFileName:'gallery'}}});
 fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><html><head><meta charset="utf-8"><title>Disposable graph gallery</title><link rel="stylesheet" href="./gallery.css"><style>html,body,#root{margin:0;width:100%;height:100%;overflow:hidden}</style></head><body><div id="root"></div><script type="module" src="./gallery.js"></script></body></html>');
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=spawnSync(require('electron'),[path.join(root,'tests','browser-graph-gallery-ui.cjs'),out],{cwd:root,env,stdio:'inherit',windowsHide:true});
 if(result.error)throw result.error;process.exitCode=result.status??1;
})().catch(error=>{console.error(error);process.exitCode=1;});
