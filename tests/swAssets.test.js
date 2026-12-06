import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function walkFiles(dir, extFilter) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extFilter));
    } else if (extFilter(entry.name)) {
      results.push(`./${path.relative(rootDir, full).replaceAll(path.sep, '/')}`);
    }
  }
  return results;
}

test('sw.js CORE_ASSETS caches all CSS, JS modules, and root assets', () => {
  const swSource = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf8');
  const match = swSource.match(/CORE_ASSETS\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(match, 'CORE_ASSETS array should exist in sw.js');

  const cachedAssets = new Set(
    Array.from(match[1].matchAll(/['"]([^'"]+)['"]/g)).map(m => m[1])
  );

  // Check every listed asset exists on disk (except './')
  for (const asset of cachedAssets) {
    if (asset === './') continue;
    const diskPath = path.join(rootDir, asset.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(diskPath), `Cached asset missing on disk: ${asset}`);
  }

  // Check every file in styles/ and src/ is cached for offline use
  const styleFiles = walkFiles(path.join(rootDir, 'styles'), name => name.endsWith('.css'));
  const srcFiles = walkFiles(path.join(rootDir, 'src'), name => name.endsWith('.js'));

  for (const file of [...styleFiles, ...srcFiles]) {
    assert.ok(cachedAssets.has(file), `Asset missing from sw.js CORE_ASSETS: ${file}`);
  }
});
