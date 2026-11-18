import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildGame,gameFilename} from '../browser/src/buildGame.ts';
const bytes=Buffer.from([0,255,12,128,45]);
const result={project_revision:7,package:{blob_base64:bytes.toString('base64'),sha256:createHash('sha256').update(bytes).digest('hex')}};
test('build passes current revision, preserves bytes and never calls Save',async()=>{
 const calls:unknown[]=[];
 const runtime={rpc:async(operation:string,params:unknown)=>{calls.push([operation,params]);return result;}};
 const artifact=await buildGame(runtime as any,7);
 assert.deepEqual(Buffer.from(artifact.bytes),bytes);
 assert.deepEqual(calls,[['project.build_package',{project_revision:7}]]);
});
test('reject stale revision, empty output, and corrupt checksum',async()=>{
 for(const bad of [{...result,project_revision:8},{...result,package:{...result.package,blob_base64:''}},{...result,package:{...result.package,sha256:'bad'}}])
  await assert.rejects(buildGame({rpc:async()=>bad} as any,7));
});
test('preserve backend diagnostic details',async()=>{
 const error=Object.assign(Error('Not ready'),{details:{issues:[{path:'scenes[main]',message:'Unfinished'}]}});
 await assert.rejects(buildGame({rpc:async()=>{throw error;}} as any,7),e=>e===error);
});
test('safe egg filename',()=>{assert.equal(gameFilename('Dungeon'),'Dungeon.egg');assert.equal(gameFilename('a/b: c'),'a_b_ c.egg');assert.equal(gameFilename(''),'Game.egg');});
