const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const helper = path.join(__dirname, 'backend-paths.cjs');
const studio = path.resolve(__dirname, '..');
for (const configured of ['', path.join(os.tmpdir(), 'selected-peepos')]) {
  const result = spawnSync(process.execPath, ['-e', `const p=require(process.argv[1]);console.log(JSON.stringify({root:p.firmwareRoot,studio:p.studioRoot,created:p.fixtureProject('examples/authoring/fixture.peepproj',true)}))`, helper], {
    cwd: os.tmpdir(), env: { ...process.env, PEEPSHOW_FIRMWARE_ROOT: configured }, encoding: 'utf8', windowsHide: true,
  });
  assert.equal(result.status, 0, result.stderr);
  const actual = JSON.parse(result.stdout);
  assert.equal(actual.root, configured || path.resolve(studio, '..', 'PeepOS'));
  assert.equal(actual.studio, studio);
  assert.equal(actual.created, path.join(studio, 'dist', 'fixtures', 'fixture.peepproj'));
}
console.log('Backend checkout resolution tests passed (default/override, independent of current directory)');
