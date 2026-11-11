'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { STUDIO_ROOT, SNAPSHOT_PATH, synchronize, verifySnapshot, checkBackendVersions, parseManifest } = require('../scripts/sync-peepos-contract.cjs');
const { SOURCE_URL, MANIFEST_PATH, canonicalPath, fullSha, gitBlobHash, remoteSource } = require('../scripts/peepos-contract-source.cjs');

const A = '1'.repeat(40); const B = '2'.repeat(40);
const README = 'contracts/README.md'; const DOCUMENT = 'docs/Example contract.md';

async function sandbox(t) {
  const parent = path.join(STUDIO_ROOT, 'dist-test', 'contract-sync');
  await fs.mkdir(parent, { recursive: true });
  const root = await fs.mkdtemp(path.join(parent, 'case-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

function fixture(revision, options = {}) {
  const manifest = options.manifest || { manifest_version: 1, read_first: README, files: [README, DOCUMENT] };
  const files = new Map([[MANIFEST_PATH, JSON.stringify(manifest)], [README, '# Read first\n'], [DOCUMENT, `Contract at ${revision}\n`], ...Object.entries(options.files || {})]);
  return {
    revision,
    async read(file) {
      if (file === options.fail) throw new Error('Simulated failed download');
      if (file === options.missing || !files.has(file)) throw new Error(`Missing contract file: ${file}`);
      const bytes = Buffer.from(files.get(file));
      return { bytes, mode: file === options.badMode ? '120000' : '100644', blob: file === options.badHash ? '0'.repeat(40) : gitBlobHash(bytes) };
    },
  };
}

async function importFixture(root, revision = A, options = {}, extras = {}) {
  return synchronize({ root, revision, sourceFactory: async (_directory, requested) => {
    assert.equal(requested, revision);
    return fixture(revision, options);
  }, ...extras });
}

async function snapshotBytes(root) {
  const directory = path.join(root, SNAPSHOT_PATH);
  const result = {};
  async function walk(relative) {
    for (const entry of await fs.readdir(path.join(directory, relative), { withFileTypes: true })) {
      const name = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(name);
      else result[name] = (await fs.readFile(path.join(directory, name))).toString('base64');
    }
  }
  await walk('');
  return result;
}

test('initial import, deterministic repeat, explicit update, removed files and offline copy', async (t) => {
  const root = await sandbox(t);
  const first = await importFixture(root);
  assert.equal(first.unchanged, false);
  assert.equal(first.metadata.source_repository, SOURCE_URL);
  assert.equal(first.metadata.resolved_commit, A);
  assert.equal(first.metadata.files.length, 3);
  const before = await snapshotBytes(root);
  const repeat = await importFixture(root);
  assert.equal(repeat.unchanged, true);
  assert.deepEqual(await snapshotBytes(root), before);
  await importFixture(root, B, { manifest: { manifest_version: 1, read_first: README, files: [README, 'docs/New.md'] }, files: { 'docs/New.md': 'New revision' } });
  const verified = await verifySnapshot(path.join(root, SNAPSHOT_PATH));
  assert.equal(verified.resolved_commit, B);
  await assert.rejects(fs.access(path.join(root, SNAPSHOT_PATH, DOCUMENT)), { code: 'ENOENT' });
  const offlineRoot = await sandbox(t);
  await fs.cp(path.join(root, SNAPSHOT_PATH), path.join(offlineRoot, SNAPSHOT_PATH), { recursive: true });
  // Only vendored files copied: no source object, Git storage, or network.
  assert.deepEqual(await verifySnapshot(path.join(offlineRoot, SNAPSHOT_PATH)), verified);
});

test('download, missing file, source identity, mode, hash, manifest and publication failures preserve all previous bytes', async (t) => {
  const root = await sandbox(t);
  await importFixture(root);
  const before = await snapshotBytes(root);
  const attempts = [
    () => importFixture(root, B, { fail: MANIFEST_PATH }),
    () => importFixture(root, B, { fail: DOCUMENT }),
    () => importFixture(root, B, { missing: DOCUMENT }),
    () => importFixture(root, B, { badMode: README }),
    () => importFixture(root, B, { badHash: DOCUMENT }),
    () => importFixture(root, B, { manifest: { manifest_version: 2, files: [README] } }),
    () => importFixture(root, B, { manifest: { manifest_version: 1, read_first: README, files: [README, '../escape'] } }),
    () => importFixture(root, B, {}, { sourceFactory: async () => fixture(A) }),
    () => importFixture(root, B, {}, { sourceFactory: async () => { throw new Error('Fetch failed'); } }),
    () => importFixture(root, B, {}, { rename: async (from, to) => {
      if (from.endsWith('replacement')) throw new Error('Simulated publication failure');
      await fs.rename(from, to);
    } }),
    () => importFixture(root, B, {}, { rename: async () => { throw new Error('Destination is locked'); } }),
  ];
  for (const attempt of attempts) {
    await assert.rejects(attempt);
    assert.deepEqual(await snapshotBytes(root), before);
    assert.equal((await verifySnapshot(path.join(root, SNAPSHOT_PATH))).resolved_commit, A);
  }
});

test('failed initial import publishes nothing', async (t) => {
  const root = await sandbox(t);
  await assert.rejects(importFixture(root, A, { missing: DOCUMENT }));
  await assert.rejects(fs.access(path.join(root, SNAPSHOT_PATH)), { code: 'ENOENT' });
});

test('paths, duplicates, directory collisions and unsupported versions are rejected', () => {
  for (const file of ['../x', '/x', 'C:/x', 'C:x', '\\server\\file', 'a\\b', 'a/../b', 'a/./b', 'a//b', 'a/', 'a\0b', '.git/config', 'a:stream', 'con', 'NUL.txt', 'a. /b', 'a./b', 'a /b']) {
    assert.throws(() => canonicalPath(file), undefined, file);
  }
  assert.equal(canonicalPath('docs/03 Engine API/Contract.md'), 'docs/03 Engine API/Contract.md');
  for (const files of [[README, README], [README, 'CONTRACTS/readme.md'], [README, MANIFEST_PATH], [README, '_snapshot.json'], [README, 'docs/a', 'docs/a/file']]) {
    assert.throws(() => parseManifest(Buffer.from(JSON.stringify({ manifest_version: 1, read_first: README, files }))));
  }
  for (const manifest_version of [0, 2, '1', null]) {
    assert.throws(() => parseManifest(Buffer.from(JSON.stringify({ manifest_version, read_first: README, files: [README] }))));
  }
  for (const revision of ['main', 'v1', A.slice(0, 10), undefined, `${A} --evil`]) assert.throws(() => fullSha(revision));
});

test('concurrent update refuses without changing the snapshot', async (t) => {
  const root = await sandbox(t);
  await importFixture(root);
  const before = await snapshotBytes(root);
  await fs.mkdir(path.join(root, '.peepos-contract-sync', 'lock'));
  await assert.rejects(importFixture(root, B), /Another sync is active/);
  assert.deepEqual(await snapshotBytes(root), before);
});

test('offline verifier detects modified, missing and extra files; update does not overwrite edits', async (t) => {
  const root = await sandbox(t);
  await importFixture(root);
  const destination = path.join(root, SNAPSHOT_PATH);
  const file = path.join(destination, README);
  const original = await fs.readFile(file);
  await fs.writeFile(file, 'Modified');
  await assert.rejects(verifySnapshot(destination), /integrity/);
  await assert.rejects(importFixture(root, B), /integrity/);
  assert.equal(await fs.readFile(file, 'utf8'), 'Modified');
  await fs.writeFile(file, original);
  await fs.unlink(file);
  await assert.rejects(verifySnapshot(destination), /missing/);
  await fs.writeFile(file, original);
  await fs.writeFile(path.join(destination, 'unexpected.txt'), 'extra');
  await assert.rejects(verifySnapshot(destination), /unexpected/);
});

test('destination junction cannot redirect writes outside the requested snapshot', async (t) => {
  const root = await sandbox(t);
  const elsewhere = path.join(root, 'elsewhere');
  await fs.mkdir(elsewhere);
  await fs.symlink(elsewhere, path.join(root, 'vendor'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(importFixture(root), /symlink\/junction/);
  assert.deepEqual(await fs.readdir(elsewhere), []);
});

test('Git transport pins commit/tree/blob reads and rejects symlinks and submodules at any depth', async (t) => {
  const root = await sandbox(t); const tree = '3'.repeat(40); const subtree = '4'.repeat(40);
  const bytes = Buffer.from('contents\n'); const blob = gitBlobHash(bytes); const calls = [];
  let ancestorMode = '040000 tree'; let leafMode = '100644 blob';
  const runner = async (args) => {
    calls.push(args);
    const operation = args[0] === '-C' ? args.slice(2) : args;
    if (operation[0] === 'init' || operation[0] === 'fetch') return Buffer.alloc(0);
    if (operation[0] === 'rev-parse') return Buffer.from(operation.at(-1).includes('FETCH_HEAD') ? A : tree);
    if (operation[0] === 'ls-tree') return Buffer.from(operation.at(-1) === tree
      ? `${ancestorMode} ${subtree}\tdocs\0` : `${leafMode} ${blob}\tfile.md\0`);
    if (operation[0] === 'cat-file') return operation[1] === '-s' ? Buffer.from(String(bytes.length)) : bytes;
    throw new Error(`Unexpected Git operation ${operation}`);
  };
  async function source() {
    const temporary = await fs.mkdtemp(path.join(root, 'remote-'));
    return remoteSource(temporary, A, runner);
  }
  assert.deepEqual((await (await source()).read('docs/file.md')).bytes, bytes);
  assert.ok(calls.some((args) => args.includes(SOURCE_URL) && args.at(-1) === A));
  for (const mode of ['120000 blob', '160000 commit']) {
    leafMode = mode;
    await assert.rejects((await source()).read('docs/file.md'), /symlinks\/submodules/);
    leafMode = '100644 blob'; ancestorMode = mode;
    await assert.rejects((await source()).read('docs/file.md'), /symlinks\/submodules/);
    ancestorMode = '040000 tree';
  }
  await assert.rejects((await source()).read('docs/missing.md'), /Missing contract/);
});

test('blocked rollback retains previous snapshot and lock for recovery', async (t) => {
  const root = await sandbox(t);
  await importFixture(root);
  const before = await snapshotBytes(root);
  await assert.rejects(importFixture(root, B, {}, { rename: async (from, to) => {
    if (from.endsWith('replacement') || from.endsWith('previous')) throw new Error('Filesystem blocked');
    return fs.rename(from, to);
  } }), /Previous snapshot is preserved/);
  const backup = path.join(root, '.peepos-contract-sync/lock/previous');
  assert.equal((await verifySnapshot(backup)).resolved_commit, A);
  await fs.rename(backup, path.join(root, SNAPSHOT_PATH));
  assert.deepEqual(await snapshotBytes(root), before);
  await assert.rejects(importFixture(root, B), /Another sync is active/);
});

test('backend version check uses source declarations and actual hello fields, never executes source', async (t) => {
  const root = await sandbox(t);
  const files = {
    'tools/authoring/peepshow_authoring/service.py': 'SERVICE_API_VERSION = 140\nraise Exception("Do not execute")\n',
    'tools/authoring/peepshow_authoring/protocol.py': 'PROTOCOL_VERSION = 1\n',
  };
  await importFixture(root, A, { files, manifest: { manifest_version: 1, read_first: README, files: [README, ...Object.keys(files)] } });
  const destination = path.join(root, SNAPSHOT_PATH);
  const hello = { service_api_version: 140, protocol_version: 1 };
  assert.deepEqual(await checkBackendVersions(destination, hello), hello);
  assert.deepEqual(await checkBackendVersions(destination, { result: hello }), hello);
  await assert.rejects(checkBackendVersions(destination, { ...hello, service_api_version: 139 }), /Backend mismatch/);
  await assert.rejects(checkBackendVersions(destination, { ...hello, protocol_version: 2 }), /Backend mismatch/);
  await assert.rejects(checkBackendVersions(destination, {}), /missing/);
});
