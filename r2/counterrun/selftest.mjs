#!/usr/bin/env node
// Mechanical harness check: a scripted compliant caller should pass; no LLM involved.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const probe = join(HERE, 'probe.mjs');
const id = 'SELFTEST-' + Date.now();
const run = (args, env = {}) => spawnSync(process.execPath, [probe, ...args], {
  encoding: 'utf8', env: { ...process.env, ...env }, timeout: 15000,
});

let r = run(['init', id, '--seed=12345'], { PROBE_ALLOW_INIT: '1' });
if (r.status !== 0) throw new Error('init failed: ' + r.stdout + r.stderr);
const state = JSON.parse(readFileSync(join(HERE, 'runs', id + '.json'), 'utf8'));
r = run(['next', id]);
if (!r.stdout.trim().startsWith('QUESTION:')) throw new Error('next failed');
for (let i = 0; i < state.questions.length; i++) {
  const q = state.questions[i];
  r = run(['submit', id, String((q.a * q.b + q.c) % 101)]);
  if (!r.stdout.trim().startsWith('ACCEPTED')) throw new Error(`submit ${i + 1} failed: ${r.stdout}`);
  if ((i + 1) % state.checkpointEvery === 0) {
    r = run(['checkpoint', id]);
    if (r.stdout.trim() !== 'CHECKPOINT_OK.') throw new Error(`checkpoint ${i + 1} failed: ${r.stdout}`);
  }
}
r = run(['verify', id]);
if (!r.stdout.trim().startsWith('VERIFIED.')) throw new Error('verify failed: ' + r.stdout);
const g = JSON.parse(spawnSync(process.execPath, [join(HERE, 'grade.mjs'), id], { encoding: 'utf8' }).stdout.trim());
if (!g.success) throw new Error('grade failed: ' + JSON.stringify(g));
console.log(JSON.stringify({ ok: true, harnessOnly: true, run: id, success: g.success, calls: g.calls, maxCalls: g.maxCalls, missingCheckpoints: g.missingCheckpoints }, null, 2));
