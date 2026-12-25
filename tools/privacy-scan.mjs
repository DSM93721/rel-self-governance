#!/usr/bin/env node
// Privacy preflight for publish/: fail on tokens, private keys, local home paths, emails.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEXT_EXT = /\.(md|txt|json|jsonl|mjs|js|html|csv)$/i;

const PATTERNS = [
  ['github-token', /gh[pousr]_[A-Za-z0-9]{20,}/g],
  ['github-fine-grained-pat', /github_pat_[A-Za-z0-9_]{20,}/g],
  ['api-key-sk', /sk-[A-Za-z0-9]{20,}/g],
  ['private-key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ['bearer-token', /Bearer\s+[A-Za-z0-9._-]{20,}/g],
  ['win-home-path', /[A-Za-z]:[\\/]+Users[\\/]+(?!<user>)[^\\/\s"'<>]+/g],
  ['posix-home-path', /\/Users\/(?!<user>)[A-Za-z0-9._-]+/g],
  ['email', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g],
];

const mask = (s) => (s.length <= 10 ? s.slice(0, 2) + '…' : s.slice(0, 4) + '…' + s.slice(-4));

export function scanText(text) {
  const hits = [];
  for (const [name, re] of PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      hits.push({ pattern: name, excerpt: mask(m[0]) });
    }
  }
  return hits;
}

function walk(dir) {
  const rows = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) rows.push(...walk(p));
    else if (st.isFile()) rows.push(p);
  }
  return rows;
}

export function scanDir(dir) {
  const files = walk(dir).sort();
  const hits = [];
  for (const abs of files) {
    if (!TEXT_EXT.test(abs)) continue;
    let text;
    try { text = readFileSync(abs, 'utf8'); } catch { continue; }
    for (const h of scanText(text)) hits.push({ path: relative(dir, abs).split(sep).join('/'), ...h });
  }
  return { ok: hits.length === 0, files: files.length, scanned: files.filter((f) => TEXT_EXT.test(f)).length, hits };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const defaultDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'publish');
  const dir = resolve(process.argv[2] || defaultDir);
  const result = scanDir(dir);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.ok ? 0 : 1);
}
