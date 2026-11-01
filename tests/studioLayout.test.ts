import assert from "node:assert/strict";
import { mkdtemp, cp, readFile, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { emptyStudioLayout, parseStudioLayout, readStudioLayout, writeStudioLayout, STUDIO_LAYOUT_FILE, type StudioLayout } from "../electron/studioLayout.js";
import { StudioProjectSession } from "../electron/studioProjectSession.js";
import { captureMapLayout, mapLayoutPositions, moveMapElement, pathLayoutSignature, pathLayoutFor } from "../src/machineMapLayout.js";
import type { Node, Edge } from "@xyflow/react";

async function main() {
  const nodes: Node[] = [
    { id: "machine:m", type: "machineGroup", position: { x: 100, y: 200 }, data: {} },
    ...["state:a", "handler:timer", "handler:event", "end:route", "return:route"].map((id, index) => ({
      id, parentId: "machine:m", position: { x: 30 + 350 * index, y: 80 }, data: {},
    })),
  ];
  const edges: Edge[] = [{ id: "route", source: "handler:timer", target: "state:a", data: { actions: [{ kind: "request_render" }], guards: [] } }];
  const layout = captureMapLayout(nodes, { nodes: {}, paths: {} });
  layout.paths.route = { signature: pathLayoutSignature(edges[0]), rails: [{ axis: "x", value: 800 }, { axis: "y", value: 500 }], tokenPositions: { actions: [0.6] } };
  const before = structuredClone(layout);
  for (const node of nodes.slice(1)) {
    const next = moveMapElement(nodes, edges, layout, { ...node, position: { x: node.position.x + 15, y: node.position.y - 40 } });
    assert.deepEqual(next.nodes[node.id], { x: layout.nodes[node.id].x + 15, y: layout.nodes[node.id].y - 40 });
    for (const other of nodes.filter(n => n.id !== node.id)) assert.deepEqual(next.nodes[other.id], layout.nodes[other.id], "moving one card never rearranges neighbours");
  }
  const moved = moveMapElement(nodes, edges, layout, { ...nodes[0], position: { x: -50, y: 270 } });
  for (const node of nodes) assert.deepEqual(moved.nodes[node.id], { x: layout.nodes[node.id].x - 150, y: layout.nodes[node.id].y + 70 });
  assert.deepEqual(moved.paths.route.rails, [{ axis: "x", value: 650 }, { axis: "y", value: 570 }]);
  assert.deepEqual(moved.paths.route.tokenPositions, layout.paths.route.tokenPositions, "moving a group retains action fractions/order");
  assert.deepEqual(layout, before);
  assert.equal(pathLayoutFor({ ...edges[0], data: { actions: [] } }, layout), undefined, "changed semantic path never reuses stale action positions");
  assert.deepEqual(mapLayoutPositions({ machines: { m: { x: 0, y: 0 } }, states: { a: { x: 1, y: 2 } } }, layout),
    { machines: { m: { x: 100, y: 200 } }, states: { a: { x: 130, y: 280 } } });
  const bundle: StudioLayout = { version: 1, scenes: { scene: layout } };
  assert.deepEqual(parseStudioLayout(bundle), bundle);
  const attached: StudioLayout = { version: 1, scenes: { scene: { nodes: {}, paths: {}, mapAttachment: { asset: "terrain", backgrounds: [1, 2], collision: 3, objects: 4 } } } };
  assert.deepEqual(parseStudioLayout(attached), attached);
  assert.throws(() => parseStudioLayout({ version: 1, scenes: { scene: { ...attached.scenes.scene, mapAttachment: { ...attached.scenes.scene.mapAttachment, objects: 0 } } } }), /map attachment/);
  assert.throws(() => parseStudioLayout({ ...bundle, version: 2 }), /version/);
  assert.throws(() => parseStudioLayout({ ...bundle, extra: true }), /Unknown/);
  assert.throws(() => parseStudioLayout({ version: 1, scenes: { scene: { nodes: { a: { x: Infinity, y: 0 } }, paths: {} } } }), /coordinate/);

  let revision = 0, semantic = 0, savedSemantic = 0;
  let backendUndo: number[] = [], backendRedo: number[] = [];
  const calls: string[] = [];
  const backendSnapshot = () => ({ document: { scenes: [{ scene_id: "scene", machine_logic: { value: semantic } }] },
    valid: true, project_revision: revision, dirty: semantic !== savedSemantic, can_undo: backendUndo.length > 0, can_redo: backendRedo.length > 0, undo_limit: 32 });
  const files = new Map<string, StudioLayout>();
  let failWrite = false;
  const session = new StudioProjectSession(async (operation, params) => {
    assert(!("studio_layout_edit" in params), "Studio connection metadata never reaches the shared backend");
    calls.push(operation);
    if (operation === "project.load") { semantic = 0; savedSemantic = 0; backendUndo = []; backendRedo = []; revision++; }
    if (operation === "project.apply_commands") {
      if (params.fail) return { ok: false, error: { code: "BAD_COMMAND", message: "Rejected", details: { original: true } } };
      backendUndo.push(semantic); backendRedo = []; semantic++; revision++;
    }
    if (operation === "project.undo") { backendRedo.push(semantic); semantic = backendUndo.pop()!; revision++; }
    if (operation === "project.redo") { backendUndo.push(semantic); semantic = backendRedo.pop()!; revision++; }
    if (operation === "project.save") savedSemantic = semantic;
    return { ok: true, result: structuredClone(backendSnapshot()) };
  }, { read: async root => structuredClone(files.get(root) ?? emptyStudioLayout()), write: async (root, value) => {
    if (failWrite) throw new Error("Disk full"); files.set(root, structuredClone(value));
  } });
  let result: any;
  async function request(operation: string, params: Record<string, unknown> = {}) {
    const response = await session.request(operation, { project_revision: result?.project_revision, ...params });
    assert(response.ok, JSON.stringify(response)); result = response.result; return result;
  }
  async function edit(x: number) {
    return request("studio.layout.set", { layout_revision: result.studio_layout_revision, scene_id: "scene",
      layout: { nodes: { "handler:timer": { x, y: 0 } }, paths: {}, frames: { "machine:m": { width: 1000 + x, height: 800 } } } });
  }
  await request("project.load", { path: "one.peepproj" });
  const initialRevision = result.project_revision;
  await edit(10); assert(result.dirty); assert(result.studio_layout_only); assert.equal(result.project_revision, initialRevision);
  assert.deepEqual(calls, ["project.load"], "layout edits never call the backend");
  await request("project.apply_commands"); assert.equal(result.studio_undo_kind, "backend");
  await edit(20); const count = calls.length;
  await request("project.undo"); assert.equal(calls.length, count); assert.equal(result.studio_layout.scenes.scene.nodes["handler:timer"].x, 10);
  await request("project.undo"); assert.equal(semantic, 0); assert(!result.studio_layout_only);
  await request("project.undo"); assert(!result.can_undo); assert.deepEqual(result.studio_layout, emptyStudioLayout());
  await request("project.redo"); await request("project.redo"); await request("project.redo");
  assert.equal(semantic, 1); assert.equal(result.studio_layout.scenes.scene.nodes["handler:timer"].x, 20);
  failWrite = true;
  const failedSave = await session.request("project.save", { project_revision: revision });
  assert(!failedSave.ok); assert.match(failedSave.error.message, /Disk full/); assert.equal(files.size, 0);
  failWrite = false; await request("project.save"); assert(!result.dirty);
  assert.equal(result.studio_layout.scenes.scene.frames["machine:m"].width, 1020);
  const savedLayout = structuredClone(files.get(path.resolve("one.peepproj"))!);
  await edit(25);
  files.set(path.resolve("one.peepproj"), emptyStudioLayout());
  const externalChange = await session.request("project.save", { project_revision: revision });
  assert(!externalChange.ok); assert.match(externalChange.error.message, /changed on disk/);
  assert.deepEqual(files.get(path.resolve("one.peepproj")), emptyStudioLayout(), "external layout edits are never overwritten");
  files.set(path.resolve("one.peepproj"), savedLayout);
  await request("project.undo"); assert(!result.dirty);
  await request("project.undo"); assert(result.dirty); await request("project.redo"); assert(!result.dirty);
  assert.equal(result.studio_layout.scenes.scene.frames["machine:m"].width, 1020, "frame size participates in normal mixed history");
  await request("project.undo"); await request("project.undo"); await edit(30); assert(!result.can_redo, "new layout edit clears mixed redo branch");
  await request("project.apply_commands"); await request("project.undo"); assert.equal(semantic, 0, "backend redo remnants cannot leak into Studio history");
  const stale = await session.request("studio.layout.set", { project_revision: revision, layout_revision: -1, scene_id: "scene", layout });
  assert(!stale.ok);
  const failedCommand = await session.request("project.apply_commands", { project_revision: revision, fail: true });
  assert(!failedCommand.ok); assert.equal(failedCommand.error.code, "BAD_COMMAND"); assert.deepEqual(failedCommand.error.details, { original: true });
  const beforeCombined = structuredClone(result.studio_layout);
  const beforeSemantic = semantic;
  await request("project.apply_commands", { studio_layout_edit: { scene_id: "scene", layout_revision: result.studio_layout_revision, layout } });
  assert.equal(result.studio_undo_kind, "backend");
  assert.deepEqual(result.studio_layout.scenes.scene, layout);
  await request("project.undo"); assert.equal(semantic, beforeSemantic); assert.deepEqual(result.studio_layout, beforeCombined);
  await request("project.redo"); assert.equal(semantic, beforeSemantic + 1); assert.deepEqual(result.studio_layout.scenes.scene, layout);
  const callCount = calls.length;
  const staleCombined = await session.request("project.apply_commands", { project_revision: revision,
    studio_layout_edit: { scene_id: "scene", layout_revision: -1, layout } });
  assert(!staleCombined.ok); assert.equal(calls.length, callCount, "stale placement rejects before any semantic edit");
  const rejectedCombined = await session.request("project.apply_commands", { project_revision: revision, fail: true,
    studio_layout_edit: { scene_id: "scene", layout_revision: result.studio_layout_revision, layout: { nodes: {}, paths: {} } } });
  assert(!rejectedCombined.ok);
  await request("project.undo"); assert.deepEqual(result.studio_layout, beforeCombined, "failed command did not write layout or add history");
  const incomplete = { nodes: {}, paths: {}, checks: { draft: { definitionOnly: true, chart: { flowchart_id: "draft", display_name: "Draft", root: "", nodes: [], variable_writes: [], object_writes: [] } } } };
  const beforeAutomatic = structuredClone(result.studio_layout), beforeAutomaticSemantic = semantic;
  await request("project.apply_commands", { fail: true, studio_draft_edit: incomplete,
    studio_layout_edit: { scene_id: "scene", layout_revision: result.studio_layout_revision, layout: { nodes: {}, paths: {} } } });
  assert.equal(semantic, beforeAutomaticSemantic, "backend rejection does not change executable logic");
  assert.equal(result.studio_sync_error, "Rejected");
  assert.deepEqual(result.studio_layout.scenes.scene, incomplete, "automatic edit retains rejected work");
  const blockedPreview = await session.request("project.preview_reset", { project_revision: revision });
  assert(!blockedPreview.ok, "never preview stale executable logic while drafts exist");
  await request("project.undo"); assert.deepEqual(result.studio_layout, beforeAutomatic);
  await request("project.redo"); assert.deepEqual(result.studio_layout.scenes.scene, incomplete);
  await request("project.apply_commands", { studio_draft_edit: incomplete,
    studio_layout_edit: { scene_id: "scene", layout_revision: result.studio_layout_revision, layout: { nodes: {}, paths: {} } } });
  assert(!result.studio_layout.scenes.scene.checks);
  await request("project.undo"); assert.equal(semantic, beforeAutomaticSemantic); assert.deepEqual(result.studio_layout.scenes.scene, incomplete, "one undo restores both draft and prior runtime");
  await request("project.redo"); assert(!result.studio_layout.scenes.scene.checks);
  for (let i = 0; i < 40; i++) await edit(100 + i);
  for (let i = 0; i < 32; i++) await request("project.undo");
  assert(!result.can_undo, "mixed history stays bounded to 32 edits");
  session.reset();
  const disconnected = await session.request("studio.layout.set", { project_revision: revision, layout_revision: 0, scene_id: "scene", layout });
  assert(!disconnected.ok, "disconnect cannot save edits against a stale session");

  const temporary = await mkdtemp(path.join(os.tmpdir(), "studio-layout-test-"));
  try {
    const missing = await readStudioLayout(temporary); assert.deepEqual(missing, emptyStudioLayout());
    await writeStudioLayout(temporary, bundle); assert.deepEqual(await readStudioLayout(temporary), bundle);
    const copy = path.join(temporary, "save-as.peepproj");
    // Save As copies the entire project folder, including Studio-owned metadata.
    const { mkdir } = await import("node:fs/promises"); await mkdir(copy);
    await cp(path.join(temporary, STUDIO_LAYOUT_FILE), path.join(copy, STUDIO_LAYOUT_FILE));
    assert.deepEqual(await readStudioLayout(copy), bundle);
    await writeFile(path.join(copy, STUDIO_LAYOUT_FILE), '{"version":2,"scenes":{}}');
    await assert.rejects(readStudioLayout(copy), /version/);
    assert.match(await readFile(path.join(copy, STUDIO_LAYOUT_FILE), "utf8"), /"version":2/);
  } finally {
    assert.equal(path.dirname(temporary), path.resolve(os.tmpdir()));
    assert(path.basename(temporary).startsWith("studio-layout-test-"));
    await rm(temporary, { recursive: true, force: true });
  }
  console.log("Studio layout: independent node/rail movement, persistence, Save As, mixed bounded history, stale/error recovery passed");
}
void main().catch(error => { console.error(error); process.exitCode = 1; });
