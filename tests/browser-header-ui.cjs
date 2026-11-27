const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function(w){
 const js=async s=>{try{return await w.webContents.executeJavaScript(s)}catch(e){console.error(s);throw e}},pause=()=>new Promise(r=>setTimeout(r,300));
 const geometry=()=>js(`(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};return {width:innerWidth,bar:rect(document.querySelector('.app-bar')),brand:rect(document.querySelector('.brand')),buttons:[...document.querySelectorAll('.app-bar button')].map(b=>({label:b.getAttribute('aria-label'),disabled:b.disabled,...rect(b)})),groups:[...document.querySelectorAll('.toolbar-project,.file-actions,.brand,.workspace-tabs,.system-actions')].map(e=>({name:e.className,...rect(e)}))}})()`);
 const check=g=>{assert.ok(Math.abs(g.brand.x+g.brand.w/2-g.width/2)<1,'Brand centred');for(const b of g.buttons){assert.ok(b.y+b.h<=g.bar.y+g.bar.h+1,`${b.label} within header`);assert.ok(b.x>=0&&b.x+b.w<=g.width+1,`${b.label} within viewport ${g.width}`);}for(let i=0;i<g.groups.length;i++)for(let j=i+1;j<g.groups.length;j++){const a=g.groups[i],b=g.groups[j];assert.ok(!(a.x<b.x+b.w-1&&a.x+a.w>b.x+1&&a.y<b.y+b.h-1&&a.y+a.h>b.y+1),`Overlapping ${a.name}/${b.name} ${g.width}`);}};
 const baseline={};
 for(const width of [1920,1280,1024,760]){w.setSize(width,1000);await pause();const g=await geometry();check(g);baseline[width]=g;assert.deepEqual(await js(`[...document.querySelectorAll('.workspace-tabs button')].map(b=>b.getAttribute('aria-label'))`),['Scene flow','Scene','Logic','Map','Assets']);assert.ok(g.buttons.filter(b=>['Scene flow','Scene','Logic','Map','Assets','Undo','Redo'].includes(b.label)).every(b=>b.disabled));}
 w.setSize(1920,1000);await pause();await js(`document.querySelector('[aria-label="New project"]').click()`);
 for(let n=0;n<100;n++){if(await js(`!document.querySelector('.workspace-tabs button').disabled`))break;await pause();}
 for(const width of [1920,1280,1024,760]){w.setSize(width,1000);await pause();const g=await geometry();check(g);assert.deepEqual(g.buttons.map(({label,x,y,w,h})=>({label,x,y,w,h})),baseline[width].buttons.map(({label,x,y,w,h})=>({label,x,y,w,h})),`Stable launch/project positions ${width}`);}
 w.setSize(1920,1080);await pause();
 for(const label of ['Scene flow','Scene','Logic','Map','Assets']){await js(`document.querySelector('.workspace-tabs [aria-label="${label}"]').click()`);await pause();assert.equal(await js(`document.querySelector('.workspace-tabs [aria-pressed="true"]').getAttribute('aria-label')`),label);}
 await js(`document.querySelector('.workspace-tabs [aria-label="Scene flow"]').click()`);await pause();
 assert.ok(await js(`[...document.querySelectorAll('[aria-label="Scene flow tools"] img')].every(i=>i.complete&&i.naturalWidth>0)`));
 fs.writeFileSync('dist-test/browser/header-project-light.png',(await w.webContents.capturePage()).toPNG());
 await js(`document.querySelector('button[aria-label="Settings"]').click()`);await pause();await js(`document.querySelector('.settings-theme input').click()`);await pause();
 assert.ok(await js(`document.querySelector('.settings-panel').getBoundingClientRect().top>=document.querySelector('.app-bar').getBoundingClientRect().bottom`));
 await js(`document.querySelector('.settings-panel header button').click()`);await pause();
 fs.writeFileSync('dist-test/browser/header-project-dark.png',(await w.webContents.capturePage()).toPNG());
 w.setSize(1024,1000);await pause();fs.writeFileSync('dist-test/browser/header-tablet-dark.png',(await w.webContents.capturePage()).toPNG());
 console.log('PASS header: launch/project geometry at four widths; workspace navigation; icons; Settings; light/dark');
};
