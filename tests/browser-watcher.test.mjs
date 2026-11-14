import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
const repo=fileURLToPath(new URL('../',import.meta.url));
const temporaryRoot=path.join(repo,'dist-test','watcher');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
test('development watcher retains a complete module during a split file write',async()=>{
 await mkdir(temporaryRoot,{recursive:true});
 const fixture=await mkdtemp(path.join(temporaryRoot,'case-'));
 const source=path.join(fixture,'component.ts');
 let server;
 try{
  await writeFile(source,'export const marker = "before";\n');
  server=await createServer({configFile:path.join(repo,'browser','vite.config.mts'),root:fixture,cacheDir:path.join(fixture,'.vite-test'),publicDir:false,logLevel:'silent',server:{port:0,open:false}});
  assert.equal(path.resolve(server.config.cacheDir),path.join(fixture,'.vite-test'));
  await server.listen();
  const port=server.httpServer.address().port;
  const read=async()=>{const response=await fetch(`http://127.0.0.1:${port}/component.ts`);assert.equal(response.status,200);return response.text();};
  assert.match(await read(),/before/);
  assert.equal(server.config.server.watch.awaitWriteFinish.stabilityThreshold,300);
  await writeFile(source,'');
  await delay(100);
  assert.match(await read(),/before/,'Do not cache the truncated intermediate file');
  await writeFile(source,'export const marker = "after";\n');
  let transformed='';
  for(let i=0;i<30;i++){
   await delay(100);transformed=await read();
   assert.match(transformed,/export/,'Every response must retain an export');
   if(transformed.includes('after'))break;
  }
  assert.match(transformed,/after/,'The settled replacement must invalidate the old module');
 }finally{
  await server?.close();
  const resolved=path.resolve(fixture);
  assert.ok(resolved.startsWith(path.resolve(temporaryRoot)+path.sep));
  await rm(resolved,{recursive:true,force:true});
 }
});
