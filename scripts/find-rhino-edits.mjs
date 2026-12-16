import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const ledger = path.join(root, 'docs/modeling/rhino-published-hashes.json');
const drive = process.argv[2] ?? 'X:/내 드라이브/POCKETTECTURE/BUILDING';

function modelFiles(directory) {
  return fs.readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.toLowerCase().endsWith('.3dm'))
    .map(entry => path.relative(directory, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .sort();
}

function hash(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

const published = JSON.parse(fs.readFileSync(ledger, 'utf8'));
const files = modelFiles(drive);
const changed = [];
for (const file of files) {
  const sha256 = hash(path.join(drive, file));
  if (published[file] !== sha256) changed.push({ file, sha256, status: published[file] ? 'modified' : 'new' });
}
const existing = new Set(files);
const missing = Object.keys(published).filter(file => !existing.has(file));
console.log(JSON.stringify({ scanned: files.length, changed, missing }, null, 2));
