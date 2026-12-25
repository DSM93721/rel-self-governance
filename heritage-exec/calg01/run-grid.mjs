#!/usr/bin/env node
// One-shot CALG-02 full-factor grid; deterministic, no model calls.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { B, SEEDS, T, makeWorld, simulateWorld } from './sim.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'results-grid.json');
if (existsSync(OUT)) {
  console.error('REFUSING: CALG-02 results-grid.json already exists; preregistered grid is one-shot.');
  process.exit(2);
}
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const nearly = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const Ls = [0, 1, 2, 3], Ks = [1, 2, 4], Thetas = [4, 6, 8];
const cells = [];
for (const L of Ls) {
  for (const K of Ks) {
    for (const theta of Thetas) {
      const runs = SEEDS.map((seed) => simulateWorld(makeWorld(seed, { L, K, theta })));
      const lossD = runs.map((r) => r.arms.D.lossVsF);
      const lossA = runs.map((r) => r.arms.A.lossVsF);
      const delta = lossD.map((x, i) => x - lossA[i]);
      const meanD = mean(lossD), meanA = mean(lossA);
      const wins = delta.filter((d) => d > 1e-9).length;
      const meanRecoveryD = mean(runs.map((r) => r.arms.D.dropRecoveryLag));
      const meanRecoveryA = mean(runs.map((r) => r.arms.A.dropRecoveryLag));
      const meanDelta = mean(delta);
      const relativeReduction = meanD > 0 ? (meanD - meanA) / meanD : 0;
      const capped = meanD / (B * T) < 0.01;
      const conditions = {
        positiveMeanDelta: meanDelta > 0,
        relativeReductionAtLeast10Percent: meanA < 0.9 * meanD,
        winsAtLeast20of30: wins >= 20,
        recoveryFaster: meanRecoveryA < meanRecoveryD,
      };
      const verdict = capped ? 'CAPPED'
        : Object.values(conditions).every(Boolean) ? 'GO-CELL' : 'NO-ADVANTAGE';
      cells.push({
        params: { L, K, theta },
        verdict, capped, conditions,
        aggregate: {
          nSeeds: runs.length, meanLossD: meanD, meanLossA: meanA,
          meanLossDelta: meanDelta, relativeReduction, wins,
          meanRecoveryLagD: meanRecoveryD, meanRecoveryLagA: meanRecoveryA,
          meanTotalServedD: mean(runs.map((r) => r.arms.D.totalServed)),
          meanTotalServedA: mean(runs.map((r) => r.arms.A.totalServed)),
          meanTotalServedF: mean(runs.map((r) => r.arms.F.totalServed)),
          meanSentAlertsA: mean(runs.map((r) => r.arms.A.sentAlerts)),
          meanDroppedAlertsA: mean(runs.map((r) => r.arms.A.droppedAlerts)),
          meanAlertPeriodsA: mean(runs.map((r) => r.arms.A.alertPeriods)),
          maxSentInPeriod: Math.max(...runs.map((r) => r.arms.A.maxSentInPeriod)),
          meanLossFractionCapacityD: meanD / (B * T),
        },
      });
    }
  }
}
const count = (label) => cells.filter((c) => c.verdict === label).length;
const l0 = cells.filter((c) => c.params.L === 0);
const theta8 = cells.filter((c) => c.params.L >= 1 && c.params.theta === 8);
const h1 = l0.length === 12 && l0.every((c) => c.verdict === 'CAPPED' && nearly(c.aggregate.meanLossD, 0));
const h2 = theta8.length === 9 && theta8.every((c) => c.verdict === 'NO-ADVANTAGE'
  && nearly(c.aggregate.meanLossA, c.aggregate.meanLossD) && c.aggregate.meanSentAlertsA === 0);
const go = cells.filter((c) => c.verdict === 'GO-CELL');
const h3 = go.length >= 2 && cells.some((c) => c.verdict === 'NO-ADVANTAGE');
let replayMatches = null;
if (existsSync(join(HERE, 'results.json'))) {
  const old = JSON.parse(readFileSync(join(HERE, 'results.json'), 'utf8')).aggregate;
  const cell = cells.find((c) => c.params.L === 2 && c.params.K === 2 && c.params.theta === 4);
  replayMatches = !!cell && nearly(cell.aggregate.meanLossD, old.meanLossD)
    && nearly(cell.aggregate.meanLossA, old.meanLossA) && cell.verdict === 'GO-CELL';
}
const valid = h1 && h2 && replayMatches === true;
const out = {
  schema: 'calg02.grid/v1', prereg: 'CALG02-GRID-PREREG.md', seeds: SEEDS,
  grid: { L: Ls, K: Ks, theta: Thetas, cells },
  counts: { CAPPED: count('CAPPED'), GO: count('GO-CELL'), NO_ADVANTAGE: count('NO-ADVANTAGE') },
  hypotheses: { h1_all_L0_capped: h1, h2_all_theta8_no_advantage_and_no_alerts: h2, h3_multiple_go_and_failure: h3 },
  replayMatchesCalg01: replayMatches,
  verdict: valid ? 'GRID-COMPLETE' : 'INVALID-GRID',
};
writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({
  verdict: out.verdict, counts: out.counts, hypotheses: out.hypotheses,
  replayMatchesCalg01: replayMatches,
  goCells: go.map((c) => c.params),
}));
process.exit(valid ? 0 : 1);
