import { readFile } from 'node:fs/promises';

const requiredFiles = ['index.html', 'src/main.js', 'src/styles.css'];
const contents = Object.fromEntries(
  await Promise.all(requiredFiles.map(async (file) => [file, await readFile(file, 'utf8')]))
);

const checks = [
  ['HTML loads game script', contents['index.html'].includes('src/main.js')],
  ['Canvas exists', contents['index.html'].includes('id="game"')],
  ['Rally stage has surfaces', /surfaces:\s*\[/.test(contents['src/main.js'])],
  ['Keyboard controls implemented', contents['src/main.js'].includes('keydown') && contents['src/main.js'].includes('keyup')],
  ['Responsive HUD styles exist', contents['src/styles.css'].includes('@media')],
];

const failures = checks.filter(([, passed]) => !passed);
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
}

if (failures.length > 0) {
  process.exitCode = 1;
}
