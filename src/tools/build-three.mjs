// Run from site/ with the offline three@0.170.0 and esbuild dependencies.
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const perf = resolve('../book/work/v3/perf');
const { build } = createRequire(perf + '/package.json')('esbuild');
const cover = await readFile('assets/js/cover.js', 'utf8');
const names = [...new Set([...cover.matchAll(/\bTHREE\.(\w+)/g)].map(match => match[1]))].sort();
if (!names.includes('WebGLRenderer')) throw Error('Check the cover imports');
await build({
  stdin: { contents: `export { ${names.join(', ')} } from 'three';`, resolveDir: perf },
  outfile: 'vendor/three.trim.min.js', format: 'esm', bundle: true, minify: true,
  legalComments: 'inline', logLevel: 'info'
});
