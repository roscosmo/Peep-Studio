const pin = require("../browser/runtime-release.json");
const test = require("node:test");
const assert = require("node:assert/strict");
const { unzip } = require("../scripts/install-browser-runtime.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");
function zip(names, modes = []) {
  const locals = [],
    directories = [];
  let offset = 0;
  names.forEach((name, index) => {
    const text = Buffer.from(name),
      local = Buffer.alloc(30 + text.length),
      directory = Buffer.alloc(46 + text.length);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(text.length, 26);
    text.copy(local, 30);
    directory.writeUInt32LE(0x02014b50);
    directory.writeUInt16LE(text.length, 28);
    directory.writeUInt32LE(((modes[index] ?? 0x8000) << 16) >>> 0, 38);
    directory.writeUInt32LE(offset, 42);
    text.copy(directory, 46);
    locals.push(local);
    directories.push(directory);
    offset += local.length;
  });
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(names.length, 8);
  end.writeUInt16LE(names.length, 10);
  end.writeUInt32LE(Buffer.concat(directories).length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...directories, end]);
}
test("runtime extractor rejects unsafe paths, duplicates and symlinks", () => {
  for (const name of [
    "../outside",
    "/absolute",
    "C:/outside",
    "a/../b",
    "a\\b",
  ])
    assert.throws(() => unzip(zip([name])), name);
  assert.throws(() => unzip(zip(["a", "a"])));
  assert.throws(() => unzip(zip(["a"], [0xa000])));
  assert.deepEqual(
    [...unzip(zip(["runtime/test.txt"])).keys()],
    ["runtime/test.txt"],
  );
});
test("runtime extractor rejects missing or truncated directory data", () => {
  for (const bytes of [
    Buffer.alloc(0),
    Buffer.alloc(30),
    zip(["a"]).subarray(0, 10),
  ])
    assert.throws(() => unzip(bytes));
});
test("failed replacement preserves the installed runtime", async () => {
  const root = path.resolve(__dirname, "..");
  const manifest = path.join(root, `browser/public/peepos/${pin.revision}/manifest.json`);
  const before = await fs.readFile(manifest);
  await fs.mkdir(path.join(root, "dist-test/browser-installer"), {
    recursive: true,
  });
  await fs.writeFile(
    path.join(root, "dist-test/browser-installer/invalid.zip"),
    zip(["wrong.txt"]),
  );
  const { install, verify } = require("../scripts/install-browser-runtime.cjs");
  await assert.rejects(
    install("dist-test/browser-installer/invalid.zip"),
    /SHA-256 mismatch/,
  );
  assert.deepEqual(await fs.readFile(manifest), before);
  await verify();
});
