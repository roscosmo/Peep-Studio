"use strict";
// Headless public-worker acceptance, not UI automation of Studio.
const { app, BrowserWindow } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const http = require("node:http");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist-test/browser");
app.setPath("userData", path.join(output, "electron-profile"));
app.setPath("crashDumps", path.join(output, "crashes"));
app.commandLine.appendSwitch("disable-gpu");
let server;
app
  .whenReady()
  .then(async () => {
    const model = require("../dist-test/browser-model/model.js");
    await fs.mkdir(output, { recursive: true });
    server = http.createServer(async (req, res) => {
      try {
        if (req.url === "/") {
          res.setHeader("Content-Type", "text/html");
          res.end("<!doctype html><title>Public worker acceptance</title>");
          return;
        }
        if (req.url === "/test-host.mjs") {
          res.setHeader("Content-Type", "text/javascript");
          res.end(
            await fs.readFile(
              path.join(root, "dist-test/browser-host/host.mjs"),
            ),
          );
          return;
        }
        const file = path.resolve(
          root,
          "browser/public",
          "." + decodeURIComponent(req.url.split("?")[0]),
        );
        const relative = path.relative(path.join(root, "browser/public"), file);
        if (relative.startsWith("..") || path.isAbsolute(relative))
          throw Error("Unsafe request");
        res.setHeader(
          "Content-Type",
          {
            ".js": "text/javascript",
            ".mjs": "text/javascript",
            ".wasm": "application/wasm",
            ".json": "application/json",
          }[path.extname(file)] || "application/octet-stream",
        );
        res.end(await fs.readFile(file));
      } catch {
        res.statusCode = 404;
        res.end();
      }
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const win = new BrowserWindow({
      show: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true },
    });
    const externalRequests = [];
    win.webContents.session.webRequest.onBeforeRequest((details, callback) => {
      const external = !details.url.startsWith(
        `http://127.0.0.1:${server.address().port}/`,
      );
      if (external) externalRequests.push(details.url);
      callback({ cancel: external });
    });
    await win.loadURL(`http://127.0.0.1:${server.address().port}/`);
    const result = await win.webContents.executeJavaScript(`(async () => {
    const worker = new Worker('/peepos/worker.js', {type:'module'});
    const pending = new Map(); let sequence=0;
    worker.onmessage = ({data}) => { const p=pending.get(data.id); if(!p)return; pending.delete(data.id); data.error?p.reject(Error(data.error.message)):p.resolve(data.result); };
    worker.onerror = e => { for(const p of pending.values())p.reject(Error(e.message)); pending.clear(); };
    const send = message => new Promise((resolve,reject)=> { const id=++sequence; pending.set(id,{resolve,reject}); worker.postMessage({...message,id}); });
    const rpc = async(operation,params)=> {const r=await send({kind:'rpc',request:{protocol_version:1,id:String(sequence+1),operation,params}}); if(!r.ok)throw Error(JSON.stringify(r.error));return r.result;};
    const initialized = await send({kind:'init'});
    const {root} = await send({kind:'transport',request:{operation:'project.allocate'}});
    const created = await rpc('project.create',{path:root,execution_semantics:'terminal_order_v1'});
    Object.assign(globalThis,{testWorker:worker,testRpc:rpc,testSend:send,testRoot:root});return {hello:initialized.hello,created,versions:initialized.versions};
  })()`);
    await fs.writeFile(
      path.join(output, "hello.json"),
      JSON.stringify(result.hello, null, 2),
    );
    await fs.writeFile(
      path.join(output, "created.json"),
      JSON.stringify(result.created, null, 2),
    );
    console.log(
      "Packaged worker API",
      result.hello.service_api_version,
      "Python",
      result.versions.python,
    );
    let document = result.created;
    const rpc = async (operation, params) =>
      win.webContents.executeJavaScript(
        `testRpc(${JSON.stringify(operation)},${JSON.stringify(params)})`,
      );
    const apply = async (commands) => {
      document = await rpc("project.apply_commands", {
        project_revision: document.project_revision,
        commands,
      });
      return document;
    };
    const scene = () => document.document.scenes[0];
    assert.equal(scene().machine_logic.machines[0].entry_state, "start");
    const added = model.createState(scene(), "main", { x: 400, y: 150 });
    await apply(added.commands);
    await apply([
      {
        kind: "state.rename",
        scene_id: "main",
        state_id: added.id,
        display_name: "Ready",
      },
    ]);
    const trigger = model.addTrigger(scene(), "start", "BUTTON_A", "press");
    await apply(trigger.commands);
    await fs.writeFile(
      path.join(output, "unfinished.json"),
      JSON.stringify(document, null, 2),
    );
    assert.ok(
      document.execution_issues.length > 0,
      "Unwired trigger must be an unfinished draft",
    );
    await rpc("project.save", { project_revision: document.project_revision });
    const unfinishedArchive = await win.webContents.executeJavaScript(
      "testSend({kind:'transport',request:{operation:'project.export',root:testRoot}})",
    );
    await assert.rejects(
      rpc("project.preview_reset", {
        project_revision: document.project_revision,
        scene_id: "main",
      }),
      /unconnected|execution|response|PREVIEW_START_FAILED/i,
    );
    await apply([model.connectRoute(scene(), trigger.id, added.id)]);
    document = await rpc("project.undo", {
      project_revision: document.project_revision,
    });
    assert.ok(document.execution_issues.length > 0);
    document = await rpc("project.redo", {
      project_revision: document.project_revision,
    });
    const started = await rpc("project.preview_reset", {
      project_revision: document.project_revision,
      scene_id: "main",
    });
    const preview = await rpc("project.preview_input", {
      project_revision: document.project_revision,
      preview_revision: started.preview_revision,
      logical_source: "BUTTON_A",
      event_kind: "press",
    });
    await fs.writeFile(
      path.join(output, "preview.json"),
      JSON.stringify(preview, null, 2),
    );
    assert.equal(
      preview.machines.find((m) => m.machine_id === "main").state_id,
      added.id,
      "A must activate the destination State",
    );
    await rpc("project.save", { project_revision: document.project_revision });
    const exported = await win.webContents.executeJavaScript(
      "testSend({kind:'transport',request:{operation:'project.export',root:testRoot}})",
    );
    // Exercise the application's actual client and preview consumer with a fresh worker.
    const consumer = await win.webContents.executeJavaScript(`(async()=>{
    const {BrowserRuntime,PreviewHost}=await import('/test-host.mjs');
    const runtime=new BrowserRuntime();
    try{
      const hello=await runtime.initialize();
      const draftImport=await runtime.transport('project.import',{data_base64:${JSON.stringify(unfinishedArchive.data_base64)}});
      const draft=await runtime.rpc('project.load',{path:draftImport.root});
      const draftRoot=draft.document.scenes[0].machine_logic.routes[0].response.root;
      const draftIssues=draft.execution_issues.length;
      const imported=await runtime.transport('project.import',{data_base64:${JSON.stringify(exported.data_base64)}});
      let document=await runtime.rpc('project.load',{path:imported.root});
      const host=new PreviewHost(runtime);await host.start(document,'main');
      const initial=host.snapshot.machines;
      const generation=host.capture('BUTTON_A',true);
      await host.advance(20);await host.input('BUTTON_A',true,generation);
      const active=host.snapshot.machines;
      const released=host.capture('BUTTON_A',false);await host.input('BUTTON_A',false,released);
      await host.pause();
      const paused=host.paused;
      const pausedRevision=host.snapshot.preview_revision;
      await host.advance(1000);
      const noPausedAdvance=pausedRevision===host.snapshot.preview_revision;
      await host.resume();
      const resumed=host.snapshot.machines;
      document=await runtime.rpc('project.apply_commands',{project_revision:document.project_revision,commands:[{kind:'editor.state_graph.set_node_position',scene_id:'main',node_id:${JSON.stringify(added.id)},x:440,y:200}]});
      if(document.preview_update!=='preserved')throw Error('State layout update: '+document.preview_update);
      host.acceptEdit(document);await host.advance(20);
      const afterMove=host.snapshot.machines;
      await host.stop();return {api:hello.service_api_version,draftRoot,draftIssues,initial,active,paused,noPausedAdvance,resumed,afterMove,stopped:host.snapshot===null,held:host.held.size};
    }finally{runtime.close();}
  })()`);
    assert.equal(consumer.api, 140);
    assert.equal(consumer.draftRoot, "unconnected");
    assert.ok(consumer.draftIssues > 0);
    assert.equal(
      consumer.initial.find((m) => m.machine_id === "main").state_id,
      "start",
    );
    assert.equal(
      consumer.active.find((m) => m.machine_id === "main").state_id,
      added.id,
    );
    assert.equal(consumer.stopped, true);
    assert.equal(consumer.paused, true);
    assert.equal(consumer.noPausedAdvance, true);
    for (const states of [consumer.resumed, consumer.afterMove])
      assert.equal(
        states.find((m) => m.machine_id === "main").state_id,
        added.id,
        "Pause/resume and State layout must preserve the active State",
      );
    assert.equal(consumer.held, 0);
    const imported = await win.webContents.executeJavaScript(
      `testSend({kind:'transport',request:{operation:'project.import',data_base64:${JSON.stringify(exported.data_base64)}}})`,
    );
    document = await rpc("project.load", { path: imported.root });
    assert.equal(
      scene().states.find((s) => s.state_id === added.id).display_name,
      "Ready",
    );
    assert.deepEqual(
      document.document.project.editor.state_graph.scenes.main.nodes[added.id],
      { x: 400, y: 150 },
    );
    const previousRevision = document.project_revision;
    await apply([
      {
        kind: "scene.machine.set_entry",
        scene_id: "main",
        machine_id: "main",
        state_id: null,
      },
    ]);
    assert.equal(scene().machine_logic.machines[0].entry_state, null);
    assert.ok(scene().states.some((s) => s.state_id === "start"));
    await assert.rejects(
      rpc("project.apply_commands", {
        project_revision: previousRevision,
        commands: [
          { kind: "state.delete", scene_id: "main", state_id: "start" },
        ],
      }),
      /PROJECT_REVISION_STALE/,
    );
    await apply([
      {
        kind: "scene.machine.set_entry",
        scene_id: "main",
        machine_id: "main",
        state_id: "start",
      },
    ]);
    await apply([
      { kind: "state.delete", scene_id: "main", state_id: added.id },
    ]);
    assert.ok(!scene().states.some((s) => s.state_id === added.id));
    assert.ok(
      scene().machine_logic.routes.some((r) => r.route_id === trigger.id),
      "Deleting a State must retain authored routes for diagnosis",
    );
    await rpc("project.save", { project_revision: document.project_revision });
    document = await rpc("project.undo", {
      project_revision: document.project_revision,
    });
    assert.ok(scene().states.some((s) => s.state_id === added.id));
    const machine = model.createMachine(scene(), { x: 900.25, y: 100.45 });
    await apply(machine.commands);
    assert.equal(
      scene().machine_logic.machines.find((m) => m.machine_id === machine.id)
        .entry_state,
      null,
    );
    const extra = model.createState(scene(), machine.id, { x: 1100, y: 200 });
    await apply(extra.commands);
    await apply([
      {
        kind: "scene.machine.remove",
        scene_id: "main",
        machine_id: machine.id,
      },
    ]);
    assert.ok(
      !scene().states.some((s) => s.state_id === extra.id),
      "Machine removal deletes its contained States",
    );
    assert.ok(
      scene().states.some((s) => s.state_id === added.id),
      "Machine removal preserves unrelated States",
    );
    assert.equal(document.document.project.entry_scene, "main");
    document = await rpc("project.undo", {
      project_revision: document.project_revision,
    });
    assert.ok(
      scene().machine_logic.machines.some((m) => m.machine_id === machine.id),
    );
    document = await rpc("project.redo", {
      project_revision: document.project_revision,
    });
    await apply([
      { kind: "scene.response.remove", scene_id: "main", route_id: trigger.id },
    ]);
    assert.ok(
      !scene().machine_logic.routes.some((r) => r.route_id === trigger.id),
    );
    assert.deepEqual(
      externalRequests,
      [],
      "The packaged worker and Studio consumer must not request external runtime resources",
    );
    console.log(
      "PASS: new project, add/rename State, unwired Save, Run refusal, connect, undo/redo, actual A transition, fresh-worker reopen, Studio preview consumer/stop, saved layout, stale revision refusal, disconnect/reconnect entry, State/trigger/machine deletion.",
    );
    win.destroy();
    server.close();
    app.exit(0);
  })
  .catch((error) => {
    console.error(error);
    server?.close();
    app.exit(1);
  });
setTimeout(() => {
  console.error("Worker acceptance timed out");
  server?.close();
  app.exit(1);
}, 90000).unref();
