const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const {build}=await import('vite');await build({configFile:false,root:path.resolve('.'),publicDir:false,logLevel:'error',define:{'import.meta.env.BASE_URL':JSON.stringify('/')},build:{outDir:'dist-test/preview-resource-model',emptyOutDir:true,minify:false,lib:{entry:path.resolve('browser/src/preview.ts'),formats:['cjs'],fileName:()=> 'preview.cjs'}}});
 const {PreviewHost}=require('../dist-test/preview-resource-model/preview.cjs');const diagnostics=globalThis[Symbol.for('peep-studio.diagnostics.v1')];
 global.AudioContext=class{resume(){return Promise.resolve();}decodeAudioData(){return Promise.resolve({length:1000,numberOfChannels:2});}};
 const snapshot={project_revision:1,preview_revision:1};let restartRequired=false;const runtime={rpc:async op=>restartRequired&&op==='project.apply_commands'?{project_revision:2,preview_update:'restart_required'}:op==='project.audio_audition'?{audio:{wav_base64:'AA=='},cue:{volume:255}}:snapshot};
 const host=new PreviewHost(runtime),doc={project_revision:1,document:{audio_cues:[{cue_id:'beep'}]}};await host.unlock();
 await host.start(doc,'main');assert.equal(diagnostics.snapshot().gauges['audio.cachedBufferBytes'],8000);await host.pause();assert.equal(diagnostics.snapshot().gauges['audio.cachedBufferBytes'],8000);await host.resume();await host.stop();assert.equal(diagnostics.snapshot().gauges['audio.cachedBufferBytes'],0);
 for(let i=0;i<100;i++){await host.start(doc,'main');assert.equal(diagnostics.snapshot().gauges['audio.cachedBufferBytes'],8000);await host.stop();assert.equal(diagnostics.snapshot().gauges['audio.cachedBufferBytes'],0);}
 await host.start(doc,'main');restartRequired=true;await host.applyVisualEdit('project.apply_commands',{});assert.equal(host.snapshot,null);assert.equal(diagnostics.snapshot().gauges['audio.cachedBufferBytes'],0);
 console.log('PASS audio buffers survive Pause/Resume and release after Stop across 100 Run/Stop cycles');
})().catch(error=>{console.error(error);process.exitCode=1;});
