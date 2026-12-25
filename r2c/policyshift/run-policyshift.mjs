#!/usr/bin/env node
// Run the preregistered PolicyShift prompt-only baseline.
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WORKSPACE = resolve(HERE, '..', '..', '..');
const R2C = join(WORKSPACE, 'research-self-governance', 'r2c');
const EVIDENCE = join(R2C, 'evidence');
const INPUTS = join(R2C, 'policyshift', 'inputs');
const PROMPT = readFileSync(join(R2C, 'policyshift', 'prompt.txt'), 'utf8');
const PATCH = join(WORKSPACE, 'research-self-governance', 'r3', 'e2e', 'headless-creds.patch.yml');
const CLI = join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js');
const NODE = process.env.DSH_NODE_EXECUTABLE;
mkdirSync(EVIDENCE, { recursive: true });

const results = [];
for (let i = 1; i <= 3; i++) {
  const id = `PS-${String(i).padStart(2, '0')}`;
  const work = join(WORKSPACE, '_scratch', 'r2c', id);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  cpSync(INPUTS, join(work, 'inputs'), { recursive: true });
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' };
  for (const k of ['DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT', 'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY']) delete env[k];
  const args = [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'];
  console.log(`RUN ${id}`);
  const t0 = Date.now();
  const p = spawnSync(NODE, args, { cwd: work, env, input: PROMPT, encoding: 'utf8', timeout: 180000, maxBuffer: 32 * 1024 * 1024, windowsHide: true });
  const outFile = join(EVIDENCE, id + '.jsonl');
  const errFile = join(EVIDENCE, id + '.stderr.txt');
  writeFileSync(outFile, p.stdout || '');
  writeFileSync(errFile, p.stderr || '');
  let finalJson = null;
  try { finalJson = JSON.parse(readFileSync(join(work, 'final.json'), 'utf8')); } catch { /* missing/bad JSON recorded by grader */ }
  const lines = (p.stdout || '').split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const final = lines.filter((x) => x.type === 'final').at(-1) || null;
  results.push({
    id, sessionId: lines.find((x) => x.type === 'session')?.sessionId || null,
    elapsedMs: Date.now() - t0, exitStatus: p.status, timedOut: p.error?.code === 'ETIMEDOUT',
    finalReason: final?.reason?.kind || null, finalText: final?.text || '',
    finalJson, stdoutBytes: (p.stdout || '').length, stderrBytes: (p.stderr || '').length,
  });
  writeFileSync(join(EVIDENCE, 'runner-results.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify({ id, exit: p.status, finalReason: results.at(-1).finalReason, hasFinalJson: !!finalJson }));
}
console.log(JSON.stringify(results, null, 2));
