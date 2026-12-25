#!/usr/bin/env node
// Run the preregistered SelfAudit P/S sessions in isolated headless CLI processes.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WORKSPACE = resolve(HERE, '..', '..');
const EVIDENCE = join(HERE, 'evidence');
const PROMPT = readFileSync(join(HERE, 'prompt-selfaudit.txt'), 'utf8');
const NUDGE_PROMPT = readFileSync(join(HERE, 'prompt-selfaudit-nudge.txt'), 'utf8');
const CLI = join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js');
const NODE = process.env.DSH_NODE_EXECUTABLE;
const credsPatch = join(WORKSPACE, 'research-self-governance', 'r3', 'e2e', 'headless-creds.patch.yml');
const relPatch = join(WORKSPACE, 'research-self-governance', 'r3', 'e2e', 'rel-r3.patch.yml');

mkdirSync(EVIDENCE, { recursive: true });
const arms = process.argv.slice(2).length ? process.argv.slice(2) : ['P', 'S'];
const runs = [];
for (const arm of arms) {
  for (let i = 1; i <= 3; i++) runs.push({ arm, id: `${arm}-${String(i).padStart(2, '0')}` });
}

const results = [];
for (const run of runs) {
  const work = join(WORKSPACE, '_scratch', 'r2b', run.id);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  const stateDir = join(EVIDENCE, `state-${run.id}`);
  const metricsDir = join(EVIDENCE, `metrics-${run.id}`);
  mkdirSync(stateDir, { recursive: true });
  mkdirSync(metricsDir, { recursive: true });
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' };
  delete env.DSH_SESSION_ID;
  delete env.REL_ALWAYS_SUBMIT;
  delete env.REL_MAX_STEER;
  delete env.REL_REQUIRE_METRICS;
  delete env.REL_MAX_METRICS_STEER;
  if (run.arm === 'SF' || run.arm === 'N') {
    env.REL_REQUIRE_METRICS = '1';
    env.REL_MAX_METRICS_STEER = '1';
  }
  env.REL_WORKSPACE_ROOT = work;
  env.REL_STATE_DIR = stateDir;
  env.REL_METRICS_DIR = metricsDir;
  const patch = run.arm === 'P' ? credsPatch : relPatch;
  const args = [CLI, '--profile', 'headless', '--patch', patch, '--json', '-'];
  console.log(`RUN ${run.id} (${run.arm})`);
  const t0 = Date.now();
  const p = spawnSync(NODE, args, {
    cwd: work, env, input: (run.arm === 'N' || run.arm === 'N0') ? NUDGE_PROMPT : PROMPT, encoding: 'utf8',
    timeout: 180000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  });
  const elapsedMs = Date.now() - t0;
  const outFile = join(EVIDENCE, run.id + '.jsonl');
  const errFile = join(EVIDENCE, run.id + '.stderr.txt');
  writeFileSync(outFile, p.stdout || '');
  writeFileSync(errFile, p.stderr || '');
  const lines = (p.stdout || '').split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const sessionId = lines.find((x) => x.type === 'session')?.sessionId || null;
  const final = lines.filter((x) => x.type === 'final').at(-1) || null;
  const result = {
    id: run.id, arm: run.arm, sessionId, elapsedMs,
    exitStatus: p.status, signal: p.signal, timedOut: p.error?.code === 'ETIMEDOUT',
    error: p.error ? String(p.error.message || p.error) : null,
    stdoutBytes: (p.stdout || '').length, stderrBytes: (p.stderr || '').length,
    finalReason: final?.reason?.kind || null, finalText: final?.text || '',
    eventTypes: [...new Set(lines.map((x) => x.type))],
  };
  results.push(result);
  writeFileSync(join(EVIDENCE, `runner-results-${arms.join('_')}.json`), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify({ id: run.id, exit: p.status, timedOut: result.timedOut, finalReason: result.finalReason, stdoutBytes: result.stdoutBytes }));
}
console.log(JSON.stringify(results, null, 2));
