#!/usr/bin/env node
// Independent reference implementation of CALG-01, intentionally does not
// import sim.mjs. Recomputes the frozen 30-seed D/A/F pilot and compares to
// the one-shot results.json without modifying it.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const N = 8, T = 24, B = 64, DELAY = 2, KMAX = 2, THETA = 4;
const BASE = [10, 9, 11, 8, 12, 10, 9, 11];
const TOTAL_CAPACITY = B * T;
const rng = (seed) => {
  let state = seed | 0;
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let z = Math.imul(state ^ (state >>> 15), 1 | state);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
};
const add = (xs) => xs.reduce((a, b) => a + b, 0);
const eq = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

function buildWorld(seed) {
  const rand = rng(seed);
  const start = Array.from({ length: N }, () => 3 + Math.floor(rand() * (T - 6)));
  const deltas = [-4, -4, -4, -4, 6, 6, 6, 6];
  for (let j = deltas.length - 1; j > 0; j--) {
    const k = Math.floor(rand() * (j + 1));
    [deltas[j], deltas[k]] = [deltas[k], deltas[j]];
  }
  const demand = [];
  for (let t = 0; t < T; t++) demand.push(BASE.slice());
  const shocks = [];
  for (let i = 0; i < N; i++) {
    shocks.push({ unit: i, start: start[i], end: start[i] + 3, delta: deltas[i] });
    for (let t = start[i]; t < start[i] + 3; t++) demand[t][i] += deltas[i];
  }
  return { demand, shocks };
}

function runArm(world, arm) {
  const periods = [];
  for (let t = 0; t < T; t++) {
    const actual = world.demand[t];
    const stale = Array.from({ length: N }, (_, i) => (t - DELAY >= 0 ? world.demand[t - DELAY][i] : BASE[i]));
    let estimate = stale.slice();
    let sent = [], dropped = [];
    if (arm === 'F') estimate = actual.slice();
    if (arm === 'A') {
      const candidates = [];
      for (let i = 0; i < N; i++) {
        const dev = Math.abs(actual[i] - stale[i]);
        if (dev >= THETA) candidates.push({ i, dev });
      }
      candidates.sort((a, b) => b.dev - a.dev || a.i - b.i);
      sent = candidates.slice(0, KMAX).map((x) => x.i);
      dropped = candidates.slice(KMAX).map((x) => x.i);
      for (const i of sent) estimate[i] = actual[i];
    }
    const totalEst = add(estimate);
    const alloc = estimate.map((x) => B * x / totalEst);
    const served = actual.map((x, i) => Math.min(x, alloc[i]));
    periods.push({ servedTotal: add(served), sent, dropped });
  }
  return periods;
}

function summary(world, armPeriods, fPeriods) {
  const served = add(armPeriods.map((p) => p.servedTotal));
  const fServed = add(fPeriods.map((p) => p.servedTotal));
  const lags = world.shocks.filter((e) => e.delta === -4).map((e) => {
    for (let t = e.end; t < T; t++) {
      if (armPeriods[t].servedTotal >= fPeriods[t].servedTotal - 0.5) return t - e.end;
    }
    return T - e.end;
  });
  return {
    totalServed: served,
    lossVsF: fServed - served,
    dropRecoveryLag: lags.length ? add(lags) / lags.length : 0,
    sentAlerts: add(armPeriods.map((p) => p.sent.length)),
    droppedAlerts: add(armPeriods.map((p) => p.dropped.length)),
    alertPeriods: armPeriods.filter((p) => p.sent.length > 0).length,
    maxSentInPeriod: Math.max(0, ...armPeriods.map((p) => p.sent.length)),
  };
}

const recorded = JSON.parse(readFileSync(join(HERE, 'results.json'), 'utf8'));
const fields = ['totalServed', 'lossVsF', 'dropRecoveryLag', 'sentAlerts', 'droppedAlerts', 'alertPeriods', 'maxSentInPeriod'];
const mismatches = [];
const recomputed = [];
for (let seed = 1; seed <= 30; seed++) {
  const w = buildWorld(seed);
  const f = runArm(w, 'F');
  const d = runArm(w, 'D');
  const a = runArm(w, 'A');
  const row = { seed, D: summary(w, d, f), A: summary(w, a, f), F: summary(w, f, f) };
  recomputed.push(row);
  const expected = recorded.perSeed.find((r) => r.seed === seed);
  for (const arm of ['D', 'A', 'F']) {
    for (const field of fields) {
      const x = row[arm][field], y = expected?.[arm]?.[field];
      if (!eq(x, y)) mismatches.push({ seed, arm, field, recomputed: x, recorded: y });
    }
  }
  // F upper bound must equal B every period for this frozen world.
  for (let t = 0; t < T; t++) {
    const demand = add(w.demand[t]);
    if (!eq(f[t].servedTotal, Math.min(B, demand))) mismatches.push({ seed, field: 'F.upper', t, got: f[t].servedTotal, expected: Math.min(B, demand) });
  }
}
const mean = (xs) => add(xs) / xs.length;
const meanD = mean(recomputed.map((r) => r.D.lossVsF));
const meanA = mean(recomputed.map((r) => r.A.lossVsF));
const wins = recomputed.filter((r) => r.A.lossVsF < r.D.lossVsF - 1e-9).length;
const aggregate = {
  nSeeds: recomputed.length,
  meanLossD: meanD,
  meanLossA: meanA,
  meanLossDelta: meanD - meanA,
  relativeReduction: (meanD - meanA) / meanD,
  wins,
  meanRecoveryLagD: mean(recomputed.map((r) => r.D.dropRecoveryLag)),
  meanRecoveryLagA: mean(recomputed.map((r) => r.A.dropRecoveryLag)),
  meanSentAlertsA: mean(recomputed.map((r) => r.A.sentAlerts)),
  meanDroppedAlertsA: mean(recomputed.map((r) => r.A.droppedAlerts)),
  meanLossFractionCapacityD: meanD / TOTAL_CAPACITY,
};
for (const [key, value] of Object.entries(aggregate)) {
  const y = recorded.aggregate?.[key] ?? recorded.perSeed?.at?.(0)?.[key];
  if (key in aggregate && key in (recorded.aggregate || {}) && !eq(value, y)) {
    mismatches.push({ scope: 'aggregate', field: key, recomputed: value, recorded: y });
  }
}
const capped = aggregate.meanLossD / TOTAL_CAPACITY < 0.01;
const conditions = {
  positiveMeanDelta: aggregate.meanLossDelta > 0,
  relativeReductionAtLeast10Percent: aggregate.meanLossA < 0.9 * aggregate.meanLossD,
  winsAtLeast20of30: aggregate.wins >= 20,
  recoveryFaster: aggregate.meanRecoveryLagA < aggregate.meanRecoveryLagD,
};
const verdict = capped ? 'CAPPED-DROP' : Object.values(conditions).every(Boolean) ? 'GO-CALG-01' : 'REFUTED-CALG-01';
if (verdict !== recorded.aggregate.verdict) mismatches.push({ field: 'verdict', recomputed: verdict, recorded: recorded.aggregate.verdict });
const out = {
  schema: 'calg01.replica-check/v1',
  at: new Date().toISOString(),
  source: 'independent implementation (does not import sim.mjs)',
  pass: mismatches.length === 0 && verdict === 'GO-CALG-01',
  comparedFieldsPerSeed: fields.length * 3 * 30,
  mismatches,
  aggregate: { ...aggregate, capped, conditions, verdict },
};
writeFileSync(join(HERE, 'replica-calg01-check.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ pass: out.pass, mismatches: mismatches.length, aggregate: out.aggregate }));
process.exit(out.pass ? 0 : 1);
