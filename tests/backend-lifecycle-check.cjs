const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');
const { PassThrough, Writable } = require('node:stream');

function compiledModule(file, overrides, extras = {}) {
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../dist-electron', file), 'utf8'), {
    module, exports: module.exports, process,
    require: name => overrides[name] ?? require(name), ...extras,
  }, { filename: file });
  return module.exports;
}

(async () => {
  const children = [], timers = new Map(), disconnected = [];
  let timerId = 0;
  const { AuthoringSidecar } = compiledModule('authoringSidecar.js', {
    'node:child_process': { spawn: (python, args, options) => {
      assert.equal(options.windowsHide, true);
      assert(args.includes('service'));
      const child = new EventEmitter();
      Object.assign(child, { stdout: new PassThrough(), stderr: new PassThrough(), requests: [], killed: false });
      child.stdin = new Writable({ write(chunk, _encoding, callback) {
        child.requests.push(JSON.parse(chunk.toString())); callback();
      } });
      child.kill = () => { child.killed = true; };
      children.push(child); return child;
    } },
  }, { setTimeout: callback => { const id = ++timerId; timers.set(id, callback); return id; }, clearTimeout: id => timers.delete(id) });
  const service = new AuthoringSidecar('C:/test/PeepOS', reason => disconnected.push(reason));
  function reply(child, result, patch = {}) {
    child.stdout.write(JSON.stringify({ protocol_version: 1, id: child.requests.at(-1).id, ok: true, result, ...patch }) + '\n');
  }
  await assert.rejects(service.request('project.validate', {}), /BACKEND_DISCONNECTED/);
  assert.equal(children.length, 0, 'Project requests must not silently spawn a fresh session');
  let hello = service.request('service.hello', {});
  reply(children[0], { service_api_version: 82 }); await hello;
  const interrupted = assert.rejects(service.request('project.build_package', {}), /stopped/);
  service.stop(); await interrupted;
  assert(children[0].killed); assert.equal(timers.size, 0);
  hello = service.request('service.hello', {});
  children[0].emit('exit', 1, null);
  children[0].stdout.write('late output from old process\n');
  reply(children[1], { service_api_version: 83 });
  assert.equal((await hello).service_api_version, 83, 'Late old-process events cannot invalidate rediscovery');
  const crashed = assert.rejects(service.request('project.validate', {}), /exited/);
  children[1].emit('exit', 9, null); await crashed;
  await assert.rejects(service.request('project.load', {}), /BACKEND_DISCONNECTED/);
  hello = service.request('service.hello', {}); reply(children[2], {}); await hello;
  const details = { project_revision: 5, compatibility_report: { budgets: { status: 'blocked' } }, issues: [{ code: 'OVER_BUDGET' }] };
  const failedBuild = service.requestResult('project.build_package', {});
  reply(children[2], undefined, { ok: false, error: { code: 'PACKAGE_NOT_READY', message: 'Budget exceeded', details } });
  const failure = await failedBuild;
  assert.equal(failure.ok, false);
  assert.equal(failure.error.code, 'PACKAGE_NOT_READY');
  assert.equal(JSON.stringify(failure.error.details), JSON.stringify(details));
  const malformed = assert.rejects(service.request('project.validate', {}), /invalid protocol/);
  reply(children[2], {}, { protocol_version: 999 }); await malformed;
  assert(children[2].killed);
  hello = service.request('service.hello', {}); reply(children[3], {}); await hello;
  const timedOut = assert.rejects(service.request('project.save', {}), /outcome is unknown/);
  [...timers.values()][0](); await timedOut;
  assert(children[3].killed); assert.equal(timers.size, 0);
  assert.equal(disconnected.length, 4);

  const ipc = new EventEmitter(), invocations = [];
  ipc.invoke = (channel, ...args) => new Promise((resolve, reject) => invocations.push({ channel, args, resolve, reject }));
  let bridge;
  compiledModule('preload.js', { electron: { ipcRenderer: ipc, contextBridge: { exposeInMainWorld: (_name, value) => { bridge = value; } } } });
  const structured = bridge.serviceRequestResult('project.build_package', {});
  invocations.at(-1).resolve(failure);
  assert.equal(JSON.stringify(await structured), JSON.stringify(failure), 'IPC preserves structured diagnostics as plain data');
  const layoutParams = { project_revision: 2, layout_revision: 1, scene_id: 'test', layout: { nodes: {}, paths: {} } };
  const layoutEdit = bridge.setMachineMapLayout(layoutParams);
  assert.equal(invocations.at(-1).channel, 'peep:set-machine-map-layout');
  assert.equal(invocations.at(-1).args[0], layoutParams);
  invocations.at(-1).resolve({ ok: true, result: { studio_layout_only: true } });
  assert.equal((await layoutEdit).studio_layout_only, true);
  const staleLayout = assert.rejects(bridge.setMachineMapLayout(layoutParams), /session changed/);
  ipc.emit('peep:backend-disconnected', {}, 'lost');
  invocations.at(-1).resolve({ ok: true, result: { studio_layout_only: true } }); await staleLayout;
  const failedLayout = assert.rejects(bridge.setMachineMapLayout(layoutParams), /stale layout/);
  invocations.at(-1).resolve({ ok: false, error: { message: 'stale layout' } }); await failedLayout;
  const staleFailure = bridge.serviceRequestResult('project.build_package', {});
  ipc.emit('peep:backend-disconnected', {}, 'lost');
  invocations.at(-1).resolve(failure);
  assert.equal((await staleFailure).error.code, 'BACKEND_SESSION_CHANGED', 'Old errors cannot restore stale reports');
  const pending = assert.rejects(bridge.serviceRequest('project.build_package', {}), /session changed/);
  ipc.emit('peep:backend-disconnected', {}, 'lost');
  invocations.at(-1).resolve({ ok: true, result: { project_revision: 1 } }); await pending;
  let notifications = 0;
  const unsubscribe = bridge.onBackendDisconnected(() => notifications++);
  const restart = bridge.restartBackend();
  assert.equal(invocations.at(-1).channel, 'peep:restart-backend');
  ipc.emit('peep:backend-disconnected', {}, 'stopped');
  invocations.at(-1).resolve();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(invocations.at(-1).args[0], 'service.hello');
  invocations.at(-1).resolve({ ok: true, result: { service_api_version: 83 } });
  assert.equal((await restart).service_api_version, 83);
  assert.equal(notifications, 1); unsubscribe();
  const failedRestart = assert.rejects(bridge.restartBackend(), /session changed/);
  invocations.at(-1).resolve(); await new Promise(resolve => setImmediate(resolve));
  ipc.emit('peep:backend-disconnected', {}, 'crashed during discovery');
  invocations.at(-1).resolve({ ok: true, result: { service_api_version: 83 } }); await failedRestart;
  assert.equal(notifications, 1);
  console.log('Backend lifecycle and preload session tests passed (no GUI/process launch)');
})().catch(error => { console.error(error); process.exitCode = 1; });
