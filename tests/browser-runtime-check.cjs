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
    await fs.mkdir(output, { recursive: true });
    server = http.createServer(async (req, res) => {
      try {
        if (req.url === "/") {
          res.setHeader("Content-Type", "text/html");
          res.end("<!doctype html><title>Public worker acceptance</title>");
          return;
        }
        if (req.url.split("?")[0] === "/test-host.mjs") {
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
      webPreferences: { nodeIntegration: false, contextIsolation: true, backgroundThrottling: false },
    });
    win.webContents.setAudioMuted(true);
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
    const worker = new Worker('/peepos/${require('../browser/runtime-release.json').revision}/worker.js', {type:'module'});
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
    if(process.env.STUDIO_TEST_PREVIEW_SOAK){await require('./browser-preview-soak.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_OBJECTLESS_ONLY){await require('./browser-api154-objectless.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_LOGIC_WORKSPACE){await require('./browser-logic-workspace-worker.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_PENDING_GOTO_ONLY){await require('./browser-goto-unfinished-worker.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_SCENE_DELETE_EXPORT){await require('./browser-scene-delete-export.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_CONDITION_JOINS_ONLY){await require('./browser-condition-joins-worker.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_MAP_PLACEMENT_ONLY){await require('./browser-map-placement-check.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_API159_ONLY){await require('./browser-api159-check.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_API157_ONLY){await require('./browser-api157-check.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_SCENE_DELETE_PROBE){await require('./browser-scene-delete-probe.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    if(process.env.STUDIO_TEST_SCENE_EXITS_ONLY){await require('./browser-scene-exits-runtime.cjs')(win);win.destroy();server.close();app.exit(0);return;}
    const model = require("../dist-test/browser-model/model.js");
    const {authoringFeedback} = require("../dist-test/browser-model/authoringFeedback.js");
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
    assert.equal(
      authoringFeedback(document).unfinished[0].title,
      "A pressed has no destination yet",
    );
    assert.equal(authoringFeedback(document).errors.length, 0);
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
    const {diagnostics,BrowserRuntime,PreviewHost,EditHistory,emptyLayout,moveItem,resizeMachine,machineFrame,saveArchive,openArchive,fromBase64,toBase64,saveProject,savedProjects}=await import('/test-host.mjs');
    const runtime=new BrowserRuntime();
    try{
      const hello=await runtime.initialize();
      try{await runtime.rpc('service.diagnostics_missing_operation');throw Error('Missing operation unexpectedly succeeded');}
      catch(error){if(!error.operationId)throw Error('Runtime error has no operation ID');const event=diagnostics.snapshot().events.find(e=>e.id===error.operationId);if(!event||event.outcome!=='error'||!event.code)throw Error('Runtime error cannot be traced to its recorded failure');}
      const draftImport=await runtime.transport('project.import',{data_base64:${JSON.stringify(unfinishedArchive.data_base64)}});
      const draft=await runtime.rpc('project.load',{path:draftImport.root});
      const draftRoot=draft.document.scenes[0].machine_logic.routes[0].response.root;
      const draftIssues=draft.execution_issues.length;
      const imported=await runtime.transport('project.import',{data_base64:${JSON.stringify(exported.data_base64)}});
      let document=await runtime.rpc('project.load',{path:imported.root});
      document=await runtime.rpc('project.apply_commands',{project_revision:document.project_revision,commands:[{kind:'scene.machine.set',scene_id:'main',machine:{machine_id:'empty',display_name:'Empty',states:[],entry_state:null,variable_writes:[],object_writes:[]}}]});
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
      const scene=document.document.scenes[0],history=new EditHistory();history.reset(emptyLayout());
      const originalSource=JSON.stringify(document.document),originalRevision=host.snapshot.project_revision;
      let movementRequests=0;const originalRpc=runtime.rpc.bind(runtime);runtime.rpc=(...args)=>{movementRequests++;return originalRpc(...args);};
      history.record('layout',moveItem(history.layout,document,scene,'machine','empty',{x:1100,y:500}));
      history.record('layout',moveItem(history.layout,document,scene,'machine','main',{x:200,y:650}));
      history.finish('undo');history.finish('undo');history.finish('redo');history.finish('redo');
      const resizeFrame=machineFrame(document,scene,history.layout,'main');
      const baseline=diagnostics.snapshot().counters;
      for(let i=0;i<100;i++)history.record('layout',moveItem(history.layout,document,scene,'machine','empty',{x:1101+i,y:500}));
      for(let i=0;i<100;i++)history.finish('undo');
      const afterLayout=diagnostics.snapshot().counters;
      for(const key of ['semantic.requests','build.requests','preview.resets','framebuffer.renderRequests'])if((afterLayout[key]??0)!==(baseline[key]??0))throw Error('Layout triggered forbidden work: '+key);
      history.record('layout',resizeMachine(history.layout,document,scene,'main',{...resizeFrame,width:resizeFrame.width+160,height:resizeFrame.height+120}));
      history.finish('undo');history.finish('redo');history.finish('undo');
      runtime.rpc=originalRpc;
      const noSourceMutation=JSON.stringify(document.document)===originalSource&&host.snapshot.project_revision===originalRevision;
      await host.advance(100);
      const afterLocalMoves=host.snapshot.machines;
      await runtime.rpc('project.save',{project_revision:document.project_revision});
      const plain=await runtime.transport('project.export',{root:imported.root});
      const packed=saveArchive(fromBase64(plain.data_base64),history.layout);
      await saveProject({id:'layout-acceptance',name:'Layout acceptance',archive:toBase64(packed),savedAt:Date.now()});
      const stored=(await savedProjects()).find(p=>p.id==='layout-acceptance');
      const reopened=await openArchive(fromBase64(stored.archive));
      await host.stop();
      const fresh=new BrowserRuntime();let reload;
      try {await fresh.initialize();const root=await fresh.transport('project.import',{data_base64:toBase64(reopened.archive)});reload=await fresh.rpc('project.load',{path:root.root});}finally{fresh.close();}
      return {api:hello.service_api_version,draftRoot,draftIssues,initial,active,paused,noPausedAdvance,resumed,afterMove,afterLocalMoves,movementRequests,noSourceMutation,sourceRoundTrip:JSON.stringify(reload.document)===originalSource,layoutRoundTrip:JSON.stringify(reopened.layout)===JSON.stringify(history.layout),emptyFrame:machineFrame(reload,reload.document.scenes[0],reopened.layout,'empty'),populatedFrame:machineFrame(reload,reload.document.scenes[0],reopened.layout,'main'),stopped:host.snapshot===null,held:host.held.size};
    }finally{runtime.close();}
  })()`);
    assert.equal(consumer.api, require('../browser/runtime-release.json').api);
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
    assert.equal(
      consumer.movementRequests,
      0,
      "Local moves and their undo/redo must send zero backend requests",
    );
    assert.equal(consumer.noSourceMutation, true);
    assert.equal(
      consumer.sourceRoundTrip,
      true,
      "Source must survive the Studio sidecar unchanged",
    );
    assert.equal(
      consumer.layoutRoundTrip,
      true,
      "Layout must survive explicit browser save and archive reopen",
    );
    assert.equal(consumer.emptyFrame.x, 1100);
    assert.equal(consumer.emptyFrame.y, 500);
    assert.equal(consumer.populatedFrame.x, 200);
    assert.equal(consumer.populatedFrame.y, 650);
    assert.equal(
      consumer.afterLocalMoves.find((m) => m.machine_id === "main").state_id,
      added.id,
    );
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
    const machine = model.createMachine(scene());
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

    // New slice: public PNG transport -> independent Scene object -> authored action.
    const visual = require("../dist-test/browser-model/visualAuthoring.js");
    const media = await win.webContents.executeJavaScript(`(async()=>{
      const {preparePNG}=await import('/test-host.mjs');
      const c=document.createElement('canvas');c.width=8;c.height=8;
      const ctx=c.getContext('2d');ctx.fillStyle='black';ctx.fillRect(0,0,8,8);
      const blob=await new Promise(r=>c.toBlob(r,'image/png'));
      const png=await preparePNG(new File([blob],'player.png',{type:'image/png'}));
      const {root}=await testSend({kind:'transport',request:{operation:'project.allocate'}});
      globalThis.visualRoot=root;
      return {root,png};
    })()`);
    document = await rpc("project.create", {
      path: media.root,
      execution_semantics: "terminal_order_v1",
    });
    await win.webContents.executeJavaScript(
      `testSend({kind:'transport',request:{operation:'file.write',root:visualRoot,path:'imports/player.png',data_base64:${JSON.stringify(media.png.data_base64)}}})`,
    );
    await apply([
      {
        kind: "asset.upsert",
        asset: visual.spriteAsset(
          "player",
          "Player",
          "imports/player.png",
          8,
          8,
        ),
      },
    ]);
    const f = document.document.compiled_asset_frames[0];
    assert.equal(f.width, 8);
    const untouched = structuredClone(scene().machine_logic);
    const obj = visual.placeObject(scene(), { x: 24, y: 32 }, f);
    await apply(obj.commands);
    assert.deepEqual(
      scene().machine_logic,
      untouched,
      "Placement must not generate or bind logic",
    );
    assert.equal(scene().objects[0].defaults.visual_ref, f.frame_id);
    // An unconfigured sprite remains saveable and does not generate logic.
    const placeholder = visual.placeObject(scene(), { x: 64, y: 32 });
    await apply(placeholder.commands);
    await rpc("project.save", { project_revision: document.project_revision });
    await apply(visual.assignSprite(scene(), placeholder.id, f));
    assert.equal(
      document.execution_issues.length,
      0,
      "Choosing artwork resolves an unfinished object: " +
        JSON.stringify(document.execution_issues),
    );
    await apply([
      { kind: "object.delete", scene_id: "main", object_id: placeholder.id },
    ]);
    const second = model.createState(scene(), "main", { x: 400, y: 150 });
    await apply(second.commands);
    const input = model.addTrigger(scene(), "start", "BUTTON_A", "press");
    const stagedInput = structuredClone(scene());
    stagedInput.machine_logic = input.commands.at(-1).machine_logic;
    await apply([...input.commands, model.connectRoute(stagedInput, input.id, second.id)]);
    const act = visual.addMoveAction(scene(), input.id);
    await apply(act.commands);
    assert.ok(
      document.execution_issues.length,
      "An action missing its object is an unfinished draft",
    );
    await rpc("project.save", { project_revision: document.project_revision });
    await apply(
      visual.updateMoveAction(scene(), input.id, act.id, 0, {
        kind: "object.move_by",
        object_ref: obj.id,
        dx: 8,
        dy: 0,
      }),
    );
    assert.equal(
      document.execution_issues.length,
      0,
      JSON.stringify(document.execution_issues),
    );
    await apply([model.disconnectRoute(scene(), input.id)]);
    assert.ok(
      document.execution_issues.length,
      "Disconnected action path remains a draft",
    );
    assert.equal(authoringFeedback(document).unfinished.length, 1);
    assert.equal(
      authoringFeedback(document).errors.length,
      0,
      JSON.stringify(document.execution_issues),
    );
    assert.equal(
      visual.moveActions(scene().machine_logic.routes[0]).length,
      1,
      "Disconnect retains action",
    );
    await apply([model.connectRoute(scene(), input.id, second.id)]);
    await apply([
      {
        kind: "object_override.set",
        scene_id: "main",
        state_id: second.id,
        object_id: obj.id,
        properties: { x: 32 },
      },
    ]);
    const logicBeforeResize = structuredClone(scene().machine_logic);
    const overridesBeforeResize = structuredClone(scene().states);
    await apply([
      {
        kind: "asset.upsert",
        asset: visual.spriteAsset("small", "Small", "imports/player.png", 4, 4),
      },
    ]);
    const small = document.document.compiled_asset_frames.find(
      (f) => f.asset_id === "small",
    );
    await apply(visual.assignSprite(scene(), obj.id, small));
    assert.deepEqual(
      scene().machine_logic,
      logicBeforeResize,
      "Sprite bounds change preserves machine and action references",
    );
    assert.deepEqual(
      scene().states,
      overridesBeforeResize,
      "Sprite bounds change preserves per-State overrides",
    );
    assert.equal(scene().objects.find((o) => o.object_id === obj.id).width, 4);
    document = await rpc("project.undo", {
      project_revision: document.project_revision,
    });
    assert.equal(scene().objects.find((o) => o.object_id === obj.id).width, 8);
    document = await rpc("project.redo", {
      project_revision: document.project_revision,
    });
    assert.equal(scene().objects.find((o) => o.object_id === obj.id).width, 4);
    await apply(visual.assignSprite(scene(), obj.id, f));
    // Remove the preservation-test override so only the action can move the pixels.
    await apply([
      {
        kind: "object_override.clear",
        scene_id: "main",
        state_id: second.id,
        object_id: obj.id,
        properties: ["x"],
      },
    ]);
    // Full sheets remain project assets; no 256-frame package cap at import.
    await win.webContents.executeJavaScript(`(async()=>{
      const {preparePNG}=await import('/test-host.mjs');
      const c=document.createElement('canvas');c.width=256;c.height=128;
      const ctx=c.getContext('2d');ctx.fillStyle='black';ctx.fillRect(0,0,128,128);
      const blob=await new Promise(r=>c.toBlob(r,'image/png'));
      const sheet=await preparePNG(new File([blob],'sheet.png',{type:'image/png'}));
      await testSend({kind:'transport',request:{operation:'file.write',root:visualRoot,path:'imports/sheet.png',data_base64:sheet.data_base64}});
    })()`);
    const sheet = visual.sheetAsset("sheet", "Sheet", "imports/sheet.png",256,128,{width:8,height:8,marginX:0,marginY:0,spacingX:0,spacingY:0});
    await apply([{kind:"asset.upsert",asset:sheet}]);
    assert.equal(document.document.assets.find(a=>a.asset_id==="sheet").frames.length,512);
    document=await rpc("project.undo",{project_revision:document.project_revision});
    assert.ok(!document.document.assets.some(a=>a.asset_id==="sheet"));
    document=await rpc("project.redo",{project_revision:document.project_revision});
    const tile=document.document.compiled_asset_frames.find(f=>f.frame_id==="sheet.frame_2");
    assert.equal(tile.width,8);
    await apply(visual.assignSprite(scene(),obj.id,tile));
    assert.equal(scene().objects.find(o=>o.object_id===obj.id).defaults.visual_ref,"sheet.frame_2");
    document=await rpc("project.undo",{project_revision:document.project_revision});
    assert.equal(document.document.assets.find(a=>a.asset_id==="sheet").frames.length,512);
    console.log("PASS: 512-frame spritesheet import, frame assignment and undo/redo preserve the complete sheet.");
    const before = await rpc("project.preview_reset", {
      project_revision: document.project_revision,
      scene_id: "main",
    });
    const after = await rpc("project.preview_input", {
      project_revision: document.project_revision,
      preview_revision: before.preview_revision,
      logical_source: "BUTTON_A",
      event_kind: "press",
    });
    await fs.writeFile(
      path.join(output, "visual-preview.json"),
      JSON.stringify({ before, after }, null, 2),
    );
    assert.equal(
      after.machines.find((m) => m.machine_id === "main").state_id,
      second.id,
    );
    const black = (snapshot, x, y) =>
      !!(
        Buffer.from(snapshot.framebuffer.data_base64, "base64")[
          y * snapshot.framebuffer.row_stride_bytes + (x >> 3)
        ] &
        (128 >> x % 8)
      );
    assert.ok(
      black(before, 24, 32) && !black(before, 32, 32),
      "Sprite starts at the authored position",
    );
    assert.ok(
      !black(after, 24, 32) && black(after, 32, 32),
      "A actually moves rendered pixels right by eight",
    );
    // The same public terminal operation used by a dragged self-connection.
    await apply([model.connectRoute(scene(), input.id, "start")]);
    let loop = await rpc("project.preview_reset", {
      project_revision: document.project_revision,
      scene_id: "main",
    });
    for (const x of [32, 40]) {
      loop = await rpc("project.preview_input", {
        project_revision: document.project_revision,
        preview_revision: loop.preview_revision,
        logical_source: "BUTTON_A",
        event_kind: "press",
      });
      assert.equal(
        loop.machines.find((m) => m.machine_id === "main").state_id,
        "start",
      );
      assert.ok(
        black(loop, x, 32),
        "Self-transition performs its move action on every press",
      );
      loop = await rpc("project.preview_input", {
        project_revision: document.project_revision,
        preview_revision: loop.preview_revision,
        logical_source: "BUTTON_A",
        event_kind: "release",
      });
    }
    await apply([model.connectRoute(scene(), input.id, second.id)]);
    console.log(
      "PASS: explicit same-State A response executes movement repeatedly while retaining the same active State.",
    );
    await apply(visual.removeMoveAction(scene(), input.id, act.id, 0));
    assert.equal(
      model.routeDestination(scene().machine_logic.routes[0]),
      second.id,
      "Deleting action preserves transition",
    );
    document = await rpc("project.undo", {
      project_revision: document.project_revision,
    });
    assert.equal(visual.moveActions(scene().machine_logic.routes[0]).length, 1);
    document = await rpc("project.redo", {
      project_revision: document.project_revision,
    });
    assert.equal(visual.moveActions(scene().machine_logic.routes[0]).length, 0);
    document = await rpc("project.undo", {
      project_revision: document.project_revision,
    });
    const flows = require("../dist-test/browser-model/flowAuthoring.js");
    const placedFlow = flows.placeFlow(document, scene());
    await apply(placedFlow.commands);
    // This exercise covers shared, parameterized presets. New placements are
    // now local; explicitly publish/select the definition before shared editing.
    placedFlow.definition = {...placedFlow.definition,flowchart_id:'shared_check'};
    await apply([
      {kind:'project.flowchart.set',definition:placedFlow.definition},
      ...flows.chooseDefinition({...document,document:{...document.document,project:{...document.document.project,flowchart_definitions:[...(document.document.project.flowchart_definitions??[]),placedFlow.definition]}}},scene(),placedFlow.id,placedFlow.definition.flowchart_id),
    ]);
    assert.equal(
      scene().machine_logic.routes[0].response.nodes.some(
        (n) => n.kind === "call",
      ),
      false,
      "Blank placement never connects itself",
    );
    await rpc("project.preview_reset", {
      project_revision: document.project_revision,
      scene_id: "main",
    });
    await apply(
      flows.attachFlow(scene(), placedFlow.id, placedFlow.definition, input.id),
    );
    await apply(
      flows.addCondition(document, placedFlow.definition.flowchart_id),
    );
    const flowFeedback = authoringFeedback(document);
    assert.ok(
      flowFeedback.unfinished.some(
        (i) =>
          i.flowId === placedFlow.id && i.title.endsWith("needs a variable"),
      ),
      "Unbound check points to its flowchart, not a raw compiler error",
    );
    await rpc("project.save", { project_revision: document.project_revision });
    await assert.rejects(
      rpc("project.preview_reset", {
        project_revision: document.project_revision,
        scene_id: "main",
      }),
      /argument|binding|parameter|preview|flow/i,
    );
    const variable = flows.createVariable(document, "steps", 0);
    await apply([
      ...variable.commands,
      ...flows.setArguments(scene(), placedFlow.id, {
        value: { variable_scope: "package", variable_ref: variable.id },
        limit: 1,
      }),
    ]);
    const blockedStart = await rpc("project.preview_reset", {
      project_revision: document.project_revision,
      scene_id: "main",
    });
    const blockedResult = await rpc("project.preview_input", {
      project_revision: document.project_revision,
      preview_revision: blockedStart.preview_revision,
      logical_source: "BUTTON_A",
      event_kind: "press",
    });
    assert.equal(
      blockedResult.machines.find((m) => m.machine_id === "main").state_id,
      blockedStart.machines.find((m) => m.machine_id === "main").state_id,
      "Failed check keeps original State",
    );
    assert.equal(
      blockedResult.framebuffer.data_base64,
      blockedStart.framebuffer.data_base64,
      "Failed check never runs move action",
    );
    const beforeBlockedWiring=structuredClone(scene().machine_logic.routes.find(r=>r.route_id===input.id));
    await apply(flows.connectBlockedOutput(scene(),placedFlow.id,second.id));
    const connectedBlocked=structuredClone(scene().machine_logic.routes.find(r=>r.route_id===input.id));
    await win.webContents.executeJavaScript(`import('/test-host.mjs').then(m=>m.ordinaryFlowCanvasCheck(${JSON.stringify(document)},${JSON.stringify(placedFlow.id)}))`);
    document=await rpc('project.undo',{project_revision:document.project_revision});
    assert.deepEqual(scene().machine_logic.routes.find(r=>r.route_id===input.id),beforeBlockedWiring);
    document=await rpc('project.redo',{project_revision:document.project_revision});
    assert.deepEqual(scene().machine_logic.routes.find(r=>r.route_id===input.id),connectedBlocked);
    const branchStart=await rpc('project.preview_reset',{project_revision:document.project_revision,scene_id:'main'});
    const branchResult=await rpc('project.preview_input',{project_revision:document.project_revision,preview_revision:branchStart.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
    assert.equal(branchResult.machines.find(m=>m.machine_id==='main').state_id,second.id,'Blocked output reaches authored State');
    assert.equal(branchResult.framebuffer.data_base64,branchStart.framebuffer.data_base64,'Blocked output skips Pass movement');
    await rpc('project.save',{project_revision:document.project_revision});
    const branchArchive=await win.webContents.executeJavaScript("testSend({kind:'transport',request:{operation:'project.export',root:visualRoot}})");
    const branchReopened=await win.webContents.executeJavaScript(`(async()=>{
      const {BrowserRuntime}=await import('/test-host.mjs');const runtime=new BrowserRuntime();
      try{await runtime.initialize();const imported=await runtime.transport('project.import',{data_base64:${JSON.stringify(branchArchive.data_base64)}});return await runtime.rpc('project.load',{path:imported.root});}finally{runtime.close();}
    })()`);
    assert.deepEqual(branchReopened.document.scenes[0].machine_logic.routes.find(r=>r.route_id===input.id),connectedBlocked);
    await apply(flows.connectBlockedOutput(scene(),placedFlow.id));
    assert.deepEqual(scene().machine_logic.routes.find(r=>r.route_id===input.id),beforeBlockedWiring);
    console.log('PASS: ordinary flow Blocked State destination, unchanged Pass actions, disconnect, undo/redo and fresh-worker reopen.');
    await apply(flows.setArguments(scene(), placedFlow.id, { limit: 0 }));
    const passStart = await rpc("project.preview_reset", {
      project_revision: document.project_revision,
      scene_id: "main",
    });
    const passResult = await rpc("project.preview_input", {
      project_revision: document.project_revision,
      preview_revision: passStart.preview_revision,
      logical_source: "BUTTON_A",
      event_kind: "press",
    });
    assert.equal(
      passResult.machines.find((m) => m.machine_id === "main").state_id,
      second.id,
      "Passing check reaches existing destination",
    );
    assert.ok(
      !black(passResult, 24, 32) && black(passResult, 32, 32),
      "Passing check runs existing move action",
    );
    const preAction=visual.addMoveAction(scene(),input.id,0,'before');
    await apply(preAction.commands);
    await apply(visual.updateMoveAction(scene(),input.id,preAction.id,preAction.index,{kind:'object.move_by',object_ref:obj.id,dx:0,dy:8}));
    const preResponse=structuredClone(scene().machine_logic.routes[0].response);
    document=await rpc('project.undo',{project_revision:document.project_revision});
    document=await rpc('project.redo',{project_revision:document.project_revision});
    assert.deepEqual(scene().machine_logic.routes[0].response,preResponse);
    await rpc('project.save',{project_revision:document.project_revision});
    for(const [limit,expectedX,expectedState] of [[1,24,'start'],[0,32,second.id]]){
      await apply(flows.setArguments(scene(),placedFlow.id,{limit}));
      const reset=await rpc('project.preview_reset',{project_revision:document.project_revision,scene_id:'main'});
      const result=await rpc('project.preview_input',{project_revision:document.project_revision,preview_revision:reset.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
      assert.equal(result.machines.find(m=>m.machine_id==='main').state_id,expectedState);
      await fs.writeFile(path.join(output,'pre-action-'+limit+'.json'),JSON.stringify({reset,result,response:scene().machine_logic.routes[0].response},null,2));
      assert.ok(black(result,expectedX,24)&&!black(result,24,32),'Pre-check action runs before either outcome; post-check action runs only on Pass');
    }
    await rpc('project.save',{project_revision:document.project_revision});
    const preArchive=await win.webContents.executeJavaScript("testSend({kind:'transport',request:{operation:'project.export',root:visualRoot}})");
    const preReopened=await win.webContents.executeJavaScript(`(async()=>{
      const {BrowserRuntime}=await import('/test-host.mjs');const runtime=new BrowserRuntime();
      try{await runtime.initialize();const imported=await runtime.transport('project.import',{data_base64:${JSON.stringify(preArchive.data_base64)}});return await runtime.rpc('project.load',{path:imported.root});}finally{runtime.close();}
    })()`);
    assert.deepEqual(preReopened.document.scenes[0].machine_logic.routes[0].response,scene().machine_logic.routes[0].response,'Fresh worker reopens before/after execution order unchanged');
    await apply(visual.removeMoveAction(scene(),input.id,preAction.id,preAction.index));
    console.log('PASS: before-check actions execute on both outcomes; after-check actions only on Pass, with save/reopen and undo/redo.');
    const {planVariableTypeChange}=require('../dist-test/browser-model/variableTypeChange.js');
    const oldVariable=structuredClone(document.document.project.package_variables.find(v=>v.variable_id===variable.id));
    await apply([{kind:'package_variable.update',variable:{variable_id:variable.id,value_type:'bool',initial:false}},...planVariableTypeChange(document,variable.id,'bool').commands]);
    assert.equal(document.execution_issues.length,0,'Boolean conversion keeps connected logic executable');
    assert.equal(flows.uses(scene(),placedFlow.id)[0].call.arguments.limit,false);
    document=await rpc('project.undo',{project_revision:document.project_revision});
    assert.equal(document.document.project.package_variables.find(v=>v.variable_id===variable.id).value_type,'int32');
    assert.equal(flows.uses(scene(),placedFlow.id)[0].call.arguments.limit,0);
    document=await rpc('project.redo',{project_revision:document.project_revision});
    assert.equal(document.document.project.package_variables.find(v=>v.variable_id===variable.id).value_type,'bool');
    assert.equal(flows.uses(scene(),placedFlow.id)[0].call.arguments.limit,false);
    const boolStart=await rpc('project.preview_reset',{project_revision:document.project_revision,scene_id:'main'});
    const boolPass=await rpc('project.preview_input',{project_revision:document.project_revision,preview_revision:boolStart.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
    assert.equal(boolPass.machines.find(m=>m.machine_id==='main').state_id,second.id,'Boolean equality permits movement');
    assert.ok(!black(boolPass,24,32)&&black(boolPass,32,32),'Boolean pass moves the object');
    await apply(flows.setArguments(scene(),placedFlow.id,{limit:true}));
    const falseStart=await rpc('project.preview_reset',{project_revision:document.project_revision,scene_id:'main'});
    const boolBlocked=await rpc('project.preview_input',{project_revision:document.project_revision,preview_revision:falseStart.preview_revision,logical_source:'BUTTON_A',event_kind:'press'});
    assert.equal(boolBlocked.framebuffer.data_base64,falseStart.framebuffer.data_base64,'False Boolean check blocks movement');
    await apply(flows.setArguments(scene(),placedFlow.id,{limit:false}));
    await apply([{kind:'package_variable.update',variable:oldVariable},...planVariableTypeChange(document,variable.id,'int32').commands]);
    assert.equal(document.execution_issues.length,0);
    console.log('PASS: atomic Integer/Boolean conversion and true/false movement checks.');
    const placedSecond = flows.placeFlow(document, scene());
    await apply(placedSecond.commands);
    await apply(
      flows.chooseDefinition(
        document,
        scene(),
        placedSecond.id,
        placedFlow.definition.flowchart_id,
      ),
    );
    assert.equal(
      flows.definitionFor(document, scene(), placedSecond.id).flowchart_id,
      placedFlow.definition.flowchart_id,
    );
    const otherInput = model.addTrigger(scene(), "start", "BUTTON_B", "press");
    await apply(otherInput.commands);
    await apply([model.connectRoute(scene(), otherInput.id, second.id)]);
    await apply(
      flows.attachFlow(
        scene(),
        placedSecond.id,
        flows.definitionFor(document, scene(), placedSecond.id),
        otherInput.id,
      ),
    );
    await apply(
      flows.setArguments(scene(), placedSecond.id, {
        value: { variable_scope: "package", variable_ref: variable.id },
        limit: 5,
      }),
    );
    assert.equal(
      flows.uses(scene(), placedFlow.id)[0].call.arguments.limit,
      0,
      "First instance keeps its own value",
    );
    const secondStart = await rpc("project.preview_reset", {
      project_revision: document.project_revision,
      scene_id: "main",
    });
    const secondResult = await rpc("project.preview_input", {
      project_revision: document.project_revision,
      preview_revision: secondStart.preview_revision,
      logical_source: "BUTTON_B",
      event_kind: "press",
    });
    assert.equal(
      secondResult.machines.find((m) => m.machine_id === "main").state_id,
      "start",
      "Shared definition with different instance arguments rejects B",
    );
    const shared = structuredClone(
      flows.definitionFor(document, scene(), placedFlow.id),
    );
    shared.nodes.find((n) => n.kind === "decision").condition.operator = "ge";
    await apply([{ kind: "project.flowchart.set", definition: shared }]);
    assert.deepEqual(
      flows.definitionFor(document, scene(), placedSecond.id),
      flows.definitionFor(document, scene(), placedFlow.id),
      "Shared definition edit is visible in both placements",
    );
    const presetCommands=flows.createCheckPreset(document, scene(), placedSecond.id);
    await apply(presetCommands);
    assert.notEqual(
      flows.definitionFor(document, scene(), placedSecond.id).flowchart_id,
      placedFlow.definition.flowchart_id,
      "Preset creates an independent project copy",
    );
    document = await rpc("project.undo", {
      project_revision: document.project_revision,
    });
    assert.equal(
      flows.definitionFor(document, scene(), placedSecond.id).flowchart_id,
      placedFlow.definition.flowchart_id,
    );
    document = await rpc("project.redo", {
      project_revision: document.project_revision,
    });
    assert.notEqual(
      flows.definitionFor(document, scene(), placedSecond.id).flowchart_id,
      placedFlow.definition.flowchart_id,
    );
    await apply(
      flows.setArguments(scene(), placedSecond.id, {
        value: { variable_scope: "package", variable_ref: variable.id },
        limit: 5,
      }),
    );
    await apply(flows.removePlacement(scene(), placedFlow.id));
    assert.equal(
      model.routeDestination(
        scene().machine_logic.routes.find((r) => r.route_id === input.id),
      ),
      undefined,
      "Deleting flow placement leaves an explicit unfinished response",
    );
    assert.equal(
      visual.moveActions(
        scene().machine_logic.routes.find((r) => r.route_id === input.id),
      ).length,
      1,
    );
    document = await rpc("project.undo", {
      project_revision: document.project_revision,
    });
    assert.equal(
      flows.uses(scene(), placedFlow.id).length,
      1,
      "Undo restores flow placement and its original input/output wiring",
    );
    await fs.writeFile(
      path.join(output, "flow-preview.json"),
      JSON.stringify(
        { blockedStart, blockedResult, passStart, passResult },
        null,
        2,
      ),
    );
    await rpc("project.save", { project_revision: document.project_revision });
    const mediaArchive = await win.webContents.executeJavaScript(
      "testSend({kind:'transport',request:{operation:'project.export',root:visualRoot}})",
    );
    const reopened = await win.webContents.executeJavaScript(`(async()=>{
      const {BrowserRuntime}=await import('/test-host.mjs');const runtime=new BrowserRuntime();
      try{await runtime.initialize();const imported=await runtime.transport('project.import',{data_base64:${JSON.stringify(mediaArchive.data_base64)}});return await runtime.rpc('project.load',{path:imported.root});}finally{runtime.close();}
    })()`);
    assert.deepEqual(reopened.document.assets, document.document.assets);
    assert.deepEqual(
      reopened.document.project.flowchart_definitions,
      document.document.project.flowchart_definitions,
    );
    assert.ok(
      reopened.document.project.flowchart_definitions.every((f) =>
        flows.editableFlow(f),
      ),
      "Reopened flows remain editable",
    );
    assert.deepEqual(
      reopened.document.project.package_variables,
      document.document.project.package_variables,
    );
    assert.deepEqual(reopened.document.scenes[0].objects, scene().objects);
    assert.deepEqual(reopened.document.assets.find(a=>a.asset_id==="sheet"),sheet);
    assert.equal(reopened.document.compiled_asset_frames.filter(f=>f.asset_id==="sheet").length,512);
    assert.deepEqual(
      reopened.document.scenes[0].machine_logic,
      scene().machine_logic,
    );
    assert.equal(
      reopened.document.compiled_asset_frames[0].pixels_base64,
      f.pixels_base64,
    );
    console.log(
      "PASS: PNG import, independent placement, unfinished object/action Save, A moves actual framebuffer, action deletion preserves destination, undo/redo, fresh-worker archive reopen.",
    );
    console.log(
      "PASS: blank/unwired flow, unfinished check Save, false blocks movement/State change, true moves pixels, shared definitions, independent preset, undo/redo and fresh-worker archive reopen.",
    );
    await require("./browser-scene-exits-runtime.cjs")(win);
    await require("./browser-api154-objectless.cjs")(win);
    await require("./browser-api157-check.cjs")(win);
    await require("./browser-api159-check.cjs")(win);
    await require("./browser-map-placement-check.cjs")(win);
    await require("./browser-condition-joins-worker.cjs")(win);
    await require("./browser-goto-unfinished-worker.cjs")(win);
    await require("./browser-logic-workspace-worker.cjs")(win);
    await require("./browser-map-check.cjs")(win);
    await require("./browser-grid-check.cjs")(win);
    await require("./browser-camera-check.cjs")(win);
    await require("./browser-placement-check.cjs")(win);
    await require("./browser-session-check.cjs")(win, model);
    assert.deepEqual(
      externalRequests,
      [],
      "The packaged worker and Studio consumer must not request external runtime resources",
    );
    console.log(
      "PASS: authoring, A transition, pause/resume, GUI-only empty/populated machine moves and undo/redo (zero backend requests), browser layout Save, archive/fresh-worker reopen with unchanged source, stale revisions and deletion.",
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
}, 240000).unref();
