import {useEffect} from 'react';

/** One tooltip surface for authored titles, including dynamically mounted controls. */
export function StudioTooltips(){
 useEffect(()=>{
  const tip=document.createElement('div');tip.id='studio-tooltip';tip.className='studio-tooltip';tip.role='tooltip';tip.hidden=true;document.body.append(tip);
  let target:Element|null=null,timer:ReturnType<typeof setTimeout>|undefined;
  const hide=()=>{clearTimeout(timer);tip.hidden=true;if(target){const ids=(target.getAttribute('aria-describedby')??'').split(' ').filter(id=>id&&id!==tip.id);if(ids.length)target.setAttribute('aria-describedby',ids.join(' '));else target.removeAttribute('aria-describedby');}target=null;};
  const migrate=(root:Element)=>{
   for(const el of [root,...root.querySelectorAll('[title]')])if(el.hasAttribute('title')){el.setAttribute('data-studio-tooltip',el.getAttribute('title')??'');el.removeAttribute('title');}
  };
  migrate(document.body);
  const observer=new MutationObserver(records=>{for(const record of records){if(record.type==='attributes')migrate(record.target as Element);else for(const node of record.addedNodes)if(node instanceof Element)migrate(node);}if(target&&!target.isConnected)hide();});
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['title']});
  const find=(node:EventTarget|null)=>node instanceof Element?node.closest('[data-studio-tooltip],.workspace-tool[aria-label],.asset-icon-only[aria-label]'):null;
  const show=(el:Element|null)=>{
   if(el===target)return;hide();if(!el)return;
   const label=el.getAttribute('data-studio-tooltip')??el.getAttribute('aria-label');if(!label)return;target=el;
   timer=setTimeout(()=>{if(!el.isConnected)return;tip.textContent=label;tip.hidden=false;tip.style.left='0px';tip.style.top='0px';const r=el.getBoundingClientRect(),t=tip.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-t.width-8,r.left+(r.width-t.width)/2))+'px';tip.style.top=Math.max(8,r.bottom+t.height+16<innerHeight?r.bottom+8:r.top-t.height-8)+'px';el.setAttribute('aria-describedby',((el.getAttribute('aria-describedby')??'')+' '+tip.id).trim());},450);
  };
  const over=(e:PointerEvent)=>{if(e.pointerType!=='touch'&&!e.buttons)show(find(e.target));};
  const out=(e:PointerEvent)=>{if(find(e.relatedTarget)!==target)hide();};
  const focus=(e:FocusEvent)=>show(find(e.target));
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')hide();};
  document.addEventListener('pointerover',over);document.addEventListener('pointerout',out);document.addEventListener('pointerdown',hide);document.addEventListener('focusin',focus);document.addEventListener('focusout',hide);document.addEventListener('keydown',key);document.addEventListener('scroll',hide,true);window.addEventListener('blur',hide);window.addEventListener('resize',hide);
  return()=>{hide();observer.disconnect();tip.remove();document.removeEventListener('pointerover',over);document.removeEventListener('pointerout',out);document.removeEventListener('pointerdown',hide);document.removeEventListener('focusin',focus);document.removeEventListener('focusout',hide);document.removeEventListener('keydown',key);document.removeEventListener('scroll',hide,true);window.removeEventListener('blur',hide);window.removeEventListener('resize',hide);};
 },[]);
 return null;
}
