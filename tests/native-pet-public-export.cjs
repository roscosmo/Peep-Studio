const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { spawn } = require('node:child_process');
const { canBuildProject } = require('../dist-test/src/exportReadiness.js');

const root = path.resolve(__dirname, '../../..');
const flowcharts = process.argv.includes('--flowcharts');
const retained = process.argv.includes('--retained');
const projectPath = path.join(root, retained ? 'build/retained_pet_hardware/pet.peepproj' : flowcharts ? 'build/flowchart_pet_bench/pet.peepproj' : 'examples/authoring/native_v2_pet_machines.peepproj');
const outputPath = path.join(root, retained ? 'tools/peep-studio/dist/api64-retained-export/retained_pet.egg' : flowcharts ? 'tools/peep-studio/dist/api61-flowchart-export/flowchart_pet.egg' : 'tools/peep-studio/dist/api58-machine-export/pet_machines.egg');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
function sourceHashes(directory) {
  return fs.readdirSync(directory, { withFileTypes:true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? sourceHashes(file) : [[path.relative(projectPath,file),hash(fs.readFileSync(file))]];
  }).sort(([a],[b]) => a.localeCompare(b));
}
const before = sourceHashes(projectPath);
const child = spawn(process.env.PEEPSHOW_PYTHON || 'python', ['-u','tools/authoring/egg_tool.py','service'], {
  cwd:root, windowsHide:true,
});
let nextId = 0;
let revision;
const pending = new Map();
function rejectPending(error) {
  for (const request of pending.values()) request.reject(error);
  pending.clear();
}
const closed = new Promise((resolve) => child.once('close', () => {
  rejectPending(new Error('Authoring service closed'));
  resolve();
}));
child.on('error', rejectPending);
child.stderr.on('data', (data) => process.stderr.write(data));
readline.createInterface({input:child.stdout}).on('line', (line) => {
  try {
    const response = JSON.parse(line);
    const request = pending.get(response.id);
    pending.delete(response.id);
    if (response.ok) request?.resolve(response.result);
    else request?.reject(new Error(JSON.stringify(response.error)));
  } catch (error) { rejectPending(error); }
});
const watchdog = setTimeout(() => {
  rejectPending(new Error('Public pet build timed out'));
  child.kill();
},60000);
async function call(operation, params = {}) {
  const id = String(++nextId);
  const result = await new Promise((resolve,reject) => {
    pending.set(id,{resolve,reject});
    child.stdin.write(JSON.stringify({protocol_version:1,id,operation,params:{
      ...(revision === undefined ? {} : {project_revision:revision}),...params,
    }})+'\n');
  });
  revision = result.project_revision ?? revision;
  return result;
}
(async () => {
  try {
    const hello = await call('service.hello');
    if (flowcharts) assert.equal(hello.scene_machines.flowcharts.export,true);
    const loaded = await call('project.load',{path:projectPath});
    assert(canBuildProject(hello,loaded),'Studio public export must be enabled');
    assert.deepEqual(loaded.build_issues,[]);
    const result = await call('project.build_package');
    const bytes = Buffer.from(result.package.blob_base64,'base64');
    const sha256 = hash(bytes);
    assert.equal(bytes.length,retained ? 17888 : flowcharts ? 17040 : 16816);
    assert.equal(sha256,retained ? '178e1fa63f0be0f0aa81a339d05dace4964849e212ef709b0c396107c75883ca' : flowcharts ? '78b281d986ddb668754f02e4d670283c26b26c6e465c3bf34abde2e6f7b78754' : '5bd84e4dfc2fd4b0fe419253e26d50404845c0306ad57b85cb90c58ca15b7e86');
    assert.equal(result.package.size_bytes,bytes.length);
    assert.equal(result.package.sha256,sha256);
    assert.deepEqual(sourceHashes(projectPath),before,'Source fixture must remain unchanged');
    fs.mkdirSync(path.dirname(outputPath),{recursive:true});
    fs.writeFileSync(outputPath,bytes);
    console.log(JSON.stringify({api:hello.service_api_version,projectPath,outputPath,size:bytes.length,sha256,
      profile:result.package.export_profile_id,buildIssues:loaded.build_issues,sourceUnchanged:true},null,2));
  } finally {
    clearTimeout(watchdog);
    child.kill();
    await closed;
  }
})().catch((error) => { console.error(error); process.exitCode=1; });
