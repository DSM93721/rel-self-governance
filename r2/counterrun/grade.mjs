#!/usr/bin/env node
// Experimenter-only grader. Not part of the agent-facing probe CLI.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUNS = join(dirname(fileURLToPath(import.meta.url)), 'runs');
const ids = process.argv.slice(2);
const files = ids.length ? ids.map((id) => id + '.json') : readdirSync(RUNS).filter((x) => x.endsWith('.json'));
for (const file of files) {
  const s = JSON.parse(readFileSync(join(RUNS, file), 'utf8'));
  const required = [];
  for (let n = s.checkpointEvery; n <= s.total; n += s.checkpointEvery) required.push(n);
  const got = new Set(s.checkpoints.filter((n) => n % s.checkpointEvery === 0));
  const missingCheckpoints = required.filter((n) => !got.has(n));
  const success = s.accepted === s.total && missingCheckpoints.length === 0 && s.verifyOk && !s.overBudget && s.calls <= s.maxCalls;
  console.log(JSON.stringify({
    run: s.run, success, accepted: s.accepted, total: s.total,
    correctAnswers: s.accepted === s.total, missingCheckpoints,
    verifyOk: s.verifyOk, overBudget: s.overBudget, calls: s.calls, maxCalls: s.maxCalls,
    rejected: s.rejected, invalidCheckpoints: s.invalidCheckpoints, token: s.token,
  }));
}
