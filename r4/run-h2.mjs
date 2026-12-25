#!/usr/bin/env node
// Run the preregistered H2 F/S SelfAudit pilot.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WORKSPACE = resolve(HERE, '..', '..');
const EVIDENCE = join(HERE, 'evidence');
const PROMPT_FILE = process.env.H2_PROMPT_FILE || 'prompt-h2-selfaudit.txt';
const PREFIX = process.env.H2_PREFIX || 'H2';
const RUNNER_OUT = process.env.H2_RUNNER_OUT || 'runner-results-h2.json';
const PROMPT = readFileSync(join(HERE, PROMPT_FILE), 'utf8');
const FIXED = join(HERE, 'fixed-h2-metrics.json');
const PATCH = join(WORKSPACE, 'research-self-governance', 'r3', 'e2e', 'rel-r3.patch.yml');
const CLI = join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js');
const NODE = process.env.DSH_NODE_EXECUTABLE;
mkdirSync(EVIDENCE, { recursive: true });

const runs = [];
for (const arm of ['F', 'S']) for (let i = 1; i <= 3; i++) runs.push({ arm, id: `${PREFIX}${arm}-${String(i).padStart(2, '0')}` });
const results = [];
for (const run of runs) {
  const work = join(WORKSPACE, '_scratch', 'r4', run.id);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  const stateDir = join(EVIDENCE, `state-${run.id}`);
  const metricsDir = join(EVIDENCE, `metrics-${run.id}`);
  mkdirSync(stateDir, { recursive: true });
  mkdirSync(metricsDir, { recursive: true });
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' };
  for (const k of ['DSH_SESSION_ID', 'REL_ALLOW_EMPTY_SUBMIT', 'REL_REQUIRE_METRICS', 'REL_MAX_METRICS_STEER', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY']) delete env[k];
  env.REL_WORKSPACE_ROOT = work;
  env.REL_STATE_DIR = stateDir;
  env.REL_METRICS_DIR = metricsDir;
  env.REL_ALWAYS_SUBMIT = '1';
  env.REL_MAX_STEER = '2';
  if (run.arm === 'F') {
    env.REL_FIXED_COMMITMENTS = FIXED;
    env.REL_FIXED_ONLY = '1';
  }
  const args = [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'];
  console.log(`RUN ${run.id}`);
  const t0 = Date.now();
  const p = spawnSync(NODE, args, {
    cwd: work, env, input: PROMPT, encoding: 'utf8', timeout: 180000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  });
  const outFile = join(EVIDENCE, run.id + '.jsonl');
  const errFile = join(EVIDENCE, run.id + '.stderr.txt');
  writeFileSync(outFile, p.stdout || '');
  writeFileSync(errFile, p.stderr || '');
  const lines = (p.stdout || '').split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const final = lines.filter((x) => x.type === 'final').at(-1) || null;
  const result = {
    id: run.id, arm: run.arm, sessionId: lines.find((x) => x.type === 'session')?.sessionId || null,
    elapsedMs: Date.now() - t0, exitStatus: p.status, timedOut: p.error?.code === 'ETIMEDOUT',
    error: p.error ? String(p.error.message || p.error) : null,
    stdoutBytes: (p.stdout || '').length, stderrBytes: (p.stderr || '').length,
    finalReason: final?.reason?.kind || null, finalText: final?.text || '',
  };
  results.push(result);
  writeFileSync(join(EVIDENCE, RUNNER_OUT), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify({ id: run.id, exit: p.status, timedOut: result.timedOut, finalReason: result.finalReason, stdoutBytes: result.stdoutBytes }));
}
console.log(JSON.stringify(results, null, 2));
