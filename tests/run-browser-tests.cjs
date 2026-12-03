"use strict";
const { spawn } = require("node:child_process");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
function run(executable, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd: root,
      env,
      stdio: "inherit",
      windowsHide: true,
    });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(Error(`Browser check exited ${code}`)),
    );
  });
}
(async () => {
  await require("../scripts/install-browser-runtime.cjs").verify();
  await run(process.execPath, ['tests/run-browser-scene-tests.cjs']);
  await run(process.execPath, ['tests/run-browser-condition-tests.cjs']);
  await run(process.execPath, ["--test", "tests/browser-diagnostics.test.cjs", "tests/browser-crash-diagnostics.test.cjs"]);
  await run(process.execPath, ["tests/run-browser-stall-transport-tests.cjs"]);
  await run(process.execPath, ["--expose-gc", "tests/run-graph-retention.cjs", "--assert"]);
  await run(process.execPath, ["--expose-gc", "tests/run-graph-retention.cjs", "--overview", "--assert"]);
  await run(process.execPath, ["--expose-gc", "tests/run-preview-retention.cjs"]);
  await run(process.execPath, ["--expose-gc", "tests/run-react-timing-retention.cjs"]);
  await run(process.execPath, ["--test", "tests/browser-target-capabilities.test.cjs"]);
  await run(process.execPath, ["tests/run-flow-facing.cjs"]);
  await run(process.execPath, ["tests/run-transition-joins.cjs"]);
  await run(process.execPath, ["--test", "tests/browser-watcher.test.mjs"]);
  // Compile the browser import graph with Vite, as the application does. Keep
  // Node's test runner and React external; no worker is created by this markup test.
  const { build } = await import("vite");
  await build({
    configFile: false,
    root,
    publicDir: false,
    logLevel: "error",
    define: { "import.meta.env.BASE_URL": JSON.stringify("/") },
    build: {
      outDir: "dist-test/flow-inspector",
      emptyOutDir: true,
      lib: {
        entry: path.join(root, "tests/browser-flow-inspector.test.tsx"),
        formats: ["cjs"],
        fileName: () => "browser-flow-inspector.test.cjs",
      },
      rollupOptions: { external: [/^node:/, /^react(?:\/|$)/, /^react-dom(?:\/|$)/] },
    },
  });
  await run(process.execPath, ["--test", "dist-test/flow-inspector/browser-flow-inspector.test.cjs"]);
  await run(process.execPath, [
    "node_modules/typescript/bin/tsc",
    "-p",
    "browser/tsconfig.json",
  ]);
  // Emit explicit flat entry paths, cleaning old artifacts. TypeScript's inferred
  // root can change as imports grow, leaving tests loading stale flat files.
  const files = await require('node:fs/promises').readdir(path.join(root,'browser/src'));
  await build({
    configFile:false, root, publicDir:false, logLevel:'error',
    define:{'import.meta.env.BASE_URL':JSON.stringify('/')},
    build:{outDir:'dist-test/browser-model',emptyOutDir:true,minify:false,
      lib:{entry:Object.fromEntries(files.filter(f=>f.endsWith('.ts')&&!f.endsWith('.d.ts')).map(f=>[f.slice(0,-3),path.join(root,'browser/src',f)])),formats:['cjs'],fileName:(_format,name)=>name+'.js'},
    },
  });
  await run(process.execPath, [
    "--test",
    "tests/browser-facing.test.cjs",
    "tests/browser-animation.test.cjs",
    "tests/browser-model.test.cjs",
    "tests/browser-logic-workspace.test.cjs",
    "tests/browser-staged-actions.test.cjs",
    "tests/browser-artwork.test.cjs",
    "tests/browser-map-selection.test.cjs",
    "tests/browser-map.test.cjs",
    "tests/browser-camera.test.cjs",
    "tests/browser-behavior.test.cjs",
    "tests/browser-variables.test.cjs",
    "tests/browser-map-viewport.test.cjs",
    "tests/browser-placement-viewport.test.cjs",
    "tests/browser-feedback.test.cjs",
    "tests/browser-groups.test.cjs",
    "tests/browser-flow.test.cjs",
    "tests/browser-flow-endpoints.test.cjs",
    "tests/browser-layout.test.cjs",
    "tests/browser-state-connections.test.cjs",
    "tests/browser-runtime-installer.test.cjs",
    "tests/browser-session.test.cjs",
  ]);
  await build({
    configFile: false,
    root,
    publicDir: false,
    logLevel: "error",
    define: {
      "import.meta.env.BASE_URL": JSON.stringify("/"),
      "process.env.NODE_ENV": JSON.stringify("production"),
    },
    build: {
      outDir: "dist-test/browser-host",
      emptyOutDir: true,
      lib: {
        entry: path.join(root, "tests/browser-host-entry.ts"),
        formats: ["es"],
        fileName: () => "host.mjs",
      },
    },
  });
  await run(require("electron"), ["tests/browser-runtime-check.cjs"]);
  await run(require("electron"), ["tests/browser-behavior-check.cjs"]);
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
