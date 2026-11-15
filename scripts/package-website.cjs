'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{spawnSync}=require('node:child_process'),{createHash}=require('node:crypto'),{deflateRawSync}=require('node:zlib');
const root=path.resolve(__dirname,'..'),pin=require('../browser/runtime-release.json');
const hash=b=>createHash('sha256').update(b).digest('hex');
function run(bin,args,env=process.env){const result=spawnSync(bin,args,{cwd:root,env,stdio:'inherit',windowsHide:true});if(result.error)throw result.error;if(result.status!==0)throw Error(`${bin} exited ${result.status}`);}
const crcTable=Array.from({length:256},(_,i)=>{for(let n=0;n<8;n++)i=(i&1)?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
function crc(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
// Standard ZIP, generated with Node only so packaging also works on Linux.
function zip(files){const chunks=[],central=[];let offset=0;
 for(const [name,bytes] of files){const filename=Buffer.from(name),packed=deflateRawSync(bytes),checksum=crc(bytes),h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(8,8);h.writeUInt16LE(33,12);h.writeUInt32LE(checksum,14);h.writeUInt32LE(packed.length,18);h.writeUInt32LE(bytes.length,22);h.writeUInt16LE(filename.length,26);chunks.push(h,filename,packed);
 const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(8,10);c.writeUInt16LE(33,14);c.writeUInt32LE(checksum,16);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(bytes.length,24);c.writeUInt16LE(filename.length,28);c.writeUInt32LE(offset,42);central.push(c,filename);offset+=h.length+filename.length+packed.length;
 }const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...chunks,directory,end]);}
async function filesIn(dir,prefix=''){const result=[];for(const entry of (await fs.readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){if(entry.isSymbolicLink())throw Error('Symlink in website: '+entry.name);const name=prefix+entry.name;if(entry.isDirectory())result.push(...await filesIn(path.join(dir,entry.name),name+'/'));else if(entry.isFile())result.push([name,await fs.readFile(path.join(dir,entry.name))]);}return result;}
async function main(){
 await require('./install-browser-runtime.cjs').verify();
 run(process.execPath,[path.join(path.dirname(require.resolve('typescript/package.json')),'bin/tsc'),'-p','browser/tsconfig.json']);
 run(process.execPath,[path.join(root,'node_modules/vite/bin/vite.js'),'build','--config','browser/vite.config.mts','--base','/peep-studio/']);
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 run(require('electron'),['tests/browser-website.cjs'],env);
 const files=await filesIn(path.join(root,'dist-browser'));
 // Never ship another installed backend accidentally.
 const shipped=files.filter(([name])=>!name.startsWith('peepos/')||name.startsWith(`peepos/${pin.revision}/`));
 const git=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',windowsHide:true});
 const report=JSON.parse(await fs.readFile(path.join(root,'dist-test/browser/website-acceptance.json'),'utf8'));
 const metadata={format:1,built_at:new Date().toISOString(),base:'/peep-studio/',studio_commit:git.status===0?git.stdout.trim():null,source_note:'Built from working tree; may include uncommitted changes.',backend:pin,acceptance:report,files:shipped.map(([name,bytes])=>({path:name,bytes:bytes.length,sha256:hash(bytes)}))};
 shipped.push(['deployment.json',Buffer.from(JSON.stringify(metadata,null,2))],['.nojekyll',Buffer.alloc(0)]);
 const archive=zip(shipped.map(([name,bytes])=>['peep-studio/'+name,bytes]));
 const output=path.join(root,'dist-website');await fs.mkdir(output,{recursive:true});
 const temporary=path.join(output,'peep-studio.zip.tmp');await fs.writeFile(temporary,archive);await fs.rename(temporary,path.join(output,'peep-studio.zip'));
 await fs.writeFile(path.join(output,'peep-studio.zip.sha256'),hash(archive)+'  peep-studio.zip\n');
 console.log(`Website verified and packaged: dist-website/peep-studio.zip (${(archive.length/1048576).toFixed(1)} MiB). Not published.`);
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={zip};
