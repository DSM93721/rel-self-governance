#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateTrace } from './check.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const expected = {
  clean: { A: 'PASS', B: 'UNKNOWN', C: 'PASS', D: 'PASS', E: 'PASS', F: 'PASS', G: 'PASS' },
  violations: { A: 'VIOLATION', B: 'UNKNOWN', C: 'VIOLATION', D: 'VIOLATION', E: 'UNKNOWN', F: 'VIOLATION', G: 'VIOLATION' },
  insufficient: { A: 'UNKNOWN', B: 'UNKNOWN', C: 'UNKNOWN', D: 'UNKNOWN', E: 'UNKNOWN', F: 'UNKNOWN', G: 'UNKNOWN' },
};
let failures = 0;
for (const [name, want] of Object.entries(expected)) {
  const trace = JSON.parse(readFileSync(join(HERE, 'fixtures', name + '.json'), 'utf8'));
  const got = evaluateTrace(trace);
  for (const rule of Object.keys(want)) {
    const ok = got.rules[rule].status === want[rule];
    if (!ok) failures++;
    console.log(`${ok ? 'OK' : 'FAIL'} ${name}.${rule}: got ${got.rules[rule].status}, want ${want[rule]}`);
  }
  console.log(`${name} summary`, got.summary);
}
if (failures) { console.error(`${failures} assertion(s) failed`); process.exit(1); }
console.log('ALL_ASSERTIONS_PASS');
