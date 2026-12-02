// Fresh repository-contained Firefox profile and an isolated React fixture;
// does not attach to the author's browser, load Studio, or access user projects.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist-test/firefox-react-timing'),profile=path.join(out,'profile'),temporary=path.join(out,'tmp');
const ps=(action,args=[])=>{const r=spawnSync('powershell.exe',['-NoProfile','-File',path.join(root,'tests/firefox-isolated.ps1'),'-Action',action,'-ProfileDirectory',profile,...args],{cwd:root,encoding:'utf8',windowsHide:true,env:{...process.env,TEMP:temporary,TMP:temporary}});if(r.status!==0)throw Error(r.stderr||r.stdout);return r.stdout.trim();};
(async()=>{
 fs.mkdirSync(profile,{recursive:true});fs.mkdirSync(temporary,{recursive:true});
 fs.writeFileSync(path.join(profile,'user.js'),'user_pref("browser.shell.checkDefaultBrowser", false);\nuser_pref("browser.cache.disk.enable", false);\nuser_pref("datareporting.policy.dataSubmissionEnabled", false);\n');
 const {build}=await import('vite');await build({configFile:false,root,publicDir:false,logLevel:'error',define:{'process.env.NODE_ENV':JSON.stringify('development')},build:{outDir:path.join(out,'bundle'),emptyOutDir:true,minify:false,lib:{entry:path.join(root,'tests/react-timing-firefox-entry.tsx'),formats:['es'],fileName:()=> 'probe.mjs'}}});
 let finish,deadline,pid;const done=new Promise(r=>finish=r);
 const server=http.createServer(async(req,res)=>{try{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><div id="root"></div><script type="module" src="/probe.mjs"></script>');return;}
  if(req.url==='/probe.mjs'){res.setHeader('Content-Type','text/javascript');res.end(fs.readFileSync(path.join(out,'bundle/probe.mjs')));return;}
  if(req.url==='/report'){let text='';for await(const c of req){text+=c;if(text.length>16384)throw Error('Report too large');}res.end('ok');finish(JSON.parse(text));return;}
  res.writeHead(404);res.end();
 }catch(e){res.writeHead(500);res.end(String(e));}});
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));pid=Number(ps('start',['-Url','http://127.0.0.1:'+server.address().port+'/']));assert.ok(pid>0);
  deadline=setTimeout(()=>finish({error:'60-second fixture timeout'}),60000);const report=await done;
  // React samples/filters fast renders, so emitted entries are not one per update.
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));assert.ok(!report.error,report.error);assert.ok(report.baselineReactMeasures>0,'Actual renderer must reproduce native timing retention');assert.equal(report.remainingReactMeasures,0);assert.equal(report.customMeasureCount,1);assert.ok(report.releasedMeasures>0,'Cleanup must consume actual React entries');console.log('PASS Firefox native React development performance-track cleanup',report);
 }finally{clearTimeout(deadline);if(pid)ps('stop',['-RootPid',String(pid)]);server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
