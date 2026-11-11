'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');

const SOURCE_URL = 'https://github.com/roscosmo/PeepOS.git';
const MANIFEST_PATH = 'contracts/export-manifest.json';
const METADATA_PATH = '_snapshot.json';
const MAX_FILE_BYTES = 32 * 1024 * 1024;

function fullSha(value) {
  if (typeof value !== 'string' || !/^[0-9a-f]{40}$/i.test(value)) {
    throw new Error('Supply the explicit full 40-character PeepOS commit SHA. Branches and tags are not accepted.');
  }
  return value.toLowerCase();
}

// Reject Windows path aliases as well as ordinary directory traversal.
function canonicalPath(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 1024 ||
      /[\\\x00-\x1f\x7f<>:"|?*]/u.test(value) || value !== value.normalize('NFC')) {
    throw new Error(`Invalid contract path: ${JSON.stringify(value)}`);
  }
  for (const part of value.split('/')) {
    if (!part || part === '.' || part === '..' || /[. ]$/.test(part) ||
        /^\.git$/i.test(part) || /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part)) {
      throw new Error(`Non-canonical contract path: ${JSON.stringify(value)}`);
    }
  }
  return value;
}

function uniquePaths(values) {
  const seen = new Set();
  for (const value of values) {
    canonicalPath(value);
    const key = value.toLowerCase();
    if (seen.has(key)) throw new Error(`Duplicate contract path: ${value}`);
    seen.add(key);
  }
  for (const value of values) {
    const parts = value.toLowerCase().split('/');
    while (parts.length > 1) {
      parts.pop();
      if (seen.has(parts.join('/'))) throw new Error(`File/directory path conflict: ${value}`);
    }
  }
  return values;
}

function sha256(bytes) { return createHash('sha256').update(bytes).digest('hex'); }
function gitBlobHash(bytes) {
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
}

function runGit(args, cwd, maxBytes = MAX_FILE_BYTES, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const environment = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never',
      TMP: cwd, TEMP: cwd, TMPDIR: cwd };
    for (const key of Object.keys(environment)) {
      if (/^GIT_(DIR|WORK_TREE|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|COMMON_DIR|CONFIG|CONFIG_COUNT|CONFIG_KEY_\d+|CONFIG_VALUE_\d+|TEMPLATE_DIR)$/i.test(key)) delete environment[key];
    }
    const child = spawn('git', ['-c', 'core.autocrlf=false', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false', '-c', 'protocol.file.allow=never',
      '-c', 'protocol.ext.allow=never', ...args], {
      cwd, windowsHide: true, shell: false,
      env: environment,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const stdout = []; const stderr = []; let size = 0; let error;
    const timer = setTimeout(() => { error = new Error('PeepOS Git request timed out.'); child.kill(); }, timeoutMs);
    child.stdout.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) { error = new Error('PeepOS Git response exceeds the size limit.'); child.kill(); }
      else stdout.push(chunk);
    });
    let errorSize = 0;
    child.stderr.on('data', (chunk) => { errorSize += chunk.length; if (errorSize <= 16000) stderr.push(chunk); });
    child.on('error', (err) => { clearTimeout(timer); reject(err); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (error) reject(error);
      else if (code !== 0) reject(new Error(`PeepOS Git request failed (${code}): ${Buffer.concat(stderr).toString('utf8').trim()}`));
      else resolve(Buffer.concat(stdout));
    });
  });
}

// Only this disposable repository is fetched into. No local OS checkout or
// Studio index, branch, worktree, or global Git configuration is changed.
async function remoteSource(workDirectory, revision, run = runGit) {
  const requested = fullSha(revision);
  const repository = path.join(workDirectory, 'remote.git');
  const templates = path.join(workDirectory, 'empty-templates');
  await fs.mkdir(templates);
  await run(['init', '--bare', `--template=${templates}`, repository], workDirectory);
  const git = (args, maxBytes) => run(['-C', repository, ...args], workDirectory, maxBytes);
  await git(['fetch', '--no-tags', '--recurse-submodules=no', '--depth=1', SOURCE_URL, requested]);
  const resolved = fullSha((await git(['rev-parse', '--verify', 'FETCH_HEAD^{commit}'])).toString('utf8').trim());
  if (resolved !== requested) throw new Error('Fetched commit does not match the requested revision.');
  const rootTree = fullSha((await git(['rev-parse', `${resolved}^{tree}`])).toString('utf8').trim());
  const trees = new Map();
  async function tree(sha) {
    if (!trees.has(sha)) {
      const entries = new Map();
      for (const record of (await git(['ls-tree', '-z', sha])).toString('utf8').split('\0').filter(Boolean)) {
        const match = /^(\d{6}) (blob|tree|commit) ([0-9a-f]{40})\t([\s\S]+)$/.exec(record);
        if (!match) throw new Error('Invalid Git tree response.');
        entries.set(match[4], { mode: match[1], type: match[2], sha: match[3] });
      }
      trees.set(sha, entries);
    }
    return trees.get(sha);
  }
  return {
    revision: resolved,
    async read(file) {
      canonicalPath(file);
      const parts = file.split('/'); let treeSha = rootTree; let entry;
      for (let i = 0; i < parts.length; i++) {
        entry = (await tree(treeSha)).get(parts[i]);
        if (!entry) throw new Error(`Missing contract file at ${resolved}: ${file}`);
        const directory = i < parts.length - 1;
        if (directory ? entry.type !== 'tree' || entry.mode !== '040000'
          : entry.type !== 'blob' || !['100644', '100755'].includes(entry.mode)) {
          throw new Error(`Contract path is not a regular file (symlinks/submodules are forbidden): ${file}`);
        }
        treeSha = entry.sha;
      }
      const size = Number((await git(['cat-file', '-s', entry.sha])).toString('utf8').trim());
      if (!Number.isSafeInteger(size) || size < 0 || size > MAX_FILE_BYTES) throw new Error(`Contract file is too large: ${file}`);
      const bytes = await git(['cat-file', 'blob', entry.sha]);
      if (bytes.length !== size || gitBlobHash(bytes) !== entry.sha) throw new Error(`Git blob integrity failure: ${file}`);
      return { bytes, mode: entry.mode, blob: entry.sha };
    },
  };
}

module.exports = { SOURCE_URL, MANIFEST_PATH, METADATA_PATH, MAX_FILE_BYTES,
  fullSha, canonicalPath, uniquePaths, sha256, gitBlobHash, remoteSource };
