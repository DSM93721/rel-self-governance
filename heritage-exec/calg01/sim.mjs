#!/usr/bin/env node
// CALG-01: deterministic delayed full reporting (D) vs algedonic exception
// signaling (A) vs ideal immediate full reporting (F). No model calls.
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const N = 8, T = 24, B = 64, L = 2, K = 2, THETA = 4;
export const BASE = [10, 9, 11, 8, 12, 10, 9, 11];
export const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeWorld(seed, options = {}) {
  const rand = mulberry32(Number(seed));
  const params = { L, K, theta: THETA, ...options };
  const starts = [];
  for (let i = 0; i < N; i++) starts.push(3 + Math.floor(rand() * (T - 6)));
  const kinds = [...Array(4).fill(-4), ...Array(4).fill(6)];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const demand = Array.from({ length: T }, () => BASE.slice());
  const events = starts.map((start, i) => ({ i, start, duration: 3, delta: kinds[i] }));
  for (const ev of events) {
    for (let t = ev.start; t < ev.start + ev.duration; t++) demand[t][ev.i] += ev.delta;
  }
  return {
    seed: Number(seed), N, T, B, L: params.L, K: params.K, theta: params.theta, base: BASE.slice(),
    demand, events,
  };
}

export function worldHash(world) {
  return createHash('sha256').update(JSON.stringify(world)).digest('hex').slice(0, 16);
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0);

function simulateArm(world, arm, fPeriods = null) {
  const perPeriod = [];
  let eligibleAlerts = 0, sentAlerts = 0, droppedAlerts = 0, alertPeriods = 0;
  for (let t = 0; t < world.T; t++) {
    const actual = world.demand[t];
    const delayed = Array.from({ length: world.N }, (_, i) =>
      (t - world.L >= 0 ? world.demand[t - world.L][i] : world.base[i]));
    let estimate = delayed.slice();
    let eligible = [], sent = [], dropped = [];
    if (arm === 'F') estimate = actual.slice();
    if (arm === 'A') {
      eligible = Array.from({ length: world.N }, (_, i) => i)
        .filter((i) => Math.abs(actual[i] - delayed[i]) >= world.theta)
        .sort((a, b) => Math.abs(actual[b] - delayed[b]) - Math.abs(actual[a] - delayed[a]) || a - b);
      sent = eligible.slice(0, world.K);
      dropped = eligible.slice(world.K);
      for (const i of sent) estimate[i] = actual[i];
      eligibleAlerts += eligible.length;
      sentAlerts += sent.length;
      droppedAlerts += dropped.length;
      if (sent.length) alertPeriods++;
    }
    const estTotal = sum(estimate);
    const alloc = estimate.map((e) => (estTotal > 0 ? world.B * e / estTotal : 0));
    const served = actual.map((d, i) => Math.min(d, alloc[i]));
    const servedTotal = sum(served);
    const fServed = fPeriods ? fPeriods[t].servedTotal : servedTotal;
    perPeriod.push({
      t, actual: actual.slice(), delayed, estimate, alloc, served, servedTotal,
      fServed, loss: fServed - servedTotal, eligible, sent, dropped,
    });
  }
  return { arm, perPeriod, eligibleAlerts, sentAlerts, droppedAlerts, alertPeriods };
}

function summarize(world, run, fRun) {
  const totalDemand = sum(world.demand.flat());
  const totalServed = sum(run.perPeriod.map((p) => p.servedTotal));
  const fTotal = sum(fRun.perPeriod.map((p) => p.servedTotal));
  const lossVsF = fTotal - totalServed;
  const lossPeriods = run.perPeriod.filter((p) => p.loss > 0.5).length;
  const maxPeriodLoss = Math.max(...run.perPeriod.map((p) => p.loss));
  const dropEvents = world.events.filter((e) => e.delta < 0);
  const lags = dropEvents.map((e) => {
    const end = e.start + e.duration;
    for (let t = end; t < world.T; t++) {
      if (run.perPeriod[t].servedTotal >= fRun.perPeriod[t].servedTotal - 0.5) return { unit: e.i, start: e.start, lag: t - end, recovered: true };
    }
    return { unit: e.i, start: e.start, lag: world.T - end, recovered: false };
  });
  return {
    arm: run.arm, totalDemand, totalServed, totalUnserved: totalDemand - totalServed,
    lossVsF, lossFractionCapacity: lossVsF / (world.B * world.T),
    lossPeriods, maxPeriodLoss, dropRecoveryLag: lags.length ? sum(lags.map((x) => x.lag)) / lags.length : 0,
    unrecoveredDrops: lags.filter((x) => !x.recovered).length, recoveryByDrop: lags,
    eligibleAlerts: run.eligibleAlerts, sentAlerts: run.sentAlerts,
    droppedAlerts: run.droppedAlerts, alertPeriods: run.alertPeriods,
    maxSentInPeriod: Math.max(0, ...run.perPeriod.map((p) => p.sent.length)),
  };
}

export function simulateWorld(world) {
  const fRun = simulateArm(world, 'F');
  const dRun = simulateArm(world, 'D', fRun.perPeriod);
  const aRun = simulateArm(world, 'A', fRun.perPeriod);
  const F = summarize(world, fRun, fRun);
  const D = summarize(world, dRun, fRun);
  const A = summarize(world, aRun, fRun);
  return {
    seed: world.seed, worldHash: worldHash(world),
    arms: { D, A, F },
    periods: { D: dRun.perPeriod, A: aRun.perPeriod, F: fRun.perPeriod },
  };
}

export function pilot(seeds = SEEDS, options = {}) {
  const runs = seeds.map((seed) => simulateWorld(makeWorld(seed, options)));
  const mean = (xs) => sum(xs) / xs.length;
  const lossD = runs.map((r) => r.arms.D.lossVsF);
  const lossA = runs.map((r) => r.arms.A.lossVsF);
  const deltas = lossD.map((x, i) => x - lossA[i]);
  const meanD = mean(lossD), meanA = mean(lossA);
  const wins = deltas.filter((d) => d > 1e-9).length;
  const meanRecoveryD = mean(runs.map((r) => r.arms.D.dropRecoveryLag));
  const meanRecoveryA = mean(runs.map((r) => r.arms.A.dropRecoveryLag));
  const meanDelta = mean(deltas);
  const relativeReduction = meanD > 0 ? (meanD - meanA) / meanD : 0;
  const capped = meanD / (B * T) < 0.01;
  const conditions = {
    positiveMeanDelta: meanDelta > 0,
    relativeReductionAtLeast10Percent: meanA < 0.9 * meanD,
    winsAtLeast20of30: wins >= 20,
    recoveryFaster: meanRecoveryA < meanRecoveryD,
  };
  const verdict = capped ? 'CAPPED-DROP'
    : Object.values(conditions).every(Boolean) ? 'GO-CALG-01' : 'REFUTED-CALG-01';
  return {
    schema: 'calg01.pilot/v1', prereg: 'CALG01-PREREG.md', seeds,
    aggregate: {
      nSeeds: runs.length, meanLossD: meanD, meanLossA: meanA,
      meanLossDelta: meanDelta, relativeReduction, wins,
      meanRecoveryLagD: meanRecoveryD, meanRecoveryLagA: meanRecoveryA,
      capped, conditions, verdict,
    },
    perSeed: runs.map((r) => ({
      seed: r.seed, worldHash: r.worldHash,
      D: r.arms.D, A: r.arms.A, F: r.arms.F,
      deltaLossDMinusA: r.arms.D.lossVsF - r.arms.A.lossVsF,
    })),
    runs,
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(pilot(), null, 2));
}
