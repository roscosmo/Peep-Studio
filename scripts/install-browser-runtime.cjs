"use strict";
const fs = require("node:fs/promises");
const path = require("node:path");
const { inflateRawSync } = require("node:zlib");
const { spawnSync } = require("node:child_process");
const {
  canonicalPath,
  uniquePaths,
  sha256,
} = require("./peepos-contract-source.cjs");
const { safePath, publishSnapshot } = require("./sync-peepos-contract.cjs");
const pin = require("../browser/runtime-release.json");
const root = path.resolve(__dirname, "..");

// A bounded reader for this pinned ZIP distribution; no ZIP64/encrypted archives.
function unzip(bytes) {
  let end = bytes.length - 22;
  while (
    end >= Math.max(0, bytes.length - 65557) &&
    bytes.readUInt32LE(end) !== 0x06054b50
  )
    end--;
  if (end < 0 || bytes.readUInt32LE(end) !== 0x06054b50)
    throw Error("Invalid ZIP directory");
  if (bytes.readUInt32LE(end + 4) !== 0)
    throw Error("Multipart ZIP is not supported");
  const count = bytes.readUInt16LE(end + 10);
  let offset = bytes.readUInt32LE(end + 16);
  let total = 0;
  if (count > 10000 || count === 65535)
    throw Error("ZIP member limit exceeded");
  const files = new Map();
  const names = [];
  for (let i = 0; i < count; i++) {
    if (bytes.readUInt32LE(offset) !== 0x02014b50)
      throw Error("Invalid ZIP entry");
    const flags = bytes.readUInt16LE(offset + 8),
      method = bytes.readUInt16LE(offset + 10);
    const compressed = bytes.readUInt32LE(offset + 20),
      size = bytes.readUInt32LE(offset + 24);
    const nameLength = bytes.readUInt16LE(offset + 28),
      extra = bytes.readUInt16LE(offset + 30),
      comment = bytes.readUInt16LE(offset + 32);
    const mode = bytes.readUInt32LE(offset + 38) >>> 16,
      local = bytes.readUInt32LE(offset + 42);
    const name = new TextDecoder("utf-8", { fatal: true }).decode(
      bytes.subarray(offset + 46, offset + 46 + nameLength),
    );
    canonicalPath(name);
    names.push(name);
    total += size;
    if (
      flags & 1 ||
      ![0, 8].includes(method) ||
      ![0, 0x8000].includes(mode & 0xf000) ||
      size > 64 * 1024 * 1024 ||
      total > 128 * 1024 * 1024
    )
      throw Error("Unsupported ZIP entry");
    if (bytes.readUInt32LE(local) !== 0x04034b50)
      throw Error("Invalid ZIP local header");
    const start =
      local +
      30 +
      bytes.readUInt16LE(local + 26) +
      bytes.readUInt16LE(local + 28);
    if (start + compressed > bytes.length) throw Error("Truncated ZIP");
    const packed = bytes.subarray(start, start + compressed);
    const value =
      method === 8
        ? inflateRawSync(packed, { maxOutputLength: Math.max(1, size) })
        : packed;
    if (value.length !== size) throw Error("ZIP size mismatch");
    files.set(name, value);
    offset += 46 + nameLength + extra + comment;
  }
  uniquePaths(names);
  return files;
}

async function download() {
  let token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (!token) {
    const auth = spawnSync("git", ["credential", "fill"], {
      cwd: root,
      input: "protocol=https\nhost=github.com\n\n",
      encoding: "utf8",
      windowsHide: true,
      timeout: 15000,
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: "0",
        GCM_INTERACTIVE: "never",
      },
    });
    token = /^password=(.*)$/m.exec(auth.stdout || "")?.[1]?.trim();
  }
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Peep-Studio-runtime",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(
    `https://api.github.com/repos/${pin.repository}/releases/tags/${pin.tag}`,
    { headers, signal: AbortSignal.timeout(30000) },
  );
  if (!response.ok)
    throw Error(
      `Release lookup failed: HTTP ${response.status}. Authenticate GitHub Git or supply GH_TOKEN.`,
    );
  const release = await response.json();
  const asset = release.assets.find((item) => item.name === pin.archive);
  if (!asset) throw Error("Pinned runtime asset is missing");
  const downloaded = await fetch(
    `https://api.github.com/repos/${pin.repository}/releases/assets/${asset.id}`,
    {
      headers: { ...headers, Accept: "application/octet-stream" },
      signal: AbortSignal.timeout(120000),
    },
  );
  if (!downloaded.ok)
    throw Error(`Runtime download failed: HTTP ${downloaded.status}`);
  return Buffer.from(await downloaded.arrayBuffer());
}

async function install(archive) {
  const work = await safePath(root, ".peepos-browser-download");
  await fs.mkdir(work, { recursive: true });
  const lock = path.join(work, "lock");
  await fs.mkdir(lock); // Refuse concurrent/interrupted installations.
  const stage = path.join(lock, "replacement"),
    backup = path.join(lock, "previous");
  let published = false;
  try {
    const bytes = archive
      ? await fs.readFile(await safePath(root, archive.replaceAll("\\", "/")))
      : await download();
    if (sha256(bytes) !== pin.sha256)
      throw Error("Runtime ZIP SHA-256 mismatch");
    const files = unzip(bytes);
    if (sha256(files.get("manifest.json")) !== pin.manifest_sha256)
      throw Error("Runtime manifest integrity failure");
    const manifest = JSON.parse(files.get("manifest.json"));
    const contract = JSON.parse(
      await fs.readFile(
        path.join(root, "vendor/peepos-contract/_snapshot.json"),
        "utf8",
      ),
    );
    if (
      manifest.qualification_candidate ||
      manifest.backend_source_commit !== pin.revision ||
      manifest.contract_snapshot_revision !== contract.resolved_commit ||
      manifest.service_api_version !== pin.api ||
      manifest.protocol_version !== pin.protocol ||
      manifest.browser_transport_version !== 1
    )
      throw Error("Runtime/contract compatibility mismatch");
    const expected = [
      ...Object.keys(manifest.files),
      "manifest.json",
      "SHA256SUMS.txt",
    ].sort();
    if (JSON.stringify([...files.keys()].sort()) !== JSON.stringify(expected))
      throw Error("Runtime manifest membership mismatch");
    for (const [name, record] of Object.entries(manifest.files)) {
      const content = files.get(name);
      if (
        !content ||
        content.length !== record.bytes ||
        sha256(content) !== record.sha256
      )
        throw Error(`Runtime file integrity failure: ${name}`);
    }
    await fs.mkdir(stage);
    for (const [name, content] of files) {
      const target = await safePath(stage, name);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, content, { flag: "wx" });
    }
    const destination = await safePath(root, `browser/public/peepos/${pin.revision}`);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await publishSnapshot(stage, destination, backup);
    published = true;
    console.log(
      `Verified and installed API${pin.api} runtime at ${pin.revision} (${files.size} files).`,
    );
  } finally {
    const hasBackup = await fs.stat(backup).then(
      () => true,
      () => false,
    );
    if (published || !hasBackup)
      await fs.rm(lock, { recursive: true, force: true });
  }
}
async function verify() {
  const destination = await safePath(root, `browser/public/peepos/${pin.revision}`);
  const bytes = await fs.readFile(await safePath(destination, "manifest.json"));
  if (sha256(bytes) !== pin.manifest_sha256)
    throw Error(
      "Installed runtime manifest does not match the release. Run npm run browser:runtime.",
    );
  const manifest = JSON.parse(bytes);
  const contract = JSON.parse(
    await fs.readFile(
      path.join(root, "vendor/peepos-contract/_snapshot.json"),
      "utf8",
    ),
  );
  if (contract.resolved_commit !== pin.revision)
    throw Error("Contract snapshot and runtime revision differ.");
  uniquePaths(Object.keys(manifest.files));
  for (const [name, record] of Object.entries(manifest.files)) {
    const content = await fs.readFile(await safePath(destination, name));
    if (content.length !== record.bytes || sha256(content) !== record.sha256)
      throw Error(`Installed runtime integrity failure: ${name}`);
  }
  console.log(
    `Installed API${pin.api} runtime verified offline at ${pin.revision}.`,
  );
}
if (require.main === module)
  (process.argv[2] === "--verify" ? verify() : install(process.argv[2])).catch(
    (error) => {
      console.error(error.message);
      process.exitCode = 1;
    },
  );
module.exports = { unzip, verify, install };
