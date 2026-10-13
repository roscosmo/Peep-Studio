const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const studioRoot = path.resolve(__dirname, '..');
const firmwareRoot = path.resolve(process.env.PEEPSHOW_FIRMWARE_ROOT || path.join(studioRoot, '..', 'PeepOS'));
const python = process.env.PEEPSHOW_PYTHON || 'python';
function copyProject(relative = 'examples/authoring/virtual_pet.peepproj') {
  const source = path.join(firmwareRoot, relative);
  if (!fs.existsSync(source)) throw new Error(`Missing PeepOS test fixture: ${source}`);
  const destination = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'peep-studio-test-')), path.basename(source));
  fs.cpSync(source, destination, { recursive: true });
  return destination;
}
// Old fixture generators may create projects, but never inside the PeepOS checkout.
function fixtureProject(relative, create = false) {
  return create ? path.join(studioRoot, 'dist', 'fixtures', path.basename(relative)) : copyProject(relative);
}
module.exports = { studioRoot, firmwareRoot, python, copyProject, fixtureProject };
