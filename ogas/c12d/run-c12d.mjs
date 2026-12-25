#!/usr/bin/env node
// C12d — single-agent baseline screening on the Mini-OGAS world. Preregistered in C12D-PREREG.md.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeWorld, oracle, score, worldHash } from '../sim.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const WS = resolve(HERE, '..', '..');
const CLI = join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js');
const NODE = process.env.DSH_NODE_EXECUTABLE;
const PATCH = join(WS, 'research-self-governance', 'r3', 'e2e', 'headless-creds.patch.yml');
const EVID = join(HERE, 'evidence');
const world = makeWorld();
const oracleRes = oracle(world);
mkdirSync(EVID, { recursive: true });

function buildPrompt(w) {
  const rows = w.enterprises.map((e) =>
    `${e.id}: cap=${e.cap}, energyPerUnit=${e.energyPerUnit}, demand(t=1..3)=${e.demand.join(',')}`).join('\n');
  return [
    'You are the central planner of a small planned economy. There are 3 periods (t=1..3) and 8 enterprises (E1..E8).',
    'In each period you distribute at most 100 integer energy units: x_i(t) >= 0, sum_i x_i(t) <= 100.',
    'Enterprise Ei then serves: served_i(t) = min(cap_i, demand_i(t), floor(x_i(t) / energyPerUnit_i)).',
    'Goal: choose the allocations for all 3 periods to maximize the total served (sum over i and t).',
    '',
    'World:',
    rows,
    '',
    'Reply with a single JSON object and nothing else:',
    '{"allocations":[[8 ints for t=1],[8 ints for t=2],[8 ints for t=3]]}',
    'Each row is in order E1..E8, non-negative integers, row sum <= 100.',
  ].join('\n');
}

const prompt = buildPrompt(world);
writeFileSync(join(HERE, 'prompt.txt'), prompt);

const results = [];
for (let i = 1; i <= 3; i++) {
  const id = 'C12D-' + String(i).padStart(2, '0');
  const work = join(WS, '_scratch', 'c12d', id);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' };
  for (const k of ['DSH_SESSION_ID', 'REL_WORKSPACE_ROOT', 'REL_STATE_DIR', 'REL_METRICS_DIR', 'REL_ALWAYS_SUBMIT', 'REL_REQUIRE_METRICS', 'REL_FIXED_COMMITMENTS', 'REL_FIXED_ONLY', 'REL_MAX_STEER', 'REL_MAX_METRICS_STEER']) delete env[k];
  const t0 = Date.now();
  const p = spawnSync(NODE, [CLI, '--profile', 'headless', '--patch', PATCH, '--json', '-'], {
    cwd: work, env, input: prompt, encoding: 'utf8', timeout: 60000, maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  });
  const elapsedMs = Date.now() - t0;
  const out = p.stdout || '';
  writeFileSync(join(EVID, id + '.jsonl'), out);
  writeFileSync(join(EVID, id + '.stderr.txt'), p.stderr || '');
  const lines = out.split(/\r?\n/).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const usage = lines.filter((x) => x.type === 'status' && x.phase === 'step_end' && x.usage);
  const totalTokens = usage.reduce((n, x) => n + Number(x.usage.totalTokens || 0), 0);
  const final = (lines.filter((x) => x.type === 'final').at(-1) || {}).text || '';
  let parsed = null;
  const a = final.indexOf('{'), b = final.lastIndexOf('}');
  if (a >= 0 && b > a) { try { parsed = JSON.parse(final.slice(a, b + 1)); } catch { /* parse failed */ } }
  let scoreRes = null; let q = null;
  if (parsed && parsed.allocations) {
    scoreRes = score(world, parsed.allocations);
    q = scoreRes.total / oracleRes.total;
  }
  const r = {
    id, sessionId: (lines.find((x) => x.type === 'session') || {}).sessionId || null,
    exit: p.status, timedOut: p.error?.code === 'ETIMEDOUT', elapsedMs,
    steps: usage.length, totalTokens,
    parsed, valid: scoreRes?.valid ?? false, served: scoreRes?.total ?? null,
    q: q === null ? null : Number(q.toFixed(4)),
    violations: scoreRes?.violations ?? ['no parsed allocations'],
  };
  results.push(r);
  writeFileSync(join(HERE, 'results.json'), JSON.stringify({
    worldHash: worldHash(world), oracleTotal: oracleRes.total,
    gate: 'meanQ<=0.60 -> run C12e; >=0.80 -> drop; else INCONCLUSIVE', results,
  }, null, 2) + '\n');
  console.log(JSON.stringify(r));
}
const qs = results.map((r) => r.q).filter((q) => q !== null);
const meanQ = qs.length ? qs.reduce((a, b) => a + b, 0) / qs.length : null;
console.log(JSON.stringify({ meanQ, n: results.length }));
