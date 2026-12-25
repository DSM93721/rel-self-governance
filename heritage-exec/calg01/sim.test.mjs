#!/usr/bin/env node
import assert from 'node:assert/strict';
import { B, K, L, N, T, BASE, makeWorld, simulateWorld, worldHash } from './sim.mjs';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('PASS', name); };
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const TEST_SEEDS = [1001, 1002, 1003, 1004, 1005];

test('same seed reproduces the same world; another seed differs', () => {
  const a = makeWorld(1001), b = makeWorld(1001), c = makeWorld(1002);
  assert.equal(worldHash(a), worldHash(b));
  assert.notEqual(worldHash(a), worldHash(c));
});

test('world has N/T/B/L/K/theta frozen and 4 drops + 4 spikes of length 3', () => {
  const w = makeWorld(1001);
  assert.equal(w.N, 8); assert.equal(w.T, 24); assert.equal(w.B, 64); assert.equal(w.L, 2); assert.equal(w.K, 2); assert.equal(w.theta, 4);
  assert.equal(w.events.length, 8);
  assert.equal(w.events.filter((e) => e.delta === -4).length, 4);
  assert.equal(w.events.filter((e) => e.delta === 6).length, 4);
  for (const e of w.events) assert.ok(e.start >= 3 && e.start <= 20 && e.duration === 3);
  assert.equal(w.demand.length, T);
});

test('demand differs from base only inside each unit shock interval', () => {
  const w = makeWorld(1003);
  for (const ev of w.events) {
    for (let t = 0; t < T; t++) {
      const expected = BASE[ev.i] + ((t >= ev.start && t < ev.start + ev.duration) ? ev.delta : 0);
      assert.equal(w.demand[t][ev.i], expected);
    }
  }
});

test('F is the ideal upper bound: per-period served == min(B, total actual demand)', () => {
  for (const seed of TEST_SEEDS) {
    const w = makeWorld(seed), out = simulateWorld(w);
    for (let t = 0; t < T; t++) {
      const actualSum = w.demand[t].reduce((a, b) => a + b, 0);
      close(out.periods.F[t].servedTotal, Math.min(B, actualSum));
    }
    close(out.arms.F.lossVsF, 0);
  }
});

test('D estimate is exactly the delayed full vector, and D sends no alerts', () => {
  for (const seed of TEST_SEEDS) {
    const w = makeWorld(seed), out = simulateWorld(w);
    for (let t = 0; t < T; t++) {
      const expected = t - L >= 0 ? w.demand[t - L] : w.base;
      assert.deepEqual(out.periods.D[t].estimate, expected);
      assert.equal(out.periods.D[t].sent.length, 0);
    }
    assert.equal(out.arms.D.sentAlerts, 0);
  }
});

test('A sends at most K alerts per period, uses delayed estimate elsewhere, and replaces sent units with actual', () => {
  for (const seed of TEST_SEEDS) {
    const w = makeWorld(seed), out = simulateWorld(w);
    for (let t = 0; t < T; t++) {
      const p = out.periods.A[t];
      assert.ok(p.sent.length <= K);
      assert.equal(p.sent.length + p.dropped.length, p.eligible.length);
      for (let i = 0; i < N; i++) {
        const expected = p.sent.includes(i) ? w.demand[t][i] : (t - L >= 0 ? w.demand[t - L][i] : w.base[i]);
        assert.equal(p.estimate[i], expected);
      }
    }
  }
});

test('all arms use the same world, capacity is conserved, served is non-negative and <= actual and <= F', () => {
  for (const seed of TEST_SEEDS) {
    const w = makeWorld(seed), out = simulateWorld(w);
    for (const arm of ['D', 'A', 'F']) {
      for (let t = 0; t < T; t++) {
        const p = out.periods[arm][t];
        close(p.alloc.reduce((a, b) => a + b, 0), B);
        assert.ok(p.served.every((x, i) => x >= 0 && x <= w.demand[t][i] + 1e-9));
        assert.ok(p.servedTotal <= out.periods.F[t].servedTotal + 1e-9);
        assert.ok(p.loss >= -1e-9);
      }
      assert.ok(out.arms[arm].totalServed >= 0);
    }
  }
});

test('zero reporting delay makes D equal the ideal F baseline (constructor sanity check)', () => {
  const w = { ...makeWorld(1004), L: 0 };
  const out = simulateWorld(w);
  close(out.arms.D.lossVsF, 0);
  for (let t = 0; t < T; t++) close(out.periods.D[t].servedTotal, out.periods.F[t].servedTotal);
});

test('a shock-free world yields zero loss and zero alerts', () => {
  const w = { ...makeWorld(1001), events: [], demand: Array.from({ length: T }, () => BASE.slice()) };
  const out = simulateWorld(w);
  close(out.arms.D.lossVsF, 0);
  close(out.arms.A.lossVsF, 0);
  assert.equal(out.arms.A.sentAlerts, 0);
});

console.log(JSON.stringify({ passed, total: passed }));
