// Generate editor glyph rows using only the pinned public asset compiler.
module.exports=async w=>{
 const pin=require('../browser/runtime-release.json');
 const result=await w.webContents.executeJavaScript(`(async()=>{
 const worker=new Worker(new URL('peepos/${pin.revision}/worker.js',location.href),{type:'module'});let id=0;const pending=new Map();worker.onmessage=({data})=>{const p=pending.get(data.id);pending.delete(data.id);data.error?p.reject(Error(JSON.stringify(data.error))):p.resolve(data.result)};
 const send=(kind,request)=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});worker.postMessage({id:n,kind,request})});
 const rpc=async(operation,params)=>{const r=await send('rpc',{protocol_version:1,id:String(++id),operation,params});if(!r.ok)throw Error(JSON.stringify(r.error));return r.result;};
 try{await send('init');const {root}=await send('transport',{operation:'project.allocate'});const d=await rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
 const chars=Array.from({length:95},(_,i)=>String.fromCharCode(32+i));const commands=chars.flatMap((text,i)=>i===0?[]:[{kind:'asset.upsert',asset:{asset_id:'glyph_'+i,asset_type:'masked_1bpp',source_format:'system_font_text',font_id:'peepshow.system.8x8.basic.v1',text,scale:1,frames:[{frame_id:'glyph_'+i+'.frame',pivot_x:0,pivot_y:0}]}}]);
 let r=d;for(let i=0;i<commands.length;i+=48)r=await rpc('project.apply_commands',{project_revision:r.project_revision,commands:commands.slice(i,i+48)});return {font_id:'peepshow.system.8x8.basic.v1',source_revision:'${pin.revision}',first_codepoint:32,rows:chars.map((_,i)=>{if(i===0)return Array(8).fill(0);const f=r.document.compiled_asset_frames.find(f=>f.asset_id==='glyph_'+i);if(f.width!==8||f.height!==8)throw Error('Unexpected glyph bounds');return [...Uint8Array.from(atob(f.pixels_base64),c=>c.charCodeAt(0))]})};}finally{worker.terminate()}
 })()`);
 if(process.env.STUDIO_VERIFY_FONT==='1'){require('node:assert/strict').deepEqual(result,require('../browser/src/systemFont.json'));console.log('PASS all 95 editor glyphs equal the pinned public compiler');}else{require('node:fs').writeFileSync('browser/src/systemFont.json',JSON.stringify(result)+'\n');console.log('Generated 95 system glyphs from pinned public compiler');}
};
