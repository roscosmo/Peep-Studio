const assert=require('node:assert/strict');
module.exports=async function verify(w,selector='.workspace-chrome'){
 const result=await w.webContents.executeJavaScript('('+inspect.toString()+')('+JSON.stringify(selector)+')');
 assert.deepEqual(result.errors,[],result.errors.join('\n'));
 return result;
};
function inspect(selector){
 const root=document.querySelector(selector),errors=[],visible=e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
 const check=(v,s)=>{if(!v)errors.push(s)},name=e=>e.getAttribute('aria-label')||e.textContent.trim(),near=(a,b)=>Math.abs(a-b)<.5;
 const tools=[...root.querySelectorAll('.workspace-panel .workspace-tool')].filter(visible);
 for(const e of tools){
  const r=e.getBoundingClientRect(),label=name(e);check(near(r.height,56),label+' height '+r.height);
  if(!e.matches('.workspace-tool-text,.workspace-visibility,.workspace-chevron'))check(near(r.width,56),label+' width '+r.width);
  for(const img of e.querySelectorAll('.workspace-tool-icon,.view-tool-icon')){const i=img.getBoundingClientRect();check(near(i.width,44)&&near(i.height,44),label+' artwork '+i.width+' x '+i.height);}
  const panel=e.closest('.workspace-panel'),p=panel.getBoundingClientRect();
  if(panel.dataset.leftOpen!=='true'&&panel.dataset.viewOpen!=='true')check(r.left>=p.left&&r.right<=p.right+.5&&r.top>=p.top&&r.bottom<=p.bottom+.5,label+' escapes its fitted panel');
  const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);check(hit?.closest('.workspace-tool')===e,label+' is overlapped by '+hit?.outerHTML.slice(0,120));
 }
 const palette=[...root.querySelectorAll('.palette button')].filter(visible);
 for(const e of palette){const r=e.getBoundingClientRect(),i=e.querySelector('img').getBoundingClientRect();check(near(r.width,72)&&near(r.height,76),name(e)+' palette size '+r.width+' x '+r.height);check(near(i.width,44)&&near(i.height,44),name(e)+' palette artwork size');}
 const palettePanel=root.querySelector('.palette'),leftPanel=root.querySelector('.workspace-panel-left');
 if(palettePanel&&visible(palettePanel)){const p=palettePanel.getBoundingClientRect(),r=root.getBoundingClientRect();check(near(p.top-r.top,visible(leftPanel)?90:8),'Palette reserves space for an absent left control panel');}
 const panels=[...root.querySelectorAll('.workspace-panel')].filter(visible);for(const p of panels)check(near(p.getBoundingClientRect().height,74),'Panel height is inconsistent');
 const selected=[...root.querySelectorAll('.workspace-panel .workspace-tool:not(.workspace-visibility),.palette button')].filter(e=>visible(e)&&e.matches('[aria-pressed=true],[aria-selected=true],[aria-expanded=true]'));
 const selectedStyles=[...new Set(selected.map(e=>{const s=getComputedStyle(e);return JSON.stringify([s.backgroundColor,s.borderColor,s.boxShadow]);}))];check(selectedStyles.length<=1,'Selected controls use different state styles: '+selectedStyles.join(';'));
 return {errors,selectedStyles,tools:tools.length,palette:palette.length,panels:panels.length};
}
