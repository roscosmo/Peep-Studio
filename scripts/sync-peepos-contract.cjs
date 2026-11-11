'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const {
  SOURCE_URL, MANIFEST_PATH, METADATA_PATH, MAX_FILE_BYTES,
  fullSha, canonicalPath, uniquePaths, sha256, gitBlobHash, remoteSource,
} = require('./peepos-contract-source.cjs');

const STUDIO_ROOT = path.resolve(__dirname, '..');
const SNAPSHOT_PATH = 'vendor/peepos-contract';
const SCRATCH_PATH = '.peepos-contract-sync';

function parseManifest(bytes) {
  const manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!manifest || manifest.manifest_version !== 1) throw new Error('Unsupported manifest version; only manifest_version 1 is supported.');
  if (!Array.isArray(manifest.files) || manifest.files.length === 0 || manifest.files.length > 10000) {
    throw new Error('Manifest must contain a nonempty files array (at most 10000 files).');
  }
  uniquePaths([...manifest.files, MANIFEST_PATH, METADATA_PATH]);
  if (manifest.read_first !== 'contracts/README.md' || !manifest.files.includes(manifest.read_first)) {
    throw new Error('Manifest must include read_first: contracts/README.md.');
  }
  return manifest;
}

async function exists(file) {
  try { return await fs.lstat(file); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

// Check every existing ancestor, not just the leaf. Junctions and symlinks
// must never redirect staging, verification, cleanup, or publication elsewhere.
async function safePath(root, relative) {
  canonicalPath(relative);
  const realRoot = await fs.realpath(root);
  if (path.resolve(realRoot).toLowerCase() !== path.resolve(root).toLowerCase()) {
    throw new Error('Studio root must not be a symlink or junction.');
  }
  let current = root;
  for (const segment of relative.split('/')) {
    current = path.join(current, segment);
    const info = await exists(current);
    if (info?.isSymbolicLink()) throw new Error(`Refusing symlink/junction: ${current}`);
  }
  return current;
}

async function filesBelow(root) {
  const files = [];
  async function walk(relative) {
    const directory = relative ? await safePath(root, relative) : root;
    for (const item of await fs.readdir(directory, { withFileTypes: true })) {
      const name = relative ? `${relative}/${item.name}` : item.name;
      canonicalPath(name);
      if (item.isSymbolicLink()) throw new Error(`Refusing symlink/junction: ${name}`);
      if (item.isDirectory()) await walk(name);
      else if (item.isFile()) files.push(name);
      else throw new Error(`Not a regular file: ${name}`);
    }
  }
  await walk('');
  return files.sort();
}

async function verifySnapshot(directory) {
  await safePath(directory, METADATA_PATH);
  const metadata = JSON.parse(await fs.readFile(path.join(directory, METADATA_PATH), 'utf8'));
  if (metadata.snapshot_format !== 1 || metadata.source_repository !== SOURCE_URL || metadata.manifest_version !== 1) {
    throw new Error('Invalid snapshot metadata.');
  }
  fullSha(metadata.resolved_commit);
  const manifestFile = await safePath(directory, MANIFEST_PATH);
  const manifest = parseManifest(await fs.readFile(manifestFile));
  if (!Array.isArray(metadata.files)) throw new Error('Snapshot metadata has no file list.');
  const expected = [...manifest.files, MANIFEST_PATH].sort();
  const recorded = uniquePaths(metadata.files.map((entry) => entry.path)).sort();
  if (JSON.stringify(recorded) !== JSON.stringify(expected)) throw new Error('Metadata file list differs from manifest.');
  const actual = await filesBelow(directory);
  if (JSON.stringify(actual) !== JSON.stringify([...expected, METADATA_PATH].sort())) {
    throw new Error('Snapshot contains missing or unexpected files.');
  }
  for (const entry of metadata.files) {
    if (!['100644', '100755'].includes(entry.git_mode)) throw new Error(`Invalid file mode: ${entry.path}`);
    const bytes = await fs.readFile(await safePath(directory, entry.path));
    if (bytes.length !== entry.bytes || sha256(bytes) !== entry.sha256 || gitBlobHash(bytes) !== entry.git_blob) {
      throw new Error(`Snapshot integrity failure: ${entry.path}`);
    }
  }
  return metadata;
}

async function checkBackendVersions(directory, hello) {
  const result = hello?.result ?? hello;
  const definitions = [
    ['service_api_version', 'tools/authoring/peepshow_authoring/service.py', 'SERVICE_API_VERSION'],
    ['protocol_version', 'tools/authoring/peepshow_authoring/protocol.py', 'PROTOCOL_VERSION'],
  ];
  const versions = {};
  for (const [field, file, constant] of definitions) {
    // Read declarations as text only. Vendored Python is never executed.
    const source = await fs.readFile(await safePath(directory, file), 'utf8');
    const matches = [...source.matchAll(new RegExp(`^${constant}\\s*=\\s*(\\d+)\\s*$`, 'gm'))];
    if (matches.length !== 1) throw new Error(`Cannot establish ${field} from the contract snapshot; review its declarations.`);
    versions[field] = Number(matches[0][1]);
    if (result?.[field] !== versions[field]) {
      throw new Error(`Backend mismatch: snapshot ${field}=${versions[field]}, service.hello ${field}=${result?.[field] ?? 'missing'}. Update/select the backend separately.`);
    }
  }
  return versions;
}

async function stageSnapshot(stage, source, revision, progress = () => {}) {
  if (source.revision !== fullSha(revision)) throw new Error('Source resolved to a different commit.');
  const manifestEntry = await source.read(MANIFEST_PATH);
  const manifest = parseManifest(manifestEntry.bytes);
  await fs.mkdir(stage);
  const records = []; let totalBytes = 0;
  for (const file of [MANIFEST_PATH, ...manifest.files]) {
    const entry = file === MANIFEST_PATH ? manifestEntry : await source.read(file);
    if (!['100644', '100755'].includes(entry.mode) || !Buffer.isBuffer(entry.bytes) ||
        entry.bytes.length > MAX_FILE_BYTES || gitBlobHash(entry.bytes) !== entry.blob) {
      throw new Error(`Invalid file mode or content integrity: ${file}`);
    }
    totalBytes += entry.bytes.length;
    if (totalBytes > 256 * 1024 * 1024) throw new Error('Contract snapshot exceeds 256 MiB.');
    const destination = await safePath(stage, file);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, entry.bytes, { flag: 'wx' });
    records.push({ path: file, bytes: entry.bytes.length, sha256: sha256(entry.bytes), git_blob: entry.blob, git_mode: entry.mode });
    if (records.length % 50 === 0) progress(`Downloaded and checked ${records.length}/${manifest.files.length + 1} files.`);
  }
  records.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const metadata = {
    snapshot_format: 1,
    source_repository: SOURCE_URL,
    resolved_commit: source.revision,
    manifest_version: manifest.manifest_version,
    read_first: manifest.read_first,
    purpose: 'Reference material only; not a backend distribution or capability grant.',
    backend_compatibility: 'Verify the separately selected backend using service.hello; this import does not update or qualify a browser worker.',
    files: records,
  };
  await fs.writeFile(path.join(stage, METADATA_PATH), JSON.stringify(metadata, null, 2) + '\n', { flag: 'wx' });
  await verifySnapshot(stage);
  return metadata;
}

async function publishSnapshot(stage, destination, backup, rename = fs.rename) {
  const previous = await exists(destination);
  if (previous && !previous.isDirectory()) throw new Error('Snapshot destination is not a directory.');
  if (previous) await rename(destination, backup);
  try {
    await rename(stage, destination);
  } catch (error) {
    if (previous) {
      try { await rename(backup, destination); }
      catch (restoreError) {
        throw new Error(`Publication failed and rollback was blocked. Previous snapshot is preserved at ${backup}. ${restoreError.message}`, { cause: error });
      }
    }
    throw error;
  }
}

async function synchronize({ root = STUDIO_ROOT, revision, sourceFactory = remoteSource, rename, progress = () => {} }) {
  const requested = fullSha(revision);
  if (requested === 'dad638688a23cda304adf8205d6543ab9bc14f30') throw new Error('This baseline predates the contract manifest. Supply the contract-export commit.');
  const scratch = await safePath(root, SCRATCH_PATH);
  const destination = await safePath(root, SNAPSHOT_PATH);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.mkdir(scratch, { recursive: true });
  const lock = await safePath(root, `${SCRATCH_PATH}/lock`);
  try { await fs.mkdir(lock); }
  catch (error) {
    if (error.code === 'EEXIST') throw new Error(`Another sync is active or was interrupted. Inspect ${lock} before retrying; any previous snapshot backup is kept there.`);
    throw error;
  }
  const stage = path.join(lock, 'replacement'); const backup = path.join(lock, 'previous');
  let published = false;
  try {
    progress(`Fetching ${requested} from ${SOURCE_URL}`);
    const source = await sourceFactory(lock, requested);
    const metadata = await stageSnapshot(stage, source, requested, progress);
    let unchanged = false;
    if (await exists(destination)) {
      // Refuse to overwrite hand-edited/corrupted snapshots. Fix the OS source
      // and reimport, or restore the committed Studio snapshot first.
      const previous = await verifySnapshot(destination);
      unchanged = JSON.stringify(previous) === JSON.stringify(metadata);
    }
    if (!unchanged) {
      await safePath(root, SNAPSHOT_PATH);
      await publishSnapshot(stage, destination, backup, rename);
      published = true;
    }
    return { metadata, unchanged };
  } finally {
    // If rollback itself is blocked, never delete the only surviving old copy.
    const recoveryNeeded = !published && await exists(backup);
    if (!recoveryNeeded) {
      try { await fs.rm(lock, { recursive: true, force: true }); }
      catch { progress(`Sync storage could not be removed: ${lock}. Snapshot contents are unaffected; remove this storage before another sync.`); }
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--verify' && (args.length === 1 || (args.length === 3 && args[1] === '--hello'))) {
    const snapshot = await safePath(STUDIO_ROOT, SNAPSHOT_PATH);
    const metadata = await verifySnapshot(snapshot);
    console.log(`Offline verification passed: ${metadata.files.length} files at ${metadata.resolved_commit}.`);
    if (args.length === 3) {
      const helloPath = await safePath(STUDIO_ROOT, args[2]);
      const versions = await checkBackendVersions(snapshot, JSON.parse(await fs.readFile(helloPath, 'utf8')));
      console.log(`Backend versions match: API ${versions.service_api_version}, protocol ${versions.protocol_version}. Feature readiness still requires live discovery and project validation.`);
    } else console.log('Backend compatibility not checked. Supply --hello with a fresh service.hello JSON response saved inside Studio.');
  } else if (args.length === 2 && args[0] === '--revision') {
    const { metadata, unchanged } = await synchronize({ revision: args[1], progress: console.log });
    console.log(`${unchanged ? 'Already current' : 'Imported'}: ${metadata.files.length} files at ${metadata.resolved_commit}.`);
    console.log('Start at vendor/peepos-contract/contracts/README.md. Browser backend unchanged.');
  } else {
    throw new Error('Usage: node scripts/sync-peepos-contract.cjs --revision FULL_COMMIT_SHA\n       node scripts/sync-peepos-contract.cjs --verify [--hello studio-relative/hello.json]');
  }
}

if (require.main === module) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
module.exports = { STUDIO_ROOT, SNAPSHOT_PATH, parseManifest, safePath, verifySnapshot, checkBackendVersions, stageSnapshot, publishSnapshot, synchronize };
