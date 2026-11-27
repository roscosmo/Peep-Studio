const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async w=>{
 const js=s=>w.webContents.executeJavaScript(s),tick=ms=>new Promise(r=>setTimeout(r,ms));
 await js(fs.readFileSync('tests/browser-session-probe.js','utf8'));
 const samples=[],snapshot=()=>js(`globalThis[Symbol.for('peep-studio.session-probe.v1')].snapshot()`);
 const click=async label=>{await js(`document.querySelector('button[aria-label="'+${JSON.stringify(label)}+'"]').click()`);await tick(60);};
 await js(`document.querySelector('.scene-overview-card').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))`);await tick(250);samples.push({stage:'initial',resources:await snapshot()});
 for(let cycle=0;cycle<30;cycle++){for(const label of ['Scene','Map','Assets','Scene flow','Logic'])await click(label);if(cycle%5===4)samples.push({stage:'cycles_'+(cycle+1),resources:await snapshot()});}
 w.webContents.debugger.attach();await w.webContents.debugger.sendCommand('HeapProfiler.collectGarbage');await tick(500);samples.push({stage:'after_forced_gc',resources:await snapshot()});
 fs.writeFileSync('dist-test/browser/session-lifecycle-resources.json',JSON.stringify(samples,null,2));console.log('RESOURCE '+JSON.stringify(samples.map(s=>({stage:s.stage,resize:s.resources.resizeObservers,mutation:s.resources.mutationObservers,listeners:s.resources.windowDocumentListeners,finalized:s.resources.resizeFinalized}))));
 assert.equal(samples.at(-1).resources.windowDocumentListeners,samples[0].resources.windowDocumentListeners);console.log('PASS 150 workspace changes with forced-GC resource capture');
};
