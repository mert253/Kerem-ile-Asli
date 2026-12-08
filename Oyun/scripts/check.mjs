import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const tests = readdirSync('scripts').filter(name => /^verify-.*\.ts$/.test(name)).sort();
let failures = 0;
for (const test of tests) {
  console.log(`\nCHECK ${test}`);
  const result = spawnSync(process.execPath, [path.resolve('node_modules/jiti/lib/jiti-cli.mjs'), `scripts/${test}`], { stdio: 'inherit', env: { ...process.env, BASE_URL: '/' } });
  if (result.status !== 0) failures++;
}
console.log(`\n${tests.length - failures}/${tests.length} verification suites passed.`);
process.exitCode = failures ? 1 : 0;
