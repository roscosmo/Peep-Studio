// Construct compatibility source using public transactions only, in an isolated worker.
module.exports=async(w,archive)=>{
 const pin=require('../browser/runtime-release.json');
 return w.webContents.executeJavaScript(`(async()=>{
 const worker=new Worker(new URL('peepos/${pin.revision}/worker.js',location.href),{type:'module'}),pending=new Map();let id=0;
 worker.onmessage=({data})=>{const p=pending.get(data.id);pending.delete(data.id);data.error?p.reject(Error(JSON.stringify(data.error))):p.resolve(data.result)};
 const send=(kind,request)=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});worker.postMessage({id:n,kind,request})});
 const rpc=async(operation,params)=>{const r=await send('rpc',{protocol_version:1,id:String(++id),operation,params});if(!r.ok)throw Error(JSON.stringify(r.error));return r.result};
 try{await send('init');const {root}=await send('transport',{operation:'project.import',data_base64:${JSON.stringify(archive)}});let d=await rpc('project.load',{path:root});d=await rpc('project.apply_commands',{project_revision:d.project_revision,commands:[{kind:'scene.background.set',scene_id:'main',mode:'white'}]});if(!d.execution_issues.some(i=>i.code==='AUTHORING_BACKGROUND_INCOMPLETE'))throw Error('Missing compatibility readiness issue');await rpc('project.save',{project_revision:d.project_revision});return (await send('transport',{operation:'project.export',root})).data_base64;}finally{worker.terminate()}
 })()`);
};
