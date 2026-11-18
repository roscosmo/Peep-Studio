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
  await run(process.execPath, ["--test", "tests/browser-watcher.test.mjs"]);
  await run(process.execPath, ["node_modules/typescript/bin/tsc", "--ignoreConfig", "tests/browser-flow-inspector.test.tsx", "--jsx", "react-jsx", "--esModuleInterop", "--module", "commonjs", "--target", "ES2022", "--types", "node", "--outDir", "dist-test/flow-inspector", "--skipLibCheck"]);
  await run(process.execPath, ["--test", "dist-test/flow-inspector/tests/browser-flow-inspector.test.js"]);
  await run(process.execPath, [
    "node_modules/typescript/bin/tsc",
    "-p",
    "browser/tsconfig.json",
  ]);
  await run(process.execPath, [
    "node_modules/typescript/bin/tsc",
    "--ignoreConfig",
    "browser/src/facingAuthoring.ts",
    "browser/src/animationAuthoring.ts",
    "browser/src/actionDrafts.ts",
    "browser/src/model.ts",
    "browser/src/mapAuthoring.ts",
    "browser/src/mapSelection.ts",
    "browser/src/mapObjects.ts",
    "browser/src/cameraAuthoring.ts",
    "browser/src/variableAuthoring.ts",
    "browser/src/variableTypeChange.ts",
    "browser/src/mapViewport.ts",
    "browser/src/placementViewport.ts",
    "browser/src/authoringFeedback.ts",
    "browser/src/visualAuthoring.ts",
    "browser/src/flowAuthoring.ts",
    "browser/src/layout.ts",
    "browser/src/graphArrowGeometry.ts",
    "browser/src/projectArchive.ts",
    "browser/src/operationErrors.ts",
    "browser/src/projectSession.ts",
    "--target",
    "ES2022",
    "--module",
    "commonjs",
    "--outDir",
    "dist-test/browser-model",
    "--skipLibCheck",
  ]);
  await run(process.execPath, [
    "--test",
    "tests/browser-facing.test.cjs",
    "tests/browser-animation.test.cjs",
    "tests/browser-model.test.cjs",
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
  const { build } = await import("vite");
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
