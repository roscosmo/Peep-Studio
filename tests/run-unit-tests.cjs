const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tests = fs.readdirSync(__dirname).filter(name => name.endsWith('.test.ts')).sort();
for (const name of tests) {
  const file = path.join(__dirname, '../dist-test/tests', name.replace(/\.ts$/, '.js'));
  const result = spawnSync(process.execPath, [file], { stdio: 'inherit', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
console.log(`${tests.length} TypeScript test files passed`);
