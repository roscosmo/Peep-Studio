// Legacy composition fixture through public commands, in a separate pinned worker.
module.exports=async(w,archive,background,foreground)=>{
 const pin=require('../browser/runtime-release.json');
 return w.webContents.executeJavaScript(`(async()=>{
 const worker=new Worker(new URL('peepos/${pin.revision}/worker.js',location.href),{type:'module'}),pending=new Map();let id=0;
 worker.onmessage=({data})=>{const p=pending.get(data.id);pending.delete(data.id);data.error?p.reject(Error(JSON.stringify(data.error))):p.resolve(data.result)};
 const send=(kind,request)=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});worker.postMessage({id:n,kind,request})});
 const rpc=async(operation,params)=>{const r=await send('rpc',{protocol_version:1,id:String(++id),operation,params});if(!r.ok)throw Error(JSON.stringify(r.error));return r.result};
 try{
  await send('init');const {root}=await send('transport',{operation:'project.import',data_base64:${JSON.stringify(archive)}});let d=await rpc('project.load',{path:root});const scene=d.document.scenes[0],commands=[];
  for(const [id,layer] of [[${JSON.stringify(background)},'BACKGROUND'],[${JSON.stringify(foreground)},'UI']]){
   const object=scene.objects.find(o=>o.object_id===id);commands.push({kind:'object.delete',scene_id:scene.scene_id,object_id:id},{kind:'object.add',scene_id:scene.scene_id,object:{...object,layer}});
   for(const state of scene.states)for(const override of state.object_overrides??[])if(override.object_ref===id){const {object_ref,...properties}=override;commands.push({kind:'object_override.set',scene_id:scene.scene_id,state_id:state.state_id,object_id:id,properties});}
  }
  d=await rpc('project.apply_commands',{project_revision:d.project_revision,commands});await rpc('project.save',{project_revision:d.project_revision});return (await send('transport',{operation:'project.export',root})).data_base64;
 }finally{worker.terminate()}
 })()`);
};
