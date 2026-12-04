import fs from 'fs';
import path from 'path';

const ROOTS = ['src', 'server', 'api'];
const EXTS = new Set(['.ts', '.tsx', '.js', '.mjs']);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'data') continue;
      walk(full, out);
    } else if (EXTS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

const files = ROOTS.flatMap((r) => walk(r));
const errors = [];

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split('\n');
  lines.forEach((line, idx) => {
    const ln = idx + 1;
    if (/\bconsole\.(log|debug)\(/.test(line) && !file.endsWith('lint-check.mjs')) {
      errors.push(`${file}:${ln}: Disallowed console.log/debug statement`);
    }
    if (/dangerouslySetInnerHTML/.test(line)) {
      errors.push(`${file}:${ln}: Avoid dangerouslySetInnerHTML`);
    }
    if (/\b(?:TODO|FIXME)\b/.test(line) || /lorem\s+ipsum/i.test(line)) {
      errors.push(`${file}:${ln}: Leftover TODO/FIXME/lorem text`);
    }
    if (/^\s*<img\b/.test(line) && !/alt=/.test(lines.slice(idx, idx + 8).join(' '))) {
      errors.push(`${file}:${ln}: <img> missing alt attribute`);
    }
  });
}

if (errors.length > 0) {
  console.error('Lint check failed:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`Lint hygiene passed across ${files.length} source files (0 errors).`);
